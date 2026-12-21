import { redirect, clearCookie, query } from '../lib/util.js';
import { appUrl } from '../lib/accounts.js';

export default function handler(req, res) {
  const to = query(req).to === '/fr' ? '/fr' : '/';
  return redirect(res, appUrl(to), [clearCookie]);
}
