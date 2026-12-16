# Coin-Shop und Zahlungen einrichten

Das Spiel läuft ohne Server im **Testmodus**: Der Coin-Shop zeigt alle Pakete, aber es wird **kein Geld belastet**. Die Coins werden zur Probe gutgeschrieben (in der Kaufhistorie als TEST markiert).

Für echte Zahlungen sind die Funktionen im Ordner `api/` vorbereitet (Vercel Serverless Functions + Stripe Checkout). Sie sind **nicht gegen echte Zugangsdaten getestet**.

## Benötigt
1. Ein Stripe-Konto (https://dashboard.stripe.com). Erst mit dem Test-Schlüssel (`sk_test_…`) ausprobieren, danach den Live-Schlüssel (`sk_live_…`).
2. Eine Redis-Datenbank, damit jede Zahlung nur einmal eingelöst wird (Vercel KV oder Upstash Redis).
3. In Vercel unter *Settings → Environment Variables*:
   - `STRIPE_SECRET_KEY` – geheimer Stripe-Schlüssel
   - `KV_REST_API_URL` und `KV_REST_API_TOKEN` – Zugang zur Redis-REST-API
   - `PUBLIC_URL` (optional) – z. B. `https://dein-spiel.vercel.app`

Sobald `STRIPE_SECRET_KEY` und KV gesetzt sind, meldet `/api/status` dem Spiel „konfiguriert“. Dann leitet der Kauf zu Stripe weiter und das Spiel schreibt Coins erst gut, wenn `/api/verify` die Zahlung bei Stripe bestätigt hat.

## Was damit geschützt ist – und was nicht
- Preise und Coin-Mengen bestimmt der Server (`api/_packs.js`), nicht der Browser.
- Jede Bestellnummer wird serverseitig nur einmal eingelöst.
- **Das Guthaben selbst liegt weiterhin im Browser (localStorage).** Wer die Entwicklerwerkzeuge öffnet, kann es ändern, genau wie über das Admin-Panel. Ein wirklich manipulationssicheres Guthaben braucht Benutzerkonten und eine Datenbank, in der der Server das Guthaben führt. Das ist nicht Teil dieser Version.
- Für den Verkauf an echte Kunden brauchst du zusätzlich Impressum, Datenschutzerklärung, Widerrufsbelehrung/AGB und eine Prüfung der Alters- und Jugendschutzvorgaben.
