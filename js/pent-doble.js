// Notas Mágicas · doble pentagrama para las dos manos: clave de Sol arriba y de Fa abajo, una nota por turno. Módulo ES puro.
import { PENTA, TURQUESA, pent, layoutPenta, alteracion } from './ui.js';
import { globoDedo, pasoEn } from './manos.js';

const BAJO = 150, TINTA = '#111015';
const COLOR = { C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047', G: '#1e88e5', A: '#8e24aa', B: '#795548' };
// Clave de Fa dibujada (el iPad puede no traer el carácter). Origen: la línea de Fa (la cuarta).
const CLAVE_FA = `<g class="clave-fa" transform="translate(26 ${100 + BAJO})" fill="${TINTA}"><path d="M2 2C4 -20 22 -29 36 -26C55 -22 62 -5 57 14C50 41 28 58 0 70L-1 67C23 52 39 37 43 14C46 -6 40 -20 28 -20C19 -20 12 -16 11 -10C18 -13 27 -8 27 1C27 9 21 14 14 14C7 14 2 9 2 2Z"/><circle cx="69" cy="-12" r="5.5"/><circle cx="69" cy="13" r="5.5"/></g>`;

// La misma clave de Fa para los otros pentagramas (dy = cuánto baja respecto al de arriba).
export const CLAVE_FA_EN = (dy) => CLAVE_FA.replace(`translate(26 ${100 + BAJO})`, `translate(26 ${100 + dy})`);

// notas: [{p, dedo, mano}]  act: índice de la que toca (las anteriores quedan en turquesa).
export function pentDoble(notas, { act = 0, soloIzq: solo } = {}) {
  const { W, xs } = layoutPenta(notas.length, { x0: 140 }), { rx, ry, tallo } = PENTA;
  const clave = /<path class="clave"[^>]*\/>/.exec(pent([]))[0]; // la misma clave de Sol de ui.js
  const soloIzq = solo ?? notas.every((n) => (n.mano ? n.mano === 'i' : /3$/.test(n.p))); // una sola mano: solo su pauta, al mismo tamaño que la derecha
  let s = `<svg class="doble" viewBox="0 ${soloIzq ? BAJO : 0} ${W} ${soloIzq ? 222 : BAJO + 222}" preserveAspectRatio="xMinYMid meet" aria-hidden="true">`;
  for (const dy of soloIzq ? [BAJO] : [0, BAJO]) {
    s += `<rect class="franja" x="-2400" y="${75 + dy}" width="${W + 4800}" height="100" fill="#fff"/>`;
    for (let i = 0; i < 5; i++) s += `<line x1="-2400" x2="${W + 2400}" y1="${75 + dy + 25 * i}" y2="${75 + dy + 25 * i}" stroke="${TINTA}" stroke-width="${i % 4 ? 1.6 : 2.8}"/>`;
  }
  s += (soloIzq ? '' : clave) + CLAVE_FA;
  let globo = '';
  notas.forEach((n, i) => {
    const izq = n.mano ? n.mano === 'i' : /3$/.test(n.p), dy = izq ? BAJO : 0, x = xs[i], l = n.p[0];
    const paso = pasoEn(n.p, izq), y = 175 - 12.5 * paso + dy, up = paso < 4, tx = up ? x + rx - 2.5 : x - rx + 2.5;
    const color = i < act ? TURQUESA : COLOR[l];
    s += `<g class="nota${i < act ? ' hecho' : i === act ? ' act' : ''}">`;
    if (i === act) s += `<circle cx="${x}" cy="${y}" r="34" fill="${TURQUESA}" opacity=".3"/>`;
    for (const [fuera, k] of [[paso <= -2, -2], [paso >= 10, 10]]) if (fuera) s += `<line x1="${x - rx - 14}" x2="${x + rx + 14}" y1="${175 - 12.5 * k + dy}" y2="${175 - 12.5 * k + dy}" stroke="${TINTA}" stroke-width="3"/>`;
    s += alteracion(x, y, n.p, TINTA);
    s += `<line x1="${tx}" x2="${tx}" y1="${y}" y2="${up ? y - tallo : y + tallo}" stroke="${color}" stroke-width="4.6"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="26" ry="${ry + 7.5}" transform="rotate(-20 ${x} ${y})" fill="${color}" stroke="${TINTA}" stroke-width="2"/>`;
    s += `<text class="letra-nota" x="${x}" y="${y + 9.5}" text-anchor="middle" font-size="27" font-weight="900" font-family="Nunito,system-ui" fill="${l === 'E' && i >= act ? '#2b1140' : '#fff'}">${l}</text></g>`;
    if (i === act && n.dedo) globo = `<g transform="translate(0 ${dy})">${globoDedo(x, n.p, n.dedo, izq)}</g>`;
  });
  return s + globo + '</svg>';
}
