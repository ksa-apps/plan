// POST {email, password} -> signs in with email + password (no email is sent).
// POST {email} alone -> emails a one-time login link (only works once an email sender is configured).
import { send, jsonBody, isEmail, sessionCookie } from '../lib/util.js';
import { db } from '../lib/db.js';
import { sendEmail } from '../lib/notify.js';
import { loginLink, passwordLogin } from '../lib/accounts.js';
import { EMAIL } from '../public/content.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const { email, password } = await jsonBody(req);
  if (!isEmail(email)) return send(res, 400, { error: 'email' });
  const addr = email.toLowerCase().trim();
  try {
    if (typeof password === 'string') {
      const r = await passwordLogin(addr, password);
      if (r.error) return send(res, r.error === 'locked' ? 429 : 401, { error: r.error });
      res.setHeader('Set-Cookie', sessionCookie(r.user.id));
      return send(res, 200, { ok: true });
    }

    const user = await db.one('users', { email: addr });
    if (user) await sendEmail(user.email, EMAIL.loginSubject, EMAIL.loginBody(loginLink(user.id)));
  } catch (e) { console.error('login', e.message); return send(res, 500, { error: 'server' }); }
  return send(res, 200, { ok: true });
}
