// Notas Mágicas · lección por pasos, modo "al ritmo" y progreso guardado.
// Módulo ES puro: sin APIs del navegador al importar.
import { CANCIONES, pAMidi } from './notas.js';

const EST = CANCIONES.find((c) => c.id === 'estrellita');
const copia = (arr) => arr.map((x) => ({ ...x }));
const DEDO = { C4: 1, D4: 2, E4: 3, F4: 4, G4: 5, A4: 5 };
const nota = (p) => ({ p, dur: 1, dedo: DEDO[p] });

// Las lecciones siguen el orden de la clase del video: se muestra una nota (js/demo.js), se repite varias veces,
// se muestra la vecina, se mezclan, y al final van con la barra de luz. Nunca se pide una nota sin haberla enseñado.
// ayuda: 'grupos' (manito al empezar cada grupo) → 'primera' (solo en la primera nota) → 'numeros' (solo el número).
// barras: compás dibujado antes de esa nota. sil: pulsos de silencio después de la nota (pasos con luz).
const seq = (txt) => txt.split(/\s+/).filter((x) => x !== '|').map((l) => nota(l + '4'));
const barrasDe = (txt) => { const b = []; let k = 0; for (const x of txt.split(/\s+/)) { if (x === '|') b.push(k); else k++; } return b; };
const muestra = (id, l, nombre) => ({ id, tipo: 'nota', titulo: `La nota ${nombre}`, notaNueva: l + '4', ayuda: 'primera', notas: seq(`${l} ${l} ${l} | ${l} ${l} ${l}`), barras: [3] });
const mezcla = (id, titulo, txt, ayuda) => ({ id, tipo: 'trocito', titulo, ayuda, notas: seq(txt), barras: barrasDe(txt) });
// '_' al final de un grupo = 4 pulsos de silencio
const luz = (id, titulo, txt) => {
  const notas = [];
  for (const x of txt.split(/\s+/)) { if (x === '_') notas[notas.length - 1].sil = 4; else notas.push(nota(x + '4')); }
  return { id, tipo: 'final', titulo, ayuda: 'numeros', notas };
};
const TROZO1 = EST.notas.slice(0, 7), TROZO2 = EST.notas.slice(7);
export const PASO_REPASO = { id: 'repaso-dedos', tipo: 'calentar', titulo: 'Repasar dedos', ayuda: 'grupos' };

