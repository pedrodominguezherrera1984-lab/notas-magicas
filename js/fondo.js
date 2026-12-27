// Notas Mágicas · música de fondo sintetizada (sin archivos) y pantalla previa a la canción completa.
// Las notas y volúmenes salen de patron(): la prueba v23-fondo sintetiza lo mismo en Node y lo mide contra el detector.
// Importar no toca APIs del navegador.
import { notasAcorde, midiAHz } from './sonido.js';
import { esc } from './ui.js';

// conMic:false = con el micrófono escuchando no se debe poner (la medida dice que tapa notas).
export const FONDOS = [
  { id: 'piano', ico: '🎹', nombre: 'Piano suave', conMic: false },
  { id: 'cajita', ico: '🎁', nombre: 'Cajita musical', conMic: false },
  { id: 'ritmo', ico: '🥁', nombre: 'Con ritmo', conMic: true },
  { id: 'nada', ico: '🔇', nombre: 'Sin música', conMic: true },
];
// Pico de cada voz (salida directa, sin compresor). ritmo: el medido sin perder notas con micrófono.
// piano y cajita pierden notas o suenan solos a cualquier volumen audible: solo sin micrófono.
export const VOL = { piano: 0.05, cajita: 0.05, ritmo: 0.004 };

// Un ciclo que se repite: { ciclo (s), voces: [{ t, hz, dur, vol }] }.
export function patron(id, tempo = 90, vol = VOL[id]) {
  const pulso = 60 / (tempo > 0 ? tempo : 90), voces = [];
  const pon = (beat, hz, dur, v) => voces.push({ t: beat * pulso, hz, dur, vol: v });
  if (id === 'piano') ['C', 'Am', 'F', 'G'].forEach((a, k) => notasAcorde(a).forEach((m) => pon(k * 4, midiAHz(m), pulso * 3.5, vol)));
  else if (id === 'cajita') [84, 88, 91, 88, 81, 84, 88, 84, 81, 84, 89, 84, 83, 86, 91, 86].forEach((m, k) => pon(k, midiAHz(m), pulso * 0.9, vol));
  else if (id === 'ritmo') for (let b = 0; b < 16; b++) { // bombo y platillo: fuera de la zona donde el detector busca picos
    if (b % 2 === 0) pon(b, 50, 0.18, vol);
    pon(b + 0.5, 6300, 0.05, vol * 0.5); pon(b + 0.5, 7400, 0.05, vol * 0.5);
  }
  else return null;
  return { ciclo: 16 * pulso, voces };
}

export function crearFondo(ctx) {
  let salida = null, reloj = null;
  function parar() {
    clearInterval(reloj); reloj = null;
    if (salida) { try { salida.disconnect(); } catch { /* ya */ } salida = null; }
  }
  function iniciar(id, tempo, { mic = false } = {}) {
    parar();
    if (mic && !FONDOS.find((f) => f.id === id)?.conMic) return;
    const P = patron(id, tempo);
    if (!P || !ctx) return;
    if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume?.()?.catch?.(() => {});
    salida = ctx.createGain(); salida.connect(ctx.destination);
    let inicio = ctx.currentTime + 0.05;
    const voces = P.voces.slice().sort((a, b) => a.t - b.t);
    let i = 0;
    const programar = () => {
      if (ctx.currentTime > inicio + P.ciclo) { inicio = ctx.currentTime + 0.05; i = 0; } // volvió de estar dormido: sin ráfaga
      while (inicio + voces[i].t < ctx.currentTime + 0.6) {
        const v = voces[i], t = inicio + v.t, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = v.hz;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v.vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + v.dur);
        o.connect(g); g.connect(salida);
        o.start(t); o.stop(t + v.dur + 0.02);
        o.onended = () => { try { g.disconnect(); } catch { /* ya */ } };
        if (++i === voces.length) { i = 0; inicio += P.ciclo; }
      }
    };
    programar();
    reloj = setInterval(programar, 200);
  }
  return { iniciar, parar };
}

const op = (accion, attr, valor, on, ico, nombre) => `<button class="op${on ? ' on' : ''}" data-accion="${accion}" data-${attr}="${valor}" aria-pressed="${!!on}">${ico}<b>${nombre}</b></button>`;

// mic: con el micrófono escuchando solo se ofrecen los fondos que no tapan notas.
export function vistaPrevio({ cancion, fondo = 'nada', modo = 'espera', mic = false }) {
  const lista = FONDOS.filter((f) => !mic || f.conMic), elegido = lista.some((f) => f.id === fondo) ? fondo : 'nada';
  return `<section class="vista v-previo"><div class="barra-sup"><button class="redondo" data-accion="abrir-cancion" data-id="${esc(cancion.id)}" aria-label="volver">←</button><h1 class="titulo">${cancion.emoji || '🎵'} ${esc(cancion.nombre)} completa</h1><span class="hueco"></span></div>
  <div class="previo"><div><h2>Música de fondo</h2><div class="ops">${lista.map((f) => op('fondo', 'fondo', f.id, f.id === elegido, f.ico, f.nombre)).join('')}</div></div>
  ${cancion.acompana ? '' : `<div><h2>Cómo toca</h2><div class="ops dos">${op('modo-completa', 'modo', 'espera', modo !== 'ritmo', '🐢', 'Me espera')}${op('modo-completa', 'modo', 'ritmo', modo === 'ritmo', '🎵', 'Al ritmo')}</div></div>`}
  <button class="btn btn-rosa btn-xl gran" data-accion="tocar-completa">▶ ¡A tocar!</button></div></section>`;
}
