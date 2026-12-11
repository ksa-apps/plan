// Daily (Vercel Cron): send each active user today's lesson by email (and WhatsApp when configured).
import { send, env, ksaDate } from '../lib/util.js';
import { db } from '../lib/db.js';
import { sendEmail, sendWhatsApp } from '../lib/notify.js';
import { appUrl } from '../lib/accounts.js';
import { LESSONS, BASELINE, EMAIL, dailyTarget } from '../public/content.js';

export function dayNumber(start, today) {
  return Math.floor((Date.parse(today) - Date.parse(start)) / 86400e3) + 1;
}

export default async function handler(req, res) {
  // With CRON_SECRET set, Vercel sends it as a Bearer token. Without it, only accept Vercel's cron runner.
  const okAuth = env('CRON_SECRET') ? req.headers.authorization === `Bearer ${env('CRON_SECRET')}` : /vercel-cron/i.test(req.headers['user-agent'] || '');
  if (!okAuth) return send(res, 401, { error: 'auth' });
  const today = ksaDate();
  const users = await db.list('users', 'status=eq.active&select=id,email,phone,quiz,start_date,last_email_day');
  let sent = 0, skipped = 0, failed = 0;
  for (const u of users) {
    const day = dayNumber(u.start_date, today);
    if (day < 1 || day > LESSONS.length || day <= (u.last_email_day || 0)) { skipped++; continue; }
    const lesson = LESSONS[day - 1];
    const base = BASELINE[u.quiz?.amount] || BASELINE['٥–١٠'];
    try {
      await sendEmail(u.email, EMAIL.dailySubject(day, lesson), EMAIL.dailyBody(day, lesson, dailyTarget(base.n, day), base.unit, appUrl('/app')));
      await sendWhatsApp(u.phone, [day, lesson.t, appUrl('/app')]);
      await db.update('users', { id: u.id }, { last_email_day: day });
      sent++;
    } catch (e) { failed++; console.error('daily', u.id, e.message); }
  }
  return send(res, 200, { today, sent, skipped, failed });
}
