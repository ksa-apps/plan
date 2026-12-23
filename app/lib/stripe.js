// Minimal Stripe API client (form-encoded) + webhook signature check.
import crypto from 'node:crypto';
import { env } from './util.js';

function form(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return out.join('&');
}

export async function stripe(method, path, params) {
  const base = env('STRIPE_API_BASE', 'https://api.stripe.com');
  const url = `${base}/v1/${path}${method === 'GET' && params ? '?' + form(params) : ''}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: method === 'GET' ? undefined : form(params || {}),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`stripe ${path}: ${data.error?.message || r.status}`);
  return data;
}

export function verifyWebhook(raw, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')).map(([k, ...v]) => [k, v.join('=')]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  const sigs = header.split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

// Plan keys used by the funnel. Prices are created by /api/admin-setup with these lookup keys.
export const PLANS = {
  m1: { lookup: 'nafas_m1', sar: 49, label: 'شهر', interval: 'month', count: 1 },
  m3: { lookup: 'nafas_m3', sar: 99, label: '٣ شهور', interval: 'month', count: 3 },
  y1: { lookup: 'nafas_y1', sar: 199, label: 'سنة', interval: 'year', count: 1 },
  // One-time payment for the full program (no subscription). Uses the Nafas product of nafas_m1.
  once: { sar: 49, label: 'البرنامج كامل', oneTime: true },
  // 3-day free trial (card required), then the 49 SAR monthly price
  // France: 3-day free trial, then 8.99 EUR / month (product "Souffle", price lookup key souffle_m1)
  fr_trial: { lookup: 'souffle_m1', eur: 8.99, currency: 'eur', label: 'Mensuel après essai', interval: 'month', count: 1, trialDays: 3, lang: 'fr', noCard: true },
  trial: { lookup: 'nafas_m1', sar: 49, label: 'شهري بعد تجربة مجانية', interval: 'month', count: 1, trialDays: 3 },
};

let productCache = null;
export async function nafasProduct() {
  if (productCache) return productCache;
  const r = await stripe('GET', 'prices', { 'lookup_keys[]': PLANS.m1.lookup, limit: 1 });
  return (productCache = r.data?.[0]?.product || null);
}

const priceCache = {};
export async function priceId(plan) {
  const p = PLANS[plan];
  if (!p || !p.lookup) return null;
  if (priceCache[plan]) return priceCache[plan];
  const r = await stripe('GET', 'prices', { 'lookup_keys[]': p.lookup, active: 'true', limit: 1 });
  return (priceCache[plan] = r.data?.[0]?.id || null);
}
