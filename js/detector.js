// Notas Mágicas · detector de notas por micrófono (módulo ES, navegador y Node).
// Tono: McLeod Pitch Method (NSDF + picos clave + corrección de octava). Sin dependencias.

const F_MIN = 120, F_MAX = 1100;
const K_PICO = 0.9;          // MPM: primer pico clave >= 90% del mayor (evita octava abajo)
const CLARIDAD_MIN = 0.8;    // claridad mínima para aceptar un cuadro
const CLARIDAD_RESCATE = 0.7; // pico agudo aceptado bajo un acompañamiento grave
const RMS_MIN = 0.004;       // umbral absoluto de volumen sin calibrar
const RAZON_ATAQUE = 1.5;    // subida de energía (≈ +3.5 dB en 20 ms) = golpe nuevo
const VENTANA_ATAQUE_MS = 200;
const CUADROS_ESTABLES = 2;
const PISO_GRAVE = 56;       // esperando octava 4-5: se ignora lo oído < 56 (G3 y más grave = acompañamiento)
const MEMORIA_ATAQUE = 3;    // cuadros previos (60 ms) contra los que se compara la subida: el batido no cuenta como golpe
const ESPERA_PREVIA_MS = 40; // tras un golpe, la nota que ya sonaba antes no cuenta hasta que la ventana se renueva
// Nota esperada: energía en sus armónicos (ver evidenciaNota). Umbrales medidos con sonido simulado
// (piano digital + acordes de la app por parlante, eco, notas equivocadas a ±1, ±2, 4.ª y 5.ª).
const EV_FRAC = 0.35, EV_SUB = 0.8, EV_SUB_ARM = 4.5, EV_VECINAS = 1.8;
// o bien: casi toda la energía en sus armónicos (melodía que domina un acorde con su misma nota)
const EV_FRAC_ALTA = 0.75, EV_SUB_B = 2.5, EV_SUB_ARM_B = 2.8;

export function midiAHz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

export function hzAMidi(hz) {
  const f = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(f);
  return { midi, cents: Math.round((f - midi) * 1000) / 10 };
}

export function detectarTono(buf, sampleRate) {
  const N = buf.length;
  let media = 0;
  for (let i = 0; i < N; i++) media += buf[i];
  media /= N;
  const x = new Float32Array(N);
  let e = 0;
  for (let i = 0; i < N; i++) { const v = buf[i] - media; x[i] = v; e += v * v; }
  const rms = Math.sqrt(e / N);
  if (rms < 1e-4) return { hz: null, claridad: 0, rms };

  const maxTau = Math.min(Math.floor(sampleRate / F_MIN) + 2, (N >> 1) - 1);
  const minTau = Math.max(2, Math.floor(sampleRate / F_MAX));
  const nsdf = new Float32Array(maxTau + 2);
  let m = 2 * e;
  for (let tau = 0; tau <= maxTau + 1; tau++) {
    if (tau > 0) m -= x[tau - 1] * x[tau - 1] + x[N - tau] * x[N - tau];
    let acf = 0;
    for (let j = 0, lim = N - tau; j < lim; j++) acf += x[j] * x[j + tau];
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }

  // picos clave: el máximo de cada zona positiva, después del primer cruce a negativo
  const picos = [];
  let tau = 1;
  while (tau <= maxTau && nsdf[tau] > 0) tau++;
  let mejorT = -1, mejorV = -Infinity;
  for (; tau <= maxTau; tau++) {
    const v = nsdf[tau];
    if (v > 0) {
      if (v > mejorV) { mejorV = v; mejorT = tau; }
    } else if (mejorT >= 0) {
      if (mejorT >= minTau) picos.push([mejorT, mejorV]);
      mejorT = -1; mejorV = -Infinity;
    }
  }
  if (mejorT >= minTau) picos.push([mejorT, mejorV]);
  if (!picos.length) return { hz: null, claridad: 0, rms };

  let max = 0;
  for (const p of picos) if (p[1] > max) max = p[1];
  const elegido = picos.find(p => p[1] >= K_PICO * max);
  const t = elegido[0];
  // interpolación parabólica
  const a = nsdf[t - 1], b = nsdf[t], c = nsdf[t + 1];
  const den = a - 2 * b + c;
  const desp = den !== 0 ? 0.5 * (a - c) / den : 0;
  const tauFino = t + (Math.abs(desp) < 1 ? desp : 0);
  const hz = sampleRate / tauFino;
  const claridad = Math.max(0, Math.min(1, b));
  const lista = picos.map(([pt, pv]) => ({ hz: sampleRate / pt, v: pv })); // extra: candidatos (agudo → grave)
  if (hz < F_MIN * 0.97 || hz > F_MAX * 1.03 || claridad < 0.5) return { hz: null, claridad, rms, picos: lista };
  return { hz, claridad, rms, picos: lista };
}

