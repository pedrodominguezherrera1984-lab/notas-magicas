// Notas Mágicas · guion de la presentación de cada nota nueva (datos puros, sin navegador).
// Mismo orden de la clase del video: las 3 notas en el pentagrama → dónde está en el piano y cómo se llama →
// cómo se dibuja → la mano la toca 3 veces y cada nota se pinta al sonar → tu turno.
import { letra, NOMBRES } from './notas.js';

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

// Las de arriba: mismo guion, con su dibujo.
const ARRIBA = {
  B4: { nombre: 'Si', vecina: 'de La', forma: 'Es un óvalo atravesado por la línea del medio', lineas: [2] },
  C5: { nombre: 'Do de arriba', vecina: 'de Si', forma: 'Es un óvalo entre la tercera y la cuarta línea', lineas: [2, 3] },
  D5: { nombre: 'Re de arriba', vecina: 'de ese Do', forma: 'Es un óvalo atravesado por la cuarta línea', lineas: [3] },
  E5: { nombre: 'Mi de arriba', vecina: 'de ese Re', forma: 'Es un óvalo entre las dos líneas de arriba', lineas: [3, 4] },
  F5: { nombre: 'Fa de arriba', vecina: 'de ese Mi', forma: 'Es un óvalo atravesado por la línea de arriba', lineas: [4] },
  G5: { nombre: 'Sol de arriba', vecina: 'de ese Fa', forma: 'Es un óvalo sentado en la línea de arriba', lineas: [4] },
  A5: { nombre: 'La de arriba', vecina: 'de ese Sol', forma: 'Es un óvalo atravesado por una rayita, arriba', lineas: [] },
  B5: { nombre: 'Si de arriba', vecina: 'de ese La', forma: 'Es un óvalo sentado en una rayita, arriba', lineas: [] },
};

