// Notas Mágicas · registro local de la prueba (para que papá cuente qué falló).
// Solo eventos cortos en localStorage ('nm:registro'), máximo MAX entradas (rota). Sin audio, sin datos de la niña,
// sin enviarlo a ningún lado: papá lo copia a mano desde su zona.
export const CLAVE_REGISTRO = 'nm:registro';
export const MAX_REGISTRO = 300;

const hora = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export function crearRegistro(storage, { ahora = () => Date.now(), max = MAX_REGISTRO } = {}) {
  let lista = [];
  try {
    const v = storage && storage.getItem(CLAVE_REGISTRO);
    const x = v ? JSON.parse(v) : [];
    if (Array.isArray(x)) lista = x.filter((e) => e && typeof e.e === 'string').slice(-max);
  } catch { lista = []; }
  let guarda = true;
  function escribir() {
    try { if (storage) { storage.setItem(CLAVE_REGISTRO, JSON.stringify(lista)); guarda = true; } } catch { guarda = false; }
  }
  return {
    // e: nombre corto del evento; d: datos cortos (números, sí/no, textos breves).
    anotar(e, d = {}) {
      const ent = { t: ahora(), e };
      for (const [k, v] of Object.entries(d || {})) {
        if (v === undefined || v === null) continue;
        ent[k] = typeof v === 'string' ? v.slice(0, 160) : typeof v === 'number' ? Math.round(v * 10000) / 10000 : v;
      }
      lista.push(ent);
      if (lista.length > max) lista = lista.slice(-max);
      escribir();
      return ent;
    },
    borrar() { lista = []; try { if (storage && storage.removeItem) storage.removeItem(CLAVE_REGISTRO); } catch { /* nada */ } },
    get lista() { return lista.slice(); },
    get guarda() { return guarda; },
    resumen() { return resumirRegistro(lista); },
    texto() { return textoRegistro(lista); },
  };
}

// 5 líneas: notas oídas, % acertadas, fallos del micrófono, pantalla, ruido.
export function resumirRegistro(lista) {
  const oidas = lista.filter((e) => e.e === 'nota-oida');
  const conEsp = oidas.filter((e) => typeof e.esp === 'boolean');
  const bien = conEsp.filter((e) => e.esp).length;
  const pct = conEsp.length ? Math.round((100 * bien) / conEsp.length) : null;
  const fallosMic = lista.filter((e) => e.e === 'mic-error');
  const nombres = [...new Set(fallosMic.map((e) => e.error || '?'))];
  const pedidos = lista.filter((e) => e.e === 'mic-pedido').length;
  const permitido = lista.some((e) => e.e === 'mic-ok');
  const ocultas = lista.filter((e) => e.e === 'oculta').length;
  const perdidas = lista.filter((e) => e.e === 'pantalla-perdida').length;
  const wl = lista.some((e) => e.e === 'pantalla-ok') ? 'obtenido' : lista.some((e) => e.e === 'pantalla-negada') ? 'negado' : lista.some((e) => e.e === 'pantalla-no-disponible') ? 'no disponible' : 'no pedido';
  const cal = lista.filter((e) => e.e === 'calibracion').pop();
  return [
    `Notas oídas por el micrófono: ${oidas.length}`,
    `Acertadas (la nota esperada): ${pct == null ? 'sin datos' : `${pct} % (${bien} de ${conEsp.length})`}`,
    `Micrófono: ${pedidos} pedidos, ${permitido ? 'permitido' : 'nunca permitido'}, ${fallosMic.length} fallos${nombres.length ? ` (${nombres.join(', ')})` : ''}`,
    `Pantalla: ${ocultas ? `se ocultó o apagó ${ocultas} veces` : 'no se apagó'}; bloqueo de pantalla ${wl}${perdidas ? `, perdido ${perdidas} veces` : ''}`,
    `Ruido (calibración): ${cal ? `${cal.ruido ?? '?'} rms, ${cal.ok ? 'bien' : 'mal'}${cal.cents != null ? `, ajuste ${cal.cents} cents` : ''}` : 'sin calibrar'}`,
  ];
}

const dato = (v) => (typeof v === 'boolean' ? (v ? 'sí' : 'no') : String(v));
export function textoRegistro(lista) {
  const lineas = lista.map((ent) => {
    const extra = Object.entries(ent).filter(([k]) => k !== 't' && k !== 'e').map(([k, v]) => `${k}=${dato(v)}`).join(' ');
    return `${hora(ent.t)} ${ent.e}${extra ? ' ' + extra : ''}`;
  });
  return [...resumirRegistro(lista), '', `Notas Mágicas · eventos de la prueba (${lista.length}):`, ...lineas].join('\n');
}
