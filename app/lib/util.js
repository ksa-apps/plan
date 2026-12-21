import crypto from 'node:crypto';

export const env = (k, d = '') => process.env[k] ?? d;

// Internal signing secret: SESSION_SECRET if set, otherwise derived from the Supabase service key (never exposed).
let _sk;
export function sessionSecret() {
  if (_sk) return _sk;
  const base = env('SESSION_SECRET') || env('SUPABASE_SERVICE_KEY');
  if (!base) throw new Error('no secret configured');
  return (_sk = crypto.createHash('sha256').update('nafas-session:' + base).digest('hex'));
}

const ALLOWED_ORIGINS = () => env('ALLOWED_ORIGINS', 'https://ksa-apps.github.io').split(',').map(s => s.trim());

export function cors(req, res) {
  const o = req.headers.origin;
  if (o && ALLOWED_ORIGINS().includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return true; }
  return false;
}

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export function redirect(res, url, cookies = []) {
  if (cookies.length) res.setHeader('Set-Cookie', cookies);
  res.statusCode = 302;
  res.setHeader('Location', url);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}

export async function rawBody(req) {
  if (req.rawBody) return req.rawBody;
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return (req.rawBody = Buffer.concat(chunks).toString('utf8'));
}

export async function jsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const t = await rawBody(req);
  try { return t ? JSON.parse(t) : {}; } catch { return {}; }
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

// ---------- signed tokens (HMAC) ----------
const b64u = b => Buffer.from(b).toString('base64url');
export function sign(payload, ttlSec) {
  const body = b64u(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec }));
  const mac = crypto.createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}
export function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const good = crypto.createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() / 1000 ? p : null;
  } catch { return null; }
}

const SESSION_DAYS = 60;
export const sessionCookie = uid =>
  `nafas=${sign({ uid }, SESSION_DAYS * 86400)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
export const clearCookie = 'nafas=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';

export function currentUid(req) {
  const c = Object.fromEntries((req.headers.cookie || '').split(';').map(s => s.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, v.join('=')]));
  return verify(c.nafas)?.uid || null;
}

// Saudi local date (UTC+3) as YYYY-MM-DD
export function ksaDate(d = new Date()) {
  return new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
}

// User's language from their plan key (French plans start with "fr_")
export const langOf = plan => (String(plan || '').startsWith('fr_') ? 'fr' : 'ar');

// Local date for the user's market as YYYY-MM-DD (Saudi = UTC+3, France = Europe/Paris)
export function localDate(lang, d = new Date()) {
  if (lang === 'fr') return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return ksaDate(d);
}

export const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
export function normPhone(s) {
  let d = String(s || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('05') && d.length === 10) d = '966' + d.slice(1);
  if (d.startsWith('5') && d.length === 9) d = '966' + d;
  return d.length >= 9 ? d : '';
}

// ---------- passwords (scrypt, built into Node) ----------
const SCRYPT = { N: 16384, r: 8, p: 1 };
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `s1$${salt.toString('base64url')}$${crypto.scryptSync(String(pw), salt, 32, SCRYPT).toString('base64url')}`;
}
export function checkPassword(pw, stored) {
  const [v, salt, hash] = String(stored || '').split('$');
  if (v !== 's1' || !salt || !hash) return false;
  const a = crypto.scryptSync(String(pw), Buffer.from(salt, 'base64url'), 32, SCRYPT), b = Buffer.from(hash, 'base64url');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const PW_MIN = 6;
