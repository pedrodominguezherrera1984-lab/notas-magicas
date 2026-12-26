// Notas Mágicas · oído: dice qué tecla sonó (con su octava) sin saber cuál se pide.
// Tras cada golpe toma una ventana larga, saca los picos del espectro y busca la tecla
// cuyos armónicos los explican mejor. Si dos teclas quedan parejas, no adivina: midi = null.
export const VENTANA = 8192;
const N_FFT = 16384, F_TOPE = 5200, MIDI_MIN = 36, MIDI_MAX = 96;
const RMS_MIN = 0.003, RAZON_ATAQUE = 1.5, MEMORIA = 5; // MEMORIA en cuadros de 20 ms
const LISTA_MS = 195, TOPE_MS = 400; // la ventana (171 ms) debe quedar toda después del golpe
// Confirmación pronta: con una ventana corta (85 ms) y condiciones más duras. Si no queda clara, decide la larga de siempre.
// La nota pedida se confirma en 2 cuadros; cualquier otra necesita 3 y más margen (para no poner una tecla roja por error).
export const PRONTO = { ventana: 4096, desde: 75, cuadros: 2, margen: 0.1, cuadrosOtra: 3, margenOtra: 0.2, minimo: 0.2, cobertura: 0.7, cents: 12, crece: 1.5 };
const MISMA_MS = 250; // un golpe que crece en dos tiempos no son dos teclas: la misma nota tan seguida cuenta una vez
const HASTA_GOLPE_MS = 35; // lo que tarda en notarse el golpe (medido con el sonido real)
export const AJUSTES = { tol: 35, falta: 0.55, margen: 0.08, minimo: 0.15, piso: 0.04, exp: 0.5, resta: 0.7, cobertura: 0.6, cuadros: 3, fund: 0.12 };

export function midiAHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
export function hzAMidi(hz) {
  const f = 69 + 12 * Math.log2(hz / 440), midi = Math.round(f);
  return { midi, cents: Math.round((f - midi) * 1000) / 10 };
}

const _cos = new Float64Array(N_FFT / 2), _sin = new Float64Array(N_FFT / 2);
for (let i = 0; i < N_FFT / 2; i++) { _cos[i] = Math.cos(2 * Math.PI * i / N_FFT); _sin[i] = Math.sin(2 * Math.PI * i / N_FFT); }
const _hann = {};
function hann(W) { return _hann[W] || (_hann[W] = Float64Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (W - 1)))); }

export function espectro(x, W = VENTANA) { // magnitudes de las últimas W muestras de x
  const n = N_FFT, re = new Float64Array(n), im = new Float64Array(n), H = hann(W), o = x.length - W;
  for (let i = 0; i < W; i++) re[i] = x[o + i] * H[i];
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, paso = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
      const c = _cos[k * paso], s = -_sin[k * paso], a = i + k, b = a + h;
      const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  const m = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) m[i] = 4 * Math.hypot(re[i], im[i]) / W;
  return m;
}

export function picosDe(mag, sr, resta = null) {
  const df = sr / N_FFT, tope = Math.min(mag.length - 2, Math.floor(F_TOPE / df)), p = [];
  let max = 0;
  const v = (i) => (resta ? Math.max(0, mag[i] - resta[i]) : mag[i]);
  for (let i = Math.floor(55 / df); i <= tope; i++) if (v(i) > max) max = v(i);
  for (let i = Math.floor(55 / df); i <= tope; i++) {
    const b = v(i), a = v(i - 1), c = v(i + 1);
    if (b < a || b <= c || b < max * AJUSTES.piso) continue;
    const den = a - 2 * b + c, d = den ? 0.5 * (a - c) / den : 0;
    p.push({ hz: (i + Math.max(-1, Math.min(1, d))) * df, a: b / max });
  }
  return p;
}

