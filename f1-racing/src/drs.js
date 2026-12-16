// ---- DRS: Zonen, Regeln, Wirkung, Anzeige ----------------------------------------------------------
// Zonen werden aus den langen Geraden der Strecke berechnet. Erkennungspunkt vor der Zone:
// Wer dort weniger als 1,0 s hinter dem Vordermann liegt, darf in der Zone den Heckflügel öffnen.
const DRS_GAP = 420;          // 1,0 s in Weltmeter-Einheiten (wie in der Abstandsanzeige)
const DRS_FIRST_LAP = 2;      // erst ab der 3. Runde (nach 2 Runden)
function drsBuildZones(t) {
  const N = t.N, ds = t.ds, flag = [];
  for (let i = 0; i < N; i++) { let m = 0; for (let j = -4; j <= 4; j++) m = Math.max(m, Math.abs(t.k[(i + j + N) % N])); flag.push(m < 0.00042); }
  let st = flag.findIndex(f => !f); if (st < 0) st = 0;
  const runs = []; let cur = null;
  for (let q = 0; q < N; q++) {
    const i = (st + q) % N;
    if (flag[i]) { if (!cur) cur = { a: i, n: 0 }; cur.n++; } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  runs.forEach(r => { r.len = r.n * ds; });
  runs.sort((a, b) => b.len - a.len);
  const want = t.L > 28000 ? 3 : 2, minLen = 1500, out = [];
  for (const r of runs) {
    if (out.length >= want) break;
    if (r.len < minLen && out.length >= 1) break;
    if (r.len < 700) break;
    const s0 = r.a * ds + 40, s1 = (r.a + r.n) * ds - 160;
    if (s1 - s0 < 500) continue;
    out.push({ s0: s0 % t.L, s1: s1 % t.L, len: s1 - s0, det: ((s0 - 300) % t.L + t.L) % t.L, idx: r.a });
  }
  out.sort((a, b) => a.s0 - b.s0);
  return out;
}
function drsInZone(z, s, L) { const a = z.s0, b = z.s1; return a <= b ? (s >= a && s < b) : (s >= a || s < b); }
function drsZoneAt(s) { if (!trk || !trk.drs) return -1; for (let i = 0; i < trk.drs.length; i++) if (drsInZone(trk.drs[i], s, trk.L)) return i; return -1; }
function drsEnabled() { return session && session.type === 'race' && OPT.drs !== 0 && trk && trk.drs && trk.drs.length; }

// pro Auto und Simulationsschritt
function drsStep(c, dt) {
  if (!drsEnabled()) { c.drs = 0; c.drsAvail = false; return; }
  const s = c.idx * trk.ds, lap = Math.floor(Math.max(0, c.prog) / trk.L);
  const ok = RC.live && RC.mode === 'green' && lap >= DRS_FIRST_LAP && WX.wet < 0.45 && !c.pit && !c.dnf && !c.finished && !c.punct;
  const prev = c._ds == null ? s : c._ds; c._ds = s;
  // Erkennungspunkt überfahren?
  for (let zi = 0; zi < trk.drs.length; zi++) {
    const d = trk.drs[zi].det;
    const crossed = prev <= s ? (prev < d && s >= d) : (prev < d || s >= d);
    if (crossed) {
      let gap = 1e9;
      for (const o of cars) { if (o === c || o.dnf) continue; const g = o.prog - c.prog; if (g > 0 && g < gap) gap = g; }
      c.drsEl = gap < DRS_GAP ? zi : -1;
      if (c.drsEl >= 0 && c.isPlayer && ok) { toast(tr('drs_ready'), 'go'); if (typeof Aud !== 'undefined') Aud.sfx && Aud.sfx('drs'); }
    }
  }
  const zi = drsZoneAt(s);
  c.drsAvail = ok && zi >= 0 && c.drsEl === zi;
  if (!ok) c.drsEl = -1;
  let want = 0;
  if (c.drsAvail) want = c.isPlayer ? (c.drsReq ? 1 : 0) : 1;
  if (c.pb > 0.25 || c.pt < 0.5 && c.isPlayer && false) want = 0;
  if (!c.drsAvail && c.drsReq) c.drsReq = false;
  if (c.drs > 0.5 && want < 0.5 && c.isPlayer && c.pb > 0.25) c.drsReq = false;
  c.drs += clamp(want - c.drs, -6 * dt, 3.5 * dt);
  if (c.drs > 0.5 && !c._drsOn) { c._drsOn = true; if (c.isPlayer) { Aud.sfx && Aud.sfx('drs'); } }
  if (c.drs < 0.2) c._drsOn = false;
}
// Spieler drückt die DRS-Taste
function drsPress() {
  const p = player; if (!p || !drsEnabled()) { if (p && session && session.type === 'race') toast(tr('drs_off'), 'warn'); return; }
  if (RC.mode !== 'green') { toast(tr('drs_sc'), 'warn'); return; }
  if (WX.wet >= 0.45) { toast(tr('drs_wet'), 'warn'); return; }
  if (Math.floor(Math.max(0, p.prog) / trk.L) < DRS_FIRST_LAP) { toast(tr('drs_early'), 'warn'); return; }
  if (p.drs > 0.5 || p.drsReq) { p.drsReq = false; toast(tr('drs_closed'), 'warn'); try { wheelPress('drs'); } catch (e) { } return; }
  if (p.drsAvail) { p.drsReq = true; toast(tr('drs_open'), 'go'); try { wheelPress('drs'); } catch (e) { } if (typeof tut !== 'undefined') tut.event('drs'); }
  else toast(tr('drs_notyet'), 'warn');
}

// Anzeige im HUD
function drsHud() {
  let e = document.getElementById('drsBox');
  if (!e) { e = document.createElement('div'); e.id = 'drsBox'; e.className = 'hud'; e.textContent = 'DRS'; e.onclick = drsPress; document.getElementById('race').appendChild(e); }
  const on = drsEnabled() && player && scr === 'race';
  e.hidden = !on; if (!on) return;
  const st = player.drs > 0.5 ? 'open' : player.drsAvail ? 'avail' : player.drsEl >= 0 ? 'armed' : 'off';
  if (e.dataset.s !== st) { e.dataset.s = st; e.className = 'hud d-' + st; }
}

// Zonen auf Minikarte
function drsMini(g, t, sc, ox, oy) {
  if (!t.drs) return;
  g.strokeStyle = '#19e07a'; g.lineWidth = 3.4; g.lineCap = 'butt';
  for (const z of t.drs) {
    g.beginPath(); let first = true;
    const a = z.s0, len = z.len;
    for (let d = 0; d <= len; d += t.ds * 2) { const i = Math.round(((a + d) % t.L) / t.ds) % t.N; const X = ox + t.x[i] * sc, Y = oy + t.y[i] * sc; first ? g.moveTo(X, Y) : g.lineTo(X, Y); first = false; }
    g.stroke();
  }
}

// Zonen in der 3D-Welt: grüne Streifen am Fahrbahnrand + Schilder
function drsBuildWorld(t) {
  if (typeof THREE === 'undefined' || !t.drs || !SC || !SC.scene || !SC.W) return;
  const grp = new THREE.Group(); grp.name = 'drsGroup';
  const mat = new THREE.MeshBasicMaterial({ color: 0x19e07a, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const w2 = t.w / 2;
  for (const z of t.drs) {
    for (const side of [-1, 1]) {
      const pos = [], idx = [];
      let n = 0;
      for (let d = 0; d <= z.len; d += t.ds * 2) {
        const i = Math.round(((z.s0 + d) % t.L) / t.ds) % t.N;
        const a = w2 - 5, b = w2 - 1.6;
        pos.push(t.x[i] + t.nx[i] * side * a, 0.16, t.y[i] + t.ny[i] * side * a, t.x[i] + t.nx[i] * side * b, 0.16, t.y[i] + t.ny[i] * side * b);
        if (n > 0) { const q = (n - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        n++;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
      grp.add(new THREE.Mesh(geo, mat));
    }
    // Schilder: Erkennung (Gelb "DRS DETECTION") und Zonenanfang/-ende (Grün)
    const board = (s, col, txt) => {
      const i = Math.round(((s % t.L + t.L) % t.L) / t.ds) % t.N, side = 1;
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d');
      g.fillStyle = col; g.fillRect(0, 0, 128, 64); g.fillStyle = '#000'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 34);
      const tex = new THREE.CanvasTexture(cv);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      const off = w2 + 9; m.position.set(t.x[i] + t.nx[i] * side * off, 3.4, t.y[i] + t.ny[i] * side * off); m.rotation.y = -t.th[i] + Math.PI / 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 6), new THREE.MeshBasicMaterial({ color: 0x333333 }));
      post.position.set(m.position.x, 1.7, m.position.z);
      grp.add(m); grp.add(post);
    };
    board(z.det, '#ffd60a', 'DRS ▸'); board(z.s0, '#19e07a', 'DRS'); board(z.s1, '#e8e8e8', '✕');
  }
  (SC.W && SC.W.group ? SC.W.group : SC.scene).add(grp);
  t._drsGrp = grp;
}
