// Notas Mágicas · sonido sintetizado con Web Audio (sin archivos).
// Piano: varios armónicos con caída. Acompañamiento: acordes suaves en la octava 3,
// siempre por debajo de Sol#3 (midi 56) para que el detector no los confunda con la melodía.
import { pAMidi } from './notas.js';

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ARMONICOS = [1, 0.5, 0.28, 0.16, 0.09, 0.05];
const TECHO_ACORDE = 56; // midi: las notas del acorde quedan en [44, 55]

export const midiAHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 'C' 'Am' 'G7' 'F#m' 'Bb' -> lista de midi en la octava 3 (44..55). [] si no se entiende.
export function notasAcorde(nombre) {
  const m = /^([A-G])([#b]?)(m(?!aj))?(maj7|7)?/.exec(String(nombre || '').trim());
  if (!m) return [];
  const raiz = 48 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const iv = [0, m[3] ? 3 : 4, 7];
  if (m[4] === '7') iv.push(10);
  if (m[4] === 'maj7') iv.push(11);
  return iv.map((i) => {
    let x = raiz + i;
    while (x >= TECHO_ACORDE) x -= 12;
    while (x < TECHO_ACORDE - 12) x += 12;
    return x;
  });
}

export function crearSonido(opciones = {}) {
  const AC = opciones.AudioContext
    || (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext))
    || null;
  let ctx = null;
  let maestro = null;
  let bus = null; // acompañamiento
  let musica = opciones.musica !== false;
  const vivos = new Set();

  // El AudioContext se crea en la primera llamada (siempre después de un toque).
  function listo() {
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      maestro = ctx.createGain();
      maestro.gain.value = 0.8;
      if (comp) { maestro.connect(comp); comp.connect(ctx.destination); } else maestro.connect(ctx.destination);
      bus = ctx.createGain();
      bus.gain.value = 0.12; // acompañamiento bajo: con fuerte el eco confunde al micrófono (87 % en la prueba)
      bus.connect(maestro);
    }
    if (ctx.state !== 'running' && ctx.state !== 'closed' && ctx.resume) // en tabletas queda 'interrupted' al abrir el micrófono
      { try { ctx.resume(); } catch { /* sigue */ } }
    return true;
  }

  // Una voz de piano: cada armónico con su propia caída (los agudos se apagan antes).
  function voz(freq, t, dur, vol, destino) {
    ARMONICOS.forEach((amp, k) => {
      const f = freq * (k + 1);
      if (f > 9000) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const caida = Math.max(0.12, dur / (1 + 0.7 * k));
      const pico = vol * amp;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(pico, t + 0.006);
      g.gain.exponentialRampToValueAtTime(pico * 0.35, t + Math.min(0.25, caida * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, t + caida);
      o.connect(g);
      g.connect(destino);
      o.start(t);
      o.stop(t + caida + 0.05);
      vivos.add(o);
      o.onended = () => { vivos.delete(o); try { g.disconnect(); } catch { /* ya */ } };
    });
  }

  function tono(freq, t, dur, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(maestro);
    o.start(t);
    o.stop(t + dur + 0.03);
    vivos.add(o);
    o.onended = () => { vivos.delete(o); try { g.disconnect(); } catch { /* ya */ } };
  }

  return {
    // Nota de piano ('C4', 'F#4'…)
    tocarNota(p, dur = 0.8) {
      const m = pAMidi(p);
      if (m == null || !listo()) return;
      voz(midiAHz(m), ctx.currentTime + 0.005, Math.max(0.3, dur * 1.6), 0.38, maestro);
    },
    // Acierto: campanita corta y aguda.
    ding() {
      if (!listo()) return;
      const t = ctx.currentTime + 0.005;
      tono(1568, t, 0.22, 0.14);
      tono(2093, t + 0.06, 0.28, 0.12);
    },
    // Golpecito para contar antes de empezar.
    tic() {
      if (!listo()) return;
      tono(1318, ctx.currentTime + 0.005, 0.07, 0.08);
    },
    // Acorde suave en la octava 3. No suena si la música está apagada.
    acorde(nombre, dur = 0.9) {
      if (!musica) return;
      const notas = notasAcorde(nombre);
      if (!notas.length || !listo()) return;
      const t = ctx.currentTime + 0.01;
      notas.forEach((m, i) => voz(midiAHz(m), t + i * 0.012, Math.max(0.35, dur), 0.28, bus));
    },
    // Crea/reanuda el AudioContext dentro de un toque (política de audio de Chrome).
    desbloquear() { listo(); },
    silenciar() {
      for (const o of vivos) { try { o.stop(); } catch { /* ya paró */ } }
      vivos.clear();
    },
    set musica(v) { musica = !!v; if (!musica && ctx) { /* lo que ya suena termina solo */ } },
    get musica() { return musica; },
    get activo() { return !!ctx; },
    contexto() { return ctx; },
  };
}
