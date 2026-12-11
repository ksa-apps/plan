// GET ?t=<login token (30 min, from email) or private access link (1 year, saved by the user)> -> sets session cookie and opens the app
import { query, verify, redirect, sessionCookie } from '../lib/util.js';
import { appUrl } from '../lib/accounts.js';

export default function handler(req, res) {
  const p = verify(query(req).t);
  if (!p || !['login', 'access'].includes(p.k)) return redirect(res, appUrl('/?expired=1'));
  return redirect(res, appUrl('/app'), [sessionCookie(p.uid)]);
}
