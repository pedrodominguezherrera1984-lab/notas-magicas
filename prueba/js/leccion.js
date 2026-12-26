// Notas Mágicas · lección por pasos, modo "al ritmo" y progreso guardado.
// Módulo ES puro: sin APIs del navegador al importar.
import { CANCIONES, pAMidi } from './notas.js';

const EST = CANCIONES.find((c) => c.id === 'estrellita');
const copia = (arr) => arr.map((x) => ({ ...x }));
const DEDO = { C4: 1, D4: 2, E4: 3, F4: 4, G4: 5, A4: 5 };
const nota = (p) => ({ p, dur: 1, dedo: DEDO[p] });

// 12 pasos, como la clase del video: una nota, luego dos, luego mezclas, y al final con música y barra de luz.
// Las notas nuevas (tipo 'nota') empiezan con la mini clase; los 'final' van al ritmo.
// El paso 1 sigue siendo el calentamiento de deditos (lo usa también "Repasar dedos").
const TROZO1 = EST.notas.slice(0, 7), TROZO2 = EST.notas.slice(7);
export const PASOS_ESTRELLITA = [
  { id: 'estrellita-1', tipo: 'calentar', titulo: 'Deditos 1 2 3 4 5', notas: ['C4', 'D4', 'E4', 'F4', 'G4'].map(nota) },
  { id: 'estrellita-2', tipo: 'nota', titulo: 'La nota Do', notaNueva: 'C4', notas: ['C4', 'C4', 'C4'].map(nota) },
  { id: 'estrellita-3', tipo: 'nota', titulo: 'La nota Sol', notaNueva: 'G4', notas: ['G4', 'G4', 'G4'].map(nota) },
  { id: 'estrellita-4', tipo: 'trocito', titulo: 'Do y luego Sol', notas: copia(EST.notas.slice(0, 4)) },
  { id: 'estrellita-5', tipo: 'nota', titulo: 'La nota La', notaNueva: 'A4', notas: ['A4', 'A4', 'A4'].map(nota) },
  { id: 'estrellita-6', tipo: 'trocito', titulo: 'La y luego Sol', notas: copia(EST.notas.slice(4, 7)) },
  { id: 'estrellita-7', tipo: 'trocito', titulo: 'Primera parte', notas: copia(TROZO1) },
  { id: 'estrellita-8', tipo: 'trocito', titulo: 'Fa y luego Mi', notas: copia(EST.notas.slice(7, 11)) },
  { id: 'estrellita-9', tipo: 'trocito', titulo: 'Segunda parte', notas: copia(TROZO2) },
  { id: 'estrellita-10', tipo: 'final', titulo: 'Al ritmo: primera parte', notas: copia(TROZO1) },
  { id: 'estrellita-11', tipo: 'final', titulo: 'Al ritmo: segunda parte', notas: copia(TROZO2) },
  { id: 'estrellita-12', tipo: 'final', titulo: '¡Toda al ritmo!', notas: copia(EST.notas) },
];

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
      if (!idx.length) { objetivos[clave] = 0; continue; }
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
      acc += n.dur || 1;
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
