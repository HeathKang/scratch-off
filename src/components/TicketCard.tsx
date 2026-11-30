import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppSkin, GeneratedTicket, ScratchTool, TicketTheme } from '../types/game';
import { BINGO_LINES } from '../config/tickets';
import { ScratchZone } from './ScratchZone';
import { audioSynth } from '../engine/audioSynth';

interface TicketCardProps {
  theme: TicketTheme;
  skin: AppSkin;
  ticket: GeneratedTicket;
  tool: ScratchTool;
  revealed: boolean;
  shakeMode: 'none' | 'normal' | 'mega';
  onProgress: (pct: number) => void;
  onComplete: () => void;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  theme,
  skin,
  ticket,
  tool,
  revealed,
  shakeMode,
  onProgress,
  onComplete,
}) => {
  const [peekedCells, setPeekedCells] = useState<Set<number>>(new Set());
  const [peekedWins, setPeekedWins] = useState<Set<number>>(new Set());
  const [multRevealed, setMultRevealed] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 30, rx: 0, ry: 0 });
  const heartbeatPlayedRef = useRef(false);

  useEffect(() => {
    setPeekedCells(new Set());
    setPeekedWins(new Set());
    setMultRevealed(false);
    heartbeatPlayedRef.current = false;
  }, [ticket.uid]);

  useEffect(() => {
    if (revealed) {
      setMultRevealed(true);
    }
  }, [revealed]);

  const winIndices = useMemo(
    () => ticket.cells.filter((c) => c.isWin).map((c) => c.index),
    [ticket.cells]
  );

  // Detect live 2-in-a-row "听牌" (listening) in three-in-row mode!
  const listeningCells = useMemo(() => {
    const result = new Set<number>();
    if (ticket.playMode !== 'three-in-row' || revealed) return result;

    for (const [a, b, c] of BINGO_LINES) {
      const idxs = [a, b, c];
      const opened = idxs.filter((idx) => peekedCells.has(idx));
      if (opened.length === 2) {
        const s1 = ticket.cells[opened[0]]?.symbol;
        const s2 = ticket.cells[opened[1]]?.symbol;
        if (s1 && s1 === s2) {
          const remaining = idxs.find((idx) => !peekedCells.has(idx));
          if (remaining !== undefined) result.add(remaining);
        }
      }
    }
    return result;
  }, [ticket.playMode, ticket.cells, peekedCells, revealed]);

  // Play tense heartbeat audio once when entering 听牌!
  useEffect(() => {
    if (listeningCells.size > 0 && !heartbeatPlayedRef.current && !revealed) {
      heartbeatPlayedRef.current = true;
      audioSynth.playHeartbeat();
      if (navigator.vibrate) navigator.vibrate([45, 70, 35]);
    }
  }, [listeningCells.size, revealed]);

  const gridRows = theme.cellCount / theme.gridCols;

  const handleCellPeek = (cellIdx: number) => {
    setPeekedCells((prev) => {
      if (prev.has(cellIdx)) return prev;
      const next = new Set(prev);
      next.add(cellIdx);
      return next;
    });
  };

  const handleWinCellPeek = (cellIdx: number) => {
    if (ticket.playMode === 'three-in-row') return;
    setPeekedWins((prev) => {
      if (prev.has(cellIdx)) return prev;
      const next = new Set(prev);
      next.add(cellIdx);
      audioSynth.playCellSparkle(next.size - 1);
      if (navigator.vibrate) navigator.vibrate(25);
      return next;
    });
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setGlarePos({
      x: Math.round(nx * 100),
      y: Math.round(ny * 100),
      rx: (0.5 - ny) * 5,
      ry: (nx - 0.5) * 5,
    });
  };

  const handleCardPointerLeave = () => {
    setGlarePos({ x: 50, y: 30, rx: 0, ry: 0 });
  };

  const shakeClass =
    shakeMode === 'mega'
      ? 'animate-mega-shake'
      : shakeMode === 'normal'
      ? 'animate-card-shake'
      : '';

  // Pastel skin gives tickets a charming Polaroid-style white paper border
  const effectiveGradient =
    skin.id === 'pastel' && ticket.playMode !== 'love-coupon'
      ? 'linear-gradient(150deg, #ffffff 0%, #fff0f6 52%, #f3e8ff 100%)'
      : theme.cardGradient;

  const effectiveBorder =
    skin.id === 'pastel' && ticket.playMode !== 'love-coupon' ? '#f9a8d4' : theme.borderColor;

  const isPastelCard = skin.id === 'pastel' && ticket.playMode !== 'love-coupon';

  return (
    <div
      key={ticket.uid}
      onPointerMove={handleCardPointerMove}
      onPointerLeave={handleCardPointerLeave}
      style={{
        background: effectiveGradient,
        borderColor: effectiveBorder,
        transform: `perspective(900px) rotateX(${glarePos.rx}deg) rotateY(${glarePos.ry}deg)`,
        transition: 'transform 0.16s ease-out',
      }}
      className={`relative w-full max-w-[430px] rounded-[18px] border-2 shadow-[0_22px_55px_rgba(0,0,0,0.45)] overflow-hidden animate-card-deal ${shakeClass}`}
    >
      {/* Dynamic Metallic Specular Glare */}
      <div
        className="pointer-events-none absolute inset-0 z-30 opacity-65 mix-blend-overlay"
        style={{
          background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.42) 0%, transparent 58%)`,
        }}
      />

      {/* Top Perforated Physical Ticket Stub with Circular Notches */}
      <div
        className={`relative z-10 flex items-center justify-between px-4 py-2 border-b-2 border-dashed text-[11px] font-bold tracking-wider ${
          isPastelCard
            ? 'border-pink-300/80 text-pink-700/80'
            : 'border-amber-200/30 text-amber-100/80'
        }`}
      >
        {/* Left & Right Circular Paper Notches */}
        <span
          className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full"
          style={{ background: skin.notchBg }}
        />
        <span
          className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full"
          style={{ background: skin.notchBg }}
        />

        <span className="font-mono">{ticket.serialNo}</span>
        <span
          className="px-2 py-0.5 rounded-md font-black text-[11px] text-amber-950 shadow-sm"
          style={{ background: theme.tagBg }}
        >
          {ticket.playMode === 'love-coupon' ? '💕 专属彩蛋' : `面值 ¥${theme.price}`}
        </span>
      </div>

      {/* Main Ticket Body */}
      <div className="relative z-10 p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2
              className="text-xl sm:text-2xl font-black tracking-wide leading-tight"
              style={
                isPastelCard
                  ? { color: '#831843' }
                  : {
                      background: 'linear-gradient(180deg, #fffbeb 0%, #fcd34d 55%, #d97706 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }
              }
            >
              {theme.name}
            </h2>
            <p
              className="text-[11px] sm:text-xs mt-0.5"
              style={{ color: isPastelCard ? '#9d174d' : theme.accentText, opacity: 0.9 }}
            >
              {theme.subtitle}
            </p>
          </div>

          {ticket.playMode !== 'love-coupon' && (
            <div className="shrink-0 text-right">
              <div
                className="text-[10px] font-bold"
                style={{ color: isPastelCard ? '#be185d' : theme.accentText, opacity: 0.8 }}
              >
                最高奖金
              </div>
              <div
                className={`text-sm font-black tabular-nums ${
                  isPastelCard ? 'text-pink-700' : 'text-amber-300'
                }`}
              >
                ¥{theme.topPrize.toLocaleString()}
              </div>
            </div>
          )}
        </div>

        {/* Mode-specific Top Banner */}
        {ticket.playMode === 'match-number' && (
          <div
            className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 mb-3 border ${
              isPastelCard
                ? 'bg-pink-100/70 border-pink-200'
                : 'bg-black/30 border-amber-200/25'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-bold whitespace-nowrap ${
                  isPastelCard ? 'text-pink-800' : 'text-amber-200/90'
                }`}
              >
                🎯 中奖号码
              </span>
              <div className="flex items-center gap-1.5">
                {ticket.winningNumbers.map((num) => (
                  <span
                    key={num}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black text-sm text-amber-950 shadow-md tabular-nums"
                    style={{
                      background: isPastelCard
                        ? 'radial-gradient(circle at 35% 30%, #fff1f2, #f472b6)'
                        : 'radial-gradient(circle at 35% 30%, #fffbeb, #f59e0b)',
                    }}
                  >
                    {String(num).padStart(2, '0')}
                  </span>
                ))}
              </div>
            </div>

            {theme.hasMultiplierBox && (
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold hidden sm:inline ${
                    isPastelCard ? 'text-pink-700' : 'text-amber-200/80'
                  }`}
                >
                  倍率区
                </span>
                <ScratchZone
                  ticketUid={`${ticket.uid}-mult`}
                  foilStyle={isPastelCard ? 'holo' : 'gold'}
                  tool={tool}
                  hintTitle="倍率"
                  revealed={multRevealed || revealed}
                  autoRevealThreshold={55}
                  onComplete={() => {
                    setMultRevealed(true);
                    if (ticket.multiplier > 1) {
                      audioSynth.playCellSparkle(3);
                      if (navigator.vibrate) navigator.vibrate(35);
                    }
                  }}
                  className="w-[68px] h-[36px] rounded-lg border border-amber-300 bg-amber-50"
                >
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-amber-100 to-amber-200">
                    <span
                      className={`font-black text-sm tabular-nums ${
                        ticket.multiplier >= 5 ? 'text-red-600' : 'text-amber-900'
                      }`}
                    >
                      {ticket.multiplier}X
                    </span>
                  </div>
                </ScratchZone>
              </div>
            )}
          </div>
        )}

        {ticket.playMode === 'three-in-row' && (
          <div
            className={`flex items-center justify-between rounded-xl px-3 py-2 mb-3 border text-xs font-bold transition-colors ${
              listeningCells.size > 0
                ? 'bg-red-600/35 border-amber-300 text-amber-200 animate-pulse'
                : isPastelCard
                ? 'bg-pink-100/70 border-pink-200 text-pink-800'
                : 'bg-black/30 border-amber-200/25 text-amber-200/90'
            }`}
          >
            <span>
              {listeningCells.size > 0
                ? '💓 听牌啦！！差最后一格就三连成线！'
                : '🍒 横 / 竖 / 斜 任意连成 3 个相同图标即中奖'}
            </span>
            <span className="tabular-nums shrink-0 ml-2">
              {revealed
                ? ticket.totalWin > 0
                  ? `🎉 ¥${ticket.totalWin.toLocaleString()}`
                  : '未成线'
                : '固定档位'}
            </span>
          </div>
        )}

        {/* Main Scratch Zone */}
        {ticket.playMode === 'love-coupon' ? (
          <ScratchZone
            ticketUid={ticket.uid}
            foilStyle="holo"
            tool={tool}
            hintTitle="💕 刮开老婆专属神秘兑换券"
            hintSub="刮开 65% 即可现场向老公兑换！"
            revealed={revealed}
            autoRevealThreshold={65}
            onProgress={onProgress}
            onComplete={onComplete}
            className="w-full aspect-[4/2.6] rounded-xl border-2 border-pink-200 bg-white shadow-inner"
          >
            <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-rose-50 via-pink-50 to-purple-50">
              <div className="text-[11px] font-extrabold tracking-widest text-pink-500 uppercase mb-1">
                ✨ 恭喜刮中专属甜蜜兑换券 ✨
              </div>
              <div className="text-2xl sm:text-3xl font-black text-pink-700 leading-snug">
                {ticket.couponTitle}
              </div>
              <p className="text-xs sm:text-sm text-pink-900/80 mt-2 max-w-xs leading-relaxed font-medium">
                {ticket.couponDesc}
              </p>
              <div className="mt-3 px-3 py-1 rounded-full bg-pink-600 text-white text-[11px] font-bold shadow">
                永久有效 · 截图发给老公立刻兑现 💕
              </div>
            </div>
          </ScratchZone>
        ) : (
          <ScratchZone
            ticketUid={ticket.uid}
            foilStyle={isPastelCard ? 'holo' : theme.foilStyle}
            tool={tool}
            hintTitle={
              ticket.playMode === 'three-in-row' ? '🍒 滑动刮开寻找三连图标' : '🪙 滑动刮开幸运涂层'
            }
            hintSub={`固定金额 ¥${theme.price}~¥${theme.topPrize.toLocaleString()} · 刮开 70% 自动兑奖`}
            revealed={revealed}
            gridCols={theme.gridCols}
            gridRows={gridRows}
            winCellIndices={winIndices}
            trackAllCells={ticket.playMode === 'three-in-row'}
            autoRevealThreshold={70}
            onProgress={onProgress}
            onCellPeek={handleCellPeek}
            onWinCellPeek={handleWinCellPeek}
            onComplete={onComplete}
            className={`w-full rounded-xl border-2 bg-[#fff9eb] shadow-inner ${
              theme.gridCols === 4 ? 'aspect-[4/3.1]' : 'aspect-[4/3]'
            }`}
          >
            <div
              className="absolute inset-0 grid gap-1.5 sm:gap-2 p-2 sm:p-2.5"
              style={{
                gridTemplateColumns: `repeat(${theme.gridCols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
                background: isPastelCard
                  ? 'repeating-linear-gradient(-45deg, #fff5f8, #fff5f8 10px, #fce7f3 10px, #fce7f3 20px)'
                  : 'repeating-linear-gradient(-45deg, #fffaf0, #fffaf0 10px, #fdf1d5 10px, #fdf1d5 20px)',
              }}
            >
              {ticket.cells.map((cell) => {
                const isThreeWin =
                  ticket.playMode === 'three-in-row' && revealed && cell.isWin;
                const isMatchHighlighted =
                  ticket.playMode === 'match-number' &&
                  cell.isWin &&
                  (revealed || peekedWins.has(cell.index));
                const isListeningCell = listeningCells.has(cell.index);

                return (
                  <div
                    key={cell.index}
                    className={`relative rounded-lg flex flex-col items-center justify-center transition-all duration-200 ${
                      isThreeWin || isMatchHighlighted
                        ? 'bg-gradient-to-b from-amber-100 to-amber-200 border-2 border-orange-500 animate-win-pulse'
                        : isListeningCell
                        ? 'bg-rose-50 border-2 border-rose-500 animate-pulse'
                        : 'bg-white/95 border border-dashed border-amber-300/80'
                    }`}
                  >
                    {ticket.playMode === 'match-number' && cell.isWin && (
                      <span className="absolute top-0.5 right-0.5 px-1 py-[1px] rounded text-[9px] font-black bg-red-600 text-white leading-none">
                        {cell.isFuBonus ? '福×2' : '中'}
                      </span>
                    )}

                    {ticket.playMode === 'three-in-row' ? (
                      <>
                        <div className="text-3xl sm:text-4xl leading-none">{cell.symbol}</div>
                        {revealed && cell.isWin && (
                          <div className="mt-1 text-[10px] font-black text-red-600 tabular-nums">
                            三连中奖!
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div
                          className={`font-black leading-none tabular-nums ${
                            theme.gridCols === 4 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                          } ${cell.isWin ? 'text-red-600' : 'text-amber-950/85'}`}
                        >
                          {cell.isFuBonus ? '福' : String(cell.num).padStart(2, '0')}
                        </div>
                        <div
                          className={`mt-1 font-bold tabular-nums leading-none ${
                            theme.gridCols === 4 ? 'text-[10px]' : 'text-[11px] sm:text-xs'
                          } ${cell.isWin ? 'text-red-700' : 'text-amber-800/65'}`}
                        >
                          ¥{cell.amount.toLocaleString()}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Non-blocking Small Win Floating Banner */}
            {revealed && ticket.tier === 'small' && ticket.totalWin > 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex justify-center">
                <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white font-black text-xl shadow-[0_8px_28px_rgba(220,38,38,0.65)] border-2 border-amber-200 animate-float-up tabular-nums">
                  ✨ 中奖 +¥{ticket.totalWin.toLocaleString()}！
                </div>
              </div>
            )}
          </ScratchZone>
        )}

        {/* Post-reveal result footer pill */}
        {revealed && (
          <div
            className={`mt-2.5 flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg ${
              isPastelCard ? 'bg-pink-100/80 text-pink-900' : 'bg-black/30 text-amber-100/85'
            }`}
          >
            <span>
              {ticket.playMode === 'love-coupon'
                ? '💕 甜蜜彩蛋已解锁，快找老公兑现！'
                : ticket.totalWin > 0
                ? ticket.multiplier > 1
                  ? `中奖 ¥${ticket.baseWin.toLocaleString()} × ${ticket.multiplier}倍`
                  : '恭喜中奖，固定奖金已自动入账！'
                : '差一点点，下一张一定出大奖！'}
            </span>
            <span
              className={`font-black tabular-nums ${
                ticket.totalWin > 0 || ticket.playMode === 'love-coupon'
                  ? isPastelCard
                    ? 'text-pink-600 text-sm'
                    : 'text-amber-300 text-sm'
                  : 'opacity-50'
              }`}
            >
              {ticket.playMode === 'love-coupon'
                ? '🎁 专属券'
                : ticket.totalWin > 0
                ? `+¥${ticket.totalWin.toLocaleString()}`
                : '未中奖'}
            </span>
          </div>
        )}

        {/* Authentic Physical Lottery Barcode Footer */}
        <div
          className={`mt-3 pt-2 border-t flex items-center justify-between text-[10px] font-mono ${
            isPastelCard
              ? 'border-pink-200/80 text-pink-400'
              : 'border-white/10 text-amber-100/45'
          }`}
        >
          <span>|||| ||| || |||| | ||| ||</span>
          <span>FOR FUN &amp; GOOD LUCK</span>
        </div>
      </div>
    </div>
  );
};
