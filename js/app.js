// Notas Mágicas · control de pantallas, entradas (micrófono y teclado en pantalla) y sonido.
// crearApp recibe todo lo del navegador por parámetro, así se prueba en Node con un DOM falso.
import { Oido } from './detector.js';
import { CANCIONES, pAMidi, midiAP, letra, nuevaCancion, parsearNotas, simplificar } from './notas.js';
import { Leccion, ModoRitmo, LECCIONES, TODOS_LOS_PASOS, CLAVE_PROGRESO, cargarProgreso, guardarProgreso, pasoRepaso, pendiente } from './leccion.js';
import { guionDemo, guionAcompana } from './demo.js';
import { crearVoz } from './voz.js';
import { crearSonido } from './sonido.js';
import * as ui from './ui.js';
import { crearRegistro } from './registro.js';
import { personajeSVG } from './personajes.js';
import * as v23 from './v23.js';
import { usarTeclas, limpiarTeclas, bola } from './colores.js';
import { momento, consignaAcompana } from './acompana.js';
import { botonColores } from './vistas-menu.js';
import { crearFondo } from './fondo.js';
import { registrar, resumenAvance, vistaAvance } from './avance.js';
import * as ag from './vistas-agregar.js';
import { crearFamilia } from './familia.js';

export const CLAVE_CANCIONES = 'nm:canciones';
export const CLAVE_AJUSTES = 'nm:ajustes';
export const CLAVE_MIC = 'nm:mic';       // en sessionStorage: cuántas veces se pidió el micrófono sin éxito
export const CLAVE_SINC = 'nm:sinc';       // localStorage: ya se sincronizó el micrófono con el teclado alguna vez
export const ENLACE_PRUEBA = 'https://pedrodominguezherrera1984-lab.github.io/notas-magicas/';
export const NOTAS_SINC = ['C4', 'E4', 'G4']; // primera vez: Do, Mi y Sol en el teclado; después, solo Do
export const SIN_NOTA_MS = 15000;          // sin oír ninguna nota en 15 s: ayuda
export const CLAVE_VOLVER = 'nm:volver'; // en sessionStorage: dónde estaba la app al pedir el micrófono (claude.ai recarga)
const VEL = { min: 0.5, max: 1.15, paso: 0.05, inicial: 0.85 }; // 1x = el tempo de la canción
const MUDO_TRAS_TIC_MS = 400; // el golpecito de contar suena a un Mi agudo: sin esto el micrófono lo oye como tecla
const RITMO_MINIMO = 0.6; // parte de las notas que hay que tocar a tiempo para aprobar un paso al ritmo
const MUDO_TRAS_SONIDO_MS = 450; // el micrófono ignora lo que suena la propia app
const DEMORA_OIDO_MS = 270; // el oído avisa unos 270 ms después del golpe (medido con el sonido real)
const MUDO_TRAS_TECLA_MS = 700;
const MUDO_TRAS_VOZ_MS = 600;  // lo último que dijo o tocó la app se apaga antes de empezar a escuchar
const SONO_MS = 500;            // lo que dura en rojo la tecla equivocada
const REPITE_MS = 1000;         // la nota recién acertada que vuelve a oírse (rebote del dedo o eco) no es un error
const CELEBRA_MS = 1000;        // el chulo se queda un instante sobre el paso siguiente, sin estorbar
const SIGUE_MS = 120;           // del último acierto a la primera tecla del paso siguiente
const AVISO_MS = 2800;
const ENTRADA_PULSOS = 4;      // pulsos antes de la primera nota en los pasos con luz

function leerJSON(storage, clave, base) {
  try {
    const v = storage && storage.getItem(clave);
    return v ? JSON.parse(v) : base;
  } catch { return base; }
}
// Escribe y comprueba releyendo: true solo si quedó guardado de verdad.
function escribirJSON(storage, clave, v) {
  try {
    if (!storage) return false;
    const t = JSON.stringify(v);
    storage.setItem(clave, t);
    return storage.getItem(clave) === t;
  } catch { return false; }
}
function borrarClave(storage, clave) { try { if (storage && storage.removeItem) storage.removeItem(clave); } catch { /* nada */ } }
export function storageFunciona(storage) {
  try {
    if (!storage) return false;
    storage.setItem('nm:prueba', '1');
    const ok = storage.getItem('nm:prueba') === '1';
    borrarClave(storage, 'nm:prueba');
    return ok;
  } catch { return false; }
}
// Estrellas guardadas de un paso -> errores equivalentes.
export const erroresDeEstrellas = (e) => (e >= 5 ? 0 : e === 4 ? 2 : e === 3 ? 3 : e === 2 ? 5 : 7);

export function leerCanciones(storage) {
  const v = leerJSON(storage, CLAVE_CANCIONES, []);
  return Array.isArray(v) ? v.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.notas) && c.notas.length) : [];
}

// Acorde para acompañar la nota i de una lista (el suyo, el último anterior o uno que la contenga).
export function acordePara(notas, i) {
  for (let k = i; k >= 0; k--) if (notas[k] && notas[k].acorde) return notas[k].acorde;
  const n = notas[i];
  return n ? ui.ACORDE_DE_NOTA[letra(n.p)] || 'C' : 'C';
}

// Errores equivalentes a un puntaje del modo al ritmo (mismas estrellas que ModoRitmo.puntaje).
export function erroresDeRitmo({ aciertos, total, estrellas }) {
  const fallas = total - aciertos;
  const [min, max] = [[7, Infinity], [5, 6], [3, 4], [2, 2], [0, 1]][estrellas - 1];
  return Math.min(max, Math.max(min, fallas));
}

