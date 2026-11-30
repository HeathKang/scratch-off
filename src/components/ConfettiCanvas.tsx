import React, { useEffect, useRef } from 'react';
import { WinTier } from '../types/game';

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  isCoin: boolean;
  life: number;
}

interface ConfettiCanvasProps {
  triggerId: number;
  tier: WinTier;
}

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = ({ triggerId, tier }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const piecesRef = useRef<Piece[]>([]);

  useEffect(() => {
    if (triggerId === 0 || tier === 'none') return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const colors = ['#f5b942', '#ffe08a', '#ff4d6d', '#ffffff', '#fb923c', '#c084fc'];

    const spawnBurst = (count: number, originYRatio: number, coinRatio: number) => {
      for (let i = 0; i < count; i++) {
        const isCoin = Math.random() < coinRatio;
        piecesRef.current.push({
          x: w * 0.5 + (Math.random() - 0.5) * Math.min(260, w * 0.55),
          y: h * originYRatio,
          vx: (Math.random() - 0.5) * (tier === 'jackpot' ? 18 : 13),
          vy: -Math.random() * (tier === 'jackpot' ? 16 : 12) - 4,
          w: isCoin ? 14 : 7 + Math.random() * 6,
          h: isCoin ? 14 : 4 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.26,
          color: colors[Math.floor(Math.random() * colors.length)],
          isCoin,
          life: 1,
        });
      }
    };

    if (tier === 'small') {
      spawnBurst(36, 0.48, 0.25);
    } else if (tier === 'big') {
      spawnBurst(90, 0.45, 0.4);
    } else {
      // Jackpot: 2 massive waves of gold coins + confetti!
      spawnBurst(130, 0.46, 0.45);
      const t = window.setTimeout(() => spawnBurst(110, 0.35, 0.55), 320);
      return () => window.clearTimeout(t);
    }
  }, [triggerId, tier]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const loop = () => {
      const ctx = canvas.getContext('2d');
      const list = piecesRef.current;
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.34;
          p.vx *= 0.992;
          p.rot += p.vrot;
          p.life -= 0.0085;

          if (p.life <= 0 || p.y > canvas.height + 30) {
            list.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.min(1, p.life * 1.6);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);

          if (p.isCoin) {
            // Spinning gold coin effect
            const scaleX = Math.max(0.25, Math.abs(Math.cos(p.rot * 2)));
            ctx.scale(scaleX, 1);
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = '#f5b942';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#fff3b0';
            ctx.stroke();
            ctx.fillStyle = '#78350f';
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('¥', 0, 0.5);
          } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }

          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" />;
};
