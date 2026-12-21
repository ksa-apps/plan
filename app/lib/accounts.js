import { db } from './db.js';
import { sendEmail } from './notify.js';
import { env, ksaDate, sign, normPhone, langOf, localDate } from './util.js';
import { EMAIL } from '../public/content.js';

export const appUrl = (p = '') => `${(env('APP_URL') || (env('VERCEL_PROJECT_PRODUCTION_URL') ? 'https://' + env('VERCEL_PROJECT_PRODUCTION_URL') : '')).replace(/\/$/, '')}${p}`;

export function loginLink(uid) {
  return appUrl(`/api/verify?t=${encodeURIComponent(sign({ uid, k: 'login' }, 30 * 60))}`);
}

// Long-lived private link the buyer saves (WhatsApp / home screen) so they can get back in without email.
export function accessLink(uid) {
  return appUrl(`/api/verify?t=${encodeURIComponent(sign({ uid, k: 'access' }, 365 * 86400))}`);
}

// Called by both the Stripe webhook and the post-checkout redirect. Safe to run twice.
export async function activateFromCheckout(session) {
  if (session.mode === 'subscription' ? session.status !== 'complete' : session.payment_status !== 'paid') return null;
  const email = (session.customer_details?.email || session.customer_email || '').toLowerCase().trim();
  if (!email) return null;
  const vid = session.client_reference_id || session.metadata?.vid || '';
  const lead = vid ? await db.one('leads', { vid }) : null;
  const phone = normPhone(session.customer_details?.phone || lead?.contact || '');

  const patch = {
    email,
    plan: session.metadata?.plan || null,
    status: 'active',
    stripe_customer: session.customer || null,
    stripe_sub: session.subscription || null,
    ...(phone ? { phone } : {}),
  };

  let user = await db.one('users', { email });
  if (user) {
    await db.update('users', { id: user.id }, patch);
    user = { ...user, ...patch };
  } else {
    user = await db.insert('users', { ...patch, quiz: lead?.quiz || {}, start_date: localDate(langOf(patch.plan)) });
  }

  if (!user.welcomed) {
    await db.update('users', { id: user.id }, { welcomed: true });
    try { await sendEmail(email, EMAIL.welcomeSubject, EMAIL.welcomeBody(loginLink(user.id))); }
    catch (e) { console.error('welcome email', e.message); }
  }
  return user;
}
