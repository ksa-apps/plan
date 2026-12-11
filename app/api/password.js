// POST {password} -> sets or changes the signed-in user's password
import { send, jsonBody, currentUid, hashPassword, PW_MIN } from '../lib/util.js';
import { db } from '../lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const uid = currentUid(req);
  if (!uid) return send(res, 401, { error: 'auth' });
  const { password } = await jsonBody(req);
  if (typeof password !== 'string' || password.length < PW_MIN || password.length > 200) return send(res, 400, { error: 'short' });
  try {
    await db.update('users', { id: uid }, { pw_hash: hashPassword(password), pw_fails: 0, pw_locked_until: null });
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('password', e.message);
    return send(res, 500, { error: 'server' });
  }
}
