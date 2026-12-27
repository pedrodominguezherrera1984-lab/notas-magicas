// Notas Mágicas · código de familia: estrellas, canciones de papá y personaje en otro aparato.
// Sin correo ni nombres; nunca sube el registro ni audio. Lo que llega de internet es dato ajeno: se sanea.
import { pAMidi } from './notas.js';
import { PERSONAJES } from './personajes.js';

export const CLAVE_FAMILIA = 'nm:familia'; // localStorage: { codigo, avatarT, borradas }
const URL_RPC = 'https://uzdpgdjxvevfqdhgjnfp.supabase.co/rest/v1/rpc/';
const CLAVE_PUBLICA = 'sb_publishable_wJoZX06pCtyB2iZzXNxu1g_eIaVnXma'; // es pública
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32: un byte reparte parejo
const MAX_BYTES = 200000;
const PLAZO_MS = 8000;

export const generarCodigo = (cripto = globalThis.crypto) => Array.from(cripto.getRandomValues(new Uint8Array(8)), (b) => ALFABETO[b & 31]).join('');
export function normalizarCodigo(t) {
  const c = String(t ?? '').toUpperCase().replace(/[\s\-–—]/g, '');
  return /^[A-HJ-NP-Z2-9]{8}$/.test(c) ? c : null;
}

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const idValido = (k, re) => re.test(k) && !(k in Object.prototype);
const entre = (v, min, max, base) => (typeof v === 'number' && v >= min && v <= max ? v : base);

