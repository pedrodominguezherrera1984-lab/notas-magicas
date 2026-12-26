// Notas Mágicas · repertorio de canciones (dominio público) partido en pedacitos. Módulo ES puro.
import { CANCIONES, NOMBRES, ponerDedos, pAMidi, midiAP } from './notas.js';

// 'C D G:2 A:.5' -> notas (sin octava = 4; dur en pulsos).
const lee = (txt) => txt.split(' ').map((x) => {
  const [p, d] = x.split(':');
  return { p: /\d$/.test(p) ? p : p + '4', dur: d ? Number(d) : 1, dedo: 1 };
});
const cancion = (id, nombre, emoji, tempo, frases, extra = {}) => {
  const trozos = frases.map(lee);
  return { id, nombre, emoji, tempo, trozos, notas: trozos.flat(), ...extra };
};

const EST = CANCIONES.find((c) => c.id === 'estrellita');

// Cada renglón es un pedacito; el comentario es su letra, sílaba por nota.
// porConfirmar: melodía escrita de memoria, SIN fuente con las notas; hay que oírla antes de publicar.
export const REPERTORIO = [
  // Las notas y dedos de hoy, sin cambios.
  { id: 'estrellita', nombre: 'Estrellita', emoji: '⭐', tempo: EST.tempo, trozos: [EST.notas.slice(0, 7), EST.notas.slice(7)], notas: EST.notas },
  cancion('pollitos', 'Los pollitos', '🐥', 90, [
    'C D E F G:2 G:2', // Los po-lli-tos di-cen
    'A A A A G:2 G:2', // pí-o, pí-o, pí-o
    'F F F F E:2 E:2', // cuan-do tie-nen ham-bre
    'D D D D C:2 C:2', // cuan-do tie-nen frí-o
  ]),
  cancion('navidad', 'Navidad', '🔔', 108, [
    'E E E:2 E E E:2', // Jin-gle bells, jin-gle bells
    'E G C:1.5 D:.5 E:4', // jin-gle all the way
    'F F F:1.5 F:.5 F E E E:.5 E:.5', // oh what fun it is to ride in a
    'G G F D C:4', // one-horse o-pen sleigh
  ]),
  // Tradicional completa; sube hasta Fa5 (no cabe en Do4-Do5 sin deformarla).
  cancion('noche', 'Noche de paz', '🌙', 80, [
    'G:1.5 A:.5 G E:3 G:1.5 A:.5 G E:3', // Si-lent night, ho-ly night (No-che de paz, no-che de a-mor)
    'D5:2 D5 B:3 C5:2 C5 G:3', // all is calm, all is bright
    'A:2 A C5:1.5 B:.5 A G:1.5 A:.5 G E:3 A:2 A C5:1.5 B:.5 A G:1.5 A:.5 G E:3', // round yon vir-gin mo-ther and child, ho-ly in-fant so ten-der and mild
    'D5:2 D5 F5:1.5 D5:.5 B C5:3 E5:3 C5 G E G:1.5 F:.5 D C:3', // sleep in hea-ven-ly peace, sleep in hea-ven-ly peace
  ]),
  // En Fa mayor para que quepa en Do4-Do5: usa Si bemol (tecla negra).
  cancion('cumple', 'Cumpleaños', '🎂', 90, [
    'C:.5 C:.5 D C F E:2', // cum-ple-a-ños fe-liz
    'C:.5 C:.5 D C G F:2', // te de-sea-mos a ti
    'C:.5 C:.5 C5 A F E D:2', // cum-ple-a-ños, que-ri-da
    'Bb:.5 Bb:.5 A F G F:2', // cum-ple-a-ños fe-liz
  ]),
  cancion('arroz', 'Arroz con leche', '🍚', 96, [
    'G E E F G:2', // a-rroz con le-che
    'G A G F E:2', // me quie-ro ca-sar
    'F D D E F E D:2', // con u-na se-ño-ri-ta
    'G F E D C:2', // de San Ni-co-lás
  ], { porConfirmar: true }),
  cancion('cucu', 'Cucú la rana', '🐸', 96, [
    'G E:2 G E:2', // cu-cú, cu-cú
    'F F F F E D:2', // can-ta-ba la ra-na
    'F D:2 F D:2', // cu-cú, cu-cú
    'E E E E D C:2', // de-ba-jo del a-gua
  ], { porConfirmar: true }),
  cancion('alegria', 'Oda a la alegría', '🎻', 100, [
    'E E F G G F E D', // Es-cu-cha her-ma-no la can-
    'C C D E E:1.5 D:.5 D:2', // ción de la_a-le-grí-a
    'E E F G G F E D', // el can-to_a-le-gre del que_es-
    'C C D E D:1.5 C:.5 C:2', // pe-ra_un nue-vo dí-a
  ]),
  cancion('pinpon', 'Pin Pon', '🧸', 96, [
    'G E E F D D D:2', // Pin Pon es un mu-ñe-co
    'C D E F G G G:2', // muy gua-po y de car-tón
    'G E E F D D D:2', // se la-va la ca-ri-ta
    'C E G G E E C:2', // con a-gua y con ja-bón
  ], { porConfirmar: true }),
];

