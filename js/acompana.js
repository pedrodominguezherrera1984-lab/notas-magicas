// Notas Mágicas · la izquierda como la profesora: una nota que acompaña cada frase y se deja abajo. Módulo ES puro.
// Maqueta aprobada: maquetas/izquierda-profe. El micrófono oye una tecla a la vez: primero la izquierda, luego la melodía.
import { PENTA, TURQUESA, layoutPenta, alteracion, rayitas, pagina, nombreNota } from './ui.js';
import { pentDoble } from './pent-doble.js';
import { manoBonita, manoIcono, pasoEn } from './manos.js';
import { tecla, bola, cabeza } from './colores.js';

// mel: melodía [{p, dedo}] · izq: [{p, dedo, en, hasta}] (de qué nota a cuál de la melodía acompaña)
// act: nota de la melodía que toca · hechas: cuántas van · izqAct / queda: la izquierda que toca / la que sigue abajo · izqHechas
export function pentAcompana({ mel, izq, act = -1, hechas = 0, izqAct = -1, queda = -1, izqHechas = 0 }) {
  const foco = act >= 0 ? act : izqAct >= 0 ? izq[izqAct].en : Math.max(0, hechas - 1), pg = pagina(mel.length, foco, PENTA.maxNotas);
  const ns = mel.slice(pg.desde, pg.hasta).map((n, i) => ({ ...n, mano: 'd', dedo: i + pg.desde === act ? n.dedo : undefined }));
  const { xs } = layoutPenta(ns.length, { x0: 140 });
  let bajo = '';
  izq.forEach((n, i) => {
    if (n.hasta < pg.desde || n.en >= pg.hasta) return;
    const empieza = n.en >= pg.desde, x = empieza ? xs[n.en - pg.desde] : xs[0] - 34, x2 = xs[Math.min(n.hasta, pg.hasta - 1) - pg.desde] + 34;
    const paso = pasoEn(n.p, true), y = 325 - 12.5 * paso, hecha = i < izqHechas && i !== queda;
    bajo += `<rect class="cinta" x="${x}" y="${y - 13}" width="${x2 - x}" height="26" rx="13" fill="${hecha ? TURQUESA : tecla(n.p).colores[0]}" opacity=".42"/>`;
    if (!empieza) return;
    if (i === izqAct) bajo += `<circle cx="${x}" cy="${y}" r="34" fill="${TURQUESA}" opacity=".35"/>`;
    bajo += rayitas(x, paso, 32, '#111015', 150) + alteracion(x, y, n.p, '#111015') + cabeza(x, y, n.p, { color: hecha ? TURQUESA : null });
    if (i === izqAct || i === queda) bajo += `<g class="globo-izq" transform="translate(${x - 92} ${y - 32})"><rect width="54" height="58" rx="8" fill="#4a1c55"/><path d="M54 24l8 7-8 7z" fill="#4a1c55"/><g transform="translate(4 3) scale(.46)">${manoIcono(n.dedo, true)}</g></g>`;
  });
  return pentDoble(ns, { act: act - pg.desde, hechas: hechas - pg.desde, soloIzq: false }).replace(/<\/svg>$/, `${bajo}</svg>`);
}

// Dónde va la clase, a partir de cuántas notas del paso ya tocó.
export function momento({ mel, izq, mano }, notas, i) {
  const n = notas[i], van = notas.slice(0, i), izqHechas = van.filter((x) => x.iz != null).length;
  const act = n?.me ?? -1, ult = izqHechas - 1;
  const queda = mano === 'a' && act >= 0 && ult >= 0 && act <= izq[ult].hasta ? ult : -1;
  return { mel, izq, gris: mano === 'i', act, hechas: van.filter((x) => x.me != null).length, izqAct: n?.iz ?? -1, queda, izqHechas };
}

const mantiene = (p) => `${manoBonita(true)}<span class="larga" style="background:${tecla(p).colores[0]}77">${bola(p)}</span>`;
export function consignaAcompana({ mel, izq, act, izqAct, queda }) {
  if (izqAct >= 0) return `<span class="que">${mantiene(izq[izqAct].p)}<span>Toca ${nombreNota(izq[izqAct].p)}</span></span>`;
  if (act < 0) return '¡Muy bien!';
  return `<span class="que">${queda >= 0 ? `${mantiene(izq[queda].p)}<span class="mas">+</span>` : ''}${manoBonita(false)}${bola(mel[act].p)}<span>Toca ${nombreNota(mel[act].p)}</span></span>`;
}