const INARM = 0.0002;
export function elegirTecla(picos) {
  if (!picos.length) return { midi: null };
  const peso = picos.map((p) => Math.pow(p.a, AJUSTES.exp));
  const total = peso.reduce((s, x) => s + x, 0), lista = [];
  for (let m = MIDI_MIN; m <= MIDI_MAX; m++) {
    const f0 = midiAHz(m); let exp = 0, hay = 0, debe = 0, mejorA = 0, cents = 0, a1 = 0;
    const usados = new Set();
    for (let h = 1; h <= 24; h++) {
      const f = f0 * h * Math.sqrt(1 + INARM * h * h); if (f > F_TOPE) break;
      let bi = -1, bd = AJUSTES.tol; const tolHz = Math.max(AJUSTES.tol, 1200 * Math.log2(1 + 5 / f));
      bd = tolHz;
      for (let i = 0; i < picos.length; i++) { const d = Math.abs(1200 * Math.log2(picos[i].hz / f)); if (d < bd && !usados.has(i)) { bd = d; bi = i; } }
      const w = h <= 6 ? Math.pow(h, m >= 72 ? -1.6 : -0.5) : 0; // las agudas casi no traen armónicos
      // al parlante y al micrófono no les llegan las fundamentales graves: no se exigen
      const exige = f < 180 ? 0.15 : 1;
      debe += w * exige;
      if (bi >= 0) { usados.add(bi); if (h === 1) a1 = picos[bi].a; exp += peso[bi]; hay += w * exige * Math.min(1, peso[bi] / 0.35); if (picos[bi].a > mejorA) { mejorA = picos[bi].a; cents = 1200 * Math.log2(picos[bi].hz / f); } }
    }
    // De Sol3 hacia arriba la fundamental sí llega: si domina, basta (este teclado suena casi puro);
    // si no está, esos armónicos son de otra tecla.
    let cob = hay / (debe || 1);
    if (m >= 55) cob = a1 < AJUSTES.fund ? cob * 0.4 : Math.max(cob, Math.min(1, a1 / 0.6));
    lista.push({ midi: m, s: exp / total - AJUSTES.falta * (1 - cob), cents, cob });
  }
  lista.sort((a, b) => b.s - a.s);
  const [p, q] = lista, seguro = p.s >= AJUSTES.minimo && p.s - q.s >= AJUSTES.margen && p.cob >= AJUSTES.cobertura;
  return { midi: seguro ? p.midi : null, mejor: p.midi, segundo: q.midi, s: p.s, margen: p.s - q.s, cob: p.cob, cents: Math.round(p.cents * 10) / 10 };
}

// Cuánto creció la fundamental con el golpe: si ya venía sonando igual, es resonancia y no una tecla nueva.
function crecio(mag, antes, hz, sr) {
  const c = Math.round(hz * N_FFT / sr); let a = 0, b = 1e-9;
  for (let i = c - 3; i <= c + 3; i++) { a = Math.max(a, mag[i]); if (antes) b = Math.max(b, antes[i]); }
  return a / b;
}
function rmsCola(b, n) { let s = 0; for (let i = b.length - n; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / n); }

export class DetectorNotas {
  constructor({ sampleRate } = {}) {
    this.sampleRate = sampleRate; this.ruidoRms = 0; this.esperado = null;
    this.ultimo = { hz: null, claridad: 0, rms: 0 };
    this._salto = Math.round(sampleRate * 0.02); this._colas = []; this._previas = []; this._golpe = null;
  }
  // La nota pedida NO cambia qué tecla se oye; solo decide cuántos cuadros hacen falta para confirmarla pronto.
  esperar(midi) { this.esperado = midi == null ? null : midi; }
  ajustarCalibracion({ ruidoRms } = {}) { if (Number.isFinite(ruidoRms)) this.ruidoRms = Math.max(0, Math.min(0.02, ruidoRms)); }
  get umbral() { return Math.max(RMS_MIN, this.ruidoRms * 2.5); }

