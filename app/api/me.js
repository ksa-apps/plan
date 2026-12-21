// GET -> the signed-in user's profile, quiz answers and check-ins
import { send, currentUid, sessionCookie, langOf, localDate } from '../lib/util.js';
import { accessLink } from '../lib/accounts.js';
import { db } from '../lib/db.js';

export default async function handler(req, res) {
  const uid = currentUid(req);
  if (!uid) return send(res, 401, { error: 'auth' });
  try {
    const u = await db.one('users', { id: uid });
    if (!u) return send(res, 401, { error: 'auth' });
    const checkins = await db.list('checkins', `user_id=eq.${uid}&select=day,count,triggers&order=day.asc`);
    res.setHeader('Set-Cookie', sessionCookie(uid)); // rolling session: active users never get logged out
    return send(res, 200, {
      email: u.email, status: u.status, plan: u.plan, start_date: u.start_date, today: localDate(langOf(u.plan)), lang: langOf(u.plan),
      quiz: u.quiz || {}, checkins, can_manage: !!(u.stripe_customer && u.stripe_sub), has_password: !!u.pw_hash,
      access_link: accessLink(uid),
      trial_ends: ['trial', 'fr_trial'].includes(u.plan) && u.created_at && Date.parse(u.created_at) + 3 * 864e5 > Date.now()
        ? new Date(Date.parse(u.created_at) + 3 * 864e5).toISOString() : null,
    });
  } catch (e) {
    console.error('me', e.message);
    return send(res, 500, { error: 'server' });
  }
}
