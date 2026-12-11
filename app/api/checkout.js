// POST {plan:'m1'|'m3'|'y1', contact, quiz, vid} from the funnel -> {url} of Stripe Checkout
import { cors, send, jsonBody, env, isEmail } from '../lib/util.js';
import { stripe, PLANS, priceId } from '../lib/stripe.js';
import { db } from '../lib/db.js';
import { appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const { plan, contact = '', quiz = {}, vid } = await jsonBody(req);
  if (!PLANS[plan]) return send(res, 400, { error: 'plan' });
  const id = String(vid || '').slice(0, 64) || `v_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  try {
    // keep quiz answers server-side; Stripe metadata is size-limited
    const clean = Object.fromEntries(Object.entries(quiz).filter(([k]) => !k.startsWith('_')).slice(0, 40));
    await db.upsert('leads', { vid: id, contact: String(contact).slice(0, 120), quiz: clean }, 'vid');

    const price = await priceId(plan);
    if (!price) throw new Error('price not set up');
    const session = await stripe('POST', 'checkout/sessions', {
      mode: 'subscription',
      line_items: { 0: { price, quantity: 1 } },
      client_reference_id: id,
      customer_email: isEmail(contact) ? contact.trim() : undefined,
      phone_number_collection: { enabled: 'true' },
      allow_promotion_codes: 'true',
      locale: 'auto',
      custom_text: { submit: { message: 'ضمان استرجاع خلال ٣٠ يوم من أول دفعة. يتجدد تلقائيًا وتقدر تلغي أي وقت. للاسترجاع: aestheticssimple@gmail.com — الشروط: ' + appUrl('/terms') } },
      metadata: { vid: id, plan },
      subscription_data: { metadata: { vid: id, plan } },
      success_url: appUrl('/api/welcome?sid={CHECKOUT_SESSION_ID}'),
      cancel_url: env('FUNNEL_URL', 'https://ksa-apps.github.io/plan/smoking.html') + '?canceled=1',
    });
    return send(res, 200, { url: session.url });
  } catch (e) {
    console.error('checkout', e.message);
    return send(res, 500, { error: 'checkout' });
  }
}
