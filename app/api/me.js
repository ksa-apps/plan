// GET -> the signed-in user's profile, quiz answers and check-ins
import { send, currentUid, sessionCookie, langOf, localDate } from '../lib/util.js';
import { accessLink } from '../lib/accounts.js';
import { appApi } from '../lib/appapi.js';
import { db } from '../lib/db.js';
import { stripe, PLANS } from '../lib/stripe.js';

async function hasCard(u) {
  if (!PLANS[u.plan]?.noCard || !u.stripe_sub) return null;
  try {
    const sub = await stripe('GET', `subscriptions/${u.stripe_sub}`, { 'expand[]': 'customer' });
    return !!(sub.default_payment_method || sub.customer?.invoice_settings?.default_payment_method);
  } catch (e) { console.error('me card', e.message); return null; }
}

export default async function handler(req, res) {
  if (req.method === 'POST') return appApi(req, res); // iOS app
  const uid = currentUid(req);
  if (!uid) return send(res, 401, { error: 'auth' });
  try {
    const u = await db.one('users', { id: uid });
    if (!u) return send(res, 401, { error: 'auth' });
    const checkins = await db.list('checkins', `user_id=eq.${uid}&select=day,count,triggers&order=day.asc`);
    const trialEnds = ['trial', 'fr_trial'].includes(u.plan) && u.created_at && Date.parse(u.created_at) + 3 * 864e5 > Date.now()
      ? new Date(Date.parse(u.created_at) + 3 * 864e5).toISOString() : null;
    const has_card = trialEnds ? await hasCard(u) : null;
    res.setHeader('Set-Cookie', sessionCookie(uid)); // rolling session: active users never get logged out
    return send(res, 200, {
      email: u.email, status: u.status, plan: u.plan, start_date: u.start_date, today: localDate(langOf(u.plan)), lang: langOf(u.plan),
      quiz: u.quiz || {}, checkins, can_manage: !!(u.stripe_customer && u.stripe_sub), has_password: !!u.pw_hash,
      access_link: accessLink(uid),
      trial_ends: trialEnds, has_card,
    });
  } catch (e) {
    console.error('me', e.message);
    return send(res, 500, { error: 'server' });
  }
}
