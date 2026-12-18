import {
  CATEGORY_LABELS,
  LEVEL_META,
  WORD_BANK,
  type CategoryId,
  type EnglishWordEntry,
  type LevelId,
  type StudyModeId,
} from '../data/words';

export const ALPHABET_LETTERS: readonly string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const MAX_LIVES = 6;

export type RoundStatus = 'playing' | 'won' | 'lost';
export type GuessState = 'unused' | 'hit' | 'hint' | 'miss';

export interface LetterCell {
  readonly index: number;
  readonly char: string;
  readonly revealed: boolean;
  readonly fromHint: boolean;
}

export interface GuessOutcome {
  readonly kind: 'ignored' | 'repeat' | 'correct' | 'wrong';
  readonly letter: string;
  readonly positions: readonly number[];
  readonly lives: number;
  readonly won: boolean;
  readonly lost: boolean;
}

export type HintOutcome =
  | { readonly kind: 'none'; readonly reason: 'finished' | 'exhausted'; readonly hintsLeft: number }
  | {
      readonly kind: 'revealed';
      readonly letter: string;
      readonly positions: readonly number[];
      readonly hintsLeft: number;
      readonly won: boolean;
    };

export interface EngineFilter {
  readonly level: LevelId | 'all';
  readonly category: CategoryId | 'all';
  readonly mode: StudyModeId;
  readonly mistakeWords?: readonly string[];
}

export function normalizeLetter(raw: string): string {
  if (typeof raw !== 'string') return '';
  const letter = raw.trim().toUpperCase();
  return /^[A-Z]$/.test(letter) ? letter : '';
}

export class EnglishHangmanEngine {
  private readonly rng: () => number;
  private readonly pool: readonly EnglishWordEntry[];
  private filter: EngineFilter;
  private entry: EnglishWordEntry;
  private guessed = new Set<string>();
  private hinted = new Set<string>();
  private wrongLetters: string[] = [];
  private _hintsLeft: number;
  private _round = 0;
  private recentWords: string[] = [];

  constructor(options?: {
    filter?: Partial<EngineFilter>;
    rng?: () => number;
    pool?: readonly EnglishWordEntry[];
  }) {
    this.rng = options?.rng ?? Math.random;
    this.pool = options?.pool && options.pool.length > 0 ? options.pool : WORD_BANK;
    this.filter = {
      level: options?.filter?.level ?? 'a2',
      category: options?.filter?.category ?? 'all',
      mode: options?.filter?.mode ?? 'meaning',
      mistakeWords: options?.filter?.mistakeWords ?? [],
    };
    this._hintsLeft = this.resolveHintQuota();
    this.entry = this.pickEntry();
    this._round = 1;
  }

  get round(): number {
    return this._round;
  }

  get currentFilter(): EngineFilter {
    return this.filter;
  }

  get currentWord(): EnglishWordEntry {
    return this.entry;
  }

  get answer(): string {
    return this.entry.word;
  }

  get categoryLabel(): string {
    return CATEGORY_LABELS[this.entry.category];
  }

  get levelLabel(): string {
    return LEVEL_META[this.entry.level].label;
  }

  get maxLives(): number {
    return MAX_LIVES;
  }

  get mistakes(): number {
    return this.wrongLetters.length;
  }

  get lives(): number {
    return Math.max(0, MAX_LIVES - this.wrongLetters.length);
  }

  get hintsLeft(): number {
    return this._hintsLeft;
  }

  get hintsUsed(): number {
    return this.hinted.size;
  }

  get attempts(): number {
    return this.guessed.size;
  }

  get cells(): readonly LetterCell[] {
    return [...this.entry.word].map((char, index) => ({
      index,
      char,
      revealed: this.guessed.has(char),
      fromHint: this.hinted.has(char),
    }));
  }

  get hiddenLetters(): readonly string[] {
    const missing = new Set<string>();
    for (const char of this.entry.word) {
      if (!this.guessed.has(char)) missing.add(char);
    }
    return [...missing];
  }

  get status(): RoundStatus {
    if (this.hiddenLetters.length === 0) return 'won';
    if (this.lives <= 0) return 'lost';
    return 'playing';
  }

  get finished(): boolean {
    return this.status !== 'playing';
  }

