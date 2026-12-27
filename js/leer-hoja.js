// Lee la hoja de la profesora (puntos de colores y letras) a partir de los píxeles de la foto. Todo en el aparato: la foto no sale de aquí.
function componentes(m, w, h) {
  const visto = new Uint8Array(w * h), out = [], pila = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || visto[i]) continue;
    pila.push(i); visto[i] = 1; const px = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (pila.length) {
      const p = pila.pop(), x = p % w, y = (p / w) | 0; px.push(p);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) {
        const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= w || b >= h) continue;
        const q = b * w + a; if (m[q] && !visto[q]) { visto[q] = 1; pila.push(q); }
      }
    }
    out.push({ px, x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, n: px.length, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 });
  }
  return out;
}
function hsv(r, g, b) {
  const M = Math.max(r, g, b), mn = Math.min(r, g, b), d = M - mn;
  let H = 0; if (d) H = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [H * 60, M ? d / M : 0, M / 255];
}
// El papel: la mancha clara y sin color más grande, con sus huecos rellenos fila por fila.
function papel(d, w, h, n) {
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const [, s, v] = hsv(d[i*n], d[i*n+1], d[i*n+2]); m[i] = v > 0.3 && s < 0.3 ? 1 : 0; }
  const c = componentes(m, w, h).sort((a, b) => b.n - a.n)[0], filas = new Map();
  if (!c) return null;
  for (const p of c.px) { const x = p % w, y = (p / w) | 0, f = filas.get(y); if (!f) filas.set(y, [x, x]); else { if (x < f[0]) f[0] = x; if (x > f[1]) f[1] = x; } }
  const dentro = new Uint8Array(w * h);
  for (const [y, [a, b]] of filas) for (let x = a + 4; x <= b - 4; x++) dentro[y * w + x] = 1;
  // el color del papel en esta foto: con él se corrige la poca luz y la luz amarilla
  const tono = [0, 1, 2].map((k) => { const v = c.px.filter((_, i) => i % 7 === 0).map((p) => d[p*n+k]).sort((a, b) => a - b); return v[v.length >> 1]; });
  return { dentro, ancho: c.w, tono, parte: c.n / (w * h) };
}
const BLANCO = 197; // así de claro quedó el papel en las hojas de referencia
export function color(r, g, b) {
  const [H, , V] = hsv(r, g, b);
  if (H >= 8 && H < 45 && V < 0.7) return 'B';
  if (H >= 325 || H < 12) return 'C';
  if (H < 38) return 'D';
  if (H < 70) return 'E';
  if (H < 185) return 'F';
  if (H < 250) return 'G';
  return 'A';
}
// Letras de molde como trazos en un cuadro 0..1, para comparar.
const arco = (cx, cy, rx, ry, a, b) => Array.from({ length: 24 }, (_, i) => { const t = (a + (b - a) * i / 23) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const TRAZOS = {
  A: [[[0,1],[.5,0],[1,1]], [[.2,.65],[.8,.65]]],
  B: [[[0,0],[0,1]], [[0,0],[.6,0],[.85,.12],[.85,.36],[.6,.5],[0,.5]], [[.6,.5],[1,.62],[1,.88],[.65,1],[0,1]]],
  C: [arco(.55,.5,.55,.5,45,315)],
  D: [[[0,0],[0,1]], [[0,0],[.5,0],[.9,.2],[1,.5],[.9,.8],[.5,1],[0,1]]],
  E: [[[1,0],[0,0],[0,1],[1,1]], [[0,.5],[.8,.5]]],
  F: [[[1,0],[0,0],[0,1]], [[0,.5],[.8,.5]]],
  G: [arco(.55,.5,.55,.5,45,320), [[1,.82],[1,.55],[.6,.55]]],
};
const N = 20;
function engorda(m) {
  const o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N || !m[b*N+a]) continue;
      v = Math.max(v, 1 - Math.hypot(dx, dy) / 3);
    }
    o[y*N+x] = v;
  }
  return o;
}
const PLANTILLAS = Object.entries(TRAZOS).map(([l, trazos]) => {
  const m = new Uint8Array(N * N);
  for (const t of trazos) for (let i = 1; i < t.length; i++) for (let k = 0; k <= 40; k++) {
    const x = t[i-1][0] + (t[i][0] - t[i-1][0]) * k / 40, y = t[i-1][1] + (t[i][1] - t[i-1][1]) * k / 40;
    m[Math.round(y * (N-1)) * N + Math.round(x * (N-1))] = 1;
  }
  return [l, engorda(m)];
});
function huecos(c, w) {
  const W = c.w + 2, H = c.h + 2, f = new Uint8Array(W * H).fill(1);
  for (const p of c.px) f[(((p / w) | 0) - c.y0 + 1) * W + (p % w) - c.x0 + 1] = 0;
  return componentes(f, W, H).filter((q) => q.x0 > 0 && q.y0 > 0 && q.x1 < W - 1 && q.y1 < H - 1 && q.n > 0.03 * c.w * c.h).length;
}
const HUECOS = { A: 1, B: 2, C: 0, D: 1, E: 0, F: 0, G: 0 };
function letra(c, w) {
  const m = new Uint8Array(N * N);
  for (const p of c.px) { const x = p % w - c.x0, y = ((p / w) | 0) - c.y0; m[Math.round(y / Math.max(1, c.h-1) * (N-1)) * N + Math.round(x / Math.max(1, c.w-1) * (N-1))] = 1; }
  const a = engorda(m), hs = Math.min(2, huecos(c, w)); let mejor = ['?', -1];
  for (const [l, b] of PLANTILLAS) {
    let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { ab += a[i]*b[i]; aa += a[i]*a[i]; bb += b[i]*b[i]; }
    const s = ab / Math.sqrt(aa * bb) - 0.08 * Math.abs(hs - HUECOS[l]); if (s > mejor[1]) mejor = [l, s];
  }
  return { l: mejor[0], seguro: mejor[1] };
}
// d: píxeles RGB o RGBA. Devuelve renglones de notas [{ l, punto, arriba }]; [] si no parece una hoja de puntos.
export function leerHoja(d, w, h) {
  const n = Math.round(d.length / (w * h)), hoja = papel(d, w, h, n);
  if (!hoja) return [];
  const { dentro, ancho, tono, parte } = hoja, u = ancho / 900; // u: tamaño relativo de la hoja
  if (parte < 0.15 || tono.some((t) => t < 40)) return [];
  const gana = tono.map((t) => BLANCO / t), igual = new Uint8ClampedArray(w * h * n);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) igual[i*n+k] = d[i*n+k] * gana[k];
  d = igual;
  const col = new Uint8Array(w * h), tinta = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!dentro[i]) continue;
    const [, s, v] = hsv(d[i*n], d[i*n+1], d[i*n+2]);
    if (s > 0.26 && v > 0.25) col[i] = 1; else if (v < 0.42) tinta[i] = 1;
  }
  // puntos: redondos y de buen tamaño (lo que se trasluce del otro lado queda pálido y no pasa)
  let puntos = componentes(col, w, h).filter((c) => c.w > 24*u && c.w < 80*u && c.h > 24*u && c.h < 80*u && c.n > 0.5 * c.w * c.h && c.n < 0.94 * c.w * c.h && c.w < 1.7 * c.h && c.h < 1.7 * c.w);
  // los puntos de una hoja son casi del mismo tamaño
  const medio = puntos.map((c) => c.w).sort((a, b) => a - b)[puntos.length >> 1];
  puntos = puntos.filter((c) => c.w > 0.6 * medio && c.w < 1.6 * medio);
  puntos = puntos.map((c) => { let r = 0, g = 0, b = 0; for (const p of c.px) { r += d[p*n]; g += d[p*n+1]; b += d[p*n+2]; } return { ...c, l: color(r/c.n, g/c.n, b/c.n), punto: true }; });
  const tintas = componentes(tinta, w, h).filter((c) => c.n > 12*u*u);
  const rayas = tintas.filter((c) => c.w > 22*u && c.h < 14*u);
  const enPunto = (c) => puntos.some((p) => Math.abs(p.cx - c.cx) < p.w/2 && Math.abs(p.cy - c.cy) < p.h/2);
  const letras = tintas.filter((c) => c.h > 28*u && c.h < 75*u && c.w > 14*u && c.w < 70*u && c.w > 0.35 * c.h && !enPunto(c));
  if (puntos.length < 8) return [];
  // hoja torcida: se busca el giro que mejor junta los puntos en renglones; de lado, no se lee
  const junta = (grados) => {
    const t = grados * Math.PI / 180, caja = new Map();
    for (const p of puntos) { const y = (p.cy * Math.cos(t) - p.cx * Math.sin(t)) / (24 * u), k = Math.floor(y), f = y - k; caja.set(k, (caja.get(k) || 0) + 1 - f); caja.set(k + 1, (caja.get(k + 1) || 0) + f); }
    let s = 0; for (const v of caja.values()) s += v * v; return s;
  };
  const mejor = (de, a) => { let m = [0, -1]; for (let g = de; g <= a; g += 0.5) { const v = junta(g); if (v > m[1] + 1e-9) m = [g, v]; } return m; };
  const [giro, derecho] = mejor(-15, 15);
  if (mejor(75, 105)[1] > derecho * 0.85) return [];
  const t = giro * Math.PI / 180, endereza = (c) => ({ ...c, rx: c.cx * Math.cos(t) + c.cy * Math.sin(t), ry: c.cy * Math.cos(t) - c.cx * Math.sin(t) });
  const redondos = puntos.map(endereza).sort((a, b) => a.ry - b.ry);
  while (redondos.length > 1 && redondos[1].ry - redondos[0].ry > 90*u) redondos.shift(); // una mancha suelta arriba del título no es un punto
  const primero = Math.min(...redondos.map((p) => p.ry)), ultimo = Math.max(...redondos.map((p) => p.ry));
  const finas = rayas.map(endereza);
  let debajo = 0, encima = 0;
  const escritas = letras.map(endereza).filter((c) => c.ry > primero - 35*u && c.ry < ultimo + 110*u).map((c) => {
    const raya = (desde, hasta) => finas.some((r) => r.ry - c.ry > desde && r.ry - c.ry < hasta && Math.abs(r.rx - c.rx) < 35*u);
    const subrayada = raya(c.h / 2 - 4*u, c.h / 2 + 30*u);
    if (subrayada) debajo++; else if (raya(-c.h / 2 - 30*u, -c.h / 2 + 4*u)) encima++;
    return { ...c, ...letra(c, w), punto: false, subrayada };
  });
  // al revés: las rayas quedan encima de las letras, o el título queda abajo
  const titulos = tintas.map(endereza).filter((c) => !enPunto(c) && c.h > 14*u), peso = (f) => titulos.filter(f).reduce((s, c) => s + c.n, 0);
  if (encima > debajo + 2 || peso((c) => c.ry > ultimo + 50*u) > 1.5 * peso((c) => c.ry < primero - 50*u) + 800*u*u) return [];
  // renglones: se arman con los puntos y las letras; lo que está arriba del primer punto es el título
  const todo = redondos.concat(escritas).sort((a, b) => a.ry - b.ry);
  const filas = [];
  for (const c of todo) { const f = filas.at(-1); if (f && c.ry - f.y < 45*u) { f.v.push(c); f.y = f.v.reduce((s, x) => s + x.ry, 0) / f.v.length; } else filas.push({ y: c.ry, v: [c] }); }
  return filas.map((f) => f.v.sort((a, b) => a.rx - b.rx).map((c) => ({ l: c.l, punto: c.punto, arriba: !!c.subrayada, seguro: c.punto ? 1 : c.seguro, x: Math.round(c.cx), y: Math.round(c.cy) })));
}
