// ---- Render-Pipeline für die Rennszene: HDR-ähnlicher Post-Prozess + FPS-Monitor + Auto-Qualität ----
// three.js r128 (WebGL2): Szene -> (MSAA-)RenderTarget -> Bright-Pass -> Gauss-Blur (1/2 und 1/4 Auflösung)
// -> Composite mit Bloom, ACES-Tonemapping, Farbkorrektur je Tageszeit/Wetter, Vignette, Filmkorn.
// Fällt bei jedem Fehler automatisch auf direktes Rendern zurück (kein Spielabbruch).
const GFXFX = { on: false, err: null, rt: null, w: 0, h: 0, fps: 60, ema: 60, slow: 0, last: 0, frames: 0, auto: false, post: true, ms: 0 };
if (OPT.post == null) OPT.post = 1;
if (OPT.gfxAuto == null) OPT.gfxAuto = 0;

const GFXFX_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const GFXFX_BRIGHT = 'uniform sampler2D tex; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = dot(c, vec3(0.2126,0.7152,0.0722)); float k = smoothstep(thr, thr + 0.25, l); gl_FragColor = vec4(c * k, 1.0); }';
const GFXFX_BLUR = 'uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 s = texture2D(tex, vUv).rgb * 0.227027; s += texture2D(tex, vUv + dir * 1.3846).rgb * 0.316216; s += texture2D(tex, vUv - dir * 1.3846).rgb * 0.316216; s += texture2D(tex, vUv + dir * 3.2308).rgb * 0.070270; s += texture2D(tex, vUv - dir * 3.2308).rgb * 0.070270; gl_FragColor = vec4(s, 1.0); }';
const GFXFX_COMP = [
  'uniform sampler2D tex; uniform sampler2D bloom; uniform float bs; uniform float expo; uniform vec3 tint; uniform float sat; uniform float con; uniform float vig; uniform float grain; uniform float time; varying vec2 vUv;',
  'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
  'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }',
  'void main(){',
  '  vec3 c = texture2D(tex, vUv).rgb; c += texture2D(bloom, vUv).rgb * bs; c *= expo * tint;',
  '  vec3 t = aces(c); c = mix(c, t, 0.78);',                        // sanftes Filmic: erhält Teamfarben, rollt Lichter ab
  '  float l = dot(c, vec3(0.2126,0.7152,0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5;',
  '  vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * vig; c *= clamp(v, 0.0, 1.0);',
  '  c += (hash(vUv * 1700.0) - 0.5) * grain;',
  '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
  '}',
].join('\n');

function gfxfxInit() {
  const r = SC.r, gl2 = r.capabilities.isWebGL2;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: GFXFX_VS, fragmentShader: GFXFX_BRIGHT, uniforms: {}, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(quad); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: GFXFX_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  GFXFX.q = quad; GFXFX.sc = sc; GFXFX.cam = cam; GFXFX.gl2 = gl2;
  GFXFX.mBright = mat(GFXFX_BRIGHT, { tex: { value: null }, thr: { value: 0.78 } });
  GFXFX.mBlur = mat(GFXFX_BLUR, { tex: { value: null }, dir: { value: new THREE.Vector2() } });
  GFXFX.mComp = mat(GFXFX_COMP, { tex: { value: null }, bloom: { value: null }, bs: { value: 0.5 }, expo: { value: 1.0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1.08 }, con: { value: 1.06 }, vig: { value: 0.55 }, grain: { value: 0.018 }, time: { value: 0 } });
  GFXFX.on = true;
}
function gfxfxTargets(w, h) {
  const dispose = t => { if (t) t.dispose(); };
  dispose(GFXFX.rt); dispose(GFXFX.b1); dispose(GFXFX.b2); dispose(GFXFX.c1); dispose(GFXFX.c2);
  const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
  const ms = GFXFX.gl2 && gfxQ().id >= 2;
  GFXFX.rt = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, Object.assign({}, o, { depthBuffer: true })) : new THREE.WebGLRenderTarget(w, h, Object.assign({}, o, { depthBuffer: true }));
  if (ms) GFXFX.rt.samples = gfxQ().id >= 3 ? 8 : 4;
  const w2 = Math.max(2, w >> 1), h2 = Math.max(2, h >> 1), w4 = Math.max(2, w >> 2), h4 = Math.max(2, h >> 2);
  GFXFX.b1 = new THREE.WebGLRenderTarget(w2, h2, o); GFXFX.b2 = new THREE.WebGLRenderTarget(w2, h2, o);
  GFXFX.c1 = new THREE.WebGLRenderTarget(w4, h4, o); GFXFX.c2 = new THREE.WebGLRenderTarget(w4, h4, o);
  GFXFX.w = w; GFXFX.h = h; GFXFX.msq = gfxQ().id;
}
function gfxfxPass(mat, target) { GFXFX.q.material = mat; SC.r.setRenderTarget(target); SC.r.render(GFXFX.sc, GFXFX.cam); }
function gfxfxBlur(src, a, b, w, h) {
  const m = GFXFX.mBlur, u = m.uniforms;
  u.tex.value = src; u.dir.value.set(1 / w, 0); gfxfxPass(m, a);
  u.tex.value = a.texture; u.dir.value.set(0, 1 / h); gfxfxPass(m, b);
}
const GFXFX_GRADE = { day: [1.03, 1.0, 0.95], dusk: [1.06, 0.97, 0.9], night: [0.9, 0.97, 1.1] };