  getCandidatePool(filter: EngineFilter = this.filter): readonly EnglishWordEntry[] {
    if (filter.mode === 'mistakes') {
      const set = new Set((filter.mistakeWords ?? []).map((w) => w.toUpperCase()));
      const matched = this.pool.filter((item) => set.has(item.word));
      if (matched.length > 0) return matched;
    }

    const filtered = this.pool.filter((item) => {
      const levelOk = filter.level === 'all' || item.level === filter.level;
      const catOk = filter.category === 'all' || item.category === filter.category;
      return levelOk && catOk;
    });
    if (filtered.length > 0) return filtered;

    const byLevel = this.pool.filter(
      (item) => filter.level === 'all' || item.level === filter.level,
    );
    return byLevel.length > 0 ? byLevel : this.pool;
  }

  letterState(raw: string): GuessState {
    const letter = normalizeLetter(raw);
    if (!letter || !this.guessed.has(letter)) return 'unused';
    if (this.hinted.has(letter)) return 'hint';
    return this.entry.word.includes(letter) ? 'hit' : 'miss';
  }

  guess(raw: string): GuessOutcome {
    const letter = normalizeLetter(raw);
    if (!letter || this.finished) {
      return {
        kind: 'ignored',
        letter,
        positions: [],
        lives: this.lives,
        won: this.status === 'won',
        lost: this.status === 'lost',
      };
    }

    if (this.guessed.has(letter)) {
      return {
        kind: 'repeat',
        letter,
        positions: [],
        lives: this.lives,
        won: this.status === 'won',
        lost: this.status === 'lost',
      };
    }

    this.guessed.add(letter);
    const positions: number[] = [];
    for (let i = 0; i < this.entry.word.length; i += 1) {
      if (this.entry.word[i] === letter) positions.push(i);
    }

    if (positions.length > 0) {
      return {
        kind: 'correct',
        letter,
        positions,
        lives: this.lives,
        won: this.status === 'won',
        lost: false,
      };
    }

    this.wrongLetters.push(letter);
    return {
      kind: 'wrong',
      letter,
      positions: [],
      lives: this.lives,
      won: false,
      lost: this.status === 'lost',
    };
  }

  useHint(): HintOutcome {
    if (this.finished) {
      return { kind: 'none', reason: 'finished', hintsLeft: this._hintsLeft };
    }
    if (this._hintsLeft <= 0) {
      return { kind: 'none', reason: 'exhausted', hintsLeft: 0 };
    }

    const hidden = this.hiddenLetters;
    if (hidden.length === 0) {
      return { kind: 'none', reason: 'finished', hintsLeft: this._hintsLeft };
    }

    const letter = hidden[0]!;
    this._hintsLeft -= 1;
    this.guessed.add(letter);
    this.hinted.add(letter);

    const positions: number[] = [];
    for (let i = 0; i < this.entry.word.length; i += 1) {
      if (this.entry.word[i] === letter) positions.push(i);
    }

    return {
      kind: 'revealed',
      letter,
      positions,
      hintsLeft: this._hintsLeft,
      won: this.status === 'won',
    };
  }

  nextWord(nextFilter?: Partial<EngineFilter>): EnglishWordEntry {
    if (nextFilter) {
      this.filter = {
        ...this.filter,
        ...nextFilter,
      };
    }
    this.guessed.clear();
    this.hinted.clear();
    this.wrongLetters = [];
    this._hintsLeft = this.resolveHintQuota();
    this.entry = this.pickEntry();
    this._round += 1;
    return this.entry;
  }

  private resolveHintQuota(): number {
    if (this.filter.level === 'all') return 2;
    return LEVEL_META[this.filter.level].hints;
  }

  private pickEntry(): EnglishWordEntry {
    const candidates = this.getCandidatePool();
    const fresh = candidates.filter((item) => !this.recentWords.includes(item.word));
    const list = fresh.length > 0 ? fresh : candidates;

    const rawIndex = Math.floor(this.rng() * list.length);
    const index = Math.max(0, Math.min(list.length - 1, Number.isFinite(rawIndex) ? rawIndex : 0));
    const picked = list[index]!;

    this.recentWords.push(picked.word);
    if (this.recentWords.length > Math.min(12, Math.max(1, candidates.length - 1))) {
      this.recentWords.shift();
    }
    return picked;
  }
}
