import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FoilStyle, ScratchTool } from '../types/game';
import { drawFoilTexture, getFoilParticleColors } from '../engine/foilRenderer';
import { audioSynth } from '../engine/audioSynth';

interface FoilParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  life: number;
  color: string;
}

interface ScratchZoneProps {
  /** Unique key per ticket so canvas resets cleanly */
  ticketUid: string;
  foilStyle: FoilStyle;
  tool: ScratchTool;
  hintTitle: string;
  hintSub?: string;
  revealed: boolean;
  /** Optional grid dimensions so we can detect individual cell reveals */
  gridCols?: number;
  gridRows?: number;
  winCellIndices?: number[];
  trackAllCells?: boolean;
  autoRevealThreshold?: number;
  onProgress?: (pct: number) => void;
  onWinCellPeek?: (cellIndex: number) => void;
  onCellPeek?: (cellIndex: number) => void;
  onComplete: () => void;
  children: React.ReactNode;
  className?: string;
}

export const ScratchZone: React.FC<ScratchZoneProps> = ({
  ticketUid,
  foilStyle,
  tool,
  hintTitle,
  hintSub,
  revealed,
  gridCols,
  gridRows,
  winCellIndices,
  trackAllCells = false,
  autoRevealThreshold = 70,
  onProgress,
  onWinCellPeek,
  onCellPeek,
  onComplete,
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const foilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const particlesRef = useRef<FoilParticle[]>([]);
  const strokeCountRef = useRef(0);
  const revealedRef = useRef(revealed);
  const peekedWinCellsRef = useRef<Set<number>>(new Set());
  const toolRef = useRef(tool);
  const stopSoundTimerRef = useRef<number | null>(null);

  // Desktop custom cursor state
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean; pressed: boolean }>({
    x: 0,
    y: 0,
    visible: false,
    pressed: false,
  });

  useEffect(() => {
    toolRef.current = tool;
  }, [tool]);

  useEffect(() => {
    revealedRef.current = revealed;
    if (revealed && foilCanvasRef.current) {
      const ctx = foilCanvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, foilCanvasRef.current.width, foilCanvasRef.current.height);
      audioSynth.stopScratch();
    }
  }, [revealed]);

  // Initialize / redraw foil on new ticket or resize
  const initFoil = useCallback(() => {
    const container = containerRef.current;
    const foilCanvas = foilCanvasRef.current;
    const partCanvas = particleCanvasRef.current;
    if (!container || !foilCanvas || !partCanvas) return;

    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    // Keep foil canvas at 1x CSS px for ultra-fast getImageData sampling; particles at DPR for crispness
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    foilCanvas.width = w;
    foilCanvas.height = h;
    partCanvas.width = Math.floor(w * dpr);
    partCanvas.height = Math.floor(h * dpr);

    const pCtx = partCanvas.getContext('2d');
    if (pCtx) pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ctx = foilCanvas.getContext('2d', { willReadFrequently: true });
    if (ctx && !revealedRef.current) {
      drawFoilTexture(ctx, w, h, foilStyle, hintTitle, hintSub);
    }
  }, [foilStyle, hintTitle, hintSub]);

  useEffect(() => {
    peekedWinCellsRef.current = new Set();
    strokeCountRef.current = 0;
    revealedRef.current = revealed;
    initFoil();

    const ro = new ResizeObserver(() => {
      if (!revealedRef.current && strokeCountRef.current === 0) {
        initFoil();
      }
    });
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [ticketUid, initFoil]);

  // 60fps particle animation loop
  useEffect(() => {
    let rafId = 0;
    const renderParticles = () => {
      const canvas = particleCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const list = particlesRef.current;
        if (ctx && list.length > 0) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.28;
            p.vx *= 0.985;
            p.rot += p.vrot;
            p.life -= 0.032;
            if (p.life <= 0) {
              list.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.globalAlpha = Math.min(1, p.life * 1.3);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
          }
        } else if (ctx && list.length === 0) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
      rafId = requestAnimationFrame(renderParticles);
    };
    rafId = requestAnimationFrame(renderParticles);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const spawnShavings = (x: number, y: number, dx: number, dy: number) => {
    const t = toolRef.current;
    const colors = getFoilParticleColors(foilStyle);
    if (particlesRef.current.length > 140) return;
    for (let i = 0; i < t.particleCount; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * t.radius * 1.1,
        y: y + (Math.random() - 0.5) * t.radius * 1.1,
        vx: dx * 0.22 + (Math.random() - 0.5) * 4.2,
        vy: dy * 0.22 - Math.random() * 3.4 - 0.6,
        w: 2.2 + Math.random() * 4,
        h: 1.4 + Math.random() * 2.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.38,
        life: 0.9 + Math.random() * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  };

  const sampleProgressAndCells = () => {
    if (revealedRef.current || !foilCanvasRef.current) return;
    const canvas = foilCanvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const data = ctx.getImageData(0, 0, w, h).data;

    // 1. Overall scratch progress (strided for 60fps)
    let cleared = 0;
    let total = 0;
    const stride = 14;
    for (let i = 3; i < data.length; i += 4 * stride) {
      total++;
      if (data[i] < 45) cleared++;
    }
    const pct = total > 0 ? Math.min(100, Math.round((cleared / total) * 100)) : 0;
    onProgress?.(pct);

    // 2. Check individual cells peeking out (for instant "叮!" chime & 3-in-a-row 听牌 heartbeat)
    if (gridCols && gridRows && (trackAllCells || (winCellIndices && winCellIndices.length > 0))) {
      const cellW = w / gridCols;
      const cellH = h / gridRows;
      const indicesToCheck = trackAllCells
        ? Array.from({ length: gridCols * gridRows }, (_, idx) => idx)
        : winCellIndices || [];

      for (const idx of indicesToCheck) {
        if (peekedWinCellsRef.current.has(idx)) continue;
        const col = idx % gridCols;
        const row = Math.floor(idx / gridCols);
        const startX = Math.floor(col * cellW + cellW * 0.2);
        const endX = Math.floor((col + 1) * cellW - cellW * 0.2);
        const startY = Math.floor(row * cellH + cellH * 0.2);
        const endY = Math.floor((row + 1) * cellH - cellH * 0.2);

        let cellCleared = 0;
        let cellTotal = 0;
        for (let py = startY; py < endY; py += 5) {
          for (let px = startX; px < endX; px += 5) {
            cellTotal++;
            const alpha = data[(py * w + px) * 4 + 3];
            if (alpha < 45) cellCleared++;
          }
        }
        if (cellTotal > 0 && cellCleared / cellTotal >= 0.42) {
          peekedWinCellsRef.current.add(idx);
          onCellPeek?.(idx);
          if (winCellIndices?.includes(idx)) {
            onWinCellPeek?.(idx);
          }
        }
      }
    }

    if (pct >= autoRevealThreshold) {
      revealedRef.current = true;
      onComplete();
    }
  };

  const scratchAt = (x: number, y: number) => {
    const canvas = foilCanvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const t = toolRef.current;
    const r = t.radius;
    ctx.globalCompositeOperation = 'destination-out';

    const drawOrganicDot = (px: number, py: number) => {
      ctx.beginPath();
      ctx.arc(px, py, r * (0.9 + Math.random() * 0.18), 0, Math.PI * 2);
      ctx.fill();
      // Tiny edge scratches for realistic foil peeling look
      for (let k = 0; k < 2; k++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = r * (0.72 + Math.random() * 0.38);
        ctx.beginPath();
        ctx.arc(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (lastPtRef.current) {
      const dx = x - lastPtRef.current.x;
      const dy = y - lastPtRef.current.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / 4));
      for (let i = 0; i <= steps; i++) {
        drawOrganicDot(lastPtRef.current.x + (dx * i) / steps, lastPtRef.current.y + (dy * i) / steps);
      }
      audioSynth.modulateScratch(dist, t);
      if (dist > 1.8) spawnShavings(x, y, dx, dy);
    } else {
      drawOrganicDot(x, y);
      audioSynth.modulateScratch(6, t);
    }

    lastPtRef.current = { x, y };
    strokeCountRef.current++;

    // Auto-quiet audio if user holds finger still
    if (stopSoundTimerRef.current) window.clearTimeout(stopSoundTimerRef.current);
    stopSoundTimerRef.current = window.setTimeout(() => {
      if (isDrawingRef.current) audioSynth.modulateScratch(0, toolRef.current);
    }, 90);

    if (strokeCountRef.current % 6 === 0) {
      sampleProgressAndCells();
    }
  };

  const getLocalPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current) return;
    e.preventDefault();
    audioSynth.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPtRef.current = null;
    audioSynth.startScratch(toolRef.current);

    if (e.pointerType === 'mouse') {
      setCursorPos({ x: e.clientX, y: e.clientY, visible: true, pressed: true });
    }
    const pt = getLocalPos(e);
    scratchAt(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && !revealedRef.current) {
      setCursorPos((prev) => ({ ...prev, x: e.clientX, y: e.clientY, visible: true }));
    }
    if (!isDrawingRef.current || revealedRef.current) return;
    e.preventDefault();
    const pt = getLocalPos(e);
    scratchAt(pt.x, pt.y);
  };

  const endScratch = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPtRef.current = null;
      audioSynth.stopScratch();
      sampleProgressAndCells();
    }
    if (e?.pointerType === 'mouse') {
      setCursorPos((prev) => ({ ...prev, pressed: false }));
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none touch-none ${className}`}
    >
      {/* Underlying prize content */}
      {children}

      {/* Foil coating canvas */}
      <canvas
        ref={foilCanvasRef}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && !revealed) {
            setCursorPos({ x: e.clientX, y: e.clientY, visible: true, pressed: false });
          }
        }}
        onPointerLeave={() => {
          setCursorPos((prev) => ({ ...prev, visible: false, pressed: false }));
          endScratch();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endScratch}
        onPointerCancel={endScratch}
        className={`absolute inset-0 w-full h-full z-10 touch-none ${
          revealed ? 'pointer-events-none' : 'cursor-none'
        }`}
      />

      {/* Real-time foil shaving particles */}
      <canvas
        ref={particleCanvasRef}
        className="absolute inset-0 w-full h-full z-20 pointer-events-none"
      />

      {/* Custom desktop coin/tool cursor */}
      {cursorPos.visible && !revealed && (
        <div
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            width: Math.max(30, tool.radius * 1.75),
            height: Math.max(30, tool.radius * 1.75),
          }}
          className={`fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200 flex items-center justify-center font-black text-amber-950 shadow-xl transition-transform duration-75 ${
            cursorPos.pressed ? 'scale-90 -rotate-18' : 'scale-100'
          }`}
        >
          <div
            className="w-full h-full rounded-full flex items-center justify-center text-xs"
            style={{
              background:
                tool.id === 'coin'
                  ? 'radial-gradient(circle at 32% 30%, #fff7cc, #e8a728 60%, #9c6109 100%)'
                  : tool.id === 'nail'
                  ? 'radial-gradient(circle at 35% 30%, #ffe4e6, #fb7185 70%, #be123c 100%)'
                  : 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
            }}
          >
            {tool.cursorLabel}
          </div>
        </div>
      )}
    </div>
  );
};
