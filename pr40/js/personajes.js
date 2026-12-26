// Personajes originales de Notas Mágicas: 4 princesas y 4 príncipes tipo chibi.
// Módulo ES puro: no usa APIs del navegador. Cada SVG lleva viewBox fijo (0 0 200 240),
// sin width/height (escala con su contenedor) y fondo transparente. Los ids de <defs>
// llevan el id del personaje como prefijo para que varios convivan en la misma página.

export const GRUPOS = [
  { id: 'nina', titulo: 'Niña', emoji: '👑' },
  { id: 'nino', titulo: 'Niño', emoji: '🛡️' },
];

// ---------- piezas comunes ----------
const OSC = (hex, f) => { // oscurece (f<1) o aclara (f>1) un color #rrggbb
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255]
    .map((v) => Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))).map((v) => Math.max(0, Math.min(255, v)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};

function defs(id, o) {
  const g = (n, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}-${n}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>`
    + `<radialGradient id="${id}-piel" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${OSC(o.piel, 1.12)}"/><stop offset="1" stop-color="${OSC(o.piel, 0.9)}"/></radialGradient>`
    + g('pelo', OSC(o.pelo, 1.25), OSC(o.pelo, 0.8))
    + g('ropa', OSC(o.ropa, 1.2), OSC(o.ropa, 0.82))
    + g('capa', OSC(o.capa || o.ropa, 1.1), OSC(o.capa || o.ropa, 0.7))
    + g('oro', '#fff1a8', '#f2b322')
    + `<radialGradient id="${id}-mej" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff7aa8" stop-opacity=".75"/><stop offset="1" stop-color="#ff7aa8" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}-ojo" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="${OSC(o.ojos, 1.35)}"/><stop offset=".55" stop-color="${o.ojos}"/><stop offset="1" stop-color="#1d1230"/></radialGradient>`
    + `</defs>`;
}

const sombra = `<ellipse cx="100" cy="229" rx="50" ry="7" fill="#3a2752" opacity=".14"/>`;
const estrella = (x, y, r, fill) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1);
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
};
const corazon = (x, y, s, fill) => `<path d="M${x} ${y + s * 0.9}C${x - s * 1.4} ${y - s * 0.1} ${x - s * 0.6} ${y - s * 1.1} ${x} ${y - s * 0.35}C${x + s * 0.6} ${y - s * 1.1} ${x + s * 1.4} ${y - s * 0.1} ${x} ${y + s * 0.9}Z" fill="${fill}"/>`;
const flor = (x, y, r, petalo, centro = '#ffd84d') => [0, 72, 144, 216, 288]
  .map((a) => `<circle cx="${(x + r * Math.cos((a * Math.PI) / 180)).toFixed(1)}" cy="${(y + r * Math.sin((a * Math.PI) / 180)).toFixed(1)}" r="${r * 0.85}" fill="${petalo}"/>`).join('')
  + `<circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="${centro}"/>`;

