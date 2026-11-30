import { GeneratedTicket, TicketCell, TicketTheme, WinTier } from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generates a realistic, exciting scratch-off ticket.
 * - luckyMode boosts hit rate and big/jackpot frequency for maximum fun!
 * - forceJackpot guarantees a Mega Jackpot for instant celebration testing.
 */
export function generateTicket(
  theme: TicketTheme,
  options: { luckyMode?: boolean; forceJackpot?: boolean } = {}
): GeneratedTicket {
  const { luckyMode = false, forceJackpot = false } = options;

  // 1. Pick unique winning numbers (1..39)
  const winningNumbers: number[] = [];
  while (winningNumbers.length < theme.winningNumberCount) {
    const n = randInt(1, 39);
    if (!winningNumbers.includes(n)) winningNumbers.push(n);
  }

  // 2. Roll outcome tier (tuned to feel genuinely fun & rewarding!)
  const roll = Math.random();
  let targetTier: WinTier = 'none';

  if (forceJackpot) {
    targetTier = 'jackpot';
  } else if (luckyMode) {
    // 欧皇模式: ~72% hit rate, frequent big wins & exciting jackpots
    if (roll < 0.14) targetTier = 'jackpot';
    else if (roll < 0.40) targetTier = 'big';
    else if (roll < 0.72) targetTier = 'small';
    else targetTier = 'none';
  } else {
    // 快乐均衡模式: ~52% hit rate (way more fun than real lottery's 25%)
    if (roll < 0.035) targetTier = 'jackpot';
    else if (roll < 0.165) targetTier = 'big';
    else if (roll < 0.52) targetTier = 'small';
    else targetTier = 'none';
  }

  // 3. Determine multiplier for multiplier-box tickets
  let multiplier = 1;
  if (theme.hasMultiplierBox) {
    if (targetTier === 'jackpot') multiplier = pick([5, 10]);
    else if (targetTier === 'big') multiplier = pick([2, 5]);
    else if (targetTier === 'small') multiplier = pick([1, 2]);
    else multiplier = pick([1, 2, 5, 10]); // teasing multiplier even on misses!
  }

  // 4. How many winning cells?
  let winCellCount = 0;
  if (targetTier === 'jackpot') winCellCount = randInt(3, Math.min(5, theme.cellCount - 2));
  else if (targetTier === 'big') winCellCount = randInt(2, 3);
  else if (targetTier === 'small') winCellCount = randInt(1, 2);

  const winIndices = new Set<number>();
  while (winIndices.size < winCellCount) {
    winIndices.add(randInt(0, theme.cellCount - 1));
  }

  // 5. Prize amount pools scaled to face value
  const p = theme.price;
  const smallPool = [p, p * 1.5, p * 2, p * 3];
  const bigPool = [p * 5, p * 8, p * 10, p * 15, p * 20];
  const jackpotPool = [p * 50, p * 100, p * 200, Math.round(theme.topPrize / Math.max(2, multiplier))];
  const decoyPool = [p, p * 2, p * 5, p * 20, p * 50, p * 100, theme.topPrize];

  // 6. Populate cells
  const cells: TicketCell[] = [];
  let baseWin = 0;
  let fuUsed = false;

  for (let i = 0; i < theme.cellCount; i++) {
    const isWin = winIndices.has(i);
    let num: number;
    let isFuBonus = false;

    if (isWin) {
      // Chance for special 福 2x symbol on Fortune ticket
      if (theme.hasFuBonus && !fuUsed && (targetTier === 'jackpot' || Math.random() < 0.35)) {
        isFuBonus = true;
        fuUsed = true;
        num = 88;
      } else {
        num = pick(winningNumbers);
      }
    } else {
      do {
        num = randInt(1, 39);
      } while (winningNumbers.includes(num));
    }

    let amount: number;
    if (isWin) {
      if (targetTier === 'jackpot') {
        amount = pick(jackpotPool);
      } else if (targetTier === 'big') {
        amount = pick(bigPool);
      } else {
        amount = pick(smallPool);
      }
      // Clean rounding to nice numbers
      amount = Math.max(p, Math.round(amount / 10) * 10);
      baseWin += isFuBonus ? amount * 2 : amount;
    } else {
      amount = pick(decoyPool);
    }

    cells.push({
      index: i,
      num,
      amount,
      isWin,
      isFuBonus,
    });
  }

  const totalWin = baseWin * multiplier;
  let finalTier: WinTier = 'none';
  if (totalWin > 0) {
    if (totalWin >= Math.max(1500, p * 40)) finalTier = 'jackpot';
    else if (totalWin >= p * 5) finalTier = 'big';
    else finalTier = 'small';
  }

  return {
    uid: `${theme.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    themeId: theme.id,
    winningNumbers,
    cells,
    multiplier,
    baseWin,
    totalWin,
    tier: finalTier,
  };
}
