import {
  BINGO_LINES,
  BINGO_SYMBOLS,
  DEFAULT_LOVE_COUPONS,
  FIXED_PRIZE_AMOUNTS,
} from '../config/tickets';
import { GeneratedTicket, TicketCell, TicketTheme, WinTier } from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeSerial(): string {
  return `NO.2026-${String(randInt(1000, 9999))}`;
}

/**
 * Picks a fixed prize amount from FIXED_PRIZE_AMOUNTS that is strictly >= minAmount.
 */
function pickFixedPrize(minAmount: number, tier: WinTier): number {
  const valid = FIXED_PRIZE_AMOUNTS.filter((a) => a >= minAmount);
  if (valid.length === 0) return FIXED_PRIZE_AMOUNTS[FIXED_PRIZE_AMOUNTS.length - 1];

  if (tier === 'jackpot') {
    // 1000 or 10000 (heavily favors 10000 for mega jackpot thrill!)
    const top = valid.filter((a) => a >= 1000);
    if (top.length > 0) return Math.random() < 0.72 ? top[top.length - 1] : top[0];
    return valid[valid.length - 1];
  }

  if (tier === 'big') {
    const bigs = valid.filter((a) => a >= Math.max(100, minAmount * 4) && a <= 1000);
    if (bigs.length > 0) return pick(bigs);
    return valid[Math.min(valid.length - 1, 2)];
  }

  // small win: strictly >= face value, up to ~2.5x face value
  const smalls = valid.filter((a) => a >= minAmount && a <= Math.max(50, minAmount * 2.5));
  if (smalls.length > 0) return pick(smalls);
  return valid[0];
}

function resolveTier(totalWin: number, price: number): WinTier {
  if (totalWin <= 0) return 'none';
  if (totalWin >= 1000) return 'jackpot';
  if (totalWin >= Math.max(100, price * 4)) return 'big';
  return 'small';
}

/**
 * Generates a 3-in-a-row (Tic-Tac-Toe / Bingo) scratch-off ticket with fixed prizes.
 * Even on losing cards, intentionally creates 1 "near-miss" (2 matching symbols) for excitement!
 */
