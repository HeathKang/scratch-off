import { useCallback, useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Trophy,
  Zap,
  Ticket,
  Gift,
  X,
  Flame,
  Heart,
  ShoppingCart,
  ChevronRight,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  APP_SKINS,
  LOVE_COUPON_THEME,
  REFILL_AMOUNT,
  SCRATCH_TOOLS,
  TICKET_THEMES,
} from './config/tickets';
import { GeneratedTicket, ToolId } from './types/game';
import { generateLoveCouponTicket, generateTicket } from './engine/ticketGenerator';
import { audioSynth } from './engine/audioSynth';
import { useGameStorage } from './hooks/useGameStorage';
import { TicketCard } from './components/TicketCard';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { CelebrationModal } from './components/CelebrationModal';

export function App() {
  const {
    balance,
    stats,
    history,
    luckyMode,
    soundEnabled,
    spend,
    settleTicket,
    refill,
    toggleLuckyMode,
    toggleSound,
    resetAll,
  } = useGameStorage();

  const [selectedThemeId, setSelectedThemeId] = useState<string>(TICKET_THEMES[0].id);
  const [toolId, setToolId] = useState<ToolId>('coin');
  const [ticket, setTicket] = useState<GeneratedTicket>(() =>
    generateTicket(TICKET_THEMES[0], { luckyMode: false })
  );
  const [revealed, setRevealed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [shakeMode, setShakeMode] = useState<'none' | 'normal' | 'mega'>('none');

  // Interactive prop animations
  const [catWaving, setCatWaving] = useState(false);
  const [jarBouncing, setJarBouncing] = useState(false);
  const [clipBouncing, setClipBouncing] = useState(false);
  const [discardBumping, setDiscardBumping] = useState(false);
  const [exitAnim, setExitAnim] = useState<'none' | 'fly-discard' | 'fly-win'>('none');

  // Modals & Drawers
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const boothSkin = APP_SKINS[0]; // Warm cozy booth palette for ticket notches
  const currentTheme =
    ticket.playMode === 'love-coupon'
      ? LOVE_COUPON_THEME
      : TICKET_THEMES.find((t) => t.id === selectedThemeId) || TICKET_THEMES[0];
  const currentTool = SCRATCH_TOOLS.find((t) => t.id === toolId) || SCRATCH_TOOLS[0];
  const selectedThemeObj =
    TICKET_THEMES.find((t) => t.id === selectedThemeId) || TICKET_THEMES[0];

  const discardCount = history.filter((h) => h.win === 0 && !h.couponTitle).length;

  useEffect(() => {
    audioSynth.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const handleCatClick = () => {
    audioSynth.unlock();
    audioSynth.playCellSparkle(2);
    setCatWaving(false);
    window.setTimeout(() => setCatWaving(true), 10);
    toggleLuckyMode();
    showToast(
      !luckyMode
        ? '🐱 招财猫摇爪：今日欧皇附体已开启！大奖几率 UP！'
        : '🐱 招财猫打盹：已切回标准均衡概率'
    );
  };

  const dealLoveCoupon = useCallback(() => {
    audioSynth.unlock();
    audioSynth.playDealCard();
    const next = generateLoveCouponTicket(LOVE_COUPON_THEME);
    setTicket(next);
    setRevealed(false);
    setProgress(0);
    setShakeMode('none');
    setExitAnim('none');
    setShowWinModal(false);
    setShowShopModal(false);
    showToast('💕 隐藏彩蛋掉落！一张「老婆专属好运卡」送达！');
  }, [showToast]);

  const dealNewTicket = useCallback(
    (themeId = selectedThemeId, forceJackpot = false) => {
      if (exitAnim !== 'none') return;

      const performDeal = () => {
        // Every 8th card scratched automatically drops a free surprise Love Coupon!
        if (
          !forceJackpot &&
          themeId === selectedThemeId &&
          ticket.playMode !== 'love-coupon' &&
          stats.totalScratched > 0 &&
          stats.totalScratched % 8 === 0 &&
          revealed
        ) {
          dealLoveCoupon();
          return;
        }

        const theme = TICKET_THEMES.find((t) => t.id === themeId) || TICKET_THEMES[0];
        if (!forceJackpot && balance < theme.price) {
          refill();
          showToast(`零花钱不够啦，老板赠送 ¥${REFILL_AMOUNT.toLocaleString()} 继续刮！`);
        } else if (!forceJackpot) {
          spend(theme.price);
        }

        audioSynth.unlock();
        audioSynth.playDealCard();

        const next = generateTicket(theme, { luckyMode, forceJackpot });
        setSelectedThemeId(theme.id);
        setTicket(next);
        setRevealed(false);
        setProgress(0);
        setShakeMode('none');
        setExitAnim('none');
        setShowWinModal(false);
        setShowShopModal(false);
      };

      // If current ticket is already scratched, fly it to either Win Clip or Discard Pile!
      if (revealed) {
        setShowWinModal(false);
        setShowShopModal(false);
        const isWinner = ticket.totalWin > 0 || ticket.playMode === 'love-coupon';
        setExitAnim(isWinner ? 'fly-win' : 'fly-discard');
        audioSynth.unlock();
        audioSynth.playDealCard();

        window.setTimeout(() => {
          if (isWinner) {
            setClipBouncing(true);
            setJarBouncing(true);
            window.setTimeout(() => {
              setClipBouncing(false);
              setJarBouncing(false);
            }, 520);
          } else {
            setDiscardBumping(true);
            window.setTimeout(() => setDiscardBumping(false), 450);
          }
          performDeal();
        }, 390);
      } else {
        performDeal();
      }
    },
    [
      exitAnim,
      selectedThemeId,
      ticket.playMode,
      ticket.totalWin,
      stats.totalScratched,
      revealed,
      balance,
      luckyMode,
      spend,
      refill,
      showToast,
      dealLoveCoupon,
    ]
  );

  const handleComplete = useCallback(() => {
    if (revealed) return;
    setRevealed(true);
    setProgress(100);
    audioSynth.stopScratch();

    settleTicket({
      themeName: currentTheme.name,
      price: currentTheme.price,
      win: ticket.totalWin,
      tier: ticket.tier,
      couponTitle: ticket.couponTitle,
    });

    if (ticket.playMode === 'love-coupon') {
      audioSynth.playCelebration('jackpot');
      setConfettiTrigger((c) => c + 1);
      setShakeMode('normal');
      if (navigator.vibrate) navigator.vibrate([50, 40, 120]);
      window.setTimeout(() => setShowWinModal(true), 240);
      return;
    }

    if (ticket.totalWin > 0) {
      audioSynth.playCelebration(ticket.tier);
      setConfettiTrigger((c) => c + 1);
      setJarBouncing(true);
      window.setTimeout(() => setJarBouncing(false), 700);

      if (ticket.tier === 'jackpot') {
        setShakeMode('mega');
        if (navigator.vibrate) navigator.vibrate([70, 40, 100, 40, 160]);
        window.setTimeout(() => setShowWinModal(true), 240);
      } else if (ticket.tier === 'big') {
        setShakeMode('normal');
        if (navigator.vibrate) navigator.vibrate([50, 35, 90]);
        window.setTimeout(() => setShowWinModal(true), 200);
      } else {
        setShakeMode('normal');
        if (navigator.vibrate) navigator.vibrate(35);
      }
    } else {
      setDiscardBumping(true);
      window.setTimeout(() => setDiscardBumping(false), 500);
    }
  }, [revealed, settleTicket, currentTheme, ticket]);

  const roi =
    stats.totalSpent > 0 ? Math.round((stats.totalWon / stats.totalSpent) * 100) : 0;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-[#2b170e] bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/assets/cozy/bg-desk.webp')",
      }}
    >
      {/* Subtle warm vignette so center ticket pops */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 52%, transparent 38%, rgba(28, 12, 5, 0.45) 100%)',
        }}
      />

      {/* TOP BAR: Wallet Pill (Left) + Hanging Sign (Center) + Utility Tab (Right) */}
      <header className="relative z-20 w-full max-w-[1360px] mx-auto px-3 sm:px-6 pt-2.5 sm:pt-3 flex items-start justify-between gap-2">
        {/* Top-Left Torn Paper Wallet Pill */}
        <div className="paper-pill rounded-2xl px-2.5 sm:px-3.5 py-1.5 flex items-center gap-2 shrink-0">
          <img
            src="/assets/cozy/tool-coin.webp"
            alt="金币"
            className="w-6 h-6 sm:w-7 sm:h-7 object-contain drop-shadow"
          />
          <span className="font-black text-base sm:text-lg tabular-nums tracking-tight">
            ¥{balance.toLocaleString()}
          </span>
          <button
            onClick={() => {
              refill();
              showToast(`🎁 老板送你 ¥${REFILL_AMOUNT.toLocaleString()} 零花钱，继续刮！`);
            }}
            className="w-6 h-6 rounded-full bg-amber-400 hover:bg-amber-300 text-amber-950 flex items-center justify-center shadow-sm active:scale-95 transition cursor-pointer"
            title="免费领取 ¥1,000 刮卡零花钱"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Top-Center Hanging Watercolor Sign (enlarged) */}
        <div className="hidden sm:flex justify-center -mt-4 pointer-events-none select-none">
          <img
            src="/assets/cozy/hang-sign.webp"
            alt="幸运刮刮乐"
            className="h-28 md:h-36 lg:h-40 xl:h-44 w-auto object-contain drop-shadow-[0_14px_22px_rgba(30,12,4,0.5)] animate-sway"
          />
        </div>

        {/* Top-Right Cozy Wood/Paper Utility Controls */}
        <div className="paper-pill rounded-2xl px-2 py-1.5 flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            onClick={handleCatClick}
            className={`px-2 py-1 rounded-xl text-xs font-black flex items-center gap-1 transition cursor-pointer ${
              luckyMode
                ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow'
                : 'bg-amber-900/10 text-amber-950 hover:bg-amber-900/15'
            }`}
            title="切换欧皇爆率模式"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{luckyMode ? '欧皇开' : '欧皇关'}</span>
          </button>

          <button
            onClick={toggleSound}
            className={`p-1.5 rounded-xl transition cursor-pointer ${
              soundEnabled
                ? 'bg-amber-400/35 text-amber-950'
                : 'bg-amber-900/10 text-amber-900/45'
            }`}
            title={soundEnabled ? '关闭音效' : '开启音效'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowStatsModal(true)}
            className="p-1.5 rounded-xl bg-amber-900/10 hover:bg-amber-900/15 text-amber-950 transition cursor-pointer"
            title="查看战绩与历史"
          >
            <Trophy className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Compact Hanging Sign (enlarged) */}
      <div className="sm:hidden relative z-10 flex justify-center -mt-2 mb-1 pointer-events-none">
        <img
          src="/assets/cozy/hang-sign.webp"
          alt="幸运刮刮乐"
          className="h-20 w-auto object-contain drop-shadow-md"
        />
      </div>

      {/* MAIN 3-COLUMN COZY DESK STAGE */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-2 lg:py-0 grid grid-cols-1 lg:grid-cols-[290px_1fr_320px] xl:grid-cols-[330px_1fr_360px] gap-4 lg:gap-5 items-center">
        {/* LEFT COUNTER PROPS (Desktop): Large Lucky Cat + Large Discard Pile */}
        <aside className="hidden lg:flex flex-col items-center justify-between h-full max-h-[620px] py-1 select-none">
          {/* Interactive Lucky Cat (larger, playfully tilted) */}
          <button
            onClick={handleCatClick}
            className="group relative flex flex-col items-center cursor-pointer focus:outline-none -rotate-3 hover:rotate-0 transition-transform duration-200 -mt-2"
            title="点招财猫摇爪加欧气！"
          >
            <img
              src="/assets/cozy/lucky-cat.webp"
              alt="招财猫"
              className={`w-52 xl:w-60 h-auto object-contain drop-shadow-[0_16px_22px_rgba(32,12,4,0.48)] transition-transform group-hover:scale-105 ${
                catWaving ? 'animate-cat-wave' : ''
              }`}
            />
            <div className="paper-pill -mt-4 px-3.5 py-1 rounded-xl text-xs xl:text-sm font-black -rotate-2 group-hover:rotate-0 transition">
              {luckyMode ? '✨ 欧气爆棚中! ♥' : '今日好运! ♥'}
            </div>
          </button>

          {/* Discard Pile (larger, organic desk angle) */}
          <button
            onClick={() => setShowStatsModal(true)}
            className={`group relative flex flex-col items-center cursor-pointer transition-transform duration-200 -rotate-3 hover:scale-105 ${
              discardBumping ? 'scale-115 -rotate-6' : ''
            }`}
            title="已刮过的废票堆"
          >
            <img
              src="/assets/cozy/discard-pile.webp"
              alt="废票堆"
              className="w-60 xl:w-72 h-auto object-contain drop-shadow-[0_16px_24px_rgba(25,10,3,0.52)]"
            />
            <div className="paper-pill -mt-6 px-3.5 py-1 rounded-xl text-xs xl:text-sm font-black rotate-3">
              废票堆 {discardCount > 0 ? `(${discardCount})` : ''}
            </div>
          </button>
        </aside>

        {/* CENTER DESK: Hero Scratch-Off Ticket + Actions */}
        <section className="flex flex-col items-center justify-center gap-3 w-full">
          {/* Current Ticket on the Wood Counter */}
          <TicketCard
            theme={currentTheme}
            skin={boothSkin}
            ticket={ticket}
            tool={currentTool}
            revealed={revealed}
            shakeMode={shakeMode}
            exitAnim={exitAnim}
            onProgress={setProgress}
            onComplete={handleComplete}
          />

          {/* Progress + Action Bar */}
          <div className="w-full max-w-[430px] flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5 text-xs font-bold text-amber-100 drop-shadow px-1">
              <span>刮开进度</span>
              <div className="flex-1 h-2.5 rounded-full bg-black/35 border border-amber-200/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-rose-500 transition-all duration-100"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="w-9 text-right tabular-nums text-amber-200">{progress}%</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => dealNewTicket(selectedThemeId, false)}
                className="flex-1 paper-btn-warm py-3 px-4 rounded-2xl font-black text-sm sm:text-base active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Ticket className="w-5 h-5" />
                <span>
                  {revealed
                    ? `再来一张 (¥${selectedThemeObj.price})`
                    : `换新票 (¥${selectedThemeObj.price})`}
                </span>
              </button>

              {!revealed && (
                <button
                  onClick={handleComplete}
                  className="paper-pill px-4 py-3 rounded-2xl font-black text-sm active:scale-[0.98] transition cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>一键全刮</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Tool Tray & Shop Button (visible < lg) */}
          <div className="lg:hidden w-full max-w-[430px] flex flex-col gap-2.5 pt-1 pb-3">
            {/* Compact Wooden Tray with 3 Real Tool Sprites */}
            <div className="relative rounded-2xl bg-[#693a20]/90 border-2 border-[#a86a42] p-2.5 shadow-xl">
              <div className="flex items-center justify-between mb-1.5 px-1">
                <span className="text-[11px] font-black text-amber-200">🪵 刮刮工具托盘</span>
                <span className="text-[11px] font-bold text-amber-100/80">
                  当前：{currentTool.name}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SCRATCH_TOOLS.map((t) => {
                  const active = t.id === toolId;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setToolId(t.id);
                        audioSynth.unlock();
                        audioSynth.playCellSparkle(0);
                      }}
                      className={`rounded-xl p-2 flex flex-col items-center gap-1 transition cursor-pointer border-2 ${
                        active
                          ? 'bg-amber-200/25 border-amber-300 shadow-[0_0_12px_rgba(253,224,71,0.45)] -translate-y-0.5'
                          : 'bg-black/20 border-transparent opacity-80'
                      }`}
                    >
                      <img
                        src={t.spriteSrc}
                        alt={t.name}
                        className="w-10 h-10 object-contain drop-shadow-md"
                      />
                      <span className="text-[11px] font-black text-amber-100">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => setShowShopModal(true)}
              className="paper-btn-warm w-full py-3 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>选一张刮刮乐（3款玩法 + 老婆彩蛋）</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* RIGHT COUNTER PROPS (Desktop): Larger Win Clip + Coin Jar + Wooden Tool Tray + Shop Button */}
        <aside className="hidden lg:flex flex-col items-center justify-between h-full max-h-[620px] py-1 select-none gap-2">
          {/* Top-Right Cluster: Binder Clip Winning Stand + Glass Coin Jar */}
          <div className="flex items-end justify-center gap-0 w-full -mt-2">
            <button
              onClick={() => setShowStatsModal(true)}
              className={`group relative cursor-pointer transition-transform duration-200 rotate-2 hover:scale-105 ${
                clipBouncing ? 'scale-115 -translate-y-2' : ''
              }`}
              title="点击查看历史中奖记录"
            >
              <img
                src="/assets/cozy/win-clip.webp"
                alt="中奖夹"
                className="w-52 xl:w-60 h-auto object-contain drop-shadow-[0_14px_20px_rgba(25,10,3,0.48)]"
              />
              {/* Precisely centered inside the cream cloud patch on win-clip.webp */}
              <div className="pointer-events-none absolute left-[46%] top-[58%] -translate-x-1/2 -translate-y-1/2 rotate-[2deg] w-[52%] text-center">
                <span className="font-black text-base xl:text-xl text-[#5b2a14] tabular-nums tracking-tight block leading-none">
                  {stats.biggestWin > 0 ? `¥${stats.biggestWin.toLocaleString()}` : '待开奖'}
                </span>
              </div>
              <div className="paper-pill absolute top-1 -right-2 px-2.5 py-0.5 rounded-lg text-xs font-black rotate-6">
                中奖! ✨
              </div>
            </button>

            <button
              onClick={() => {
                refill();
                showToast(`🫙 从存钱罐拿了 ¥${REFILL_AMOUNT.toLocaleString()} 零花钱！`);
              }}
              className={`-ml-4 cursor-pointer transition-transform duration-200 rotate-3 hover:scale-105 ${
                jarBouncing ? 'scale-115 -translate-y-2' : ''
              }`}
              title="点存钱罐领免费零花钱"
            >
              <img
                src="/assets/cozy/coin-jar.webp"
                alt="硬币罐"
                className="w-28 xl:w-32 h-auto object-contain drop-shadow-[0_12px_16px_rgba(25,10,3,0.48)]"
              />
            </button>
          </div>

          {/* Larger Wooden Tool Tray with 3 Real Interactive Sprites Inside! */}
          <div className="relative w-full max-w-[300px] xl:max-w-[335px] pt-3 -rotate-2 hover:rotate-0 transition-transform duration-200">
            <div className="paper-pill absolute -top-0.5 right-4 z-20 px-3 py-0.5 rounded-lg text-xs font-black rotate-3">
              刮刮工具
            </div>
            <div className="relative">
              <img
                src="/assets/cozy/tray.webp"
                alt="木托盘"
                className="w-full h-auto object-contain drop-shadow-[0_16px_24px_rgba(20,8,2,0.52)]"
              />
              {/* 3 Clickable Tool Sprites placed snugly inside the tray */}
              <div className="absolute inset-x-[9%] top-[18%] bottom-[16%] grid grid-cols-3 gap-2 items-center justify-items-center">
                {SCRATCH_TOOLS.map((t) => {
                  const active = t.id === toolId;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setToolId(t.id);
                        audioSynth.unlock();
                        audioSynth.playCellSparkle(0);
                        showToast(`已拿起：${t.name}（${t.shortDesc}）`);
                      }}
                      title={`${t.name}：${t.shortDesc}`}
                      className={`relative w-full h-full flex items-center justify-center rounded-xl transition-all duration-150 cursor-pointer ${
                        active
                          ? 'scale-112 -translate-y-2 drop-shadow-[0_8px_14px_rgba(254,240,138,0.9)] ring-2 ring-amber-300/90 bg-amber-200/15'
                          : 'opacity-88 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      <img
                        src={t.spriteSrc}
                        alt={t.name}
                        className="w-14 h-14 xl:w-16 xl:h-16 object-contain drop-shadow-md"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom-Right Torn Paper Shop CTA Button */}
          <button
            onClick={() => setShowShopModal(true)}
            className="paper-btn-warm w-full max-w-[300px] xl:max-w-[335px] py-3.5 px-5 rounded-2xl font-black text-base flex items-center justify-center gap-2 cursor-pointer rotate-1 hover:rotate-0 hover:scale-[1.02] active:scale-[0.98] transition"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>选一张刮刮乐</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </aside>
      </main>

      {/* Bottom subtle status strip on desktop */}
      <footer className="hidden lg:flex relative z-10 max-w-[1360px] w-full mx-auto px-6 pb-2.5 justify-between text-[11px] text-amber-100/75 font-medium">
        <span>固定中奖档位：¥10 · 20 · 50 · 100 · 200 · 500 · 1000 · 10000（中奖金额不低于票面）</span>
        <span>每累计刮满 8 张自动掉落「💌 老婆专属兑换券」彩蛋</span>
      </footer>

      {/* Fullscreen Confetti & Gold Coin Rain */}
      <ConfettiCanvas triggerId={confettiTrigger} tier={ticket.tier} />

      {/* Big Win / Jackpot / Love Coupon Celebration Modal */}
      <CelebrationModal
        open={showWinModal}
        amount={ticket.totalWin}
        baseWin={ticket.baseWin}
        multiplier={ticket.multiplier}
        tier={ticket.tier}
        themeName={currentTheme.name}
        couponTitle={ticket.couponTitle}
        couponDesc={ticket.couponDesc}
        onClose={() => setShowWinModal(false)}
        onNextCard={() => dealNewTicket(selectedThemeId, false)}
      />

      {/* Cozy Paper-Cut Ticket Booth Shop Modal */}
      {showShopModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowShopModal(false)}
        >
          <div
            className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-[#fff8ea] text-[#5b2e16] border-4 border-[#e5c790] p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-black text-lg flex items-center gap-2">
                  <span>🏪 选一张刮刮乐</span>
                </h3>
                <p className="text-xs text-[#8c5a38]">
                  严格固定奖金档位（¥10~¥10,000），中奖最小金额 ≥ 面值
                </p>
              </div>
              <button
                onClick={() => setShowShopModal(false)}
                className="p-1.5 rounded-xl bg-amber-900/10 hover:bg-amber-900/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TICKET_THEMES.map((t) => {
                const active = t.id === selectedThemeId && ticket.playMode !== 'love-coupon';
                return (
                  <button
                    key={t.id}
                    onClick={() => dealNewTicket(t.id, false)}
                    className={`text-left rounded-2xl p-3.5 text-white border-2 transition cursor-pointer hover:scale-[1.01] ${
                      active ? 'border-amber-400 ring-2 ring-amber-400/60' : 'border-transparent'
                    }`}
                    style={{ background: t.cardGradient }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="px-2 py-0.5 rounded-md bg-black/35 text-amber-200 font-black text-xs">
                        面值 ¥{t.price}
                      </span>
                      <span className="text-[11px] font-bold text-amber-200">
                        最高 ¥{t.topPrize.toLocaleString()}
                      </span>
                    </div>
                    <div className="font-black text-base">{t.name}</div>
                    <div className="text-[11px] text-amber-100/85 mt-1 leading-snug">
                      {t.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Special Fun Triggers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-amber-900/10">
              <button
                onClick={dealLoveCoupon}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow hover:brightness-105 transition"
              >
                <Heart className="w-4 h-4" />
                <span>发一张「老婆专属兑换券」💕</span>
              </button>

              <button
                onClick={() => {
                  dealNewTicket(selectedThemeId, true);
                  showToast('🔥 已塞入一张「必中 ¥10,000 / ¥1,000 超级大奖票」，快刮开！');
                }}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow hover:brightness-105 transition"
              >
                <Flame className="w-4 h-4" />
                <span>免费试刮「必中超级大奖」🔥</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats & Win History Modal */}
      {showStatsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowStatsModal(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#fff8ea] text-[#5b2e16] border-4 border-[#e5c790] p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-600" />
                <span>小店刮卡账本</span>
              </h3>
              <button
                onClick={() => setShowStatsModal(false)}
                className="p-1.5 rounded-xl bg-amber-900/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-amber-900/5 p-3 border border-amber-900/10">
                <div className="text-[11px] opacity-70">累计刮开</div>
                <div className="text-xl font-black tabular-nums mt-0.5">{stats.totalScratched} 张</div>
              </div>
              <div className="rounded-2xl bg-amber-900/5 p-3 border border-amber-900/10">
                <div className="text-[11px] opacity-70">历史最高单张</div>
                <div className="text-xl font-black text-red-600 tabular-nums mt-0.5">
                  ¥{stats.biggestWin.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-amber-900/5 p-3 border border-amber-900/10">
                <div className="text-[11px] opacity-70">累计中奖总额</div>
                <div className="text-xl font-black text-emerald-700 tabular-nums mt-0.5">
                  ¥{stats.totalWon.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-amber-900/5 p-3 border border-amber-900/10">
                <div className="text-[11px] opacity-70">回报率 / 最高连中</div>
                <div className="text-xl font-black text-amber-700 tabular-nums mt-0.5">
                  {roi}% · {stats.bestStreak}连
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold opacity-75">最近记录</div>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {history.slice(0, 10).map((h) => (
                    <div
                      key={h.id}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold ${
                        h.couponTitle
                          ? 'bg-pink-100 text-pink-700'
                          : h.win > 0
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-amber-900/5 text-amber-950/55'
                      }`}
                    >
                      <span className="truncate pr-2">
                        {h.couponTitle
                          ? `💕 ${h.couponTitle}`
                          : `${h.tier === 'jackpot' ? '🏆 ' : h.win > 0 ? '✨ ' : '💨 '}${h.themeName}`}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {h.couponTitle ? '兑换券' : h.win > 0 ? `+¥${h.win.toLocaleString()}` : '¥0'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  refill();
                  showToast(`🎁 已领取 ¥${REFILL_AMOUNT.toLocaleString()} 零花钱，继续刮个痛快！`);
                }}
                className="paper-btn-warm w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
              >
                <Gift className="w-4 h-4" />
                <span>免费领取 ¥{REFILL_AMOUNT.toLocaleString()} 刮卡零花钱</span>
              </button>

              <button
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    window.setTimeout(() => setConfirmReset(false), 4000);
                    return;
                  }
                  resetAll();
                  setConfirmReset(false);
                  setShowStatsModal(false);
                  const fresh = generateTicket(TICKET_THEMES[0], { luckyMode: false });
                  setSelectedThemeId(TICKET_THEMES[0].id);
                  setTicket(fresh);
                  setRevealed(false);
                  setProgress(0);
                  setExitAnim('none');
                  showToast('🔄 已重置所有进度，余额恢复 ¥500，祝新一局手气爆棚！');
                }}
                className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition border ${
                  confirmReset
                    ? 'bg-red-600 text-white border-red-700 animate-pulse'
                    : 'bg-amber-900/5 hover:bg-amber-900/10 text-amber-950/65 border-amber-900/15'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {confirmReset
                    ? '⚠️ 再次点击确认清零（余额恢复 ¥500，记录清空）'
                    : '重置所有进度（重新开局）'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Hand-Cut Paper Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 paper-pill px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black shadow-2xl whitespace-nowrap max-w-[92vw] truncate">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