// ---- nota esperada: amplitud de armónicos con Goertzel sobre la ventana con Hann ----
let _hann = null;
function ventanaHann(n) {
  if (!_hann || _hann.length !== n) {
    _hann = new Float32Array(n);
    for (let i = 0; i < n; i++) _hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  }
  return _hann;
}

// amplitud (como la de una senoide) de la frecuencia hz en la señal ya ventaneada xw
function amplitud(xw, hz, sr) {
  const w = 2 * Math.PI * hz / sr, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < xw.length; i++) { const s0 = xw[i] + c * s1 - s2; s2 = s1; s1 = s0; }
  const re = s1 - s2 * Math.cos(w), im = s2 * Math.sin(w);
  return 4 * Math.sqrt(re * re + im * im) / xw.length;
}

const INARM = 0.0008; // inarmonicidad típica de piano (los armónicos altos suben un poco)
// ¿Suena la nota esperada? Se acepta solo si sus armónicos se llevan buena parte de la energía, si las
// notas vecinas (±1, ±2 semitonos) no la explican mejor y si no parece armónico de una nota más grave.
export function evidenciaNota(buf, sr, midi, desfaseCents = 0) {
  const N = buf.length, hann = ventanaHann(N);
  let media = 0;
  for (let i = 0; i < N; i++) media += buf[i];
  media /= N;
  const xw = new Float32Array(N);
  let e = 0;
  for (let i = 0; i < N; i++) { const v = buf[i] - media; e += v * v; xw[i] = v * hann[i]; }
  const pot = e / N;
  if (pot <= 0) return { ok: false };
  const nyq = sr / 2.2;
  let mejor = null;
  for (const dc of [-30, -15, 0, 15, 30]) {
    const f = midiAHz(midi) * Math.pow(2, (desfaseCents + dc) / 1200);
    const a = [];
    let comb = 0;
    for (let h = 1; h <= 6; h++) {
      const fh = h * f * Math.sqrt(1 + INARM * h * h);
      const v = fh < nyq ? amplitud(xw, fh, sr) : 0;
      a.push(v); comb += v * v / 2;
    }
    if (!mejor || comb > mejor.comb) mejor = { dc, f, a, comb };
  }
  const { f, a } = mejor;
  const frac = mejor.comb / pot;
  const arriba = Math.max(a[0], a[1]) + 1e-9;
  const sub = arriba / (Math.max(amplitud(xw, f / 2, sr), amplitud(xw, 1.5 * f, sr), amplitud(xw, f / 3, sr), amplitud(xw, 2 * f / 3, sr)) + 1e-9);
  // armónicos de una nota más grave que caen entre los de la esperada (1.5f y 2.5f si es f/2; 4f/3 y 5f/3
  // si es f/3; 5f/4 y 7f/4 si es f/4): el parlante del celular borra las fundamentales graves, no estos.
  let otros = 0;
  for (const k of [1.5, 2.5, 4 / 3, 5 / 3, 5 / 4, 7 / 4]) if (k * f < nyq) otros = Math.max(otros, amplitud(xw, k * f, sr));
  const subArm = arriba / (otros + 1e-9);
  const comb4 = a[0] * a[0] + a[1] * a[1] + a[2] * a[2] + a[3] * a[3];
  let vecina = 0;
  for (const d of [-2, -1, 1, 2]) {
    const g = midiAHz(midi + d) * Math.pow(2, (desfaseCents + mejor.dc) / 1200);
    let c = 0;
    for (let h = 1; h <= 4; h++) { const fh = h * g * Math.sqrt(1 + INARM * h * h); if (fh < nyq) { const v = amplitud(xw, fh, sr); c += v * v; } }
    if (c > vecina) vecina = c;
  }
  const vecinas = comb4 / (vecina + 1e-12);
  const ok = vecinas >= EV_VECINAS && ((frac >= EV_FRAC && sub >= EV_SUB && subArm >= EV_SUB_ARM)
    || (frac >= EV_FRAC_ALTA && sub >= EV_SUB_B && subArm >= EV_SUB_ARM_B));
  return { ok, frac, sub, subArm, vecinas, cents: desfaseCents + mejor.dc };
}

function rmsCola(buf, n) {
  let s = 0;
  const ini = Math.max(0, buf.length - n);
  for (let i = ini; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / (buf.length - ini));
}

function mediana(arr) {
  if (!arr.length) return NaN;
  const s = [...arr].sort((p, q) => p - q);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
}

export class DetectorNotas {
  constructor({ sampleRate, octavaLibre = true } = {}) {
    this.sampleRate = sampleRate;
    this.octavaLibre = octavaLibre;
    this.ruidoRms = 0;
    this.desfaseCents = 0;
    this.esperado = null;
    this.salto = Math.round(sampleRate * 0.02);
    this.ultimo = { hz: null, claridad: 0, rms: 0 };
    this._colas = [];
    this._ataqueT = -Infinity;
    this._estable = null;
    this._previo = null;
    this._huecos = 0;
    this._emitido = true;
    this._cand = null;
    this._cuenta = 0;
  }

