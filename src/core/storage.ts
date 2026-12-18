import type { AccentId } from './speech';

const STORAGE_KEY = 'word-rescue-english:v1';

export interface LearningProgress {
  readonly wins: number;
  readonly losses: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly masteredWords: readonly string[];
  readonly mistakeWords: readonly string[];
  readonly soundEnabled: boolean;
  readonly autoSpeak: boolean;
  readonly accent: AccentId;
}

export const DEFAULT_PROGRESS: LearningProgress = {
  wins: 0,
  losses: 0,
  streak: 0,
  bestStreak: 0,
  masteredWords: [],
  mistakeWords: [],
  soundEnabled: true,
  autoSpeak: true,
  accent: 'en-US',
};

export function loadProgress(): LearningProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    return {
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? parsed.wins : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? parsed.losses : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
      masteredWords: Array.isArray(parsed.masteredWords)
        ? parsed.masteredWords.filter((item): item is string => typeof item === 'string')
        : [],
      mistakeWords: Array.isArray(parsed.mistakeWords)
        ? parsed.mistakeWords.filter((item): item is string => typeof item === 'string')
        : [],
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      accent: parsed.accent === 'en-GB' ? 'en-GB' : 'en-US',
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: LearningProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordRoundOutcome(
  prev: LearningProgress,
  word: string,
  won: boolean,
  hadMistakes: boolean,
): LearningProgress {
  const normalized = word.toUpperCase();
  const mastered = new Set(prev.masteredWords);
  const mistakes = new Set(prev.mistakeWords);

  if (won) {
    mastered.add(normalized);
    if (!hadMistakes) {
      mistakes.delete(normalized);
    }
    const nextStreak = prev.streak + 1;
    return {
      ...prev,
      wins: prev.wins + 1,
      streak: nextStreak,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
      masteredWords: [...mastered],
      mistakeWords: [...mistakes],
    };
  }

  mistakes.add(normalized);
  return {
    ...prev,
    losses: prev.losses + 1,
    streak: 0,
    mistakeWords: [...mistakes],
  };
}