export const LECCIONES = [
  { id: 'l1', nombre: 'Do, Re y Mi', emoji: '🌱', pasos: [
    muestra('l1-do', 'C', 'Do'),
    muestra('l1-re', 'D', 'Re'),
    mezcla('l1-3', 'Do y luego Re', 'C C C | D D D', 'grupos'),
    mezcla('l1-4', 'Do y Re', 'C C D D', 'grupos'),
    mezcla('l1-5', 'Do y Re', 'C D C D', 'primera'),
    muestra('l1-mi', 'E', 'Mi'),
    mezcla('l1-7', 'Re y luego Mi', 'D D D | E E E', 'grupos'),
    mezcla('l1-8', 'Do, Re y Mi', 'C C D D | E E', 'grupos'),
    mezcla('l1-9', 'Do, Re y Mi', 'C D E D | C', 'primera'),
    mezcla('l1-10', 'Do, Re y Mi', 'E E D C | D D E C', 'primera'),
    luz('l1-11', 'Con la luz', 'C C C C _ D D D D'),
    luz('l1-12', 'Con la luz', 'E E E E _ C D E C'),
  ] },
  { id: 'l2', nombre: 'Fa y Sol', emoji: '🌷', pasos: [
    mezcla('l2-1', 'Lo que ya sabes', 'C D E D | C', 'primera'),
    muestra('l2-fa', 'F', 'Fa'),
    mezcla('l2-3', 'Mi y luego Fa', 'E E E | F F F', 'grupos'),
    mezcla('l2-4', 'De Do a Fa', 'C D E F | E D', 'primera'),
    muestra('l2-sol', 'G', 'Sol'),
    mezcla('l2-6', 'Fa y luego Sol', 'F F F | G G G', 'grupos'),
    mezcla('l2-7', 'De Sol a Do', 'G F E D | C', 'primera'),
    mezcla('l2-8', 'Do y luego Sol', 'C C G G | C G', 'grupos'),
    luz('l2-9', 'Con la luz', 'F F E E _ D D C C'),
    luz('l2-10', 'Con la luz', 'C C G G _ F F E E'),
  ] },
  { id: 'l3', nombre: 'La', emoji: '🌻', pasos: [
    mezcla('l3-1', 'Lo que ya sabes', 'C D E F | G G', 'primera'),
    muestra('l3-la', 'A', 'La'),
    mezcla('l3-3', 'Sol y luego La', 'G G G | A A A', 'grupos'),
    mezcla('l3-4', 'Sol y La', 'G G A A | G', 'primera'),
    mezcla('l3-5', 'Do, Sol y La', 'C C G G | A A G', 'primera'),
    luz('l3-6', 'Con la luz', 'G G A A _ G G C C'),
  ] },
  { id: 'l4', nombre: 'Estrellita', emoji: '⭐', pasos: [
    { id: 'l4-1', tipo: 'trocito', titulo: 'Primera parte', ayuda: 'primera', notas: copia(TROZO1), barras: [4] },
    { id: 'l4-2', tipo: 'trocito', titulo: 'Segunda parte', ayuda: 'primera', notas: copia(TROZO2), barras: [4] },
    { id: 'l4-3', tipo: 'final', titulo: 'Primera parte con la luz', ayuda: 'numeros', notas: copia(TROZO1) },
    { id: 'l4-4', tipo: 'final', titulo: 'Segunda parte con la luz', ayuda: 'numeros', notas: copia(TROZO2) },
    { id: 'l4-5', tipo: 'final', titulo: '¡Toda la canción!', ayuda: 'numeros', notas: copia(EST.notas) },
  ] },
];
export const TODOS_LOS_PASOS = LECCIONES.flatMap((l) => l.pasos);

// Notas que ya se le mostraron (por el progreso guardado), de grave a aguda.
export function notasAprendidas(estrellas = {}) {
  return TODOS_LOS_PASOS.filter((p) => p.notaNueva && estrellas[p.id]).map((p) => p.notaNueva);
}
// Repasar dedos: sube y baja por lo ya enseñado; si aún no hay nada, solo Do.
export function pasoRepaso(estrellas) {
  const a = notasAprendidas(estrellas);
  const ns = a.length > 1 ? a.concat(a.slice(0, -1).reverse()) : ['C4', 'C4', 'C4'];
  return { ...PASO_REPASO, notas: ns.map(nota) };
}
// Dónde va: la primera lección con algo pendiente y su primer paso sin estrellas. Todo hecho: la última, desde el principio.
export function pendiente(estrellas = {}) {
  for (let l = 0; l < LECCIONES.length; l++) {
    const i = LECCIONES[l].pasos.findIndex((p) => !estrellas[p.id]);
    if (i >= 0) return { leccion: l, paso: i };
  }
  return { leccion: LECCIONES.length - 1, paso: 0 };
}
// Notas que llevan manito, según cuánta ayuda queda en el paso.
export function manosDe(paso) {
  if (paso.ayuda === 'numeros') return [];
  if (paso.ayuda !== 'grupos') return [0];
  return paso.notas.map((n, i) => (i === 0 || n.p !== paso.notas[i - 1].p ? i : -1)).filter((i) => i >= 0);
}

// Clase de nota (0-11): 'C5' cuenta igual que 'C4'.
function clase(p) {
  const m = pAMidi(p);
  return m == null ? null : ((m % 12) + 12) % 12;
}

