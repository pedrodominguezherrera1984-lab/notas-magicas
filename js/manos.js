// Notas Mágicas · la mano bonita (dorso con palma): para botones y para el aviso de dedo sobre la nota. Módulo ES puro.
import { dedo as unDedo, PIEL } from './mano.js';
import { PENTA, pasoPenta } from './ui.js';

const PALMA = 'M190 400C250 372 440 372 515 412C540 470 522 560 482 620C466 660 462 700 462 736H228C228 690 214 650 190 610C150 545 140 470 190 400Z';
// Dorso de la derecha (pulgar a la izquierda): punta x,y · base x,y · anchos · curva. La izquierda es su espejo.
const DEDOS = [[76, 255, 205, 500, 80, 112, -14], [196, 62, 248, 440, 80, 106, 5], [316, 28, 330, 440, 82, 110, 2], [430, 62, 410, 440, 78, 104, -4], [520, 156, 476, 470, 66, 90, -8]];

// toca: 1 pulgar … 5 meñique (0 = ninguno). Solo el dedo que toca lleva verde (sin depender del CSS).
function dibujo(izq, toca, sitio = '') {
  const dedos = DEDOS.map((d, i) => {
    const g = unDedo(...d, 'A', i + 1 === toca ? 'toca' : '');
    return i + 1 === toca ? g.replace('class="tinte"', 'opacity=".92"') : g.replace(/<path class="tinte"[^>]*\/>/, '');
  }).join('');
  return `<svg class="bonita"${sitio} viewBox="20 0 560 740" aria-hidden="true"><defs>${PIEL}<linearGradient id="palma-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eebba5" stop-opacity="0"/><stop offset=".22" stop-color="#eebba5"/><stop offset="1" stop-color="#cf9079"/></linearGradient></defs><g${izq ? ' transform="translate(600 0) scale(-1 1)"' : ''}>${dedos}<path d="${PALMA}" fill="url(#palma-m)"/></g></svg>`;
}

export const manoBonita = (izq = false, toca = 0) => `<span class="cm ${izq ? 'i' : 'd'}">${dibujo(izq, toca)}</span>`;

// Mismo sitio que manoIcono de ui.js: caja de 100 x 110, con el número del dedo.
export const manoIcono = (dedo, izq = false) => `${dibujo(izq, dedo, ' x="0" y="0" width="100" height="110"')}<circle cx="${izq ? 18 : 82}" cy="90" r="19" fill="#2ff0e4"/><text x="${izq ? 18 : 82}" y="99" text-anchor="middle" font-size="27" font-weight="900" fill="#2b1140" font-family="Nunito,system-ui">${dedo}</text>`;

// Paso en el pentagrama (0 = línea de abajo). En clave de Fa la línea de abajo es Sol2: 12 pasos más que en Sol.
export const pasoEn = (p, izq) => pasoPenta(p) + (izq ? 12 : 0);
export function puntaGlobo(p, izq = false) {
  const paso = pasoEn(p, izq), y = 175 - 12.5 * paso;
  return Math.min(72, (paso < 4 ? y - PENTA.tallo : y - PENTA.ry) - 4);
}
// Como el globo de ui.js (52 x 48 + pico), en las mismas coordenadas; izq = clave de Fa.
export const globoDedo = (x, p, dedo, izq = false) => `<g class="globo" data-dedo="${dedo}" transform="translate(${x - 26} ${puntaGlobo(p, izq) - 55})"><rect width="52" height="48" rx="7" fill="#4a1c55"/><path d="M19 47 L26 55 L33 47Z" fill="#4a1c55"/><g transform="translate(4 -1) scale(.44)">${manoIcono(dedo, izq)}</g></g>`;
