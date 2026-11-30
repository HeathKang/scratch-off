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
} from 'lucide-react';
import { SCRATCH_TOOLS, TICKET_THEMES, REFILL_AMOUNT } from './config/tickets';
import { GeneratedTicket, ToolId } from './types/game';
import { generateTicket } from './engine/ticketGenerator';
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
  } = useGameStorage();

  const [selectedThemeId, setSelectedThemeId] = useState<string>(TICKET_THEMES[0].id);
  const [toolId, setToolId] = useState<ToolId>('coin');
  const [ticket, setTicket] = useState<GeneratedTicket>(() =>
    generateTicket(TICKET_THEMES[0], { luckyMode: false })
  );
  const [revealed, setRevealed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [shakeMode, setShakeMode] = useState<'none' | 'normal' | 'mega'>('none');

  // Celebration state
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showStatsDrawer, setShowStatsDrawer] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const currentTheme = TICKET_THEMES.find((t) => t.id === selectedThemeId) || TICKET_THEMES[0];
  const currentTool = SCRATCH_TOOLS.find((t) => t.id === toolId) || SCRATCH_TOOLS[0];

  useEffect(() => {
    audioSynth.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const dealNewTicket = useCallback(
    (themeId = selectedThemeId, forceJackpot = false) => {
      const theme = TICKET_THEMES.find((t) => t.id === themeId) || TICKET_THEMES[0];
      if (!forceJackpot && balance < theme.price) {
        refill();
        showToast(`余额不足，已自动赠送 ¥${REFILL_AMOUNT.toLocaleString()} 快乐救济金！`);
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
      setShowModal(false);
    },
    [selectedThemeId, balance, luckyMode, spend, refill, showToast]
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
    });

    if (ticket.totalWin > 0) {
      audioSynth.playCelebration(ticket.tier);
      setConfettiTrigger((c) => c + 1);

      if (ticket.tier === 'jackpot') {
        setShakeMode('mega');
        if (navigator.vibrate) navigator.vibrate([70, 40, 100, 40, 160]);
        window.setTimeout(() => setShowModal(true), 240);
      } else if (ticket.tier === 'big') {
        setShakeMode('normal');
        if (navigator.vibrate) navigator.vibrate([50, 35, 90]);
        window.setTimeout(() => setShowModal(true), 200);
      } else {
        setShakeMode('normal');
        if (navigator.vibrate) navigator.vibrate(35);
      }
    }
  }, [revealed, settleTicket, currentTheme, ticket]);

  const roi =
    stats.totalSpent > 0 ? Math.round((stats.totalWon / stats.totalSpent) * 100) : 0;

  return (
    <div
      className="min-h-screen flex flex-col text-[#faf5ff]"
      style={{
        background: 'radial-gradient(circle at 50% -10%, #361745 0%, #140c1a 62%)',
      }}
    >
      {/* Top Sticky HUD */}
      <header className="sticky top-0 z-30 bg-[#140c1a]/85 backdrop-blur-md border-b border-amber-200/15">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-red-600 flex items-center justify-center text-base shadow-md">
              🪙
            </div>
            <div className="leading-tight">
              <div className="font-black text-sm sm:text-base text-amber-200 tracking-wide">
                幸运刮刮乐
              </div>
              <div className="text-[10px] text-purple-200/60 hidden sm:block">
                极致手感 × 大奖模拟器
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Wallet Pill */}
            <button
              onClick={() => setShowStatsDrawer(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-200 font-black text-xs sm:text-sm tabular-nums cursor-pointer hover:bg-amber-400/20 transition"
              title="查看战绩与领取救济金"
            >
              <span>💰</span>
              <span>¥{balance.toLocaleString()}</span>
            </button>

            {/* Lucky Mode Toggle */}
            <button
              onClick={() => {
                toggleLuckyMode();
                showToast(!luckyMode ? '✨ 已开启「欧皇附体」：大幅提高中大奖几率！' : '已切回「正常均衡」概率');
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                luckyMode
                  ? 'bg-gradient-to-r from-amber-400/25 to-pink-500/25 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(245,185,66,0.3)]'
                  : 'bg-white/5 border-white/10 text-purple-200/70 hover:bg-white/10'
              }`}
              title="切换欧皇爆率模式"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">{luckyMode ? '欧皇开' : '欧皇关'}</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                soundEnabled
                  ? 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                  : 'bg-white/5 border-white/10 text-purple-200/50'
              }`}
              title={soundEnabled ? '关闭刮擦音效' : '开启刮擦音效'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Stats Button */}
            <button
              onClick={() => setShowStatsDrawer(true)}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-purple-200/80 hover:bg-white/10 transition cursor-pointer"
              title="战绩与救济金"
            >
              <Trophy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 flex flex-col gap-5">
        {/* Ticket Theme Selector Strip */}
        <section aria-label="选择票种">
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 snap-x">
            {TICKET_THEMES.map((t) => {
              const active = t.id === currentTheme.id;
              return (
                <button
                  key={t.id}
                  onClick={() => dealNewTicket(t.id, false)}
                  className={`snap-start shrink-0 min-w-[148px] sm:flex-1 text-left rounded-2xl p-3 border transition cursor-pointer ${
                    active
                      ? 'border-amber-400 shadow-[0_0_20px_rgba(245,185,66,0.28)] scale-[1.01]'
                      : 'border-white/10 opacity-75 hover:opacity-100'
                  }`}
                  style={{ background: t.cardGradient }}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/35 text-amber-200">
                      ¥{t.price}
                    </span>
                    <span className="text-[10px] text-amber-100/80 font-semibold">
                      头奖 ¥{(t.topPrize / 10000).toFixed(t.topPrize < 10000 ? 1 : 0)}万
                    </span>
                  </div>
                  <div className="font-black text-sm text-white truncate">{t.name}</div>
                  <div className="text-[10px] text-amber-100/75 truncate mt-0.5">{t.badgeText}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Core Stage + Side Controls */}
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
          {/* Left: Ticket & Primary Actions */}
          <div className="flex flex-col items-center gap-3.5">
            <TicketCard
              theme={currentTheme}
              ticket={ticket}
              tool={currentTool}
              revealed={revealed}
              shakeMode={shakeMode}
              onProgress={setProgress}
              onComplete={handleComplete}
            />

            {/* Progress Bar */}
            <div className="w-full max-w-[430px] flex items-center gap-2.5 text-xs text-purple-200/75 px-1">
              <span>刮开进度</span>
              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-100"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="w-9 text-right font-bold text-amber-300 tabular-nums">{progress}%</span>
            </div>

            {/* Primary Action Buttons */}
            <div className="w-full max-w-[430px] flex gap-2.5">
              <button
                onClick={() => dealNewTicket(currentTheme.id, false)}
                className="flex-1 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-amber-950 font-black text-sm sm:text-base shadow-lg shadow-orange-500/25 active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Ticket className="w-5 h-5" />
                <span>{revealed ? `再来一张 (¥${currentTheme.price})` : `换新票 (¥${currentTheme.price})`}</span>
              </button>

              {!revealed && (
                <button
                  onClick={handleComplete}
                  className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-amber-100 font-bold text-sm active:scale-[0.98] transition cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>一键全刮</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Tactile Tool Selector & Quick Fun Controls */}
          <aside className="w-full max-w-[430px] lg:max-w-none mx-auto flex flex-col gap-3.5">
            {/* Scratching Tools */}
            <div className="rounded-2xl bg-[#1f152a]/90 border border-amber-200/15 p-4">
              <div className="text-xs font-bold text-amber-200/90 mb-2.5 flex items-center justify-between">
                <span>🪙 刮卡工具（手感与音色不同）</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SCRATCH_TOOLS.map((t) => {
                  const active = t.id === toolId;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setToolId(t.id)}
                      className={`rounded-xl p-2.5 border text-center transition cursor-pointer flex flex-col items-center gap-1 ${
                        active
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-white/5 border-white/10 text-purple-200/70 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-xl leading-none">{t.icon}</span>
                      <span className="text-xs font-bold">{t.name}</span>
                      <span className="text-[10px] opacity-75 leading-tight">{t.shortDesc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Jackpot Experience Button */}
            <div className="rounded-2xl bg-[#1f152a]/90 border border-amber-200/15 p-4 space-y-2.5">
              <div className="text-xs font-bold text-amber-200/90">🎆 大奖快感直通车</div>
              <button
                onClick={() => {
                  dealNewTicket(currentTheme.id, true);
                  showToast('🔥 已塞入一张「超级大奖票」，快亲手刮开它！');
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-600/80 to-amber-600/80 hover:from-rose-500 hover:to-amber-500 border border-amber-300/40 text-white font-bold text-xs flex items-center justify-between cursor-pointer transition"
              >
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-200" />
                  <span>塞一张「必中超级大奖」体验</span>
                </span>
                <span className="text-amber-200">免费试刮 →</span>
              </button>
              <p className="text-[11px] text-purple-200/60 leading-relaxed">
                小提示：打开手机声音，用手指慢慢摩擦涂层，刮出中奖数字瞬间会有「叮！」声和微震动提示哦！
              </p>
            </div>

            {/* Compact Recent Wins */}
            <div className="rounded-2xl bg-[#1f152a]/90 border border-amber-200/15 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-amber-200/90">📜 最近刮卡记录</span>
                {stats.biggestWin > 0 && (
                  <span className="text-[11px] text-amber-300 font-bold tabular-nums">
                    最高 ¥{stats.biggestWin.toLocaleString()}
                  </span>
                )}
              </div>
              {history.length === 0 ? (
                <div className="text-xs text-purple-200/50 py-3 text-center">
                  刮开第一张彩票，好运马上开始 ✨
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {history.slice(0, 6).map((h) => (
                    <div
                      key={h.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${
                        h.win > 0
                          ? 'bg-amber-400/15 text-amber-200'
                          : 'bg-white/5 text-purple-200/60'
                      }`}
                    >
                      <span className="truncate pr-2">
                        {h.tier === 'jackpot' ? '🏆 ' : h.win > 0 ? '✨ ' : '💨 '}
                        {h.themeName}
                      </span>
                      <span className="font-bold tabular-nums shrink-0">
                        {h.win > 0 ? `+¥${h.win.toLocaleString()}` : `¥0`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </section>
      </main>

      {/* Fullscreen Confetti & Gold Coin Rain */}
      <ConfettiCanvas triggerId={confettiTrigger} tier={ticket.tier} />

      {/* Big Win / Jackpot Celebration Modal */}
      <CelebrationModal
        open={showModal}
        amount={ticket.totalWin}
        baseWin={ticket.baseWin}
        multiplier={ticket.multiplier}
        tier={ticket.tier}
        themeName={currentTheme.name}
        onClose={() => setShowModal(false)}
        onNextCard={() => dealNewTicket(currentTheme.id, false)}
      />

      {/* Stats & Free Refill Modal */}
      {showStatsDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowStatsDrawer(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#1e1429] border border-amber-300/30 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-amber-200 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>我的刮卡战绩</span>
              </h3>
              <button
                onClick={() => setShowStatsDrawer(false)}
                className="p-1.5 rounded-lg bg-white/10 text-purple-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
                <div className="text-[11px] text-purple-200/65">累计刮开</div>
                <div className="text-xl font-black text-white tabular-nums mt-0.5">
                  {stats.totalScratched} 张
                </div>
              </div>
              <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
                <div className="text-[11px] text-purple-200/65">历史最高单张</div>
                <div className="text-xl font-black text-amber-300 tabular-nums mt-0.5">
                  ¥{stats.biggestWin.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
                <div className="text-[11px] text-purple-200/65">累计中奖总额</div>
                <div className="text-xl font-black text-emerald-300 tabular-nums mt-0.5">
                  ¥{stats.totalWon.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
                <div className="text-[11px] text-purple-200/65">综合回报率 / 连中</div>
                <div className="text-xl font-black text-pink-300 tabular-nums mt-0.5">
                  {roi}% · {stats.bestStreak}连
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                refill();
                showToast(`🎁 已领取 ¥${REFILL_AMOUNT.toLocaleString()} 零花钱，继续刮个痛快！`);
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-500 text-amber-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
            >
              <Gift className="w-4 h-4" />
              <span>免费领取 ¥{REFILL_AMOUNT.toLocaleString()} 刮卡零花钱</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#2a152e]/95 border border-amber-400/50 text-amber-100 text-xs sm:text-sm font-bold shadow-xl whitespace-nowrap max-w-[92vw] truncate">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