export function estrellasPorErrores(e) {
  return e <= 1 ? 3 : e <= 4 ? 2 : 1;
}

const OBJETIVOS = { dedos: ['calentar', 'nota'], leer: ['nota', 'trocito'], tocar: ['trocito', 'final'] };

// Modo "me espera": avanza solo con la nota correcta.
export class Leccion {
  constructor(pasos, { onCambio } = {}) {
    this.pasos = pasos;
    this.onCambio = onCambio;
    this.pasoIndice = 0;
    this.notaIndice = 0;
    this.errores = pasos.map(() => 0);
    this.completados = pasos.map(() => false);
  }

  get paso() {
    return this.pasos[this.pasoIndice] || null;
  }

  get terminada() {
    return this.completados.length > 0 && this.completados[this.completados.length - 1];
  }

  get notaEsperada() {
    const paso = this.paso;
    if (!paso || this.notaIndice >= paso.notas.length) return null;
    const n = paso.notas[this.notaIndice];
    return { p: n.p, dedo: n.dedo, indice: this.notaIndice };
  }

  _avisar() {
    if (typeof this.onCambio === 'function') this.onCambio(this);
  }

  tocar(p) {
    const esperada = this.notaEsperada;
    if (!esperada) {
      return { ok: false, avanzo: false, pasoTerminado: !!this.completados[this.pasoIndice], leccionTerminada: this.terminada };
    }
    const ok = pAMidi(p) !== null && pAMidi(p) === pAMidi(esperada.p); // tecla exacta, con su octava
    let pasoTerminado = false;
    if (ok) {
      this.notaIndice++; this._fallosNota = 0;
      if (this.notaIndice >= this.paso.notas.length) {
        this.completados[this.pasoIndice] = true;
        pasoTerminado = true;
      }
    } else {
      // el primer tropiezo en una nota no quita estrellas: solo se le muestra cuál es
      this._fallosNota = (this._fallosNota || 0) + 1;
      if (this._fallosNota > 1) this.errores[this.pasoIndice]++;
    }
    this._avisar();
    return { ok, avanzo: ok, pasoTerminado, leccionTerminada: this.terminada };
  }

  // 0 si el paso no está terminado; 3 / 2 / 1 según errores.
  estrellasPaso(i) {
    if (!this.completados[i]) return 0;
    return estrellasPorErrores(this.errores[i]);
  }

  // Pasa al paso siguiente. Devuelve false si ya no hay más.
  siguientePaso() {
    if (this.pasoIndice >= this.pasos.length - 1) return false;
    this.pasoIndice++;
    this.notaIndice = 0; this._fallosNota = 0;
    this.completados[this.pasoIndice] = false; this.errores[this.pasoIndice] = 0; // al volver atrás, el paso se toca otra vez
    this._avisar();
    return true;
  }

  // Repite el paso actual desde el principio (los errores vuelven a 0).
  // Vuelve al paso anterior, desde su primera nota. Las estrellas ya ganadas no se pierden (se guarda la mejor).
  pasoAnterior() {
    if (this.pasoIndice === 0) return false;
    this.pasoIndice--;
    this.repetirPaso();
    return true;
  }

  repetirPaso() {
    this.notaIndice = 0; this._fallosNota = 0;
    this.errores[this.pasoIndice] = 0;
    this.completados[this.pasoIndice] = false;
    this._avisar();
  }

