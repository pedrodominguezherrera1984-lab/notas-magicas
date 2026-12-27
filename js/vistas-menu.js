// Menú, elegir lección y elegir parte (v23). Funciones puras: datos -> HTML.
import { esc, avisoMic } from './ui.js';
import { manoBonita } from './manos.js';

const mano = (izq, toca = 0) => manoBonita(izq, toca);
const MANOS = { d: ['Derecha', () => mano(false)], i: ['Izquierda', () => mano(true)], a: ['Las dos', () => mano(true) + mano(false)] };

export function estrellas5(n) {
  const k = Math.min(5, Math.max(0, Math.round(n) || 0));
  return `<span class="estrella">${'★'.repeat(k)}<i class="vacia">${'★'.repeat(5 - k)}</i></span>`;
}

export const botonColores = (on) => `<button class="sel${on ? '' : ' off'}" data-accion="colores" aria-label="colores" aria-pressed="${!!on}"></button>`;

const pantalla = (titulo, atras, cuerpo) => `<section class="vista v-lecs"><div class="barra-sup"><button class="redondo" data-accion="${atras}" aria-label="volver">←</button><h1 class="titulo">🎹 ${esc(titulo)}</h1><span class="hueco"></span></div>${cuerpo}</section>`;

export function vistaMenu({ total = 0, micHTML = '', avatarHTML = '', seguir, vuelve = '', version = '', noGuarda = false, aviso = null, avisoTipo = 'negado' }) {
  const modulo = (accion, color, ico, txt) => `<button class="grande ${color}" data-accion="${accion}"><span class="ico">${ico}</span>${txt}</button>`;
  return `<section class="vista v-menu">
  <div class="barra-sup"><div class="pill"><span class="estrella">★</span> ${esc(total)}</div>${micHTML}</div>
  <div class="menu">
    <div class="menu-izq"><div class="globo-hola">👋 ¡Hola! ¿Tocamos?</div><button class="avatar grande-av" data-accion="cambiar-princesa" aria-label="cambiar de personaje">${avatarHTML}</button><button class="cambiar-pj" data-accion="cambiar-princesa"><span class="ico" aria-hidden="true">↻</span> Cambiar</button></div>
    <div class="menu-der">
      ${vuelve ? `<button class="grande g-seguir" data-accion="volver-premio"><span class="vuelve" aria-hidden="true">↩</span><span><b>Volver</b><small>${esc(vuelve)}</small></span></button>` : `<button class="grande g-seguir" data-accion="seguir"><span class="tri"></span><span><b>Seguir</b>${seguir ? `<small>${esc(seguir.ico)} ${esc(seguir.txt)}</small>` : ''}</span></button>`}
      <div class="modulos">${modulo('ir-lecciones', 'g-rosa', '🎹', 'Aprendo las notas')}${modulo('ir-canciones', 'g-lila', '🎵', 'Canciones')}</div>
      <div class="fila-chica"><button class="btn" data-accion="ir-camino"><span class="ico">🗺️</span> Mi camino</button><button class="btn" data-accion="ir-stickers"><span class="ico">🦋</span> Mis stickers</button></div>
    </div>
  </div>
  <button class="redondo candado" data-mantener="papa" aria-label="zona de papá (mantener 3 segundos)"><span>🔒</span></button>
  ${version ? `<small class="version">v${esc(version)}</small>` : ''}
  ${noGuarda ? '<div class="aviso-guarda">⚠️ Este navegador no está guardando las estrellas</div>' : ''}
  ${aviso === 'mic' ? avisoMic(avisoTipo) : ''}
</section>`;
}

export function vistaLecciones({ modulos }) {
  return pantalla('Aprendo las notas', 'ir-menu', `<div class="lecs">${modulos.map((m) => `<div class="lec"><h2>${esc(m.nombre)}</h2><div class="lec-p">${m.pentHTML || ''}</div><div class="lec-manos">${Object.entries(MANOS).filter(([k]) => !m.manos || m.manos.includes(k)).map(([k, [nombre, ico]]) =>
    `<button class="paso" data-accion="abrir-modulo" data-id="${esc(m.id)}" data-mano="${k}"><span class="p-ico">${ico()}</span><b>${nombre}</b>${estrellas5(m[k])}</button>`).join('')}</div></div>`).join('')}</div>`);
}

export function vistaPartes({ modulo, manos }) {
  return pantalla(modulo.nombre, 'ir-lecciones', `<div class="lecs partes-m">${Object.entries(MANOS).filter(([k]) => manos[k]).map(([k, [nombre, ico]], n) => `<div class="lec"><h2>${ico()} ${n + 1}. ${nombre}</h2><div class="lec-pasos">${(manos[k] || []).map((p) =>
    `<button class="paso" data-accion="abrir-parte" data-id="${esc(modulo.id)}" data-mano="${k}" data-parte="${esc(p.parte)}"><span class="p-ico">${p.ico === '👆' ? mano(k === 'i', 2) : esc(p.ico)}</span><b>${esc(p.nombre)}</b>${estrellas5(p.estrellas)}</button>`).join('')}</div></div>`).join('')}</div>`);
}
