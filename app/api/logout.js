import { redirect, clearCookie } from '../lib/util.js';
import { appUrl } from '../lib/accounts.js';

export default function handler(req, res) {
  return redirect(res, appUrl('/'), [clearCookie]);
}
