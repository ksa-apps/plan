// One-time setup, run after deploy: POST /api/admin-setup (disabled once STRIPE_WEBHOOK_SECRET is set).
// Creates (or reuses) the نَفَس product, the 3 SAR prices, the customer portal config and the webhook endpoint.
// Returns the webhook signing secret ONCE (only when the endpoint is newly created): paste it into STRIPE_WEBHOOK_SECRET.
import { send, env } from '../lib/util.js';
import { stripe, PLANS } from '../lib/stripe.js';
import { appUrl } from '../lib/accounts.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  // Runs only before the webhook secret is configured (first setup), or with SETUP_SECRET if one is set.
  const bySecret = env('SETUP_SECRET') && req.headers['x-setup-secret'] === env('SETUP_SECRET');
  if (!bySecret && env('STRIPE_WEBHOOK_SECRET')) return send(res, 403, { error: 'already configured' });
  if (!env('STRIPE_SECRET_KEY')) return send(res, 400, { error: 'STRIPE_SECRET_KEY missing' });
  const out = { prices: {} };
  try {
    // product
    const found = await stripe('GET', 'products/search', { query: "metadata['app']:'nafas'" });
    const product = found.data?.[0] || await stripe('POST', 'products', { name: 'نَفَس — برنامج ترك التدخين', metadata: { app: 'nafas' } });
    out.product = product.id;

    // prices (SAR, recurring) with lookup keys
    for (const [key, p] of Object.entries(PLANS)) {
      const ex = await stripe('GET', 'prices', { 'lookup_keys[]': p.lookup, active: 'true', limit: 1 });
      const price = ex.data?.[0] || await stripe('POST', 'prices', {
        product: product.id, currency: 'sar', unit_amount: p.sar * 100, lookup_key: p.lookup,
        recurring: { interval: p.interval, interval_count: p.count }, nickname: `نَفَس ${p.label}`,
      });
      out.prices[key] = price.id;
    }

    // customer portal: cancel + update card
    const cfgs = await stripe('GET', 'billing_portal/configurations', { is_default: 'true', limit: 1 });
    if (!cfgs.data?.length) {
      await stripe('POST', 'billing_portal/configurations', {
        business_profile: { headline: 'إدارة اشتراكك في نَفَس' },
        features: { invoice_history: { enabled: 'true' }, payment_method_update: { enabled: 'true' }, subscription_cancel: { enabled: 'true', mode: 'at_period_end' } },
      });
      out.portal = 'created';
    } else out.portal = 'exists';

    // webhook endpoint
    const url = appUrl('/api/stripe-webhook');
    const hooks = await stripe('GET', 'webhook_endpoints', { limit: 100 });
    const hook = hooks.data?.find(h => h.url === url);
    if (hook) out.webhook = { id: hook.id, note: 'already exists; secret only shown at creation' };
    else {
      const h = await stripe('POST', 'webhook_endpoints', {
        url, enabled_events: { 0: 'checkout.session.completed', 1: 'customer.subscription.updated', 2: 'customer.subscription.deleted', 3: 'invoice.payment_failed' },
      });
      out.webhook = { id: h.id, secret: h.secret };
    }
    return send(res, 200, out);
  } catch (e) {
    return send(res, 500, { error: e.message, partial: out });
  }
}
