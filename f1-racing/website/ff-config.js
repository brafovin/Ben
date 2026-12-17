// Konfiguration der Vorbestellung (gilt für ALLE Besucher). Hier eintragen oder im Spiel: Owner Control Center → Vorbestellungen → „Config exportieren“.
// Zahlungsanbieter: trage unten bei pay.linkStandard / pay.linkPremium die https-Adresse deines Zahlungslinks ein
// (z. B. Stripe Payment Link, PayPal-Checkout-Link). Ohne Links läuft die Seite im klar gekennzeichneten TESTMODUS.
window.FF_CONFIG = {
  // open: true, cur: 'EUR', tax: 19,
  // earlyAt: '2027-01-15T12:00',   // Beginn des Early Access für Premium (lokale Zeit)
  // editions: { standard: { on: true, price: 59.99, stock: 0 }, premium: { on: true, price: 99.99, stock: 0 } },
  // pay: { mode: 'link', linkStandard: 'https://buy.stripe.com/…', linkPremium: 'https://buy.stripe.com/…' },
};
