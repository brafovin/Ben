// ---- Coin-Shop (Premium): Pakete, Kaufbestätigung, Historie, Schutz vor Doppelbuchung ------------------------------------------------------
// WICHTIG: Ohne eingerichteten Zahlungsanbieter (siehe PAYMENTS.md im Repository) läuft der Shop im TESTMODUS: Es wird kein Geld belastet,
// die Coins werden zur Probe gutgeschrieben. Echte Zahlungen brauchen einen Server (api/*.js, Stripe) – das Spiel prüft dann die Zahlung dort.
const PACKS = [{ id: 'p10', coins: 10000, eur: 0.49 }, { id: 'p25', coins: 25000, eur: 0.99 }, { id: 'p50', coins: 50000, eur: 1.99 }, { id: 'p100', coins: 100000, eur: 3.99 },
  { id: 'p200', coins: 200000, eur: 7.99 }, { id: 'p400', coins: 400000, eur: 14.99 }, { id: 'p750', coins: 750000, eur: 24.99 }];
const BASE_RATE = PACKS[0].coins / PACKS[0].eur;                                // Coins pro Euro im kleinsten Paket
const packBonus = p => Math.round((p.coins / p.eur / BASE_RATE - 1) * 100);     // Mengenbonus in Prozent gegenüber dem kleinsten Paket
const BEST_PACK = PACKS.reduce((a, p) => (p.coins / p.eur > a.coins / a.eur ? p : a)).id;
const fmtEur = n => n.toLocaleString(langInfo().loc, { style: 'currency', currency: 'EUR' });
let PAY_STATUS = null;
async function payStatus() {
  if (PAY_STATUS) return PAY_STATUS;
  try { const r = await fetch('/api/status', { cache: 'no-store' }); if (!r.ok) throw new Error('no api'); const j = await r.json(); PAY_STATUS = { configured: !!j.configured, mode: j.mode || 'test' }; } catch (e) { PAY_STATUS = { configured: false, mode: 'sandbox' }; }
  return PAY_STATUS;
}
const newOrderId = () => 'ord_' + Date.now().toString(36) + '_' + (crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('') : Math.random().toString(36).slice(2, 12));
function payCredit(order, pack, mode) {
  const m = meta(); if (m.pay.done[order]) return false;                       // jede Bestellnummer wird nur einmal gutgeschrieben
  m.pay.done[order] = 1; m.pay.hist.unshift({ id: order, t: Date.now(), pack: pack.id, coins: pack.coins, eur: pack.eur, mode, st: 'ok' }); if (m.pay.hist.length > 100) m.pay.hist.length = 100;
  ecoAdd(pack.coins, 'eco_pay', fmtEur(pack.eur) + (mode === 'sandbox' ? ' · TEST' : '')); metaVipPts(Math.round(pack.eur * 10)); m.pay.pending = null; metaSave(); ecoSave();
  return true;
}
function payConfirm(pack) {
  const m = meta(); if (m.pay.pending && Date.now() - m.pay.pending.t < 30000) { toastShop(MZ('Es läuft bereits ein Kauf.', 'A purchase is already in progress.'), true); return; }
  payStatus().then(st => {
    const live = st.configured, ov = el('div', 'buyov conf'); const bonus = packBonus(pack);
    ov.innerHTML = `<div class="buybox"><h3>${MZ('Kauf bestätigen', 'Confirm purchase')}</h3><div class="packbig">🪙 ${fmtN(pack.coins)}</div><p><b>${fmtEur(pack.eur)}</b>${bonus > 0 ? ` · +${bonus}% ${MZ('Mengenbonus', 'volume bonus')}` : ''}</p>
      <p class="mute small">${live ? MZ('Du wirst zum Zahlungsanbieter weitergeleitet. Coins werden erst nach serverseitiger Prüfung der Zahlung gutgeschrieben.', 'You will be redirected to the payment provider. Coins are credited only after the server verified the payment.') : MZ('TESTMODUS: Es wird kein Geld belastet. Die Coins werden zur Probe gutgeschrieben. Für echte Zahlungen muss ein Zahlungsanbieter eingerichtet werden (PAYMENTS.md).', 'TEST MODE: no money is charged. Coins are credited for testing. Real payments need a payment provider (see PAYMENTS.md).')}</p>
      <div class="rowbtn"><button class="btn pri" id="pcY" type="button">${live ? MZ('Weiter zur Zahlung', 'Continue to payment') : MZ('Test-Kauf bestätigen', 'Confirm test purchase')}</button><button class="btn" id="pcN" type="button">${tr('btn_back')}</button></div></div>`;
    document.body.appendChild(ov); $('#pcN').onclick = () => ov.remove();
    $('#pcY').onclick = async () => {
      const b = $('#pcY'); if (b.disabled) return; b.disabled = true; b.textContent = '…';
      const order = newOrderId(); m.pay.pending = { id: order, pack: pack.id, t: Date.now() }; metaSave();
      try {
        if (live) {
          const r = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId: order, packId: pack.id }) });
          if (!r.ok) throw new Error('checkout'); const j = await r.json(); if (!j.url) throw new Error('url'); location.href = j.url; return;
        }
        await new Promise(r => setTimeout(r, 900));
        if (payCredit(order, pack, 'sandbox')) { ov.remove(); payDone(pack, true); }
      } catch (e) { m.pay.pending = null; metaSave(); ov.remove(); toastShop(MZ('Zahlung fehlgeschlagen – nichts wurde abgebucht.', 'Payment failed – nothing was charged.'), true); }
    };
  });
}
function payDone(pack, test) {
  refreshBal(); try { Aud.ui('confirm'); } catch (e) { /* */ }
  metaPop({ kicker: test ? 'TESTMODUS' : MZ('KAUF ERFOLGREICH', 'PURCHASE COMPLETE'), title: '+' + fmtN(pack.coins) + ' Coins', col: '#ffd60a', cls: 'r-legendary', fx: 160 + Math.min(200, pack.coins / 4000 | 0), html: `<p class="big">🪙 ${fmtCoins(eco().bal)}</p>` , after: () => { if (typeof renderHub === 'function' && $('#metaOv') && !$('#metaOv').hidden) renderHub(); } });
}
// Rückkehr vom Zahlungsanbieter: ?order=…  → Server prüft die Zahlung, erst dann wird gutgeschrieben
async function payReturn() {
  try {
    const q = new URLSearchParams(location.search), order = q.get('order'), sid = q.get('sid'); if (!order) return;
    history.replaceState(null, '', location.pathname); const m = meta(); if (m.pay.done[order]) return;
    const r = await fetch('/api/verify?order=' + encodeURIComponent(order) + '&sid=' + encodeURIComponent(sid || ''), { cache: 'no-store' }); const j = await r.json();
    const pack = PACKS.find(p => p.id === j.packId);
    if (j.paid && pack && !j.redeemed) { if (payCredit(order, pack, j.mode || 'live')) payDone(pack, false); } else if (j.paid && j.redeemed) toastShop(MZ('Diese Zahlung wurde bereits gutgeschrieben.', 'This payment was already credited.'), true);
    else { m.pay.pending = null; metaSave(); toastShop(MZ('Zahlung nicht bestätigt – nichts wurde gutgeschrieben.', 'Payment not confirmed – nothing was credited.'), true); }
  } catch (e) { toastShop(MZ('Zahlung konnte nicht geprüft werden.', 'Could not verify the payment.'), true); }
}
function renderCoinShop(body) {
  const m = meta(); payStatus().then(st => {
    if (!body.isConnected) return;
    body.innerHTML = `<div class="coinhead"><div><h2>🪙 ${MZ('Coin-Shop', 'Coin shop')}</h2><p class="mute">${MZ('Aktuelles Guthaben', 'Current balance')}: <b>${fmtCoins(eco().bal)}</b></p></div>
      <div class="paymode ${st.configured ? 'live' : 'test'}">${st.configured ? (st.mode === 'live' ? '🟢 LIVE' : '🟡 ' + MZ('Zahlungsanbieter (Test)', 'Provider (test)')) : '🧪 ' + MZ('TESTMODUS – kein echtes Geld', 'TEST MODE – no real money')}</div></div>
      <div class="packgrid">${PACKS.map((p, i) => { const b = packBonus(p); return `<div class="pack${p.id === BEST_PACK ? ' best' : ''}" style="--i:${i}">${p.id === BEST_PACK ? `<span class="ribbon">★ ${MZ('Bestes Angebot', 'Best value')}</span>` : ''}<div class="coins">🪙</div><b>${fmtN(p.coins)}</b><small>Coins</small>${b > 0 ? `<em>+${b}% ${MZ('Bonus', 'bonus')}</em>` : '<em>&nbsp;</em>'}<button class="btn pri" data-p="${p.id}" type="button">${fmtEur(p.eur)}</button></div>`; }).join('')}</div>
      <p class="mute small">${MZ('Coins sind rein virtuell und dienen nur für kosmetische Gegenstände – es gibt keine Spielvorteile. Mengenbonus im Vergleich zum kleinsten Paket. Bei echten Zahlungen gelten die Widerrufs- und Datenschutzhinweise des Betreibers.', 'Coins are virtual and only buy cosmetic items – no gameplay advantage. Volume bonus relative to the smallest pack.')}</p>
      <h3>${MZ('Kaufhistorie', 'Purchase history')}</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>${MZ('Datum', 'Date')}</th><th>${MZ('Paket', 'Pack')}</th><th>${MZ('Preis', 'Price')}</th><th>Status</th><th>ID</th></tr></thead><tbody>${m.pay.hist.length ? m.pay.hist.slice(0, 40).map(h => `<tr><td>${new Date(h.t).toLocaleString(langInfo().loc)}</td><td>🪙 ${fmtN(h.coins)}</td><td>${fmtEur(h.eur)}</td><td>${h.mode === 'sandbox' ? 'TEST' : '✓'}</td><td class="mute">${h.id.slice(-8)}</td></tr>`).join('') : `<tr><td colspan="5" class="mute">${MZ('Noch keine Käufe.', 'No purchases yet.')}</td></tr>`}</tbody></table></div>`;
    body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => payConfirm(PACKS.find(p => p.id === b.dataset.p)));
  });
}
