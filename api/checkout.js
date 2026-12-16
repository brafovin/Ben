// Legt eine Stripe-Checkout-Sitzung an. Preis und Coin-Menge kommen aus _packs.js, nie vom Client.
const PACKS = require('./_packs'), kv = require('./_kv');
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    if (!process.env.STRIPE_SECRET_KEY || !kv.enabled()) return res.status(503).json({ error: 'not_configured' });
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const { orderId, packId } = req.body || {}; const pack = PACKS[packId];
    if (!pack || !/^ord_[a-z0-9_]{8,64}$/.test(orderId || '')) return res.status(400).json({ error: 'bad_request' });
    const origin = process.env.PUBLIC_URL || `https://${req.headers.host}`;
    const s = await stripe.checkout.sessions.create({
      mode: 'payment', client_reference_id: orderId, metadata: { orderId, packId },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: pack.cents, product_data: { name: `${pack.coins.toLocaleString('de-DE')} Coins (virtuell)` } } }],
      success_url: `${origin}/?order=${orderId}&sid={CHECKOUT_SESSION_ID}`, cancel_url: `${origin}/?cancel=1`,
    });
    res.status(200).json({ url: s.url });
  } catch (e) { res.status(500).json({ error: 'checkout_failed' }); }
};
