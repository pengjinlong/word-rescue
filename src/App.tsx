import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Compass,
  Flame,
  Lightbulb,
  RotateCcw,
  SkipForward,
  Turtle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALPHABET_LETTERS,
  EnglishHangmanEngine,
  type EngineFilter,
} from './core/engine';
import { playCue } from './core/sound';
import { isSpeechSupported, speakEnglish, type AccentId } from './core/speech';
import {
  loadProgress,
  recordRoundOutcome,
  saveProgress,
  type LearningProgress,
} from './core/storage';
import {
  CATEGORY_IDS,
  CATEGORY_LABELS,
  LEVEL_IDS,
  LEVEL_META,
  STUDY_MODE_IDS,
  STUDY_MODE_META,
  WORD_BANK,
  maskWordInExample,
  type CategoryId,
  type LevelId,
  type StudyModeId,
} from './data/words';
import { BalloonScene } from './components/BalloonScene';
import talk915Banner from './assets/talk915-banner.jpg';

export function App() {
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());
  const [mode, setMode] = useState<StudyModeId>('meaning');
  const [level, setLevel] = useState<LevelId | 'all'>('a2');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');

  const engineRef = useRef<EnglishHangmanEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new EnglishHangmanEngine({
      filter: {
        level: 'a2',
        category: 'all',
        mode: 'meaning',
        mistakeWords: progress.mistakeWords,
      },
    });
  }

  const [, setTick] = useState(0);
  const [boostPulse, setBoostPulse] = useState(0);
  const [feedback, setFeedback] = useState<{
    tone: 'neutral' | 'good' | 'warn';
    text: string;
  }>({
    tone: 'neutral',
    text: '输入 A-Z 字母或点击下方键盘，拼出完整英语单词',
  });
  const [revealMeaningInDictation, setRevealMeaningInDictation] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<'word' | 'slow' | 'example' | null>(null);

  const speechAvailable = useMemo(() => isSpeechSupported(), []);
  const engine = engineRef.current;
  const word = engine.currentWord;
  const finished = engine.finished;
  const won = engine.status === 'won';

  const persistProgress = useCallback((updater: (prev: LearningProgress) => LearningProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const triggerSpeak = useCallback(
    (
      text: string,
      rate = 1,
      accentOverride?: AccentId,
      target: 'word' | 'slow' | 'example' = 'word',
    ) => {
      void speakEnglish(text, {
        accent: accentOverride ?? progress.accent,
        rate,
        onStart: () => setSpeakingTarget(target),
        onEnd: () => setSpeakingTarget((curr) => (curr === target ? null : curr)),
      });
    },
    [progress.accent],
  );

  // 听音模式或新回合自动发音
  useEffect(() => {
    if (progress.autoSpeak && (mode === 'dictation' || engine.round > 1)) {
      const timer = window.setTimeout(() => {
        triggerSpeak(engine.answer, 0.92);
      }, 180);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [engine.round, engine.answer, mode, progress.autoSpeak, triggerSpeak]);

  const startNextRound = useCallback(
    (nextFilter?: Partial<EngineFilter>, customFeedback?: string) => {
      engine.nextWord({
        level,
        category,
        mode,
        mistakeWords: progress.mistakeWords,
        ...nextFilter,
      });
      setRevealMeaningInDictation(false);
      setFeedback({
        tone: 'neutral',
        text: customFeedback ?? '新单词已就绪，点击喇叭可随时重听发音',
      });
      setTick((n) => n + 1);
    },
    [engine, level, category, mode, progress.mistakeWords],
  );

  const handleModeChange = useCallback(
    (nextMode: StudyModeId) => {
      setMode(nextMode);
      const notice =
        nextMode === 'mistakes' && progress.mistakeWords.length === 0
          ? '错词本目前为空，已自动从常规词库抽词练习'
          : nextMode === 'dictation'
            ? '听音模式已开启，聆听发音并拼出单词'
            : `${STUDY_MODE_META[nextMode].label}已就绪`;
      startNextRound({ mode: nextMode }, notice);
    },
    [progress.mistakeWords.length, startNextRound],
  );

  const handleLevelChange = useCallback(
    (nextLevel: LevelId | 'all') => {
      setLevel(nextLevel);
      startNextRound({ level: nextLevel });
    },
    [startNextRound],
  );

  const handleCategoryChange = useCallback(
    (nextCategory: CategoryId | 'all') => {
      setCategory(nextCategory);
      startNextRound({ category: nextCategory });
    },
    [startNextRound],
  );

  const settleIfFinished = useCallback(
    (roundWon: boolean) => {
      persistProgress((prev) =>
        recordRoundOutcome(prev, engine.answer, roundWon, engine.mistakes > 0),
      );
      playCue(roundWon ? 'win' : 'lose', progress.soundEnabled);
      if (progress.autoSpeak) {
        window.setTimeout(() => {
          triggerSpeak(engine.answer, 0.9);
        }, 280);
      }
    },
    [engine, persistProgress, progress.soundEnabled, progress.autoSpeak, triggerSpeak],
  );

  const handleGuess = useCallback(
    (rawLetter: string) => {
      if (engine.finished) return;
      const result = engine.guess(rawLetter);
      if (result.kind === 'ignored' || result.kind === 'repeat') return;

      if (result.kind === 'correct') {
        setBoostPulse((n) => n + 1);
        if (result.won) {
          setFeedback({
            tone: 'good',
            text: `救援成功，完整单词是 ${engine.answer}`,
          });
          settleIfFinished(true);
        } else {
          playCue('hit', progress.soundEnabled);
          setFeedback({
            tone: 'good',
            text: `命中字母 ${result.letter}，热气球稳住高度`,
          });
        }
      } else if (result.kind === 'wrong') {
        if (result.lost) {
          setFeedback({
            tone: 'warn',
            text: `机会用尽，已自动将 ${engine.answer} 加入错词本`,
          });
          settleIfFinished(false);
        } else {
          playCue('miss', progress.soundEnabled);
          setFeedback({
            tone: 'warn',
            text: `不含字母 ${result.letter}，热气球下降一层`,
          });
        }
      }
      setTick((n) => n + 1);
    },
    [engine, progress.soundEnabled, settleIfFinished],
  );

  const handleHint = useCallback(() => {
    const outcome = engine.useHint();
    if (outcome.kind === 'none') {
      if (outcome.reason === 'exhausted') {
        setFeedback({ tone: 'warn', text: '本回合提示次数已用完' });
      }
      return;
    }

    if (outcome.won) {
      setFeedback({
        tone: 'good',
        text: `已揭开最后字母 ${outcome.letter}，单词完成`,
      });
      settleIfFinished(true);
    } else {
      playCue('hint', progress.soundEnabled);
      setFeedback({
        tone: 'neutral',
        text: `提示揭开字母 ${outcome.letter}，剩余 ${outcome.hintsLeft} 次提示`,
      });
    }
    setTick((n) => n + 1);
  }, [engine, progress.soundEnabled, settleIfFinished]);

  // 物理键盘快捷键支持
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'SELECT' || target.tagName === 'INPUT')) return;

      if (event.key === 'Enter' && engine.finished) {
        event.preventDefault();
        startNextRound();
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        triggerSpeak(engine.answer, 0.92);
        return;
      }

      if (event.key === '1' && !engine.finished) {
        event.preventDefault();
        handleHint();
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key) && !engine.finished) {
        event.preventDefault();
        handleGuess(event.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, handleGuess, handleHint, startNextRound, triggerSpeak]);

  const maskedExample = useMemo(
    () => maskWordInExample(word.example, word.word),
    [word.example, word.word],
  );

  const toggleSound = () => {
    persistProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const toggleAccent = () => {
    const nextAccent: AccentId = progress.accent === 'en-US' ? 'en-GB' : 'en-US';
    persistProgress((prev) => ({ ...prev, accent: nextAccent }));
    triggerSpeak(word.word, 0.92, nextAccent);
  };

  const resetProgress = () => {
    persistProgress((prev) => ({
      ...prev,
      wins: 0,
      losses: 0,
      streak: 0,
      bestStreak: 0,
      masteredWords: [],
      mistakeWords: [],
    }));
    setFeedback({ tone: 'neutral', text: '学习记录已重置，重新出发' });
  };

  const masteredRatio = Math.round((progress.masteredWords.length / WORD_BANK.length) * 100);

  return (
    <div className="app-page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Compass size={20} strokeWidth={2.2} />
          </span>
          <span className="brand-title">英语猜词救援</span>
        </div>

        <nav className="mode-tabs" role="tablist" aria-label="学习模式">
          {STUDY_MODE_IDS.map((id) => {
            const active = mode === id;
            const label =
              id === 'mistakes'
                ? `${STUDY_MODE_META[id].label} (${progress.mistakeWords.length})`
                : STUDY_MODE_META[id].label;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`mode-tab${active ? ' is-active' : ''}`}
                onClick={() => handleModeChange(id)}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="topbar-tools">
          <button
            type="button"
            className="tool-btn"
            onClick={toggleAccent}
            title="切换美式或英式发音"
          >
            <Volume2 size={16} />
            <span>{progress.accent === 'en-US' ? '美音' : '英音'}</span>
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={toggleSound}
            aria-label={progress.soundEnabled ? '关闭音效' : '开启音效'}
            title={progress.soundEnabled ? '关闭音效' : '开启音效'}
          >
            {progress.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{progress.soundEnabled ? '音效开' : '静音'}</span>
          </button>
        </div>
      </header>

      <main className="workspace">
        {/* 左侧：热气球救援舞台 + 词书筛选与学习进度 */}
        <aside className="stage-column">
          <section className="panel stage-panel">
            <BalloonScene
              mistakes={engine.mistakes}
              maxLives={engine.maxLives}
              status={engine.status}
              boostPulse={boostPulse}
            />

            <div className="lives-row" aria-label={`剩余 ${engine.lives} 次机会`}>
              <span className="muted-label">剩余机会</span>
              <div className="lives-pips">
                {Array.from({ length: engine.maxLives }, (_, idx) => (
                  <span
                    key={idx}
                    className={`life-pip${idx < engine.lives ? ' is-live' : ' is-lost'}`}
                  />
                ))}
              </div>
              <strong className="num-value">
                {engine.lives}/{engine.maxLives}
              </strong>
            </div>
          </section>

          <section className="panel control-panel">
            <div className="filter-group">
              <label htmlFor="level-select" className="muted-label">
                词库分级
              </label>
              <div className="segmented" id="level-select" role="radiogroup" aria-label="词库分级">
                <button
                  type="button"
                  role="radio"
                  aria-checked={level === 'all'}
                  className={`seg-item${level === 'all' ? ' is-active' : ''}`}
                  onClick={() => handleLevelChange('all')}
                >
                  全部
                </button>
                {LEVEL_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={level === id}
                    className={`seg-item${level === id ? ' is-active' : ''}`}
                    onClick={() => handleLevelChange(id)}
                  >
                    {LEVEL_META[id].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="category-select" className="muted-label">
                主题场景
              </label>
              <select
                id="category-select"
                className="select-input"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as CategoryId | 'all')}
              >
                <option value="all">全部主题 ({WORD_BANK.length} 词)</option>
                {CATEGORY_IDS.map((id) => (
                  <option key={id} value={id}>
                    {CATEGORY_LABELS[id]}
                  </option>
                ))}
              </select>
            </div>

            <div className="stats-strip">
              <div className="stat-cell">
                <span className="muted-label">
                  <Flame size={15} /> 连胜
                </span>
                <strong className="num-value">{progress.streak}</strong>
              </div>
              <div className="stat-cell">
                <span className="muted-label">
                  <BookMarked size={15} /> 已掌握
                </span>
                <strong className="num-value">
                  {progress.masteredWords.length}/{WORD_BANK.length}
                </strong>
              </div>
              <div className="stat-cell">
                <span className="muted-label">进度</span>
                <strong className="num-value">{masteredRatio}%</strong>
              </div>
            </div>

            {(progress.wins > 0 || progress.losses > 0) && (
              <button type="button" className="reset-link" onClick={resetProgress}>
                <RotateCcw size={14} />
                <span>重置学习进度</span>
              </button>
            )}
          </section>

          <a
            className="promo-banner"
            href="https://www.talk915.com/t/BRVjeyYF"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="说客英语外教 真人一对一全网最低价，点击前往了解"
          >
            <img
              src={talk915Banner}
              alt="说客英语外教 真人一对一全网最低价"
              className="promo-banner-img"
              loading="lazy"
            />
          </a>
        </aside>

        {/* 右侧：英语学习线索、单词槽位、交互键盘与结算解析 */}
        <section className="play-column">
          <div className="panel clue-panel">
            <div className="clue-header">
              <div className="clue-meta">
                <span>{engine.levelLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{engine.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{word.pos}</span>
              </div>

              <div className="audio-controls">
                <button
                  type="button"
                  className={`audio-btn${speakingTarget === 'word' ? ' is-speaking' : ''}`}
                  disabled={!speechAvailable}
                  onClick={() => triggerSpeak(word.word, 1, undefined, 'word')}
                  title="朗读单词（快捷键 Space）"
                >
                  <Volume2 size={16} />
                  <span>{speakingTarget === 'word' ? '朗读中...' : '朗读单词'}</span>
                </button>
                <button
                  type="button"
                  className={`audio-btn is-secondary${speakingTarget === 'slow' ? ' is-speaking' : ''}`}
                  disabled={!speechAvailable}
                  onClick={() => triggerSpeak(word.word, 0.68, undefined, 'slow')}
                  title="慢速跟读"
                >
                  <Turtle size={16} />
                  <span>{speakingTarget === 'slow' ? '慢速中...' : '慢速'}</span>
                </button>
              </div>
            </div>

            {/* 核心释义区：根据学习模式动态呈现 */}
            <div className="clue-body">
              {mode === 'dictation' && !finished && !revealMeaningInDictation ? (
                <div className="dictation-prompt">
                  <h1 className="clue-title">听读音拼写单词</h1>
                  <p className="clue-sub">
                    按空格键可反复听发音，需要时可查看中文提示。
                    <button
                      type="button"
                      className="inline-reveal"
                      onClick={() => setRevealMeaningInDictation(true)}
                    >
                      查看释义
                    </button>
                  </p>
                </div>
              ) : mode === 'context' && !finished ? (
                <div>
                  <h1 className="clue-title">{word.enHint}</h1>
                  <p className="clue-sub">
                    {word.phonetic} · 例句：{maskedExample}
                  </p>
                </div>
              ) : (
                <div>
                  <h1 className="clue-title">{word.meaning}</h1>
                  <p className="clue-sub">
                    {word.phonetic} · {word.enHint}
                  </p>
                </div>
              )}

              {mode !== 'context' && !finished && (
                <p className="example-line">例句：{maskedExample}</p>
              )}
            </div>

            {/* 单词字母槽位 */}
            <div className="word-slots" aria-label="目标单词拼写槽">
              {engine.cells.map((cell) => {
                const showChar = cell.revealed || finished;
                const missedReveal = !cell.revealed && finished;
                return (
                  <span
                    key={cell.index}
                    className={`letter-slot${cell.revealed ? ' is-revealed' : ''}${cell.fromHint ? ' is-hint' : ''}${missedReveal ? ' is-missed' : ''}`}
                  >
                    {showChar ? cell.char : ''}
                  </span>
                );
              })}
            </div>

            {/* 操作与实时提示栏 */}
            <div className="action-bar">
              <p className={`feedback-text is-${feedback.tone}`} aria-live="polite">
                {feedback.tone === 'good' && <CheckCircle2 size={16} />}
                {feedback.tone === 'warn' && <AlertCircle size={16} />}
                <span>{feedback.text}</span>
              </p>

              {!finished && (
                <div className="round-actions">
                  <button
                    type="button"
                    className="soft-btn"
                    disabled={engine.hintsLeft <= 0}
                    onClick={handleHint}
                    title="揭开一个未猜字母（快捷键 1）"
                  >
                    <Lightbulb size={15} />
                    <span>提示 ({engine.hintsLeft})</span>
                  </button>
                  <button
                    type="button"
                    className="soft-btn"
                    onClick={() => startNextRound(undefined, '已切换新单词')}
                  >
                    <SkipForward size={15} />
                    <span>换一词</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 结算复盘卡（答完后直接在下方展开，方便读完整例句和发音） */}
          {finished ? (
            <div className={`panel review-panel is-${won ? 'win' : 'lose'}`}>
              <div className="review-head">
                <div>
                  <h2 className="review-word">
                    {word.word} <span className="review-phonetic">{word.phonetic}</span>
                  </h2>
                  <p className="review-meaning">
                    {word.pos} {word.meaning}
                  </p>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => startNextRound()}
                  autoFocus
                >
                  <span>下一单词</span>
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="review-example">
                <div className="review-example-row">
                  <p className="review-en">{word.example}</p>
                  <button
                    type="button"
                    className={`audio-btn is-secondary${speakingTarget === 'example' ? ' is-speaking' : ''}`}
                    disabled={!speechAvailable}
                    onClick={() => triggerSpeak(word.example, 0.95, undefined, 'example')}
                  >
                    <Volume2 size={15} />
                    <span>{speakingTarget === 'example' ? '朗读中...' : '听例句'}</span>
                  </button>
                </div>
                <p className="review-cn">{word.exampleCn}</p>
              </div>
            </div>
          ) : (
            <div className="panel keyboard-panel">
              <div className="keyboard-grid" role="group" aria-label="英文字母键盘">
                {ALPHABET_LETTERS.map((letter) => {
                  const state = engine.letterState(letter);
                  return (
                    <button
                      key={letter}
                      type="button"
                      className={`key-btn is-${state}`}
                      disabled={state !== 'unused'}
                      onClick={() => handleGuess(letter)}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
              <p className="shortcut-hint">
                键盘快捷键：A-Z 猜字母 · Space 重听发音 · 1 使用提示 · Enter 下一词
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
