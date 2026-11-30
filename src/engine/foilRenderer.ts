import { FoilStyle } from '../types/game';

interface FoilPalette {
  stops: [number, string][];
  sheen: string;
  grainLight: string;
  grainDark: string;
  textColor: string;
  subTextColor: string;
  particleColors: string[];
}

const PALETTES: Record<FoilStyle, FoilPalette> = {
  silver: {
    stops: [
      [0, '#cfd5df'],
      [0.25, '#f2f5f9'],
      [0.52, '#b0b8c5'],
      [0.78, '#e3e7ef'],
      [1, '#949eae'],
    ],
    sheen: 'rgba(255, 255, 255, 0.30)',
    grainLight: 'rgba(255, 255, 255, 0.25)',
    grainDark: 'rgba(55, 65, 81, 0.13)',
    textColor: 'rgba(55, 65, 81, 0.78)',
    subTextColor: 'rgba(55, 65, 81, 0.56)',
    particleColors: ['#d1d5db', '#f3f4f6', '#9ca3af', '#e5e7eb'],
  },
  gold: {
    stops: [
      [0, '#d6ad53'],
      [0.24, '#f7e19c'],
      [0.5, '#c4902c'],
      [0.76, '#f3d37c'],
      [1, '#a9751d'],
    ],
    sheen: 'rgba(255, 250, 220, 0.34)',
    grainLight: 'rgba(255, 250, 210, 0.28)',
    grainDark: 'rgba(110, 70, 10, 0.16)',
    textColor: 'rgba(92, 52, 6, 0.80)',
    subTextColor: 'rgba(92, 52, 6, 0.58)',
    particleColors: ['#f5d061', '#fde68a', '#d99b26', '#fffbeb'],
  },
  rose: {
    stops: [
      [0, '#d8a69a'],
      [0.28, '#f6dcd4'],
      [0.54, '#c48678'],
      [0.8, '#eed0c6'],
      [1, '#a66b5e'],
    ],
    sheen: 'rgba(255, 240, 235, 0.32)',
    grainLight: 'rgba(255, 245, 240, 0.26)',
    grainDark: 'rgba(95, 45, 35, 0.15)',
    textColor: 'rgba(90, 38, 28, 0.80)',
    subTextColor: 'rgba(90, 38, 28, 0.58)',
    particleColors: ['#e7b5a8', '#fde4dc', '#c9887a', '#f5c7b8'],
  },
  holo: {
    stops: [
      [0, '#b8c4e0'],
      [0.22, '#e8d5f7'],
      [0.45, '#c7f0ea'],
      [0.68, '#f9e3b4'],
      [0.86, '#d6c2f0'],
      [1, '#9fb0d4'],
    ],
    sheen: 'rgba(255, 255, 255, 0.38)',
    grainLight: 'rgba(255, 255, 255, 0.30)',
    grainDark: 'rgba(65, 50, 95, 0.14)',
    textColor: 'rgba(58, 36, 92, 0.80)',
    subTextColor: 'rgba(58, 36, 92, 0.58)',
    particleColors: ['#e9d5ff', '#bae6fd', '#fde68a', '#f5d0fe'],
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

  // 1. Metallic base gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  pal.stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Diagonal metallic sheen stripes
  ctx.strokeStyle = pal.sheen;
  ctx.lineWidth = Math.max(8, width * 0.025);
  const gap = Math.max(26, width * 0.085);
  for (let x = -height; x < width + height; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
  }

  // 3. Subtle lottery security wave pattern
  ctx.strokeStyle = pal.grainDark;
  ctx.lineWidth = 1;
  for (let y = 12; y < height; y += 18) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 14) {
      const wave = Math.sin(x * 0.08 + y) * 2.5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // 4. Brushed metallic micro-grain
  const grainCount = Math.min(900, Math.floor((width * height) / 140));
  for (let i = 0; i < grainCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? pal.grainLight : pal.grainDark;
    ctx.fillRect(Math.random() * width, Math.random() * height, 2, 1.5);
  }

  // 5. Embossed prompt text
  const titleSize = Math.max(13, Math.min(19, Math.round(width * 0.052)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.textColor;
  ctx.font = `800 ${titleSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  ctx.fillText(hintTitle, width / 2, hintSub ? height / 2 - titleSize * 0.55 : height / 2);

  if (hintSub) {
    const subSize = Math.max(11, Math.min(13, Math.round(width * 0.032)));
    ctx.fillStyle = pal.subTextColor;
    ctx.font = `600 ${subSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(hintSub, width / 2, height / 2 + titleSize * 0.65);
  }

  ctx.restore();
}
