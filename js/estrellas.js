// Estrellas de 0 a 5: reglas y paso del guardado viejo (3★). Módulo puro.
export const MAX = 5;
export const porErrores = (e) => (e <= 1 ? 5 : e === 2 ? 4 : e <= 4 ? 3 : e <= 6 ? 2 : 1);
export const porRitmo = (r) => (r >= 0.9 ? 5 : r >= 0.75 ? 4 : r >= 0.6 ? 3 : r >= 0.4 ? 2 : 1);

const VIEJAS = { 1: 2, 2: 4, 3: 5 };
// Guardado de 3★ a 5★, una sola vez (queda marcado con v). No cambia el objeto recibido.
export function migrar(progreso) {
  if (progreso.v >= MAX) return progreso;
  const estrellas = Object.fromEntries(Object.entries(progreso.estrellas || {}).map(([k, n]) => [k, VIEJAS[n] ?? n]));
  return { ...progreso, estrellas, v: MAX };
}
