// GET ?t=<login token> -> sets session cookie and opens the app
import { query, verify, redirect, sessionCookie } from '../lib/util.js';
import { appUrl } from '../lib/accounts.js';

export default function handler(req, res) {
  const p = verify(query(req).t);
  if (!p || p.k !== 'login') return redirect(res, appUrl('/?expired=1'));
  return redirect(res, appUrl('/app'), [sessionCookie(p.uid)]);
}
