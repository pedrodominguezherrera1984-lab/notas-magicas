// Notas Mágicas · pantallas de canciones (datos -> HTML). Módulo ES puro.
import { esc, nombreNota } from './ui.js';

const est = (n = 0) => `<span class="estrella">${'★'.repeat(n)}<i class="vacia">${'★'.repeat(5 - n)}</i></span>`;
const barra = (accion, titulo, der = '<span class="hueco"></span>') => `<div class="barra-sup"><button class="redondo" data-accion="${accion}" aria-label="volver">←</button><h1 class="titulo">${titulo}</h1>${der}</div>`;

// lista: las del repertorio y las que escribió papá, juntas.
export function vistaCanciones({ lista }) {
  return `<section class="vista v-cancs">${barra('ir-menu', '🎵 Canciones', '<button class="btn" data-accion="agregar">➕ Agregar</button>')}<div class="cancs">${lista.map((c) => `<button class="canc" data-accion="abrir-cancion" data-id="${esc(c.id)}"><span class="c-ico" aria-hidden="true">${esc(c.emoji)}</span><b>${esc(c.nombre)}</b>${est(c.estrellas)}<small>${c.sub ? esc(c.sub) : '&nbsp;'}</small></button>`).join('')}</div></section>`;
}

const mn = (izq) => `<span class="cm ${izq ? 'i' : 'd'}" aria-hidden="true">${izq ? '🤚' : '✋'}</span>`;

// manos: HTML opcional de las manos bonitas {d,i,a}.
export function vistaCancion({ cancion, mano = 'd', partes, aqui, manos = { d: mn(false), i: mn(true), a: mn(true) + mn(false) } }) {
  const boton = (p, clase) => `<button class="${clase}${p.parte === aqui ? ' aqui' : ''}" data-accion="parte-cancion" data-parte="${esc(p.parte)}">`;
  const grande = (p, clase) => (p ? `${boton(p, 'parte ' + clase)}<span class="p-ico">${p.ico}</span><span class="p-txt"><b>${esc(p.nombre)}</b></span>${p.estrellas ? est(p.estrellas) : ''}</button>` : '');
  const de = (id) => partes.find((p) => p.parte === id);
  return `<section class="vista v-partes">${barra('ir-canciones', `${esc(cancion.emoji)} ${esc(cancion.nombre)}`)}<div class="elige-mano">${[['d', 'Derecha'], ['i', 'Izquierda'], ['a', 'Las dos']].map(([m, t]) => `<button class="${m === mano ? 'on' : ''}" data-accion="elegir-mano" data-mano="${m}">${manos[m]}${t}</button>`).join('')}</div><div class="partes">${grande(de('principio'), 'todo')}<div class="p-col">${partes.filter((p) => p.parte !== 'principio' && p.parte !== 'completa').map((p) => `${boton(p, 'paso')}<span class="p-ico">${p.ico}</span><b>${esc(p.nombre)}</b>${p.bolas ? `<span class="bolas">${p.bolas}</span>` : ''}${est(p.estrellas)}</button>`).join('')}</div>${grande(de('completa'), 'completa')}</div></section>`;
}

export function capaAviso({ nota, pentHTML }) {
  return `<div class="capa"><div class="tarjeta-capa aviso-n"><div class="av-nota">${pentHTML}</div><p><b>🆕 Esta canción tiene una nota nueva: ${nombreNota(nota)}</b></p><div class="fila"><button class="btn btn-rosa btn-xl" data-accion="aviso-aprender">👆 Aprenderla</button><button class="btn btn-xl" data-accion="aviso-tocar">▶ Tocar de una vez</button></div></div></div>`;
}
