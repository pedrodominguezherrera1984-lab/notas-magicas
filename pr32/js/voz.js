// Notas Mágicas · voz en español del propio aparato (speechSynthesis). Sin voz, la clase sigue con los subtítulos.
export const msLectura = (t) => Math.max(1500, 700 + String(t || '').length * 62); // tiempo para leer u oír un subtítulo

export function crearVoz({ sintesis = globalThis.speechSynthesis, Frase = globalThis.SpeechSynthesisUtterance, programar = (f, ms) => setTimeout(f, ms), cancelar = (id) => clearTimeout(id) } = {}) {
  let turno = 0, reloj = null, actual = null;
  // Voz en español: primero la de América Latina, luego cualquiera.
  const elegir = () => {
    let vs = [];
    try { vs = sintesis.getVoices() || []; } catch { vs = []; }
    const es = vs.filter((v) => /^es([-_]|$)/i.test(v.lang || ''));
    return es.find((v) => /^es[-_](CO|MX|US|419)/i.test(v.lang)) || es[0] || null;
  };
  try { if (sintesis && sintesis.getVoices) sintesis.getVoices(); } catch { /* las voces cargan solas */ }
  function callar() {
    turno++;
    if (reloj != null) { cancelar(reloj); reloj = null; }
    try { if (actual) sintesis.cancel(); } catch { /* ya */ }
    actual = null;
  }
  return {
    // Dice el texto y llama alFinal una sola vez: al terminar la voz o, si no hay, tras el tiempo de lectura.
    decir(texto, alFinal = () => {}) {
      callar();
      const yo = turno, min = msLectura(texto);
      let listo = false;
      const fin = () => { if (listo || yo !== turno) return; listo = true; if (reloj != null) cancelar(reloj); reloj = null; actual = null; alFinal(); };
      const v = sintesis && Frase ? elegir() : null;
      if (!v) { reloj = programar(fin, min); return; }
      try {
        const f = new Frase(texto);
        f.voice = v; f.lang = v.lang; f.rate = 0.95; f.pitch = 1.1;
        f.onend = fin; f.onerror = () => { if (listo || yo !== turno) return; if (reloj != null) cancelar(reloj); reloj = programar(fin, min); };
        actual = f; // Chrome pierde el aviso de fin si nadie guarda la frase
        reloj = programar(fin, min * 2 + 2500); // si el navegador nunca avisa, la clase no se queda pegada
        sintesis.speak(f);
      } catch { if (reloj != null) cancelar(reloj); reloj = programar(fin, min); }
    },
    callar,
  };
}
