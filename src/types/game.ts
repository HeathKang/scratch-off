export type ToolId = 'coin' | 'nail' | 'scraper';

export interface ScratchTool {
  id: ToolId;
  name: string;
  shortDesc: string;
  icon: string;
  cursorLabel: string;
  radius: number;
  baseFreq: number;
  particleCount: number;
}

export type FoilStyle = 'silver' | 'gold' | 'holo' | 'rose';

export type WinTier = 'none' | 'small' | 'big' | 'jackpot';

export interface TicketTheme {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  topPrize: number;
  badgeText: string;
  foilStyle: FoilStyle;
  gridCols: 3 | 4;
  cellCount: 9 | 12;
  winningNumberCount: 2 | 3;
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
  amount: number;
  isWin: boolean;
  isFuBonus?: boolean;
}

export interface GeneratedTicket {
  uid: string;
  themeId: string;
  winningNumbers: number[];
  cells: TicketCell[];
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
