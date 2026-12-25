// Stripe success_url: confirm the session, log the buyer in and open the app.
import { query, redirect, sessionCookie, currentUid } from '../lib/util.js';
import { stripe, PLANS } from '../lib/stripe.js';
import { activateFromCheckout, createdByCheckout, appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  const { sid, n } = query(req);
  let home = '/';
  const retry = () => redirect(res, appUrl(`${home}?pending=1&sid=${encodeURIComponent(sid)}&n=${(parseInt(n, 10) || 0) + 1}`));
  if (!sid || !/^cs_[A-Za-z0-9_]+$/.test(sid)) return redirect(res, appUrl('/'));
  try {
    const session = await stripe('GET', `checkout/sessions/${sid}`);
    if (PLANS[session.metadata?.plan]?.lang === 'fr') home = '/fr';
    const user = await activateFromCheckout(session);
    if (!user) return retry();
    if (currentUid(req) !== user.id && !createdByCheckout(user, session)) return redirect(res, appUrl(`${home}?exists=1`));
    const P = PLANS[session.metadata?.plan] || {};
    const value = P.sar || P.eur || '';
    const base = P.lang === 'fr' ? '/fr/app' : '/app';
    const consent = session.metadata?.consent === '1' ? '&c=1' : '';
    return redirect(res, appUrl(`${base}?new=1&v=${value}${P.trialDays ? '&trial=1' : ''}${consent}&tx=${encodeURIComponent(sid.slice(-12))}`), [sessionCookie(user.id)]);
  } catch (e) {
    console.error('welcome', e.message);
    return retry();
  }
}
