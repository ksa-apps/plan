// POST {plan:'fr_trial'|'trial'|'once'|'m1'|'m3'|'y1', contact, quiz, vid, consent} from the funnel -> {url} of Stripe Checkout
import { cors, send, jsonBody, env, isEmail } from '../lib/util.js';
import { stripe, PLANS, priceId, nafasProduct } from '../lib/stripe.js';
import { db } from '../lib/db.js';
import { appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const { plan, contact = '', quiz = {}, vid, consent } = await jsonBody(req);
  if (!PLANS[plan]) return send(res, 400, { error: 'plan' });
  const id = String(vid || '').slice(0, 64) || `v_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  try {
    // keep quiz answers server-side; Stripe metadata is size-limited
    const clean = Object.fromEntries(Object.entries(quiz).filter(([k]) => !k.startsWith('_')).slice(0, 40));
    await db.upsert('leads', { vid: id, contact: String(contact).slice(0, 120), quiz: clean }, 'vid');

    const P = PLANS[plan];
    const common = {
      client_reference_id: id,
      customer_email: isEmail(contact) ? contact.trim() : undefined,
      allow_promotion_codes: 'true',
      locale: P.lang === 'fr' ? 'fr' : 'auto',
      metadata: { vid: id, plan, ...(consent ? { consent: '1' } : {}) },
      success_url: appUrl('/api/welcome?sid={CHECKOUT_SESSION_ID}'),
      cancel_url: (P.lang === 'fr' ? 'https://ksa-apps.github.io/plan/arreter.html' : env('FUNNEL_URL', 'https://ksa-apps.github.io/plan/smoking.html')) + '?canceled=1',
    };
    let session;
    if (P.oneTime) {
      const product = await nafasProduct();
      if (!product) throw new Error('product not set up');
      session = await stripe('POST', 'checkout/sessions', {
        ...common,
        mode: 'payment',
        line_items: { 0: { price_data: { currency: 'sar', unit_amount: String(P.sar * 100), product }, quantity: 1 } },
        customer_creation: 'always',
        payment_intent_data: { statement_descriptor_suffix: 'NAFAS', metadata: { vid: id, plan } },
        custom_text: { submit: { message: 'دفعة وحدة بدون اشتراك أو تجديد. ضمان استرجاع خلال ٣٠ يوم: aestheticssimple@gmail.com — الشروط: ' + appUrl('/terms') } },
      });
    } else if (P.trialDays) {
      const price = await priceId(plan);
      if (!price) throw new Error('price not set up');
      const trialParams = {
        ...common,
        mode: 'subscription',
        line_items: { 0: { price, quantity: 1 } },
        payment_method_collection: P.noCard ? 'if_required' : 'always',
        subscription_data: {
          trial_period_days: String(P.trialDays),
          trial_settings: { end_behavior: { missing_payment_method: 'cancel' } },
          metadata: { vid: id, plan },
        },
        custom_text: { submit: { message: P.lang === 'fr'
          ? `Aucune carte bancaire demandée. Souffle est gratuit pendant ${P.trialDays} jours. Pour continuer ensuite (${String(P.eur).replace('.', ',')} € par mois, sans engagement), tu ajouteras ta carte depuis l'appli. Sans carte, l'essai s'arrête tout seul, sans aucun frais. Aide : souffle.programme@gmail.com — Conditions : ` + appUrl('/fr/conditions')
          : `مجانًا ${P.trialDays} أيام، وما راح نخصم شي اليوم. بعدها ${P.sar} ر.س شهريًا تلقائيًا حتى تلغي. تقدر تلغي أي وقت قبل نهاية التجربة من «حسابي» في التطبيق. للمساعدة: aestheticssimple@gmail.com — الشروط: ` + appUrl('/terms') } },
      };
      if (P.lang === 'fr') {
        try { session = await stripe('POST', 'checkout/sessions', { ...trialParams, branding_settings: { display_name: 'Souffle' } }); }
        catch (e) { console.error('checkout branding', e.message); }
      }
      if (!session) session = await stripe('POST', 'checkout/sessions', trialParams);
    } else {
      const price = await priceId(plan);
      if (!price) throw new Error('price not set up');
      session = await stripe('POST', 'checkout/sessions', {
        ...common,
        mode: 'subscription',
        line_items: { 0: { price, quantity: 1 } },
        custom_text: { submit: { message: 'ضمان استرجاع خلال ٣٠ يوم من أول دفعة. يتجدد تلقائيًا وتقدر تلغي أي وقت. للاسترجاع: aestheticssimple@gmail.com — الشروط: ' + appUrl('/terms') } },
        subscription_data: { metadata: { vid: id, plan } },
      });
    }
    return send(res, 200, { url: session.url });
  } catch (e) {
    console.error('checkout', e.message);
    return send(res, 500, { error: 'checkout' });
  }
}
