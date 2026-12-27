// «Mi camino»: paradas en orden, cada una con su sticker. Módulo ES puro: datos -> HTML.
import { LECCIONES } from './leccion.js';

const lec = (ref, mano, nombre, sticker) => ({ tipo: 'leccion', ref, mano, ico: '🎹', nombre, sticker });
const can = (ref, ico, nombre, sticker) => ({ tipo: 'cancion', ref, mano: 'd', ico, nombre, sticker });

export const PARADAS = [
  lec('l1', 'd', 'Do Re Mi', '🦄'), lec('l1', 'i', 'Do Re Mi', '🌸'), lec('l1', 'a', 'Do Re Mi', '🎀'),
  can('estrellita', '⭐', 'Estrellita', '🐚'), can('pollitos', '🐥', 'Los pollitos', '🏰'),
  lec('l2', 'd', 'Fa y Sol', '🌈'),
  can('navidad', '🔔', 'Navidad', '🦋'), can('noche', '🌙', 'Noche de paz', '💎'),
  can('cumple', '🎂', 'Cumpleaños', '👑'), can('arroz', '🍚', 'Arroz con leche', '🐱'),
  can('cucu', '🐸', 'Cucú la rana', '🐢'), can('alegria', '🎻', 'Oda a la alegría', '🍓'),
  can('pinpon', '🧸', 'Pin Pon', '🎈'),
  lec('l2', 'i', 'Fa y Sol', '🍭'), lec('l2', 'a', 'Fa y Sol', '🐬'),
  lec('l3', 'd', 'La', '🐞'), lec('l3', 'i', 'La', '🌻'), lec('l3', 'a', 'La', '🧁'),
  lec('l5', 'd', 'Si y Do de arriba', '🐙'), lec('l5', 'i', 'Si y Do de arriba', '🦊'), lec('l5', 'a', 'Si y Do de arriba', '🐼'),
  lec('l6', 'd', 'Re y Mi de arriba', '🦜'), lec('l7', 'd', 'Fa y Sol de arriba', '🐠'), lec('l8', 'd', 'La y Si de arriba', '🚀'),
  lec('l9', 'd', 'Negras: Do♯ y Mi♭', '🍉'), lec('l9', 'i', 'Negras: Do♯ y Mi♭', '🍒'), lec('l9', 'a', 'Negras: Do♯ y Mi♭', '🌟'),
  lec('l10', 'd', 'Negras: Fa♯, Sol♯ y Si♭', '🎨'), lec('l10', 'i', 'Negras: Fa♯, Sol♯ y Si♭', '🦁'), lec('l10', 'a', 'Negras: Fa♯, Sol♯ y Si♭', '🐰'),
  lec('l11', 'i', 'Si, La y Sol graves', '🐻'),
  can('mary', '🐑', 'Mary had a little lamb', '🌷'), can('elisa', '🎹', 'Para Elisa', '🦢'),
];

// Canción: la completa. Lección: promedio de lo hecho en «aprende» (derecha: los pasos de LECCIONES;
// las dos no tienen «aprende», cuenta «turnos»).
export function estadoParada({ tipo, ref, mano }, estrellas = {}) {
  let ids;
  if (tipo === 'cancion') ids = [`c-${ref}-${mano}-completa`];
  else if (mano === 'd') ids = LECCIONES.find((l) => l.id === ref).pasos.map((p) => p.id);
  else ids = Object.keys(estrellas).filter((id) => id.startsWith(`${ref}-${mano}-${mano === 'a' ? 'turnos' : 'aprende'}-`));
  const hechas = ids.map((id) => estrellas[id]).filter(Boolean);
  const n = hechas.length ? Math.round(hechas.reduce((s, x) => s + x, 0) / hechas.length) : 0;
  return { estrellas: n, logrado: n >= 3 };
}

const barra = (titulo, pill) => `<div class="barra-sup"><button class="redondo" data-accion="ir-menu" aria-label="volver">←</button><h1 class="titulo">${titulo}</h1><div class="pill">${pill}</div></div>`;

// paradas: PARADAS con {estrellas, logrado} de estadoParada. aqui: índice (desde 0), igual que data-n.
export function vistaCamino({ paradas, aqui, total = 0, avatarHTML = '', manoHTML = () => '' }) {
  const stop = (p, k) => `<button class="stop${p.logrado ? ' ok' : ''}${k === aqui ? ' aqui' : ''}" data-accion="parada" data-n="${k}"><span class="s-n">${k + 1}</span>${k === aqui ? `<span class="s-pj">${avatarHTML}</span>` : ''}<span class="s-ico">${p.ico} ${manoHTML(p.mano)}</span><b>${p.nombre}</b><span class="estrella">${'★'.repeat(p.estrellas)}<i class="vacia">${'★'.repeat(5 - p.estrellas)}</i></span><span class="s-stk">${p.sticker}</span><em>${p.logrado ? '✅ Logrado' : '🎯 Meta: ★★★'}</em></button>`;
  return `<section class="vista v-camino">${barra('🗺️ Mi camino', `<span class="estrella">★</span> ${total}`)}<div class="stops">${paradas.map(stop).join('')}</div></section>`;
}

export function vistaStickers({ paradas }) {
  const n = paradas.filter((p) => p.logrado).length;
  return `<section class="vista v-stickers">${barra('🦋 Mis stickers', `${n} de ${paradas.length}`)}<div class="stks">${paradas.map((p) => `<div class="stk${p.logrado ? '' : ' falta'}"><span>${p.sticker}</span></div>`).join('')}</div></section>`;
}
