import { FoilStyle } from '../types/game';

interface FoilPalette {
  stops: [number, string][];
  grainLight: string;
  grainDark: string;
  starColor: string;
  textColor: string;
  subTextColor: string;
  particleColors: string[];
}

/**
 * Soft matte watercolor/gouache paper scratch-off foil palettes
 * matching the hand-painted cozy aesthetic of ui-prototype.png.
 */
const PALETTES: Record<FoilStyle, FoilPalette> = {
  silver: {
    stops: [
      [0, '#b5bac2'],
      [0.35, '#cfd3da'],
      [0.7, '#b0b5be'],
      [1, '#c3c7cf'],
    ],
    grainLight: 'rgba(255, 252, 245, 0.24)',
    grainDark: 'rgba(72, 68, 65, 0.14)',
    starColor: 'rgba(92, 96, 106, 0.30)',
    textColor: 'rgba(74, 60, 50, 0.82)',
    subTextColor: 'rgba(74, 60, 50, 0.62)',
    particleColors: ['#c5c9d1', '#dfe2e8', '#9ea4b0', '#b4b9c2'],
  },
  gold: {
    stops: [
      [0, '#d2b270'],
      [0.35, '#e6cb8e'],
      [0.7, '#c7a25c'],
      [1, '#dcbe7c'],
    ],
    grainLight: 'rgba(255, 250, 230, 0.26)',
    grainDark: 'rgba(110, 72, 28, 0.14)',
    starColor: 'rgba(130, 82, 24, 0.24)',
    textColor: 'rgba(92, 52, 16, 0.84)',
    subTextColor: 'rgba(92, 52, 16, 0.62)',
    particleColors: ['#e3c582', '#f2dca6', '#c9a359', '#ebd294'],
  },
  rose: {
    stops: [
      [0, '#cfa698'],
      [0.38, '#e3c0b4'],
      [0.72, '#c29586'],
      [1, '#d8b2a5'],
    ],
    grainLight: 'rgba(255, 245, 240, 0.25)',
    grainDark: 'rgba(105, 58, 45, 0.14)',
    starColor: 'rgba(120, 62, 48, 0.24)',
    textColor: 'rgba(92, 44, 34, 0.82)',
    subTextColor: 'rgba(92, 44, 34, 0.62)',
    particleColors: ['#dfb8ab', '#efd3c9', '#c49688', '#d9b1a3'],
  },
  holo: {
    stops: [
      [0, '#d8bed0'],
      [0.35, '#e8d8c8'],
      [0.7, '#c7d2de'],
      [1, '#dfc8d8'],
    ],
    grainLight: 'rgba(255, 252, 248, 0.28)',
    grainDark: 'rgba(85, 65, 92, 0.12)',
    starColor: 'rgba(105, 72, 112, 0.24)',
    textColor: 'rgba(82, 45, 76, 0.82)',
    subTextColor: 'rgba(82, 45, 76, 0.62)',
    particleColors: ['#e6cfe0', '#f0dfd0', '#cdd8e4', '#e3c7d8'],
  },
};

export function getFoilParticleColors(style: FoilStyle): string[] {
  return PALETTES[style].particleColors;
}

export function drawFoilTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: FoilStyle,
  hintTitle: string,
  hintSub?: string
) {
  const pal = PALETTES[style];
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  // 1. Matte gouache base gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  pal.stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Watercolor paper mottled texture spots
  const blotches = Math.min(180, Math.floor((width * height) / 700));
  for (let i = 0; i < blotches; i++) {
    ctx.fillStyle = i % 2 === 0 ? pal.grainLight : pal.grainDark;
    const rx = Math.random() * width;
    const ry = Math.random() * height;
    const r = 4 + Math.random() * 14;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Fine watercolor paper tooth grain
  const grainCount = Math.min(1000, Math.floor((width * height) / 110));
  for (let i = 0; i < grainCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? pal.grainLight : pal.grainDark;
    ctx.fillRect(Math.random() * width, Math.random() * height, 2.2, 2);
  }

  // 4. Three cute embossed cartoon stars (matching ui-prototype.png!)
  if (width > 120 && height > 60) {
    const starSize = Math.round(Math.min(width * 0.16, height * 0.36));
    ctx.fillStyle = pal.starColor;
    ctx.font = `900 ${starSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [0.22, 0.5, 0.78].forEach((rx) => {
      ctx.fillText('★', width * rx, height * 0.5);
    });
  }

  // 5. Hand-inked prompt text
  const titleSize = Math.max(12, Math.min(17, Math.round(width * 0.048)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.textColor;
  ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  ctx.fillText(hintTitle, width / 2, hintSub ? height / 2 - titleSize * 0.52 : height / 2);

  if (hintSub) {
    const subSize = Math.max(10, Math.min(12, Math.round(width * 0.03)));
    ctx.fillStyle = pal.subTextColor;
    ctx.font = `700 ${subSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(hintSub, width / 2, height / 2 + titleSize * 0.72);
  }

  ctx.restore();
}