function gfxfxRender() {
  const r = SC.r, size = r.getDrawingBufferSize(new THREE.Vector2()), w = size.x | 0, h = size.y | 0, q = gfxQ();
  if (!GFXFX.on) gfxfxInit();
  if (!GFXFX.rt || GFXFX.w !== w || GFXFX.h !== h || GFXFX.msq !== q.id) gfxfxTargets(w, h);
  const W = SC.W, wk = W ? (W.wxK || 0) : 0, tod = window.__tod || 'day', g = GFXFX_GRADE[tod] || GFXFX_GRADE.day, c = GFXFX.mComp.uniforms;
  r.setRenderTarget(GFXFX.rt); r.render(SC.scene, SC.cam);
  // Bloom
  GFXFX.mBright.uniforms.tex.value = GFXFX.rt.texture; GFXFX.mBright.uniforms.thr.value = tod === 'night' ? 0.55 : 0.8; gfxfxPass(GFXFX.mBright, GFXFX.b1);
  gfxfxBlur(GFXFX.b1.texture, GFXFX.b2, GFXFX.b1, GFXFX.b1.width, GFXFX.b1.height);
  if (q.id >= 2) { gfxfxBlur(GFXFX.b1.texture, GFXFX.c1, GFXFX.c2, GFXFX.c1.width, GFXFX.c1.height); }
  c.tex.value = GFXFX.rt.texture; c.bloom.value = (q.id >= 2 ? GFXFX.c2 : GFXFX.b1).texture;
  c.bs.value = (tod === 'night' ? 0.9 : tod === 'dusk' ? 0.7 : 0.45) * (1 - 0.5 * wk);
  c.expo.value = (tod === 'night' ? 1.12 : 1.04); c.tint.value.set(g[0], g[1], g[2]);
  c.sat.value = 1.1 - 0.3 * wk; c.con.value = 1.06 + 0.02 * wk; c.vig.value = 0.55 + 0.25 * wk; c.grain.value = q.id >= 2 ? 0.016 : 0.008; c.time.value = (performance.now() % 1000) / 1000;
  gfxfxPass(GFXFX.mComp, null);
}
// Ersetzt renderScene: Post-Prozess wenn aktiv, sonst wie bisher. Misst Bildzeit und regelt optional die Qualität.
const _gfxfxRS = renderScene;
renderScene = function () {
  const t0 = performance.now();
  if (OPT.post && gfxQ().id >= 1 && !GFXFX.err) {
    try { gfxfxRender(); } catch (e) { GFXFX.err = e.message || String(e); try { SC.r.setRenderTarget(null); } catch (e2) { /* */ } _gfxfxRS(); }
  } else { try { SC.r.setRenderTarget(null); } catch (e) { /* */ } _gfxfxRS(); }
  gfxfxMeasure(t0);
};
function gfxfxMeasure(t0) {
  const now = performance.now(); GFXFX.ms += (now - t0 - GFXFX.ms) * 0.1;
  if (GFXFX.last) { const dt = now - GFXFX.last; if (dt > 0 && dt < 500) { GFXFX.ema += (1000 / dt - GFXFX.ema) * 0.08; GFXFX.fps = GFXFX.ema; } }
  GFXFX.last = now; GFXFX.frames++;
  if (!OPT.gfxAuto || GFXFX.frames < 180) return;                                  // erst nach Warmlauf regeln
  if (GFXFX.ema < 34) GFXFX.slow += 1; else GFXFX.slow = Math.max(0, GFXFX.slow - 2);
  if (GFXFX.slow > 150 && gfxQ().id > 0) { GFXFX.slow = 0; GFXFX.frames = 100; const to = gfxQ().id - 1; gfxApplyPreset(to); if (typeof admToast === 'function') try { admToast(MZ('Auto-Qualität: Stufe ' + GFXQ[to].de, 'Auto quality: ' + GFXQ[to].en)); } catch (e) { /* */ } }
}
// Beim Neustart einer Session die Messung zurücksetzen
const _gfxfxBW = buildWorld;
buildWorld = function (trk, tdef) { GFXFX.frames = 0; GFXFX.slow = 0; GFXFX.ema = 60; GFXFX.err = null; _gfxfxBW(trk, tdef); };

// ---- Einstellungen: Post-Effekte & Auto-Qualität ----
const _gfxfxHtml = gfxHtml;
gfxHtml = function () {
  return `<label class="chk" for="gPost"><input type="checkbox" id="gPost"${OPT.post ? ' checked' : ''}> ${MZ('Post-Effekte (Bloom, Filmic-Farben, Vignette, MSAA)', 'Post effects (bloom, filmic colour, vignette, MSAA)')}</label>
    <label class="chk" for="gAuto"><input type="checkbox" id="gAuto"${OPT.gfxAuto ? ' checked' : ''}> ${MZ('Auto-Qualität (senkt die Stufe bei zu niedrigen FPS)', 'Auto quality (lowers the level when FPS is too low)')}</label>` + _gfxfxHtml();
};
const _gfxfxBind = bindGfx;
bindGfx = function (root) {
  _gfxfxBind(root);
  const p = $('#gPost', root), a = $('#gAuto', root);
  if (p) p.onchange = e => { OPT.post = e.target.checked ? 1 : 0; GFXFX.err = null; saveOpts(); };
  if (a) a.onchange = e => { OPT.gfxAuto = e.target.checked ? 1 : 0; saveOpts(); };
};
