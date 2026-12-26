// Notas Mágicas · guion de la presentación de cada nota nueva (datos puros, sin navegador).
// Mismo orden de la clase del video: las 3 notas en el pentagrama → dónde está en el piano y cómo se llama →
// cómo se dibuja → la mano la toca 3 veces y cada nota se pinta al sonar → tu turno.
import { letra } from './notas.js';

export const TOQUES_DEMO = 3;
const CON = { 1: 'el pulgar', 2: 'el dedo índice', 3: 'el dedo del medio', 4: 'el dedo anular', 5: 'el meñique' };
// lineas: líneas del pentagrama que se resaltan al dibujarla (0 = la de abajo).
const FICHAS = {
  D: { nombre: 'Re', vecina: 'del Do central', forma: 'Es un óvalo que cuelga de la línea de abajo', lineas: [0] },
  E: { nombre: 'Mi', vecina: 'de Re', forma: 'Es un óvalo atravesado por la línea de abajo', lineas: [0] },
  F: { nombre: 'Fa', vecina: 'de Mi', forma: 'Es un óvalo entre las dos líneas de abajo', lineas: [0, 1] },
  G: { nombre: 'Sol', vecina: 'de Fa', forma: 'Es un óvalo en la segunda línea, desde abajo', lineas: [1] },
  A: { nombre: 'La', vecina: 'de Sol', forma: 'Es un óvalo entre la segunda y la tercera línea', lineas: [1, 2] },
};

// Cámara: d-todo (las 61) · d-medio · d-cerca · d-primer (primer plano).
// Mano: d-negras (señala las 2 negras) · d-senala (señala la tecla) · d-mano (puesta en su sitio) · d-tocaA/B (toca).
// Cada escena: { t: subtítulo y voz, ms: pausa extra, tec: clases del teclado, pen: estado del pentagrama, suena: nota que toca la mano }
export function guionDemo(p, dedo = 1) {
  const f = FICHAS[letra(p)], E = [];
  const escena = (t, tec, pen, o = {}) => E.push({ t, tec, pen, ...o });
  if (!f) { // Do central
    escena('Vamos a empezar con estas 3 notas', 'd-todo', { entra: true }, { ms: 500 });
    escena('Busca 2 teclas negras juntas en la mitad del piano', 'd-cerca d-negras', {});
    escena('', 'd-cerca d-negras', {}, { ms: 1300 });
    escena('y pon tu pulgar derecho en la tecla blanca de su izquierda', 'd-cerca d-on d-mano', {});
    escena('', 'd-cerca d-on d-mano', {}, { ms: 1000 });
    escena('Esa nota es el Do central', 'd-cerca d-on d-mano d-oscuro d-nombre', {}, { ms: 600 });
    escena('El Do central se dibuja así', 'd-medio d-on d-mano', { dibuja: 1 }, { ms: 500 });
    escena('Es un óvalo…', 'd-medio d-on d-mano', { dibuja: 2 }, { ms: 300 });
    escena('…atravesado por una rayita', 'd-medio d-on d-mano', { dibuja: 3 }, { ms: 600 });
  } else {
    escena('Esta nota es nueva', 'd-todo', { entra: true }, { ms: 600 });
    escena(`Es la nota ${f.nombre}`, 'd-medio d-on d-senala d-nombre', {}, { ms: 400 });
    escena(`Es la tecla blanca que está a la derecha ${f.vecina}`, 'd-primer d-on d-senala d-vecina', {}, { ms: 700 });
    escena(`${f.nombre} se dibuja así`, 'd-medio d-on d-mano', { dibuja: 1 }, { ms: 500 });
    escena(f.forma, 'd-medio d-on d-mano', { dibuja: 2, lineas: f.lineas }, { ms: 700 });
  }
  escena(f ? `Tócala con ${CON[dedo]}, así…` : 'Tócalo 3 veces con el pulgar, así…', `${f ? 'd-primer' : 'd-medio'} d-on d-mano d-tinte`, {}, { ms: 300 });
  for (let k = 1; k <= TOQUES_DEMO; k++) escena('', `d-medio d-on d-mano d-toca${k % 2 ? 'A' : 'B'}`, { hechas: k, dedo }, { suena: p, ms: 1000 });
  escena('Tu turno', 'd-todo d-on d-mano', { hechas: 3, dedo, chulo: true });
  return E;
}
