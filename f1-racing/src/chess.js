// ---- Schach-Engine (0x88, legale Züge, Alpha-Beta mit Hash-Tabelle) -------------------------------------------------------
// Alle globalen Namen beginnen mit "ch"/"Ch"/"CH_". Keine DOM-Abhängigkeit (testbar mit Node/vm).
// Zugkodierung: from | to<<7 | promo<<14 | flag<<17   (flag: 1 = en passant, 2 = kurze Rochade, 3 = lange Rochade, 4 = Doppelschritt)
const CH_KN = [-33, -31, -18, -14, 14, 18, 31, 33], CH_KG = [-17, -16, -15, -1, 1, 15, 16, 17], CH_BD = [-17, -15, 15, 17], CH_RD = [-16, -1, 1, 16];
const CH_VAL = [0, 100, 320, 330, 500, 900, 0];
const CH_CM = new Uint8Array(128).fill(15); CH_CM[4] = 12; CH_CM[0] = 13; CH_CM[7] = 14; CH_CM[116] = 3; CH_CM[112] = 7; CH_CM[119] = 11;
const CH_MATE = 30000;
// Zobrist
const CH_Z = (() => { let s = 0x9e3779b9; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; }; const z = []; for (let p = 0; p < 13; p++) { z.push(new Int32Array(128)); for (let q = 0; q < 128; q++) z[p][q] = r(); } const c = new Int32Array(16), e = new Int32Array(8); for (let i = 0; i < 16; i++) c[i] = r(); for (let i = 0; i < 8; i++) e[i] = r(); return { p: z, c, e, s: r() }; })();
// Figur-Feld-Tabellen (aus Sicht Weiß, Index = Rang*8+Linie, Rang 0 = Grundlinie)
const CH_PST = {
  1: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  4: [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  6: [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30]
};
const CH_KEG = [-50, -30, -30, -30, -30, -30, -30, -50, -30, -30, 0, 0, 0, 0, -30, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -20, -10, 0, 0, -10, -20, -30, -50, -40, -30, -20, -20, -30, -40, -50];
const chSqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const chSqFrom = n => (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 16;
const chUci = m => chSqName(m & 127) + chSqName((m >> 7) & 127) + (((m >> 14) & 7) ? 'nbrq'[((m >> 14) & 7) - 2] : '');

class ChPos {
  constructor(fen) {
    this.b = new Int8Array(128); this.side = 1; this.castle = 15; this.ep = -1; this.half = 0; this.full = 1; this.ksq = [4, 116]; this.key = 0;
    this.sp = []; this.sc = []; this.sE = []; this.sH = []; this.sK = []; this.sPc = []; this.sM = [];
    this.load(fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  }
  load(fen) {
    const f = fen.trim().split(/\s+/), b = this.b; b.fill(0); let r = 7, c = 0;
    for (const ch of f[0]) { if (ch === '/') { r--; c = 0; } else if (ch >= '1' && ch <= '8') c += +ch; else { const i = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1, w = ch === ch.toUpperCase(); b[r * 16 + c] = w ? i : -i; if (i === 6) this.ksq[w ? 0 : 1] = r * 16 + c; c++; } }
    this.side = f[1] === 'b' ? -1 : 1; this.castle = 0; for (const ch of (f[2] || '-')) this.castle |= ch === 'K' ? 1 : ch === 'Q' ? 2 : ch === 'k' ? 4 : ch === 'q' ? 8 : 0;
    this.ep = f[3] && f[3] !== '-' ? chSqFrom(f[3]) : -1; this.half = +(f[4] || 0); this.full = +(f[5] || 1);
    this.sp.length = 0; this.sK.length = 0; this.key = this.calcKey(); this.sK.push(this.key); this.base = 0;
  }
  calcKey() { let k = 0; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = this.b[s]; if (p) k ^= CH_Z.p[p + 6][s]; } if (this.side === -1) k ^= CH_Z.s; k ^= CH_Z.c[this.castle]; if (this.ep >= 0) k ^= CH_Z.e[this.ep & 7]; return k | 0; }
  fen() {
    let o = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let c = 0; c < 8; c++) { const p = this.b[r * 16 + c]; if (!p) { e++; continue; } if (e) { o += e; e = 0; } const l = 'pnbrqk'[Math.abs(p) - 1]; o += p > 0 ? l.toUpperCase() : l; } if (e) o += e; if (r) o += '/'; }
    const cs = (this.castle & 1 ? 'K' : '') + (this.castle & 2 ? 'Q' : '') + (this.castle & 4 ? 'k' : '') + (this.castle & 8 ? 'q' : '');
    return `${o} ${this.side === 1 ? 'w' : 'b'} ${cs || '-'} ${this.ep >= 0 ? chSqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }
  attacked(sq, by) {
    const b = this.b; let s;
    if (by === 1) { s = sq - 15; if (!(s & 0x88) && b[s] === 1) return true; s = sq - 17; if (!(s & 0x88) && b[s] === 1) return true; }
    else { s = sq + 15; if (!(s & 0x88) && b[s] === -1) return true; s = sq + 17; if (!(s & 0x88) && b[s] === -1) return true; }
    for (let i = 0; i < 8; i++) { s = sq + CH_KN[i]; if (!(s & 0x88) && b[s] === by * 2) return true; s = sq + CH_KG[i]; if (!(s & 0x88) && b[s] === by * 6) return true; }
    for (let i = 0; i < 4; i++) {
      let d = CH_BD[i]; s = sq + d; while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === by * 3 || p === by * 5) return true; break; } s += d; }
      d = CH_RD[i]; s = sq + d; while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === by * 4 || p === by * 5) return true; break; } s += d; }
    }
    return false;
  }
  inCheck() { return this.attacked(this.ksq[this.side === 1 ? 0 : 1], -this.side); }
  // Pseudolegale Züge; capOnly: nur Schlagzüge und Umwandlungen
  gen(out, capOnly) {
    const b = this.b, side = this.side; out.length = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq]; if (!p || (p > 0) !== (side > 0)) continue; const t = p * side;
      if (t === 1) {
        const dir = side === 1 ? 16 : -16, last = side === 1 ? 7 : 0, one = sq + dir;
        if (!(one & 0x88) && !b[one]) {
          if ((one >> 4) === last) { for (let pr = 5; pr >= 2; pr--) out.push(sq | (one << 7) | (pr << 14)); }
          else { if (!capOnly) { out.push(sq | (one << 7)); if ((sq >> 4) === (side === 1 ? 1 : 6) && !b[one + dir]) out.push(sq | ((one + dir) << 7) | (4 << 17)); } }
        }
        for (let k = -1; k <= 1; k += 2) { const to = sq + dir + k; if (to & 0x88) continue; const q = b[to]; if (q && (q > 0) !== (side > 0)) { if ((to >> 4) === last) { for (let pr = 5; pr >= 2; pr--) out.push(sq | (to << 7) | (pr << 14)); } else out.push(sq | (to << 7)); } else if (!q && to === this.ep) out.push(sq | (to << 7) | (1 << 17)); }
      } else if (t === 2 || t === 6) {
        const D = t === 2 ? CH_KN : CH_KG;
        for (let i = 0; i < 8; i++) { const to = sq + D[i]; if (to & 0x88) continue; const q = b[to]; if (!q) { if (!capOnly) out.push(sq | (to << 7)); } else if ((q > 0) !== (side > 0)) out.push(sq | (to << 7)); }
        if (t === 6 && !capOnly) {
          if (side === 1 && sq === 4) {
            if ((this.castle & 1) && !b[5] && !b[6] && b[7] === 4 && !this.attacked(4, -1) && !this.attacked(5, -1) && !this.attacked(6, -1)) out.push(4 | (6 << 7) | (2 << 17));
            if ((this.castle & 2) && !b[3] && !b[2] && !b[1] && b[0] === 4 && !this.attacked(4, -1) && !this.attacked(3, -1) && !this.attacked(2, -1)) out.push(4 | (2 << 7) | (3 << 17));
          } else if (side === -1 && sq === 116) {
            if ((this.castle & 4) && !b[117] && !b[118] && b[119] === -4 && !this.attacked(116, 1) && !this.attacked(117, 1) && !this.attacked(118, 1)) out.push(116 | (118 << 7) | (2 << 17));
            if ((this.castle & 8) && !b[115] && !b[114] && !b[113] && b[112] === -4 && !this.attacked(116, 1) && !this.attacked(115, 1) && !this.attacked(114, 1)) out.push(116 | (114 << 7) | (3 << 17));
          }
        }
      } else {
        for (let i = 0; i < 4; i++) {
          if (t === 3 || t === 5) { const d = CH_BD[i]; let to = sq + d; while (!(to & 0x88)) { const q = b[to]; if (!q) { if (!capOnly) out.push(sq | (to << 7)); } else { if ((q > 0) !== (side > 0)) out.push(sq | (to << 7)); break; } to += d; } }
          if (t === 4 || t === 5) { const d = CH_RD[i]; let to = sq + d; while (!(to & 0x88)) { const q = b[to]; if (!q) { if (!capOnly) out.push(sq | (to << 7)); } else { if ((q > 0) !== (side > 0)) out.push(sq | (to << 7)); break; } to += d; } }
        }
      }
    }
    return out;
  }
  make(m) {
    const b = this.b, from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flag = m >> 17, side = this.side, p = b[from]; let cap = b[to], k = this.key;
    this.sM.push(m); this.sc.push(this.castle); this.sE.push(this.ep); this.sH.push(this.half);
    k ^= CH_Z.c[this.castle]; if (this.ep >= 0) k ^= CH_Z.e[this.ep & 7];
    if (flag === 1) { const cs = to - (side === 1 ? 16 : -16); cap = b[cs]; b[cs] = 0; k ^= CH_Z.p[cap + 6][cs]; } else if (cap) k ^= CH_Z.p[cap + 6][to];
    this.sPc.push(cap);
    const np = promo ? side * promo : p; k ^= CH_Z.p[p + 6][from] ^ CH_Z.p[np + 6][to]; b[to] = np; b[from] = 0;
    if (p * side === 6) { this.ksq[side === 1 ? 0 : 1] = to; }
    if (flag === 2) { const rf = to + 1, rt = to - 1, r = b[rf]; b[rt] = r; b[rf] = 0; k ^= CH_Z.p[r + 6][rf] ^ CH_Z.p[r + 6][rt]; }
    else if (flag === 3) { const rf = to - 2, rt = to + 1, r = b[rf]; b[rt] = r; b[rf] = 0; k ^= CH_Z.p[r + 6][rf] ^ CH_Z.p[r + 6][rt]; }
    this.castle &= CH_CM[from] & CH_CM[to]; this.ep = flag === 4 ? (from + to) >> 1 : -1;
    k ^= CH_Z.c[this.castle]; if (this.ep >= 0) k ^= CH_Z.e[this.ep & 7]; k ^= CH_Z.s;
    this.half = (p * side === 1 || cap) ? 0 : this.half + 1; if (side === -1) this.full++; this.side = -side; this.key = k | 0; this.sK.push(this.key);
  }
  unmake() {
    const m = this.sM.pop(), b = this.b, from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flag = m >> 17, cap = this.sPc.pop();
    this.side = -this.side; const side = this.side; this.castle = this.sc.pop(); this.ep = this.sE.pop(); this.half = this.sH.pop(); this.sK.pop(); this.key = this.sK[this.sK.length - 1]; if (side === -1) this.full--;
    const p = promo ? side : b[to]; b[from] = p; b[to] = 0;
    if (flag === 1) b[to - (side === 1 ? 16 : -16)] = cap; else b[to] = cap;
    if (p * side === 6) this.ksq[side === 1 ? 0 : 1] = from;
    if (flag === 2) { b[to + 1] = b[to - 1]; b[to - 1] = 0; } else if (flag === 3) { b[to - 2] = b[to + 1]; b[to + 1] = 0; }
  }
  legal() { const mv = this.gen([], false), out = []; const me = this.side; for (let i = 0; i < mv.length; i++) { this.make(mv[i]); if (!this.attacked(this.ksq[me === 1 ? 0 : 1], -me)) out.push(mv[i]); this.unmake(); } return out; }
  moveFromUci(u) {
    const from = chSqFrom(u.slice(0, 2)), to = chSqFrom(u.slice(2, 4)), pr = u[4] ? 'nbrq'.indexOf(u[4]) + 2 : 0;
    return this.legal().find(m => (m & 127) === from && ((m >> 7) & 127) === to && ((m >> 14) & 7) === pr) || 0;
  }
  // Wie oft kam die aktuelle Stellung in der Zugfolge seit dem letzten Bauernzug/Schlagzug vor
  repCount() { let n = 1; const L = this.sK.length - 1; for (let i = L - 2; i >= 0 && i >= L - this.half; i -= 2) if (this.sK[i] === this.key) n++; return n; }
  insufficient() {
    const b = this.b; let minors = 0, other = 0; const bish = [];
    for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const v = b[q], p = Math.abs(v); if (!p || p === 6) continue; if (p === 2 || p === 3) { minors++; if (p === 3) bish.push([v > 0, ((q >> 4) + (q & 7)) & 1]); } else other++; }
    if (other) return false; if (minors <= 1) return true;
    return minors === 2 && bish.length === 2 && bish[0][0] !== bish[1][0] && bish[0][1] === bish[1][1];
  }
  // Ergebnis: null | {end:'mate'|'stalemate'|'fifty'|'rep'|'material', winner: 1|-1|0}
  status() {
    const lg = this.legal();
    if (!lg.length) return this.inCheck() ? { end: 'mate', winner: -this.side } : { end: 'stalemate', winner: 0 };
    if (this.insufficient()) return { end: 'material', winner: 0 };
    if (this.half >= 100) return { end: 'fifty', winner: 0 };
    if (this.repCount() >= 3) return { end: 'rep', winner: 0 };
    return null;
  }
}

// Zugnotation (SAN) – vor make() aufrufen
function chPieceLetter(p) { return ['', 'N', 'B', 'R', 'Q', 'K'][p - 1] || ''; }
function chSAN(pos, m) {
  const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flag = m >> 17, p = Math.abs(pos.b[from]); let s = '';
  if (flag === 2) s = 'O-O'; else if (flag === 3) s = 'O-O-O';
  else {
    const cap = pos.b[to] || flag === 1;
    if (p === 1) { if (cap) s += 'abcdefgh'[from & 7] + 'x'; s += chSqName(to); if (promo) s += '=' + 'NBRQ'[promo - 2]; }
    else {
      s += chPieceLetter(p);
      const same = pos.legal().filter(x => x !== m && ((x >> 7) & 127) === to && Math.abs(pos.b[x & 127]) === p && (x & 127) !== from);
      if (same.length) { const sf = same.some(x => (x & 7) === (from & 7)), sr = same.some(x => (x >> 4) === (from >> 4)); if (!sf) s += 'abcdefgh'[from & 7]; else if (!sr) s += (from >> 4) + 1; else s += chSqName(from); }
      if (cap) s += 'x'; s += chSqName(to);
    }
  }
  pos.make(m); const lg = pos.legal(); if (pos.inCheck()) s += lg.length ? '+' : '#'; pos.unmake(); return s;
}

// ---- Bewertung ----------------------------------------------------------------------------------------------------------------
function chEval(pos) {
  const b = pos.b; let sc = 0, np = 0, wb = 0, bb = 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const t = Math.abs(p); if (t > 1 && t < 6) np += CH_VAL[t];
  }
  const eg = np < 1800 ? 1 : 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const t = Math.abs(p), w = p > 0, r = s >> 4, c = s & 7, idx = (w ? r : 7 - r) * 8 + c;
    let v = CH_VAL[t] + (t === 6 ? (eg ? CH_KEG[idx] : CH_PST[6][idx]) : CH_PST[t][idx]);
    if (t === 3) { if (w) wb++; else bb++; }
    sc += w ? v : -v;
  }
  if (wb > 1) sc += 30; if (bb > 1) sc -= 30;
  return pos.side === 1 ? sc : -sc;
}

// ---- Suche ----------------------------------------------------------------------------------------------------------------------
const CH_TTN = 1 << 18, chTTk = new Int32Array(CH_TTN), chTTd = new Int8Array(CH_TTN).fill(-1), chTTs = new Int16Array(CH_TTN), chTTf = new Int8Array(CH_TTN), chTTm = new Int32Array(CH_TTN);
class ChSearch {
  constructor(pos) { this.pos = pos; this.nodes = 0; this.stop = false; this.deadline = 0; this.killers = []; this.hist = new Int32Array(128 * 128); this.pool = []; for (let i = 0; i < 80; i++) { this.pool.push([]); this.killers.push([0, 0]); } this.qpool = []; for (let i = 0; i < 80; i++) this.qpool.push([]); }
  order(mv, ply, ttm) {
    const b = this.pos.b, sc = new Array(mv.length);
    for (let i = 0; i < mv.length; i++) {
      const m = mv[i], to = (m >> 7) & 127, from = m & 127; let s = 0; const v = b[to];
      if (m === ttm) s = 2e6; else if (v || (m >> 17) === 1) s = 1e5 + CH_VAL[Math.abs(v) || 1] * 10 - CH_VAL[Math.abs(b[from])] / 10; else if ((m >> 14) & 7) s = 9e4 + ((m >> 14) & 7); else if (m === this.killers[ply][0]) s = 8e4; else if (m === this.killers[ply][1]) s = 7e4; else s = this.hist[from * 128 + to];
      sc[i] = s;
    }
    const idx = mv.map((_, i) => i).sort((a, c) => sc[c] - sc[a]); const o = idx.map(i => mv[i]); for (let i = 0; i < mv.length; i++) mv[i] = o[i];
  }
  qs(alpha, beta, ply) {
    const pos = this.pos; this.nodes++; if ((this.nodes & 2047) === 0 && Date.now() > this.deadline) this.stop = true; if (this.stop) return 0;
    const st = chEval(pos); if (ply > 60) return st; if (st >= beta) return st; if (st > alpha) alpha = st;
    const mv = pos.gen(this.qpool[ply], true); this.order(mv, ply, 0); const me = pos.side;
    for (let i = 0; i < mv.length; i++) {
      pos.make(mv[i]); if (pos.attacked(pos.ksq[me === 1 ? 0 : 1], -me)) { pos.unmake(); continue; }
      const s = -this.qs(-beta, -alpha, ply + 1); pos.unmake(); if (this.stop) return 0; if (s >= beta) return s; if (s > alpha) alpha = s;
    }
    return alpha;
  }
  ab(depth, alpha, beta, ply) {
    const pos = this.pos; this.nodes++; if ((this.nodes & 2047) === 0 && Date.now() > this.deadline) this.stop = true; if (this.stop) return 0;
    if (ply > 0) { if (pos.half >= 100) return 0; if (pos.repCount() >= 2) return 0; }
    const me = pos.side, chk = pos.attacked(pos.ksq[me === 1 ? 0 : 1], -me); if (chk && ply < 40) depth++;
    if (depth <= 0) return this.qs(alpha, beta, ply);
    const key = pos.key, ti = (key >>> 0) & (CH_TTN - 1); let ttm = 0;
    if (chTTk[ti] === key && chTTd[ti] >= 0) { ttm = chTTm[ti]; if (chTTd[ti] >= depth && ply > 0) { const s = chTTs[ti], f = chTTf[ti]; if (f === 0) return s; if (f === 1 && s >= beta) return s; if (f === 2 && s <= alpha) return s; } }
    const mv = pos.gen(this.pool[ply], false); this.order(mv, ply, ttm); let best = -CH_MATE, bm = 0, legal = 0; const a0 = alpha;
    for (let i = 0; i < mv.length; i++) {
      const m = mv[i]; pos.make(m); if (pos.attacked(pos.ksq[me === 1 ? 0 : 1], -me)) { pos.unmake(); continue; }
      legal++; const quiet = !pos.sPc[pos.sPc.length - 1] && !((m >> 14) & 7);
      let s; if (legal > 4 && depth >= 3 && quiet && !chk) { s = -this.ab(depth - 2, -alpha - 1, -alpha, ply + 1); if (s > alpha) s = -this.ab(depth - 1, -beta, -alpha, ply + 1); } else s = -this.ab(depth - 1, -beta, -alpha, ply + 1);
      pos.unmake(); if (this.stop) return 0;
      if (s > best) { best = s; bm = m; if (s > alpha) { alpha = s; if (alpha >= beta) { if (quiet) { const k = this.killers[ply]; if (k[0] !== m) { k[1] = k[0]; k[0] = m; } this.hist[(m & 127) * 128 + ((m >> 7) & 127)] += depth * depth; } break; } } }
    }
    if (!legal) return chk ? -CH_MATE + ply : 0;
    chTTk[ti] = key; chTTd[ti] = Math.min(depth, 100); chTTs[ti] = Math.max(-32000, Math.min(32000, best)); chTTm[ti] = bm; chTTf[ti] = best <= a0 ? 2 : best >= beta ? 1 : 0;
    return best;
  }
  // Iterative Vertiefung. Gibt {move, score, depth} zurück
  go(maxDepth, ms) {
    const pos = this.pos; this.deadline = Date.now() + ms; this.stop = false; this.nodes = 0; chTTd.fill(-1);
    let res = { move: 0, score: 0, depth: 0 }; const root = pos.legal(); if (!root.length) return res; res.move = root[0]; if (root.length === 1) return res;
    for (let d = 1; d <= maxDepth; d++) {
      const me = pos.side; let alpha = -CH_MATE - 1, best = null, bs = -CH_MATE - 1; this.order(root, 0, res.move);
      for (let i = 0; i < root.length; i++) {
        pos.make(root[i]); const s = -this.ab(d - 1, -CH_MATE - 1, -alpha, 1); pos.unmake(); if (this.stop) break;
        if (s > bs) { bs = s; best = root[i]; if (s > alpha) alpha = s; }
      }
      if (this.stop) break; res = { move: best, score: bs, depth: d }; if (Math.abs(bs) > CH_MATE - 100) break; if (Date.now() > this.deadline - ms * 0.55 && d >= 3) break;
    }
    return res;
  }
}
// Stärkeprofil nach Elo: [elo, Tiefe, Zeit(ms), Fehlerwahrscheinlichkeit, Rauschen(cp)]
const CH_PROF = [[400, 1, 80, 0.75, 320], [800, 1, 120, 0.55, 220], [1000, 2, 200, 0.42, 150], [1200, 2, 300, 0.3, 105], [1400, 3, 500, 0.2, 75], [1600, 3, 800, 0.13, 50], [1800, 4, 1100, 0.08, 32], [2000, 5, 1500, 0.04, 18], [2200, 6, 2000, 0.02, 8], [2400, 8, 2600, 0, 0], [2800, 10, 3200, 0, 0]];
function chParams(elo) {
  elo = Math.max(CH_PROF[0][0], Math.min(CH_PROF[CH_PROF.length - 1][0], elo)); let i = 0; while (i < CH_PROF.length - 2 && elo > CH_PROF[i + 1][0]) i++;
  const a = CH_PROF[i], b = CH_PROF[i + 1], k = (elo - a[0]) / (b[0] - a[0]), L = (x, y) => x + (y - x) * k;
  return { depth: Math.round(L(a[1], b[1])), ms: Math.round(L(a[2], b[2])), perr: L(a[3], b[3]), noise: L(a[4], b[4]) };
}
const chGauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.7071; };
// Wählt einen Zug für die Stellung, abhängig von der Elo-Zahl des Bots
function chBotMove(pos, elo) {
  const P = chParams(elo), S = new ChSearch(pos), root = pos.legal(); if (!root.length) return { move: 0 }; if (root.length === 1) return { move: root[0], score: 0 };
  const r = S.go(P.depth, P.ms); let move = r.move, picked = false;
  if (Math.random() < P.perr) {
    // „Fehler“: flache Bewertung aller Züge + Rauschen, bester nach Rauschen gewinnt
    S.deadline = Date.now() + 400; S.stop = false; let bs = -1e9, bm = move; const me = pos.side;
    for (const m of root) { pos.make(m); let s = -S.qs(-CH_MATE, CH_MATE, 1); pos.unmake(); if (S.stop) { S.stop = false; } s += chGauss() * P.noise; if (s > bs) { bs = s; bm = m; } }
    if (bm !== move) { move = bm; picked = true; }
  }
  return { move, score: r.score, depth: r.depth, err: picked };
}
// Spielgrundlage für Tests
function chPerft(pos, d) { if (!d) return 1; let n = 0; const me = pos.side; for (const m of pos.legal()) { pos.make(m); n += chPerft(pos, d - 1); pos.unmake(); } return n; }
