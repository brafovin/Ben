// Minimaler Redis-Zugriff über die REST-API von Upstash/Vercel KV (Umgebungsvariablen KV_REST_API_URL und KV_REST_API_TOKEN).
const url = process.env.KV_REST_API_URL, token = process.env.KV_REST_API_TOKEN;
exports.enabled = () => !!(url && token);
// Setzt den Schlüssel nur, wenn er noch nicht existiert. Rückgabe true = erstmals gesetzt (also noch nicht eingelöst).
exports.setOnce = async (key, value) => {
  const r = await fetch(`${url}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}/NX`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  const j = await r.json(); return j.result === 'OK';
};
