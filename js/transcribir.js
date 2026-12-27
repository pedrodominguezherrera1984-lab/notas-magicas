// Notas Mágicas · transcribir: grabación de UNA sola melodía -> notas. Módulo puro (sin DOM).
// Pasa el audio por el mismo detector del oído en vivo, cuadro a cuadro.
import { DetectorNotas, VENTANA, PRONTO, espectro, picosDe, elegirTecla } from './detector.js';
import { midiAP, ponerDedos } from './notas.js';

const ESTABLE = 7; // cuadros de 20 ms: más que medio ciclo de un vibrato
const CERCA = 0.3; // s: un cambio tan pegado a un golpe es ese mismo golpe

// Voz ligada: otra nota que se sostiene, aunque el volumen no suba. Añade a golpes (ordenados por t).
// Un salto de octava o de quinta+octava suele ser un armónico que queda sonando: no se escribe, sale como duda.
function porTono(golpes, tonos, dt) {
  const nuevos = [];
  let visto = null, veces = 0, huecos = 0, dicho = false, desde = 0, actual = null, g = 0;
  tonos.forEach((m, k) => {
    // hasta 3 cuadros sin tono no cortan la cuenta: un vibrato amplio los deja en cada vaivén
    if (m == null) { if (++huecos > 3) { visto = null; veces = 0; } return; }
    huecos = 0;
    if (m !== visto) { visto = m; veces = 0; dicho = false; desde = k; }
    if (++veces < ESTABLE || dicho) return;
    dicho = true;
    const t = Math.max(0, desde * dt - 0.04);
    while (g < golpes.length && golpes[g].t <= t + CERCA) actual = golpes[g++].midi;
    if (actual == null || m === actual || (golpes[g - 1] && t - golpes[g - 1].t < CERCA)) return;
    const armonico = [12, 19, 24].includes(Math.abs(m - actual));
    nuevos.push({ midi: armonico ? null : m, t });
    if (!armonico) actual = m;
  });
  golpes.push(...nuevos);
  golpes.sort((a, b) => a.t - b.t);
}

export function transcribir(muestras, sampleRate) {
  const g = leer(muestras, sampleRate);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

// Igual, pero suelta el hilo cada ~50 ms para que la pantalla no se congele.
export async function transcribirSinCongelar(muestras, sampleRate) {
  const g = leer(muestras, sampleRate);
  let r = g.next(), desde = Date.now();
  while (!r.done) {
    if (Date.now() - desde > 50) { await new Promise((ok) => setTimeout(ok, 0)); desde = Date.now(); }
    r = g.next();
  }
  return r.value;
}

function* leer(muestras, sampleRate) {
  if (!muestras?.length || !(sampleRate > 0)) return { notas: [], dudas: 0, avisos: ['No hay sonido para leer.'] };
  const paso = Math.round(sampleRate * 0.02);
  const x = new Float32Array(VENTANA + muestras.length + sampleRate); // silencio antes y después: oye la primera y la última
  x.set(muestras, VENTANA);
  const det = new DetectorNotas({ sampleRate }), golpes = [], rms = [], tonos = [];
  for (let i = VENTANA; i <= x.length; i += paso) {
    yield;
    const t = (i - VENTANA) / sampleRate, e = det.procesar(x.subarray(i - VENTANA, i), t * 1000);
    rms.push(det.ultimo.rms);
    // qué tono suena en este cuadro (ventana corta), para oír cambios sin golpe
    const r = det.ultimo.rms > det.umbral ? elegirTecla(picosDe(espectro(x.subarray(i - VENTANA, i), PRONTO.ventana), sampleRate)) : {};
    tonos.push(r.midi ?? null);
    // una duda llega al final de la espera (400 ms): su golpe fue antes
    if (e) golpes.push({ midi: e.duda ? null : e.midi, t: Math.max(0, t - (e.desde ?? 435) / 1000) });
  }
  porTono(golpes, tonos, paso / sampleRate);
  // La última nota dura hasta que su volumen cae a la décima parte.
  const fin = (desde) => {
    const k = Math.floor(desde * sampleRate / paso), cola = rms.slice(k), pico = Math.max(...cola.slice(0, 15));
    const j = cola.findIndex((v, n) => n > 5 && v < pico * 0.1);
    return (k + (j < 0 ? cola.length : j)) * paso / sampleRate;
  };
  const largos = golpes.map((g, k) => (golpes[k + 1] ? golpes[k + 1].t : fin(g.t)) - g.t);
  // El pulso es la duración corta habitual (cuartil bajo); las demás se cuentan en pulsos.
  const pulso = [...largos].sort((a, b) => a - b)[Math.floor(largos.length / 4)];
  const notas = [];
  golpes.forEach((g, k) => {
    if (g.midi != null) notas.push({ p: midiAP(g.midi), dur: Math.max(1, Math.min(8, Math.round(largos[k] / pulso))), dedo: 1 });
  });
  ponerDedos(notas);
  const dudas = golpes.length - notas.length, avisos = [];
  if (!notas.length) avisos.push('No oí notas claras. Acerca el micrófono y toca una nota a la vez.');
  else if (dudas) avisos.push(`${dudas} sonido(s) no quedaron claros y no se escribieron.`);
  return { notas, dudas, avisos };
}