// Cara: ojos grandes con brillo, mejillas y sonrisa.
function cara(id, o) {
  const ojo = (x) => `<ellipse cx="${x}" cy="100" rx="9" ry="11.5" fill="url(#${id}-ojo)"/>`
    + `<circle cx="${x + 3}" cy="95" r="3.6" fill="#fff"/><circle cx="${x - 3}" cy="105" r="1.7" fill="#fff" opacity=".9"/>`;
  const pest = o.pestanas
    ? `<path d="M71.5 97Q76 87.5 84 88.5M128.5 97Q124 87.5 116 88.5" stroke="#2a1838" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    + `<path d="M72.5 94l-5-3.5M72 98l-5.5-1M127.5 94l5-3.5M128 98l5.5-1" stroke="#2a1838" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    : '';
  const cejas = `<path d="M74 84q7-4 14 0M112 84q7-4 14 0" stroke="${OSC(o.pelo, 0.7)}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".75"/>`;
  return ojo(81) + ojo(119) + pest + cejas
    + `<ellipse cx="70" cy="116" rx="11" ry="7" fill="url(#${id}-mej)"/><ellipse cx="130" cy="116" rx="11" ry="7" fill="url(#${id}-mej)"/>`
    + `<path d="M98 110q2 2 4 0" stroke="${OSC(o.piel, 0.7)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    + `<path d="M91 116q9 10 18 0q-9 3-18 0z" fill="#b8325f"/><path d="M95 120q5 3 10 0q-5-2-10 0z" fill="#ff8fb1"/>`;
}

// Cabeza y cuello. Los peinados definen 'atras' (detrás del cuerpo) y 'frente' (flequillo).
const cabeza = (id) => `<rect x="93" y="134" width="14" height="16" rx="6" fill="url(#${id}-piel)"/>`
  + `<ellipse cx="51" cy="102" rx="7" ry="9" fill="url(#${id}-piel)"/><ellipse cx="149" cy="102" rx="7" ry="9" fill="url(#${id}-piel)"/>`
  + `<ellipse cx="100" cy="94" rx="50" ry="47" fill="url(#${id}-piel)"/>`;

// ---------- cuerpos ----------
function vestido(id, o) {
  const borde = OSC(o.ropa, 0.7), adorno = o.adorno || '#fff';
  let deco = '';
  if (o.deco === 'estrellas') deco = [[70, 205, 5], [100, 214, 6], [130, 205, 5], [84, 188, 3.5], [116, 188, 3.5]].map(([x, y, r]) => estrella(x, y, r, adorno)).join('');
  if (o.deco === 'lunares') deco = [[66, 210], [86, 200], [100, 214], [114, 200], [134, 210], [93, 184], [107, 184]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${adorno}" opacity=".9"/>`).join('');
  if (o.deco === 'corazones') deco = [[70, 207], [100, 212], [130, 207], [86, 189], [114, 189]].map(([x, y]) => corazon(x, y, 4.2, adorno)).join('');
  if (o.deco === 'flores') deco = [[68, 208], [100, 214], [132, 208], [86, 190], [114, 190]].map(([x, y]) => flor(x, y, 3, adorno, '#ff9f43')).join('');
  return `<ellipse cx="88" cy="226" rx="8" ry="4.5" fill="${OSC(o.ropa, 0.6)}"/><ellipse cx="112" cy="226" rx="8" ry="4.5" fill="${OSC(o.ropa, 0.6)}"/>`
    // falda en campana con vuelo
    + `<path d="M84 164Q70 192 46 218Q58 228 73 224Q86 230 100 225Q114 230 127 224Q142 228 154 218Q130 192 116 164Z" fill="url(#${id}-ropa)" stroke="${borde}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<path d="M50 216Q58 224 73 221Q86 227 100 222Q114 227 127 221Q142 224 150 216" fill="none" stroke="${adorno}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`
    + `<path d="M100 166L100 222" stroke="${OSC(o.ropa, 1.35)}" stroke-width="10" opacity=".35"/>`
    + deco
    // brazos
    + `<path d="M80 152Q68 162 66 178" stroke="url(#${id}-piel)" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M120 152Q132 162 134 178" stroke="url(#${id}-piel)" stroke-width="9" fill="none" stroke-linecap="round"/>`
    + `<circle cx="66" cy="180" r="6" fill="url(#${id}-piel)"/><circle cx="134" cy="180" r="6" fill="url(#${id}-piel)"/>`
    // corpiño, mangas abullonadas y lazo
    + `<path d="M84 148Q100 142 116 148L118 168Q100 172 82 168Z" fill="url(#${id}-ropa)" stroke="${borde}" stroke-width="1.5"/>`
    + `<circle cx="81" cy="152" r="8.5" fill="${OSC(o.ropa, 1.25)}" stroke="${borde}" stroke-width="1.2"/><circle cx="119" cy="152" r="8.5" fill="${OSC(o.ropa, 1.25)}" stroke="${borde}" stroke-width="1.2"/>`
    + `<path d="M100 167l-11-6v12zM100 167l11-6v12z" fill="${o.lazo}"/><circle cx="100" cy="167" r="3.4" fill="${OSC(o.lazo, 0.8)}"/>`
    + `<path d="M98 168l-5 12M102 168l5 12" stroke="${o.lazo}" stroke-width="3" stroke-linecap="round"/>`
    + (o.collar ? `<circle cx="100" cy="152" r="3" fill="${o.collar}" stroke="#fff" stroke-width="1"/>` : '');
}

