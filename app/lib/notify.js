// Email (Resend) and WhatsApp (Meta Cloud API). Both are no-ops that log when not configured.
import { env } from './util.js';

export async function sendEmail(to, subject, text) {
  if (!env('RESEND_API_KEY')) { console.log('[email:dry-run]', to, subject); return { dry: true }; }
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.8;color:#16171a;max-width:560px">${escapeHtml(text).replace(/(https?:\/\/[^\s]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>')}</div>`;
  const r = await fetch(`${env('RESEND_API_BASE', 'https://api.resend.com')}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('EMAIL_FROM', 'نَفَس <hello@example.com>'), to, subject, text, html }),
  });
  if (!r.ok) throw new Error(`email ${r.status}: ${await r.text()}`);
  return r.json();
}

// WhatsApp needs an approved template. Template params: [day, lesson title, link].
export async function sendWhatsApp(phone, params) {
  if (!env('WA_TOKEN') || !env('WA_PHONE_ID') || !env('WA_TEMPLATE') || !phone) return { skipped: true };
  const r = await fetch(`https://graph.facebook.com/v21.0/${env('WA_PHONE_ID')}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('WA_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: phone, type: 'template',
      template: { name: env('WA_TEMPLATE'), language: { code: 'ar' }, components: [{ type: 'body', parameters: params.map(t => ({ type: 'text', text: String(t) })) }] },
    }),
  });
  if (!r.ok) console.error('whatsapp', r.status, await r.text());
  return { ok: r.ok };
}

function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
