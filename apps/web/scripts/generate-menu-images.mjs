// Genera las ilustraciones SVG de la carta de la demo (apps/web/public/images/menu).
// Son dibujos vectoriales simples hechos con código: sin fotos de terceros ni licencias.
// Uso: node apps/web/scripts/generate-menu-images.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/images/menu');
mkdirSync(OUT, { recursive: true });

const W = 400;
const H = 300;

/** Marco común: fondo suave con un círculo de luz y una sombra bajo el plato. */
function frame(bg, accent, body, shadow = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img">
  <defs>
    <radialGradient id="g" cx="50%" cy="40%" r="75%">
      <stop offset="0" stop-color="${accent}"/>
      <stop offset="1" stop-color="${bg}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${shadow ? `<ellipse cx="200" cy="262" rx="120" ry="14" fill="#000" opacity=".08"/>` : ''}
  ${body}
</svg>
`;
}

const BG = {
  burgers: ['#fde7c7', '#fff6e8'],
  kebabs: ['#f8e3cf', '#fff4ea'],
  pizzas: ['#fbd9cf', '#fff1ec'],
  sides: ['#fdf0c2', '#fffaea'],
  drinks: ['#d9ecf7', '#f1f9fe'],
  desserts: ['#f3dfe9', '#fdf3f8'],
};

// ---------- Hamburguesas ----------
function burger({
  patties = 1,
  patty = '#7c3f1d',
  cheese = true,
  bun = '#e7a24b',
  veggie = false,
}) {
  let y = 196;
  const layers = [];
  layers.push(`<rect x="96" y="${y}" width="208" height="38" rx="16" fill="${bun}"/>`); // pan de abajo
  y -= 6;
  for (let i = 0; i < patties; i++) {
    y -= 26;
    layers.push(`<rect x="88" y="${y}" width="224" height="30" rx="14" fill="${patty}"/>`);
    if (cheese) {
      layers.push(
        `<path d="M92 ${y + 2} h216 l-14 18 -16 -10 -18 16 -20 -14 -22 16 -18 -14 -20 14 -18 -16 -20 12 -18 -14 -14 12 z" fill="#f6c638"/>`,
      );
    }
    y -= 4;
  }
  y -= 10;
  if (veggie) {
    layers.push(`<ellipse cx="200" cy="${y + 10}" rx="108" ry="10" fill="#7fb24a"/>`);
    layers.push(`<rect x="110" y="${y - 2}" width="180" height="10" rx="5" fill="#e25b45"/>`);
  } else {
    layers.push(
      `<path d="M86 ${y + 12} q14 -14 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 v8 h-226 z" fill="#6fbf4a"/>`,
    );
    layers.push(`<rect x="104" y="${y - 2}" width="192" height="10" rx="5" fill="#e04a3a"/>`);
  }
  // pan de arriba con semillas
  layers.push(`<path d="M92 ${y - 2} q0 -78 108 -78 q108 0 108 78 z" fill="${bun}"/>`);
  layers.push(
    `<path d="M120 ${y - 30} q30 -40 80 -42" stroke="#fff" stroke-opacity=".35" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  );
  for (const [sx, sy] of [
    [150, -48],
    [180, -60],
    [215, -58],
    [245, -44],
    [200, -38],
    [170, -30],
    [232, -26],
  ]) {
    layers.push(
      `<ellipse cx="${sx}" cy="${y + sy}" rx="5" ry="3" fill="#fbe3b5" transform="rotate(-20 ${sx} ${y + sy})"/>`,
    );
  }
  return layers.join('\n  ');
}

// ---------- Kebabs ----------
function pita() {
  return `<path d="M100 120 q100 -40 200 0 l-22 120 q-78 26 -156 0 z" fill="#efc07a"/>
  <path d="M112 126 q88 -34 176 0 q-10 26 -30 30 q-60 14 -116 0 q-22 -6 -30 -30z" fill="#a0522d"/>
  <circle cx="140" cy="118" r="12" fill="#6fbf4a"/><circle cx="170" cy="108" r="11" fill="#e04a3a"/>
  <circle cx="205" cy="104" r="12" fill="#6fbf4a"/><circle cx="240" cy="108" r="11" fill="#f4f1e8"/>
  <circle cx="265" cy="118" r="12" fill="#e04a3a"/>
  <path d="M130 132 q70 20 140 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>
  <path d="M116 160 q84 24 168 0" stroke="#d99a4e" stroke-width="5" fill="none" opacity=".6"/>`;
}

