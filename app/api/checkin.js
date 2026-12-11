// POST {day:'YYYY-MM-DD', count:int, triggers:[...]} -> saves the day's log
import { send, jsonBody, currentUid, ksaDate } from '../lib/util.js';
import { db } from '../lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const uid = currentUid(req);
  if (!uid) return send(res, 401, { error: 'auth' });
  const { day, count, triggers = [] } = await jsonBody(req);
  const today = ksaDate();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(day || '') ? day : today;
  if (d > today) return send(res, 400, { error: 'future' });
  const n = Math.max(0, Math.min(99, parseInt(count, 10) || 0));
  try {
    const u = await db.one('users', { id: uid });
    if (!u || u.status !== 'active') return send(res, 403, { error: 'inactive' });
    const row = await db.upsert('checkins', { user_id: uid, day: d, count: n, triggers: (Array.isArray(triggers) ? triggers : []).slice(0, 8).map(String) }, 'user_id,day');
    return send(res, 200, { ok: true, row });
  } catch (e) {
    console.error('checkin', e.message);
    return send(res, 500, { error: 'server' });
  }
}
