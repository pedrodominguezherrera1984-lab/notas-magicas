// Notas Mágicas · guion de la presentación de cada nota nueva (datos puros, sin navegador).
// Orden: la nota en el pentagrama → dónde vive en el piano → cómo se llama → cómo se dibuja → la mano la toca 3 veces.
import { letra } from './notas.js';

export const TOQUES_DEMO = 3;
const DEDO_CON = { 1: 'el pulgar', 2: 'el dedo índice', 3: 'el dedo del medio', 4: 'el dedo anular', 5: 'el meñique' };

// vecina: tecla ya aprendida a la izquierda. lineas: líneas del pentagrama que se resaltan (0 = la de abajo).
const FICHAS = {
  C: { nombre: 'Do', dibujo: 'Do se dibuja así: un óvalo…', raya: 'una rayita que lo atraviesa…', lineas: [] },
  D: { nombre: 'Re', vecina: 'Do', dibujo: 'Re es un óvalo que cuelga debajo de la línea de abajo…', lineas: [0] },
  E: { nombre: 'Mi', vecina: 'Re', dibujo: 'Mi es un óvalo sentado en la línea de abajo…', lineas: [0] },
  F: { nombre: 'Fa', vecina: 'Mi', dibujo: 'Fa es un óvalo entre las dos líneas de abajo…', lineas: [0, 1] },
  G: { nombre: 'Sol', vecina: 'Fa', dibujo: 'Sol es un óvalo en la segunda línea, contando desde abajo…', lineas: [1] },
  A: { nombre: 'La', vecina: 'Sol', dibujo: 'La es un óvalo entre la segunda y la tercera línea…', lineas: [1, 2] },
};

// Cada escena: { t: subtítulo y voz, ms: pausa extra, tec: clases del teclado, pen: estado del pentagrama, suena: nota que toca la mano }
export function guionDemo(p, dedo = 1) {
  const f = FICHAS[letra(p)] || { nombre: '', dibujo: 'Se dibuja así…', lineas: [] };
  const esDo = letra(p) === 'C';
  const E = [];
  const escena = (t, tec, pen, o = {}) => E.push({ t, tec, pen, ...o });
  escena(esDo ? 'Vamos a aprender tu primera nota' : '¡Una nota nueva!', 'd-todo', { notas: 3, entra: true }, { ms: 500 });
  if (esDo) {
    escena('Busca 2 teclas negras juntas, en la mitad del piano', 'd-cerca d-negras', { notas: 3 }, { ms: 500 });
    escena('La tecla blanca de su izquierda es la que buscamos', 'd-cerca d-on d-negras-suave', { notas: 3 }, { ms: 500 });
  } else {
    escena(`Es la tecla blanca que sigue a ${f.vecina}, a la derecha`, 'd-cerca d-vecina d-on', { notas: 3 }, { ms: 600 });
  }
  escena(`Se llama ${f.nombre}`, 'd-cerca d-on d-oscuro d-nombre', { notas: 3, nombre: true }, { ms: 700 });
  escena(f.dibujo, 'd-lejos d-on d-nombre', { notas: 3, nombre: true, dibuja: 1, lineas: f.lineas }, { ms: 500 });
  if (f.raya) escena(f.raya, 'd-lejos d-on d-nombre', { notas: 3, nombre: true, dibuja: 2, lineas: [] }, { ms: 300 });
  escena('y un palito hacia arriba', 'd-lejos d-on d-nombre', { notas: 3, nombre: true, dibuja: 3, lineas: f.lineas }, { ms: 500 });
  const con = letra(p) === 'A' ? 'Estira el meñique y tócala 3 veces, así' : `Se toca 3 veces con ${DEDO_CON[dedo] || 'el pulgar'}, así`;
  escena(con, 'd-cerca d-on d-nombre d-mano', { notas: 3, nombre: true, hechas: 0 }, { ms: 200 });
  for (let k = 1; k <= TOQUES_DEMO; k++) escena('', `d-cerca d-on d-nombre d-mano d-toca${k % 2 ? 'A' : 'B'}`, { notas: 3, nombre: true, hechas: k }, { suena: p, ms: 1000 });
  escena('¡Ahora tú!', 'd-cerca d-on d-nombre d-mano', { notas: 3, nombre: true, hechas: 3, chulo: true });
  return E;
}