  resumen() {
    const estrellas = this.pasos.map((_, i) => this.estrellasPaso(i));
    const total = estrellas.reduce((a, b) => a + b, 0);
    const objetivos = {};
    for (const [clave, tipos] of Object.entries(OBJETIVOS)) {
      const idx = this.pasos.map((p, i) => (tipos.includes(p.tipo) ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) { objetivos[clave] = null; continue; } // esta lección no lo trabaja
      const suma = idx.reduce((acc, i) => {
        if (!this.completados[i]) return acc;
        const n = this.pasos[i].notas.length;
        return acc + (100 * n) / (n + this.errores[i]);
      }, 0);
      objetivos[clave] = Math.round(suma / idx.length);
    }
    return { estrellas, total, objetivos };
  }
}

// Modo "al ritmo": la canción sigue sola; cada nota tiene su ventana de tiempo.
export class ModoRitmo {
  constructor(notas, { tempo = 72, ventanaMs = 350 } = {}) {
    this.notas = notas;
    this.tempo = tempo;
    this.ventanaMs = ventanaMs;
    this.pulsoMs = 60000 / tempo;
    this.t0 = null;
    this.inicios = [];
    this.aciertos = new Set();
    this.perdidas = new Set();
  }

  iniciar(tMs) {
    this.t0 = tMs;
    this.aciertos.clear();
    this.perdidas.clear();
    let acc = 0;
    this.inicios = this.notas.map((n) => {
      const t = tMs + acc * this.pulsoMs;
      acc += (n.dur || 1) + (n.sil || 0);
      return t;
    });
    this.fin = tMs + acc * this.pulsoMs;
  }

  _resuelta(i) {
    return this.aciertos.has(i) || this.perdidas.has(i);
  }

  actualizar(tMs) {
    if (this.t0 == null) return { indiceActual: 0, perdidas: [], terminado: false };
    for (let i = 0; i < this.inicios.length; i++) {
      if (!this._resuelta(i) && tMs > this.inicios[i] + this.ventanaMs) this.perdidas.add(i);
    }
    let indiceActual = 0;
    for (let i = 0; i < this.inicios.length; i++) if (this.inicios[i] <= tMs) indiceActual = i;
    const todas = this.inicios.every((_, i) => this._resuelta(i));
    return {
      indiceActual,
      perdidas: [...this.perdidas].sort((a, b) => a - b),
      terminado: todas && tMs >= this.fin,
    };
  }

  tocar(p, tMs) {
    if (this.t0 == null) return { ok: false, indice: null };
    const c = pAMidi(p); // tecla exacta
    let mejor = null;
    let mejorDist = Infinity;
    for (let i = 0; i < this.inicios.length; i++) {
      if (this._resuelta(i) || pAMidi(this.notas[i].p) !== c) continue;
      const d = Math.abs(tMs - this.inicios[i]);
      if (d <= this.ventanaMs && d < mejorDist) { mejor = i; mejorDist = d; }
    }
    if (mejor !== null) this.aciertos.add(mejor);
    this.actualizar(tMs);
    return mejor !== null ? { ok: true, indice: mejor } : { ok: false, indice: null };
  }

  puntaje() {
    const total = this.notas.length;
    const aciertos = this.aciertos.size;
    const r = total ? aciertos / total : 0;
    const estrellas = r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1;
    return { aciertos, total, estrellas };
  }
}

// Progreso: solo en el aparato (localStorage u otro storage con getItem/setItem).
export const CLAVE_PROGRESO = 'nm:progreso';

function progresoVacio() {
  return { estrellas: {}, objetivos: { dedos: 0, leer: 0, tocar: 0 }, avatar: null };
}

export function cargarProgreso(storage) {
  const base = progresoVacio();
  try {
    const crudo = storage ? storage.getItem(CLAVE_PROGRESO) : null;
    if (!crudo) return base;
    const d = JSON.parse(crudo);
    if (!d || typeof d !== 'object') return base;
    return {
      estrellas: d.estrellas && typeof d.estrellas === 'object' ? { ...d.estrellas } : {},
      objetivos: { ...base.objetivos, ...(d.objetivos && typeof d.objetivos === 'object' ? d.objetivos : {}) },
      avatar: d.avatar ?? null,
    };
  } catch {
    return base;
  }
}

// Devuelve true si quedó guardado.
export function guardarProgreso(storage, datos) {
  if (!storage) return false;
  try {
    storage.setItem(CLAVE_PROGRESO, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}
