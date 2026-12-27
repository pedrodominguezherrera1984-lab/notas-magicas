// Notas Mágicas · el color y la letra de cada tecla, en un solo sitio. Módulo ES puro.
// PARA CAMBIAR UN COLOR: se cambia aquí, en TABLA. Pedro también puede desde la zona de papá (Ajustes), solo en su aparato.
// Criterio: cada nota conserva su color en todo el piano (como los Boomwhackers y las hojas de la profesora);
// arriba va más clara y con la letra subrayada (así lo escribe la profesora), en los graves va más oscura,
// y las negras llevan mitad y mitad el color de sus dos vecinas. Do3 a Si4 y el Do5 rosado son los de siempre: no tocar.
import { pAMidi, midiAP } from './notas.js';

const DE_SIEMPRE = { C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047', G: '#1e88e5', A: '#8e24aa', B: '#795548' };
export const TABLA = {
  2: { C: '#8e1b1b', D: '#a84300', E: '#9a7d00', F: '#1b5e20', G: '#0d3c8c', A: '#4a148c', B: '#4e342e' },
  3: DE_SIEMPRE,
  4: DE_SIEMPRE,
  5: { C: '#f8bbd0', D: '#ffcc80', E: '#fff59d', F: '#a5d6a7', G: '#90caf9', A: '#ce93d8', B: '#bcaaa4' },
  6: { C: '#fbdbe6', D: '#ffe3b8', E: '#fffac9', F: '#cfe9d0', G: '#c4e2fb', A: '#e6c6ec', B: '#dbd0cc' },
  7: { C: '#fdeef3' },
};
const OSCURO = '#2b1140', RAYA = '#111015';

// Lo que cambió Pedro en este aparato: { 'C#4': { c: '#rrggbb', l: 'X' } }
let propias = {};
const esColor = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
export function limpiarTeclas(t) {
  const sale = {};
  for (const [k, v] of Object.entries(t && typeof t === 'object' ? t : {})) {
    const m = pAMidi(k);
    if (m == null || m < 36 || m > 96 || midiAP(m) !== k || !v || typeof v !== 'object') continue;
    const c = esColor(v.c) ? v.c.toLowerCase() : null, l = typeof v.l === 'string' ? [...v.l.trim()].slice(0, 3).join('') : '';
    if (c || l) sale[k] = { ...(c && { c }), ...(l && { l }) };
  }
  return sale;
}
export function usarTeclas(t) { propias = limpiarTeclas(t); }

const deTabla = (m) => { const p = midiAP(m); return TABLA[p.at(-1)]?.[p[0]] || DE_SIEMPRE[p[0]]; };
const colorDe = (m) => propias[midiAP(m)]?.c || deTabla(m);
const luz = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.299 * r + 0.587 * g + 0.114 * b; };

// p: 'C4', 'Eb5'… → { letra, colores: [uno] o [izquierda, derecha], tinta (de la letra), palo (de la plica), raya (letra subrayada), propio }
export function tecla(p) {
  const m = pAMidi(p);
  if (m == null) return null;
  const negra = midiAP(m)[1] === '#', mia = propias[midiAP(m)], signo = /^[A-G]([#b])/.exec(p);
  const colores = negra && !mia?.c ? [colorDe(m - 1), colorDe(m + 1)] : [colorDe(m)];
  const claro = Math.min(...colores.map(luz)) > 0.64;
  return {
    letra: mia?.l || p[0] + (signo ? (signo[1] === '#' ? '♯' : '♭') : ''), colores, propio: mia?.c || null,
    tinta: claro ? OSCURO : '#fff', borde: colores.length > 1 && !claro, raya: m >= 72,
    palo: negra || m > 72 ? RAYA : colores[0],
  };
}
export const fondoCss = ({ colores: [a, b] }) => (b ? `linear-gradient(90deg,${a} 50%,${b} 50%)` : a);
// Relleno para SVG: si son dos colores, trae su degradado partido.
export function rellenoSvg({ colores: [a, b] }) {
  if (!b) return { def: '', fill: a };
  const id = `m${a.slice(1)}${b.slice(1)}`;
  return { def: `<linearGradient id="${id}"><stop offset=".5" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/></linearGradient>`, fill: `url(#${id})` };
}
// La cabeza ovalada de color con su letra adentro.
export function cabeza(x, y, p, { color = null, clase = '' } = {}) {
  const t = tecla(p), r = color ? { def: '', fill: color } : rellenoSvg(t), tinta = color ? '#fff' : t.tinta, larga = [...t.letra].length > 1;
  return `${r.def}<ellipse${clase ? ` class="${clase}"` : ''} cx="${x}" cy="${y}" rx="26" ry="20" transform="rotate(-20 ${x} ${y})" fill="${r.fill}" stroke="${RAYA}" stroke-width="2"/>`
    + `<text class="letra-nota" x="${x}" y="${y + (larga ? 8 : 9.5)}" text-anchor="middle" font-size="${larga ? 22 : 27}" font-weight="900" font-family="Nunito,system-ui" fill="${tinta}"${t.raya ? ' text-decoration="underline"' : ''}${t.borde && !color ? ` stroke="${OSCURO}" stroke-width="3.5" paint-order="stroke"` : ''}>${t.letra.replace(/[&<>"]/g, '')}</text>`;
}
export const bola = (p, clase = 'bola') => { const t = tecla(p); return `<i class="${clase}" style="background:${fondoCss(t)};color:${t.tinta}${t.raya ? ';text-decoration:underline' : ''}">${t.letra.replace(/[&<>"]/g, '')}</i>`; };