function wrap({ filling = '#a0522d', greens = true }) {
  return `<g transform="rotate(-18 200 160)">
    <rect x="70" y="116" width="250" height="84" rx="42" fill="#f1d199"/>
    <ellipse cx="320" cy="158" rx="30" ry="42" fill="#e8c27f"/>
    <ellipse cx="320" cy="158" rx="22" ry="33" fill="${filling}"/>
    ${greens ? '<circle cx="312" cy="140" r="8" fill="#6fbf4a"/><circle cx="326" cy="170" r="7" fill="#e04a3a"/><circle cx="314" cy="174" r="6" fill="#f4f1e8"/>' : ''}
    <path d="M100 128 q80 -8 180 0" stroke="#fff" stroke-opacity=".4" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M120 200 l20 -84 M180 200 l20 -84 M240 200 l20 -84" stroke="#d9a75e" stroke-width="3" opacity=".6"/>
  </g>`;
}

function plate(contents) {
  return `<ellipse cx="200" cy="170" rx="150" ry="92" fill="#fff"/>
  <ellipse cx="200" cy="170" rx="118" ry="70" fill="#f4f1ea"/>
  ${contents}`;
}

const friesSticks = (x0, y0, n, color = '#f6c638') =>
  Array.from({ length: n }, (_, i) => {
    const x = x0 + i * 14;
    const h = 60 + ((i * 37) % 30);
    const rot = ((i * 23) % 24) - 12;
    return `<rect x="${x}" y="${y0 - h}" width="11" height="${h}" rx="3" fill="${color}" transform="rotate(${rot} ${x} ${y0})"/>`;
  }).join('');

// ---------- Pizzas ----------
function pizza(toppings) {
  const pos = [
    [150, 120],
    [240, 115],
    [200, 160],
    [135, 190],
    [265, 185],
    [195, 215],
    [170, 90],
    [230, 85],
    [290, 150],
    [110, 155],
  ];
  const tops = toppings
    .map(({ color, r = 12, shape = 'circle' }, idx) =>
      pos
        .filter((_, i) => i % toppings.length === idx)
        .map(([x, y]) =>
          shape === 'leaf'
            ? `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r / 2}" fill="${color}" transform="rotate(35 ${x} ${y})"/>`
            : shape === 'strip'
              ? `<rect x="${x - r}" y="${y - 4}" width="${r * 2}" height="8" rx="4" fill="${color}" transform="rotate(-25 ${x} ${y})"/>`
              : `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`,
        )
        .join(''),
    )
    .join('');
  return `<circle cx="200" cy="152" r="118" fill="#e2a457"/>
  <circle cx="200" cy="152" r="100" fill="#d8432f"/>
  <path d="M120 140 q20 -40 60 -30 q30 -40 70 -10 q40 0 40 40 q20 40 -20 60 q-20 40 -70 20 q-40 20 -60 -20 q-40 -20 -20 -60z" fill="#f7dc8c"/>
  ${tops}`;
}

