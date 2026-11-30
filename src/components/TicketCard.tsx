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
  exitAnim?: 'none' | 'fly-discard' | 'fly-win';
  onProgress: (pct: number) => void;
  onComplete: () => void;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  theme,
  ticket,
  tool,
  revealed,
  shakeMode,
  exitAnim = 'none',
  onProgress,
  onComplete,
}) => {
  const [peekedCells, setPeekedCells] = useState<Set<number>>(new Set());
  const [peekedWins, setPeekedWins] = useState<Set<number>>(new Set());
  const [multRevealed, setMultRevealed] = useState(false);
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

  // Detect live 2-in-a-row "听牌" (listening) in three-in-row mode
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

  const motionClass =
    exitAnim === 'fly-win'
      ? 'animate-fly-win'
      : exitAnim === 'fly-discard'
      ? 'animate-fly-discard'
      : shakeMode === 'mega'
      ? 'animate-mega-shake'
      : shakeMode === 'normal'
      ? 'animate-card-shake'
      : 'animate-card-deal';

  return (
    <div
      key={ticket.uid}
      className={`cartoon-ticket-frame relative w-full max-w-[440px] ${motionClass}`}
    >
      {/* Inner Colored Watercolor Paper Body */}
      <div
        style={{ background: theme.cardGradient }}
        className="relative rounded-[10px] overflow-hidden border-2 border-dashed border-[#fff3d6]/65 paper-grain"
      >
        {/* Decorative Cartoon Burst Stars in Corners (matching ui-prototype.png!) */}
        <span className="pointer-events-none select-none absolute top-2 left-2.5 text-amber-300/65 text-lg leading-none -rotate-12">
          ✦
        </span>
        <span className="pointer-events-none select-none absolute top-2 right-2.5 text-amber-300/65 text-lg leading-none rotate-12">
          ✦
        </span>
        <span className="pointer-events-none select-none absolute bottom-2 left-3 text-amber-300/55 text-base leading-none">
          ★
        </span>
        <span className="pointer-events-none select-none absolute bottom-2 right-3 text-amber-300/55 text-base leading-none">
          ★
        </span>

        {/* Ticket Content */}
        <div className="relative z-10 p-3.5 sm:p-4">
          {/* Top Serial + Face Value Sticker Row */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10px] font-bold text-[#fff3d6]/80 bg-black/20 px-2 py-0.5 rounded-full">
              {ticket.serialNo}
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-black text-[#5b2a10] border border-[#fff7e2] shadow-sm"
              style={{ background: theme.tagBg }}
            >
              {ticket.playMode === 'love-coupon'
                ? '💕 老婆专属彩蛋'
                : `面值 ¥${theme.price} · 最高 ¥${theme.topPrize.toLocaleString()}`}
            </span>
          </div>

          {/* Chunky Hand-Cut Cartoon Title Sticker (like "超级好运" in ui-prototype.png!) */}
          <div className="text-center mb-2.5">
            <div className="inline-block bg-[#fff6df] border-2 border-[#6b2d14] rounded-2xl px-4 py-1 shadow-[0_4px_0_#6b2d14] -rotate-1">
              <h2 className="text-xl sm:text-2xl font-black tracking-wider text-[#6b2d14] leading-tight">
                {theme.name}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs font-bold text-[#fff5dc]/95 mt-2 drop-shadow-sm">
              {theme.subtitle}
            </p>
          </div>

          {/* Mode-specific Top Banner */}
          {ticket.playMode === 'match-number' && (
            <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 mb-2.5 bg-[#fff6e0]/95 border-2 border-[#d4a56a] shadow-inner">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-[#733617] whitespace-nowrap">
                  🎯 中奖号码
                </span>
                <div className="flex items-center gap-1.5">
                  {ticket.winningNumbers.map((num) => (
                    <span
                      key={num}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-black text-sm text-[#5b250e] border-2 border-[#c27b26] bg-[#fde68a] shadow-sm tabular-nums"
                    >
                      {String(num).padStart(2, '0')}
                    </span>
                  ))}
                </div>
              </div>

              {theme.hasMultiplierBox && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black text-[#733617] hidden sm:inline">
                    倍率
                  </span>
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
                    className="w-[66px] h-[34px] rounded-lg border-2 border-[#c98a36] bg-[#fff8e6]"
                  >
                    <div className="w-full h-full flex items-center justify-center bg-[#fef08a]">
                      <span
                        className={`font-black text-sm tabular-nums ${
                          ticket.multiplier >= 5 ? 'text-[#c22b23]' : 'text-[#6b2d14]'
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
              className={`flex items-center justify-between rounded-xl px-3 py-1.5 mb-2.5 border-2 text-xs font-black transition-colors ${
                listeningCells.size > 0
                  ? 'bg-[#fef08a] border-[#b91c1c] text-[#991b1b] animate-pulse'
                  : 'bg-[#fff6e0]/95 border-[#d4a56a] text-[#6b2d14]'
              }`}
            >
              <span>
                {listeningCells.size > 0
                  ? '💓 听牌啦！！差最后一格就三连成线！'
                  : '🍒 横 / 竖 / 斜 任意连成 3 个相同图标即中奖'}
              </span>
              <span className="tabular-nums shrink-0 ml-2 text-[#b8332c]">
                {revealed
                  ? ticket.totalWin > 0
                    ? `¥${ticket.totalWin.toLocaleString()}`
                    : '未成线'
                  : '固定档位'}
              </span>
            </div>
          )}

          {ticket.playMode === 'target-symbol' && (
            <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 mb-2.5 bg-[#fff6e0]/95 border-2 border-[#d4a56a] shadow-inner">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-[#733617]">🍀 本张指定幸运图标</span>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center text-2xl bg-[#fef08a] border-2 border-[#c27b26] shadow-sm">
                  {ticket.targetSymbol}
                </span>
              </div>
              <span className="text-[11px] font-black text-[#b8332c]">
                刮出即中下方奖金
              </span>
            </div>
          )}

          {/* Main Hand-Cut Matte Paper Scratch Zone */}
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
              className="w-full aspect-[4/2.6] rounded-2xl border-[3px] border-[#fff5e2] bg-[#fffaf0] shadow-inner"
            >
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-[#fff5f7]">
                <div className="text-[11px] font-black tracking-widest text-[#be3e5f] mb-1">
                  ✨ 恭喜刮中专属甜蜜兑换券 ✨
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[#8f2442] leading-snug">
                  {ticket.couponTitle}
                </div>
                <p className="text-xs sm:text-sm text-[#6b2d3e] mt-2 max-w-xs leading-relaxed font-bold">
                  {ticket.couponDesc}
                </p>
                <div className="mt-3 px-3 py-1 rounded-full bg-[#d94d70] text-white text-[11px] font-black shadow-sm">
                  永久有效 · 截图发给老公立刻兑现 💕
                </div>
              </div>
            </ScratchZone>
          ) : (
            <ScratchZone
              ticketUid={ticket.uid}
              foilStyle={theme.foilStyle}
              tool={tool}
              hintTitle={
                ticket.playMode === 'three-in-row'
                  ? '刮开覆盖膜 · 寻找三连图标'
                  : ticket.playMode === 'target-symbol'
                  ? `刮开覆盖膜 · 寻找 ${ticket.targetSymbol || '幸运图标'}`
                  : '刮开覆盖膜 · 看看是否中奖'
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
              className={`w-full rounded-2xl border-[3px] border-[#fff4db] bg-[#fff8ea] shadow-[inset_0_2px_6px_rgba(91,46,22,0.2)] ${
                theme.gridCols === 4 ? 'aspect-[4/3.1]' : 'aspect-[4/3]'
              }`}
            >
              <div
                className="absolute inset-0 grid gap-1.5 sm:gap-2 p-2 sm:p-2.5 paper-grain"
                style={{
                  gridTemplateColumns: `repeat(${theme.gridCols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
                  backgroundColor: '#fff6e3',
                }}
              >
                {ticket.cells.map((cell) => {
                  const isThreeWin =
                    ticket.playMode === 'three-in-row' && revealed && cell.isWin;
                  const isMatchHighlighted =
                    (ticket.playMode === 'match-number' || ticket.playMode === 'target-symbol') &&
                    cell.isWin &&
                    (revealed || peekedWins.has(cell.index));
                  const isListeningCell = listeningCells.has(cell.index);

                  return (
                    <div
                      key={cell.index}
                      className={`relative rounded-xl flex flex-col items-center justify-center transition-all duration-200 ${
                        isThreeWin || isMatchHighlighted
                          ? 'bg-[#fef08a] border-2 border-[#c83228] animate-win-pulse shadow-sm'
                          : isListeningCell
                          ? 'bg-[#ffe4e6] border-2 border-[#dc2626] animate-pulse'
                          : 'bg-[#fffdf7] border-2 border-dashed border-[#dbb986]'
                      }`}
                    >
                      {(ticket.playMode === 'match-number' || ticket.playMode === 'target-symbol') &&
                        cell.isWin && (
                          <span className="absolute top-0.5 right-0.5 px-1.5 py-[1px] rounded-md text-[9px] font-black bg-[#c83228] text-[#fff8e7] leading-none">
                            {cell.isFuBonus ? '福×2' : '中'}
                          </span>
                        )}

                      {ticket.playMode === 'three-in-row' ? (
                        <>
                          <div className="text-3xl sm:text-4xl leading-none">{cell.symbol}</div>
                          {revealed && cell.isWin && (
                            <div className="mt-1 text-[10px] font-black text-[#c83228]">
                              三连中奖!
                            </div>
                          )}
                        </>
                      ) : ticket.playMode === 'target-symbol' ? (
                        <>
                          <div className="text-2xl sm:text-3xl leading-none">{cell.symbol}</div>
                          <div
                            className={`mt-1 font-extrabold tabular-nums leading-none text-[11px] sm:text-xs ${
                              cell.isWin ? 'text-[#b82820]' : 'text-[#8c5a38]'
                            }`}
                          >
                            ¥{cell.amount.toLocaleString()}
                          </div>
                        </>
                      ) : (
                        <>
                          <div
                            className={`font-black leading-none tabular-nums ${
                              theme.gridCols === 4 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                            } ${cell.isWin ? 'text-[#c83228]' : 'text-[#5b2e16]'}`}
                          >
                            {cell.isFuBonus ? '福' : String(cell.num).padStart(2, '0')}
                          </div>
                          <div
                            className={`mt-1 font-extrabold tabular-nums leading-none ${
                              theme.gridCols === 4 ? 'text-[10px]' : 'text-[11px] sm:text-xs'
                            } ${cell.isWin ? 'text-[#b82820]' : 'text-[#8c5a38]'}`}
                          >
                            ¥{cell.amount.toLocaleString()}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Non-blocking Small Win Floating Stamp */}
              {revealed && ticket.tier === 'small' && ticket.totalWin > 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex justify-center">
                  <div className="px-5 py-2 rounded-2xl bg-[#fff6df] text-[#c83228] font-black text-xl shadow-[0_8px_24px_rgba(91,30,14,0.45)] border-[3px] border-[#c83228] animate-float-up tabular-nums">
                    ✨ 中奖 +¥{ticket.totalWin.toLocaleString()}！
                  </div>
                </div>
              )}
            </ScratchZone>
          )}

          {/* Post-reveal result footer strip */}
          <div className="mt-2.5 flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl bg-[#fff6e0]/90 text-[#5b2e16] font-bold">
            <span className="truncate pr-2">
              {!revealed
                ? '🪙 滑动硬币刮开覆盖膜，看看是否中奖！'
                : ticket.playMode === 'love-coupon'
                ? '💕 甜蜜彩蛋已解锁，点「再来一张」收进中奖夹！'
                : ticket.totalWin > 0
                ? ticket.multiplier > 1
                  ? `🎉 中奖 ¥${ticket.baseWin.toLocaleString()} × ${ticket.multiplier}倍，将收进中奖夹！`
                  : '🎉 恭喜中奖，奖金已自动入账！'
                : '💨 未中奖，点「再来一张」丢进废票堆！'}
            </span>
            {revealed && (
              <span
                className={`font-black tabular-nums shrink-0 ${
                  ticket.totalWin > 0 || ticket.playMode === 'love-coupon'
                    ? 'text-[#c83228] text-sm'
                    : 'text-[#8c5a38]/70'
                }`}
              >
                {ticket.playMode === 'love-coupon'
                  ? '🎁 兑换券'
                  : ticket.totalWin > 0
                  ? `+¥${ticket.totalWin.toLocaleString()}`
                  : '未中奖'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