// Mano izquierda (una octava abajo, clave de Fa). donde: tecla en el piano.
const IZQ = {
  C: { nombre: 'Do', donde: 'a la izquierda de 2 negras juntas', forma: 'en el segundo espacio, desde abajo', lineas: [1, 2] },
  D: { nombre: 'Re', donde: 'a la derecha de Do', forma: 'atravesado por la línea del medio', lineas: [2] },
  E: { nombre: 'Mi', donde: 'a la derecha de Re', forma: 'en el tercer espacio, desde abajo', lineas: [2, 3] },
  F: { nombre: 'Fa', donde: 'a la derecha de Mi', forma: 'atravesado por la cuarta línea', lineas: [3] },
  G: { nombre: 'Sol', donde: 'a la derecha de Fa', forma: 'en el espacio de más arriba', lineas: [3, 4] },
  A: { nombre: 'La', donde: 'a la derecha de Sol', forma: 'atravesado por la línea de arriba', lineas: [4] },
  B3: { nombre: 'Si', donde: 'a la derecha de La', forma: 'sentado en la línea de arriba', lineas: [4] },
  C4: { nombre: 'Do central', donde: 'a la derecha de Si', forma: 'atravesado por una rayita, arriba', lineas: [] },
  G2: { nombre: 'Sol grave', donde: 'a la izquierda de ese La', forma: 'atravesado por la línea de abajo', lineas: [0] },
  A2: { nombre: 'La grave', donde: 'a la izquierda de ese Si', forma: 'entre las dos líneas de abajo', lineas: [0, 1] },
  B2: { nombre: 'Si grave', donde: 'a la izquierda de Do', forma: 'atravesado por la segunda línea', lineas: [1] },
};
// Teclas negras: se dicen por su vecina blanca.
const negra = (p) => {
  const m = /^([A-G])([#b])/.exec(p);
  return m && { blanca: NOMBRES[m[1]], signo: m[2] === '#' ? 'sostenido' : 'bemol', lado: m[2] === '#' ? 'derecha' : 'izquierda' };
};

// Cámara: d-todo (las 61) · d-medio · d-cerca · d-primer (primer plano).
// Mano: d-negras (señala las 2 negras) · d-senala (señala la tecla) · d-mano (puesta en su sitio) · d-tocaA/B (toca).
// Cada escena: { t: subtítulo y voz, ms: pausa extra, tec: clases del teclado, pen: estado del pentagrama, suena: nota que toca la mano }
export function guionDemo(p, dedo = 1, mano = 'd') {
  // Las fichas valen solo para la nota exacta de la lección (Do a La de su octava); las demás (canciones) usan un guion sin explicar el dibujo.
  const izq = mano === 'i', deFicha = String(p) === letra(p) + (izq ? 3 : 4), N = negra(p), E = [];
  const f = (izq ? IZQ : ARRIBA)[p] || (deFicha ? (izq ? IZQ : FICHAS)[letra(p)] : null);
  const escena = (t, tec, pen, o = {}) => E.push({ t, tec, pen: izq ? { ...pen, mano } : pen, ...o });
  if (!f && !(p === 'C4' && !izq)) {
    const nombre = NOMBRES[letra(p)] + (/^[A-G]b/.test(p) ? ' bemol' : /^[A-G]#/.test(p) ? ' sostenido' : '') + (p.endsWith(izq ? '4' : '5') ? ' de arriba' : '');
    escena(izq ? 'Con la mano izquierda' : 'Esta nota es nueva', 'd-todo', { entra: true }, { ms: 600 });
    escena(`Es la nota ${nombre}`, 'd-medio d-on d-senala d-nombre', {}, { ms: 700 });
    if (N) {
      escena(`Es la tecla negra a la ${N.lado} de ${N.blanca}`, 'd-medio d-on d-mano', {}, { ms: 700 });
      escena(`Se dibuja como ${N.blanca}, con el signo ${N.signo} al lado`, 'd-medio d-on d-mano', { dibuja: 1 }, { ms: 700 });
    }
  } else if (izq) {
    escena('Ahora la mano izquierda', 'd-todo', { entra: true }, { ms: 600 });
    escena(`Es la nota ${f.nombre}`, 'd-medio d-on d-senala d-nombre', {}, { ms: 400 });
    escena(`Es la tecla blanca ${f.donde}`, 'd-primer d-on d-senala d-vecina', {}, { ms: 700 });
    escena(`${f.nombre} se dibuja así, en la clave de Fa`, 'd-medio d-on d-mano', { dibuja: 1 }, { ms: 500 });
    escena(`Es un óvalo ${f.forma}`, 'd-medio d-on d-mano', { dibuja: 2, lineas: f.lineas }, { ms: 700 });
  } else if (!f) { // Do central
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
  toca(escena, p, dedo, izq);
  return E;
}
function toca(escena, p, dedo, izq) {
  const centro = p === 'C4' && !izq;
  escena(centro ? 'Tócalo 3 veces con el pulgar, así…' : `Tócala con ${CON[dedo]}${izq ? ' izquierdo' : ''}, así…`, `${centro ? 'd-medio' : 'd-primer'} d-on d-mano d-tinte`, {}, { ms: 300 });
  for (let k = 1; k <= TOQUES_DEMO; k++) escena('', `d-medio d-on d-mano d-toca${k % 2 ? 'A' : 'B'}`, { hechas: k, dedo }, { suena: p, ms: 1000 });
  escena('Tu turno', 'd-todo d-on d-mano', { hechas: 3, dedo, chulo: true });
}

// La nota que acompaña (izquierda, como la profesora): se toca una vez y se deja abajo mientras dura la cinta.
export function guionAcompana(p, dedo) {
  const E = [], n = NOMBRES[letra(p)] + (p[1] === 'b' ? ' bemol' : p[1] === '#' ? ' sostenido' : '');
  const escena = (t, tec, pen, o = {}) => E.push({ t, tec, pen: { ...pen, mano: 'i' }, ...o });
  escena(`Este ${n} acompaña la canción`, 'd-medio d-on d-senala d-nombre', { entra: true }, { ms: 500 });
  escena('Tócalo y déjalo abajo hasta que acabe la cinta', 'd-medio d-on d-mano', {}, { ms: 500 });
  toca(escena, p, dedo, true);
  return E;
}
