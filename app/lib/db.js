// Minimal Supabase REST (PostgREST) client using the service-role key. Server-side only.
import { env } from './util.js';

async function call(method, path, body, extraHeaders = {}) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: env('SUPABASE_SERVICE_KEY'),
      // legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys go in apikey only
      ...(env('SUPABASE_SERVICE_KEY').startsWith('eyJ') ? { Authorization: `Bearer ${env('SUPABASE_SERVICE_KEY')}` } : {}),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...extraHeaders,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`db ${method} ${path} ${r.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

const enc = encodeURIComponent;

export const db = {
  async one(table, filters) {
    const q = Object.entries(filters).map(([k, v]) => `${k}=eq.${enc(v)}`).join('&');
    const rows = await call('GET', `${table}?${q}&limit=1`);
    return rows[0] || null;
  },
  list(table, qs) { return call('GET', `${table}?${qs}`); },
  async insert(table, row) { return (await call('POST', table, row))[0]; },
  async upsert(table, row, onConflict) {
    return (await call('POST', `${table}?on_conflict=${onConflict}`, row, { Prefer: 'return=representation,resolution=merge-duplicates' }))[0];
  },
  async update(table, filters, patch) {
    const q = Object.entries(filters).map(([k, v]) => `${k}=eq.${enc(v)}`).join('&');
    return call('PATCH', `${table}?${q}`, patch);
  },
  async remove(table, filters) {
    const q = Object.entries(filters).map(([k, v]) => `${k}=eq.${enc(v)}`).join('&');
    if (!q) throw new Error('db remove without filter');
    return call('DELETE', `${table}?${q}`);
  },
};
