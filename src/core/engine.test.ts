import { describe, expect, it } from 'vitest';
import { EnglishHangmanEngine, MAX_LIVES } from './engine';
import { maskWordInExample, WORD_BANK } from '../data/words';
import { DEFAULT_PROGRESS, recordRoundOutcome } from './storage';

describe('EnglishHangmanEngine', () => {
  it('wins when all letters of the target word are guessed', () => {
    const engine = new EnglishHangmanEngine({
      pool: [WORD_BANK[0]!], // HABIT
      rng: () => 0,
    });

    expect(engine.answer).toBe('HABIT');
    expect(engine.lives).toBe(MAX_LIVES);

    for (const ch of ['h', 'a', 'b', 'i']) {
      const res = engine.guess(ch);
      expect(res.kind).toBe('correct');
      expect(res.won).toBe(false);
    }

    const finalRes = engine.guess('t');
    expect(finalRes.kind).toBe('correct');
    expect(finalRes.won).toBe(true);
    expect(engine.status).toBe('won');
  });

  it('loses after MAX_LIVES wrong guesses and ignores repeated guesses', () => {
    const engine = new EnglishHangmanEngine({
      pool: [WORD_BANK[0]!], // HABIT
      rng: () => 0,
    });

    const firstMiss = engine.guess('z');
    expect(firstMiss.kind).toBe('wrong');
    expect(engine.lives).toBe(MAX_LIVES - 1);

    const repeatMiss = engine.guess('Z');
    expect(repeatMiss.kind).toBe('repeat');
    expect(engine.lives).toBe(MAX_LIVES - 1);

    for (const ch of ['q', 'w', 'e', 'r', 'y']) {
      engine.guess(ch);
    }
    expect(engine.lives).toBe(0);
    expect(engine.status).toBe('lost');
  });

  it('reveals hidden letters using hint and tracks remaining hints', () => {
    const engine = new EnglishHangmanEngine({
      filter: { level: 'a2' },
      pool: [WORD_BANK[0]!], // HABIT
      rng: () => 0,
    });

    const initialHints = engine.hintsLeft;
    const outcome = engine.useHint();
    expect(outcome.kind).toBe('revealed');
    if (outcome.kind === 'revealed') {
      expect(outcome.letter).toBe('H');
      expect(engine.letterState('H')).toBe('hint');
      expect(engine.hintsLeft).toBe(initialHints - 1);
    }
  });

  it('masks target word in example sentence', () => {
    const masked = maskWordInExample(
      'Reading before sleep is a healthy daily habit.',
      'HABIT',
    );
    expect(masked).toBe('Reading before sleep is a healthy daily _____.');
  });

  it('records mistakes and removes word when mastered cleanly', () => {
    const afterLoss = recordRoundOutcome(DEFAULT_PROGRESS, 'HABIT', false, true);
    expect(afterLoss.mistakeWords).toContain('HABIT');
    expect(afterLoss.streak).toBe(0);

    const afterCleanWin = recordRoundOutcome(afterLoss, 'HABIT', true, false);
    expect(afterCleanWin.mistakeWords).not.toContain('HABIT');
    expect(afterCleanWin.masteredWords).toContain('HABIT');
    expect(afterCleanWin.streak).toBe(1);
  });
});
