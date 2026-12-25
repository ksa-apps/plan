import { db } from './db.js';
import { sendEmail } from './notify.js';
import { env, ksaDate, sign, normPhone, langOf, localDate, checkPassword } from './util.js';
import { EMAIL } from '../public/content.js';
import { stripe, PLANS } from './stripe.js';

export const appUrl = (p = '') => `${(env('APP_URL') || (env('VERCEL_PROJECT_PRODUCTION_URL') ? 'https://' + env('VERCEL_PROJECT_PRODUCTION_URL') : '')).replace(/\/$/, '')}${p}`;

export function loginLink(uid) {
  return appUrl(`/api/verify?t=${encodeURIComponent(sign({ uid, k: 'login' }, 30 * 60))}`);
}

// Long-lived private link the buyer saves (WhatsApp / home screen) so they can get back in without email.
export function accessLink(uid) {
  return appUrl(`/api/verify?t=${encodeURIComponent(sign({ uid, k: 'access' }, 365 * 86400))}`);
}

// True only if this checkout created the account. An email typed at checkout proves nothing by itself,
// so it must never open an account that already existed.
export function createdByCheckout(user, session) {
  return !!session.created && Date.parse(user.created_at) >= session.created * 1000
    && (user.stripe_sub || null) === (session.subscription || null);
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
  if (user && PLANS[patch.plan]?.noCard && user.status === 'active' && user.stripe_sub && user.stripe_sub !== patch.stripe_sub) {
    // This email already has a running trial or subscription: keep it untouched and drop the duplicate card-free trial.
    try { await stripe('DELETE', `subscriptions/${patch.stripe_sub}`); } catch (e) { console.error('duplicate trial', e.message); }
    return user;
  }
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

const MAX_FAILS = 8, LOCK_MIN = 15;
// Checks email + password with the lockout rules. Returns {user} or {error: 'locked' | 'wrong'}.
export async function passwordLogin(email, password) {
  const user = await db.one('users', { email: String(email).toLowerCase().trim() });
  if (user?.pw_locked_until && Date.parse(user.pw_locked_until) > Date.now()) return { error: 'locked' };
  if (!user || !checkPassword(password, user.pw_hash)) {
    if (user?.pw_hash) {
      const fails = (user.pw_fails || 0) + 1;
      await db.update('users', { id: user.id }, fails >= MAX_FAILS
        ? { pw_fails: 0, pw_locked_until: new Date(Date.now() + LOCK_MIN * 60e3).toISOString() }
        : { pw_fails: fails });
    }
    return { error: 'wrong' };
  }
  if (user.pw_fails) await db.update('users', { id: user.id }, { pw_fails: 0, pw_locked_until: null });
  return { user };
}
