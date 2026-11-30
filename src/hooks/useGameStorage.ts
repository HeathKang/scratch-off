import { useState, useEffect, useCallback } from 'react';
import { GameStats, HistoryEntry, SkinId, WinTier } from '../types/game';
import { INITIAL_BALANCE, REFILL_AMOUNT } from '../config/tickets';

const STORAGE_KEY = 'scratch_off_sim_v2';

interface PersistedState {
  balance: number;
  stats: GameStats;
  history: HistoryEntry[];
  luckyMode: boolean;
  soundEnabled: boolean;
  skinId: SkinId;
}

const DEFAULT_STATE: PersistedState = {
  balance: INITIAL_BALANCE,
  stats: {
    totalScratched: 0,
    totalSpent: 0,
    totalWon: 0,
    biggestWin: 0,
    jackpotCount: 0,
    winStreak: 0,
    bestStreak: 0,
  },
  history: [],
  luckyMode: false,
  soundEnabled: true,
  skinId: 'booth',
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('scratch_off_sim_v1');
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      balance: typeof parsed.balance === 'number' ? parsed.balance : INITIAL_BALANCE,
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 25) : [],
      luckyMode: Boolean(parsed.luckyMode),
      soundEnabled: parsed.soundEnabled !== false,
      skinId: parsed.skinId === 'pastel' || parsed.skinId === 'luxe' ? parsed.skinId : 'booth',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useGameStorage() {
  const [state, setState] = useState<PersistedState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const spend = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      balance: Math.max(0, prev.balance - amount),
      stats: {
        ...prev.stats,
        totalSpent: prev.stats.totalSpent + amount,
      },
    }));
  }, []);

  const settleTicket = useCallback(
    (entry: {
      themeName: string;
      price: number;
      win: number;
      tier: WinTier;
      couponTitle?: string;
    }) => {
      setState((prev) => {
        const isWin = entry.win > 0 || Boolean(entry.couponTitle);
        const nextStreak = isWin ? prev.stats.winStreak + 1 : 0;
        const nextHistory: HistoryEntry[] = [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            themeName: entry.themeName,
            price: entry.price,
            win: entry.win,
            tier: entry.tier,
            couponTitle: entry.couponTitle,
            timestamp: Date.now(),
          },
          ...prev.history,
        ].slice(0, 25);

        return {
          ...prev,
          balance: prev.balance + entry.win,
          stats: {
            ...prev.stats,
            totalScratched: prev.stats.totalScratched + 1,
            totalWon: prev.stats.totalWon + entry.win,
            biggestWin: Math.max(prev.stats.biggestWin, entry.win),
            jackpotCount: prev.stats.jackpotCount + (entry.tier === 'jackpot' ? 1 : 0),
            winStreak: nextStreak,
            bestStreak: Math.max(prev.stats.bestStreak, nextStreak),
          },
          history: nextHistory,
        };
      });
    },
    []
  );

  const refill = useCallback(() => {
    setState((prev) => ({
      ...prev,
      balance: prev.balance + REFILL_AMOUNT,
    }));
  }, []);

  const toggleLuckyMode = useCallback(() => {
    setState((prev) => ({ ...prev, luckyMode: !prev.luckyMode }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const setSkinId = useCallback((skinId: SkinId) => {
    setState((prev) => ({ ...prev, skinId }));
  }, []);

  const resetAll = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      soundEnabled: prev.soundEnabled,
      skinId: prev.skinId,
    }));
  }, []);

  return {
    ...state,
    spend,
    settleTicket,
    refill,
    toggleLuckyMode,
    toggleSound,
    setSkinId,
    resetAll,
  };
}
