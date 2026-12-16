// Prüft eine Zahlung serverseitig bei Stripe und löst sie genau einmal ein (Schutz vor doppelten Gutschriften).
const PACKS = require('./_packs'), kv = require('./_kv');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!process.env.STRIPE_SECRET_KEY || !kv.enabled()) return res.status(503).json({ paid: false, error: 'not_configured' });
    const { order, sid } = req.query || {}; if (!/^ord_[a-z0-9_]{8,64}$/.test(order || '') || !/^cs_[A-Za-z0-9_]+$/.test(sid || '')) return res.status(400).json({ paid: false });
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY), s = await stripe.checkout.sessions.retrieve(sid);
    const ok = s.payment_status === 'paid' && s.client_reference_id === order && s.metadata && s.metadata.orderId === order && PACKS[s.metadata.packId];
    if (!ok) return res.status(200).json({ paid: false });
    const first = await kv.setOnce('redeemed:' + order, '1');
    res.status(200).json({ paid: true, redeemed: !first, packId: s.metadata.packId, coins: PACKS[s.metadata.packId].coins, mode: s.livemode ? 'live' : 'test' });
  } catch (e) { res.status(500).json({ paid: false, error: 'verify_failed' }); }
};
