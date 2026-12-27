// Notas Mágicas · importa la melodía de un MIDI o un MusicXML. Módulo ES puro (sin DOM ni librerías).
import { simplificar, midiAP } from './notas.js';

const TOPE = 200;
const MAX_BYTES = 5e6;
const cuarto = (x) => Math.round(x * 4) / 4;

// eventos: [{ t, fin, midi }] en pulsos -> { cancion, avisos }
function armar(eventos, tempo, nombre, avisos) {
  eventos.sort((a, b) => a.t - b.t || b.midi - a.midi);
  const solas = [];
  for (const e of eventos) {
    const u = solas[solas.length - 1];
    if (!u || e.t - u.t > 0.1) solas.push(e); // juntas = acorde: queda la más aguda (va primero)
    else if (e.midi > u.midi) solas[solas.length - 1] = { ...e, t: u.t };
  }
  if (!solas.length) throw new Error('El archivo no tiene notas para tocar.');
  if (solas.length > TOPE) avisos.push(`La canción es larga: se dejaron las primeras ${TOPE} notas.`);
  const notas = solas.slice(0, TOPE).map((e, i) => {
    const sig = solas[i + 1] ? solas[i + 1].t : e.fin;
    const dur = Math.min(8, Math.max(0.25, cuarto(Math.min(e.fin, sig) - e.t)));
    const sil = Math.min(4, cuarto(sig - e.t - dur));
    return { p: midiAP(e.midi), dur, dedo: 1, ...(sil >= 0.25 ? { sil } : {}) };
  });
  if (solas.slice(0, TOPE).some((e) => e.midi < 60 || e.midi > 83)) avisos.push('Algunas notas se movieron de octava para caber entre Do4 y Si5.');
  return {
    cancion: {
      id: 'papa-' + Date.now(),
      nombre: String(nombre || '').replace(/\.(mid|midi|xml|musicxml)$/i, '').trim() || 'Canción',
      emoji: '🎵',
      tempo: Math.min(200, Math.max(40, Math.round(tempo) || 72)),
      notas: simplificar(notas),
      conLeccion: false,
    },
    avisos,
  };
}

export function importarMIDI(bytes, nombre) {
  const b = bytes;
  const mal = () => { throw new Error('El archivo MIDI está dañado o incompleto.'); };
  if (!b || !b.length) throw new Error('El archivo está vacío.');
  if (b.length > MAX_BYTES) throw new Error('El archivo es demasiado grande.');
  let i = 0;
  const byte = () => (i < b.length ? b[i++] : mal());
  const num = (n) => { let v = 0; while (n--) v = v * 256 + byte(); return v; };
  const vlq = () => { let v = 0; for (let k = 0; k < 4; k++) { const x = byte(); v = v * 128 + (x & 127); if (x < 128) return v; } return mal(); };
  if (num(4) !== 0x4d546864) throw new Error('El archivo no es un MIDI.');
  const largo = num(4);
  if (largo < 6) mal();
  num(2);
  const pistas = num(2), div = num(2);
  if (!div || div & 0x8000) throw new Error('Este tipo de archivo MIDI no se admite.');
  i = 8 + largo;

  const voces = new Map(); // pista-canal -> eventos
  let tempo = 0;
  for (let k = 0; k < pistas; ) {
    const tipo = num(4), len = num(4), fin = i + len;
    if (fin > b.length) mal();
    if (tipo !== 0x4d54726b) { i = fin; continue; }
    let t = 0, estado = 0;
    const abiertas = new Map();
    while (i < fin) {
      t += vlq() / div;
      let s = byte();
      if (s === 0xff) {
        const meta = byte(), n = vlq(), sig = i + n;
        if (meta === 0x51 && n === 3 && !tempo) { const us = num(3); if (us) tempo = 6e7 / us; }
        i = sig;
      } else if (s === 0xf0 || s === 0xf7) {
        const n = vlq(); i += n;
      } else {
        if (s & 0x80) estado = s; else { s = estado; i--; }
        if (s < 0x80 || s >= 0xf0) mal();
        const tipoEv = s & 0xf0, canal = s & 15;
        const d1 = byte(), d2 = tipoEv === 0xc0 || tipoEv === 0xd0 ? 0 : byte();
        if ((tipoEv !== 0x90 && tipoEv !== 0x80) || canal === 9) continue; // canal 10 = percusión
        const llave = canal * 128 + d1;
        const ab = abiertas.get(llave);
        if (ab) { ab.fin = t; abiertas.delete(llave); }
        if (tipoEv === 0x90 && d2) {
          const e = { t, fin: t + 1, midi: d1 & 127 };
          abiertas.set(llave, e);
          const v = `${k}-${canal}`;
          if (!voces.has(v)) voces.set(v, []);
          voces.get(v).push(e);
        }
      }
    }
    if (i !== fin) mal();
    k++;
  }
  // Principal: la más aguda entre las que tienen al menos la cuarta parte de notas que la mayor.
  const lista = [...voces.values()];
  const max = lista.reduce((m, v) => Math.max(m, v.length), 0);
  const media = (v) => v.reduce((a, e) => a + e.midi, 0) / v.length;
  const melodia = lista.filter((v) => v.length >= max / 4).sort((x, y) => media(y) - media(x))[0] || [];
  return armar(melodia, tempo, nombre, lista.length > 1 ? ['Se tomó solo la melodía; las otras partes se dejaron por fuera.'] : []);
}