  // buf: últimas VENTANA muestras. Devuelve { midi, cents, t, esperada }, { duda: true, t } o null.
  procesar(buf, tMs) {
    const cola = rmsCola(buf, this._salto), g = this.umbral;
    this.ultimo = { hz: null, claridad: 0, rms: cola };
    const antes = this._colas.length ? Math.max(g * 0.5, ...this._colas) : Infinity;
    let sale = null;
    if (cola > g && cola > antes * RAZON_ATAQUE && !(this._golpe && tMs - this._golpe.t < 90)) {
      this._golpe = { t: tMs, previa: this._previas[0] || null };
    }
    const G = this._golpe, van = G ? tMs - G.t : 0;
    if (G && van >= PRONTO.desde && van < LISTA_MS) {
      const m = this._pronta(G, buf);
      if (m) { sale = { ...m, t: tMs, desde: van + HASTA_GOLPE_MS }; this._golpe = null; }
    } else if (G && van >= LISTA_MS) {
      let resta = null;
      if (G.previa) { G.fondo = G.fondo || espectro(G.previa); resta = G.fondo.map((v) => v * AJUSTES.resta); }
      const r = elegirTecla(picosDe(espectro(buf), this.sampleRate, resta));
      if (r.midi != null && r.midi === G.cand) G.veces++; else { G.cand = r.midi; G.veces = r.midi == null ? 0 : 1; }
      if (G.veces >= AJUSTES.cuadros) { sale = { midi: r.midi, cents: r.cents, t: tMs, desde: van + HASTA_GOLPE_MS, esperada: this.esperado == null || r.midi === this.esperado }; this._golpe = null; }
      else if (van >= TOPE_MS) { sale = { duda: true, t: tMs, mejor: r.mejor }; this._golpe = null; } // mejor: a qué tecla se parecía
    }
    if (sale && !sale.duda) {
      const u = this._ultima, golpe = tMs - sale.desde;
      this._ultima = { midi: sale.midi, t: golpe, sono: tMs };
      if (u && u.midi === sale.midi && (golpe - u.t < MISMA_MS || tMs - u.sono < MISMA_MS)) sale = null;
    }
    this._colas.push(cola); if (this._colas.length > MEMORIA) this._colas.shift();
    this._previas.push(Float32Array.from(buf)); if (this._previas.length > 3) this._previas.shift();
    return sale;
  }
  _pronta(G, buf) {
    const P = PRONTO, mag = espectro(buf, P.ventana);
    if (G.previa && !G.fondoC) G.fondoC = espectro(G.previa, P.ventana);
    const r = elegirTecla(picosDe(mag, this.sampleRate, G.fondoC ? G.fondoC.map((v) => v * AJUSTES.resta) : null));
    const pedida = r.midi != null && r.midi === this.esperado;
    const clara = r.midi != null && r.margen >= (pedida ? P.margen : P.margenOtra) && r.s >= P.minimo && r.cob >= P.cobertura
      && Math.abs(r.cents) <= P.cents && crecio(mag, G.fondoC, midiAHz(r.midi), this.sampleRate) >= P.crece;
    if (clara && r.midi === G.candC) G.vecesC++; else { G.candC = clara ? r.midi : null; G.vecesC = clara ? 1 : 0; }
    if (!clara || G.vecesC < (pedida ? P.cuadros : P.cuadrosOtra)) return null;
    return { midi: r.midi, cents: r.cents, esperada: this.esperado == null || pedida, pronto: true };
  }
}

