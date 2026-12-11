// Stripe success_url: confirm the session, log the buyer in and open the app.
import { query, redirect, sessionCookie } from '../lib/util.js';
import { stripe, PLANS } from '../lib/stripe.js';
import { activateFromCheckout, appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  const { sid } = query(req);
  if (!sid || !/^cs_[A-Za-z0-9_]+$/.test(sid)) return redirect(res, appUrl('/'));
  try {
    const session = await stripe('GET', `checkout/sessions/${sid}`);
    const user = await activateFromCheckout(session);
    if (!user) return redirect(res, appUrl('/?pending=1'));
    const value = PLANS[session.metadata?.plan]?.sar || '';
    return redirect(res, appUrl(`/app?new=1&v=${value}&tx=${encodeURIComponent(sid.slice(-12))}`), [sessionCookie(user.id)]);
  } catch (e) {
    console.error('welcome', e.message);
    return redirect(res, appUrl('/?pending=1'));
  }
}