  esperar(midi) { this.esperado = midi == null ? null : midi; }

  ajustarCalibracion({ ruidoRms, desfaseCents } = {}) {
    if (Number.isFinite(ruidoRms)) this.ruidoRms = Math.max(0, ruidoRms);
    if (Number.isFinite(desfaseCents)) this.desfaseCents = desfaseCents;
  }

  get umbral() { return Math.max(RMS_MIN, this.ruidoRms * 3); }

  _midiDe(hz) { return hzAMidi(hz * Math.pow(2, -this.desfaseCents / 1200)); }

  _coincide(midi) {
    const esp = this.esperado;
    if (esp == null) return true;
    if (!this.octavaLibre) return midi === esp;
    return ((midi - esp) % 12 + 12) % 12 === 0 && midi >= 48 && midi <= 95;
  }

  _mismaClase(a, b) { return ((a - b) % 12 + 12) % 12 === 0; }

  procesar(buf, tMs) {
    const r = detectarTono(buf, this.sampleRate);
    this.ultimo = r;
    const g = this.umbral;
    const cola = rmsCola(buf, this.salto);
    const antes = Math.max(g * 0.5, ...this._colas);
    if (cola > g && cola > antes * RAZON_ATAQUE) {
      this._ataqueT = tMs; this._emitido = false; this._cand = null; this._cuenta = 0;
      this._previo = this._estable; // lo que ya sonaba (legato/resonancia) no es la nota nueva
    }
    this._colas.push(cola);
    if (this._colas.length > MEMORIA_ATAQUE) this._colas.shift();

    let midi = null, cents = 0;
    if (r.hz != null && r.rms > g && r.claridad >= CLARIDAD_MIN) {
      ({ midi, cents } = this._midiDe(r.hz));
      if (this.esperado != null && this.esperado >= 60 && (midi < PISO_GRAVE || midi <= this.esperado - 24)) midi = null; // acompañamiento grave o subarmónico
    }
    // Melodía encima de un acompañamiento grave: el pico más fuerte sale grave (periodo común
    // melodía+acompañamiento), pero hay un pico claro más agudo: la melodía. Se toma el más agudo.
    const esp = this.esperado;
    if ((midi == null || midi < 60) && esp != null && esp >= 60 && r.picos && r.rms > g) {
      let max = 0;
      for (const p of r.picos) if (p.v > max) max = p.v;
      for (const p of r.picos) { // vienen de agudo a grave
        if (p.hz > F_MAX * 1.03 || p.v < CLARIDAD_RESCATE || p.v < 0.8 * max) continue;
        const c = this._midiDe(p.hz);
        if (c.midi >= PISO_GRAVE && (midi == null || c.midi > midi)) ({ midi, cents } = c);
        break;
      }
    }
    // Nota esperada: si el camino normal no la ve (acompañamiento fuerte, parlante que borra la
    // fundamental), se busca su energía en el espectro. Nunca contradice una nota clara distinta.
    if (esp != null && esp >= 60 && r.rms > g && !this._emitido && tMs - this._ataqueT <= VENTANA_ATAQUE_MS) {
      const claraOtra = midi != null && r.claridad >= CLARIDAD_MIN && midi >= PISO_GRAVE && !this._mismaClase(midi, esp) && r.hz != null && this._midiDe(r.hz).midi === midi;
      if (!claraOtra && (midi == null || !this._mismaClase(midi, esp))) {
        const ev = evidenciaNota(buf, this.sampleRate, esp, this.desfaseCents);
        if (globalThis.__DBG && ev.ok) console.log("   ev", esp, tMs.toFixed(0), JSON.stringify(ev, (k, v) => typeof v === "number" ? +v.toFixed(2) : v));
        if (ev.ok) { midi = esp; cents = Math.round((ev.cents - this.desfaseCents) * 10) / 10; }
      }
    }
    if (midi == null) { // un cuadro vacío suelto no borra al candidato (acompañamiento que tapa un instante)
      if (++this._huecos >= 2) { this._cand = null; this._cuenta = 0; }
      return null;
    }
    this._huecos = 0;
    if (midi === this._previo && tMs - this._ataqueT < ESPERA_PREVIA_MS) return null; // ventana aún con la nota vieja
    if (midi === this._cand) this._cuenta++; else { this._cand = midi; this._cuenta = 1; }
    if (this._cuenta >= CUADROS_ESTABLES) this._estable = midi;
    if (this._cuenta >= CUADROS_ESTABLES && !this._emitido && tMs - this._ataqueT <= VENTANA_ATAQUE_MS) {
      this._emitido = true;
      return { midi, cents, t: tMs, esperada: this._coincide(midi) };
    }
    return null;
  }