// ---------- Para picar ----------
function friesBox(color = '#d8432f') {
  return `${friesSticks(132, 170, 10)}
  <path d="M120 140 h160 l-18 118 h-124 z" fill="${color}"/>
  <path d="M120 140 q80 30 160 0" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="10"/>
  <circle cx="200" cy="200" r="22" fill="#fff" opacity=".9"/>
  <path d="M190 200 l8 8 14 -16" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

function kebabFries() {
  return `<rect x="96" y="150" width="208" height="96" rx="18" fill="#3b3b3b"/>
  ${friesSticks(110, 190, 13)}
  <path d="M110 170 q30 -20 60 -4 q30 -24 60 -4 q30 -20 64 0 v20 h-184z" fill="#a0522d"/>
  <path d="M112 164 q20 12 40 0 t40 0 t40 0 t40 0 t36 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M122 176 q20 10 40 0 t40 0 t40 0 t40 0" stroke="#e04a3a" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

function nuggets() {
  const blobs = [
    [150, 170],
    [200, 160],
    [250, 172],
    [175, 205],
    [228, 208],
    [130, 210],
    [272, 212],
  ];
  return `<path d="M100 190 h200 l-14 64 h-172 z" fill="#f6c638"/>
  ${blobs.map(([x, y]) => `<path d="M${x - 26} ${y} q-4 -22 20 -24 q26 -6 32 14 q8 22 -14 28 q-30 8 -38 -18z" fill="#d48a33"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#b06a1f"/>`).join('')}
  <path d="M100 190 h200" stroke="#e0b028" stroke-width="8"/>`;
}

function onionRings() {
  const rings = [
    [150, 175, 46],
    [235, 165, 50],
    [195, 215, 42],
  ];
  return plate(
    rings
      .map(
        ([x, y, r]) =>
          `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#d89a3a" stroke-width="22"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#f2c46d" stroke-width="10" stroke-dasharray="6 8"/>`,
      )
      .join(''),
  );
}

// ---------- Bebidas ----------
function can(color) {
  return `<rect x="150" y="70" width="100" height="186" rx="16" fill="${color}"/>
  <rect x="150" y="70" width="100" height="20" rx="8" fill="#c9ced6"/>
  <rect x="150" y="238" width="100" height="18" rx="8" fill="#c9ced6"/>
  <rect x="164" y="96" width="14" height="136" rx="7" fill="#fff" opacity=".25"/>
  <circle cx="200" cy="164" r="28" fill="#fff" opacity=".9"/>
  <path d="M186 164 q14 -22 28 0 q-14 22 -28 0z" fill="${color}"/>`;
}

function bottle({ glass, label, liquid, cap }) {
  return `<path d="M180 56 h40 v40 q34 24 34 64 v96 q0 10 -10 10 h-88 q-10 0 -10 -10 v-96 q0 -40 34 -64z" fill="${glass}"/>
  ${liquid ? `<path d="M152 150 q48 -10 96 0 v106 q0 10 -10 10 h-76 q-10 0 -10 -10z" fill="${liquid}" opacity=".85"/>` : ''}
  <rect x="176" y="44" width="48" height="18" rx="5" fill="${cap}"/>
  <rect x="152" y="170" width="96" height="52" rx="6" fill="${label}"/>
  <rect x="166" y="110" width="12" height="130" rx="6" fill="#fff" opacity=".35"/>`;
}

function ayranCup() {
  return `<path d="M140 90 h120 l-14 164 q0 8 -8 8 h-76 q-8 0 -8 -8z" fill="#ffffff" stroke="#cfd8df" stroke-width="4"/>
  <path d="M146 120 h108 l-10 130 h-88z" fill="#f4f7f9"/>
  <ellipse cx="200" cy="120" rx="54" ry="10" fill="#fff" stroke="#dbe3e9" stroke-width="3"/>
  <circle cx="184" cy="114" r="5" fill="#e7edf1"/><circle cx="214" cy="118" r="4" fill="#e7edf1"/>
  <path d="M236 70 l-14 96" stroke="#6fbf4a" stroke-width="8" stroke-linecap="round"/>`;
}

// ---------- Postres ----------
function baklava() {
  const piece = (x, y) =>
    `<path d="M${x} ${y - 40} l44 40 -44 40 -44 -40z" fill="#e0a64c"/>
  <path d="M${x} ${y - 30} l34 30 -34 30 -34 -30z" fill="#f2c46d"/>
  <path d="M${x - 34} ${y} h68" stroke="#c98a2e" stroke-width="3"/>
  <circle cx="${x}" cy="${y - 2}" r="9" fill="#7fb24a"/>`;
  return plate(`${piece(150, 175)}${piece(250, 175)}${piece(200, 140)}`);
}

