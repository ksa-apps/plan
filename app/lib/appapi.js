// API for the Souffle iOS app: POST /api/me with {action, ...}. Same accounts as the web app (public.users + checkins).
// The app sends its token as "Authorization: Bearer <token>". No cookies.
import { send, jsonBody, isEmail, hashPassword, sign, verify, localDate, langOf, PW_MIN } from './util.js';
import { db } from './db.js';
import { stripe } from './stripe.js';
import { passwordLogin } from './accounts.js';

const APP_PLAN = 'fr_ios'; // account created in the app. Paid through Apple, so it gives no web access.
const TOKEN_DAYS = 365;
const MAX_DAYS = 400;

const token = uid => sign({ uid, k: 'app' }, TOKEN_DAYS * 86400);
function appUid(req) {
  const p = verify(String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  return p?.k === 'app' ? p.uid : null;
}

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

function cleanQuiz(q) {
  const out = {};
  for (const [k, v] of Object.entries(isObj(q) ? q : {}).slice(0, 40)) {
    if (!/^[a-z_]{1,20}$/.test(k) || k === 'lessons_done') continue;
    if (typeof v === 'string') out[k] = v.slice(0, 200);
    else if (Array.isArray(v)) out[k] = v.slice(0, 12).map(x => String(x).slice(0, 200));
  }
  return out;
}
const cleanLessons = l => [...new Set((Array.isArray(l) ? l : []).filter(i => Number.isInteger(i) && i >= 0 && i < 100))].sort((a, b) => a - b);

function cleanLogs(uid, logs) {
  const max = shift(localDate('fr'), 1); // a phone can be a few hours ahead of Paris
  return Object.entries(isObj(logs) ? logs : {})
    .filter(([d, l]) => isDay(d) && d <= max && isObj(l)).slice(0, MAX_DAYS)
    .map(([day, l]) => ({
      user_id: uid, day,
      count: Math.max(0, Math.min(99, parseInt(l.count, 10) || 0)),
      triggers: (Array.isArray(l.triggers) ? l.triggers : []).slice(0, 8).map(t => String(t).slice(0, 100)),
    }));
}
const cleanStart = d => (isDay(String(d || '')) && d <= shift(localDate('fr'), 1) && d >= shift(localDate('fr'), -MAX_DAYS) ? d : null);

async function payload(u) {
  const checkins = await db.list('checkins', `user_id=eq.${u.id}&select=day,count,triggers&order=day.asc`);
  const { lessons_done, ...quiz } = u.quiz || {};
  return {
    user: { id: u.id, email: u.email },
    web_access: u.status === 'active' && u.plan !== APP_PLAN, // active trial or subscription bought on the website
    profile: Object.keys(quiz).length ? { quiz, startDate: u.start_date } : null,
    logs: Object.fromEntries(checkins.map(c => [c.day, { count: c.count, triggers: c.triggers || [] }])),
    lessonsDone: cleanLessons(lessons_done),
  };
}

const actions = {
  async login(req, res, b) {
    if (!isEmail(b.email) || typeof b.password !== 'string') return send(res, 400, { error: 'invalid' });
    const r = await passwordLogin(b.email, b.password);
    if (r.error) return send(res, r.error === 'locked' ? 429 : 401, { error: r.error });
    if (langOf(r.user.plan) !== 'fr') return send(res, 403, { error: 'other_app' }); // Arabic web accounts
    return send(res, 200, { token: token(r.user.id), ...(await payload(r.user)) });
  },

  async signup(req, res, b) {
    if (!isEmail(b.email) || String(b.email).length > 200) return send(res, 400, { error: 'email' });
    if (typeof b.password !== 'string' || b.password.length < PW_MIN || b.password.length > 200) return send(res, 400, { error: 'short' });
    const email = b.email.toLowerCase().trim();
    if (await db.one('users', { email })) return send(res, 409, { error: 'exists' });
    let u;
    try {
      u = await db.insert('users', {
        email, plan: APP_PLAN, status: 'app', pw_hash: hashPassword(b.password), welcomed: true,
        quiz: { ...cleanQuiz(b.profile?.quiz), lessons_done: cleanLessons(b.lessonsDone) },
        start_date: cleanStart(b.profile?.startDate) || localDate('fr'),
      });
    } catch (e) {
      if (/ 409:/.test(e.message)) return send(res, 409, { error: 'exists' }); // two taps at the same time
      throw e;
    }
    const rows = cleanLogs(u.id, b.logs);
    if (rows.length) await db.upsert('checkins', rows, 'user_id,day');
    return send(res, 200, { token: token(u.id), ...(await payload(u)) });
  },

  // Saves what the app sends (only the fields present), then returns everything stored. For a given day the app's value wins.
  async sync(req, res, b, u) {
    const patch = {};
    const newQuiz = cleanQuiz(b.profile?.quiz);
    const hasQuiz = Object.keys(newQuiz).length > 0;
    if (hasQuiz || Array.isArray(b.lessonsDone)) {
      const { lessons_done, ...oldQuiz } = u.quiz || {};
      patch.quiz = {
        ...(hasQuiz ? newQuiz : oldQuiz),
        lessons_done: cleanLessons([...(lessons_done || []), ...(Array.isArray(b.lessonsDone) ? b.lessonsDone : [])]),
      };
    }
    if (hasQuiz && cleanStart(b.profile.startDate)) patch.start_date = b.profile.startDate;
    if (Object.keys(patch).length) await db.update('users', { id: u.id }, patch);
    const rows = cleanLogs(u.id, b.logs);
    if (rows.length) await db.upsert('checkins', rows, 'user_id,day');
    return send(res, 200, await payload({ ...u, ...patch }));
  },

  // Required by Apple. Asks for the password again. Stops a web subscription first, so nobody is billed after deleting.
  async delete(req, res, b, u) {
    const r = await passwordLogin(u.email, String(b.password || ''));
    if (r.error) return send(res, r.error === 'locked' ? 429 : 401, { error: r.error });
    if (u.stripe_sub && u.status !== 'canceled') {
      try { await stripe('DELETE', `subscriptions/${u.stripe_sub}`); }
      catch (e) { if (!/No such subscription/i.test(e.message)) throw e; }
    }
    await db.remove('leads', { contact: u.email });
    await db.remove('users', { id: u.id }); // checkins are removed with the user (on delete cascade)
    return send(res, 200, { ok: true });
  },
};

export async function appApi(req, res) {
  const b = await jsonBody(req);
  const run = Object.hasOwn(actions, String(b.action)) ? actions[b.action] : null;
  if (!run) return send(res, 400, { error: 'action' });
  try {
    if (b.action === 'login' || b.action === 'signup') return await run(req, res, b);
    const uid = appUid(req);
    const u = uid && await db.one('users', { id: uid });
    if (!u) return send(res, 401, { error: 'auth' });
    return await run(req, res, b, u);
  } catch (e) {
    console.error('app', b.action, e.message);
    return send(res, 500, { error: 'server' });
  }
}