  calibrar(bufs, midiEsperado) {
    const fr = bufs.map(b => detectarTono(b, this.sampleRate));
    const minRms = Math.min(...fr.map(f => f.rms));
    const esNota = f => f.hz != null && f.claridad >= 0.9 && f.rms > Math.max(RMS_MIN, minRms * 3);
    const primera = fr.findIndex(esNota);
    let ruidoRms = this.ruidoRms;
    if (primera >= 3) ruidoRms = mediana(fr.slice(0, primera).map(f => f.rms));
    const cents = [];
    const ref = midiAHz(midiEsperado);
    for (const f of fr) {
      if (!esNota(f)) continue;
      let d = 1200 * Math.log2(f.hz / ref);
      d = ((d % 1200) + 1800) % 1200 - 600; // misma clase de nota en cualquier octava
      cents.push(d);
    }
    const desfaseCents = cents.length ? Math.round(mediana(cents) * 10) / 10 : this.desfaseCents;
    const ok = cents.length >= 5 && Math.abs(desfaseCents) <= 100 && Number.isFinite(ruidoRms);
    if (ok) this.ajustarCalibracion({ ruidoRms, desfaseCents });
    return { ok, ruidoRms, desfaseCents };
  }
}

const CLAVE = 'nm:calibracion';

function leerCalibracion() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const v = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    return v && Number.isFinite(v.ruidoRms) && Number.isFinite(v.desfaseCents) ? v : null;
  } catch { return null; }
}

function guardarCalibracion(c) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin espacio */ }
}

export class Oido {
  constructor({ onNota = () => {}, onNivel = () => {}, octavaLibre = true } = {}) {
    this.onNota = onNota;
    this.onNivel = onNivel;
    this.octavaLibre = octavaLibre;
    this.escuchando = false;
    this._esperado = null;
    this._cal = leerCalibracion() || { ruidoRms: 0, desfaseCents: 0 };
    this._det = null;
    this._recolectar = null;
  }

  get calibracion() { return { ...this._cal }; }

  // true si el audio quedó en pausa (p. ej. al volver de pantalla apagada sin un toque): no llega sonido.
  get suspendido() { return !!(this._ctx && this._ctx.state === 'suspended'); }
  reanudarAudio() { if (this.suspendido) { try { this._ctx.resume(); } catch { /* sigue */ } } }

  async iniciar() {
    if (this.escuchando) return;
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : null;
    if (!md || !md.getUserMedia) {
      const e = new Error('Micrófono no disponible en este navegador');
      e.name = 'NotFoundError';
      throw e;
    }
    const stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch { /* sigue */ } }
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    an.smoothingTimeConstant = 0;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const det = new DetectorNotas({ sampleRate: ctx.sampleRate, octavaLibre: this.octavaLibre });
    det.ajustarCalibracion(this._cal);
    det.esperar(this._esperado);
    Object.assign(this, { _stream: stream, _ctx: ctx, _src: src, _an: an, _buf: buf, _det: det });
    this._timer = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      if (this._recolectar) { this._recolectar.push(new Float32Array(buf)); det.procesar(buf, performance.now()); }
      else {
        const ev = det.procesar(buf, performance.now());
        if (ev) this.onNota(ev);
      }
      this.onNivel(det.ultimo.rms);
    }, 20);
    this.escuchando = true;
  }

  detener() {
    clearInterval(this._timer);
    this._timer = null;
    if (this._stream) this._stream.getTracks().forEach(t => t.stop());
    if (this._src) { try { this._src.disconnect(); } catch { /* ya */ } }
    if (this._ctx) { try { this._ctx.close(); } catch { /* ya */ } }
    this._stream = this._ctx = this._src = this._an = this._det = null;
    this._recolectar = null;
    this.escuchando = false;
  }

  esperar(midi) {
    this._esperado = midi == null ? null : midi;
    if (this._det) this._det.esperar(this._esperado);
  }

  // 0.6 s de silencio y luego la nota; total ms.
  async calibrar(midiEsperado, ms = 2500) {
    if (!this.escuchando) await this.iniciar();
    this._recolectar = [];
    await new Promise(r => setTimeout(r, Math.max(ms, 1200)));
    const bufs = this._recolectar || [];
    this._recolectar = null;
    if (!this._det) return { ok: false, ruidoRms: this._cal.ruidoRms, desfaseCents: this._cal.desfaseCents };
    const res = this._det.calibrar(bufs, midiEsperado);
    if (res.ok) {
      this._cal = { ruidoRms: res.ruidoRms, desfaseCents: res.desfaseCents };
      guardarCalibracion(this._cal);
    }
    return res;
  }
}
