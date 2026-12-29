// Usage: npm i --no-save opentype.js sharp && node scripts/make-logo.js .
// Builds AFTERGLOW logo lockups from the app-icon mark + Fraunces wordmark (as paths).
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const sharp = require('sharp');
const { Buffer } = require('buffer');

const ROOT = process.argv[2];
const OUT = path.join(ROOT, 'assets/brand');
const font = opentype.loadSync(path.join(ROOT, 'node_modules/@expo-google-fonts/fraunces/300Light/Fraunces_300Light.ttf'));

const INK_DARK = '#17151C';
const INK_LIGHT = '#F4F1EC';

// Mark in its own 1024 space; visible bounds x 276..748, y 324..786; horizon y = 560.
const MARK = { x0: 276, y0: 324, w: 472, h: 462, horizon: 560 };

const PALETTES = {
  // On dark: the app icon's own colours.
  dark: { sun: ['#FFE2B8', '#F2B880', '#E8735A'], line: ['#E8735A', '#F2B880'], fade: [0.95, 0.6, 0.32] },
  // On light: same family, deeper, so it holds up on cream/white.
  light: { sun: ['#F9C27F', '#EE9555', '#D65E3C'], line: ['#D65E3C', '#EE9555'], fade: [1, 0.78, 0.55] },
};

function markDefs(id, pal) {
  const p = PALETTES[pal];
  return `<linearGradient id="${id}sun" x1="0" y1="${MARK.y0}" x2="0" y2="${MARK.horizon + 236}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${p.sun[0]}"/><stop offset="0.55" stop-color="${p.sun[1]}"/><stop offset="1" stop-color="${p.sun[2]}"/>
    </linearGradient>
    <linearGradient id="${id}line" x1="282" y1="0" x2="742" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${p.line[0]}"/><stop offset="1" stop-color="${p.line[1]}"/>
    </linearGradient>
    <clipPath id="${id}above"><rect x="0" y="0" width="1024" height="${MARK.horizon}"/></clipPath>`;
}

function markBody(id, pal, mono) {
  const sun = mono ?? `url(#${id}sun)`;
  const line = mono ?? `url(#${id}line)`;
  const f = mono ? [1, 0.7, 0.45] : PALETTES[pal].fade;
  return `<circle cx="512" cy="560" r="236" fill="${sun}" clip-path="url(#${id}above)"/>
    <rect x="282" y="612" width="460" height="34" rx="17" fill="${line}" opacity="${f[0]}"/>
    <rect x="342" y="682" width="340" height="34" rx="17" fill="${line}" opacity="${f[1]}"/>
    <rect x="402" y="752" width="220" height="34" rx="17" fill="${line}" opacity="${f[2]}"/>`;
}

/** Wordmark as one path, tracked; returns path data and its box (baseline at y=0). */
function wordmark(size, trackingEm) {
  const scale = size / font.unitsPerEm;
  let x = 0;
  const parts = [];
  const glyphs = font.stringToGlyphs('AFTERGLOW');
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(x, 0, size).toPathData(2));
    x += g.advanceWidth * scale + (i < glyphs.length - 1 ? trackingEm * size : 0);
  });
  const capH = (font.tables.os2.sCapHeight || 0.7 * font.unitsPerEm) * scale;
  return { d: parts.join(''), width: x, capH };
}

function horizontal(id, pal, ink, mono) {
  const mk = 1; // mark scale
  const wm = wordmark(238, 0.28);
  const gap = 120;
  const width = MARK.w * mk + gap + wm.width;
  const height = MARK.h * mk;
  // Wordmark baseline sits on the horizon line.
  const baseline = (MARK.horizon - MARK.y0) * mk;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(width)} ${height}" width="${Math.ceil(width)}" height="${height}">
  <title>AFTERGLOW</title>
  <defs>${markDefs(id, pal)}</defs>
  <g transform="translate(${-MARK.x0} ${-MARK.y0})">${markBody(id, pal, mono)}</g>
  <path transform="translate(${MARK.w * mk + gap} ${baseline})" fill="${ink}" d="${wm.d}"/>