// Service worker (versión instalable): solo en página propia con https (o localhost), nunca dentro de un marco (claude.ai).
export function debeRegistrarSW({ enMarco = true, protocolo = '', host = '', hayServiceWorker = false } = {}) {
  if (enMarco || !hayServiceWorker) return false;
  return protocolo === 'https:' || (protocolo === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
}

export function crearApp(env) {
  const {
    raiz, storage = null, sonido = crearSonido(), ahora = () => Date.now(),
    programar = (f, ms) => setTimeout(f, ms), cancelar = (id) => clearTimeout(id),
    cuadro = (f) => setTimeout(f, 16), cancelarCuadro = (id) => clearTimeout(id),
    reducido = false, wakeLock = null, permisos = null, ahoraAbs = () => Date.now(),
    info = null, portapapeles = null, compartir = null, decodificar, crearURL = (f) => URL.createObjectURL(f), soltarURL = (u) => URL.revokeObjectURL(u), enlace = ENLACE_PRUEBA, enAppClaude = false, leerPixeles = null,
  } = env;
  // Solo pruebas antiguas: dejan que el teclado de la pantalla cuente y saltan la sincronización. El navegador nunca los pasa.
  const pruebaToques = !!env.pruebaToques;
  // Registro local de la prueba (localStorage 'nm:registro'): eventos cortos, sin audio ni datos de la niña.
  const reg = env.registro || crearRegistro(storage, { ahora: ahoraAbs });
  const anotar = (e, d) => { try { reg.anotar(e, d); } catch { /* el registro nunca rompe la app */ } };
  const ses = env.sesion !== undefined ? env.sesion : storage; // sessionStorage (sobrevive a la recarga de claude.ai)
  const voz = env.voz || crearVoz({ programar, cancelar });
  const crearOido = env.crearOido || ((cb) => new Oido(cb));

  const ajustes = { toques: true, musica: true, ...leerJSON(storage, CLAVE_AJUSTES, {}) };
  ajustes.teclas = limpiarTeclas(ajustes.teclas);
  usarTeclas(ajustes.teclas);
  sonido.musica = ajustes.musica !== false;

  const S = {
    vista: '',
    progreso: cargarProgreso(storage),
    canciones: leerCanciones(storage),
    mic: 'apagado', // apagado | pidiendo | escuchando | error
    micPermitido: false,
    capaMicVista: false,
    aviso: null,
    sesion: null,
    elegir: null,
    premio: null,
    modulo: 'l1', cancionId: null, mano: 'd', completa: null, avisoNota: null,
    papa: { tab: 'escribir', nombre: '', texto: '', guardada: '', borrar: null, calib: null, oida: '' },
    micMudoHasta: 0,
    mantener: null,
    avisoTipo: 'negado', // 'otra' (primer rechazo: tocar otra vez) | 'negado'
    noGuarda: !storageFunciona(storage),
    micAntes: false,
    pantallaFallo: false,
    sinc: { ok: !!(leerJSON(storage, CLAVE_SINC, {}) || {}).ok, sesion: !!env.pruebaToques, objetivos: [], hechos: 0, oida: '', ayuda: '', destino: null, ultimaNota: 0, inicio: 0, reloj: null, fallos: 0 },
    grupo: null,
    copiado: '',
    agregar: { aviso: '', leyendo: false }, nuevo: null, foto: '',
  };

  const oido = crearOido({
    onNota: (ev) => alOir(ev),
    onNivel: (rms) => alNivel(rms),
    onDuda: (ev) => alDuda(ev),
    onCorte: () => { anotar('mic-cortado', { en: donde() }); pararRitmo(); callarTodo(); S.mic = 'apagado'; if (S.sesion) { if (S.sesion.fase === 'ritmo') { S.sesion.fase = 'listo'; S.sesion.ritmo = null; } S.sesion.capa = 'mic'; } render(); },
  });

  // ---------- utilidades DOM ----------
  const $ = (sel) => (raiz.querySelector ? raiz.querySelector(sel) : null);
  function pinta(sel, html) { const el = $(sel); if (el) el.innerHTML = html; }
  // La tecla equivocada que se oyó, en rojo un instante. Se apaga sola, también si la pantalla se redibuja; nunca encima de la pedida.
  // La acertada no se marca en el teclado: se apaga y en el mismo cuadro se enciende la siguiente (el acierto se ve en el pentagrama).
  let sono = null;
  function apagarSono() {
    const el = sono && $(`[data-tecla="${sono.p}"]`);
    if (el && el.classList) el.classList.remove('mal');
    sono = null;
  }
  function marcarMal(p) {
    apagarSono();
    if (p === notaEsperadaAhora()) return;
    const yo = sono = { p };
    const el = $(`[data-tecla="${p}"]`);
    if (el && el.classList) el.classList.add('mal');
    programar(() => { if (sono === yo) apagarSono(); }, SONO_MS);
  }
  // Los avisos («Oí Mi. Busca Sol») también se van solos.
  // Cada aviso es de una nota: si la nota que toca cambia, ya no se muestra.
  let aviso = 0, avisoTxt = '', avisoDe = '';
  const notaDe = () => { const o = objetivo(); return o ? `${S.sesion.leccion.pasoIndice}:${o.i}` : ''; };
  function avisar(html) {
    const o = $('#oida-lec'), yo = ++aviso;
    avisoTxt = html; avisoDe = notaDe();
    if (o) o.innerHTML = html;
    if (html) programar(() => { const e = $('#oida-lec'); if (yo !== aviso) return; avisoTxt = ''; if (e) e.innerHTML = ''; }, AVISO_MS);
  }
  // Total del castillo: las ★ de "Repasar dedos" no suman (es repaso del paso 1, ya contado en la lección).
  const SIN_TOTAL = new Set(['repaso-dedos']);
  const totalEstrellas = () => Object.entries(S.progreso.estrellas).reduce((a, [k, b]) => a + (SIN_TOTAL.has(k) ? 0 : Number(b) || 0), 0);
  function guardar() {
    let ok = guardarProgreso(storage, S.progreso);
    try { ok = ok && storage.getItem(CLAVE_PROGRESO) === JSON.stringify(S.progreso); } catch { ok = false; }
    S.noGuarda = !ok;
    familia.sincronizar();
    return ok;
  }
  function guardarAjustes() { S.noGuarda = !escribirJSON(storage, CLAVE_AJUSTES, ajustes); }

  // ---------- código de familia ----------
  const familia = crearFamilia({
    storage, pedir: env.fetch, ahora: ahoraAbs,
    leer: () => ({ estrellas: S.progreso.estrellas, canciones: S.canciones, avatar: S.progreso.avatar }),
    aplicar(u) {
      const antes = JSON.stringify([S.progreso.estrellas, S.progreso.avatar, S.canciones]);
      if (antes === JSON.stringify([u.estrellas, u.avatar, u.canciones])) return true;
      S.progreso.estrellas = u.estrellas;
      S.progreso.avatar = u.avatar;
      S.canciones = u.canciones;
      const ok = escribirJSON(storage, CLAVE_PROGRESO, S.progreso) && escribirJSON(storage, CLAVE_CANCIONES, S.canciones);
      S.noGuarda = !ok;
      // Solo se redibuja donde no estorba: nunca en la clase ni mientras se escribe.
      if (S.vista === 'castillo' || S.vista === 'canciones' || (S.vista === 'papa' && S.papa.tab === 'ajustes')) render();
      return ok;
    },
    alCambiar() { if (S.vista === 'familia' && !S.papa.entrando) render(); },
  });
  function textoCompartir() {
    const c = familia.codigo;
    return `Código de Notas Mágicas: ${c.slice(0, 4)}-${c.slice(4)}\n${enlace}`;
  }
  // Compartir va primero, sin esperar a la red: el navegador solo deja abrir «compartir» justo al tocar.
  async function compartirCodigo() {
    if (!familia.crear()) return render();
    S.papa.copiado = '';
    const text = textoCompartir();
    let salida = null;
    try { if (compartir) salida = compartir({ text }); else if (portapapeles?.writeText) salida = portapapeles.writeText(text); } catch (e) { salida = Promise.reject(e); }
    render();
    familia.sincronizar();
    if (!salida) return;
    try { await salida; if (!compartir) S.papa.copiado = 'Código copiado. Pégalo en un mensaje.'; } catch (e) { if (e?.name !== 'AbortError') S.papa.copiado = 'No se pudo compartir: anota el código.'; }
    if (S.vista === 'familia' && !S.papa.entrando) render();
  }
  async function usarCodigo() {
    if (S.papa.uniendo) return; // toque doble
    S.papa.uniendo = true;
    S.papa.errorCodigo = '';
    render();
    const intento = (S.papa.intento = (S.papa.intento || 0) + 1);
    const r = await familia.unirse(S.papa.codigo, () => S.papa.intento === intento);
    S.papa.uniendo = false;
    if (S.papa.intento !== intento) return; // canceló mientras esperaba
    if (r === 'ok') { S.papa.entrando = false; S.papa.codigo = ''; } else S.papa.errorCodigo = r;
    if (S.vista === 'familia') render();
  }

  // ---------- pantalla encendida (Wake Lock) en lección y Tocar la canción ----------
  let centinela = null, pidiendoWL = false;
  const quierePantalla = () => S.vista === 'leccion';
  function soltarPantalla() {
    const c = centinela;
    centinela = null;
    if (c && c.release) { try { const r = c.release(); if (r && r.catch) r.catch(() => {}); } catch { /* ya */ } }
  }
  let anotadoSinWL = false;
  function actualizarPantalla() {
    if (!wakeLock || !wakeLock.request) {
      if (quierePantalla() && !anotadoSinWL) { anotadoSinWL = true; anotar('pantalla-no-disponible'); }
      return;
    }
    if (!quierePantalla()) { soltarPantalla(); return; }
    if ((centinela && !centinela.released) || pidiendoWL || S.pantallaFallo) return;
    pidiendoWL = true;
    anotar('pantalla-pedida');
    let pedido;
    try { pedido = Promise.resolve(wakeLock.request('screen')); } catch (e) { pedido = Promise.reject(e); }
    pedido.then((c) => {
      pidiendoWL = false;
      centinela = c || null;
      anotar('pantalla-ok');
      // 'release' sin que la app la suelte = la perdió (pantalla oculta, batería, el sistema)
      if (c && c.addEventListener) c.addEventListener('release', () => { if (centinela === c) { centinela = null; anotar('pantalla-perdida'); actualizarPantalla(); } }); // se vuelve a pedir de una
      if (!quierePantalla()) soltarPantalla();
    }, (e) => { pidiendoWL = false; centinela = null; S.pantallaFallo = true; anotar('pantalla-negada', { error: e && e.name }); }); // sin permiso (p. ej. el marco): sigue sin romper
  }
  // El micrófono solo escucha en lección / Tocar la canción y en la zona de papá (calibrar).
  function controlarMic() {
    if (S.vista !== 'leccion' && S.vista !== 'papa' && S.vista !== 'sincronizar' && S.mic === 'escuchando') detenerMic();
  }
  function mudo(ms) { S.micMudoHasta = Math.max(S.micMudoHasta, ahora() + ms); }

  // ---------- render ----------
  // Llegó una versión nueva: se recarga en la pantalla de inicio, nunca a mitad de una clase.
  let recargar = null;
  function hayVersion(v, f) {
    if (String(v) === String(env.version)) return;
    if (S.vista === 'castillo' && !S.dejado) f(); else recargar = f;
  }
  // Lo que se estaba haciendo, para el botón «Volver» del menú.
  const nombreSesion = (s) => s.titulo || (s.tipo === 'leccion' ? `🎹 ${LECCIONES[s.cual].nombre}` : s.cancion ? `${s.cancion.emoji || '🎵'} ${s.cancion.nombre}` : '🖐️ Repasar dedos');
  function render() {
    if (S.vista !== 'castillo') S.dejado = null; // entró a otra cosa: el menú vuelve a decir «Seguir»
    controlarMic();
    let html = '';
    if (S.vista === 'princesa') html = ui.vistaPrincesa({ grupo: S.grupo, volver: S.progreso.avatar != null }); // desde el menú se puede volver sin escoger
    else if (S.vista === 'abrir-chrome') html = env.paginaPropia ? ui.vistaPermitirMic(S.ultimoErrorMic) : ui.vistaAbrirChrome({ enlace, copiado: S.copiado });
    else if (S.vista === 'sincronizar') html = ui.vistaSincronizar(datosSinc());
    else if (S.vista === 'castillo') {
      html = v23.menu({
        est: S.progreso.estrellas, total: totalEstrellas(), avatar: S.progreso.avatar ?? 0, mic: S.mic, ultimo: ajustes.ultimo, vuelve: S.dejado ? nombreSesion(S.dejado.sesion) : '',
        aviso: S.aviso, avisoTipo: S.avisoTipo, noGuarda: S.noGuarda, version: env.version || '',
      });
      if (recargar && !S.dejado) { const f = recargar; recargar = null; f(); }
    }
    else if (S.vista === 'lecciones') html = v23.lecciones(S.progreso.estrellas);
    else if (S.vista === 'partes') html = v23.partes(S.modulo, S.progreso.estrellas, S.manoModulo);
    else if (S.vista === 'cancion') html = v23.cancion({ id: S.cancionId, mano: S.mano, est: S.progreso.estrellas, aviso: S.avisoNota });
    else if (S.vista === 'previo') html = v23.previo(S.completa, ajustes.fondo || 'piano', ajustes.modo || 'espera');
    else if (S.vista === 'camino') html = v23.camino({ est: S.progreso.estrellas, total: totalEstrellas(), avatar: S.progreso.avatar ?? 0 });
    else if (S.vista === 'stickers') html = v23.stickers(S.progreso.estrellas);
    else if (S.vista === 'leccion') html = ui.vistaLeccion(datosLeccion());
    else if (S.vista === 'premio') html = ui.vistaPremio(S.premio);
    else if (S.vista === 'canciones') html = v23.canciones(S.progreso.estrellas, S.canciones);
    else if (S.vista === 'papa') html = ui.vistaPapa(datosPapa());
    else if (S.vista === 'agregar') html = ag.vistaAgregar(S.agregar);
    else if (S.vista === 'agregar-foto') html = ag.vistaFoto({ foto: S.foto, nombre: S.papa.nombre, texto: S.papa.texto, sinLeer: S.sinLeer });
    else if (S.vista === 'revisar') html = (S.nuevo?.hoja ? ag.vistaHoja : ag.vistaRevisa)({ ...S.nuevo, foto: S.foto, nombre: S.papa.nombre, sonando: !!sonando, noGuarda: S.noGuarda });
    else if (S.vista === 'familia') html = ui.vistaFamilia({ ...S.papa, codigoFamilia: familia.codigo, estado: familia.estado });
    raiz.innerHTML = html;
    if (S.vista === 'camino') $('.stop.aqui')?.scrollIntoView?.({ block: 'center' });
    if (S.sesion) S.sesion.entra = false; // las notas entran deslizándose una sola vez por paso
    actualizarPantalla();
  }
  function ir(vista) { S.vista = vista; render(); }

  function listaCanciones() {
    const est = (k) => Number(S.progreso.estrellas[k]) || 0;
    const base = CANCIONES.map((c) => {
      if (!c.conLeccion) return { ...c, estrellas: est('cancion:' + c.id) };
      // Estrellita: las ★ de la lección cuentan en su tarjeta (todas las lecciones con 3★ = 3★).
      const suma = TODOS_LOS_PASOS.reduce((a, p) => a + est(p.id), 0);
      return { ...c, estrellas: Math.max(est('cancion:' + c.id), Math.floor(suma / TODOS_LOS_PASOS.length)), leccion: { estrellas: suma, max: 5 * TODOS_LOS_PASOS.length } };
    });
    return base.concat(S.canciones.map((c) => ({ ...c, conLeccion: false, estrellas: S.progreso.estrellas['cancion:' + c.id] || 0 })));
  }
  const buscarCancion = (id) => listaCanciones().find((c) => c.id === id) || null;

  // ---------- micrófono ----------
  async function permisoMic() {
    try { const r = permisos && permisos.query ? await permisos.query({ name: 'microphone' }) : null; return (r && r.state) || null; } catch { return null; }
  }
  function resumenSesion() {
    const s = S.sesion;
    return s ? { tipo: s.tipo, cancionId: s.cancion ? s.cancion.id : null, modo: s.modo, cual: s.cual, desde: s.tipo === 'leccion' ? s.leccion.pasoIndice : 0, salida: s.salida } : null;
  }
  // trasPausa: se re-enciende solo al volver a la pantalla; si no se puede, botón grande "Seguir escuchando".
  async function pedirMic({ trasPausa = false } = {}) {
    if (S.mic === 'escuchando' || S.mic === 'pidiendo') return S.mic === 'escuchando';
    S.mic = 'pidiendo';
    const reg = leerJSON(ses, CLAVE_MIC, {});
    const pedidos = (Number(reg.pedidos) || 0) + 1;
    escribirJSON(ses, CLAVE_MIC, { pedidos });
    anotar('mic-pedido', { vez: pedidos, tras_pausa: trasPausa || undefined });
    // claude.ai: el primer permiso falla y la página se recarga; esto deja volver al mismo sitio.
    escribirJSON(ses, CLAVE_VOLVER, { t: ahoraAbs(), vista: S.vista, sesion: resumenSesion() });
    render();
    const turno = S.micTurno = (S.micTurno || 0) + 1;
    try {
      await oido.iniciar();
      // se apagó mientras abría (o ya hay otro pedido): este no dice que oye
      if (turno !== S.micTurno || oido.escuchando === false) return false;
      S.mic = 'escuchando';
      S.micPermitido = true;
      S.aviso = null;
      escribirJSON(ses, CLAVE_MIC, { pedidos: 0 });
      anotar('mic-ok');
      esperarMic();
    } catch (e) {
      if (turno !== S.micTurno) return false;
      S.ultimoErrorMic = e && e.name;
      let permiso = null;
      if (trasPausa) {
        S.mic = 'apagado';
        if (S.sesion) S.sesion.capa = 'seguir';
      } else {
        S.mic = 'error';
        let tipo = 'negado';
        if (e && e.name === 'NotAllowedError') {
          const estado = await permisoMic();
          permiso = estado;
          if (estado !== 'denied' && pedidos <= 1) tipo = 'otra';
        }
        S.aviso = 'mic';
        S.avisoTipo = tipo;
        if (tipo === 'negado') { pararRelojSinc(); S.aviso = null; S.vista = 'abrir-chrome'; }
      }
      anotar('mic-error', { error: (e && e.name) || 'Error', permiso: permiso || undefined, aviso: trasPausa ? 'seguir' : S.avisoTipo });
    }
    borrarClave(ses, CLAVE_VOLVER);
    const ok = S.mic === 'escuchando';
    render();
    if (ok) arrancarFase(); // lo que esperaba al micrófono (presentación, luz) empieza ahora
    return ok;
  }
  function detenerMic() {
    if (S.mic === 'escuchando' || S.mic === 'pidiendo') { try { oido.detener(); } catch { /* ya */ } S.mic = 'apagado'; }
  }
  // Le dice al detector qué nota esperar (busca solo esa).
  // La nota que hay que tocar ahora: { i, p, dedo }. De aquí salen la tecla encendida, su globo, la manito, el dedo, el texto y lo que espera el oído.
  function objetivo() {
    const s = S.sesion;
    if (!s || S.vista !== 'leccion') return null;
    const notas = s.leccion.paso.notas;
    const i = s.fase === 'tocar' ? s.leccion.notaEsperada?.indice : s.fase === 'listo' ? 0 : s.fase === 'ritmo' && s.ritmo ? s.ritmo.objetivo(ahora()) : null;
    return i == null ? null : { i, p: notas[i].p, dedo: notas[i].dedo };
  }
  function notaEsperadaAhora() {
    if (S.vista === 'sincronizar') return S.sinc.objetivos[S.sinc.hechos] || null;
    return objetivo()?.p || null;
  }
  function esperarMic() {
    if (S.mic !== 'escuchando') return;
    const p = notaEsperadaAhora();
    oido.esperar(p ? pAMidi(p) : null);
  }
  function donde() {
    const s = S.sesion;
    if (!s || S.vista !== 'leccion') return S.vista;
    return `${s.tipo}:${s.leccion.pasoIndice + 1}:${s.fase}`;
  }
  function alOir(ev) {
    if (!ev || ahora() < S.micMudoHasta) return;
    if (S.vista === 'leccion' && S.sesion?.fase === 'intro') return; // mientras la app explica o toca, no evalúa nada
    const p = midiAP(ev.midi);
    const esperada = S.vista === 'leccion' ? notaEsperadaAhora() : null;
    // Una nota a más de una octava de la pedida (que no sea la misma en otra octava) casi siempre es una voz o un ruido: no es error suyo.
    if (esperada && Math.abs(ev.midi - pAMidi(esperada)) > 12 && !otraOctava(p, esperada)) { anotar('lejos', { nota: p, espera: esperada, paso: donde() }); return; }
    anotar('nota-oida', {
      nota: p, cents: Number.isFinite(ev.cents) ? ev.cents : undefined,
      esp: esperada ? (typeof ev.esperada === 'boolean' ? ev.esperada : pAMidi(esperada) === ev.midi) : undefined,
      espera: esperada || undefined, paso: donde(),
    });
    if (S.vista === 'sincronizar') return oirSinc(p);
    if (S.vista === 'leccion' && (rebote(p) || sigueAbajo(p))) return;
    if (S.vista === 'leccion') {
      avisar(!esperada || S.sesion?.fase === 'ritmo' || pAMidi(esperada) === ev.midi ? '' : otraOctava(p, esperada) ? textoOctava(p, esperada) : `Oí ${ui.nombreNotaColor(p)}. Busca ${ui.nombreNotaColor(esperada)}`);
    }
    if (S.vista === 'papa') {
      S.papa.oida = ui.nombreNota(p) + ' (' + p + ')';
      const el = $('#oida');
      if (el) el.textContent = S.papa.oida;
      return;
    }
    // al ritmo: la primera nota, tocada en el piano, arranca la cuenta
    if (S.vista === 'leccion' && S.sesion?.fase === 'listo' && solo() && !S.sesion.capa && !S.aviso) { if (esperada && pAMidi(esperada) === ev.midi) empezarRitmo(); return; }
    entrada(p, ev.desde);
  }
  // Misma nota en otra octava: se dice claro cuál buscar.
  function otraOctava(p, meta) { const a = pAMidi(p), b = pAMidi(meta); return a != null && b != null && a !== b && (a - b) % 12 === 0; }
  function textoOctava(p, meta) { return `Oí un ${ui.nombreNotaColor(p)}, pero más ${pAMidi(p) > pAMidi(meta) ? 'agudo' : 'grave'}. Busca el que brilla.`; }
  // El oído no está seguro de qué tecla sonó: no cuenta como acierto ni error; pide repetir.
  function alDuda(ev = {}) {
    if (ahora() < S.micMudoHasta) return;
    anotar('nota-duda', { paso: donde(), mejor: ev.mejor ?? undefined });
    const txt = 'No la oí bien, tócala otra vez';
    if (S.vista === 'sincronizar' && S.mic === 'escuchando' && S.sinc.hechos < S.sinc.objetivos.length) {
      S.sinc.ultimaNota = ahora(); S.sinc.oida = ''; S.sinc.ayuda = 'duda'; render(); esperarMic(); return;
    }
    // En la clase solo pide repetir si lo que sonó se parece a la nota pedida; hablar cerca o golpear la mesa no interrumpe.
    const esp = S.vista === 'leccion' && S.sesion?.fase === 'tocar' ? pAMidi(notaEsperadaAhora()) : null;
    if (esp != null && ev.mejor != null && (Math.abs(ev.mejor - esp) <= 4 || Math.abs(ev.mejor - esp) % 12 === 0)) avisar('Tócala otra vez'); // también si la confundió de octava: que no quede muda
  }
  function alNivel(rms) {
    const v = Math.max(0, Math.min(1, (Math.log10(Math.max(rms, 1e-5)) + 4) / 3.3));
    const n = $('#nivel');
    if (n && n.style) n.style.width = Math.round(v * 100) + '%';
    const m = $('#mic-ind');
    if (m && m.style && m.style.setProperty) m.style.setProperty('--nivel', v.toFixed(2));
  }

  // ---------- sesiones (lección, repaso, canción) ----------
  // Con el micrófono oyendo, la clase avanza sola: nadie tiene que tocar la pantalla entre paso y paso.
  const solo = () => !pruebaToques && S.mic === 'escuchando';
  function avanzaSolo(cond, f, ms) { programar(() => { if (solo() && cond()) f(); }, ms); }
  function faseInicial(paso) {
    return paso.tipo === 'nota' ? 'intro' : paso.tipo === 'final' ? 'listo' : 'tocar';
  }
  function iniciarSesion(tipo, { cancion = null, modo = 'espera', desde = 0, cual = 0, salida = 'castillo', capaMic = false, pasos: dados = null, titulo = '' } = {}) {
    let pasos;
    pararFondo();
    if (tipo === 'parte') pasos = dados;
    else if (tipo === 'leccion') pasos = (LECCIONES[cual] || LECCIONES[0]).pasos;
    else if (tipo === 'repaso') pasos = [pasoRepaso(S.progreso.estrellas)]; // solo lo que ya se le enseñó; su propio id
    else {
      pasos = [{
        id: 'cancion-' + cancion.id, tipo: modo === 'ritmo' ? 'final' : 'trocito', titulo: cancion.nombre,
        notas: cancion.notas.map((n) => ({ ...n, dedo: n.dedo || 1 })), acompana: cancion.acompana,
      }];
    }
    const leccion = new Leccion(pasos);
    for (let k = 0; k < desde && k < pasos.length - 1; k++) {
      // Lección reanudada: los pasos ya hechos entran con lo guardado (el premio y los medidores salen del total).
      const e = Number(S.progreso.estrellas[pasos[k].id]) || 0;
      if (e > 0) { leccion.completados[k] = true; leccion.errores[k] = erroresDeEstrellas(e); }
      leccion.siguientePaso();
    }
    S.sesion = {
      tipo, cual, cancion, modo, salida, leccion, dados: pasos, titulo, demo: null, entra: true, turno: 0, fase: faseInicial(leccion.paso), ritmo: null, tempo: tempoDe(cancion),
      capa: null, raf: null, sigAcorde: 0, ultimoAcorde: null, ultimaVista: '', ultimoTic: null,
    };
    S.premio = null;
    S.vista = 'leccion';
    const s = S.sesion;
    if (S.mic !== 'escuchando') {
      if (S.micPermitido) pedirMic(); // ya dio permiso: se vuelve a encender con este toque
      else if (!pruebaToques && (capaMic || (S.mic !== 'error' && !S.capaMicVista))) { s.capa = 'mic'; S.capaMicVista = true; }
    }
    render();
    arrancarFase();
  }

  // ---------- lo que pasa solo al empezar cada paso ----------
  const enClase = (s) => s.tipo !== 'cancion';
  // ---------- música de fondo de la canción completa ----------
  let fondo = null;
  function pararFondo() { if (fondo) { fondo.parar(); fondo = null; } }
  function tocarFondo() {
    const s = S.sesion, ctx = sonido.contexto?.();
    pararFondo();
    if (!s || !s.cancion?.fondo || !ctx) return;
    fondo = crearFondo(ctx); fondo.iniciar(s.cancion.fondo, s.tempo, { mic: S.mic !== 'apagado' });
  }
  // ---------- «Repite lo que oyes»: la app toca y luego escucha ----------
  function repetirOir(voy, ms) {
    const s = S.sesion, yo = s.turno, L = s.leccion;
    programar(() => { if (S.sesion === s && s.turno === yo && s.fase === 'tocar' && !tapada(s) && `${L.pasoIndice}:${L.notaIndice}` === voy) hacerOir(); }, ms);
  }
  function hacerOir() {
    const s = S.sesion, yo = s.turno, notas = s.leccion.paso.notas.slice(s.leccion.notaIndice); // solo lo que falta
    mudo(notas.length * 650 + MUDO_TRAS_SONIDO_MS);
    const L = s.leccion, voy = `${L.pasoIndice}:${L.notaIndice}`;
    const sigue = () => S.sesion === s && s.turno === yo && s.fase === 'tocar' && !tapada(s);
    notas.forEach((n, i) => programar(() => { if (sigue()) sonido.tocarNota(n.p); }, 200 + i * 650));
    // Ella no lee: si no toca, vuelve a sonar sola.
    repetirOir(voy, notas.length * 650 + 9000);
  }
  function tempoDe(cancion) { return ((cancion && cancion.tempo) || 72) * velocidad(); }
  function velocidad() { const v = Number(ajustes.velocidad); return v >= VEL.min && v <= VEL.max ? v : VEL.inicial; }
  function cambiarVelocidad(pasos) {
    const s = S.sesion, v = Math.round((velocidad() + pasos * VEL.paso) * 100) / 100;
    if (!s || v < VEL.min || v > VEL.max) return;
    ajustes.velocidad = v; guardarAjustes();
    s.tempo = tempoDe(s.cancion);
    if (s.fase === 'ritmo') { pararRitmo(); empezarRitmo(); } else render(); // a mitad: vuelve a entrar desde el principio, sin contar error
  }
  const tapada = (s) => !!(s.capa || S.aviso);
  function arrancarFase() {
    const s = S.sesion;
    if (!s || S.vista !== 'leccion') return;
    if (s.fase === 'fin' && (!s.capa || s.capa === 'fin')) { if (solo()) siguientePaso(); return; } // el paso terminó con la app oculta
    if (tapada(s)) return;
    if (!pruebaToques && S.mic !== 'escuchando') return; // empieza cuando ya puede oír
    s.turno++;
    if (s.fase === 'intro') return empezarDemo();
    if (s.fase === 'tocar' && s.leccion.paso.oido) hacerOir();
    if (s.fase === 'listo' && arrancaSola(s)) {
      const yo = s.turno;
      mudo(30000);
      voz.decir(textoLuz(s), () => { S.micMudoHasta = 0; if (S.sesion === s && s.turno === yo && s.fase === 'listo' && !tapada(s)) empezarRitmo(); });
    }
    esperarMic();
  }
  // Pasos con luz: arrancan solos. Si nadie tocó nada, esperan a que ella toque la primera nota.
  const arrancaSola = (s) => solo() && enClase(s) && !(s.repite && !s.repite.aciertos);
  const textoLuz = (s) => (s.repite ? `Tocaste ${s.repite.aciertos} de ${s.repite.total}. ¡Otra vez!` : 'Toca cuando lleguen a la luz');
  // ---------- presentación de una nota nueva (js/demo.js): la app habla y toca; no evalúa hasta que termina ----------
  const guionDe = (paso) => (paso.guia ? guionAcompana(paso.notaNueva, paso.notas[0].dedo) : guionDemo(paso.notaNueva, paso.notas[0].dedo, paso.notas[0].mano));
  // En la presentación de la nota que acompaña se ve su frase entera, con la cinta y la melodía clarita.
  const vistaGuia = ({ guia }) => ({ ...guia, gris: true, izqAct: guia.iz });
  function empezarDemo() {
    const s = S.sesion, paso = s.leccion.paso, guion = guionDe(paso), yo = s.turno;
    const sigue = () => S.sesion === s && s.turno === yo && s.fase === 'intro' && S.vista === 'leccion' && !tapada(s);
    const poner = (i) => {
      if (!sigue()) return;
      if (i >= guion.length) return acabarDemo();
      const e = guion[i];
      s.demo = { i, p: paso.notaNueva, dedo: paso.notas[0].dedo, escena: e };
      if (i === 0 || e.pen.chulo) render(); else pintarDemo();
      const seguir = () => programar(() => poner(i + 1), e.ms || 0);
      if (e.suena) sonido.tocarNota(e.suena);
      if (e.t) voz.decir(e.t, () => { if (sigue()) seguir(); }); else seguir();
    };
    poner(0);
  }
  // Cambia solo lo necesario, para que el teclado se acerque y se aleje con suavidad.
  function pintarDemo() {
    const { p, escena } = S.sesion.demo;
    if (!S.sesion.leccion.paso.guia) pinta('#zona-penta', ui.pentDemo(p, escena.pen));
    pinta('#zona-subt', ui.esc(escena.t));
    const z = $('#zona-teclado');
    if (z) z.className = 'teclado ' + escena.tec;
  }
  function acabarDemo() {
    const s = S.sesion;
    voz.callar(); sonido.silenciar();
    s.demo = null;
    s.fase = 'tocar';
    s.entra = true;
    render();
    mudo(MUDO_TRAS_VOZ_MS);
    arrancarFase();
  }
  function callarTodo() { voz.callar(); if (S.sesion) { S.sesion.turno++; S.sesion.demo = null; } S.micMudoHasta = 0; }

  function datosLeccion() {
    const s = S.sesion, L = s.leccion, paso = L.paso;
    const total = L.pasos.length;
    const esCancion = s.tipo === 'cancion';
    const titulo = s.titulo ? s.titulo : esCancion ? `${s.cancion.emoji || '🎵'} ${s.cancion.nombre}` : s.tipo === 'repaso' ? '🔁 Repasar dedos' : `${LECCIONES[s.cual].emoji} ${LECCIONES[s.cual].nombre} · ${paso.titulo}`;
    let progreso;
    if (total > 1) progreso = { n: L.pasoIndice + (L.completados[L.pasoIndice] ? 1 : 0), total, txt: `${L.pasoIndice + 1}/${total}` };
    else progreso = { n: L.notaIndice, total: paso.notas.length, txt: `${Math.min(L.notaIndice + 1, paso.notas.length)}/${paso.notas.length}` };

    const notas = paso.notas, R = s.ritmo, obj = objetivo();
    let demo = null, viaje = null, consigna = obj ? `Toca la nota ${ui.nombreNota(obj.p)}` : '';
    if (s.fase === 'intro') {
      demo = s.demo || { p: paso.notaNueva, dedo: paso.notas[0].dedo, escena: guionDe(paso)[0] };
      consigna = ui.esc(demo.escena.t);
    } else if (s.fase === 'ritmo' || s.fase === 'listo') {
      if (s.fase === 'listo' && arrancaSola(s)) consigna = textoLuz(s);
      let acc = 0;
      const pulsos = notas.map((n) => { const a = acc; acc += (n.dur || 1) + (n.sil || 0); return a; });
      viaje = { pulsos, total: acc, pos: posViaje() };
    } else if (!obj) consigna = '¡Muy bien!';
    const hecho = (i) => (viaje ? !!R && R.aciertos.has(i) : s.fase === 'fin' || i < L.notaIndice);
    const estados = notas.map((_, i) => (demo ? '' : hecho(i) ? 'hecho' : obj && i === obj.i ? 'act' : viaje && R && R.perdidas.has(i) ? 'perdida' : ''));
    const idx = obj ? obj.i : notas.length - 1;
    const pg = ui.pagina(notas.length, idx, ui.PENTA.maxNotas);
    const vis = (viaje ? notas : notas.slice(pg.desde, pg.hasta)).map((n, i) => ({ ...n, st: estados[(viaje ? 0 : pg.desde) + i] }));
    // barras de compás cada 4 pulsos (solo canciones con duraciones)
    const barras = (paso.barras || []).map((b) => b - pg.desde).filter((b) => b > 0);
    if (!paso.barras && (paso.tipo === 'trocito' || paso.tipo === 'final')) {
      let acc = 0;
      vis.forEach((n, i) => { if (i > 0 && acc > 0 && acc % 4 === 0) barras.push(i); acc += n.dur || 1; });
    }
    // La izquierda como la profesora: qué toca ahora, qué se queda abajo.
    let acompana = demo && paso.guia ? vistaGuia(paso) : null, queda = null;
    if (paso.acompana && !viaje) {
      acompana = momento(paso.acompana, notas, obj ? obj.i : notas.length);
      if (acompana.queda >= 0) queda = acompana.izq[acompana.queda];
      consigna = consignaAcompana(acompana);
    }
    // «Repite lo que oyes»: no se le muestra la nota; tras dos fallos, sí.
    const aCiegas = !!paso.oido && s.fase === 'tocar' && L.errores[L.pasoIndice] < 1;
    if (aCiegas) consigna = '👂 Repite lo que oyes';
    let capa = s.capa;
    if (S.aviso === 'mic') capa = 'aviso';
    return {
      avisoTipo: S.avisoTipo, solo: !pruebaToques, atras: L.pasoIndice > 0, repite: s.repite || null,
      titulo, progreso, musica: sonido.musica, mic: S.mic, fase: s.fase, consigna, notasPenta: aCiegas ? vis.filter((n) => n.st === 'hecho') : vis,
      penta: { barras: aCiegas ? [] : barras }, conIzq: notas.some((n) => n.mano === 'i'), soloIzq: notas.every((n) => n.mano === 'i'), dedo: aCiegas ? null : obj?.dedo ?? null, teclaOn: aCiegas ? null : obj?.p ?? null,
      colores: ajustes.colores !== false, botonColores: botonColores(ajustes.colores !== false), capa, demo, viaje, guia: !enClase(s),
      arrancaSola: arrancaSola(s), primera: notas[0].p, entra: s.entra,
      acompana, teclado: { queda, mal: sono ? sono.p : '', otra: !!obj && obj.i > 0 && notas[obj.i - 1].p === obj.p && hecho(obj.i - 1) }, aviso: avisoDe === notaDe() ? avisoTxt : '',
      fin: { estrellas: L.estrellasPaso(L.pasoIndice) }, chulo: (s.chulo || 0) > ahora(), ritmo: { vel: velocidad(), min: VEL.min, max: VEL.max },
      animar: !reducido,
    };
  }

  // Pulso que está pasando por la barra de luz (negativo antes de la primera nota).
  function posViaje() {
    const R = S.sesion.ritmo;
    return R && R.t0 != null ? (ahora() - R.t0) / R.pulsoMs : -ENTRADA_PULSOS;
  }

  const demoraOido = () => (pruebaToques ? 0 : DEMORA_OIDO_MS);
  // Una nota llegó (del micrófono o de la pantalla).
  function entrada(p, hace = demoraOido()) { // hace: milisegundos desde el golpe
    const s = S.sesion;
    if (!s || S.vista !== 'leccion' || s.capa || S.aviso) return;
    if (s.fase === 'tocar') {
      const L = s.leccion, i = L.notaIndice, notas = L.paso.notas;
      if (rebote(p) || sigueAbajo(p)) return;
      const pedida = notaEsperadaAhora();
      const res = L.tocar(p);
      if (pedida) avance({ tipo: 'nota', p: pedida, ok: res.ok });
      if (res.ok) {
        s.ultima = { p, t: ahora() }; s.chulo = 0; apagarSono();
        // Entre nota y nota la app se queda callada: así oye dos teclas iguales seguidas y no se oye a sí misma.
        if (res.pasoTerminado) { sonido.ding(); if (S.mic !== 'escuchando') sonido.acorde(acordePara(notas, i), 0.9); mudo(MUDO_TRAS_SONIDO_MS); terminarPaso(); }
        else { render(); esperarMic(); if (L.paso.oido) repetirOir(`${L.pasoIndice}:${L.notaIndice}`, 9000); }
      } else {
        if (L.paso.oido && L.errores[L.pasoIndice] === 1) render(); // ya falló: se le muestra cuál es
        marcarMal(p); // error contado por Leccion; sin sonido feo
      }
    } else if (s.fase === 'ritmo' && s.ritmo) {
      const r = s.ritmo.tocar(p, ahora() - hace); // el golpe fue antes del aviso
      if (r.ok) { avance({ tipo: 'nota', p, ok: true }); apagarSono(); refrescarRitmo(true); }
      else if (s.ritmo.notas[(objetivo()?.i ?? s.ritmo.notas.length) - 1]?.p == null || pAMidi(s.ritmo.notas[(objetivo()?.i ?? s.ritmo.notas.length) - 1].p) !== pAMidi(p)) marcarMal(p); // la nota que acaba de pasar no es otra tecla: solo llegó tarde
      esperarMic();
    }
  }

  // La nota recién acertada que vuelve a oírse enseguida, cuando ya se pide otra: rebote o eco, no un error.
  function rebote(p) {
    const s = S.sesion, u = s && s.ultima;
    return !!u && s.fase === 'tocar' && u.p === p && pAMidi(notaEsperadaAhora()) !== pAMidi(p) && ahora() - u.t < REPITE_MS;
  }
  // La nota de la izquierda que sigue abajo puede volver a oírse mientras toca la derecha o al pasar a la siguiente: no es un error.
  function sigueAbajo(p) {
    const L = S.sesion?.leccion, A = L?.paso?.acompana, n = A && L.paso.notas[L.notaIndice];
    return !!n && pAMidi(n.p) !== pAMidi(p) && L.paso.notas.slice(0, L.notaIndice).filter((x) => x.iz != null).at(-1)?.p === p;
  }
  function avance(ev) { try { registrar(storage, ev, ahoraAbs()); } catch { /* el avance nunca rompe la app */ } }
  function guardarPaso(i) {
    const s = S.sesion, L = s.leccion;
    const est = L.estrellasPaso(i);
    const clave = s.tipo === 'cancion' ? s.cancion.clave || 'cancion:' + s.cancion.id : L.pasos[i].id;
    S.progreso.estrellas[clave] = Math.max(Number(S.progreso.estrellas[clave]) || 0, est);
    const completa = /^c-(\w+)-\w-completa$/.exec(clave);
    if (completa) avance({ tipo: 'completa', id: completa[1] });
    anotar('paso', { paso: s.tipo === 'cancion' ? 'cancion' : L.pasos[i].id, notas: L.pasos[i].notas.length, errores: L.errores[i], estrellas: est, ritmo: s.ritmo ? `${s.ritmo.aciertos.size}/${s.ritmo.notas.length}` : undefined });
    if (s.tipo !== 'cancion') {
      const o = L.resumen().objetivos;
      for (const k of Object.keys(o)) S.progreso.objetivos[k] = Math.max(Number(S.progreso.objetivos[k]) || 0, o[k]);
    } else {
      const n = L.pasos[0].notas.length;
      const v = s.ritmo ? Math.round((100 * s.ritmo.aciertos.size) / n) : Math.round((100 * n) / (n + L.errores[0]));
      S.progreso.objetivos.tocar = Math.max(Number(S.progreso.objetivos.tocar) || 0, v);
    }
    guardar();
  }

  function terminarPaso() {
    const s = S.sesion, L = s.leccion;
    guardarPaso(L.pasoIndice);
    esperarMic();
    if (L.terminada) return irPremio();
    s.fase = 'fin';
    s.capa = 'fin';
    render();
    const paso = L.pasoIndice, sig = L.pasos[paso + 1];
    // La primera tecla del paso siguiente se enciende casi enseguida; el chulo sigue un instante encima, sin tapar nada.
    // Si lo que sigue es la explicación de una nota nueva, primero termina la celebración.
    avanzaSolo(() => S.sesion === s && s.fase === 'fin' && (!s.capa || s.capa === 'fin') && L.pasoIndice === paso && S.vista === 'leccion', () => {
      if (!sig || faseInicial(sig) === 'intro') return siguientePaso();
      s.chulo = ahora() + CELEBRA_MS;
      siguientePaso(true);
      programar(() => { if (S.sesion === s && s.chulo && ahora() >= s.chulo) { s.chulo = 0; const c = $('.capa-chulo'); if (c && c.remove) c.remove(); } }, CELEBRA_MS);
    }, sig && faseInicial(sig) !== 'intro' ? SIGUE_MS : CELEBRA_MS);
  }

  function irPremio() {
    const s = S.sesion, L = s.leccion;
    pararRitmo();
    pararFondo();
    callarTodo();
    detenerMic();
    const r = L.resumen();
    const hechas = r.estrellas.filter((e) => e > 0);
    const estrellas = hechas.length ? Math.round(hechas.reduce((a, b) => a + b, 0) / hechas.length) : 0;
    const obj = {};
    for (const k of ['dedos', 'leer', 'tocar']) obj[k] = s.tipo === 'cancion' || r.objetivos[k] == null ? Number(S.progreso.objetivos[k]) || 0 : r.objetivos[k];
    let extra = '';
    if (s.ritmo) extra = `${s.ritmo.aciertos.size} de ${s.ritmo.notas.length} notas`;
    const sig = s.tipo === 'leccion' ? LECCIONES[s.cual + 1] : null;
    S.premio = { siguiente: sig ? `Seguir: ${sig.nombre}` : '', titulo: s.tipo === 'leccion' && sig ? `¡Ya sabes ${LECCIONES[s.cual].nombre}!` : '¡Muy bien!', estrellas, objetivos: obj, sticker: ui.STICKERS[totalEstrellas() % ui.STICKERS.length], extra, resumen: r };
    S.vista = 'premio';
    render();
  }

  function siguientePaso(sigueSonando = false) {
    const s = S.sesion, L = s.leccion;
    s.capa = null;
    s.repite = null;
    if (!L.siguientePaso()) return irPremio();
    entrarPaso(sigueSonando === true);
  }

  function repetirPaso(anterior = false) {
    const s = S.sesion;
    pararRitmo();
    if (!(anterior && s.leccion.pasoAnterior())) s.leccion.repetirPaso();
    s.capa = null;
    s.repite = null;
    entrarPaso();
  }
  function entrarPaso(sigueSonando = false) {
    const s = S.sesion, mudoHasta = S.micMudoHasta;
    callarTodo();
    if (sigueSonando) S.micMudoHasta = mudoHasta; else sonido.silenciar(); // la campanita termina, y el micrófono no la oye
    s.ultima = null;
    s.ritmo = null; s.entra = true;
    S.pantallaFallo = false; // si la tableta negó la pantalla encendida, se vuelve a pedir en cada paso
    s.fase = faseInicial(s.leccion.paso);
    apagarSono(); avisoTxt = '';
    render();
    arrancarFase();
  }

  // ---------- modo al ritmo ----------
  function empezarRitmo() {
    const s = S.sesion, paso = s.leccion.paso;
    const pulso = 60000 / s.tempo;
    s.ritmo = new ModoRitmo(paso.notas, { tempo: s.tempo, ventanaMs: Math.min(700, Math.round(pulso * 0.48)) });
    s.ritmo.iniciar(ahora() + ENTRADA_PULSOS * pulso); // la primera nota viene viajando
    s.fase = 'ritmo';
    s.sigAcorde = 0;
    s.ultimoAcorde = null;
    s.ultimoTic = null;
    render();
    s.ultimaVista = `${objetivo()?.i ?? -1}|0|0`; // ya quedó pintada
    esperarMic();
    s.raf = cuadro(tick);
  }
  function pararRitmo() {
    const s = S.sesion;
    if (s && s.raf != null) { cancelarCuadro(s.raf); s.raf = null; }
  }
  function refrescarRitmo(forzar = false) {
    const s = S.sesion;
    if (!s || !s.ritmo) return;
    const R = s.ritmo, o = objetivo()?.i ?? -1, firma = `${o}|${R.aciertos.size}|${R.perdidas.size}`;
    if (forzar || firma !== s.ultimaVista) {
      const d = datosLeccion();
      pinta('#zona-penta', ui.pentViaje(d.notasPenta, d.viaje));
      // el teclado solo se repinta si cambió la nota: así la luz del borde no vuelve a empezar a mitad de una
      if (forzar || String(o) !== String(s.ultimaVista).split('|')[0]) { pinta('#zona-teclado', ui.teclado(d.teclaOn, d.dedo, d.teclado)); pinta('#zona-consigna', d.consigna); }
      s.ultimaVista = firma;
      esperarMic();
    } else {
      const v = $('#viaje');
      if (v && v.setAttribute) v.setAttribute('transform', `translate(${ui.xViaje(posViaje())} 0)`);
    }
  }
  function tick() {
    const s = S.sesion;
    if (!s || s.fase !== 'ritmo' || !s.ritmo || S.vista !== 'leccion') return;
    s.raf = null;
    const R = s.ritmo, t = ahora();
    const r = R.actualizar(t - demoraOido()); // el oído avisa tarde: una nota tocada a tiempo todavía puede estar en camino
    if (t < R.t0) { // cuenta para empezar
      const k = Math.ceil((R.t0 - t) / R.pulsoMs);
      if (k !== s.ultimoTic) { s.ultimoTic = k; sonido.tic(); mudo(MUDO_TRAS_TIC_MS); }
    }
    // Acompañamiento al tempo: un acorde al empezar cada nota (si falta, repite el último).
    while (s.sigAcorde < R.notas.length && t >= R.inicios[s.sigAcorde]) {
      const n = R.notas[s.sigAcorde];
      const ac = n.acorde || s.ultimoAcorde || acordePara(R.notas, s.sigAcorde);
      s.ultimoAcorde = ac;
      // Oyendo por el micrófono no hay acordes: con el acorde al 20 % de la tecla ya se pierden notas (medido con el Casio).
      if (S.mic !== 'escuchando') sonido.acorde(ac, ((n.dur || 1) * R.pulsoMs * 0.95) / 1000);
      s.sigAcorde++;
    }
    refrescarRitmo();
    if (r.terminado || (R.aciertos.size === 0 && R.perdidas.size >= 4)) return terminarRitmo(); // nadie está tocando: no sigue sola
    s.raf = cuadro(tick);
  }
  function terminarRitmo() {
    const s = S.sesion, L = s.leccion, i = L.pasoIndice;
    pararRitmo();
    const pz = s.ritmo.puntaje();
    // Sin tocar, o con menos de 6 de cada 10 notas a tiempo, el paso NO se aprueba ni se guarda: se repite.
    if (pz.aciertos / pz.total < RITMO_MINIMO) {
      anotar('ritmo-repite', { aciertos: pz.aciertos, total: pz.total });
      s.ritmo = null;
      s.fase = 'listo';
      s.repite = { aciertos: pz.aciertos, total: pz.total };
      render();
      arrancarFase();
      return;
    }
    s.repite = null;
    // Leccion no tiene método para cerrar un paso en modo al ritmo: se marca con su estado público.
    L.completados[i] = true;
    L.errores[i] = erroresDeRitmo(pz);
    terminarPaso();
  }

  // ---------- zona de papá ----------
  function datosPapa() {
    return {
      ...S.papa, resultado: parsearNotas(S.papa.texto), toques: ajustes.toques, canciones: S.canciones,
      mic: S.mic, aviso: S.aviso, avisoTipo: S.avisoTipo, noGuarda: S.noGuarda,
      registro: { n: reg.lista.length, ...S.papa.registro },
      avanceHTML: S.papa.tab === 'avance' ? vistaAvance(resumenAvance(storage, ahoraAbs())) : '',
    };
  }
  // Copiar el registro: portapapeles; si falla (p. ej. dentro de un marco), cuadro con el texto para seleccionarlo.
  async function copiarRegistro() {
    const texto = reg.texto();
    let ok = false;
    try {
      if (portapapeles && portapapeles.writeText) { await portapapeles.writeText(texto); ok = true; }
    } catch { ok = false; }
    S.papa.registro = ok ? { estado: 'copiado' } : { estado: 'manual', texto };
    render();
    return ok;
  }
  // Misma clave y saneado para todo lo que entra a las canciones de papá. Devuelve false si no quedó guardado.
  function meterCancion(c) {
    S.canciones = S.canciones.concat([c]);
    S.noGuarda = !escribirJSON(storage, CLAVE_CANCIONES, S.canciones); // comprobado releyendo
    return !S.noGuarda;
  }
  function guardarCancion() {
    const nombre = (S.papa.nombre || '').trim() || 'Mi canción';
    const c = nuevaCancion(nombre, S.papa.texto);
    if (!c.notas.length) return null; // sin notas (o 2.º toque de un toque doble): no borra el "Guardada"
    c.notas = ag.conservarDuraciones(c.notas, S.papa.original);
    if (S.papa.original) c.tempo = S.papa.tempo;
    const { desconocidos, ...limpia } = c;
    meterCancion(limpia);
    familia.sincronizar();
    S.papa.guardada = nombre;
    S.papa.texto = '';
    S.papa.nombre = '';
    S.papa.original = null;
    render();
    return limpia;
  }

  // ---------- agregar canción y revisar antes de guardar ----------
  let turnoArchivo = 0, sonando = 0, turnoOir = 0;
  function soltarFoto() { if (S.foto) { try { soltarURL(S.foto); } catch { /* ya */ } S.foto = ''; } }
  function callarNueva() { turnoOir++; sonando = 0; }
  function abrirAgregar() {
    detenerMic(); callarNueva(); turnoArchivo++; soltarFoto();
    S.mantener = null; S.nuevo = null;
    S.agregar = { aviso: '', leyendo: false };
    Object.assign(S.papa, { nombre: '', texto: '', original: null, guardada: '' });
    ir('agregar');
  }
  // Lo que se eligió en el selector de archivos.
  async function archivo(tipo, file) {
    if (!file || S.vista !== 'agregar' || S.agregar.leyendo) return;
    if (tipo === 'hoja') return leerLaHoja(file);
    S.sinLeer = false;
    if (tipo === 'foto') {
      if (file.size > ag.MAX_ARCHIVO) { S.agregar.aviso = 'La foto pesa más de 10 MB. Prueba con una más pequeña.'; return render(); }
      soltarFoto();
      S.foto = crearURL(file);
      if (typeof Image !== 'undefined') { // una foto dañada se avisa; no se muestra rota
        const url = S.foto, img = new Image();
        img.onerror = () => { if (S.foto === url && S.vista === 'agregar-foto') { abrirAgregar(); S.agregar.aviso = 'No pude abrir esa foto. Prueba con otra.'; render(); } };
        img.src = url;
      }
      return ir('agregar-foto');
    }
    const turno = ++turnoArchivo, sigue = () => turno === turnoArchivo && S.vista === 'agregar';
    S.agregar = { aviso: '', leyendo: true };
    render();
    let res, error = '';
    try { res = await ag.leerArchivo(tipo, file, decodificar); } catch (e) { error = (e && e.message) || 'No pude leer el archivo.'; anotar('agregar-error', { tipo, error }); }
    if (!sigue()) return; // se fue de la pantalla mientras leía
    S.agregar = { aviso: error, leyendo: false };
    if (error) return render();
    S.nuevo = { notas: res.notas, tempo: res.tempo, avisos: res.avisos };
    S.papa.nombre = res.nombre;
    S.noGuarda = !storageFunciona(storage);
    ir('revisar');
  }
  // La hoja de la profe: la app la lee en el aparato; si no puede, queda la foto para escribir las notas mirándola.
  async function leerLaHoja(file) {
    if (file.size > ag.MAX_ARCHIVO) { S.agregar.aviso = 'La foto pesa más de 10 MB. Prueba con una más pequeña.'; return render(); }
    const turno = ++turnoArchivo, sigue = () => turno === turnoArchivo && S.vista === 'agregar';
    soltarFoto();
    const url = S.foto = crearURL(file);
    S.agregar = { aviso: '', leyendo: true };
    render();
    let notas = [], danada = false;
    try {
      const px = await (leerPixeles || ag.pixelesDe)(url);
      await new Promise((ok) => setTimeout(ok, 30)); // que se alcance a ver «Leyendo…»
      if (sigue()) notas = ag.leerFoto(px);
    } catch (e) { danada = /dañada/.test(e?.message); anotar('agregar-error', { tipo: 'hoja', error: e?.message || '' }); }
    if (!sigue()) return;
    if (danada) { soltarFoto(); S.agregar = { aviso: 'No pude abrir esa foto. Prueba con otra.', leyendo: false }; return render(); }
    S.agregar = { aviso: '', leyendo: false };
    S.sinLeer = notas.length < 3;
    if (S.sinLeer) return ir('agregar-foto');
    S.nuevo = { hoja: true, notas, sel: -1, tempo: 72, avisos: [] };
    S.noGuarda = !storageFunciona(storage);
    ir('revisar');
  }
  // Cambios sobre lo leído. La lista se queda donde estaba al cerrar el selector.
  function editarHoja(cambia) {
    const H = S.nuevo;
    if (!H?.hoja) return;
    callarNueva(); sonido.silenciar();
    const caja = () => (typeof raiz.querySelector === 'function' ? raiz.querySelector('.rev-cuerpo') : null);
    const antes = H.sel;
    if (antes < 0) H.scroll = caja()?.scrollTop || 0;
    cambia(H);
    render();
    const c = caja();
    if (c) c.scrollTop = H.sel < 0 ? H.scroll || 0 : 0;
  }
  function oirNueva() {
    if (sonando) { callarNueva(); sonido.silenciar(); return render(); }
    if (!S.nuevo) return;
    const yo = ++turnoOir, pulso = 60000 / (S.nuevo.tempo || 72), sigue = () => yo === turnoOir && S.vista === 'revisar';
    let t = 0;
    sonando = yo;
    for (const n of S.nuevo.notas) {
      const dur = (n.dur || 1) * pulso;
      programar(() => { if (sigue()) sonido.tocarNota(n.p, Math.min(1.5, dur / 1000)); }, t);
      t += dur + (n.sil || 0) * pulso;
    }
    programar(() => { if (sigue()) { sonando = 0; render(); } }, t);
    render();
  }
  function revisarEscrito() {
    const { notas, desconocidos } = parsearNotas(S.papa.texto);
    if (!notas.length) return;
    S.nuevo = { notas: ag.conservarDuraciones(notas, S.papa.original), tempo: S.papa.original ? S.papa.tempo : 72, avisos: desconocidos.length ? [`No entendí: ${desconocidos.join(', ')}`] : [] };
    S.noGuarda = !storageFunciona(storage);
    ir('revisar');
  }
  function corregirNueva() {
    if (!S.nuevo) return;
    const { notas, tempo } = S.nuevo;
    callarNueva(); sonido.silenciar();
    if (S.foto) ir('agregar-foto'); else { S.papa.tab = 'escribir'; abrirPapa(); }
    Object.assign(S.papa, { texto: ag.textoDeNotas(notas), original: notas, tempo });
    S.nuevo = null;
    render();
  }
  function guardarNueva() {
    if (!S.nuevo) return null; // 2.º toque de un toque doble
    const nombre = (S.papa.nombre || '').trim().slice(0, 40) || 'Mi canción';
    const antes = S.canciones;
    if (!S.nuevo.notas.length) return null;
    const notas = S.nuevo.hoja ? simplificar(S.nuevo.notas.map(({ p, dur }) => ({ p, dur }))) : S.nuevo.notas;
    const c = { id: 'papa-' + Date.now(), nombre, emoji: '🎵', tempo: S.nuevo.tempo || 72, notas, conLeccion: false };
    callarNueva(); sonido.silenciar();
    if (!meterCancion(c)) { S.canciones = antes; render(); return null; }
    familia.sincronizar();
    S.nuevo = null; soltarFoto();
    Object.assign(S.papa, { nombre: '', texto: '', original: null });
    ir('canciones');
    return c;
  }
  async function calibrar() {
    S.papa.calib = { estado: 'silencio' };
    render();
    const ok = await pedirMic();
    if (!ok) { S.papa.calib = { estado: 'error' }; render(); return; }
    S.papa.calib = { estado: 'silencio' };
    render();
    programar(() => { if (S.papa.calib && S.papa.calib.estado === 'silencio') { S.papa.calib.estado = 'toca'; render(); } }, 600);
    oido.esperar(null);
    let res;
    try { res = await oido.calibrar(60); } catch { res = { ok: false }; }
    S.papa.calib = { estado: res.ok ? 'ok' : 'mal', cents: res.desfaseCents };
    anotar('calibracion', { ok: !!res.ok, ruido: Number.isFinite(res.ruidoRms) ? res.ruidoRms : undefined, cents: Number.isFinite(res.desfaseCents) ? res.desfaseCents : undefined });
    render();
  }

  // ---------- sincronizar el micrófono con el teclado de la niña (antes de cualquier clase) ----------
  function datosSinc() {
    const z = S.sinc;
    return {
      objetivos: z.objetivos, hechos: z.hechos, oida: z.oida, ayuda: z.ayuda, mic: S.mic, mal: sono ? sono.p : '', oidaMidi: pAMidi(z.oida), metaMidi: pAMidi(z.objetivos[z.hechos]),
      listo: z.objetivos.length > 0 && z.hechos >= z.objetivos.length, rapida: z.objetivos.length === 1,
      aviso: S.aviso === 'mic' ? S.avisoTipo : null,
    };
  }
  function irSincronizar(destino, completa = false) {
    S.sinc.destino = destino;
    S.sinc.objetivos = (S.sinc.ok && !completa) ? ['C4'] : NOTAS_SINC.slice();
    S.sinc.hechos = 0; S.sinc.oida = ''; S.sinc.ayuda = ''; S.sinc.fallos = 0;
    S.sinc.inicio = ahora(); S.sinc.ultimaNota = 0;
    S.sesion = null;
    ir('sincronizar');
    anotar('sinc-inicio', { notas: S.sinc.objetivos.length });
    if (S.mic === 'escuchando') { esperarMic(); vigilarSinc(); }
  }
  // Antes de una clase: solo si en esta visita ya se oyó una nota real del teclado y el micrófono sigue escuchando.
  function conSinc(f) {
    if (pruebaToques) return f(); // solo pruebas antiguas
    if (S.sinc.sesion && S.mic === 'escuchando') return f();
    if (S.sinc.sesion && S.micPermitido) {
      // ya se sincronizó en esta visita y el micrófono se apagó (p. ej. al salir): se re-enciende con este toque
      return pedirMic().then((ok) => (ok ? f() : irSincronizar(f)));
    }
    return irSincronizar(f);
  }
  async function empezarSinc() {
    const ok = await pedirMic();
    if (ok && S.vista === 'sincronizar') { S.sinc.inicio = ahora(); esperarMic(); vigilarSinc(); render(); }
    return ok;
  }
  function pararRelojSinc() { if (S.sinc.reloj != null) { cancelar(S.sinc.reloj); S.sinc.reloj = null; } }
  function vigilarSinc() {
    pararRelojSinc();
    S.sinc.reloj = programar(() => {
      S.sinc.reloj = null;
      if (S.vista !== 'sincronizar' || S.mic !== 'escuchando' || S.sinc.hechos >= S.sinc.objetivos.length) return;
      const desde = Math.max(S.sinc.inicio, S.sinc.ultimaNota);
      if (ahora() - desde >= SIN_NOTA_MS) {
        S.sinc.ayuda = S.sinc.ultimaNota ? 'mal' : 'nada';
        anotar('sinc-ayuda', { tipo: S.sinc.ayuda });
        render();
      }
      vigilarSinc();
    }, 5000);
  }
  function oirSinc(p) {
    const z = S.sinc;
    if (S.mic !== 'escuchando' || z.hechos >= z.objetivos.length) return;
    z.ultimaNota = ahora();
    z.oida = p;
    const meta = z.objetivos[z.hechos];
    if (pAMidi(p) === pAMidi(meta)) { // tecla exacta, con su octava
      z.hechos++; z.fallos = 0; z.ayuda = '';
      sonido.ding(); mudo(MUDO_TRAS_SONIDO_MS);
      if (z.hechos >= z.objetivos.length) {
        z.ok = true; z.sesion = true; pararRelojSinc();
        escribirJSON(storage, CLAVE_SINC, { ok: true });
        anotar('sinc-ok', { notas: z.objetivos.length });
        avanzaSolo(() => S.vista === 'sincronizar' && z === S.sinc && z.hechos >= z.objetivos.length, () => acciones['sinc-listo'](), 1300);
      }
    } else {
      z.fallos++;
      z.ayuda = otraOctava(p, meta) ? 'octava' : 'otra';
      anotar('sinc-otra', { oida: p, espera: meta });
    }
    render();
    if (pAMidi(p) !== pAMidi(meta)) marcarMal(p); else apagarSono();
    esperarMic();
  }
  async function copiarEnlace() {
    try { await portapapeles.writeText(enlace); S.copiado = 'ok'; } catch { S.copiado = 'manual'; }
    render();
  }

  // Sin decir cuál: la que sigue según lo ya hecho.
  function abrirLeccion(cual = null, salida = 'castillo') {
    const q = cual == null ? pendiente(S.progreso.estrellas) : { leccion: cual, paso: 0 };
    iniciarSesion('leccion', { cual: q.leccion, desde: q.paso, salida });
  }

  // ---------- módulos y canciones (v23) ----------
  function recordar(u) { ajustes.ultimo = u; guardarAjustes(); }
  function abrirParte(id, mano, parte) {
    const m = v23.MODULOS.find((x) => x.id === id);
    const info = m && v23.partesDe(id, mano).find((x) => x.parte === parte);
    if (!info) return;
    S.modulo = id;
    recordar({ modulo: id, mano, parte, ico: '🎹', txt: `${m.nombre}: ${info.nombre}` });
    // La derecha de «Aprende la nota» es la lección de siempre, y sigue donde iba.
    if (mano === 'd' && parte === 'aprende') {
      const cual = LECCIONES.findIndex((l) => l.id === id), q = pendiente(S.progreso.estrellas);
      const falta = q.leccion === cual ? q.paso : Math.max(0, LECCIONES[cual].pasos.findIndex((p) => !S.progreso.estrellas[p.id]));
      return conSinc(() => iniciarSesion('leccion', { cual, desde: falta, salida: 'partes' }));
    }
    const pasos = v23.pasosDe(id, mano, parte);
    conSinc(() => iniciarSesion('parte', { pasos, titulo: `🎹 ${m.nombre} · ${info.nombre}`, salida: 'partes' }));
  }
  function abrirCancion(id) {
    const dePapa = S.canciones.find((c) => c.id === id);
    if (dePapa) return abrirCompleta({ ...dePapa, clave: 'cancion:' + id });
    if (!v23.CANCIONES_V23.some((c) => c.id === id)) return;
    if (S.cancionId !== id) S.mano = 'd';
    S.cancionId = id; S.avisoNota = null;
    ir('cancion');
  }
  function abrirCompleta(c) {
    S.completa = c.clave ? c : { ...c, clave: `c-${c.id}-${c.mano || 'd'}-completa` };
    if (!c.clave) recordar({ cancion: c.id, ico: c.emoji, txt: c.nombre });
    ir('previo');
  }
  function tocarParte(parte) {
    const c = v23.CANCIONES_V23.find((x) => x.id === S.cancionId);
    if (!c) return;
    const pasos = v23.pasosDeCancion(c.id, S.mano, parte, v23.aprendidas(S.progreso.estrellas));
    if (!pasos.length) return;
    recordar({ cancion: c.id, ico: c.emoji, txt: c.nombre });
    conSinc(() => iniciarSesion('parte', { pasos, titulo: `${c.emoji} ${c.nombre}`, salida: 'cancion' }));
  }

  // ---------- acciones (botones) ----------
  const acciones = {
    princesa(d) { S.progreso.avatar = d.id ? String(d.id) : ['p1', 'p2', 'p3', 'p4'][Number(d.i) || 0] || 'p1'; S.grupo = null; familia.cambioPersonaje(); guardar(); ir('castillo'); },
    mic() {
      if (S.vista === 'castillo' && !pruebaToques) { irSincronizar(null); return empezarSinc(); }
      if (S.sesion) S.sesion.capa = null;
      if (S.mic === 'escuchando') { if (oido.reanudarAudio) oido.reanudarAudio(); S.aviso = null; render(); if (S.sesion && !S.sesion.demo && S.sesion.fase !== 'ritmo') arrancarFase(); return; }
      return pedirMic();
    },
    'cerrar-aviso'() { S.aviso = null; if (S.sesion) S.sesion.capa = null; render(); arrancarFase(); },
    aprender() { conSinc(() => abrirLeccion()); },
    repasar() { conSinc(() => iniciarSesion('repaso')); },
    grupo(d) { S.grupo = d.g === 'nino' ? 'nino' : 'nina'; render(); },
    'otro-grupo'() { S.grupo = null; render(); },
    'mic-otra-vez'() { irSincronizar(S.sinc.destino); return empezarSinc(); },
    'copiar-enlace'() { return copiarEnlace(); },
    sincronizar() { irSincronizar(null, true); },
    'empezar-sinc'() { return empezarSinc(); },
    'sinc-listo'() { const d = S.sinc.destino; S.sinc.destino = null; if (d) d(); else ir('castillo'); },
    canciones() { S.elegir = null; ir('canciones'); },
    'ir-menu'() { S.avisoNota = null; ir('castillo'); },
    'ir-lecciones'() { ir('lecciones'); },
    'ir-canciones'() { S.avisoNota = null; ir('canciones'); },
    'ir-camino'() { ir('camino'); },
    'ir-stickers'() { ir('stickers'); },
    'abrir-modulo'(d) { S.modulo = d.id; S.manoModulo = d.mano || null; ir('partes'); },
    'abrir-parte'(d) { abrirParte(d.id, d.mano, d.parte); },
    'abrir-cancion'(d) { abrirCancion(d.id); },
    'elegir-mano'(d) { S.mano = d.mano; render(); },
    'parte-cancion'(d) {
      if (d.parte === 'completa') return abrirCompleta(v23.cancionPara(S.cancionId, S.mano));
      if (d.parte !== 'nueva' && d.parte !== 'principio' && S.mano !== 'i' && !/^n\d$/.test(d.parte) && v23.notasNuevas(S.cancionId, v23.aprendidas(S.progreso.estrellas)).length) { S.avisoNota = d.parte; return render(); }
      tocarParte(d.parte);
    },
    'aviso-aprender'() { S.avisoNota = null; tocarParte('nueva'); },
    'aviso-tocar'() { const p = S.avisoNota; S.avisoNota = null; if (p) tocarParte(p); },
    fondo(d) { ajustes.fondo = d.fondo; guardarAjustes(); render(); },
    'modo-completa'(d) { ajustes.modo = d.modo === 'ritmo' ? 'ritmo' : 'espera'; guardarAjustes(); render(); },
    'tocar-completa'() {
      const c = S.completa;
      if (!c) return ir('canciones');
      const modo = ajustes.modo === 'ritmo' && !c.acompana ? 'ritmo' : 'espera', f = ajustes.fondo || 'piano';
      conSinc(() => { iniciarSesion('cancion', { cancion: { ...c, fondo: f === 'nada' ? null : f }, modo, salida: 'canciones' }); tocarFondo(); });
    },
    parada(d) {
      const p = v23.PARADAS_V23[Number(d.n)];
      if (!p) return;
      if (p.tipo === 'leccion') { S.modulo = p.ref; S.manoModulo = p.mano; return ir('partes'); }
      S.cancionId = p.ref; S.mano = p.mano;
      abrirCancion(p.ref);
    },
    colores() { ajustes.colores = ajustes.colores === false; guardarAjustes(); render(); },
    agregar() { abrirAgregar(); }, // el botón pide mantener 3 s, como la zona de papá
    'volver-agregar'() { abrirAgregar(); }, // ya dentro: un toque
    'via-escribir'() { S.papa.tab = 'escribir'; abrirPapa(); },
    'revisar-escrito'() { revisarEscrito(); },
    'oir-nueva'() { oirNueva(); },
    'hoja-nota'(d) { editarHoja((H) => { H.sel = H.sel === Number(d.i) ? -1 : Number(d.i); }); },
    'hoja-pone'(d) { editarHoja((H) => { const n = H.notas[H.sel]; if (!n) return; n.p = d.p; delete n.duda; H.sel = -1; }); },
    'hoja-foto'() { if (S.nuevo?.hoja) { S.nuevo.grande = !S.nuevo.grande; render(); } },
    'hoja-negra'() { editarHoja((H) => { const n = H.notas[H.sel]; if (!n || !/^[CDFGA]/.test(n.p)) return; n.p = n.p[1] === '#' ? n.p[0] + n.p.slice(2) : n.p[0] + '#' + n.p.slice(-1); delete n.duda; }); },
    'hoja-mas'() { editarHoja((H) => { const n = H.notas[H.sel]; if (!n || H.notas.length >= 200) return; H.notas.splice(H.sel + 1, 0, { p: n.p, dur: 1, f: n.f }); H.sel += 1; }); },
    'hoja-quita'() { editarHoja((H) => { H.notas.splice(H.sel, 1); H.sel = -1; }); },
    'corregir-nueva'() { corregirNueva(); },
    'guardar-nueva'() { return guardarNueva(); },
    castillo() { S.papa.intento = (S.papa.intento || 0) + 1; S.papa.uniendo = false; S.elegir = null; S.sinc.destino = null; pararRelojSinc(); if (S.vista === 'papa' || S.vista === 'sincronizar') detenerMic(); ir('castillo'); },
    'leccion-cancion'() { conSinc(() => abrirLeccion(null, 'canciones')); },
    'tocar-cancion'(d) { const c = buscarCancion(d.id); if (c) { S.elegir = { id: c.id, nombre: c.nombre }; render(); } },
    'cerrar-modo'() { S.elegir = null; render(); },
    modo(d) {
      const c = buscarCancion(d.id);
      S.elegir = null;
      if (c) conSinc(() => iniciarSesion('cancion', { cancion: c, modo: d.modo === 'ritmo' ? 'ritmo' : 'espera', salida: 'canciones' }));
    },
    salir() {
      const s = S.sesion;
      pararRitmo();
      callarTodo();
      sonido.silenciar();
      pararFondo();
      detenerMic();
      S.vista = s ? s.salida : 'castillo';
      S.sesion = null;
      render();
    },
    musica() { sonido.musica = !sonido.musica; ajustes.musica = sonido.musica; guardarAjustes(); render(); },
    'mas-lento'() { cambiarVelocidad(-1); },
    'mas-rapido'() { cambiarVelocidad(1); },
    'a-tocar'() { if (S.sesion?.fase === 'intro') { S.sesion.turno++; acabarDemo(); } }, // saltar la explicación
    empezar() { empezarRitmo(); },
    seguir() {
      if (S.vista !== 'castillo') return siguientePaso();
      const u = ajustes.ultimo;
      if (u?.parte && u.modulo) return abrirParte(u.modulo, u.mano, u.parte);
      if (u?.cancion && v23.CANCIONES_V23.some((c) => c.id === u.cancion)) return abrirCancion(u.cancion);
      conSinc(() => abrirLeccion());
    },
    pausa() { const s = S.sesion; if (!s) return; pararRitmo(); callarTodo(); sonido.silenciar(); s.capa = 'pausa'; render(); }, // al seguir, el paso empieza de nuevo
    'otra-vez-paso'() { const s = S.sesion; if (s && s.capa === 'pausa' && s.fase === 'fin') return siguientePaso(); repetirPaso(); },
    'paso-anterior'() { repetirPaso(true); },
    'otra-vez'() {
      const s = S.sesion;
      if (!s) return ir('castillo');
      iniciarSesion(s.tipo, { cual: s.cual, cancion: s.cancion, modo: s.modo, desde: 0, salida: s.salida, pasos: s.dados, titulo: s.titulo });
      tocarFondo();
    },
    'siguiente-leccion'() { const s = S.sesion; conSinc(() => abrirLeccion(s ? s.cual + 1 : null, s ? s.salida : 'castillo')); },
    'menu-premio'() { if (S.vista !== 'premio') return; S.dejado = S.sesion ? { sesion: S.sesion, premio: S.premio } : null; S.sesion = null; ir('castillo'); },
    'volver-premio'() { const d = S.dejado; if (!d) return; S.sesion = d.sesion; S.premio = d.premio; ir('premio'); }, // mismo premio, sin repetir la clase
    volver() { const s = S.sesion; S.sesion = null; ir(s ? s.salida : 'castillo'); },
    tab(d) { S.papa.tab = d.tab; S.papa.borrar = null; S.papa.registro = null; render(); },
    'copiar-registro'() { return copiarRegistro(); },
    'borrar-registro'() {
      if (!segundoToque('registro')) return;
      reg.borrar();
      S.papa.borrar = null;
      S.papa.registro = { estado: 'borrado' };
      render();
    },
    'guardar-cancion'() { return guardarCancion(); },
    calibrar() { return calibrar(); },
    toques() { ajustes.toques = !ajustes.toques; guardarAjustes(); render(); },
    'borrar-cancion'(d) {
      if (!segundoToque(d.id)) return;
      familia.borradas([d.id]);
      S.canciones = S.canciones.filter((c) => c.id !== d.id);
      delete S.progreso.estrellas['cancion:' + d.id];
      escribirJSON(storage, CLAVE_CANCIONES, S.canciones);
      guardar();
      S.papa.borrar = null;
      render();
    },
    'borrar-todas'() {
      if (!segundoToque('todas')) return;
      familia.borradas(S.canciones.map((c) => c.id));
      for (const c of S.canciones) delete S.progreso.estrellas['cancion:' + c.id];
      S.canciones = [];
      escribirJSON(storage, CLAVE_CANCIONES, S.canciones);
      guardar();
      S.papa.borrar = null;
      render();
    },
    'cambiar-princesa'() { S.grupo = null; ir('princesa'); },
    'elige-tecla'(d) { S.papa.teclaP = S.papa.teclaP === d.p ? '' : d.p; S.papa.borrar = null; render(); },
    'tecla-original'() { cambiarTecla({ c: null, l: null }); render(); },
    'teclas-originales'() { if (!segundoToque('teclas')) return; S.papa.borrar = null; ajustes.teclas = {}; usarTeclas({}); guardarAjustes(); render(); },
    familia() { Object.assign(S.papa, { entrando: false, codigo: '', errorCodigo: '', copiado: '', borrar: null }); ir('familia'); familia.sincronizar(); },
    'familia-volver'() { S.papa.intento = (S.papa.intento || 0) + 1; S.papa.uniendo = false; S.papa.entrando = false; S.papa.borrar = null; S.papa.tab = 'ajustes'; ir('papa'); },
    'familia-compartir'() { return compartirCodigo(); },
    'familia-tengo'() { Object.assign(S.papa, { entrando: true, codigo: '', errorCodigo: '', borrar: null }); render(); },
    'familia-cancelar'() { S.papa.intento = (S.papa.intento || 0) + 1; S.papa.uniendo = false; S.papa.entrando = false; render(); },
    'familia-usar'() { return usarCodigo(); },
    'familia-dejar'() {
      if (!segundoToque('familia')) return;
      familia.dejar();
      S.papa.borrar = null;
      S.papa.copiado = '';
      render();
    },
  };

  // Color o letra de una tecla (zona de papá). null = como estaba.
  function cambiarTecla(cambio) {
    const p = S.papa.teclaP;
    if (!p) return;
    const nueva = { ...ajustes.teclas?.[p], ...cambio };
    ajustes.teclas = limpiarTeclas({ ...ajustes.teclas, [p]: nueva });
    usarTeclas(ajustes.teclas);
    guardarAjustes();
  }
  // "¿Seguro?": el 2.º toque cuenta solo si llega entre 0,4 s y 4 s después (un toque doble no borra).
  function segundoToque(id) {
    const t = ahora(), dt = t - (S.papa.borrarT || 0);
    if (S.papa.borrar === id && dt >= 400 && dt <= 4000) return true;
    if (S.papa.borrar === id && dt < 400) return false;
    S.papa.borrar = id;
    S.papa.borrarT = t;
    render();
    return false;
  }

  function accion(nombre, datos = {}) {
    const f = acciones[nombre];
    return f ? f(datos) : undefined;
  }

  // Tecla de la pantalla: solo guía (suena para oír cómo es). NO cuenta ni avanza: la niña toca en su teclado.
  function tecla(p) {
    sonido.tocarNota(p);
    mudo(MUDO_TRAS_TECLA_MS);
    if (pruebaToques && ajustes.toques) entrada(p);
  }

  function abrirPapa() {
    S.mantener = null;
    S.papa.original = null;
    detenerMic();
    S.papa.calib = null;
    S.papa.guardada = '';
    ir('papa');
  }
  function soltarCandado() {
    if (S.mantener != null) { cancelar(S.mantener); S.mantener = null; }
    const c = $('.presionando');
    if (c && c.classList) c.classList.remove('presionando');
  }

  // ---------- eventos (delegados en la raíz) ----------
  // En el navegador del celular las barras de Chrome se comen media pantalla: al tocar un botón se ocultan.
  function pantallaCompleta() {
    try {
      const d = globalThis.document, r = d && d.documentElement;
      if (!r || !r.requestFullscreen || d.fullscreenElement || S.vista === 'papa' || S.vista === 'familia') return;
      const n = globalThis.navigator || {};
      if (/iPad/.test(n.userAgent || '') || (/Macintosh/.test(n.userAgent || '') && n.maxTouchPoints > 1)) return; // el iPad pone su propia X encima de la pausa
      if (!matchMedia('(pointer:coarse)').matches || matchMedia('(display-mode:standalone)').matches) return;
      r.requestFullscreen({ navigationUI: 'hide' }).then(() => globalThis.screen?.orientation?.lock?.('landscape')).catch(() => {});
    } catch { /* sigue sin pantalla completa */ }
  }
  const cerca = (e, sel) => (e.target && e.target.closest ? e.target.closest(sel) : null);
  if (raiz.addEventListener) {
    let menuDesde = -1e9; // recién abierto el menú, el segundo toque de un doble toque no entra a nada
    raiz.addEventListener('click', (e) => {
      if (S.vista === 'castillo' && ahora() - menuDesde < 400) return;
      const el = cerca(e, '[data-accion]');
      if (el && el.dataset.accion !== 'agregar') { pantallaCompleta(); accion(el.dataset.accion, el.dataset); if (el.dataset.accion === 'menu-premio') menuDesde = ahora(); } // «Agregar» no entra con un toque: se mantiene 3 s
    });
    raiz.addEventListener('pointerdown', (e) => {
      if (sonido.desbloquear) sonido.desbloquear();
      if (oido.reanudarAudio) oido.reanudarAudio();
      const k = cerca(e, '[data-tecla]');
      if (k) { if (e.preventDefault) e.preventDefault(); tecla(k.dataset.tecla); return; }
      const mas = cerca(e, '[data-accion="agregar"]'), m = mas || cerca(e, '[data-mantener]');
      if (m) {
        soltarCandado();
        if (m.classList) m.classList.add('presionando');
        S.mantener = programar(mas ? abrirAgregar : abrirPapa, 3000);
      }
    });
    for (const t of ['pointerup', 'pointercancel']) raiz.addEventListener(t, soltarCandado);
    raiz.addEventListener('pointerout', (e) => { if (cerca(e, '[data-mantener]') || cerca(e, '[data-accion="agregar"]')) soltarCandado(); });
    raiz.addEventListener('input', (e) => {
      const el = cerca(e, '[data-campo]');
      if (!el) return;
      if (el.dataset.campo === 'teclaColor' || el.dataset.campo === 'teclaLetra') { // sin redibujar todo: cerraría el selector de color
        cambiarTecla(el.dataset.campo === 'teclaColor' ? { c: el.value } : { l: el.value });
        pinta('#tecla-vista', bola(S.papa.teclaP, 'tecla-c grande-c'));
        for (const b of raiz.querySelectorAll?.('[data-accion="elige-tecla"]') || []) b.innerHTML = bola(b.dataset.p, 'tecla-c'); // también las negras de al lado, que llevan su color
        return;
      }
      S.papa[el.dataset.campo] = el.value;
      S.papa.guardada = '';
      pinta('#papa-previa', ui.previa(S.papa.texto, parsearNotas(S.papa.texto)));
    });
    raiz.addEventListener('change', (e) => {
      const el = cerca(e, '[data-archivo]');
      if (!el || !el.files?.[0]) return;
      const f = el.files[0];
      el.value = ''; // que se pueda volver a elegir el mismo
      archivo(el.dataset.archivo, f);
    });
    raiz.addEventListener('contextmenu', (e) => { if (!cerca(e, 'input,textarea') && e.preventDefault) e.preventDefault(); });
  }

  // arranque (si claude.ai recargó al pedir el micrófono, vuelve a donde estaba con el 🎤 a la vista)
  S.vista = enAppClaude ? 'abrir-chrome' : (S.progreso.avatar == null ? 'princesa' : 'castillo');
  if (info) {
    anotar('inicio', { ua: info.ua, pantalla: info.pantalla, ventana: info.ventana, marco: info.enMarco, guarda: !S.noGuarda });
    if (info.navegacion === 'reload') anotar('recarga');
  }
  const volver = leerJSON(ses, CLAVE_VOLVER, null);
  borrarClave(ses, CLAVE_VOLVER);
  let restaurada = false;
  if (volver && S.vista === 'castillo' && Math.abs(ahoraAbs() - (Number(volver.t) || 0)) < 120000) {
    const v = volver.sesion;
    const cancion = v && v.cancionId ? buscarCancion(v.cancionId) : null;
    if (v && ['leccion', 'repaso', 'cancion'].includes(v.tipo) && (v.tipo !== 'cancion' || cancion)) {
      iniciarSesion(v.tipo, { cancion, modo: v.modo, cual: LECCIONES[v.cual] ? v.cual : 0, desde: Number(v.desde) || 0, salida: v.salida === 'canciones' ? 'canciones' : 'castillo', capaMic: true });
      restaurada = true;
      anotar('vuelve-tras-recarga', { a: `${v.tipo}:${(Number(v.desde) || 0) + 1}` });
    } else if (volver.vista === 'papa') { S.vista = 'papa'; S.papa.tab = 'escuchar'; }
    else if (volver.vista === 'sincronizar') { irSincronizar(null); restaurada = true; anotar('vuelve-tras-recarga', { a: 'sincronizar' }); }
  }
  if (!restaurada) render();
  familia.sincronizar(); // al abrir, sin esperar

  return {
    estado: S, accion, tecla, tick, render, entrada, anotar, registro: reg,
    pausar() {
      anotar('oculta', { en: donde() });
      S.micAntes = S.micAntes || ((S.mic === 'escuchando' || S.mic === 'pidiendo') && (S.vista === 'leccion' || S.vista === 'sincronizar'));
      pararRitmo(); pararFondo(); callarTodo(); detenerMic(); sonido.silenciar(); callarNueva();
      if (S.sesion && S.sesion.fase === 'ritmo') { S.sesion.fase = 'listo'; S.sesion.ritmo = null; }
      // Al elegir un archivo el celular oculta la página: redibujar ahí perdería el selector.
      if (S.vista !== 'agregar' && S.vista !== 'agregar-foto') render();
    },
    iniciarSesion, pedirMic, hayVersion, archivo, sincronizarFamilia: familia.sincronizar,
    // Al volver a la pantalla: pide otra vez la pantalla encendida y, si escuchaba, re-enciende el micrófono.
    reanudar() {
      anotar('visible', { en: donde() });
      S.pantallaFallo = false;
      actualizarPantalla();
      familia.sincronizar();
      const volverMic = S.micAntes && ((S.vista === 'leccion' && S.sesion) || S.vista === 'sincronizar');
      S.micAntes = false;
      if (!volverMic) return Promise.resolve(false);
      return pedirMic({ trasPausa: true }).then((ok) => {
        if (ok && oido.suspendido && S.sesion) { callarTodo(); S.sesion.capa = 'seguir'; render(); }
        return ok;
      });
    },
    get ajustes() { return { ...ajustes }; },
  };
}

// Arranque en el navegador.
if (typeof document !== 'undefined' && document.getElementById('app')) {
  const raiz = document.getElementById('app');
  const reducido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let storage = null;
  try { storage = window.localStorage; } catch { storage = null; }
  let sesion = null;
  try { sesion = window.sessionStorage; } catch { sesion = null; }
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  let enMarco = true;
  try { enMarco = window.self !== window.top; } catch { enMarco = true; }
  let navegacion = '';
  try { navegacion = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch { navegacion = ''; }
  const scr = typeof screen !== 'undefined' ? screen : {};
  const info = { ua: nav.userAgent || '', pantalla: `${scr.width}x${scr.height}`, ventana: `${window.innerWidth}x${window.innerHeight}`, enMarco, navegacion };
  const enAppClaude = /\bClaude\//i.test(nav.userAgent || '') || /Claude-?App/i.test(nav.userAgent || '');
  const version = document.documentElement.dataset.version || '';
  const app = crearApp({
    version, raiz, storage, reducido, sesion, info, enAppClaude, paginaPropia: !enMarco && !enAppClaude, enlace: enMarco ? ENLACE_PRUEBA : location.href.split('#')[0], portapapeles: nav.clipboard || null,
    compartir: nav.share ? (d) => nav.share(d) : null,
    wakeLock: nav.wakeLock || null, permisos: nav.permissions || null, ahoraAbs: () => Date.now(),
    ahora: () => performance.now(),
    cuadro: (f) => requestAnimationFrame(f),
    cancelarCuadro: (id) => cancelAnimationFrame(id),
  });
  // Segundo plano: se apaga el micrófono y se pausa la música. Al volver: pantalla encendida y micrófono otra vez.
  document.addEventListener('visibilitychange', () => { if (document.hidden) app.pausar(); else app.reanudar(); });
  window.notasMagicas = app;
  let atras = false;
  // escoger personaje es inicio solo la primera vez; si se llegó desde el menú, «atrás» vuelve al menú
  const enInicio = () => ['castillo', 'abrir-chrome'].includes(app.estado.vista) || (app.estado.vista === 'princesa' && app.estado.progreso.avatar == null);
  document.addEventListener('click', () => { if (!atras) { try { history.pushState({ nm: 1 }, ''); atras = true; } catch { /* sigue */ } } }, true);
  window.addEventListener('popstate', () => {
    if (!atras) return;
    atras = false;
    if (enInicio()) return history.back();
    app.accion(app.estado.sesion ? 'salir' : 'castillo');
    try { history.pushState({ nm: 1 }, ''); atras = true; } catch { /* sigue */ }
  });
  window.addEventListener('online', () => app.sincronizarFamilia()); // volvió internet
  // Errores de JavaScript al registro (para saber qué falló en la prueba).
  window.addEventListener('error', (ev) => app.anotar('error-js', { msg: String(ev.message || ''), donde: `${String(ev.filename || '').split('/').pop()}:${ev.lineno || 0}` }));
  window.addEventListener('unhandledrejection', (ev) => app.anotar('error-promesa', { msg: String((ev.reason && (ev.reason.name || ev.reason.message)) || ev.reason || '') }));
  // Versión instalable: solo fuera de un marco y con https o localhost (en claude.ai no se registra).
  if (debeRegistrarSW({ enMarco, protocolo: location.protocol, host: location.hostname, hayServiceWorker: !!nav.serviceWorker })) {
    nav.serviceWorker.addEventListener('message', (ev) => { if (ev.data && ev.data.version) app.hayVersion(ev.data.version, () => location.reload()); });
    nav.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      app.anotar('sw-registrado', { version });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => null); }); // la app instalada puede quedar abierta días
    }, (e) => app.anotar('sw-error', { error: e && e.name }));
  }
}
