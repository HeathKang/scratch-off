export type ToolId = 'coin' | 'nail' | 'scraper';

export type SkinId = 'booth' | 'pastel' | 'luxe';

export interface AppSkin {
  id: SkinId;
  name: string;
  icon: string;
  pageBg: string;
  headerBg: string;
  panelBg: string;
  textPrimary: string;
  textMuted: string;
  notchBg: string;
  isLight: boolean;
}

export interface ScratchTool {
  id: ToolId;
  name: string;
  shortDesc: string;
  icon: string;
  spriteSrc: string;
  cursorLabel: string;
  radius: number;
  baseFreq: number;
  particleCount: number;
}

export type FoilStyle = 'silver' | 'gold' | 'holo' | 'rose';

export type WinTier = 'none' | 'small' | 'big' | 'jackpot';

export type PlayMode = 'three-in-row' | 'match-number' | 'target-symbol' | 'love-coupon';

export interface TicketTheme {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  topPrize: number;
  badgeText: string;
  foilStyle: FoilStyle;
  playMode: PlayMode;
  gridCols: 3 | 4;
  cellCount: 9 | 12;
  winningNumberCount: 0 | 2 | 3;
  hasMultiplierBox?: boolean;
  hasFuBonus?: boolean;
  cardGradient: string;
  borderColor: string;
  accentText: string;
  tagBg: string;
}

export interface TicketCell {
  index: number;
  num: number;
  symbol?: string;
  amount: number;
  isWin: boolean;
  isFuBonus?: boolean;
}

export interface GeneratedTicket {
  uid: string;
  serialNo: string;
  themeId: string;
  playMode: PlayMode;
  winningNumbers: number[];
  cells: TicketCell[];
  /** For 3-in-a-row mode: winning line indices (e.g. [3,4,5]) */
  winningLine?: number[];
  /** For target-symbol mode: the specific lucky icon to hunt */
  targetSymbol?: string;
  /** For love-coupon mode */
  couponTitle?: string;
  couponDesc?: string;
  multiplier: number;
  baseWin: number;
  totalWin: number;
  tier: WinTier;
}

export interface HistoryEntry {
  id: string;
  themeName: string;
  price: number;
  win: number;
  tier: WinTier;
  couponTitle?: string;
  timestamp: number;
}

export interface GameStats {
  totalScratched: number;
  totalSpent: number;
  totalWon: number;
  biggestWin: number;
  jackpotCount: number;
  winStreak: number;
  bestStreak: number;
}
