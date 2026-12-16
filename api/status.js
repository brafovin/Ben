// Meldet dem Spiel, ob echte Zahlungen eingerichtet sind. Ohne STRIPE_SECRET_KEY und KV bleibt das Spiel im Testmodus.
const kv = require('./_kv');
module.exports = (req, res) => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ configured: !!key && kv.enabled(), mode: key.startsWith('sk_live_') ? 'live' : 'test' });
};
