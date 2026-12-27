// Notas Mágicas · los módulos de notas por mano (derecha, izquierda, las dos por turnos). Módulo ES puro.
import { LECCIONES, DEDOS_NUEVOS, armarLeccion } from './leccion.js';

export const MODULOS = [
  { id: 'l1', nombre: 'Do, Re y Mi', notas: ['C4', 'D4', 'E4'] },
  { id: 'l2', nombre: 'Fa y Sol', notas: ['F4', 'G4'] },
  { id: 'l3', nombre: 'La', notas: ['A4'] },
  { id: 'l5', nombre: 'Si y Do de arriba', notas: ['B4', 'C5'] },
  { id: 'l6', nombre: 'Re y Mi de arriba', notas: ['D5', 'E5'], manos: ['d'] },
  { id: 'l7', nombre: 'Fa y Sol de arriba', notas: ['F5', 'G5'], manos: ['d'] },
  { id: 'l8', nombre: 'La y Si de arriba', notas: ['A5', 'B5'], manos: ['d'] },
  { id: 'l9', nombre: 'Negras: Do♯ y Mi♭', notas: ['C#4', 'Eb4'] },
  { id: 'l10', nombre: 'Negras: Fa♯, Sol♯ y Si♭', notas: ['F#4', 'G#4', 'Bb4'] },
  { id: 'l11', nombre: 'Si, La y Sol graves', notas: ['B2', 'A2', 'G2'], manos: ['i'] },
];
const DEDOS_GRAVES = { G2: 5, A2: 4, B2: 3, C3: 2, D3: 1 };
const GRAVES = armarLeccion('l11', 'Si, La y Sol graves', '🐻', DEDOS_GRAVES, ['C3 D3 C3 D3 | C3', 'B2', 'C3 C3 C3 | B2 B2 B2', 'C3 B2 C3 B2', 'A2', 'B2 B2 B2 | A2 A2 A2', 'C3 B2 A2 B2 | C3', 'G2', 'A2 A2 A2 | G2 G2 G2', 'G2 A2 B2 C3 | D3', '~ C3 C3 B2 B2 _ A2 A2 G2 G2', '~ G2 A2 B2 C3 _ C3 B2 A2 G2'], 'i', 'l11-i-aprende-');
const P = {
  aprende: ['👆', 'Aprende la nota'], turnos: ['🔁', 'Una y luego la otra'], brilla: ['🎯', 'Toca la que brilla'],
  oido: ['👂', 'Repite lo que oyes'], luz: ['💡', 'Con la luz'],
};
// Solo notas ya conocidas en ese módulo. '_' = silencio de 4 pulsos después de la nota anterior.
const EJ = {
  l1: { turnos: ['C C D D E E', 'C D D E E C'], brilla: ['C E D C E D', 'D C E E C D'], oido: ['C D', 'E D', 'C E D'], luz: ['C D E E _ E D C C'] },
  l2: { turnos: ['F F G G F F', 'E F F G G C'], brilla: ['F D G E C F', 'G C F E G D'], oido: ['F E', 'G F', 'E G F'], luz: ['E F G G _ G F E C'] },
  l3: { turnos: ['A A G G A A', 'G A A G C A'], brilla: ['A E G C A F', 'C A D G E A'], oido: ['G A', 'A F', 'C G A'], luz: ['C E G A _ A G E C'] },
  l5: { turnos: ['B4 B4 C5 C5 B4 B4', 'A4 A4 B4 B4 C5 C5'], brilla: ['B4 G4 C5 A4 B4 F4', 'C5 A4 B4 G4 F4 C5'], oido: ['B4 C5', 'C5 A4', 'G4 B4 C5'], luz: ['G4 A4 B4 C5 _ C5 B4 A4 G4'] },
  l6: { brilla: ['D5 C5 E5 D5 C5 E5', 'E5 C5 D5 E5 D5 C5'], oido: ['C5 D5', 'E5 D5', 'C5 E5 D5'], luz: ['C5 D5 E5 E5 _ E5 D5 C5 C5'] },
  l7: { brilla: ['F5 D5 G5 E5 C5 F5', 'G5 C5 F5 E5 G5 D5'], oido: ['F5 E5', 'G5 F5', 'E5 G5 F5'], luz: ['E5 F5 G5 G5 _ G5 F5 E5 C5'] },
  l8: { brilla: ['A5 F5 B5 G5 A5 F5', 'B5 G5 A5 F5 B5 A5'], oido: ['G5 A5', 'B5 A5', 'F5 A5 B5'], luz: ['F5 G5 A5 B5 _ B5 A5 G5 F5'] },
  l9: { turnos: ['C#4 C#4 Eb4 Eb4 C#4 C#4', 'C4 C#4 Eb4 F4 G4 C4'], brilla: ['C#4 F4 Eb4 C4 C#4 G4', 'Eb4 C4 G4 C#4 F4 Eb4'], oido: ['C4 C#4', 'F4 Eb4', 'C4 Eb4 G4'], luz: ['C4 C#4 Eb4 F4 _ F4 Eb4 C#4 C4'] },
  l10: { turnos: ['F#4 F#4 G#4 G#4 Bb4 Bb4', 'F4 F#4 G#4 Bb4 C5 F4'], brilla: ['F#4 C5 G#4 F4 Bb4 F#4', 'Bb4 F4 G#4 C5 F#4 Bb4'], oido: ['F4 F#4', 'C5 Bb4', 'F4 G#4 Bb4'], luz: ['F4 F#4 G#4 Bb4 _ Bb4 G#4 F#4 F4'] },
  l11: { brilla: ['B2 G2 C3 A2 B2 G2', 'A2 C3 G2 B2 D3 A2'], oido: ['C3 B2', 'A2 G2', 'G2 B2 C3'], luz: ['C3 B2 A2 G2 _ G2 A2 B2 C3'] },
};
// Las fichas con octava ('B4'): dedos fijos de la lección; la izquierda, la misma tecla una octava abajo y los dedos en espejo.
function notaNuevaDe(id, p, mano) {
  if (id === 'l11') return { p, dur: 1, dedo: DEDOS_GRAVES[p], mano: 'i' };
  const dedo = DEDOS_NUEVOS[id][p];
  return mano === 'i' ? { p: p.replace(/\d$/, (o) => o - 1), dur: 1, dedo: 6 - dedo, mano: 'i' } : { p, dur: 1, dedo };
}
// Izquierda: Do3 = meñique … Sol3 = pulgar. Con La la mano se corre (Sol con el 2, La con el 1), espejo de la derecha.
const DEDOS = { d: { C: 1, D: 2, E: 3, F: 4, G: 5, A: 5 }, i: { C: 5, D: 4, E: 3, F: 2, G: 1, A: 1 } };
const CORRIDA = { d: 4, i: 2 };
function nota(l, mano, conLa) {
  const n = { p: l + (mano === 'i' ? 3 : 4), dur: 1, dedo: conLa && l === 'G' ? CORRIDA[mano] : DEDOS[mano][l] };
  if (mano === 'i') n.mano = 'i';
  return n;
}

