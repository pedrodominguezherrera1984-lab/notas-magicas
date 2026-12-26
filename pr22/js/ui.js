// Notas Mágicas · piezas visuales y pantallas (funciones puras: datos -> HTML).
// Sin APIs del navegador: se prueban en Node.
import { COLORES, NOMBRES, letra, pAMidi, midiAP } from './notas.js';

export const NOMBRE_DEDO = { 1: 'pulgar', 2: 'índice', 3: 'medio', 4: 'anular', 5: 'meñique' };
const LETRAS = 'CDEFGAB';
// Acorde por defecto para una nota sin acorde (acompañamiento después de un acierto).
export const ACORDE_DE_NOTA = { C: 'C', D: 'G', E: 'C', F: 'F', G: 'C', A: 'F', B: 'G' };
export const STICKERS = ['🦄', '🌸', '🎀', '🐚', '🏰', '🌈', '🦋', '💎'];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const nombreNota = (p) => NOMBRES[letra(p)] + (/^[A-G]#/.test(p) ? '♯' : /^[A-G]b/.test(p) ? '♭' : '');
export const colorNota = (p) => COLORES[letra(p)] || '#999';
export const estrellasTxt = (n, max = 3) => '★'.repeat(Math.max(0, n)) + '☆'.repeat(Math.max(0, max - n));

// ---------- princesas (avatares propios, de la maqueta) ----------
const PIEL = ['#f6d2b8', '#e0a77e', '#c98a5e', '#8d5a3b'];
const PELO = ['#3b2416', '#e8b04a', '#1e1410', '#7a3b1d'];
const VEST = ['#ff7fb3', '#8b6cf0', '#3bb3a4', '#ffb21f'];
import { GRUPOS, PERSONAJES, personajeSVG } from './personajes.js';
export const N_PRINCESAS = 4;
export const nombreNotaColor = (p) => `<b style="color:${colorNota(p)}">${nombreNota(p)}</b>`;
export function princesa(i) {
  i = ((Number(i) || 0) % 4 + 4) % 4;
  return `<svg viewBox="0 0 100 130" aria-hidden="true"><path d="M18 128c2-34 14-52 32-52s30 18 32 52z" fill="${VEST[i]}"/><path d="M30 60c-6 22-4 40 0 52h40c4-12 6-30 0-52z" fill="${PELO[i]}"/><circle cx="50" cy="52" r="22" fill="${PIEL[i]}"/><path d="M27 50c0-18 12-28 23-28s23 10 23 28c-8-4-14-12-16-18-6 8-18 14-30 18z" fill="${PELO[i]}"/><path d="M36 26l5-12 9 9 9-9 5 12z" fill="#ffd23f" stroke="#e7a800" stroke-width="1.5"/><circle cx="50" cy="15" r="2.4" fill="#ff5c9a"/><circle cx="42" cy="54" r="2.6" fill="#3a2752"/><circle cx="58" cy="54" r="2.6" fill="#3a2752"/><path d="M44 63q6 5 12 0" stroke="#c4466e" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="37" cy="61" r="3" fill="#ff9cc0" opacity=".6"/><circle cx="63" cy="61" r="3" fill="#ff9cc0" opacity=".6"/></svg>`;
}

// ---------- manito abierta (mano derecha, pulgar a la izquierda; dedo que toca en rosado) ----------
const DEDOS = [[33, 72, 14, 50], [39, 50, 37, 16], [51, 48, 51, 8], [63, 50, 66, 15], [74, 58, 81, 31]];
export function manoG(dedo, izq = false, luz = '#ff3d8b') {
  const piel = '#f7d9c4', borde = '#c99a7d';
  let g = `<g ${izq ? 'transform="translate(100 0) scale(-1 1)"' : ''}>`;
  DEDOS.forEach(([x1, y1, x2, y2], i) => {
    if (i + 1 === dedo) g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${luz}" stroke-opacity=".35" stroke-width="22" stroke-linecap="round"/>`;
    g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${borde}" stroke-width="14.5" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i + 1 === dedo ? luz : piel}" stroke-width="11.5" stroke-linecap="round"/>`;
  });
  g += `<path d="M28 60 Q27 48 40 47 L72 49 Q82 52 80 66 L78 88 Q76 104 56 104 L46 104 Q30 103 29 86 Z" fill="${piel}" stroke="${borde}" stroke-width="1.5"/>`;
  g += `</g><circle cx="54" cy="80" r="11" fill="${luz}"/><text x="54" y="85.5" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" font-family="Nunito,system-ui">${dedo}</text>`;
  return g;
}
export const manoSVG = (dedo, izq) => `<svg viewBox="0 0 100 110" aria-label="dedo ${dedo}">${manoG(dedo, izq)}</svg>`;

// ---------- pentagrama en clave de Sol ----------
// Posición en el pentagrama: Mi4 (primera línea) = 0, cada nota blanca +1.
export function pasoPenta(p) {
  const m = /^([A-G])([#b]?)(-?\d+)$/.exec(String(p));
  if (!m) return 0;
  return (Number(m[3]) - 4) * 7 + LETRAS.indexOf(m[1]) - 2;
}

// Geometría del pentagrama en unidades del viewBox (líneas cada 25: Mi4 y=175 … Fa5 y=75).
// Reparto para el celular horizontal 780x360 (cálculo repetido en la prueba U4 con los valores de estilos.css):
//   --u = min(7.8, 6.4) = 6.4 px · padding vertical 2×7.68 · barra 48 (la consigna va dentro de la barra
//   cuando el alto es <= 500 px) · teclado clamp(100px, 29cqh, 20u) = 104.4 · 2 huecos de 0.8u = 10.24
//   → franja media = 360 − 15.36 − 48 − 104.4 − 10.24 = 182 px; dentro de la banda (padding 0.6u) 174.3 px.
//   Ancho de la banda = 780 − 2×15.36 − 89.6 (manito) − 8.96 = 651.7; dentro (padding 1u) 638 px.
//   viewBox de 235 de alto (arriba 5 con el globo de manito … abajo 240) y, con 8 notas por página,
//   110 + 8×84 + 24 = 806 de ancho → escala = min(174.3/235 = 0.742, 638/806 = 0.792) = 0.742
//   → cabeza 34×25 → 25.2×18.5 px; nombre 26 → 19.3 px (antes: escala 0.45, cabeza 13 px, nombre 11 px).
//   Con menos notas la escala la pone el alto (0.80) y el pentagrama se alinea a la izquierda con las líneas
//   hasta el borde (sin media banda vacía).
export const PENTA = { x0: 110, sep: 84, margenDer: 24, minW: 360, rx: 17, ry: 12.5, tallo: 62, nombreY: 232, nombreFont: 26, arriba: 5, abajo: 240, globoEsc: 0.55, maxNotas: 8 };
export function layoutPenta(n, o = {}) {
  const sep = o.sep || PENTA.sep;
  const W = o.w || Math.max(PENTA.minW, PENTA.x0 + n * sep + PENTA.margenDer);
  const xs = Array.from({ length: n }, (_, i) => PENTA.x0 + sep / 2 + i * sep);
  return { W, xs, sep };
}
// Tamaño en px de cabezas y nombres para una banda de anchoPx x altoPx (lo usa la prueba U4).
export function escalaPenta(anchoPx, altoPx, n, alto = PENTA.abajo - PENTA.arriba) {
  const { W } = layoutPenta(n);
  const escala = Math.min(anchoPx / W, altoPx / alto);
  return { escala, cabezaAncho: 2 * PENTA.rx * escala, cabezaAlto: 2 * PENTA.ry * escala, nombre: PENTA.nombreFont * escala, anchoUsado: W * escala };
}
// Punta del globo de manito: encima de la nota o de su plica, sin tapar la línea de arriba.
function puntaGlobo(p) {
  const y = 175 - 12.5 * pasoPenta(p), up = pasoPenta(p) < 4;
  return Math.min(72, (up ? y - PENTA.tallo : y - PENTA.ry) - 4);
}

// Clave de sol: contorno de la fuente musical abierta Bravura (SIL OFL 1.1, Steinberg). Origen en la línea de Sol.
const CLAVE_SOL = (cx) => `<path class="clave" transform="translate(${cx} 150)" fill="#231a2e" fill-rule="evenodd" d="M37.6 -41.5C37.4 -42.7 37.6 -42.8 38.2 -43.4C49.0 -53.5 57.2 -66.2 57.2 -81.5C57.2 -90.2 54.8 -98.8 50.7 -104.8C49.2 -107.0 46.6 -109.8 45.5 -109.8C44.1 -109.8 41.0 -107.2 39.0 -105.0C31.6 -96.8 29.2 -84.3 29.2 -73.9C29.2 -68.1 29.9 -61.6 30.6 -57.5C30.8 -56.3 30.9 -56.1 29.7 -55.1C15.3 -43.2 0.0 -28.9 0.0 -8.7C0.0 8.7 11.9 25.2 36.4 25.2C38.7 25.2 41.3 25.0 43.3 24.6C44.4 24.4 44.6 24.3 44.8 25.5C46.0 32.2 47.5 40.9 47.5 45.6C47.5 60.4 37.5 62.2 31.6 62.2C26.2 62.2 23.6 60.6 23.6 59.3C23.6 58.6 24.5 58.3 26.8 57.6C29.9 56.7 33.5 54.0 33.5 48.2C33.5 42.7 30.0 38.0 23.9 38.0C17.2 38.0 13.2 43.3 13.2 49.5C13.2 56.0 17.1 65.8 32.2 65.8C38.9 65.8 51.9 62.8 51.9 45.8C51.9 40.1 50.1 30.6 49.0 24.4C48.8 23.2 48.9 23.3 50.3 22.7C60.4 18.7 67.1 10.2 67.1 -1.1C67.1 -13.9 57.7 -25.2 43.0 -25.2C40.4 -25.2 40.4 -25.2 40.1 -27.0ZM47.0 -94.3C50.3 -94.3 53.0 -91.6 53.0 -86.1C53.0 -75.0 43.5 -66.0 35.6 -59.1C34.9 -58.5 34.5 -58.6 34.3 -59.9C33.9 -62.5 33.7 -65.9 33.7 -69.1C33.7 -84.7 40.9 -94.3 47.0 -94.3ZM36.1 -26.2C36.4 -24.3 36.4 -24.4 34.6 -23.8C25.8 -20.8 20.1 -12.9 20.1 -4.4C20.1 4.6 24.8 11.0 31.6 13.3C32.4 13.6 33.6 13.9 34.3 13.9C35.1 13.9 35.5 13.4 35.5 12.8C35.5 12.1 34.7 11.8 34.0 11.5C29.8 9.7 26.8 5.4 26.8 0.8C26.8 -4.9 30.7 -9.2 36.8 -10.9C38.4 -11.3 38.6 -11.2 38.8 -10.1L43.8 19.7C44.0 20.8 43.9 20.8 42.4 21.1C40.8 21.4 38.8 21.6 36.8 21.6C19.3 21.6 8.0 11.9 8.0 -2.0C8.0 -7.9 9.0 -15.8 17.3 -25.2C23.3 -31.9 27.9 -35.6 32.6 -39.4C33.6 -40.2 33.8 -40.1 34.0 -39.0ZM43.0 -10.3C42.8 -11.5 42.9 -11.8 44.1 -11.7C52.2 -11.0 58.9 -4.2 58.9 4.6C58.9 10.9 55.1 16.0 49.5 18.8C48.3 19.4 48.1 19.4 47.9 18.2Z"/>`;

// notas: [{p, dur, st:'hecho'|'act'|'perdida'|'', dedo}]  o: {color, nombre, animar, barras:[índices], manos:[índices], ayuda}
// Como el video: franja blanca con las 5 líneas a todo el ancho, notas negras que se ponen turquesa al acertar,
// globo con la manito y el dedo resaltado sobre la nota que toca, y el número de dedo cuando cambia.
// El código de colores de la profe queda como ayuda discreta: el nombre de la nota que toca, debajo, en su color.
export function pent(notas, o = {}) {
  const { W, xs } = layoutPenta(notas.length, o);
  const col = o.color === true, nom = o.nombre !== false, animar = o.animar !== false;
  const y0 = 75, yN = (p) => 175 - 12.5 * pasoPenta(p), { rx, ry, tallo } = PENTA;
  const tinta = '#231a2e';
  let arriba = PENTA.arriba;
  // o.manos: notas con manito fija (lecciones, como el video); sin o.manos, la manito va con la nota que toca (canciones).
  const conGlobo = (n, i) => !!n.dedo && (o.manos ? o.manos.includes(i) : n.st === 'act');
  notas.forEach((n, i) => { if (conGlobo(n, i)) arriba = Math.min(arriba, puntaGlobo(n.p) - 66); });
  // Alineado a la izquierda; la franja y las líneas siguen hasta el borde de la banda (el resto se recorta).
  let s = `<svg viewBox="0 ${arriba} ${W} ${PENTA.abajo - arriba}" preserveAspectRatio="xMinYMid meet" aria-hidden="true">`;
  s += `<rect class="franja" x="-2400" y="${y0}" width="${W + 4800}" height="100" fill="#fff"/>`;
  for (let i = 0; i < 5; i++) s += `<line x1="-2400" x2="${W + 2400}" y1="${y0 + 25 * i}" y2="${y0 + 25 * i}" stroke="${tinta}" stroke-width="2"/>`;
  s += CLAVE_SOL(14);
  (o.barras || []).forEach((i) => {
    if (i <= 0 || i >= notas.length) return;
    const x = (xs[i - 1] + xs[i]) / 2;
    s += `<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0 + 100}" stroke="#7d7590" stroke-width="2"/>`;
  });
  let dedoAntes = null;
  const dedosVistos = new Set();
  notas.forEach(({ p, st, dedo, dur }, i) => {
    const globo = conGlobo(notas[i], i);
    s += `<g class="nota" style="--i:${i}">`;
    const x = xs[i], l = letra(p), y = yN(p), paso = pasoPenta(p), hex = COLORES[l] || '#999';
    const f = st === 'hecho' ? TURQUESA : st === 'perdida' ? '#b4abc4' : col ? hex : tinta;
    if (st === 'act') {
      s += `<circle cx="${x}" cy="${y}" r="27" fill="${TURQUESA}" opacity=".2">${animar ? '<animate attributeName="r" values="23;31;23" dur="1.1s" repeatCount="indefinite"/>' : ''}</circle>`;
    }
    // líneas adicionales: Do4 (abajo) y La5/Si5 (arriba)
    if (paso <= -2) s += `<line x1="${x - rx - 9}" x2="${x + rx + 9}" y1="200" y2="200" stroke="${st === 'hecho' ? TURQUESA : tinta}" stroke-width="2.5"/>`;
    if (paso >= 10) s += `<line x1="${x - rx - 9}" x2="${x + rx + 9}" y1="50" y2="50" stroke="${st === 'hecho' ? TURQUESA : tinta}" stroke-width="2.5"/>`;
    const up = paso < 4;
    s += `<line x1="${up ? x + rx - 2 : x - rx + 2}" x2="${up ? x + rx - 2 : x - rx + 2}" y1="${y}" y2="${up ? y - tallo : y + tallo}" stroke="${f}" stroke-width="3"/>`;
    const larga = (dur || 1) >= 2;
    s += `<ellipse class="cabeza${st ? ' ' + st : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-20 ${x} ${y})" fill="${larga ? '#fff' : f}" stroke="${f}" stroke-width="${larga ? 6 : 2.5}"/>`;
    if (/^[A-G]#/.test(p)) s += `<text x="${x - rx - 27}" y="${y + 10}" font-size="30" font-weight="900" fill="${f}">♯</text>`;
    else if (/^[A-G]b/.test(p)) s += `<text x="${x - rx - 25}" y="${y + 8}" font-size="30" font-weight="900" fill="${f}">♭</text>`;
    // número de dedo arriba cuando cambia de dedo (la nota que toca ya lo lleva en el globo)
    if (dedo && !o.sinDedos && !globo && (o.manos ? !dedosVistos.has(dedo) : dedo !== dedoAntes && st !== 'act')) s += `<text class="num-dedo" x="${x}" y="64" text-anchor="middle" font-size="24" font-weight="900" font-family="Nunito,system-ui" fill="${st === 'hecho' ? '#b9fff8' : '#fff'}">${dedo}</text>`;
    if (dedo) { dedoAntes = dedo; dedosVistos.add(dedo); }
    if (nom && ((st === 'act' && !o.manos) || (st === 'act' && o.ayuda) || o.nombre === 'todas')) s += `<text class="nombre-nota" x="${x}" y="${PENTA.nombreY}" text-anchor="middle" font-size="${PENTA.nombreFont}" font-weight="900" font-family="Nunito,system-ui" fill="#fff" stroke="${hex}" stroke-width="7" paint-order="stroke">${nombreNota(p)}</text>`;
    if (globo) {
      const punta = puntaGlobo(p);
      s += `<g class="globo" transform="translate(${x - 31} ${punta - 64})"><rect width="62" height="57" rx="13" fill="#3b1d5e"/><path d="M24 56 L31 64 L38 56Z" fill="#3b1d5e"/><g transform="translate(4.5 -1) scale(${PENTA.globoEsc})">${manoG(dedo, false, TURQUESA)}</g></g>`;
    }
    s += '</g>';
  });
  return s + '</svg>';
}

// ---------- pentagrama que viaja (pasos con luz): la barra queda quieta y las notas llegan a ella, como en el video ----------
export const VIAJE = { barra: 150, pulso: 84, ancho: 470 };
// notas: [{p, dur, st, dedo}]; pulsos: en qué pulso cae cada nota; total: pulsos de la pieza; pos: pulso que está en la barra (negativo = entrada).
export function pentViaje(notas, { pulsos, total, pos = 0 }) {
  const { rx, ry, tallo } = PENTA, y0 = 75, tinta = '#231a2e', { barra, pulso, ancho } = VIAJE;
  let s = `<svg viewBox="0 20 ${ancho} 215" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><defs>
  <linearGradient id="gluz"><stop offset="0" stop-color="#5ff5ea" stop-opacity="0"/><stop offset=".75" stop-color="#5ff5ea" stop-opacity=".75"/><stop offset="1" stop-color="#c9fffb"/></linearGradient>
  <linearGradient id="gsale" gradientUnits="userSpaceOnUse" x1="62" x2="${barra}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="msale" maskUnits="userSpaceOnUse" x="0" y="-60" width="4000" height="400"><rect x="0" y="-60" width="${barra}" height="400" fill="url(#gsale)"/><rect x="${barra}" y="-60" width="3850" height="400" fill="#fff"/></mask></defs>`;
  s += `<rect class="franja" x="-2400" y="${y0}" width="7000" height="100" fill="#fff"/>`;
  for (let i = 0; i < 5; i++) s += `<line x1="-2400" x2="4600" y1="${y0 + 25 * i}" y2="${y0 + 25 * i}" stroke="${tinta}" stroke-width="2"/>`;
  s += CLAVE_SOL(14);
  s += `<rect id="luz" x="${barra - 34}" y="52" width="36" height="176" fill="url(#gluz)"/>`;
  s += `<g mask="url(#msale)"><g id="viaje" transform="translate(${xViaje(pos)} 0)">`;
  for (let c = 0; c < total; c += 4) if (c) s += `<line x1="${c * pulso - pulso * 0.4}" x2="${c * pulso - pulso * 0.4}" y1="${y0}" y2="${y0 + 100}" stroke="#7d7590" stroke-width="2"/>`;
  const fin = total * pulso - pulso * 0.3;
  s += `<line x1="${fin}" x2="${fin}" y1="${y0}" y2="${y0 + 100}" stroke="${tinta}" stroke-width="2"/><rect x="${fin + 6}" y="${y0}" width="6" height="100" fill="${tinta}"/>`;
  let antes = null;
  notas.forEach(({ p, st, dedo, dur }, i) => {
    const x = pulsos[i] * pulso, paso = pasoPenta(p), y = 175 - 12.5 * paso, up = paso < 4, larga = (dur || 1) >= 2;
    const f = st === 'hecho' ? TURQUESA : st === 'perdida' ? '#b4abc4' : tinta;
    if (paso <= -2) s += `<line x1="${x - rx - 9}" x2="${x + rx + 9}" y1="200" y2="200" stroke="${f}" stroke-width="2.5"/>`;
    s += `<line x1="${up ? x + rx - 2 : x - rx + 2}" x2="${up ? x + rx - 2 : x - rx + 2}" y1="${y}" y2="${up ? y - tallo : y + tallo}" stroke="${f}" stroke-width="3"/>`;
    s += `<ellipse class="cabeza${st ? ' ' + st : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-20 ${x} ${y})" fill="${larga ? '#fff' : f}" stroke="${f}" stroke-width="${larga ? 6 : 2.5}"/>`;
    if (dedo && dedo !== antes) s += `<text class="num-dedo" x="${x}" y="64" text-anchor="middle" font-size="26" font-weight="900" font-family="Nunito,system-ui" fill="#fff">${dedo}</text>`;
    antes = dedo;
  });
  return s + '</g></g></svg>';
}
export const xViaje = (pos) => +(VIAJE.barra - pos * VIAJE.pulso).toFixed(2);

// ---------- pentagrama de la presentación (js/demo.js): la nota se dibuja trazo por trazo y se pinta al sonar ----------
// e: { notas, entra, nombre, dibuja: 1 óvalo · 2 rayita · 3 palito, lineas: [índice desde abajo], hechas }
export function pentDemo(p, e = {}) {
  const { rx, ry, tallo } = PENTA, y0 = 75, tinta = '#231a2e', W = 400, xs = [160, 244, 328];
  const paso = pasoPenta(p), y = 175 - 12.5 * paso;
  let s = `<svg viewBox="0 36 ${W} 206" preserveAspectRatio="xMidYMid meet" aria-hidden="true"${e.entra ? ' class="entra"' : ''}>`;
  s += `<rect class="franja" x="-2400" y="${y0}" width="${W + 4800}" height="100" fill="#fff"/>`;
  for (let i = 0; i < 5; i++) s += `<line x1="-2400" x2="${W + 2400}" y1="${y0 + 25 * i}" y2="${y0 + 25 * i}" stroke="${tinta}" stroke-width="2"/>`;
  s += CLAVE_SOL(14);
  if (e.dibuja) for (const l of e.lineas || []) s += `<line class="linea-guia${e.dibuja === 1 ? ' traza' : ''}" pathLength="1" x1="84" x2="${W - 20}" y1="${175 - 25 * l}" y2="${175 - 25 * l}" stroke="#ff8a00" stroke-width="7" stroke-linecap="round"/>`;
  xs.slice(0, e.notas || 0).forEach((x, i) => {
    const hecha = i < (e.hechas || 0), escribe = e.dibuja && i === 0, f = hecha || escribe ? TURQUESA : tinta;
    const parte = escribe ? e.dibuja : 9; // qué trazos ya se ven
    const traza = (n) => (escribe && parte === n ? ' class="traza" pathLength="1"' : '');
    s += `<g class="nota${e.dibuja && i ? ' tenue' : ''}${hecha && i === e.hechas - 1 ? ' suena' : ''}" style="--i:${i}">`;
    if (paso <= -2 && parte >= 2) s += `<line${traza(2)} x1="${x - rx - 10}" x2="${x + rx + 10}" y1="200" y2="200" stroke="${f}" stroke-width="${escribe ? 4.5 : 2.5}"/>`;
    if (parte >= 3) s += `<line${traza(3)} x1="${x + rx - 2}" x2="${x + rx - 2}" y1="${y - 4}" y2="${y - tallo}" stroke="${f}" stroke-width="${escribe ? 4.5 : 3}"/>`;
    s += `<ellipse${escribe && parte === 1 ? ' class="traza rellena" pathLength="1"' : ''} cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-20 ${x} ${y})" fill="${f}" stroke="${f}" stroke-width="${escribe ? 4.5 : 2.5}"/>`;
    s += '</g>';
  });
  if (e.nombre) s += `<text class="nombre-nota" x="${xs[0]}" y="238" text-anchor="middle" font-size="30" font-weight="900" font-family="Nunito,system-ui" fill="#fff">${nombreNota(p)}</text>`;
  if (e.chulo) s += `<g class="chulo-svg"><circle cx="${W - 10}" cy="52" r="24" fill="#22c55e"/><path d="M${W - 22} 52l9 10 17-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return s + '</svg>';
}

// Ventanas de hasta `max` notas, repartidas parejo (14 -> 7 + 7).
export function pagina(n, idx, max = 10) {
  const paginas = Math.max(1, Math.ceil(n / max));
  const tam = Math.ceil(n / paginas) || 1;
  const k = Math.min(paginas - 1, Math.max(0, Math.floor(Math.max(0, idx) / tam)));
  return { desde: k * tam, hasta: Math.min(n, (k + 1) * tam), k, paginas };
}

// ---------- teclado real (61 teclas, MIDI 36 = Do2 … 96 = Do7) ----------
// Se dibujan las 61 con las proporciones de un piano de verdad (negras: 62 % de largo y 60 % de ancho), pero de cerca:
// en pantalla se ve la zona de la mano (unas 16 blancas de lado, 10 de pie; --vis en estilos.css) y una tira
// pequeña arriba muestra el teclado completo con esa zona marcada. El Do central siempre va en morado con su nombre.
// Tecla pedida en turquesa con su nombre; la última que oyó la app, en gris.
export const TECLADO = { desde: 36, hasta: 96, vis: 16, visDePie: 10, anchoNegra: 0.6, altoNegra: 62 };
export const TURQUESA = '#14c4b8';
const ES_NEGRA = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
// Corrimiento real de cada negra respecto a la raya entre sus dos blancas (en anchos de blanca).
const CORRE_NEGRA = { 1: -0.1, 3: 0.1, 6: -0.12, 8: 0, 10: 0.12 };
// Hasta dónde llega cada dedo sobre la tecla (en % del alto): el pulgar más abajo, el del medio más arriba.
const PUNTA = { 1: 78, 2: 69, 3: 66, 4: 68, 5: 74 };
const pct = (x) => `${(+x).toFixed(3)}%`;

// on: nota pedida ('C4'); o: { oida, zona: [notas del ejercicio], demo: { p, dedo } }.
export function teclado(on, dedo = null, o = {}) {
  o = o || {};
  const { desde, hasta } = TECLADO;
  const onM = on ? pAMidi(on) : null, oidaM = o.oida ? pAMidi(o.oida) : null;
  const blancas = [];
  for (let m = desde; m <= hasta; m++) if (!ES_NEGRA[m % 12]) blancas.push(m);
  const nb = blancas.length, ancho = 100 / nb;
  const idxBlanca = new Map(blancas.map((m, i) => [m, i]));
  const centro = (m) => (ES_NEGRA[m % 12] ? (idxBlanca.get(m + 1) + CORRE_NEGRA[m % 12]) * ancho : (idxBlanca.get(m) + 0.5) * ancho);
  // El cuadro queda quieto en la zona del ejercicio; si no cabe (canciones largas), sigue a la nota pedida.
  const zona = (o.zona || []).map(pAMidi).filter((m) => m >= desde && m <= hasta && m != null);
  let foco = onM != null && onM >= desde && onM <= hasta ? centro(onM) : centro(64);
  if (zona.length) {
    const lo = centro(Math.min(...zona)), hi = centro(Math.max(...zona));
    if (hi - lo <= 7 * ancho) foco = lo >= centro(60) - 0.01 && hi <= centro(69) + 0.01 ? centro(64) : (lo + hi) / 2;
  }
  const demoM = o.demo ? pAMidi(o.demo.p) : null;
  const antes = demoM != null && demoM !== 60 ? blancas[idxBlanca.get(demoM) - 1] : null; // la vecina ya aprendida
  const marca = (m) => (m === onM ? ' on' : m === oidaM ? ' sono' : '') + (m === 60 ? ' do4' : '') + (m === demoM ? ' nueva' : '') + (m === antes ? ' vecina' : '') + (demoM != null && (m === 61 || m === 63) ? ' juntas' : '');
  let h = `<div class="tira-teclado" aria-hidden="true">${blancas.map((m) => `<i${m === 60 ? ' class="do4"' : ''}></i>`).join('')}<b></b></div>`;
  let t = '';
  for (const [i, m] of blancas.entries()) {
    const p = midiAP(m);
    const conNombre = m === 60 || m === onM || m === demoM || m === antes;
    t += `<div class="t-bl${marca(m)}" data-tecla="${p}" role="button" aria-label="${NOMBRES[letra(p)]}" style="left:${pct(i * ancho)};width:${pct(ancho)}">${conNombre ? `<span class="nombre-tecla">${nombreNota(p)}</span>` : ''}</div>`;
  }
  for (let m = desde; m <= hasta; m++) {
    if (!ES_NEGRA[m % 12]) continue;
    const p = midiAP(m);
    t += `<div class="t-ng${marca(m)}" data-tecla="${p}" role="button" aria-label="${NOMBRES[p[0]]} sostenido" style="left:${pct(centro(m))};width:${pct(ancho * TECLADO.anchoNegra)}">${m === onM ? `<span class="nombre-tecla">${nombreNota(p)}</span>` : ''}</div>`;
  }
  if (demoM != null) {
    const base = idxBlanca.get(demoM) - ((o.demo.dedo || 1) - 1), w = ancho * 0.74;
    // dos dedos que señalan las 2 negras juntas; la mano con un dedo por tecla; la flecha desde la vecina
    t += [61, 63].map((m) => `<span class="dedito senala" style="left:${pct(centro(m) - w / 2)};width:${pct(w)};top:52%"></span>`).join('');
    t += [1, 2, 3, 4, 5].map((d) => `<span class="dedito mano${d === o.demo.dedo ? ' toca' : ''}" style="left:${pct((base + d - 0.5) * ancho - w / 2)};width:${pct(w)};top:${PUNTA[d]}%"></span>`).join('');
    t += `<span class="flecha" style="left:${pct(centro(demoM) - 1.05 * ancho)};width:${pct(1.1 * ancho)}"><svg viewBox="0 0 60 30" aria-hidden="true"><path d="M4 26C14 4 36 2 50 18M50 18l-12-2M50 18l1-12" fill="none" stroke="#ff8a00" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  }
  return `<div class="cuadro-teclado" style="--nb:${nb};--foco:${(foco / 100).toFixed(4)}">${h}<div class="teclas">${t}</div></div>`;
}

export const puntos = (notas) => notas.map((n) => `<span class="punto" style="background:${colorNota(n.p)}" title="${nombreNota(n.p)}"></span>`).join('');

// ---------- piezas comunes ----------
export function micBoton(mic, nivel = 0) {
  const t = { escuchando: '🎤 Escuchando', pidiendo: '🎤 …', error: '🎤 Sin micrófono', apagado: '🎤 Micrófono' }[mic] || '🎤 Micrófono';
  return `<button class="pill mic mic-${mic}" id="mic-ind" data-accion="mic" style="--nivel:${nivel}" aria-label="micrófono">${t}</button>`;
}

function capa(contenido, extra = '') {
  return `<div class="capa ${extra}"><div class="tarjeta-capa">${contenido}</div></div>`;
}

// tipo 'otra': primer rechazo (en claude.ai el primer permiso falla y recarga): pide tocar otra vez.
// tipo 'negado': sigue negado o no hay micrófono (app de Claude).
export const TEXTO_MIC_OTRA = 'Toca «Permitir» y luego vuelve a tocar 🎤';
export const TEXTO_MIC_NEGADO = 'Si estás en la app de Claude, abre este enlace en Chrome; si ya estás en Chrome, permite el micrófono en el candado de la barra de direcciones';
export function avisoMic(tipo = 'negado') {
  if (tipo === 'otra') return capa(`<div class="ico">🎤</div><p><b>${TEXTO_MIC_OTRA}</b></p><div class="fila"><button class="btn btn-rosa btn-xl" data-accion="mic">🎤 Otra vez</button></div>`, 'aviso-mic');
  return capa(`<div class="ico">🎤</div><p><b>${TEXTO_MIC_NEGADO}</b></p><p class="suave">Sin micrófono no puedo escuchar tu teclado.</p><button class="btn btn-rosa" data-accion="cerrar-aviso">👍 Entendido</button>`, 'aviso-mic');
}
export const capaSeguir = () => capa(`<div class="ico">🎤</div><div class="fila"><button class="btn btn-rosa btn-xl" data-accion="mic">🎤 Seguir escuchando</button></div>`, 'capa-seguir');
export const AVISO_NO_GUARDA = 'Este navegador no está guardando; las canciones se perderán al cerrar';

// ---------- pantallas ----------
// Primero niña o niño; luego 4 princesas o 4 príncipes (js/personajes.js).
export function vistaPrincesa({ grupo = null } = {}) {
  if (!grupo) {
    const ej = { nina: 'p2', nino: 'k1' };
    return `<section class="vista v-princesa"><h1 class="titulo">¿Quién va a tocar hoy?</h1><div class="rejilla-grupos">${GRUPOS.map((g) => `<button class="tarjeta-princesa tarjeta-grupo" data-accion="grupo" data-g="${g.id}" aria-label="${esc(g.titulo)}"><span class="avatar">${personajeSVG(ej[g.id])}</span><b>${g.emoji} ${esc(g.titulo)}</b></button>`).join('')}</div></section>`;
  }
  const lista = PERSONAJES.filter((p) => p.grupo === grupo);
  return `<section class="vista v-princesa"><div class="barra-sup"><button class="redondo" data-accion="otro-grupo" aria-label="volver">←</button><h1 class="titulo">${grupo === 'nino' ? '¿Cuál príncipe eres?' : '¿Cuál princesa eres?'}</h1><span></span></div><div class="rejilla-princesas">${lista.map((p) => `<button class="tarjeta-princesa" data-accion="princesa" data-id="${p.id}" aria-label="${esc(p.nombre)}"><span class="avatar">${p.svg}</span><b>${esc(p.nombre)}</b></button>`).join('')}</div></section>`;
}

// Dentro de la app de Claude el micrófono no funciona: una sola pantalla para abrirla en Chrome.
export function vistaAbrirChrome({ enlace = '', copiado = '' } = {}) {
  return `<section class="vista v-chrome"><div class="barra-sup"><button class="redondo" data-accion="castillo" aria-label="volver">✕</button><h1 class="titulo">Ábreme en Chrome 🎹</h1></div>
  <p class="suave">Aquí no puedo escuchar tu teclado. En Chrome sí.</p>
  <ol class="pasos-chrome"><li>Toca <b>📋 Copiar enlace</b>.</li><li>Abre <b>Chrome</b>.</li><li>Pega el enlace arriba, en la barra de direcciones, y entra.</li><li>Cuando pregunte por el micrófono, toca <b>Permitir</b>.</li></ol>
  <button class="btn btn-rosa btn-xl" data-accion="copiar-enlace">📋 Copiar enlace</button>
  ${copiado === 'ok' ? '<p class="ok">✅ Copiado. Ahora ábrelo en Chrome.</p>' : copiado === 'manual' ? `<p class="mal">No pude copiarlo solo. Mantén el dedo sobre el enlace y copia:</p><textarea class="registro-txt" rows="2" readonly>${esc(enlace)}</textarea>` : ''}
</section>`;
}

// En la página propia ya se está en el navegador: decir cómo permitir el micrófono y volver a intentarlo.
export function vistaPermitirMic(error = '') {
  const falta = error === 'NotFoundError';
  return `<section class="vista v-chrome"><div class="barra-sup"><button class="redondo" data-accion="castillo" aria-label="volver">✕</button><h1 class="titulo">Necesito el micrófono 🎤</h1><span></span></div>
  ${falta ? '<p class="suave">Este aparato no tiene micrófono, o no lo encuentro.</p>' : `<ol class="pasos-chrome"><li>Toca el ícono a la izquierda de la dirección, arriba.</li><li>Entra a <b>Permisos</b> y toca <b>Micrófono</b>.</li><li>Escoge <b>Permitir</b> y vuelve aquí.</li></ol>`}
  <button class="btn btn-rosa btn-xl" data-accion="mic-otra-vez">🎤 Intentar otra vez</button>
</section>`;
}

// Sincronizar: barra de sonido, notas pedidas en su teclado y la nota que se oyó. Sin esto no hay clases.
export const AYUDAS_SINC = {
  nada: 'No oigo tu teclado. Sube el volumen del piano, pon el celular cerca y apaga la tele o la música.',
  mal: 'Te oigo, pero no esa nota. Busca la tecla que brilla.',
  otra: '',
  duda: 'No la oí bien. Tócala otra vez, un poquito más fuerte.',
};
export function vistaSincronizar(d) {
  const meta = d.objetivos[d.hechos];
  const chips = d.objetivos.map((p, i) => `<span class="chip-sinc${i < d.hechos ? ' hecho' : i === d.hechos ? ' act' : ''}" style="--c:${colorNota(p)}">${i < d.hechos ? '✓ ' : ''}${nombreNota(p)}</span>`).join('');
  let cuerpo;
  if (d.listo) {
    cuerpo = `<p class="ok grande-txt">✅ ¡Oí tu teclado!</p><p class="suave">${d.rapida ? 'Todo listo para seguir.' : 'Oí Do, Mi y Sol. Ya podemos empezar.'}</p><button class="btn btn-rosa btn-xl" data-accion="sinc-listo">▶ Empezar</button>`;
  } else if (d.mic !== 'escuchando') {
    cuerpo = `<p><b>Primero, déjame escuchar tu teclado.</b></p><p class="suave">Pon el celular en el atril y el piano encendido.</p><button class="btn btn-rosa btn-xl" data-accion="empezar-sinc">🎤 Encender micrófono</button>`;
  } else {
    const ayuda = d.ayuda === 'otra' && d.oida ? `Oí ${nombreNotaColor(d.oida)}. Ahora busca ${nombreNotaColor(meta)}.`
      : d.ayuda === 'octava' && d.oida ? `Oí un ${nombreNotaColor(d.oida)}, pero más ${d.oidaMidi > d.metaMidi ? 'agudo' : 'grave'}. Busca el que brilla.`
      : (AYUDAS_SINC[d.ayuda] || '');
    cuerpo = `<p class="consigna-sinc">Toca en tu teclado la que brilla: ${nombreNotaColor(meta)}</p>
    <div class="medidor-sinc"><i id="nivel" style="width:0%"></i></div>
    <p class="oida" id="oida-sinc">Oí: ${d.oida ? nombreNotaColor(d.oida) : '—'}</p>
    ${ayuda ? `<p class="ayuda-sinc">${ayuda}</p>` : ''}`;
  }
  return `<section class="vista v-sinc"><div class="barra-sup"><button class="redondo" data-accion="castillo" aria-label="volver">✕</button><h1 class="titulo">${d.rapida ? '¿Me oyes? Una nota' : 'Escuchar tu teclado'}</h1>${micBoton(d.mic)}</div>
  <div class="sinc-cuerpo"><div class="chips-sinc">${chips}</div>${cuerpo}</div>
  <div class="teclado" id="zona-teclado">${teclado(d.listo || d.mic !== 'escuchando' ? null : meta, null, { oida: d.oida, zona: ['C4', 'G4'] })}</div>
  ${d.aviso ? avisoMic(d.aviso) : ''}
</section>`;
}

export function vistaCastillo({ estrellas = 0, avatar = 0, mic = 'apagado', aviso = null, avisoTipo = 'negado', noGuarda = false }) {
  return `<section class="vista v-castillo">
  <div class="barra-sup"><div class="pill"><span class="estrella">★</span> ${estrellas}</div>${micBoton(mic)}</div>
  <div class="castillo-cuerpo">
    <div class="castillo-izq"><div class="globo-hola">¡Hola! ¿Tocamos?</div><div class="avatar grande-av">${personajeSVG(avatar)}</div></div>
    <div class="castillo-botones">
      <button class="grande g-rosa g-aprender" data-accion="aprender"><span class="ico">👑</span>Aprender</button>
      <button class="grande g-lila" data-accion="canciones"><span class="ico">🎵</span>Canciones</button>
      <button class="grande g-oro" data-accion="repasar"><span class="ico">🔁</span>Repasar dedos</button>
    </div>
  </div>
  <button class="redondo candado" data-mantener="papa" aria-label="zona de papá (mantener 3 segundos)"><span>🔒</span></button>
  ${noGuarda ? '<div class="aviso-guarda">⚠️ Este navegador no está guardando las estrellas</div>' : ''}
  ${aviso === 'mic' ? avisoMic(avisoTipo) : ''}
</section>`;
}

// d: { titulo, progreso:{n,total,txt}, musica, mic, fase, consigna, notasPenta, penta:{barras}, dedo, manos, ayuda,
//      teclaOn, teclado:{oida,zona}, oida, capa:'mic'|'aviso'|'fin'|null, fin:{estrellas}, demo:{p,dedo,escena}, viaje:{pulsos,total,pos}, ritmo:{tempo}, animar }
export function vistaLeccion(d) {
  const pct = Math.round((100 * d.progreso.n) / Math.max(1, d.progreso.total));
  const esRitmo = d.fase === 'listo' || d.fase === 'ritmo';
  const demo = d.fase === 'intro' && d.demo;
  let capaH = '';
  if (d.capa === 'aviso') capaH = avisoMic(d.avisoTipo);
  else if (d.capa === 'seguir') capaH = capaSeguir();
  else if (d.capa === 'mic') capaH = capa(`<div class="ico">🎤</div><p><b>Enciende el micrófono para que escuche tu teclado</b></p><div class="fila"><button class="btn btn-rosa btn-xl" data-accion="mic">🎤 Encender micrófono</button></div>`);
  else if (d.capa === 'fin' && d.solo && d.mic === 'escuchando') capaH = '<div class="capa capa-chulo"><div class="chulo" aria-label="¡bien!">✓</div></div>'; // como el video: solo el chulo y sigue
  else if (d.capa === 'fin') capaH = capa(`<div class="chulo" aria-label="¡bien!">✓</div><div class="estrella grandes">${estrellasTxt(d.fin.estrellas)}</div><p><b>¡Muy bien!</b></p><div class="fila"><button class="btn" data-accion="otra-vez-paso">🔁 Otra vez</button><button class="btn btn-rosa" data-accion="seguir">Seguir ➜</button></div>`, 'capa-fin');
  else if (d.fase === 'listo' && d.arrancaSola) capaH = '';
  else if (d.fase === 'listo') capaH = capa(`<div class="ico">🎶</div><p><b>${!d.repite ? 'Toca cada nota cuando llegue a la luz' : d.repite.aciertos ? `Tocaste ${d.repite.aciertos} de ${d.repite.total} a tiempo. ¡Vamos otra vez!` : 'No oí tu piano. ¡Vamos otra vez!'}</b></p>${d.solo && d.mic === 'escuchando' ? `<p class="arranca">Toca ${nombreNotaColor(d.primera || d.teclaOn)} para empezar</p>` : '<button class="btn btn-rosa btn-xl" data-accion="empezar">▶ ¡A tocar!</button>'}`, 'capa-listo');
  const tec = { ...(d.teclado || {}) };
  if (tec.oida === undefined) tec.oida = d.oida || '';
  const penta = demo ? pentDemo(demo.p, demo.escena.pen) : d.viaje ? pentViaje(d.notasPenta, d.viaje)
    : pent(d.notasPenta, { barras: d.penta.barras, animar: d.animar, manos: d.manos, ayuda: d.ayuda });
  return `<section class="vista v-leccion fase-${d.fase}${d.solo ? ' solo' : ''}">
  <div class="barra-sup">
    <button class="redondo" data-accion="salir" aria-label="salir">✕</button>
    ${d.solo && d.atras ? '<button class="redondo" data-accion="paso-anterior" aria-label="volver al paso anterior">◀</button>' : ''}
    ${d.solo ? '<button class="redondo repite" data-accion="otra-vez-paso" aria-label="repetir este paso">🔁</button>' : ''}
    <div class="titulo-l">${esc(d.titulo)}</div>
    <div class="consigna" id="zona-consigna">${d.consigna}</div>
    <div class="prog" id="zona-prog"><i style="width:${pct}%"></i><span>${esc(d.progreso.txt)}</span></div>
    ${esRitmo ? `<button class="pill" data-accion="tempo" aria-label="velocidad">${d.ritmo.tempo <= 60 ? '🐢 lento' : '🐇 rápido'}</button>` : ''}
    ${d.solo ? '' : `<button class="pill${d.musica ? ' on' : ' off'}" data-accion="musica" aria-label="música">🎶 <span class="txt">${d.musica ? 'música' : 'sin música'}</span></button>`}
    ${demo && (d.mic === 'escuchando' || !d.solo) ? '<button class="pill mira" data-accion="a-tocar" aria-label="saltar la explicación">👀 Mira <span class="txt">· saltar ⏭</span></button>' : micBoton(d.mic)}
    <span class="oida" id="oida-lec">${d.solo ? '' : `Oí: ${d.oida ? nombreNotaColor(d.oida) : '—'}`}</span>
  </div>
  <div class="zona-media">
    <div class="banda-penta${d.entra && !demo ? ' entra' : ''}" id="zona-penta">${penta}</div>
  </div>
  <div class="teclado${demo ? ' ' + demo.escena.tec : ''}" id="zona-teclado">${teclado(demo ? null : d.teclaOn, d.dedo, { ...tec, demo: demo ? { p: demo.p, dedo: demo.dedo } : null })}</div>
  ${capaH}
</section>`;
}

export function vistaPremio({ siguiente = '', titulo = '¡Muy bien!', estrellas = 3, objetivos = { dedos: 0, leer: 0, tocar: 0 }, sticker = '🦄', extra = '' }) {
  const confeti = Array.from({ length: 26 }, (_, i) => {
    const c = Object.values(COLORES)[i % 7];
    return `<span style="left:${(i * 37) % 96 + 2}%;top:${(i * 23) % 50 + 2}%;background:${c};transform:rotate(${i * 41}deg);animation-delay:${(i % 7) * 0.15}s"></span>`;
  }).join('');
  const med = (ico, t, v) => `<div class="medidor"><span>${ico} ${t}</span><i><b style="width:${Math.max(0, Math.min(100, v))}%"></b></i></div>`;
  return `<section class="vista v-premio"><div class="confeti">${confeti}</div>
  <h1 class="titulo">${esc(titulo)}</h1>
  <div class="premio-cuerpo">
    <div class="premio-centro"><div class="estrella grandes">${estrellasTxt(estrellas)}</div><div class="sticker">${sticker}</div>${extra ? `<div class="suave">${esc(extra)}</div>` : ''}</div>
    <div class="medidores"><div class="suave">Hoy mejoraste en:</div>${med('🖐️', 'Dedos', objetivos.dedos)}${med('🎼', 'Leer', objetivos.leer)}${med('🎵', 'Tocar', objetivos.tocar)}</div>
  </div>
  <div class="fila abajo"><button class="btn btn-xl" data-accion="otra-vez">🔁 Otra vez</button>${siguiente ? `<button class="btn btn-xl" data-accion="volver">🏰 Castillo</button><button class="btn btn-rosa btn-xl" data-accion="siguiente-leccion">${esc(siguiente)} ➜</button>` : '<button class="btn btn-rosa btn-xl" data-accion="volver">Seguir ➜</button>'}</div>
</section>`;
}

// canciones: [{id, nombre, emoji, conLeccion, estrellas}]
export function vistaCanciones({ canciones, elegir = null }) {
  const tarjetas = canciones.map((c) => `<div class="tarjeta-cancion${c.conLeccion ? '' : ' de-papa'}">
    <div class="emoji">${esc(c.emoji || '🎵')}</div><b>${esc(c.nombre)}</b><span class="estrella">${c.estrellas ? estrellasTxt(c.estrellas) : '&nbsp;'}</span>${c.leccion && c.leccion.estrellas ? `<small class="suave">👑 ${c.leccion.estrellas}/${c.leccion.max} ★</small>` : ''}
    <div class="fila">${c.conLeccion ? `<button class="btn btn-lila" data-accion="leccion-cancion" data-id="${esc(c.id)}">👑 Lección</button>` : ''}<button class="btn btn-rosa" data-accion="tocar-cancion" data-id="${esc(c.id)}">🎤 Tocar la canción</button></div>
  </div>`).join('');
  const modo = elegir ? capa(`<p><b>${esc(elegir.nombre)}</b></p><div class="fila"><button class="btn btn-rosa btn-xl por-defecto" data-accion="modo" data-modo="espera" data-id="${esc(elegir.id)}">🐢 me espera</button><button class="btn btn-lila btn-xl" data-accion="modo" data-modo="ritmo" data-id="${esc(elegir.id)}">🎵 al ritmo</button></div><button class="btn btn-chico" data-accion="cerrar-modo">✕</button>`, 'capa-modo') : '';
  return `<section class="vista v-canciones"><div class="barra-sup"><button class="redondo" data-accion="castillo" aria-label="volver">✕</button><h1 class="titulo">Canciones</h1><span></span></div>
  <div class="rejilla-canciones">${tarjetas}</div>${modo}</section>`;
}

// Vista previa de "Escribir notas" (zona de papá).
export function previa(texto, resultado) {
  const { notas, desconocidos } = resultado;
  if (!String(texto || '').trim()) return '<p class="suave">Escribe notas: Do Re Mi o C D E.</p>';
  const p = pagina(notas.length, 0, 16);
  const vis = notas.slice(p.desde, p.hasta).map((n) => ({ ...n, st: '' }));
  return `<div class="puntos">${puntos(notas)}</div>
  <div class="mini-penta">${notas.length ? pent(vis, { animar: false }) : ''}</div>
  <p class="suave">${notas.length} notas${p.paginas > 1 ? ` (se ven las primeras ${vis.length})` : ''}</p>
  ${desconocidos.length ? `<p class="aviso-desc">⚠️ No entendí: ${desconocidos.map(esc).join(', ')}</p>` : ''}`;
}

// d: { tab, nombre, texto, resultado, guardada, toques, canciones, borrar, calib, mic, oida }
// Registro de la prueba (zona de papá · Ajustes): copiar para contarnos qué falló, o borrar.
export function seccionRegistro(r = {}, borrar = null) {
  r = r || {};
  const n = Number(r.n) || 0;
  let estado = '';
  if (r.estado === 'copiado') estado = '<p class="ok">✅ Copiado. Pégalo en el chat.</p>';
  else if (r.estado === 'borrado') estado = '<p class="ok">✅ Registro borrado</p>';
  else if (r.estado === 'manual') estado = `<p class="mal">No se pudo copiar solo: mantén el dedo sobre el texto, «Seleccionar todo» y «Copiar».</p><textarea id="registro-txt" class="registro-txt" rows="6" readonly>${esc(r.texto)}</textarea>`;
  return `<h3>Registro de la prueba</h3><p class="ayuda">${n} eventos guardados en este celular (micrófono, notas oídas, pantalla). Sin audio. No se envía a ningún lado.</p>
    <div class="fila" style="justify-content:flex-start"><button class="btn btn-lila" data-accion="copiar-registro">📋 Copiar registro de la prueba</button><button class="btn" data-accion="borrar-registro">🗑️ ${borrar === 'registro' ? '¿Seguro? Toca otra vez' : 'Borrar registro'}</button></div>
    ${estado}`;
}

export function vistaPapa(d) {
  const tabs = [['escribir', '✍️ Escribir notas'], ['escuchar', '🎤 Sincronizar'], ['ajustes', '⚙️ Ajustes']]
    .map(([k, t]) => `<button class="tab${d.tab === k ? ' on' : ''}" data-accion="tab" data-tab="${k}">${t}</button>`).join('');
  let cuerpo = '';
  if (d.tab === 'escribir') {
    cuerpo = `<label>Nombre<input id="papa-nombre" data-campo="nombre" maxlength="40" value="${esc(d.nombre)}" placeholder="Mi canción" autocomplete="off"></label>
    <label>Notas<textarea id="papa-texto" data-campo="texto" rows="3" placeholder="Do Do Sol Sol La La Sol- | Fa Fa Mi Mi Re Re Do-" autocomplete="off" spellcheck="false">${esc(d.texto)}</textarea></label>
    <p class="ayuda">Do Re Mi o C D E · <b>-</b> nota larga · <b>|</b> compás · <b>[C]</b> acorde · <b>Do'</b> o <b>Do5</b> arriba · <b>#</b> <b>b</b></p>
    <div id="papa-previa" class="previa">${previa(d.texto, d.resultado)}</div>
    <div class="fila"><button class="btn btn-rosa" data-accion="guardar-cancion">💾 Guardar</button>${d.guardada && !d.noGuarda ? `<span class="ok">✅ Guardada: ${esc(d.guardada)}</span>` : ''}</div>
    ${d.noGuarda ? `<p class="mal">⚠️ ${AVISO_NO_GUARDA}</p>` : ''}`;
  } else if (d.tab === 'escuchar') {
    cuerpo = `<p>Para que la app escuche bien el teclado, sincronízala otra vez: te pedirá Do, Mi y Sol.</p>
    <div class="fila"><button class="btn btn-rosa btn-xl" data-accion="sincronizar">🎤 Sincronizar con el teclado</button></div>`;
  } else {
    const lista = d.canciones.length
      ? d.canciones.map((c) => `<li><span>${esc(c.emoji || '🎵')} ${esc(c.nombre)} <small>(${c.notas.length} notas)</small></span><button class="btn btn-chico" data-accion="borrar-cancion" data-id="${esc(c.id)}">🗑️ ${d.borrar === c.id ? '¿Seguro?' : 'Borrar'}</button></li>`).join('')
      : '<li class="suave">No hay canciones de papá.</li>';
    cuerpo = `
    <h3>Canciones de papá</h3><ul class="lista">${lista}</ul>
    ${d.canciones.length ? `<button class="btn" data-accion="borrar-todas">🗑️ ${d.borrar === 'todas' ? '¿Seguro? Toca otra vez' : 'Borrar todas'}</button>` : ''}
    <h3>Personaje</h3><button class="btn" data-accion="cambiar-princesa">👑 Cambiar personaje</button>
    ${seccionRegistro(d.registro, d.borrar)}`;
  }
  return `<section class="vista v-papa"><div class="barra-sup"><button class="redondo" data-accion="castillo" aria-label="salir">✕</button><h1 class="titulo">Zona de papá</h1><span></span></div>
  <div class="tabs">${tabs}</div><div class="papa-cuerpo">${cuerpo}</div>${d.aviso === 'mic' ? avisoMic(d.avisoTipo) : ''}</section>`;
}