</svg>
`;
}

function stacked(id, pal, ink, mono) {
  const wm = wordmark(150, 0.3);
  const width = Math.max(wm.width, MARK.w);
  const gap = 70;
  const height = MARK.h + gap + wm.capH;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(width)} ${Math.ceil(height)}" width="${Math.ceil(width)}" height="${Math.ceil(height)}">
  <title>AFTERGLOW</title>
  <defs>${markDefs(id, pal)}</defs>
  <g transform="translate(${(width - MARK.w) / 2 - MARK.x0} ${-MARK.y0})">${markBody(id, pal, mono)}</g>
  <path transform="translate(${(width - wm.width) / 2} ${MARK.h + gap + wm.capH})" fill="${ink}" d="${wm.d}"/>
</svg>
`;
}

const files = {
  'logo-horizontal-on-dark.svg': horizontal('hd', 'dark', INK_LIGHT),
  'logo-horizontal-on-light.svg': horizontal('hl', 'light', INK_DARK),
  'logo-stacked-on-dark.svg': stacked('sd', 'dark', INK_LIGHT),
  'logo-stacked-on-light.svg': stacked('sl', 'light', INK_DARK),
  'logo-horizontal-mono-white.svg': horizontal('mw', 'dark', '#FFFFFF', '#FFFFFF'),
  'logo-horizontal-mono-black.svg': horizontal('mb', 'dark', '#000000', '#000000'),
  'logo-stacked-mono-white.svg': stacked('smw', 'dark', '#FFFFFF', '#FFFFFF'),
};

/** Places an SVG (by its viewBox) centred in a square canvas at `fraction` of its width. */
function placeInSquare(svg, size, fraction, background) {
  const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const scale = Math.min((size * fraction) / w, (size * fraction) / h);
  const inner = svg
    .replace(/<\?xml[^>]*>/, '')
    .replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, '$1')
    .replace(/<svg /, `<svg x="${(size - w * scale) / 2}" y="${(size - h * scale) / 2}" width="${w * scale}" height="${h * scale}" `);
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}${inner}</svg>`;
}

/**
 * App icons from the stacked lockup. Android adaptive layers keep the logo in
 * the central safe zone (launchers crop to circles/squircles); the favicon
 * stays the bare mark because text is unreadable at 48 px.
 */
async function makeIcons() {
  const A = path.join(ROOT, 'assets');
  const stackedDark = files['logo-stacked-on-dark.svg'];
  const stackedMono = files['logo-stacked-mono-white.svg'];
  const render = (svg, out) =>
    sharp(Buffer.from(svg), { density: 144 }).resize(1024, 1024).png().toFile(path.join(A, out));
  await render(placeInSquare(stackedDark, 1024, 0.72, '#0B0A0F'), 'icon.png');
  await render(placeInSquare(stackedDark, 1024, 0.56), 'android-icon-foreground.png');
  await render(placeInSquare(stackedMono, 1024, 0.56), 'android-icon-monochrome.png');
  await render(placeInSquare(stackedDark, 1024, 0.9), 'splash-icon.png');
  console.log('wrote icon.png, android-icon-foreground.png, android-icon-monochrome.png, splash-icon.png');
}

(async () => {
  for (const [name, svg] of Object.entries(files)) {
    fs.writeFileSync(path.join(OUT, name), svg);
    await sharp(Buffer.from(svg), { density: 144 }).resize({ width: 1600 }).png().toFile(path.join(OUT, name.replace('.svg', '.png')));
    console.log('wrote', name);
  }
  // Overview sheet for the README: each lockup on its intended background.
  const cell = async (name, bg) => {
    const img = await sharp(path.join(OUT, name.replace('.svg', '.png'))).resize({ width: 640, height: 300, fit: 'inside' }).toBuffer();
    return sharp({ create: { width: 800, height: 420, channels: 4, background: bg } })
      .composite([{ input: img, gravity: 'centre' }]).png().toBuffer();
  };
  const cells = await Promise.all([
    cell('logo-horizontal-on-dark.svg', '#0B0A0F'),
    cell('logo-horizontal-on-light.svg', '#F7F3EE'),
    cell('logo-stacked-on-dark.svg', '#0B0A0F'),
    cell('logo-stacked-on-light.svg', '#F7F3EE'),
  ]);
  await sharp({ create: { width: 1600, height: 840, channels: 4, background: '#0B0A0F' } })
    .composite(cells.map((input, i) => ({ input, left: (i % 2) * 800, top: Math.floor(i / 2) * 420 })))
    .png().toFile(path.join(OUT, 'logo-sheet.png'));
  console.log('wrote logo-sheet.png');

  await makeIcons();
})().catch((e) => { console.error(e); process.exit(1); });
