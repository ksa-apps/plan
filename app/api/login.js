// POST {email, password} -> signs in with email + password (no email is sent).
// POST {email} alone -> emails a one-time login link (only works once an email sender is configured).
import { send, jsonBody, isEmail, checkPassword, sessionCookie } from '../lib/util.js';
import { db } from '../lib/db.js';
import { sendEmail } from '../lib/notify.js';
import { loginLink } from '../lib/accounts.js';
import { EMAIL } from '../public/content.js';

const MAX_FAILS = 8, LOCK_MIN = 15;

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const { email, password } = await jsonBody(req);
  if (!isEmail(email)) return send(res, 400, { error: 'email' });
  const addr = email.toLowerCase().trim();
  try {
    const user = await db.one('users', { email: addr });

    if (typeof password === 'string') {
      if (user?.pw_locked_until && Date.parse(user.pw_locked_until) > Date.now()) return send(res, 429, { error: 'locked' });
      if (!user || !checkPassword(password, user.pw_hash)) {
        if (user?.pw_hash) {
          const fails = (user.pw_fails || 0) + 1;
          await db.update('users', { id: user.id }, fails >= MAX_FAILS
            ? { pw_fails: 0, pw_locked_until: new Date(Date.now() + LOCK_MIN * 60e3).toISOString() }
            : { pw_fails: fails });
        }
        return send(res, 401, { error: 'wrong' });
      }
      if (user.pw_fails) await db.update('users', { id: user.id }, { pw_fails: 0, pw_locked_until: null });
      res.setHeader('Set-Cookie', sessionCookie(user.id));
      return send(res, 200, { ok: true });
    }

    if (user) await sendEmail(user.email, EMAIL.loginSubject, EMAIL.loginBody(loginLink(user.id)));
  } catch (e) { console.error('login', e.message); return send(res, 500, { error: 'server' }); }
  return send(res, 200, { ok: true });
}