function sanearNota(n) {
  const midi = n && typeof n.p === 'string' ? pAMidi(n.p) : null;
  if (midi == null || midi < 21 || midi > 108) return null;
  const nota = { p: n.p, dur: entre(n.dur, 0.25, 64, 1), dedo: entre(n.dedo, 1, 5, 1) };
  if (typeof n.acorde === 'string' && /^[\w#♯♭+/°-]{1,12}$/.test(n.acorde)) nota.acorde = n.acorde;
  if (typeof n.sil === 'number' && n.sil > 0 && n.sil <= 64) nota.sil = n.sil;
  return nota;
}
function sanearCancion(c) {
  if (!esObjeto(c) || typeof c.id !== 'string' || !idValido(c.id, /^[\w-]{1,60}$/) || !Array.isArray(c.notas)) return null;
  const notas = c.notas.slice(0, 2000).map(sanearNota).filter(Boolean);
  if (!notas.length) return null;
  const emoji = typeof c.emoji === 'string' && c.emoji.length <= 8 && !/[<>&"'\w]/.test(c.emoji) ? c.emoji : '🎵';
  return { id: c.id, nombre: (typeof c.nombre === 'string' && c.nombre.slice(0, 40)) || 'Mi canción', emoji, tempo: entre(c.tempo, 30, 240, 72), notas, conLeccion: false };
}

// null si no es un objeto de datos; si lo es, solo quedan los campos válidos.
export function sanear(d) {
  if (!esObjeto(d)) return null;
  const estrellas = {};
  for (const [k, v] of Object.entries(esObjeto(d.estrellas) ? d.estrellas : {}).slice(0, 1000)) {
    if (idValido(k, /^[\w:-]{1,80}$/) && Number.isInteger(v) && v >= 1 && v <= 5) estrellas[k] = v;
  }
  const canciones = (Array.isArray(d.canciones) ? d.canciones.slice(0, 300) : []).map(sanearCancion).filter(Boolean);
  const avatar = PERSONAJES.some((p) => p.id === d.avatar) ? d.avatar : null;
  return { estrellas, canciones, avatar, avatarT: entre(d.avatarT, 0, 1e14, 0) };
}

// Nunca se pierde nada local. Estrellas: la mayor. Canciones: por id. Personaje: el cambio más nuevo.
// `borradas`: lo que se borró en este aparato no vuelve a entrar (a los demás no se les quita).
export function unir(local, remoto, borradas = []) {
  const fuera = new Set(borradas);
  const estrellas = { ...local.estrellas };
  for (const [k, v] of Object.entries(remoto.estrellas)) {
    if (!(k.startsWith('cancion:') && fuera.has(k.slice(8)))) estrellas[k] = Math.max(Number(estrellas[k]) || 0, v);
  }
  const canciones = [...local.canciones];
  const ids = new Set(canciones.map((c) => c.id));
  for (const c of remoto.canciones) if (!ids.has(c.id) && !fuera.has(c.id)) { ids.add(c.id); canciones.push(c); }
  const gana = remoto.avatar && (local.avatar == null || remoto.avatarT > local.avatarT);
  return { estrellas, canciones, avatar: gana ? remoto.avatar : local.avatar, avatarT: gana ? remoto.avatarT : local.avatarT };
}

// Lo mismo en cualquier orden da el mismo texto: así no se reescribe lo que no cambió.
const canonico = (d) => JSON.stringify({
  estrellas: Object.fromEntries(Object.entries(d.estrellas).sort()),
  canciones: [...d.canciones].sort((a, b) => (a.id < b.id ? -1 : 1)),
  avatar: d.avatar, avatarT: d.avatarT,
});

async function rpc(pedir, funcion, cuerpo) {
  const res = await pedir(URL_RPC + funcion, {
    method: 'POST', headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
    signal: globalThis.AbortSignal?.timeout?.(PLAZO_MS),
  });
  if (!res.ok) throw new Error('servidor ' + res.status);
  return funcion === 'familia_leer' ? res.json() : null;
}

// leer(): {estrellas, canciones, avatar} de la app. aplicar(unido): la app lo guarda y devuelve true si quedó.
// estado: '' | 'sincronizando' | 'ok' | 'sin-red' | 'error' | 'no-guarda' | 'grande' | 'ilegible'
const redDelNavegador = typeof fetch === 'function' ? (u, o) => fetch(u, o) : null;
export function crearFamilia({ storage, pedir = redDelNavegador, leer, aplicar, alCambiar = () => {}, ahora = () => Date.now(), cripto }) {
  const cargar = () => {
    try {
      const d = JSON.parse(storage.getItem(CLAVE_FAMILIA));
      if (d && normalizarCodigo(d.codigo) === d.codigo) return { codigo: d.codigo, avatarT: entre(d.avatarT, 0, 1e14, 0), borradas: Array.isArray(d.borradas) ? d.borradas : [] };
    } catch { /* sin código */ }
    return null;
  };
  const escribir = (d) => {
    try { const t = JSON.stringify(d); storage.setItem(CLAVE_FAMILIA, t); return storage.getItem(CLAVE_FAMILIA) === t; } catch { return false; }
  };
  let yo = cargar(), estado = '', enCurso = null, otraVez = false;
  const poner = (e) => { estado = e; alCambiar(); };
  const falla = (e) => (e && e.name === 'TypeError' || e && e.name === 'TimeoutError' ? 'sin-red' : 'error');

  // Une lo remoto con lo de la app tal como está AHORA y lo guarda. Devuelve lo que hay que tener en la nube.
  function juntar(remoto) {
    const unido = unir({ ...leer(), avatarT: yo.avatarT }, remoto, yo.borradas);
    yo.avatarT = unido.avatarT;
    const guardo = aplicar(unido);
    escribir(yo);
    return { guardo, subir: sanear(unido) };
  }
  async function pasada() {
    const codigo = yo.codigo;
    const crudo = await rpc(pedir, 'familia_leer', { p_codigo: codigo });
    if (yo?.codigo !== codigo) return ''; // dejó de usarlo mientras tanto
    const remoto = crudo == null ? sanear({}) : sanear(crudo);
    if (!remoto) return 'ilegible'; // no se pisa lo que no se entiende
    const { guardo, subir } = juntar(remoto);
    if (crudo == null || canonico(subir) !== canonico(remoto)) {
      if (new TextEncoder().encode(JSON.stringify(subir)).length > MAX_BYTES) return 'grande';
      await rpc(pedir, 'familia_guardar', { p_codigo: codigo, p_datos: subir });
    }
    return guardo ? 'ok' : 'no-guarda';
  }
  // Una sola a la vez; si piden otra mientras tanto, se repite al terminar. Nunca lanza.
  function sincronizar() {
    if (!yo || !pedir) return Promise.resolve();
    if (enCurso) { otraVez = true; return enCurso; }
    poner('sincronizando');
    enCurso = (async () => {
      let e;
      do {
        otraVez = false;
        try { e = await pasada(); } catch (x) { e = falla(x); }
      } while (otraVez && yo && (e === 'ok' || e === ''));
      enCurso = null;
      poner(yo ? e : '');
    })();
    return enCurso;
  }

  return {
    get codigo() { return yo?.codigo || null; },
    get estado() { return estado; },
    sincronizar,
    // Código nuevo (si ya hay, el mismo). Se muestra enseguida; subirlo es aparte.
    crear() {
      if (!yo) {
        const nuevo = { codigo: generarCodigo(cripto), avatarT: ahora(), borradas: [] };
        if (!escribir(nuevo)) { poner('no-guarda'); return null; }
        yo = nuevo;
      }
      return yo.codigo;
    },
    // Usar el código de otro aparato. Solo se queda con él si existe y se pudo leer.
    async unirse(texto, sigue = () => true) {
      const codigo = normalizarCodigo(texto);
      if (!codigo) return 'mal-escrito';
      let crudo;
      try { crudo = await rpc(pedir, 'familia_leer', { p_codigo: codigo }); } catch (e) { return falla(e); }
      if (!sigue()) return 'cancelado';
      if (crudo == null) return 'no-existe';
      if (!sanear(crudo)) return 'ilegible';
      const nuevo = { codigo, avatarT: 0, borradas: [] };
      if (!escribir(nuevo)) return 'no-guarda';
      yo = nuevo;
      juntar(sanear(crudo)); // lo traído entra ya; la pasada siguiente sube lo de aquí
      await sincronizar();
      return 'ok';
    },
    dejar() {
      yo = null; estado = '';
      try { storage.removeItem(CLAVE_FAMILIA); } catch { /* nada */ }
    },
    cambioPersonaje() { if (yo) { yo.avatarT = ahora(); escribir(yo); } },
    borradas(ids) { if (yo) { yo.borradas = [...new Set([...yo.borradas, ...ids])]; escribir(yo); } },
  };
}
