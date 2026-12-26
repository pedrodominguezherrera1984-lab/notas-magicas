// Notas Mágicas · notas, canciones y lector de notas escritas.
// Módulo ES puro: sin APIs del navegador (funciona en Node y navegador).

export const COLORES = { C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047', G: '#1e63d6', A: '#8e44ad', B: '#8d5524' };
export const NOMBRES = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const BLANCAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SOSTENIDOS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const RE_P = /^([A-G])([#b]?)(-?\d+)$/;

export const MIDI_MIN = 60; // C4
export const MIDI_MAX = 83; // B5

// 'C4' -> 60. Devuelve null si el texto no es una nota.
export function pAMidi(p) {
  const m = RE_P.exec(String(p));
  if (!m) return null;
  const alt = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + SEMI[m[1]] + alt;
}

// 61 -> 'C#4' (usa sostenidos).
export function midiAP(midi) {
  const n = Math.round(midi);
  return SOSTENIDOS[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
}

// 'F#4' -> 'F'
export function letra(p) {
  return String(p).charAt(0).toUpperCase();
}

function octavaDe(p) {
  const m = RE_P.exec(p);
  return m ? Number(m[3]) : null;
}

function conOctava(p, oct) {
  return p.replace(/-?\d+$/, String(oct));
}

const n = (p, dur, dedo, acorde) => (acorde ? { p, dur, dedo, acorde } : { p, dur, dedo });

// Estrellita (dominio público). Dedos mano derecha: Do1 Re2 Mi3 Fa4 Sol5 La5.
export const CANCIONES = [
  {
    id: 'estrellita',
    nombre: 'Estrellita',
    emoji: '⭐',
    tempo: 72,
    notas: [
      n('C4', 1, 1, 'C'), n('C4', 1, 1), n('G4', 1, 5, 'C'), n('G4', 1, 5),
      n('A4', 1, 5, 'F'), n('A4', 1, 5), n('G4', 2, 5, 'C'),
      n('F4', 1, 4, 'F'), n('F4', 1, 4), n('E4', 1, 3, 'C'), n('E4', 1, 3),
      n('D4', 1, 2, 'G'), n('D4', 1, 2), n('C4', 2, 1, 'C'),
    ],
    conLeccion: true,
  },
];

// Índice de tecla blanca (para la posición de la mano). Alteraciones usan su letra.
function blancaIdx(p) {
  return octavaDe(p) * 7 + BLANCAS.indexOf(letra(p));
}

// Lleva cada nota al rango C4..B5 por octavas y asigna dedos de mano derecha.
export function simplificar(notas) {
  const out = notas.map((x) => {
    let p = x.p;
    let midi = pAMidi(p);
    if (midi == null) return { ...x };
    let oct = octavaDe(p);
    while (midi < MIDI_MIN) { oct++; midi += 12; }
    while (midi > MIDI_MAX) { oct--; midi -= 12; }
    return { ...x, p: conOctava(p, oct) };
  });
  const idx = out.map((x) => blancaIdx(x.p)).filter((v) => Number.isFinite(v));
  if (!idx.length) return out;
  const min = Math.min(...idx);
  const max = Math.max(...idx);
  let mejor = min;
  let mejorCuenta = -1;
  for (let s = min; s <= Math.max(min, max - 4); s++) {
    const cuenta = idx.filter((v) => v >= s && v <= s + 4).length;
    if (cuenta > mejorCuenta) { mejorCuenta = cuenta; mejor = s; }
  }
  for (const x of out) {
    const v = blancaIdx(x.p);
    if (!Number.isFinite(v)) continue;
    x.dedo = v < mejor ? 1 : v > mejor + 4 ? 5 : v - mejor + 1;
  }
  return out;
}

const SOLFEO = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
// Comas, puntos y punto y coma separan igual que un espacio: 'Do, Re, Mi.' y 'Do,Re' sirven.
const RE_TOKEN = /\[([^\]]*)\]|\||-|[^\s|[\]\-,;.]+/g;
const RE_NOTA = /^(do|re|mi|fa|sol|la|si|[a-g])(#|b)?(\d)?('*)$/;

function leerNota(palabra) {
  const t = palabra
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’´`]/g, "'")
    .toLowerCase();
  const m = RE_NOTA.exec(t);
  if (!m) return null;
  const l = SOLFEO[m[1]] || m[1].toUpperCase();
  const oct = m[3] != null ? Number(m[3]) : 4 + m[4].length;
  return l + (m[2] || '') + oct;
}

// Texto escrito por papá -> { notas, desconocidos }
export function parsearNotas(texto) {
  const notas = [];
  const desconocidos = [];
  let acorde = null;
  const s = String(texto ?? '');
  let m;
  RE_TOKEN.lastIndex = 0;
  while ((m = RE_TOKEN.exec(s))) {
    const tok = m[0];
    if (m[1] !== undefined) {
      const a = m[1].trim();
      acorde = a || null;
    } else if (tok === '|') {
      // compás: se ignora
    } else if (tok === '-') {
      if (notas.length) notas[notas.length - 1].dur += 1;
    } else {
      const p = leerNota(tok);
      if (p) {
        const nota = { p, dur: 1, dedo: 1 };
        if (acorde) { nota.acorde = acorde; acorde = null; }
        notas.push(nota);
      } else {
        desconocidos.push(tok);
      }
    }
  }
  return { notas: simplificar(notas), desconocidos };
}

export function nuevaCancion(nombre, texto) {
  const { notas, desconocidos } = parsearNotas(texto);
  return { id: 'papa-' + Date.now(), nombre, emoji: '🎵', tempo: 72, notas, conLeccion: false, desconocidos };
}
