// POST -> Stripe customer portal URL (change plan, update card, cancel)
import { send, currentUid } from '../lib/util.js';
import { db } from '../lib/db.js';
import { stripe } from '../lib/stripe.js';
import { appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const uid = currentUid(req);
  if (!uid) return send(res, 401, { error: 'auth' });
  try {
    const u = await db.one('users', { id: uid });
    if (!u?.stripe_customer) return send(res, 400, { error: 'no_customer' });
    const s = await stripe('POST', 'billing_portal/sessions', { customer: u.stripe_customer, return_url: appUrl('/app') });
    return send(res, 200, { url: s.url });
  } catch (e) {
    console.error('portal', e.message);
    return send(res, 500, { error: 'server' });
  }
}
