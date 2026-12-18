// Stripe webhook: activates accounts and keeps subscription status in sync.
import { send, rawBody, env } from '../lib/util.js';
import { verifyWebhook } from '../lib/stripe.js';
import { db } from '../lib/db.js';
import { activateFromCheckout } from '../lib/accounts.js';

export const config = { api: { bodyParser: false } };

const STATUS = { active: 'active', trialing: 'active', past_due: 'past_due', unpaid: 'past_due', canceled: 'canceled', incomplete_expired: 'canceled' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const raw = await rawBody(req);
  if (!verifyWebhook(raw, req.headers['stripe-signature'], env('STRIPE_WEBHOOK_SECRET'))) return send(res, 400, { error: 'signature' });
  const event = JSON.parse(raw);
  const o = event.data?.object || {};
  try {
    if (event.type === 'checkout.session.completed') {
      await activateFromCheckout(o);
    } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const status = event.type.endsWith('deleted') ? 'canceled' : (STATUS[o.status] || o.status);
      await db.update('users', { stripe_sub: o.id }, { status });
    } else if (event.type === 'charge.refunded' && o.refunded && o.customer && !o.invoice) {
      // full refund of a one-time purchase -> access ends (subscriptions are handled by the events above)
      const u = await db.one('users', { stripe_customer: o.customer });
      if (u && !u.stripe_sub) await db.update('users', { id: u.id }, { status: 'canceled' });
    } else if (event.type === 'invoice.payment_failed' && o.subscription) {
      await db.update('users', { stripe_sub: o.subscription }, { status: 'past_due' });
    }
    return send(res, 200, { received: true });
  } catch (e) {
    console.error('webhook', event.type, e.message);
    return send(res, 500, { error: 'handler' }); // Stripe will retry
  }
}