function generateThreeInRowTicket(
  theme: TicketTheme,
  targetTier: WinTier
): GeneratedTicket {
  const cells: TicketCell[] = [];
  const winPrize = targetTier === 'none' ? 0 : pickFixedPrize(theme.price, targetTier);

  if (targetTier !== 'none') {
    const winLine = pick(BINGO_LINES);
    const winSym = pick(BINGO_SYMBOLS);
    const otherSyms = BINGO_SYMBOLS.filter((s) => s !== winSym);

    // Fill board ensuring only the chosen winning line forms a 3-in-a-row
    for (let i = 0; i < 9; i++) {
      const isWin = winLine.includes(i);
      const sym = isWin ? winSym : otherSyms[(i + randInt(0, otherSyms.length - 1)) % otherSyms.length];
      cells.push({
        index: i,
        num: i + 1,
        symbol: sym,
        amount: isWin ? winPrize : pick(FIXED_PRIZE_AMOUNTS.filter((a) => a >= theme.price)),
        isWin,
      });
    }

    return {
      uid: `${theme.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      serialNo: makeSerial(),
      themeId: theme.id,
      playMode: 'three-in-row',
      winningNumbers: [],
      cells,
      winningLine: winLine,
      multiplier: 1,
      baseWin: winPrize,
      totalWin: winPrize,
      tier: resolveTier(winPrize, theme.price),
    };
  }

  // Losing board: build a safe non-winning grid with at least one exciting 2-in-a-row near-miss!
  const gridSyms = new Array<string>(9).fill('');
  const teaseLine = pick(BINGO_LINES);
  const teaseSym = pick(BINGO_SYMBOLS);
  const restSyms = BINGO_SYMBOLS.filter((s) => s !== teaseSym);
  gridSyms[teaseLine[0]] = teaseSym;
  gridSyms[teaseLine[1]] = teaseSym;
  gridSyms[teaseLine[2]] = restSyms[0];

  const hasAnyThree = (arr: string[]) =>
    BINGO_LINES.some(([a, b, c]) => arr[a] && arr[a] === arr[b] && arr[b] === arr[c]);

  for (let i = 0; i < 9; i++) {
    if (gridSyms[i]) continue;
    // Try random non-winning symbol
    let placed = false;
    for (const candidate of [...restSyms].sort(() => Math.random() - 0.5)) {
      gridSyms[i] = candidate;
      if (!hasAnyThree(gridSyms)) {
        placed = true;
        break;
      }
    }
    if (!placed) gridSyms[i] = restSyms[i % restSyms.length];
  }

  const validDecoys = FIXED_PRIZE_AMOUNTS.filter((a) => a >= theme.price);
  for (let i = 0; i < 9; i++) {
    cells.push({
      index: i,
      num: i + 1,
      symbol: gridSyms[i],
      amount: pick(validDecoys),
      isWin: false,
    });
  }

  return {
    uid: `${theme.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serialNo: makeSerial(),
    themeId: theme.id,
    playMode: 'three-in-row',
    winningNumbers: [],
    cells,
    multiplier: 1,
    baseWin: 0,
    totalWin: 0,
    tier: 'none',
  };
}

/**
 * Generates a Target-Symbol Hunt ticket (指定图标中奖):
 * Shows 1 lucky icon at the top; every matching icon scratched in the 3x3 grid wins its fixed prize!
 */
function generateTargetSymbolTicket(
  theme: TicketTheme,
  targetTier: WinTier
): GeneratedTicket {
  const targetSymbol = pick(['🧧', '💎', '👑', '🍀', '🌟', '🐱']);
  const decoySymbols = ['🍒', '🍋', '🔔', '🎲', '🎈', '🌙', '🍊', '🪙'].filter(
    (s) => s !== targetSymbol
  );
  const validFixed = FIXED_PRIZE_AMOUNTS.filter((a) => a >= theme.price);

  const targetTotalWin = targetTier === 'none' ? 0 : pickFixedPrize(theme.price, targetTier);
  const winAmounts: number[] = [];

  if (targetTotalWin > 0) {
    const half = targetTotalWin / 2;
    if (
      targetTotalWin >= theme.price * 2 &&
      validFixed.includes(half as (typeof FIXED_PRIZE_AMOUNTS)[number]) &&
      Math.random() < 0.6
    ) {
      winAmounts.push(half, half);
    } else {
      winAmounts.push(targetTotalWin);
    }
  }

  const winIndices: number[] = [];
  while (winIndices.length < winAmounts.length) {
    const idx = randInt(0, theme.cellCount - 1);
    if (!winIndices.includes(idx)) winIndices.push(idx);
  }

  const cells: TicketCell[] = [];
  let totalWin = 0;

  for (let i = 0; i < theme.cellCount; i++) {
    const winPos = winIndices.indexOf(i);
    const isWin = winPos !== -1;
    const amount = isWin ? winAmounts[winPos] : pick(validFixed);
    if (isWin) totalWin += amount;

    cells.push({
      index: i,
      num: i + 1,
      symbol: isWin ? targetSymbol : decoySymbols[(i + randInt(0, decoySymbols.length - 1)) % decoySymbols.length],
      amount,
      isWin,
    });
  }

  return {
    uid: `${theme.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serialNo: makeSerial(),
    themeId: theme.id,
    playMode: 'target-symbol',
    winningNumbers: [],
    targetSymbol,
    cells,
    multiplier: 1,
    baseWin: totalWin,
    totalWin,
    tier: resolveTier(totalWin, theme.price),
  };
}

/**
 * Generates a Wife Surprise Love Coupon ticket!
 */
export function generateLoveCouponTicket(
  theme: TicketTheme,
  coupons = DEFAULT_LOVE_COUPONS
): GeneratedTicket {
  const chosen = pick(coupons.length > 0 ? coupons : DEFAULT_LOVE_COUPONS);
  return {
    uid: `love-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serialNo: `LOVE-${String(randInt(100, 999))}`,
    themeId: theme.id,
    playMode: 'love-coupon',
    winningNumbers: [],
    cells: [],
    couponTitle: chosen.title,
    couponDesc: chosen.desc,
    multiplier: 1,
    baseWin: 0,
    totalWin: 0,
    tier: 'jackpot',
  };
}

/**
 * Main ticket generator.
 * Strictly enforces:
 * 1) Fixed prize denominations: 10, 20, 50, 100, 200, 500, 1000, 10000
 * 2) Minimum win amount is always >= ticket face value (theme.price)
 */
export function generateTicket(
  theme: TicketTheme,
  options: { luckyMode?: boolean; forceJackpot?: boolean } = {}
): GeneratedTicket {
  const { luckyMode = false, forceJackpot = false } = options;

  if (theme.playMode === 'love-coupon') {
    return generateLoveCouponTicket(theme);
  }

  // Roll outcome tier
  const roll = Math.random();
  let targetTier: WinTier = 'none';
  if (forceJackpot) {
    targetTier = 'jackpot';
  } else if (luckyMode) {
    if (roll < 0.14) targetTier = 'jackpot';
    else if (roll < 0.42) targetTier = 'big';
    else if (roll < 0.74) targetTier = 'small';
    else targetTier = 'none';
  } else {
    if (roll < 0.04) targetTier = 'jackpot';
    else if (roll < 0.18) targetTier = 'big';
    else if (roll < 0.54) targetTier = 'small';
    else targetTier = 'none';
  }

  if (theme.playMode === 'three-in-row') {
    return generateThreeInRowTicket(theme, targetTier);
  }

  if (theme.playMode === 'target-symbol') {
    return generateTargetSymbolTicket(theme, targetTier);
  }

  // Standard match-number ticket with strict fixed prize tiers >= theme.price
  const winningNumbers: number[] = [];
  while (winningNumbers.length < theme.winningNumberCount) {
    const n = randInt(1, 39);
    if (!winningNumbers.includes(n)) winningNumbers.push(n);
  }

  const validFixed = FIXED_PRIZE_AMOUNTS.filter((a) => a >= theme.price);

  // Pick a clean multiplier for multiplier-box tickets so final total stays crisp (e.g. 50*2=100, 100*5=500, 1000*10=10000)
  let multiplier = 1;
  if (theme.hasMultiplierBox) {
    if (targetTier === 'jackpot') multiplier = pick([2, 5, 10]);
    else if (targetTier === 'big') multiplier = pick([2, 5]);
    else if (targetTier === 'small') multiplier = pick([1, 2]);
    else multiplier = pick([1, 2, 5, 10]);
  }

  // Choose target total win from fixed table (>= theme.price)
  const targetTotalWin = targetTier === 'none' ? 0 : pickFixedPrize(theme.price, targetTier);

  // Determine winning cell breakdown so every single winning cell is ALSO a valid fixed amount >= theme.price!
  const winAmounts: { amount: number; isFuBonus: boolean }[] = [];

  if (targetTotalWin > 0) {
    const baseTarget = Math.max(theme.price, Math.round(targetTotalWin / multiplier));
    // Snap baseTarget to nearest valid fixed denomination >= theme.price
    const snappedBase =
      validFixed.find((a) => a >= baseTarget) ?? validFixed[validFixed.length - 1];

    // Special 福 2x bonus if half of snappedBase is also a valid fixed denomination >= theme.price
    const halfBase = snappedBase / 2;
    const canUseFu =
      Boolean(theme.hasFuBonus) &&
      validFixed.includes(halfBase as (typeof FIXED_PRIZE_AMOUNTS)[number]) &&
      (targetTier === 'jackpot' || Math.random() < 0.45);

    if (canUseFu) {
      winAmounts.push({ amount: halfBase, isFuBonus: true });
    } else if (
      snappedBase >= theme.price * 2 &&
      validFixed.includes(halfBase as (typeof FIXED_PRIZE_AMOUNTS)[number]) &&
      Math.random() < 0.55
    ) {
      // Split into 2 equal winning cells (e.g. 50 + 50 = 100, or 500 + 500 = 1000)
      winAmounts.push({ amount: halfBase, isFuBonus: false });
      winAmounts.push({ amount: halfBase, isFuBonus: false });
    } else {
      winAmounts.push({ amount: snappedBase, isFuBonus: false });
    }
  }

  const winIndices: number[] = [];
  while (winIndices.length < winAmounts.length) {
    const idx = randInt(0, theme.cellCount - 1);
    if (!winIndices.includes(idx)) winIndices.push(idx);
  }

  const cells: TicketCell[] = [];
  let baseWin = 0;

  for (let i = 0; i < theme.cellCount; i++) {
    const winPos = winIndices.indexOf(i);
    const isWin = winPos !== -1;

    if (isWin) {
      const spec = winAmounts[winPos];
      const num = spec.isFuBonus ? 88 : pick(winningNumbers);
      baseWin += spec.isFuBonus ? spec.amount * 2 : spec.amount;
      cells.push({
        index: i,
        num,
        amount: spec.amount,
        isWin: true,
        isFuBonus: spec.isFuBonus,
      });
    } else {
      let num: number;
      do {
        num = randInt(1, 39);
      } while (winningNumbers.includes(num));
      cells.push({
        index: i,
        num,
        amount: pick(validFixed),
        isWin: false,
      });
    }
  }

  const totalWin = baseWin * multiplier;

  return {
    uid: `${theme.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serialNo: makeSerial(),
    themeId: theme.id,
    playMode: 'match-number',
    winningNumbers,
    cells,
    multiplier,
    baseWin,
    totalWin,
    tier: resolveTier(totalWin, theme.price),
  };
}
