// Notas Mágicas · la mano de la presentación, vista desde arriba y entrando por el borde de abajo del teclado (dibujo propio).
// 100 unidades = 1 tecla blanca. En 'tocar' cada dedo queda sobre su tecla: centros en x = 100, 200, 300, 400, 500.
const n1 = (x) => +x.toFixed(1);
// Un dedo: de la base (bx, by) a la punta (px, py), con anchos y una curva hacia un lado.
export function dedo(px, py, bx, by, wp, wb, comba, id, extra = '') {
  const dx = px - bx, dy = py - by, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux; // n: a la derecha del dedo
  const P = (t, lado, w) => [n1(bx + dx * t + nx * (lado * w / 2 + comba * Math.sin(Math.PI * t))), n1(by + dy * t + ny * (lado * w / 2 + comba * Math.sin(Math.PI * t)))];
  const j = (a) => a.join(' ');
  const r = n1(wp / 2), nudo = wb * 1.04; // el nudillo es un poco más ancho
  const forma = `M${j(P(0, -1, wb))}C${j(P(0.3, -1, wb * 0.98))} ${j(P(0.42, -1, nudo))} ${j(P(0.55, -1, wb * 0.97))}S${j(P(0.8, -1, wp * 1.04))} ${j(P(0.9, -1, wp))}`
    + `C${j(P(1.0, -1, wp * 0.98))} ${n1(px - nx * r * 0.7 + ux * r * 0.55)} ${n1(py - ny * r * 0.7 + uy * r * 0.55)} ${n1(px + ux * r * 0.55)} ${n1(py + uy * r * 0.55)}`
    + `S${j(P(1.0, 1, wp * 0.98))} ${j(P(0.9, 1, wp))}C${j(P(0.8, 1, wp * 1.04))} ${j(P(0.68, 1, wb * 0.95))} ${j(P(0.55, 1, wb * 0.97))}S${j(P(0.3, 1, wb * 0.98))} ${j(P(0, 1, wb))}Z`;
  const pliegue = (t, w, g) => { const a = P(t, -0.62, w), b = P(t, 0.62, w), c = P(t + 0.02, 0, w); return `<path d="M${j(a)}Q${j(c)} ${j(b)}" fill="none" stroke="#9c5f49" stroke-width="${g}" stroke-linecap="round" opacity=".45"/>`; };
  const [ux2, uy2] = P(0.955, 0, wp), ang = n1(Math.atan2(ux, -uy) * 180 / Math.PI);
  const una = `<g transform="translate(${ux2} ${uy2}) rotate(${ang})"><path d="M${n1(-wp * 0.3)} ${n1(wp * 0.2)}C${n1(-wp * 0.33)} ${n1(-wp * 0.28)} ${n1(-wp * 0.2)} ${n1(-wp * 0.4)} 0 ${n1(-wp * 0.4)}S${n1(wp * 0.33)} ${n1(-wp * 0.28)} ${n1(wp * 0.3)} ${n1(wp * 0.2)}Q0 ${n1(wp * 0.32)} ${n1(-wp * 0.3)} ${n1(wp * 0.2)}Z" fill="#f6d3c6" stroke="#c98d78" stroke-width="2" opacity=".9"/></g>`;
  return `<g class="ded ${extra}"><path d="${forma}" fill="#000" opacity=".22" transform="translate(9 7)"/><path d="${forma}" fill="url(#piel${id})" stroke="#a4664f" stroke-width="2.5" stroke-opacity=".7"/>${pliegue(0.56, wb, 3.5)}${pliegue(0.6, wb, 2.5)}${pliegue(0.79, wp, 2.5)}${una}<path class="tinte" d="${forma}" fill="#7fdcc0"/></g>`;
}
// Dedo doblado: solo se ve el nudillo.
const nudillo = (x, y, w, h) => `<g class="ded"><path d="M${x - w / 2} 700V${y + h * 0.5}C${x - w / 2} ${y - h * 0.12} ${x + w / 2} ${y - h * 0.12} ${x + w / 2} ${y + h * 0.5}V700Z" fill="url(#pielA)" stroke="#a4664f" stroke-width="2.5" stroke-opacity=".7"/><path d="M${x - w * 0.24} ${y + h * 0.42}q${w * 0.24} -${h * 0.12} ${w * 0.48} 0" fill="none" stroke="#9c5f49" stroke-width="3" opacity=".4" stroke-linecap="round"/></g>`;
export const PIEL = ['A'].map((k) => `<linearGradient id="piel${k}" x1="0" x2="1"><stop offset="0" stop-color="#b9785f"/><stop offset=".22" stop-color="#dda088"/><stop offset=".5" stop-color="#eebba5"/><stop offset=".78" stop-color="#dd9f87"/><stop offset="1" stop-color="#b57459"/></linearGradient>`).join('');
const svg = (clase, cuerpo) => `<svg class="mano ${clase}" viewBox="0 0 700 700" aria-hidden="true"><defs>${PIEL}</defs>${cuerpo}</svg>`;

// Mano puesta en su sitio: pulgar corto a la izquierda y los otros cuatro curvos, uno por tecla. toca: el dedo que baja.
export function manoTocar(toca = 1) {
  const c = (d) => (d === toca ? 'toca' : '');
  return svg('m-tocar', dedo(500, 92, 545, 700, 66, 88, 10, 'A', c(5)) + dedo(402, 48, 452, 700, 76, 102, 9, 'A', c(4)) + dedo(300, 30, 350, 700, 80, 108, 8, 'A', c(3))
    + dedo(200, 40, 246, 700, 80, 108, 6, 'A', c(2)) + dedo(100, 122, 92, 700, 84, 112, -12, 'A', c(1)));
}
// Dos dedos estirados sobre las 2 negras juntas (centros en x = 200 y 300); los demás, doblados.
export const manoDos = () => svg('m-dos', nudillo(470, 330, 92, 120) + nudillo(395, 300, 96, 120) + dedo(302, 20, 330, 700, 72, 104, 10, 'A') + dedo(200, 52, 236, 700, 72, 104, 6, 'A') + nudillo(150, 430, 90, 110));
// El índice señala la tecla (centro en x = 200); el pulgar y los demás quedan recogidos a la derecha.
export const manoUno = () => svg('m-uno', nudillo(560, 440, 100, 120) + nudillo(470, 400, 108, 130) + nudillo(372, 375, 116, 140) + dedo(200, 26, 262, 700, 78, 120, 10, 'A') + nudillo(300, 470, 104, 130));