export const manosDe = (m) => m.manos || ['d', 'i', 'a'];
export function partesDe(id, mano) {
  const m = MODULOS.find((x) => x.id === id);
  if (m && !manosDe(m).includes(mano)) return [];
  return (mano === 'a' ? ['turnos', 'brilla', 'luz'] : ['aprende', 'brilla', 'oido', 'luz']).map((parte) => ({ parte, ico: P[parte][0], nombre: P[parte][1] }));
}

export function pasosDe(id, mano, parte) {
  const leccion = id === 'l11' ? GRAVES : MODULOS.some((m) => m.id === id) && LECCIONES.find((l) => l.id === id);
  if (!leccion || !partesDe(id, mano).some((x) => x.parte === parte)) return [];
  if (parte === 'aprende') {
    if (mano === 'd' || leccion === GRAVES) return leccion.pasos; // los de hoy, mismos ids
    return leccion.pasos.map((s, k) => {
      const conLa = s.notas.some((n) => n.p[0] === 'A');
      const notas = s.notas.map((n) => ({ ...n, ...(DEDOS_NUEVOS[id] ? notaNuevaDe(id, n.p, 'i') : nota(n.p[0], 'i', conLa)) }));
      return { ...s, id: `${id}-i-aprende-${k + 1}`, notas, ...(s.notaNueva && { notaNueva: s.notaNueva.replace(/\d$/, (o) => o - 1) }) };
    });
  }
  return EJ[id][parte].map((txt, k) => {
    const fichas = txt.split(' '), letras = fichas.filter((x) => x !== '_'), conLa = letras.includes('A');
    const notas = [];
    for (const x of fichas) {
      const m = mano === 'a' ? (notas.length % 2 ? 'i' : 'd') : mano;
      if (x === '_') notas[notas.length - 1].sil = 4;
      else notas.push(/\d/.test(x) ? notaNuevaDe(id, x, m) : nota(x, m, conLa));
    }
    return { id: `${id}-${mano}-${parte}-${k + 1}`, tipo: parte === 'luz' ? 'final' : 'trocito', titulo: P[parte][1], notas,
      ...(parte !== 'luz' && { barras: [] }), ...(parte === 'oido' && { oido: true }) };
  });
}