function capaAtras(id, o) {
  return `<path d="M82 148Q58 186 60 222Q80 230 100 226Q120 230 140 222Q142 186 118 148Z" fill="url(#${id}-capa)"/>`
    + (o.capaDeco === 'estrellas' ? [[72, 210], [128, 210], [66, 192], [134, 192]].map(([x, y]) => estrella(x, y, 3.5, '#fff6c2')).join('') : '')
    + `<path d="M62 220Q80 228 100 224Q120 228 138 220" fill="none" stroke="#ffd84d" stroke-width="2.5" opacity=".9"/>`;
}

function traje(id, o) {
  const borde = OSC(o.ropa, 0.65);
  return `<path d="M83 196L82 214H98L100 202L102 214H118L117 196Z" fill="${o.pantalon}"/>`
    // botas
    + `<path d="M81 210h18v12q0 6-6 6h-15q-4 0-3-4q2-4 6-5z" fill="${o.botas}"/><path d="M101 210h18v11q2 1 6 2q2 4-2 5h-16q-6 0-6-6z" fill="${o.botas}"/>`
    + `<rect x="81" y="209" width="18" height="4" rx="2" fill="${OSC(o.botas, 1.4)}"/><rect x="101" y="209" width="18" height="4" rx="2" fill="${OSC(o.botas, 1.4)}"/>`
    // brazos en manga
    + `<path d="M81 154Q68 166 67 182" stroke="url(#${id}-ropa)" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M119 154Q132 166 133 182" stroke="url(#${id}-ropa)" stroke-width="12" fill="none" stroke-linecap="round"/>`
    + `<rect x="60" y="180" width="14" height="5" rx="2.5" fill="url(#${id}-oro)"/><rect x="126" y="180" width="14" height="5" rx="2.5" fill="url(#${id}-oro)"/>`
    + `<circle cx="67" cy="189" r="6" fill="url(#${id}-piel)"/><circle cx="133" cy="189" r="6" fill="url(#${id}-piel)"/>`
    // chaqueta con faldón
    + `<path d="M82 148Q100 142 118 148L121 200Q110 204 100 198Q90 204 79 200Z" fill="url(#${id}-ropa)" stroke="${borde}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<path d="M93 146L100 160L107 146" fill="#fff" stroke="${borde}" stroke-width="1"/>`
    + `<rect x="80" y="182" width="40" height="6" fill="${OSC(o.ropa, 0.55)}"/><rect x="96" y="181" width="8" height="8" rx="1.5" fill="url(#${id}-oro)"/>`
    + [164, 173].map((y) => `<circle cx="100" cy="${y}" r="2.6" fill="url(#${id}-oro)" stroke="${OSC('#f2b322', 0.7)}" stroke-width=".6"/>`).join('')
    + `<path d="M84 150L116 180" stroke="${o.banda}" stroke-width="6" opacity=".9"/>`
    // charreteras
    + `<ellipse cx="82" cy="150" rx="8" ry="4.5" fill="url(#${id}-oro)"/><ellipse cx="118" cy="150" rx="8" ry="4.5" fill="url(#${id}-oro)"/>`
    + `<path d="M76 152v4M80 153v5M84 153v5M116 153v5M120 153v5M124 152v4" stroke="#e5a21a" stroke-width="1.4" stroke-linecap="round"/>`;
}

