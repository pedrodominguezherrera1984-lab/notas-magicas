// Notas Mágicas · «Agregar canción» y «Revisa antes de guardar» (pantallas 22 y 23): vistas, lectura del archivo y texto para corregir.
import { esc, pent, previa } from './ui.js';
import { bola } from './colores.js';
import { leerHoja } from './leer-hoja.js';
import { parsearNotas, simplificar, letra, NOMBRES } from './notas.js';
import { importarMIDI, importarMusicXML } from './importar.js';
import { transcribirSinCongelar } from './transcribir.js';

export const MAX_ARCHIVO = 10e6, MAX_SEGUNDOS = 180;
const TOPE_NOTAS = 200;

const barra = (accion, titulo) => `<div class="barra-sup"><button class="redondo" data-accion="${accion}" aria-label="volver">←</button><h1 class="titulo">${titulo}</h1><span class="hueco"></span></div>`;
const texto = (ico, t, sub) => `<span class="p-ico" aria-hidden="true">${ico}</span><span class="p-txt"><b>${t}</b><small>${sub}</small></span>`;
const archivo = (tipo, accept, ico, t, sub, c = '') => `<label class="parte ${c}">${texto(ico, t, sub)}<input type="file" class="oculto" data-archivo="${tipo}"${accept ? ` accept="${accept}"` : ''}></label>`;

export function vistaAgregar({ aviso = '', leyendo = false } = {}) {
  return `<section class="vista v-agregar">${barra('ir-canciones', 'Agregar canción')}${leyendo ? '<p class="duda" role="status">⏳ Leyendo el archivo… puede tardar un poco.</p>' : ''}${aviso ? `<p class="duda" role="alert">⚠️ ${esc(aviso)}</p>` : ''}<div class="vias">
  <button class="parte" data-accion="via-escribir">${texto('✍️', 'Escribir las notas', 'Do Re Mi o C D E')}</button>
  ${archivo('hoja', 'image/*', '📄', 'Foto de la hoja de la profe', 'La app lee los puntos y las letras')}
  ${archivo('foto', 'image/*', '🎼', 'Foto de una partitura', 'Pentagrama impreso')}
  ${archivo('archivo', '', '📁', 'Subir un archivo', 'MIDI o MusicXML')}
  ${archivo('audio', 'audio/*,video/*', '🎬', 'Desde un video o audio', 'Una sola melodía; puede fallar', 'prueba')}</div></section>`;
}

const laFoto = (url) => `<div class="foto"><img src="${esc(url)}" alt="Foto de la hoja"><small>Foto de la hoja</small></div>`;
const laFotoGrande = (url, grande) => `<button class="foto${grande ? ' grande' : ''}" data-accion="hoja-foto" aria-label="${grande ? 'achicar' : 'ampliar'} la foto"><img src="${esc(url)}" alt="Foto de la hoja"><small>${grande ? 'Toca para volver' : '🔍 Toca para ampliar'}</small></button>`;
const campoNombre = (nombre) => `<label>Nombre<input id="papa-nombre" data-campo="nombre" maxlength="40" value="${esc(nombre)}" placeholder="Mi canción" autocomplete="off"></label>`;

// La foto al lado del campo para escribir mirándola.
export function vistaFoto({ foto, nombre, texto: t, sinLeer = false }) {
  return `<section class="vista v-agregar v-revisa">${barra('volver-agregar', 'Escribe las notas')}<div class="revisa con-foto">${laFoto(foto)}<div class="rev-der"><div class="rev-cuerpo">
  <p class="duda">${sinLeer ? 'No pude leer esta hoja: escribe las notas mirándola, o toma otra foto de frente y con buena luz.' : 'La app todavía no lee la foto sola: escribe las notas mirándola.'}</p>${campoNombre(nombre)}
  <label>Notas<textarea id="papa-texto" data-campo="texto" rows="3" placeholder="Do Do Sol Sol La La Sol-" autocomplete="off" spellcheck="false">${esc(t)}</textarea></label>
  <div id="papa-previa" class="previa">${previa(t, parsearNotas(t))}</div></div>
  <div class="fila"><button class="btn btn-rosa" data-accion="revisar-escrito">Revisar ▶</button></div></div></div></section>`;
}

// Lo leído en la hoja -> notas para revisar. Letra sin raya: la del centro (no se supone otra cosa). Las letras a mano llevan «?».
export function notasDeHoja(filas) {
  return filas.flatMap((fila, f) => fila.map((c) => ({ p: c.l + (c.arriba ? '5' : '4'), dur: 1, f, ...(c.punto ? {} : { duda: true }) })));
}
export const leerFoto = ({ data, w, h }) => notasDeHoja(leerHoja(data, w, h));