// Mini lector XML: árbol de { tag, attr, hijos, texto }.
function leerXML(texto) {
  const mal = () => { throw new Error('El archivo MusicXML está dañado o incompleto.'); };
  const raiz = { tag: '', attr: '', hijos: [], texto: '' };
  const pila = [raiz];
  let i = 0;
  while (i < texto.length) {
    const a = texto.indexOf('<', i);
    pila[pila.length - 1].texto += texto.slice(i, a < 0 ? texto.length : a);
    if (a < 0) break;
    const cierre = texto.startsWith('<!--', a) ? '-->' : texto.startsWith('<![CDATA[', a) ? ']]>' : '>';
    const z = texto.indexOf(cierre, a);
    if (z < 0) mal();
    i = z + cierre.length;
    const c = texto.slice(a + 1, z);
    if (c[0] === '!' || c[0] === '?') continue;
    if (c[0] === '/') {
      if (pila.length < 2 || pila.pop().tag !== c.slice(1).trim()) mal();
      continue;
    }
    const tag = /^[^\s/]*/.exec(c)[0];
    const nodo = { tag, attr: c.slice(tag.length), hijos: [], texto: '' };
    pila[pila.length - 1].hijos.push(nodo);
    if (!c.endsWith('/')) pila.push(nodo);
    if (pila.length > 100) mal();
  }
  if (pila.length !== 1) mal();
  return raiz;
}

const hijo = (n, tag) => n && n.hijos.find((h) => h.tag === tag);
const val = (n, tag) => (hijo(n, tag)?.texto || '').trim();
const atributo = (n, a) => new RegExp(`\\b${a}\\s*=\\s*["']([^"']*)["']`).exec(n.attr)?.[1];
const entidades = (s) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => {
  if (e[0] !== '#') return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
  const c = Number('0' + e.slice(1));
  return c <= 0x10ffff ? String.fromCodePoint(c) : m;
});
const PASOS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function importarMusicXML(texto, nombre) {
  const s = String(texto ?? '');
  if (!s.trim()) throw new Error('El archivo está vacío.');
  if (s.startsWith('PK')) throw new Error('El MusicXML comprimido (.mxl) no se admite. Guárdalo como .musicxml sin comprimir.');
  if (s.length > MAX_BYTES) throw new Error('El archivo es demasiado grande.');
  const raiz = leerXML(s);
  const score = hijo(raiz, 'score-partwise');
  if (!score) throw new Error('El archivo no es un MusicXML que se pueda leer.');

  const partes = score.hijos.filter((h) => h.tag === 'part');
  const avisos = [];
  let tempo = 0, parte = [];
  for (const p of partes) {
    let div = 1, base = 0;
    const eventos = [], ligadas = new Map();
    let voz = null;
    for (const compas of p.hijos.filter((h) => h.tag === 'measure')) {
      let pos = base, inicio = base, fin = base;
      for (const x of compas.hijos) {
        const n = Number(val(x, 'duration')), d = (Number.isFinite(n) && n > 0 ? n : 0) / div;
        if (x.tag === 'attributes') div = Number(val(x, 'divisions')) > 0 ? Number(val(x, 'divisions')) : div;
        else if (x.tag === 'direction' || x.tag === 'sound') {
          const so = x.tag === 'sound' ? x : hijo(x, 'sound');
          if (so && !tempo) tempo = Number(atributo(so, 'tempo')) || 0;
        } else if (x.tag === 'backup') pos -= d;
        else if (x.tag === 'forward') pos += d;
        else if (x.tag === 'note' && !hijo(x, 'grace') && !hijo(x, 'cue')) {
          if (hijo(x, 'chord')) pos = inicio; else inicio = pos;
          pos += d;
          const alt = hijo(x, 'pitch');
          if (!alt) continue;
          const paso = PASOS[val(alt, 'step')], oct = Number(val(alt, 'octave') || NaN);
          const midi = (oct + 1) * 12 + paso + Math.round(Number(val(alt, 'alter')) || 0);
          if (!(midi >= 0 && midi < 128)) throw new Error('El archivo MusicXML está dañado: tiene una nota que no se entiende.');
          const v = val(x, 'voice') || '1';
          voz ??= v; // voz principal: la de la primera nota
          if (v !== voz) continue;
          const tipos = x.hijos.filter((h) => h.tag === 'tie').map((h) => atributo(h, 'type'));
          let e = tipos.includes('stop') ? ligadas.get(midi) : null;
          if (e) e.fin = inicio + d;
          else eventos.push((e = { t: inicio, fin: inicio + d, midi }));
          if (tipos.includes('start')) ligadas.set(midi, e); else ligadas.delete(midi);
        }
        fin = Math.max(fin, pos);
      }
      base = fin;
      if (compas.hijos.some((x) => x.tag === 'barline' && hijo(x, 'repeat')) && !avisos.length) avisos.push('Las repeticiones de la partitura no se repiten.');
    }
    if (eventos.length) { parte = eventos; break; } // parte principal: la primera con notas
  }
  if (partes.length > 1) avisos.push('Se tomó solo la melodía; las otras partes se dejaron por fuera.');
  const titulo = val(hijo(score, 'work'), 'work-title') || val(score, 'movement-title');
  return armar(parte, tempo, nombre || entidades(titulo), avisos);
}
