/**
 * Genera los iconos de Glambook a partir de un SVG de marca (degradado rosa +
 * "G" blanca), sin depender de herramientas externas: solo `sharp` (dev).
 *
 *   node scripts/make-icon.mjs
 *
 * Produce:
 *   resources/icon.png            1024x1024 (fuente para @capacitor/assets)
 *   resources/icon-foreground.png 1024x1024 (G sobre transparente, icono adaptativo)
 *   resources/splash.png          2732x2732 (fuente de splash nativo)
 *   public/icon-512.png / public/icon-192.png (PWA / web)
 *
 * Después, para regenerar los mipmaps de Android:
 *   npx @capacitor/assets generate --android --iconBackgroundColor '#c9687a'
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

// "G" geométrica dibujada como trazo (independiente de fuentes del sistema):
// arco abierto por la derecha + barra horizontal hacia el centro. viewBox 0 0 100 100.
const G_STROKE = (color, width) => `
  <g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round">
    <path d="M 78.5 32.5 A 34 34 0 1 0 84 50" />
    <path d="M 84 50 L 62 50" />
  </g>`;

/** SVG del icono completo: fondo degradado con esquinas redondeadas + G blanca. */
function iconSvg(size, { transparent = false } = {}) {
  const r = Math.round(size * 0.225); // radio de esquina estilo app (rounded-square)
  const bg = transparent
    ? ''
    : `<defs>
         <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
           <stop offset="0" stop-color="#c9687a"/>
           <stop offset="1" stop-color="#a84d61"/>
         </linearGradient>
       </defs>
       <rect width="${size}" height="${size}" rx="${r}" fill="url(#bg)"/>`;
  // La G ocupa el 56% del lienzo, centrada (en el adaptativo, algo menor por la zona segura).
  const gScale = transparent ? 0.42 : 0.56;
  const gSize = size * gScale;
  const off = (size - gSize) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${bg}
    <svg x="${off}" y="${off}" width="${gSize}" height="${gSize}" viewBox="0 0 100 100">
      ${G_STROKE('#ffffff', 13)}
    </svg>
  </svg>`;
}

/** SVG del splash: fondo crema liso con el badge de marca centrado. */
function splashSvg(size) {
  const badge = size * 0.14;
  const off = (size - badge) / 2;
  const r = Math.round(badge * 0.225);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#faf9f7"/>
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c9687a"/>
        <stop offset="1" stop-color="#a84d61"/>
      </linearGradient>
    </defs>
    <rect x="${off}" y="${off}" width="${badge}" height="${badge}" rx="${r}" fill="url(#bg)"/>
    <svg x="${off + badge * 0.22}" y="${off + badge * 0.22}" width="${badge * 0.56}" height="${badge * 0.56}" viewBox="0 0 100 100">
      ${G_STROKE('#ffffff', 13)}
    </svg>
  </svg>`;
}

mkdirSync('resources', { recursive: true });

const render = (svg, file) => sharp(Buffer.from(svg)).png().toFile(file);

await render(iconSvg(1024), 'resources/icon.png');
await render(iconSvg(1024, { transparent: true }), 'resources/icon-foreground.png');
await render(splashSvg(2732), 'resources/splash.png');
await render(iconSvg(512), 'public/icon-512.png');
await render(iconSvg(192), 'public/icon-192.png');

console.log('Iconos generados: resources/{icon,icon-foreground,splash}.png y public/icon-{512,192}.png');
