import React, { useEffect, useState } from 'react';
import { GeneratedTicket, ScratchTool, TicketTheme } from '../types/game';
import { ScratchZone } from './ScratchZone';
import { audioSynth } from '../engine/audioSynth';

interface TicketCardProps {
  theme: TicketTheme;
  ticket: GeneratedTicket;
  tool: ScratchTool;
  revealed: boolean;
  shakeMode: 'none' | 'normal' | 'mega';
  onProgress: (pct: number) => void;
  onComplete: () => void;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  theme,
  ticket,
  tool,
  revealed,
  shakeMode,
  onProgress,
  onComplete,
}) => {
  const [peekedWins, setPeekedWins] = useState<Set<number>>(new Set());
  const [multRevealed, setMultRevealed] = useState(false);

  useEffect(() => {
    setPeekedWins(new Set());
    setMultRevealed(false);
  }, [ticket.uid]);

  useEffect(() => {
    if (revealed) {
      setMultRevealed(true);
    }
  }, [revealed]);

  const winIndices = ticket.cells.filter((c) => c.isWin).map((c) => c.index);
  const gridRows = theme.cellCount / theme.gridCols;

  const handleWinCellPeek = (cellIdx: number) => {
    setPeekedWins((prev) => {
      if (prev.has(cellIdx)) return prev;
      const next = new Set(prev);
      next.add(cellIdx);
      audioSynth.playCellSparkle(next.size - 1);
      if (navigator.vibrate) navigator.vibrate(25);
      return next;
    });
  };

  const shakeClass =
    shakeMode === 'mega'
      ? 'animate-mega-shake'
      : shakeMode === 'normal'
      ? 'animate-card-shake'
      : '';

  return (
    <div
      key={ticket.uid}
      style={{
        background: theme.cardGradient,
        borderColor: theme.borderColor,
      }}
      className={`relative w-full max-w-[430px] rounded-[20px] p-4 sm:p-5 border-2 shadow-[0_22px_55px_rgba(0,0,0,0.65)] overflow-hidden animate-card-deal ${shakeClass}`}
    >
      {/* Subtle decorative inner frame */}
      <div
        className="pointer-events-none absolute inset-1.5 rounded-[14px] border opacity-30"
        style={{ borderColor: theme.borderColor }}
      />

      {/* Ticket Header */}
      <div className="relative z-10 flex items-start justify-between gap-2 mb-3">
        <div>
          <h2
            className="text-xl sm:text-2xl font-black tracking-wide leading-tight"
            style={{
              background: 'linear-gradient(180deg, #fffbeb 0%, #fcd34d 55%, #d97706 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {theme.name}
          </h2>
          <p className="text-[11px] sm:text-xs mt-0.5 opacity-90" style={{ color: theme.accentText }}>
            {theme.subtitle}
          </p>
        </div>

        <div className="flex flex-col items-end shrink-0 gap-1">
          <span
            className="px-2.5 py-1 rounded-lg text-xs font-black text-amber-950 shadow-md"
            style={{ background: theme.tagBg }}
          >
            面值 ¥{theme.price}
          </span>
          <span className="text-[10px] font-bold opacity-80" style={{ color: theme.accentText }}>
            最高 ¥{theme.topPrize.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Winning Numbers Row (+ Optional Multiplier Scratch Box) */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-black/30 border border-amber-200/25 rounded-xl px-3 py-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-amber-200/90 whitespace-nowrap">🎯 中奖号码</span>
          <div className="flex items-center gap-1.5">
            {ticket.winningNumbers.map((num) => (
              <span
                key={num}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black text-sm text-amber-950 shadow-md tabular-nums"
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #fffbeb, #f59e0b)',
                }}
              >
                {String(num).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>

        {theme.hasMultiplierBox && (
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-amber-200/80 hidden sm:inline">倍率区</span>
            <ScratchZone
              ticketUid={`${ticket.uid}-mult`}
              foilStyle="gold"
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

      {/* Main Scratch Zone */}
      <ScratchZone
        ticketUid={ticket.uid}
        foilStyle={theme.foilStyle}
        tool={tool}
        hintTitle="🪙 滑动刮开幸运涂层"
        hintSub={`刮开 70% 自动兑奖 · 最高 ¥${theme.topPrize.toLocaleString()}`}
        revealed={revealed}
        gridCols={theme.gridCols}
        gridRows={gridRows}
        winCellIndices={winIndices}
        autoRevealThreshold={70}
        onProgress={onProgress}
        onWinCellPeek={handleWinCellPeek}
        onComplete={onComplete}
        className={`relative z-10 w-full rounded-xl border-2 bg-[#fff9eb] shadow-inner ${
          theme.gridCols === 4 ? 'aspect-[4/3.1]' : 'aspect-[4/3]'
        }`}
      >
        <div
          className="absolute inset-0 grid gap-1.5 sm:gap-2 p-2 sm:p-2.5"
          style={{
            gridTemplateColumns: `repeat(${theme.gridCols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
            background:
              'repeating-linear-gradient(-45deg, #fffaf0, #fffaf0 10px, #fdf1d5 10px, #fdf1d5 20px)',
          }}
        >
          {ticket.cells.map((cell) => {
            const isHighlighted = cell.isWin && (revealed || peekedWins.has(cell.index));
            return (
              <div
                key={cell.index}
                className={`relative rounded-lg flex flex-col items-center justify-center transition-all duration-200 ${
                  isHighlighted
                    ? 'bg-gradient-to-b from-amber-100 to-amber-200 border-2 border-orange-500 animate-win-pulse'
                    : cell.isWin
                    ? 'bg-amber-50 border border-amber-300'
                    : 'bg-white/95 border border-dashed border-amber-300/80'
                }`}
              >
                {cell.isWin && (
                  <span className="absolute top-0.5 right-0.5 px-1 py-[1px] rounded text-[9px] font-black bg-red-600 text-white leading-none">
                    {cell.isFuBonus ? '福×2' : '中'}
                  </span>
                )}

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

      {/* Post-reveal result footer pill */}
      {revealed && (
        <div className="relative z-10 mt-2.5 flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-black/30">
          <span className="text-amber-100/80">
            {ticket.totalWin > 0
              ? ticket.multiplier > 1
                ? `中奖 ¥${ticket.baseWin.toLocaleString()} × ${ticket.multiplier}倍`
                : '恭喜中奖，奖金已自动入账！'
              : '差一点点，下一张一定出大奖！'}
          </span>
          <span
            className={`font-black tabular-nums ${
              ticket.totalWin > 0 ? 'text-amber-300 text-sm' : 'text-slate-400'
            }`}
          >
            {ticket.totalWin > 0 ? `+¥${ticket.totalWin.toLocaleString()}` : '未中奖'}
          </span>
        </div>
      )}
    </div>
  );
};