export class Oido {
  constructor({ onNota = () => {}, onDuda = () => {}, onNivel = () => {}, onCorte = () => {} } = {}) {
    this.onCorte = onCorte; this.onNota = onNota; this.onDuda = onDuda; this.onNivel = onNivel;
    this.escuchando = false; this._esperado = null; this._ruido = 0; this._det = null;
  }
  get calibracion() { return { ruidoRms: this._ruido, desfaseCents: 0 }; }
  get suspendido() { return !!(this._ctx && this._ctx.state === 'suspended'); }
  reanudarAudio() { if (this.suspendido) { try { this._ctx.resume(); } catch { /* sigue */ } } }
  iniciar() { // dos llamadas a la vez dejaban dos oídos encendidos: cada tecla sonaba dos veces
    if (this.escuchando) return Promise.resolve();
    if (this._abriendo) return this._abriendo;
    const p = this._abrir().finally(() => { if (this._abriendo === p) this._abriendo = null; });
    return (this._abriendo = p);
  }
  async _abrir() {
    const turno = this._turno || 0, viejo = () => turno !== (this._turno || 0); // detener() mientras abre: esta apertura ya no vale
    const soltar = (st, c) => { st.getTracks().forEach((t) => t.stop()); try { c?.close(); } catch { /* ya */ } };
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : null;
    if (!md || !md.getUserMedia) { const e = new Error('Micrófono no disponible en este navegador'); e.name = 'NotFoundError'; throw e; }
    // sin filtros de voz: deforman el piano
    const stream = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (viejo()) return soltar(stream);
    const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
    // sin un toque, el iPad puede no contestar nunca: no se espera más de un segundo y medio
    if (ctx.state === 'suspended') { try { await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 1500))]); } catch { /* sigue */ } }
    if (viejo()) return soltar(stream, ctx);
    if (ctx.state === 'suspended') window.addEventListener?.('pointerdown', () => { ctx.resume()?.catch?.(() => {}); }, { once: true }); // con el primer toque oye
    const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = VENTANA; an.smoothingTimeConstant = 0; src.connect(an);
    const buf = new Float32Array(VENTANA), det = new DetectorNotas({ sampleRate: ctx.sampleRate });
    det.ajustarCalibracion({ ruidoRms: this._ruido }); det.esperar(this._esperado);
    Object.assign(this, { _stream: stream, _ctx: ctx, _src: src, _an: an, _det: det });
    this._timer = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const ev = det.procesar(buf, performance.now());
      if (this._niveles) this._niveles.push(det.ultimo.rms);
      else if (ev) { if (ev.duda) this.onDuda(ev); else this.onNota(ev); }
      this.onNivel(det.ultimo.rms);
    }, 20);
    this.escuchando = true;
    // 'ended' solo llega si lo corta el sistema; detener() no lo dispara
    for (const t of stream.getTracks()) t.addEventListener?.('ended', () => { if (this._stream === stream) { this.detener(); this.onCorte(); } });
  }
  detener() {
    this._turno = (this._turno || 0) + 1; this._abriendo = null;
    clearInterval(this._timer); this._timer = null; this._niveles = null;
    if (this._stream) this._stream.getTracks().forEach((t) => t.stop());
    if (this._src) { try { this._src.disconnect(); } catch { /* ya */ } }
    if (this._ctx) { try { this._ctx.close(); } catch { /* ya */ } }
    this._stream = this._ctx = this._src = this._an = this._det = null; this.escuchando = false;
  }
  esperar(midi) { this._esperado = midi == null ? null : midi; if (this._det) this._det.esperar(this._esperado); }
  // Mide el ruido del cuarto (silencio al comienzo). La afinación no hace falta.
  async calibrar(_midi, ms = 2500) {
    if (!this.escuchando) await this.iniciar();
    this._niveles = [];
    await new Promise((r) => setTimeout(r, Math.max(ms, 1200)));
    const n = (this._niveles || []).sort((a, b) => a - b); this._niveles = null;
    if (!n.length || !this._det) return { ok: false, ruidoRms: this._ruido, desfaseCents: 0 };
    const ruidoRms = n[Math.floor(n.length * 0.2)], ok = ruidoRms < 0.02;
    if (ok) { this._ruido = ruidoRms; this._det.ajustarCalibracion({ ruidoRms }); }
    return { ok, ruidoRms, desfaseCents: 0 };
  }
}
