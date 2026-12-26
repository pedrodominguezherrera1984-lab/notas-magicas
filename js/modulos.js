// Notas Mágicas · los módulos de notas por mano (derecha, izquierda, las dos por turnos). Módulo ES puro.
import { LECCIONES } from './leccion.js';

export const MODULOS = [
  { id: 'l1', nombre: 'Do, Re y Mi', notas: ['C4', 'D4', 'E4'] },
  { id: 'l2', nombre: 'Fa y Sol', notas: ['F4', 'G4'] },
  { id: 'l3', nombre: 'La', notas: ['A4'] },
];
const P = {
  aprende: ['👆', 'Aprende la nota'], turnos: ['🔁', 'Una y luego la otra'], brilla: ['🎯', 'Toca la que brilla'],
  oido: ['👂', 'Repite lo que oyes'], luz: ['💡', 'Con la luz'],
};
// Solo notas ya conocidas en ese módulo. '_' = silencio de 4 pulsos después de la nota anterior.
const EJ = {
  l1: { turnos: ['C C D D E E', 'C D D E E C'], brilla: ['C E D C E D', 'D C E E C D'], oido: ['C D', 'E D', 'C E D'], luz: ['C D E E _ E D C C'] },
  l2: { turnos: ['F F G G F F', 'E F F G G C'], brilla: ['F D G E C F', 'G C F E G D'], oido: ['F E', 'G F', 'E G F'], luz: ['E F G G _ G F E C'] },
  l3: { turnos: ['A A G G A A', 'G A A G C A'], brilla: ['A E G C A F', 'C A D G E A'], oido: ['G A', 'A F', 'C G A'], luz: ['C E G A _ A G E C'] },
};
// Izquierda: Do3 = meñique … Sol3 = pulgar. Con La la mano se corre (Sol con el 2, La con el 1), espejo de la derecha.
const DEDOS = { d: { C: 1, D: 2, E: 3, F: 4, G: 5, A: 5 }, i: { C: 5, D: 4, E: 3, F: 2, G: 1, A: 1 } };
const CORRIDA = { d: 4, i: 2 };
function nota(l, mano, conLa) {
  const n = { p: l + (mano === 'i' ? 3 : 4), dur: 1, dedo: conLa && l === 'G' ? CORRIDA[mano] : DEDOS[mano][l] };
  if (mano === 'i') n.mano = 'i';
  return n;
}

export function partesDe(id, mano) {
  return (mano === 'a' ? ['turnos', 'brilla', 'luz'] : ['aprende', 'brilla', 'oido', 'luz']).map((parte) => ({ parte, ico: P[parte][0], nombre: P[parte][1] }));
}

export function pasosDe(id, mano, parte) {
  const leccion = MODULOS.some((m) => m.id === id) && LECCIONES.find((l) => l.id === id);
  if (!leccion || !partesDe(id, mano).some((x) => x.parte === parte)) return [];
  if (parte === 'aprende') {
    if (mano === 'd') return leccion.pasos; // los de hoy, mismos ids
    return leccion.pasos.map((s, k) => {
      const conLa = s.notas.some((n) => n.p[0] === 'A');
      const notas = s.notas.map((n) => ({ ...n, ...nota(n.p[0], 'i', conLa) }));
      return { ...s, id: `${id}-i-aprende-${k + 1}`, notas, ...(s.notaNueva && { notaNueva: s.notaNueva[0] + 3 }) };
    });
  }
  return EJ[id][parte].map((txt, k) => {
    const fichas = txt.split(' '), letras = fichas.filter((x) => x !== '_'), conLa = letras.includes('A');
    const notas = [];
    for (const x of fichas) {
      if (x === '_') notas[notas.length - 1].sil = 4;
      else notas.push(nota(x, mano === 'a' ? (notas.length % 2 ? 'i' : 'd') : mano, conLa));
    }
    return { id: `${id}-${mano}-${parte}-${k + 1}`, tipo: parte === 'luz' ? 'final' : 'trocito', titulo: P[parte][1], notas,
      ...(parte !== 'luz' && { barras: [] }), ...(parte === 'oido' && { oido: true }) };
  });
}
