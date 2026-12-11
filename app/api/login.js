// POST {email} -> emails a one-time login link if the email belongs to a customer. Always answers ok.
import { send, jsonBody, isEmail } from '../lib/util.js';
import { db } from '../lib/db.js';
import { sendEmail } from '../lib/notify.js';
import { loginLink } from '../lib/accounts.js';
import { EMAIL } from '../public/content.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const { email } = await jsonBody(req);
  if (!isEmail(email)) return send(res, 400, { error: 'email' });
  try {
    const user = await db.one('users', { email: email.toLowerCase().trim() });
    if (user) await sendEmail(user.email, EMAIL.loginSubject, EMAIL.loginBody(loginLink(user.id)));
  } catch (e) { console.error('login', e.message); }
  return send(res, 200, { ok: true });
}