// ---------- peinados ----------
const P = {
  // princesas
  largoOndas: (id) => ({
    atras: `<path d="M52 88Q40 140 50 176Q56 196 72 192Q66 170 74 150L126 150Q134 170 128 192Q144 196 150 176Q160 140 148 88Q140 40 100 40Q60 40 52 88Z" fill="url(#${id}-pelo)"/>`,
    frente: `<path d="M50 98Q46 50 92 42Q140 36 152 86Q150 104 146 112Q140 84 126 72Q112 86 84 78Q90 70 92 64Q70 76 58 104Q54 112 50 98Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M64 62Q80 50 104 50" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>`,
  }),
  dosMonos: (id) => ({
    atras: `<circle cx="56" cy="56" r="20" fill="url(#${id}-pelo)"/><circle cx="144" cy="56" r="20" fill="url(#${id}-pelo)"/>`
      + `<path d="M50 90Q46 128 60 136L140 136Q154 128 150 90Z" fill="url(#${id}-pelo)"/>`,
    frente: `<path d="M50 100Q44 46 100 44Q156 46 150 100Q144 82 136 74Q128 84 112 80Q114 74 112 68Q100 82 74 80Q60 84 50 100Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M48 50q8-10 18-8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".35"/><path d="M66 60Q84 50 104 50" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".3"/>`,
  }),
  rizosNube: (id) => {
    const rizos = [[52, 70, 17], [62, 50, 17], [82, 38, 18], [100, 34, 18], [118, 38, 18], [138, 50, 17], [148, 70, 17], [46, 94, 15], [154, 94, 15], [48, 118, 14], [152, 118, 14], [56, 138, 13], [144, 138, 13]];
    return {
      atras: rizos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-pelo)"/>`).join(''),
      frente: `<path d="M52 92Q50 54 100 50Q150 54 148 92Q138 72 122 70Q116 78 100 74Q84 78 78 70Q62 72 52 92Z" fill="url(#${id}-pelo)"/>`
        + [[70, 66], [90, 58], [110, 58], [130, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#${id}-pelo)"/>`).join('')
        + `<path d="M76 46q10-6 22-4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".3"/>`,
    };
  },
  trenzaLado: (id, o) => ({
    atras: `<path d="M53 90Q50 56 100 44Q150 56 147 90Q149 112 140 120L60 120Q51 112 53 90Z" fill="url(#${id}-pelo)"/>`
      + [0, 1, 2, 3].map((i) => `<ellipse cx="${150 - i * 1.5}" cy="${124 + i * 17}" rx="${12 - i}" ry="11" fill="url(#${id}-pelo)" stroke="${OSC(o.pelo, 0.75)}" stroke-width="1"/>`).join('')
      + `<path d="M144 190q2 8 -2 12M148 190q4 6 6 12" stroke="${o.pelo}" stroke-width="4" stroke-linecap="round"/>`
      + `<circle cx="146" cy="188" r="5" fill="${o.lazo}"/>`,
    frente: `<path d="M50 102Q44 48 100 44Q156 48 150 98Q146 80 132 70Q110 82 76 74Q62 82 58 104Q54 112 50 102Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M70 58Q88 48 110 50" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>`,
  }),
  // príncipes
  copete: (id) => ({
    atras: `<path d="M50 96Q46 52 100 46Q154 52 150 96L146 110L54 110Z" fill="url(#${id}-pelo)"/>`,
    frente: `<path d="M50 98Q44 48 102 42Q160 46 150 98Q144 80 134 72Q120 66 108 74Q96 60 74 70Q62 78 56 100Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M96 42Q112 30 126 40Q112 38 104 48Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M70 58Q86 50 104 52" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>`,
  }),
  rulitos: (id) => {
    const r = [[56, 76, 12], [62, 60, 13], [76, 48, 13], [92, 42, 13], [108, 42, 13], [124, 48, 13], [138, 60, 13], [144, 76, 12], [52, 92, 10], [148, 92, 10]];
    return {
      atras: '',
      frente: r.map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="url(#${id}-pelo)"/>`).join('')
        + `<path d="M58 84Q62 62 100 58Q138 62 142 84Q126 70 100 72Q74 70 58 84Z" fill="url(#${id}-pelo)"/>`
        + `<path d="M84 44q8-4 16-2" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".3"/>`,
    };
  },
  puntas: (id) => ({
    atras: `<path d="M50 96Q46 52 100 46Q154 52 150 96L146 110L54 110Z" fill="url(#${id}-pelo)"/>`,
    frente: `<path d="M48 100L52 72L42 62L62 58L60 40L80 48L88 30L102 44L116 30L122 48L142 40L140 58L158 62L148 74L152 100Q144 84 130 78L124 86L114 76L104 88L94 76L82 86L74 76Q60 84 48 100Z" fill="url(#${id}-pelo)" stroke-linejoin="round"/>`
      + `<path d="M74 58Q88 50 104 52" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".3"/>`,
  }),
  raya: (id) => ({
    atras: `<path d="M50 96Q46 52 100 46Q154 52 150 96L146 112L54 112Z" fill="url(#${id}-pelo)"/>`,
    frente: `<path d="M50 104Q44 46 100 44Q156 46 150 104Q146 84 140 74Q124 72 112 60Q100 74 70 76Q58 84 50 104Z" fill="url(#${id}-pelo)"/>`
      + `<path d="M112 60Q120 52 132 54" stroke="${'#000'}" stroke-width="1.2" opacity=".25" fill="none"/>`
      + `<path d="M66 60Q80 52 98 52" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>`,
  }),
};

// ---------- coronas ----------
const C = {
  luna: (id) => `<path d="M70 52L76 30L88 44L100 22L112 44L124 30L130 52Q100 44 70 52Z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<path d="M104 6a11 11 0 1 0 0 22a13 13 0 0 1 0-22z" fill="#fff6c2" stroke="#d99a12" stroke-width="1.3" stroke-linejoin="round"/>`
    + `<circle cx="76" cy="32" r="2.6" fill="#7fe3d0"/><circle cx="124" cy="32" r="2.6" fill="#7fe3d0"/><circle cx="100" cy="46" r="3" fill="#b98cff"/>`,
  corazones: (id) => `<path d="M74 54L72 36Q86 42 100 34Q114 42 128 36L126 54Q100 46 74 54Z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.5" stroke-linejoin="round"/>`
    + corazon(100, 26, 7, '#ff5c8a') + corazon(80, 34, 4.5, '#ff8fb1') + corazon(120, 34, 4.5, '#ff8fb1'),
  sol: (id) => `<path d="M72 54Q100 44 128 54L126 46Q100 38 74 46Z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.2"/>`
    + estrella(100, 30, 13, `url(#${id}-oro)`) + estrella(80, 40, 6.5, `url(#${id}-oro)`) + estrella(120, 40, 6.5, `url(#${id}-oro)`)
    + `<circle cx="100" cy="31" r="3.4" fill="#ff6fb5"/>`,
  flores: () => flor(70, 54, 5, '#ff8fb1') + flor(86, 46, 5.5, '#fff') + flor(100, 43, 6, '#b98cff') + flor(114, 46, 5.5, '#fff') + flor(130, 54, 5, '#ff8fb1')
    + `<path d="M64 60l6-3M136 60l-6-3" stroke="#5cc77a" stroke-width="3" stroke-linecap="round"/>`,
  corona: (id) => `<path d="M78 50L76 30L88 40L100 26L112 40L124 30L122 50Z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<rect x="77" y="46" width="46" height="7" rx="3" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.2"/>`
    + `<circle cx="100" cy="49.5" r="2.8" fill="#e8394d"/><circle cx="88" cy="49.5" r="2" fill="#3f8cff"/><circle cx="112" cy="49.5" r="2" fill="#3f8cff"/>`
    + `<circle cx="76" cy="30" r="2.6" fill="#fff6c2"/><circle cx="100" cy="26" r="3" fill="#fff6c2"/><circle cx="124" cy="30" r="2.6" fill="#fff6c2"/>`,
  ladeada: (id) => `<g transform="rotate(12 112 40)"><path d="M92 50L90 32L101 40L112 28L123 40L134 32L132 50Z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<rect x="90" y="46" width="44" height="6" rx="3" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1.2"/><circle cx="112" cy="49" r="2.6" fill="#2ec27e"/></g>`,
  laurel: () => {
    const hojas = (lado) => [0, 1, 2, 3, 4].map((i) => {
      const x = 100 + lado * (14 + i * 9), y = 48 + i * i * 0.9;
      return `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.2" fill="${i % 2 ? '#f5c542' : '#ffdf6e'}" transform="rotate(${lado * (-20 + i * 9)} ${x} ${y})"/>`;
    }).join('');
    return hojas(-1) + hojas(1) + `<circle cx="100" cy="46" r="5" fill="#e8394d" stroke="#ffdf6e" stroke-width="2"/>`;
  },
  diadema: (id) => `<path d="M60 64Q100 36 140 64" stroke="url(#${id}-oro)" stroke-width="6" fill="none" stroke-linecap="round"/>`
    + `<path d="M100 32l7 12h-14z" fill="url(#${id}-oro)" stroke="#d99a12" stroke-width="1"/><circle cx="100" cy="50" r="5.5" fill="#7b5cff" stroke="#fff6c2" stroke-width="2"/>`,
};

// ---------- catálogo ----------
const DATOS = [
  { id: 'p1', grupo: 'nina', nombre: 'Luna', piel: '#ffdcc4', pelo: '#b79ae8', ojos: '#6a4fc4', ropa: '#5fd0c0', adorno: '#fff6c2', lazo: '#b98cff', deco: 'estrellas', peinado: 'largoOndas', corona: 'luna', collar: '#b98cff', pestanas: true },
  { id: 'p2', grupo: 'nina', nombre: 'Coral', piel: '#e6ad84', pelo: '#7a4528', ojos: '#5a3a22', ropa: '#ff8f7a', adorno: '#fff', lazo: '#ff4f7e', deco: 'corazones', peinado: 'dosMonos', corona: 'corazones', collar: '#ff4f7e', pestanas: true },
  { id: 'p3', grupo: 'nina', nombre: 'Dulce', piel: '#8a5636', pelo: '#2a1a14', ojos: '#4a2a18', ropa: '#c45ae0', adorno: '#ffe27a', lazo: '#ff6fb5', deco: 'estrellas', peinado: 'rizosNube', corona: 'sol', collar: '#ffe27a', pestanas: true },
  { id: 'p4', grupo: 'nina', nombre: 'Flor', piel: '#d9a46e', pelo: '#c8642e', ojos: '#2f7a4f', ropa: '#ffd54f', adorno: '#fff', lazo: '#ff8fb1', deco: 'flores', peinado: 'trenzaLado', corona: 'flores', pestanas: true },
  { id: 'k1', grupo: 'nino', nombre: 'Leo', piel: '#f8cfae', pelo: '#e3b04b', ojos: '#3a6fd1', ropa: '#3f7de8', capa: '#e8394d', pantalon: '#f4f1ea', botas: '#5a3a22', banda: '#ffd84d', peinado: 'copete', corona: 'corona' },
  { id: 'k2', grupo: 'nino', nombre: 'Teo', piel: '#6e432a', pelo: '#1e1410', ojos: '#3a2416', ropa: '#1fa37a', capa: '#f2b322', pantalon: '#2d3a4a', botas: '#2a1c14', banda: '#e8394d', peinado: 'rulitos', corona: 'ladeada' },
  { id: 'k3', grupo: 'nino', nombre: 'Nico', piel: '#c98d5b', pelo: '#6b3e22', ojos: '#4a2c16', ropa: '#a8324a', capa: '#2c3e8f', capaDeco: 'estrellas', pantalon: '#f4f1ea', botas: '#3a2416', banda: '#ffd84d', peinado: 'puntas', corona: 'laurel' },
  { id: 'k4', grupo: 'nino', nombre: 'Tomi', piel: '#ffe2cf', pelo: '#2b2b3a', ojos: '#3b8f86', ropa: '#8b6cf0', capa: '#22b5c4', pantalon: '#3a2f5c', botas: '#2b2b3a', banda: '#7fe3d0', peinado: 'raya', corona: 'diadema' },
];

function dibujar(o) {
  const id = 'nm-' + o.id, pelo = P[o.peinado](id, o), esNina = o.grupo === 'nina';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" role="img" aria-label="${o.nombre}">`
    + defs(id, o) + sombra
    + (esNina ? '' : capaAtras(id, o))
    + pelo.atras
    + (esNina ? vestido(id, o) : traje(id, o))
    + cabeza(id) + cara(id, o) + pelo.frente
    + C[o.corona](id)
    + `</svg>`;
}

export const PERSONAJES = DATOS.map((o) => ({ id: o.id, grupo: o.grupo, nombre: o.nombre, svg: dibujar(o) }));

const POR_ID = Object.fromEntries(PERSONAJES.map((p) => [p.id, p]));
const VIEJOS = ['p1', 'p2', 'p3', 'p4']; // avatares guardados como número 0-3

export function personajeSVG(id) {
  if (POR_ID[id]) return POR_ID[id].svg;
  const n = Number(id);
  const viejo = Number.isInteger(n) && id !== '' && id !== null ? VIEJOS[((n % 4) + 4) % 4] : 'p1';
  return POR_ID[viejo].svg;
}
