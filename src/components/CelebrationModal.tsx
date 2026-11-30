import React, { useEffect, useState } from 'react';
import { Sparkles, Ticket } from 'lucide-react';
import { WinTier } from '../types/game';

interface CelebrationModalProps {
  open: boolean;
  amount: number;
  baseWin: number;
  multiplier: number;
  tier: WinTier;
  themeName: string;
  couponTitle?: string;
  couponDesc?: string;
  onClose: () => void;
  onNextCard: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  open,
  amount,
  baseWin,
  multiplier,
  tier,
  themeName,
  couponTitle,
  couponDesc,
  onClose,
  onNextCard,
}) => {
  const [displayAmt, setDisplayAmt] = useState(0);

  useEffect(() => {
    if (!open || amount <= 0) {
      setDisplayAmt(0);
      return;
    }
    const start = performance.now();
    const duration = tier === 'jackpot' ? 1350 : 750;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayAmt(Math.round(amount * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, amount, tier]);

  if (!open) return null;

  const isJackpot = tier === 'jackpot';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-5 overflow-hidden"
      style={{
        background: isJackpot
          ? 'radial-gradient(circle at center, rgba(185, 28, 28, 0.88) 0%, rgba(15, 7, 24, 0.94) 72%)'
          : 'radial-gradient(circle at center, rgba(120, 53, 15, 0.78) 0%, rgba(15, 7, 24, 0.90) 72%)',
      }}
    >
      {/* Rotating Golden Sunburst */}
      <div
        className="absolute w-[640px] h-[640px] rounded-full pointer-events-none animate-sunburst"
        style={{
          background: isJackpot
            ? 'repeating-conic-gradient(from 0deg, rgba(255, 224, 138, 0.24) 0deg 10deg, transparent 10deg 22deg)'
            : 'repeating-conic-gradient(from 0deg, rgba(255, 224, 138, 0.14) 0deg 14deg, transparent 14deg 28deg)',
        }}
      />

      <div
        className={`relative z-10 w-full max-w-sm rounded-3xl p-6 sm:p-7 text-center border-2 animate-modal-pop ${
          isJackpot
            ? 'bg-gradient-to-b from-[#33101e] to-[#170713] border-amber-400 shadow-[0_0_80px_rgba(245,185,66,0.55)]'
            : 'bg-gradient-to-b from-[#2a1830] to-[#170c20] border-amber-300/80 shadow-[0_0_50px_rgba(245,185,66,0.35)]'
        }`}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-amber-300 text-amber-950 font-black text-xs tracking-wider mb-3 shadow">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {couponTitle
              ? '💕 隐藏彩蛋 · 甜蜜兑换券'
              : isJackpot
              ? 'MEGA JACKPOT · 超级大奖'
              : 'BIG WIN · 喜提大奖'}
          </span>
        </div>

        <p className="text-sm text-amber-200/90 font-medium">{themeName}</p>
        <p className="text-xs text-amber-100/70 mt-1">
          {couponTitle
            ? '比一万元更珍贵的专属好运掉落啦！'
            : isJackpot
            ? '欧皇降临！手气爆棚啦！！'
            : '太棒啦！运气挡都挡不住！'}
        </p>

        {couponTitle ? (
          <div className="my-5 p-4 rounded-2xl bg-pink-500/20 border border-pink-300/40">
            <div className="text-2xl font-black text-pink-200">{couponTitle}</div>
            {couponDesc && <p className="text-xs text-pink-100/85 mt-2 leading-relaxed">{couponDesc}</p>}
          </div>
        ) : (
          <div
            className="my-4 font-black tabular-nums tracking-tight leading-none"
            style={{
              fontSize: amount >= 100000 ? '2.85rem' : '3.35rem',
              background: 'linear-gradient(180deg, #fffbeb 0%, #fcd34d 55%, #d97706 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 4px 16px rgba(245, 185, 66, 0.45))',
            }}
          >
            ¥{displayAmt.toLocaleString()}
          </div>
        )}

        {multiplier > 1 && (
          <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold">
            基础奖 ¥{baseWin.toLocaleString()} × <span className="text-amber-300 text-sm">{multiplier}X 暴击</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5 mt-2">
          <button
            onClick={onNextCard}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-amber-950 font-black text-base shadow-lg shadow-orange-500/30 active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Ticket className="w-5 h-5" />
            <span>趁热再来一张！</span>
          </button>
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-100/90 font-semibold text-sm transition cursor-pointer"
          >
            先欣赏一下票面
          </button>
        </div>
      </div>
    </div>
  );
};