function iceCream() {
  return `<path d="M128 150 h144 l-18 104 h-108z" fill="#f2f2f2" stroke="#dcdcdc" stroke-width="4"/>
  <circle cx="168" cy="140" r="42" fill="#f7e3b5"/>
  <circle cx="236" cy="140" r="42" fill="#6b3f2a"/>
  <circle cx="200" cy="108" r="40" fill="#f4a3b4"/>
  <circle cx="186" cy="96" r="8" fill="#fff" opacity=".5"/>
  <rect x="236" y="66" width="10" height="56" rx="5" fill="#e2a457" transform="rotate(25 241 94)"/>`;
}

function brownie() {
  return plate(`<path d="M128 150 l80 -36 72 36 -80 40z" fill="#5a3520"/>
  <path d="M128 150 v40 l72 40 v-40z" fill="#3f2414"/>
  <path d="M200 190 v40 l80 -40 v-40z" fill="#4a2c1a"/>
  <circle cx="196" cy="140" r="6" fill="#7a4a2e"/><circle cx="226" cy="150" r="5" fill="#7a4a2e"/>
  <circle cx="170" cy="150" r="5" fill="#7a4a2e"/>
  <path d="M150 136 q30 -10 50 6 q20 -16 46 -4" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>`);
}

const IMAGES = {
  'burger-classic': ['burgers', burger({})],
  'burger-double': ['burgers', burger({ patties: 2 })],
  'burger-chicken': ['burgers', burger({ patty: '#d48a33', cheese: false })],
  'burger-veggie': [
    'burgers',
    burger({ patty: '#8e3b46', cheese: false, veggie: true, bun: '#d9a35a' }),
  ],
  'kebab-pita': ['kebabs', pita()],
  'kebab-durum': ['kebabs', wrap({})],
  'kebab-plate': [
    'kebabs',
    plate(`${friesSticks(120, 200, 6)}<path d="M200 130 q50 -10 80 20 q10 30 -30 44 q-40 10 -60 -14z" fill="#a0522d"/>
  <circle cx="160" cy="210" r="14" fill="#6fbf4a"/><circle cx="186" cy="222" r="12" fill="#e04a3a"/>
  <path d="M214 150 q30 10 50 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`),
  ],
  'falafel-wrap': ['kebabs', wrap({ filling: '#8a6a2f' })],
  'pizza-margherita': [
    'pizzas',
    pizza([
      { color: '#4f9a3a', r: 13, shape: 'leaf' },
      { color: '#fff3d1', r: 14 },
    ]),
  ],
  'pizza-pepperoni': ['pizzas', pizza([{ color: '#a8261b', r: 15 }])],
  'pizza-bbq': [
    'pizzas',
    pizza([
      { color: '#5a2e1a', r: 11 },
      { color: '#c0392b', r: 14, shape: 'strip' },
      { color: '#e9d8f0', r: 9 },
    ]),
  ],
  'pizza-veggie': [
    'pizzas',
    pizza([
      { color: '#3f8f3a', r: 14, shape: 'strip' },
      { color: '#e8c06a', r: 8 },
      { color: '#2b2b2b', r: 7 },
      { color: '#e04a3a', r: 13, shape: 'strip' },
    ]),
  ],
  fries: ['sides', friesBox()],
  'kebab-fries': ['sides', kebabFries()],
  nuggets: ['sides', nuggets()],
  'onion-rings': ['sides', onionRings()],
  soda: ['drinks', can('#d8432f')],
  water: [
    'drinks',
    bottle({ glass: '#bfe1f5', label: '#2e86c1', liquid: '#e3f3fc', cap: '#2e86c1' }),
  ],
  beer: ['drinks', bottle({ glass: '#7a4a14', label: '#f6d36b', liquid: null, cap: '#c9a227' })],
  ayran: ['drinks', ayranCup()],
  baklava: ['desserts', baklava()],
  'ice-cream': ['desserts', iceCream()],
  brownie: ['desserts', brownie()],
};

for (const [name, [category, body]] of Object.entries(IMAGES)) {
  const [bg, accent] = BG[category];
  writeFileSync(join(OUT, `${name}.svg`), frame(bg, accent, body));
}
console.log(`${Object.keys(IMAGES).length} ilustraciones en ${OUT}`);
