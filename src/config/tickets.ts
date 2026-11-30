import { AppSkin, ScratchTool, TicketTheme } from '../types/game';

/** 固定中奖金额档位（严格标准票面金额） */
export const FIXED_PRIZE_AMOUNTS = [10, 20, 50, 100, 200, 500, 1000, 10000] as const;

export const APP_SKINS: AppSkin[] = [
  {
    id: 'booth',
    name: '烟火福彩亭',
    icon: '🏮',
    pageBg: 'radial-gradient(circle at 50% -10%, #4d2817 0%, #21100a 65%)',
    headerBg: 'rgba(33, 16, 10, 0.86)',
    panelBg: 'rgba(48, 25, 16, 0.88)',
    textPrimary: '#fff7ed',
    textMuted: '#e7c6a9',
    notchBg: '#21100a',
    isLight: false,
  },
  {
    id: 'pastel',
    name: '奶油甜心',
    icon: '🎀',
    pageBg: 'radial-gradient(circle at 50% 0%, #fff1f5 0%, #fce7f3 48%, #f3e8ff 100%)',
    headerBg: 'rgba(255, 245, 250, 0.88)',
    panelBg: 'rgba(255, 255, 255, 0.84)',
    textPrimary: '#501540',
    textMuted: '#8d537b',
    notchBg: '#fce7f3',
    isLight: true,
  },
  {
    id: 'luxe',
    name: '黑金高定',
    icon: '🖤',
    pageBg: 'radial-gradient(circle at 50% -10%, #271b3d 0%, #0b0a10 68%)',
    headerBg: 'rgba(11, 10, 16, 0.88)',
    panelBg: 'rgba(24, 21, 33, 0.90)',
    textPrimary: '#faf5ff',
    textMuted: '#b8a9cc',
    notchBg: '#0b0a10',
    isLight: false,
  },
];

export const SCRATCH_TOOLS: ScratchTool[] = [
  {
    id: 'coin',
    name: '复古金币',
    shortDesc: '经典清脆手感',
    icon: '🪙',
    spriteSrc: '/assets/cozy/tool-coin.webp',
    cursorLabel: '¥1',
    radius: 22,
    baseFreq: 2100,
    particleCount: 4,
  },
  {
    id: 'scraper',
    name: '金属刮片',
    shortDesc: '大面积爽快清屏',
    icon: '💳',
    spriteSrc: '/assets/cozy/tool-scraper.webp',
    cursorLabel: '▬',
    radius: 32,
    baseFreq: 1350,
    particleCount: 6,
  },
  {
    id: 'nail',
    name: '尖头拨片',
    shortDesc: '精细慢刮听牌',
    icon: '🔺',
    spriteSrc: '/assets/cozy/tool-pick.webp',
    cursorLabel: '✦',
    radius: 13,
    baseFreq: 3200,
    particleCount: 2,
  },
];

export const TICKET_THEMES: TicketTheme[] = [
  {
    id: 'line-match',
    name: '超级好运 · 连线',
    subtitle: '横 / 竖 / 斜 刮出 3 个相同图标即中大奖，2 缺 1 触发听牌心跳！',
    price: 20,
    topPrize: 10000,
    badgeText: '玩法 1 · 连线图标中奖',
    foilStyle: 'silver',
    playMode: 'three-in-row',
    gridCols: 3,
    cellCount: 9,
    winningNumberCount: 0,
    cardGradient: 'linear-gradient(155deg, #d1483f 0%, #b8332c 62%, #9e2924 100%)',
    borderColor: '#f6d173',
    accentText: '#fff3d6',
    tagBg: 'linear-gradient(180deg, #fff1c2, #f1c45b)',
  },
  {
    id: 'number-match',
    name: '招财数字 · 777',
    subtitle: '刮出与顶部「中奖号码」相同的数字即获下方固定奖金！',
    price: 10,
    topPrize: 10000,
    badgeText: '玩法 2 · 数字匹配中奖',
    foilStyle: 'gold',
    playMode: 'match-number',
    gridCols: 3,
    cellCount: 9,
    winningNumberCount: 2,
    cardGradient: 'linear-gradient(155deg, #4b79a1 0%, #3a6185 60%, #2d4c6b 100%)',
    borderColor: '#f7d881',
    accentText: '#eef6ff',
    tagBg: 'linear-gradient(180deg, #fff1c2, #f2c85b)',
  },
  {
    id: 'symbol-hunt',
    name: '寻宝大吉 · 找图标',
    subtitle: '每刮出 1 个与顶部相同的「指定幸运图标」，即获下方固定奖金！',
    price: 50,
    topPrize: 10000,
    badgeText: '玩法 3 · 指定图标中奖',
    foilStyle: 'rose',
    playMode: 'target-symbol',
    gridCols: 3,
    cellCount: 9,
    winningNumberCount: 0,
    cardGradient: 'linear-gradient(155deg, #cf8c36 0%, #b06e24 60%, #8f5519 100%)',
    borderColor: '#fae29c',
    accentText: '#fff8e1',
    tagBg: 'linear-gradient(180deg, #fff4cc, #f2c45a)',
  },
];

export const LOVE_COUPON_THEME: TicketTheme = {
  id: 'love-coupon',
  name: '老婆专属 · 好运彩蛋卡',
  subtitle: '隐藏掉落甜蜜惊喜！刮开即可向老公现场兑换 💕',
  price: 0,
  topPrize: 0,
  badgeText: '隐藏彩蛋 · 甜蜜兑换',
  foilStyle: 'holo',
  playMode: 'love-coupon',
  gridCols: 3,
  cellCount: 9,
  winningNumberCount: 0,
  cardGradient: 'linear-gradient(150deg, #e0728d 0%, #c75471 58%, #ab3f5c 100%)',
  borderColor: '#fde4ec',
  accentText: '#fff5f8',
  tagBg: 'linear-gradient(180deg, #fff5f8, #f9c6d6)',
};

export const DEFAULT_LOVE_COUPONS: { title: string; desc: string }[] = [
  { title: '🧋 奶茶自由券', desc: '霸王茶姬 / 喜茶 / 任意想喝的奶茶，立刻安排！' },
  { title: '🍽️ 免做家务 + 按摩券', desc: '老公承包今晚洗碗，外加 20 分钟肩颈按摩！' },
  { title: '🍣 周末大餐决定权', desc: '这周末吃什么、去哪吃，全部由老婆说了算！' },
  { title: '🛍️ 购物车心愿券', desc: '清空购物车里一件你种草已久的小心愿！' },
  { title: '🎬 专属电影之夜', desc: '零食饮料配齐，陪你窝在沙发看你想看的片！' },
];

export const BINGO_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const BINGO_SYMBOLS = ['💎', '🧧', '🍒', '🔔', '🍀', '⭐', '👑'];

export const INITIAL_BALANCE = 500;
export const REFILL_AMOUNT = 1000;
