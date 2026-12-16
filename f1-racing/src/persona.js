// ---- KI-Fahrerpersönlichkeiten -----------------------------------------------------------------
// Frei erfundene Spielwerte (keine Aussage über echte Personen): Aggressivität, Verteidigung,
// Vorsicht, Rennpace, Fehlerquote und Überholstil. Wirkt direkt in aiInput() (sim.js).
const P_STYLES = ['bal', 'aggr', 'def', 'cau', 'pace', 'late'];
const PERSONA = {
  // agg: Zweikampf-Härte 0..1 · defP: Verteidigung 0..1 · err: Fehlerfaktor · pace: Rennpace-Bonus in % · style: Überholstil
  HAM: { tag: 'pace',  agg: 0.45, defP: 0.55, err: 0.7,  pace: 0.5,  style: 'patient' },
  LEC: { tag: 'late',  agg: 0.7,  defP: 0.5,  err: 1.2,  pace: 0.2,  style: 'late' },
  NOR: { tag: 'bal',   agg: 0.55, defP: 0.5,  err: 0.8,  pace: 0.3,  style: 'dive' },
  PIA: { tag: 'cau',   agg: 0.4,  defP: 0.6,  err: 0.6,  pace: 0.4,  style: 'patient' },
  VER: { tag: 'aggr',  agg: 0.95, defP: 0.95, err: 0.8,  pace: 0.6,  style: 'late' },
  HAD: { tag: 'aggr',  agg: 0.8,  defP: 0.6,  err: 1.5,  pace: 0,    style: 'dive' },
  RUS: { tag: 'bal',   agg: 0.5,  defP: 0.6,  err: 0.8,  pace: 0.3,  style: 'patient' },
  ANT: { tag: 'aggr',  agg: 0.75, defP: 0.55, err: 1.3,  pace: 0.3,  style: 'dive' },
  LAW: { tag: 'aggr',  agg: 0.75, defP: 0.8,  err: 1.3,  pace: 0,    style: 'late' },
  LIN: { tag: 'cau',   agg: 0.45, defP: 0.4,  err: 1.5,  pace: -0.1, style: 'patient' },
  GAS: { tag: 'def',   agg: 0.55, defP: 0.85, err: 0.9,  pace: 0.1,  style: 'patient' },
  COL: { tag: 'late',  agg: 0.7,  defP: 0.5,  err: 1.5,  pace: -0.1, style: 'late' },
  ALO: { tag: 'def',   agg: 0.7,  defP: 1.0,  err: 0.7,  pace: 0.3,  style: 'dive' },
  STR: { tag: 'cau',   agg: 0.35, defP: 0.45, err: 1.2,  pace: -0.2, style: 'patient' },
  ALB: { tag: 'pace',  agg: 0.45, defP: 0.7,  err: 0.7,  pace: 0.4,  style: 'patient' },
  SAI: { tag: 'pace',  agg: 0.5,  defP: 0.65, err: 0.7,  pace: 0.4,  style: 'patient' },
  BEA: { tag: 'aggr',  agg: 0.75, defP: 0.6,  err: 1.4,  pace: 0,    style: 'late' },
  CAM: { tag: 'cau',   agg: 0.4,  defP: 0.45, err: 1.6,  pace: -0.2, style: 'patient' },
  HUL: { tag: 'def',   agg: 0.45, defP: 0.8,  err: 0.8,  pace: 0.2,  style: 'patient' },
  BOR: { tag: 'bal',   agg: 0.55, defP: 0.5,  err: 1.1,  pace: 0.1,  style: 'dive' },
  BOT: { tag: 'cau',   agg: 0.3,  defP: 0.55, err: 0.7,  pace: 0.1,  style: 'patient' },
  PER: { tag: 'pace',  agg: 0.5,  defP: 0.6,  err: 1.0,  pace: 0.3,  style: 'patient' },
};
function personaOf(d) { return PERSONA[d.tla] || { tag: 'bal', agg: 0.5, defP: 0.5, err: 1, pace: 0, style: 'dive' }; }
function applyPersona(c, baseAgg) {
  const p = personaOf(c.drv);
  c.persona = p;
  const a = c.ai;
  a.agg = clamp(baseAgg * 0.5 + p.agg * 0.62, 0.04, 1);   // Basis = Einstellung "KI-Aggressivität", dazu der Charakter
  a.defP = clamp(p.defP * (0.4 + baseAgg * 0.9), 0.05, 1.2);
  a.err = p.err * (0.6 + baseAgg * 0.8);
  a.style = p.style;
  a.skill *= 1 + p.pace / 100;
  if (typeof driverStats === 'function') { const s = driverStats(c.drv); c.dstat = s; a.err *= 1.3 - s.exp / 250; c.tyreMul = (c.tyreMul || 1) * (0.88 + s.tyre / 400); }
}
