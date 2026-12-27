// Notas Mágicas · repertorio de canciones (dominio público) partido en pedacitos. Módulo ES puro.
import { CANCIONES, NOMBRES, ponerDedos, pAMidi } from './notas.js';
import { bola } from './colores.js';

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
    'E E F G G F E D C C D E E:1.5 D:.5 D:2', // Es-cu-cha her-ma-no la can-ción de la_a-le-grí-a
    'E E F G G F E D C C D E D:1.5 C:.5 C:2', // el can-to_a-le-gre del que_es-pe-ra_un nue-vo dí-a
    'D D E C D E:.5 F:.5 E C D E:.5 F:.5 E D C D G:2', // la parte del medio
    'E E F G G F E D C C D E D:1.5 C:.5 C:2', // vuelta: el can-to_a-le-gre…
  ]),
  cancion('pinpon', 'Pin Pon', '🧸', 96, [
    'G E E F D D D:2', // Pin Pon es un mu-ñe-co
    'C D E F G G G:2', // muy gua-po y de car-tón
    'G E E F D D D:2', // se la-va la ca-ri-ta
    'C E G G E E C:2', // con a-gua y con ja-bón
  ], { porConfirmar: true }),
  cancion('mary', 'Mary had a little lamb', '🐑', 90, [
    'E D C D E E E:2', // Ma-ry had a lit-tle lamb
    'D D D:2 E G G:2', // lit-tle lamb, lit-tle lamb
    'E D C D E E E E', // Ma-ry had a lit-tle lamb, its
    'D D E D C:2 C:2', // fleece was white as snow
  ]),
  // A, B y la primera frase de A para cerrar. Teclas negras: Mi bemol (Eb5) y Sol sostenido (G#4).
  cancion('elisa', 'Para Elisa', '🎹', 72, [
    'E5:.5 Eb5:.5 E5:.5 Eb5:.5 E5:.5 B:.5 D5:.5 C5:.5 A:1.5 C:.5 E:.5 A:.5 B:1.5 E:.5 G#:.5 B:.5 C5:1.5',
    'E:.5 E5:.5 Eb5:.5 E5:.5 Eb5:.5 E5:.5 B:.5 D5:.5 C5:.5 A:1.5 C:.5 E:.5 A:.5 B:1.5 E:.5 C5:.5 B:.5 A:1.5',
    'B:.5 C5:.5 D5:.5 E5:1.5 G:.5 F5:.5 E5:.5 D5:1.5 F:.5 E5:.5 D5:.5 C5:1.5 E:.5 D5:.5 C5:.5 B:1.5 E:.5 E5:.5 E:.5 E5:.5',
    'E5:.5 Eb5:.5 E5:.5 Eb5:.5 E5:.5 B:.5 D5:.5 C5:.5 A:1.5',
  ]),
];