// id o el objeto de la canción (las que escribió papá): sin pedacitos, se cortan de a 6 notas.
function buscar(id) {
  const c = typeof id === 'string' ? REPERTORIO.find((x) => x.id === id) : id;
  if (!c) throw new Error('Canción desconocida: ' + id);
  if (c.trozos) return c;
  const trozos = [];
  for (let i = 0; i < c.notas.length; i += 6) trozos.push(c.notas.slice(i, i + 6));
  return { ...c, trozos };
}

// Izquierda: una octava abajo. En posición Do-Sol: meñique=Do ... pulgar=Sol; si se sale, se calcula en espejo de la derecha.
function izquierda(notas) {
  const bajas = notas.map((x) => ({ ...x, p: midiAP(pAMidi(x.p) - 12).replace('A#', 'Bb'), mano: 'i' }));
  const FIJA = { C3: 5, D3: 4, E3: 3, F3: 2, G3: 1 };
  if (bajas.every((x) => FIJA[x.p])) return bajas.map((x) => ({ ...x, dedo: FIJA[x.p] }));
  const BL = 'CDEFGAB';
  const espejo = ponerDedos(bajas.map((x) => {
    const v = -(Number(x.p.at(-1)) * 7 + BL.indexOf(x.p[0])) + 56;
    return { p: BL[v % 7] + Math.floor(v / 7), dur: x.dur };
  }));
  return bajas.map((x, i) => ({ ...x, dedo: espejo[i].dedo }));
}

// Pedacitos ya puestos en la mano pedida. Las dos: se turnan las frases.
function trozosPara(c, mano) {
  const der = c.id === 'estrellita' ? c.notas : ponerDedos(c.notas.map((x) => ({ ...x })));
  const izq = izquierda(c.notas);
  let k = 0;
  return c.trozos.map((t, i) => {
    const de = k; k += t.length;
    if (mano === 'i') return izq.slice(de, k);
    if (mano === 'a') return i % 2 ? izq.slice(de, k) : der.slice(de, k).map((x) => ({ ...x, mano: 'd' }));
    return der.slice(de, k).map((x) => ({ ...x }));
  });
}

export function cancionPara(id, mano = 'd') {
  const c = buscar(id);
  return { ...c, mano, notas: trozosPara(c, mano).flat() };
}

export function notasNuevas(id, aprendidas = []) {
  const sabe = new Set(aprendidas.map(pAMidi));
  const m = new Set(buscar(id).notas.map((x) => pAMidi(x.p)).filter((x) => !sabe.has(x)));
  return [...m].sort((a, b) => a - b).map((x) => midiAP(x).replace('A#', 'Bb'));
}

const nombre = (p) => NOMBRES[p[0]] + (p[1] === 'b' ? '♭' : p[1] === '#' ? '♯' : '');

export function partesCancion(id, aprendidas = []) {
  const nuevas = notasNuevas(id, aprendidas);
  const p = (parte, ico, n) => ({ parte, ico, nombre: n });
  return [
    p('principio', '▶', 'Desde el principio'),
    ...(nuevas.length ? [p('nueva', '👆', nuevas.length > 1 ? 'Notas nuevas' : `Nota nueva: ${nombre(nuevas[0])}`)] : []),
    ...buscar(id).trozos.map((_, i) => p('p' + (i + 1), String(i + 1), 'Pedacito ' + (i + 1))),
    p('juntar', '🔗', 'Juntar los pedacitos'),
    p('completa', '🎶', 'Canción completa'),
  ];
}

// aprendidas solo cambia la parte 'nueva' (por defecto, lo de la primera lección).
export function pasosDeCancion(id, mano, parte, aprendidas = ['C4', 'D4', 'E4']) {
  const c = buscar(id), trozos = trozosPara(c, mano), base = `c-${c.id}-${mano}-`;
  const paso = (suf, tipo, titulo, notas) => ({ id: base + suf, tipo, titulo, notas: notas.map((x) => ({ ...x })), barras: [] });
  if (parte === 'principio') {
    return partesCancion(c, aprendidas).slice(1).flatMap((x) => pasosDeCancion(c, mano, x.parte, aprendidas));
  }
  if (parte === 'nueva') {
    const todas = trozos.flat();
    return notasNuevas(c, aprendidas).map((p, i) => {
      const x = todas[c.notas.findIndex((n) => pAMidi(n.p) === pAMidi(p))]; // la misma nota, en su sitio (la izquierda ya viene una octava abajo)
      return { ...paso(i ? `nueva-${i + 1}` : 'nueva', 'nota', `La nota ${nombre(p)}`, [x, x, x].map((n) => ({ ...n, dur: 1 }))), notaNueva: x.p };
    });
  }
  if (parte === 'completa') return [paso('completa', 'final', 'Canción completa', trozos.flat())];
  if (parte === 'juntar') {
    const pares = [];
    for (let i = 0; i < trozos.length && trozos.length > 2; i += 2) pares.push(trozos.slice(i, i + 2).flat());
    return [...pares, trozos.flat()].map((ns, i, a) => paso(i < a.length - 1 ? `juntar-${i + 1}` : 'juntar', 'trocito', 'Juntar los pedacitos', ns));
  }
  const k = Number(parte.slice(1)) - 1;
  if (!trozos[k]) throw new Error('Parte desconocida: ' + parte);
  return [paso(parte, 'trocito', 'Pedacito ' + (k + 1), trozos[k])];
}