// Los píxeles de la foto, reducida: el lado corto queda en 924 puntos.
export async function pixelesDe(url) {
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error('foto dañada')); img.src = url; });
  const k = Math.min(1, 924 / Math.min(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  return { data: g.getImageData(0, 0, w, h).data, w, h };
}

const fila12 = (oct) => ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((l) => `<button class="n" data-accion="hoja-pone" data-p="${l}${oct}" aria-label="${NOMBRES[l]} ${oct}">${bola(l + oct)}</button>`).join('');

// La pantalla de revisar lo que se leyó (maqueta leer-foto): renglón por renglón, como la hoja.
export function vistaHoja({ foto, grande = false, nombre = '', notas, sel = -1, sonando = false, noGuarda = false }) {
  const filas = [];
  notas.forEach((n, i) => {
    (filas[n.f] ||= []).push(`<button class="n${n.duda ? ' ojo' : ''}${i === sel ? ' sel' : ''}" data-accion="hoja-nota" data-i="${i}" aria-label="nota ${i + 1}: ${NOMBRES[letra(n.p)]}${n.duda ? ', por revisar' : ''}">${bola(n.p)}</button>`);
  });
  const dudas = notas.filter((n) => n.duda).length;
  const n = notas[sel], negra = n && /^[CDFGA]/.test(n.p);
  const elige = n && `<div class="elige"><b>Nota ${sel + 1}: ${bola(n.p)} Toca la correcta</b><div class="fil">${fila12(4)}</div><div class="fil">${fila12(5)}</div><div class="fila"><button class="btn" data-accion="hoja-negra"${negra ? '' : ' disabled'}>♯ Negra</button><button class="btn" data-accion="hoja-mas">＋ Falta una</button><button class="btn" data-accion="hoja-quita">🗑 Quitar</button><button class="btn btn-rosa" data-accion="hoja-nota" data-i="${sel}">✓ Listo</button></div></div>`;
  const aviso = `Compara cada renglón con la foto: puede faltar o sobrar alguna. ${dudas > 1 ? `Las ${dudas} con «?» son las más dudosas. ` : dudas ? 'La del «?» es la más dudosa. ' : ''}Toca cualquiera para cambiarla.`;
  return `<section class="vista v-agregar v-revisa v-hoja">${barra('volver-agregar', 'Revisa antes de guardar')}<div class="revisa con-foto">${laFotoGrande(foto, grande)}<div class="rev-der"><div class="rev-cuerpo">
  <h2>Esto fue lo que leí <small>(${notas.length} notas)</small></h2>${campoNombre(nombre)}${elige || `<p class="duda">${aviso}</p>`}${filas.filter(Boolean).map((f) => `<div class="fil">${f.join('')}</div>`).join('')}</div>
  ${noGuarda ? '<p class="duda mal" role="alert">⚠️ No se pudo guardar en este aparato. La canción NO quedó guardada: libera espacio o sal del modo privado y toca otra vez.</p>' : ''}
  <div class="fila"><button class="btn" data-accion="oir-nueva">${sonando ? '⏹ Parar' : '🔊 Oírla'}</button><button class="btn btn-rosa" data-accion="guardar-nueva"${notas.length ? '' : ' disabled'}>💾 Guardar canción</button></div></div></div></section>`;
}

export function vistaRevisa({ foto = '', nombre = '', notas, avisos = [], sonando = false, noGuarda = false }) {
  const filas = [];
  for (let i = 0; i < notas.length; i += 8) filas.push(`<div class="lec-p">${pent(notas.slice(i, i + 8).map((n) => ({ p: n.p, dur: n.dur, st: '' })), { color: true, animar: false, x0: 110 })}</div>`);
  return `<section class="vista v-agregar v-revisa">${barra('volver-agregar', 'Revisa antes de guardar')}<div class="revisa${foto ? ' con-foto' : ''}">${foto ? laFoto(foto) : ''}<div class="rev-der"><div class="rev-cuerpo">
  <h2>Esto fue lo que leí <small>(${notas.length} notas)</small></h2>${campoNombre(nombre)}${avisos.map((a) => `<p class="duda">${esc(a)}</p>`).join('')}${filas.join('')}</div>
  ${noGuarda ? '<p class="duda mal" role="alert">⚠️ No se pudo guardar en este aparato. La canción NO quedó guardada: libera espacio o sal del modo privado y toca otra vez.</p>' : ''}
  <div class="fila"><button class="btn" data-accion="oir-nueva">${sonando ? '⏹ Parar' : '🔊 Oírla'}</button><button class="btn" data-accion="corregir-nueva">✏️ Corregir</button><button class="btn btn-rosa" data-accion="guardar-nueva">💾 Guardar canción</button></div></div></div></section>`;
}

// Notas -> lo que se escribe en el campo («Do Re Mi- Fa#»). Las fracciones no caben en el texto: ver conservarDuraciones.
export function textoDeNotas(notas) {
  return notas.map((n) => {
    const oct = n.p.slice(-1);
    return `${n.acorde ? `[${n.acorde}] ` : ''}${NOMBRES[letra(n.p)]}${n.p.slice(1, -1)}${oct === '4' ? '' : oct}${'-'.repeat(Math.max(1, Math.round(n.dur || 1)) - 1)}`;
  }).join(' ');
}

// Tras corregir: las notas que no se tocaron vuelven a tener su duración y silencio exactos.
export function conservarDuraciones(nuevas, antes) {
  if (!antes) return nuevas;
  const dura = (n) => Math.max(1, Math.round(n.dur || 1));
  const igual = (n, a) => !!a && n.p === a.p && n.dur === dura(a);
  const exacta = (n, a) => ({ ...n, dur: a.dur, ...(a.sil ? { sil: a.sil } : {}) });
  if (nuevas.length === antes.length) return nuevas.map((n, i) => (n.dur === dura(antes[i]) ? exacta(n, antes[i]) : n)); // cambió solo el tono
  let ini = 0;
  while (ini < nuevas.length && igual(nuevas[ini], antes[ini])) ini++;
  const corre = antes.length - nuevas.length; // se quitaron o añadieron notas: se casan las del principio y las del final
  return nuevas.map((n, i) => (i < ini ? exacta(n, antes[i]) : igual(n, antes[i + corre]) ? exacta(n, antes[i + corre]) : n));
}

async function decodificarAudio(buf) {
  const C = globalThis.AudioContext || globalThis.webkitAudioContext;
  const ctx = new C();
  try { return await ctx.decodeAudioData(buf); } finally { ctx.close?.(); }
}

function mono(audio) {
  const m = new Float32Array(audio.length), n = audio.numberOfChannels;
  for (let c = 0; c < n; c++) audio.getChannelData(c).forEach((v, i) => { m[i] += v / n; });
  return m;
}

// Segundos según los metadatos; null si el aparato no los da (o fuera del navegador).
function duracionDe(file) {
  if (typeof Audio === 'undefined') return Promise.resolve(null);
  return new Promise((ok) => {
    const url = URL.createObjectURL(file), a = new Audio();
    const fin = (v) => { clearTimeout(t); URL.revokeObjectURL(url); a.removeAttribute('src'); ok(v); };
    const t = setTimeout(fin, 4000, null);
    a.preload = 'metadata';
    a.onloadedmetadata = () => fin(Number.isFinite(a.duration) ? a.duration : null);
    a.onerror = () => fin(null);
    a.src = url;
  });
}

// tipo: 'archivo' | 'audio'. Devuelve { nombre, notas, tempo, avisos } o lanza Error con texto para mostrar.
export async function leerArchivo(tipo, file, decodificar = decodificarAudio) {
  if (file.size > MAX_ARCHIVO) throw new Error('El archivo pesa más de 10 MB. Prueba con uno más pequeño o más corto.');
  const nombre = String(file.name || '').replace(/\.[^.]*$/, '').trim().slice(0, 40);
  if (tipo === 'audio') {
    // Se mira la duración ANTES de abrirlo entero: un archivo chico de horas llenaría la memoria de la tableta.
    const segundos = await duracionDe(file);
    if (segundos > MAX_SEGUNDOS || (segundos == null && file.size > 3e6)) throw new Error('El audio dura más de 3 minutos. Recórtalo y vuelve a subirlo.');
    let audio;
    try { audio = await decodificar(await file.arrayBuffer()); } catch { throw new Error('No pude sacar el sonido de ese archivo. Prueba con otro (MP3, M4A, WAV o MP4).'); }
    if (audio.duration > MAX_SEGUNDOS) throw new Error('El audio dura más de 3 minutos. Recórtalo y vuelve a subirlo.');
    await new Promise((r) => setTimeout(r, 30)); // que se pinte «Leyendo…» antes del cálculo
    const { notas, avisos } = await transcribirSinCongelar(mono(audio), audio.sampleRate);
    if (!notas.length) throw new Error(avisos.join(' ') || 'No oí notas claras.');
    return { nombre, tempo: 72, notas: simplificar(notas.slice(0, TOPE_NOTAS)), avisos: ['Desde un video o audio puede fallar: revisa las notas.', ...avisos, ...(notas.length > TOPE_NOTAS ? [`Se dejaron las primeras ${TOPE_NOTAS} notas.`] : [])] };
  }
  const ext = (/\.([^.]*)$/.exec(String(file.name || '')) || [])[1]?.toLowerCase();
  if (ext === 'pdf' || ext === 'mxl') throw new Error(`Los archivos ${ext.toUpperCase()} todavía no se pueden leer. Usa MIDI (.mid) o MusicXML (.musicxml, .xml).`);
  let res;
  if (ext === 'mid' || ext === 'midi') res = importarMIDI(new Uint8Array(await file.arrayBuffer()), file.name);
  else if (ext === 'musicxml' || ext === 'xml') res = importarMusicXML(await file.text(), ''); // sin nombre: usa el título de la partitura
  else throw new Error('Ese archivo no lo reconozco. Usa MIDI (.mid) o MusicXML (.musicxml, .xml).');
  const titulo = res.cancion.nombre;
  return { nombre: (titulo && titulo !== 'Canción' ? titulo : nombre).slice(0, 40), tempo: res.cancion.tempo || 72, notas: res.cancion.notas, avisos: res.avisos };
}