// ---------- la izquierda como la profesora: una nota que acompaña y se deja abajo ----------
// Por pedacito: 'nota:desde qué nota de la melodía' (0 = la primera). Bajos de los acordes de siempre de cada canción.
const BAJOS = {
  estrellita: ['C3:0 F3:4 C3:6', 'F3:0 C3:2 G3:4 C3:6'],
  pollitos: ['C3:0', 'F3:0 C3:4', 'F3:0 C3:4', 'G3:0 C3:4'],
  navidad: ['C3:0', 'C3:0', 'F3:0 C3:5', 'G3:0 C3:4'],
  noche: ['C3:0', 'G3:0 C3:3', 'F3:0 C3:5 F3:9 C3:14', 'G3:0 C3:5 G3:10 C3:13'],
  cumple: ['F3:2 C3:5', 'C3:2 F3:5', 'F3:2 Bb3:5', 'F3:2 C3:4 F3:5'],
  arroz: ['C3:0', 'G3:0 C3:4', 'G3:0', 'G3:0 C3:4'],
  cucu: ['C3:0', 'F3:0 G3:5', 'G3:0', 'C3:0 G3:4 C3:5'],
  alegria: ['C3:0 G3:13', 'C3:0 G3:12 C3:14', 'G3:0 C3:14 G3:16', 'C3:0 G3:12 C3:14'],
  pinpon: ['C3:0 G3:4', 'C3:0 G3:4', 'C3:0 G3:4', 'C3:0'],
  mary: ['C3:0', 'G3:0 C3:3', 'C3:0', 'G3:0 C3:4'],
  elisa: ['A2:8 E3:12 A2:16', 'A2:9 E3:13 A2:17', 'C3:3 G3:7 A2:11 E3:15', 'A2:8'],
};
const DEDO_BAJO = { C3: 5, F3: 2, G3: 1, Bb3: 1 }, DEDO_ELISA = { A2: 5, C3: 4, E3: 2, G3: 1 };
// Sin bajos escritos: por pedacito, de Do, Sol o Fa, el del acorde que más notas suyas trae.
function bajoSolo(t) {
  const cuenta = (tr) => t.reduce((s, x) => s + (tr.includes(x.p[0]) ? x.dur || 1 : 0), 0);
  return ['CEG', 'GBD', 'FAC'].map((tr) => [cuenta(tr), tr[0] + '3']).sort((a, b) => b[0] - a[0])[0][1] + ':0';
}
// Cada bajo dura hasta el siguiente o hasta el final del pedacito.
function bajosDe(c, k) {
  const largo = c.trozos[k].length, dedos = c.id === 'elisa' ? DEDO_ELISA : DEDO_BAJO;
  const lista = (BAJOS[c.id]?.[k] || bajoSolo(c.trozos[k])).split(' ').map((x) => { const [p, en] = x.split(':'); return { p, en: Number(en) }; });
  return lista.map((b, i) => ({ ...b, dedo: dedos[b.p], hasta: (lista[i + 1]?.en ?? largo) - 1 }));
}
// ks: pedacitos seguidos. Devuelve lo que se ve (melodía e izquierda) y lo que se toca, en orden.
function conBajos(c, mano, ks) {
  const der = trozosPara(c, 'd'), mel = [], izq = [], notas = [];
  for (const k of ks) {
    izq.push(...bajosDe(c, k).map((b) => ({ ...b, en: b.en + mel.length, hasta: b.hasta + mel.length })));
    mel.push(...der[k].map((x) => ({ ...x, mano: 'd' })));
  }
  const bajo = (iz) => ({ p: izq[iz].p, dedo: izq[iz].dedo, mano: 'i', iz, dur: mel.slice(izq[iz].en, izq[iz].hasta + 1).reduce((s, x) => s + (x.dur || 1), 0) });
  if (mano === 'i') notas.push(...izq.map((_, iz) => bajo(iz)));
  else mel.forEach((x, me) => { const iz = izq.findIndex((b) => b.en === me); if (iz >= 0) notas.push(bajo(iz)); notas.push({ ...x, me }); });
  return { notas, acompana: { mel, izq, mano } };
}
const todosLos = (c) => c.trozos.map((_, k) => k);
const bajosDistintos = (c) => [...new Set(todosLos(c).flatMap((k) => bajosDe(c, k).map((b) => b.p)))];

// id o el objeto de la canción (las que escribió papá): sin pedacitos, se cortan de a 6 notas.
function buscar(id) {
  const c = typeof id === 'string' ? REPERTORIO.find((x) => x.id === id) : id;
  if (!c) throw new Error('Canción desconocida: ' + id);
  if (c.trozos) return c;
  const trozos = [];
  for (let i = 0; i < c.notas.length; i += 6) trozos.push(c.notas.slice(i, i + 6));
  return { ...c, trozos };
}

// Una tecla negra pegada a su blanca (Mi♭-Mi) se toca con el dedo de al lado, no con el mismo.
function vecinas(ns, paso) {
  ns.forEach((n, i) => {
    if (n.p[1] !== 'b') return;
    const b = [ns[i - 1], ns[i + 1]].find((v) => v && v.p === n.p[0] + n.p.at(-1));
    if (b && b.dedo + paso >= 1 && b.dedo + paso <= 5) n.dedo = b.dedo + paso;
  });
  return ns;
}

