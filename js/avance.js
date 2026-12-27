// Notas Mágicas · avance para papá. Se guarda solo en el aparato ('nm:avance'): días, segundos, notas y canciones.
import { esc, nombreNota } from './ui.js';
import { COLORES, letra } from './notas.js';
import { REPERTORIO } from './repertorio.js';

export const CLAVE_AVANCE = 'nm:avance';
const PAUSA_MS = 60000; // más de un minuto sin eventos no cuenta como tiempo tocando
const DIAS_GUARDADOS = 60, TOTAL_CANCIONES = REPERTORIO.filter((c) => !c.porConfirmar).length;

const dia = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function leer(storage) {
  let v = null;
  try { v = JSON.parse(storage.getItem(CLAVE_AVANCE)); } catch { /* vacío o dañado */ }
  return { dias: { ...v?.dias }, notas: { ...v?.notas }, completas: { ...v?.completas }, ultimo: v?.ultimo || 0 };
}

// evento: {tipo:'nota', p, ok} (p = la nota PEDIDA) · {tipo:'completa', id} · {tipo:'actividad'}.
// Devuelve true solo si quedó guardado.
export function registrar(storage, evento, ahora = Date.now()) {
  const a = leer(storage), hoy = dia(ahora), hueco = ahora - a.ultimo;
  a.dias[hoy] = (a.dias[hoy] || 0) + (hueco > 0 && hueco <= PAUSA_MS ? hueco / 1000 : 0);
  a.ultimo = ahora;
  if (evento.tipo === 'nota' && evento.p) { const n = a.notas[evento.p] || [0, 0]; a.notas[evento.p] = [n[0] + 1, n[1] + (evento.ok ? 0 : 1)]; }
  if (evento.tipo === 'completa' && evento.id) a.completas[evento.id] = true;
  for (const k of Object.keys(a.dias).sort().slice(0, -DIAS_GUARDADOS)) delete a.dias[k];
  try { storage.setItem(CLAVE_AVANCE, JSON.stringify(a)); return true; } catch { return false; }
}

export function resumenAvance(storage, ahora = Date.now()) {
  const a = leer(storage), hoy = new Date(ahora);
  const dias = [6, 5, 4, 3, 2, 1, 0].map((k) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - k, 12);
    return { dia: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()], seg: a.dias[dia(d.getTime())] || 0 };
  });
  const min = (s) => Math.ceil(s / 60);
  const cuesta = Object.entries(a.notas).filter(([, [n, f]]) => n >= 4 && f > 0)
    .sort(([, x], [, y]) => y[1] / y[0] - x[1] / x[0]).slice(0, 3)
    .map(([p, [n, f]]) => ({ p, nombre: nombreNota(p), de10: Math.max(1, Math.round((10 * f) / n)) }));
  return {
    diasSemana: dias.filter((d) => d.seg > 0).length,
    minTotal: min(Object.values(a.dias).reduce((s, x) => s + x, 0)),
    completas: Object.keys(a.completas).length, totalCanciones: TOTAL_CANCIONES,
    dias: dias.map((d) => ({ dia: d.dia, min: min(d.seg) })),
    cuesta,
    practicar: cuesta.length ? `Repasar la nota ${cuesta[0].nombre}, 5 minutos.` : 'Tocar 5 minutos la lección o la canción que ella quiera.',
  };
}

export function vistaAvance(r) {
  const tope = Math.max(1, ...r.dias.map((d) => d.min));
  return `<div class="av"><div class="cifras"><div><b>${r.diasSemana} ${r.diasSemana === 1 ? 'día' : 'días'}</b>tocó esta semana</div><div><b>${r.minTotal} min</b>en total</div><div><b>${r.completas} de ${r.totalCanciones}</b>canciones completas</div></div>
  <div class="av2"><div><h3>Minutos por día</h3>${r.dias.map((d) => `<div class="dia"><span>${d.dia}</span><i><b style="width:${Math.round((100 * d.min) / tope)}%"></b></i><em>${d.min || '–'}</em></div>`).join('')}</div>
  <div><h3>Notas que más le cuestan</h3>${r.cuesta.map((c) => `<div class="cuesta"><span style="background:${COLORES[letra(c.p)] || '#8e24aa'}">${letra(c.p)}</span><b>${esc(c.nombre)}</b> falló ${c.de10} de cada 10</div>`).join('') || '<p>Todavía no hay suficientes notas para saberlo.</p>'}
  <h3>Para practicar</h3><p>${esc(r.practicar)}</p></div></div></div>`;
}
