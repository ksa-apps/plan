// POST -> Stripe customer portal URL (change plan, update card, cancel)
import { send, currentUid, jsonBody, langOf } from '../lib/util.js';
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
    const { flow } = await jsonBody(req).catch(() => ({}));
    const back = appUrl(langOf(u.plan) === 'fr' ? '/fr/app?card=1' : '/app');
    const params = { customer: u.stripe_customer, return_url: back };
    if (flow === 'card' && u.stripe_sub) params.flow_data = { type: 'payment_method_update', after_completion: { type: 'redirect', redirect: { return_url: back } } };
    const s = await stripe('POST', 'billing_portal/sessions', params);
    return send(res, 200, { url: s.url });
  } catch (e) {
    console.error('portal', e.message);
    return send(res, 500, { error: 'server' });
  }
}