// Pedacitos de la melodía con los dedos de la derecha.
function trozosPara(c) {
  const der = c.id === 'estrellita' ? c.notas : vecinas(ponerDedos(c.notas.map((x) => ({ ...x }))), -1);
  let k = 0;
  return c.trozos.map((t) => {
    const de = k; k += t.length;
    return der.slice(de, k).map((x) => ({ ...x }));
  });
}

export function cancionPara(id, mano = 'd') {
  const c = buscar(id);
  return { ...c, mano, ...(mano === 'd' ? { notas: trozosPara(c).flat() } : conBajos(c, mano, todosLos(c))) };
}

export function notasNuevas(id, aprendidas = []) {
  const sabe = new Set(aprendidas.map(pAMidi));
  const m = new Map(buscar(id).notas.map((x) => [pAMidi(x.p), x.p])); // como está escrita (Mi♭, no Re♯)
  return [...m].filter(([x]) => !sabe.has(x)).sort(([a], [b]) => a - b).map(([, p]) => p);
}

const nombre = (p) => NOMBRES[p[0]] + (p[1] === 'b' ? '♭' : p[1] === '#' ? '♯' : '');

export function partesCancion(id, aprendidas = [], mano = 'd') {
  const nuevas = notasNuevas(id, aprendidas);
  const p = (parte, ico, n) => ({ parte, ico, nombre: n });
  if (mano !== 'd') { // como la maqueta: cada nota que acompaña, los pedacitos con sus bolitas y la canción completa
    const c = buscar(id);
    return [
      p('principio', '▶', 'Desde el principio'),
      ...bajosDistintos(c).map((b, i) => ({ ...p('n' + (i + 1), bola(b), `${nombre(b)} acompaña`) })),
      ...c.trozos.map((_, k) => ({ ...p('p' + (k + 1), String(k + 1), 'Pedacito ' + (k + 1)), bajos: bajosDe(c, k).map((b) => b.p) })),
      p('completa', '🎶', 'Canción completa'),
    ];
  }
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
  const c = buscar(id), trozos = trozosPara(c), base = `c-${c.id}-${mano}-`;
  const paso = (suf, tipo, titulo, notas) => ({ id: base + suf, tipo, titulo, notas: notas.map((x) => ({ ...x })), barras: [] });
  if (parte === 'principio') {
    const nuevas = mano === 'a' ? pasosDeCancion(c, 'a', 'nueva', aprendidas) : []; // con las dos, primero las notas de la derecha que falten
    return nuevas.concat(partesCancion(c, aprendidas, mano).slice(1).flatMap((x) => pasosDeCancion(c, mano, x.parte, aprendidas)));
  }
  if (parte === 'nueva') {
    const todas = trozos.flat();
    return notasNuevas(c, aprendidas).map((p, i) => {
      const x = todas[c.notas.findIndex((n) => pAMidi(n.p) === pAMidi(p))]; // la misma nota, en su sitio (la izquierda ya viene una octava abajo)
      return { ...paso(i ? `nueva-${i + 1}` : 'nueva', 'nota', `La nota ${nombre(p)}`, [x, x, x].map((n) => ({ ...n, dur: 1 }))), notaNueva: x.p };
    });
  }
  if (mano !== 'd') {
    if (/^n\d$/.test(parte)) {
      const p = bajosDistintos(c)[Number(parte.slice(1)) - 1];
      if (!p) throw new Error('Parte desconocida: ' + parte);
      const k = c.trozos.findIndex((_, i) => bajosDe(c, i).some((b) => b.p === p)), { acompana } = conBajos(c, 'i', [k]), iz = acompana.izq.findIndex((b) => b.p === p);
      const una = { p, dur: 1, dedo: acompana.izq[iz].dedo, mano: 'i' };
      return [{ ...paso(parte, 'nota', `${nombre(p)} acompaña`, [una, una, una]), notaNueva: p, guia: { ...acompana, iz } }];
    }
    const k = Number(parte.slice(1)) - 1, toda = parte === 'completa';
    if (!toda && !trozos[k]) throw new Error('Parte desconocida: ' + parte);
    const { notas, acompana } = conBajos(c, mano, toda ? todosLos(c) : [k]);
    return [{ ...paso(parte, 'trocito', toda ? 'Canción completa' : 'Pedacito ' + (k + 1), notas), acompana }];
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
