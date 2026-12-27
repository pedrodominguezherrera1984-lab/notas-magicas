// v23: datos de las pantallas nuevas (menú, módulos, canciones, camino) a partir del progreso. Sin DOM.
import * as ui from './ui.js';
import { vistaMenu, vistaLecciones, vistaPartes } from './vistas-menu.js';
import { MODULOS, partesDe, pasosDe } from './modulos.js';
import { REPERTORIO, cancionPara, notasNuevas, partesCancion, pasosDeCancion } from './repertorio.js';
import { vistaCanciones, vistaCancion, capaAviso } from './vistas-canciones.js';
import { PARADAS, estadoParada, vistaCamino, vistaStickers } from './camino.js';
import { notasAprendidas } from './leccion.js';
import { manoBonita } from './manos.js';
import { personajeSVG } from './personajes.js';
import { vistaPrevio } from './fondo.js';

// Las melodías sin partitura confirmada no se muestran (nunca enseñarle una canción mal).
export const CANCIONES_V23 = REPERTORIO.filter((c) => !c.porConfirmar);
const hay = (id) => CANCIONES_V23.some((c) => c.id === id);
export const PARADAS_V23 = PARADAS.filter((p) => p.tipo !== 'cancion' || hay(p.ref));

const media = (pasos, est) => {
  const v = pasos.map((p) => Number(est[p.id]) || 0).filter(Boolean);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
};
// Lo de las lecciones y lo de las canciones que ya pasó por «Nota nueva» o completas.
export const aprendidas = (est) => ['C4', 'D4', 'E4', ...notasAprendidas(est),
  ...CANCIONES_V23.filter((c) => Object.keys(est).some((k) => k.startsWith(`c-${c.id}-`) && /-(nueva(-\d+)?|completa)$/.test(k) && est[k])).flatMap((c) => notasNuevas(c.id, []))];
const manos = () => ({ d: manoBonita(false), i: manoBonita(true), a: manoBonita(true) + manoBonita(false) });

// Estrellas de la canción completa; lo ganado antes (v22) sigue contando.
export function estrellasCancion(id, est, mano = 'd') {
  const viejo = mano === 'd' ? Math.max(Number(est['cancion:' + id]) || 0, id === 'estrellita' ? Number(est['l4-5']) || 0 : 0) : 0;
  return Math.max(Number(est[`c-${id}-${mano}-completa`]) || 0, viejo);
}
// Las estrellas que pide el camino, incluyendo lo ganado antes.
const conViejas = (est) => ({ ...est, 'c-estrellita-d-completa': estrellasCancion('estrellita', est) });

export function menu({ est, total, mic, avatar, ultimo, vuelve, version, noGuarda, aviso, avisoTipo }) {
  return vistaMenu({ total, micHTML: ui.micBoton(mic), avatarHTML: personajeSVG(avatar), seguir: ultimo ? { ico: ultimo.ico, txt: ultimo.txt } : null, vuelve, version, noGuarda, aviso, avisoTipo });
}

export function lecciones(est) {
  return vistaLecciones({ modulos: MODULOS.map((m) => {
    const de = (mano) => media(partesDe(m.id, mano).flatMap((p) => pasosDe(m.id, mano, p.parte)), est);
    return { ...m, pentHTML: ui.pent(m.notas.map((p) => ({ p, dur: 1, st: '' })), { color: true, x0: 120, w: 400 }), d: de('d'), i: de('i'), a: de('a') };
  }) });
}

export function partes(id, est, elegida) {
  const modulo = MODULOS.find((m) => m.id === id) || MODULOS[0];
  const de = (mano) => partesDe(modulo.id, mano).map((p) => ({ ...p, estrellas: media(pasosDe(modulo.id, mano, p.parte), est) }));
  let n = 0;
  const cual = ['d', 'i', 'a'].indexOf(elegida);
  return vistaPartes({ modulo, manos: { d: de('d'), i: de('i'), a: de('a') } }).replace(/<div class="lec">/g, (x) => (n++ === cual ? '<div class="lec aqui">' : x));
}

export function canciones(est, dePapa) {
  const lista = CANCIONES_V23.map((c) => ({ id: c.id, nombre: c.nombre, emoji: c.emoji, estrellas: estrellasCancion(c.id, est), sub: '' }))
    .concat(dePapa.map((c) => ({ id: c.id, nombre: c.nombre, emoji: c.emoji || '🎵', estrellas: Number(est['cancion:' + c.id]) || 0, sub: '' })));
  return vistaCanciones({ lista });
}

export function cancion({ id, mano, est, aviso }) {
  const c = CANCIONES_V23.find((x) => x.id === id);
  const lista = partesCancion(id, aprendidas(est)).map((p) => ({ ...p, estrellas: p.parte === 'completa' ? estrellasCancion(id, est, mano) : media(pasosDeCancion(id, mano, p.parte, aprendidas(est)), est) }));
  const html = vistaCancion({ cancion: c, mano, partes: lista, aqui: null, manos: manos() });
  if (!aviso) return html;
  const nota = notasNuevas(id, aprendidas(est))[0];
  return html.replace(/<\/section>\s*$/, `${capaAviso({ nota, pentHTML: ui.pent([{ p: nota, dur: 1, st: '' }], { color: true, x0: 120, w: 300 }) })}</section>`);
}

export const previo = (c, fondo, modo) => vistaPrevio({ cancion: c, fondo, modo, mic: true });

const paradas = (est) => PARADAS_V23.map((p) => ({ ...p, ...estadoParada(p, conViejas(est)) }));
export function camino({ est, total, avatar }) {
  const lista = paradas(est);
  const aqui = Math.max(0, lista.findIndex((p) => !p.logrado));
  return vistaCamino({ paradas: lista, aqui, total, avatarHTML: personajeSVG(avatar), manoHTML: (m) => manos()[m] || '' });
}
export const stickers = (est) => vistaStickers({ paradas: paradas(est) });

export { MODULOS, partesDe, pasosDe, cancionPara, notasNuevas, pasosDeCancion, manos };
