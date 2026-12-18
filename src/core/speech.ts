export type AccentId = 'en-US' | 'en-GB';

export interface SpeakOptions {
  accent?: AccentId;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface SpeakResult {
  readonly ok: boolean;
  readonly engine: 'audio' | 'tts' | 'none';
}

let activeAudio: HTMLAudioElement | null = null;
let ttsTimer: number | null = null;

export function isSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof Audio !== 'undefined' || 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio = null;
  }
  if (ttsTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(ttsTimer);
    ttsTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancellation errors
    }
  }
}

function buildOnlineAudioUrl(text: string, accent: AccentId): string {
  // type=1 英音, type=2 美音
  const type = accent === 'en-GB' ? 1 : 2;
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text.trim())}&type=${type}`;
}

function playOnlineAudio(
  text: string,
  accent: AccentId,
  rate: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined') {
      resolve(false);
      return;
    }

    const audio = new Audio(buildOnlineAudioUrl(text, accent));
    audio.preload = 'auto';
    audio.playbackRate = Math.min(1.5, Math.max(0.5, rate));
    activeAudio = audio;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        activeAudio = null;
      }
      onEnd?.();
      resolve(ok);
    };

    const timeoutId = window.setTimeout(() => {
      if (!settled && audio.readyState < 2) {
        audio.pause();
        finish(false);
      }
    }, 3500);

    audio.onplaying = () => {
      window.clearTimeout(timeoutId);
      onStart?.();
    };
    audio.onended = () => {
      window.clearTimeout(timeoutId);
      finish(true);
    };
    audio.onerror = () => {
      window.clearTimeout(timeoutId);
      finish(false);
    };

    audio
      .play()
      .then(() => {
        window.clearTimeout(timeoutId);
        onStart?.();
      })
      .catch(() => {
        window.clearTimeout(timeoutId);
        finish(false);
      });
  });
}

function playBrowserTts(
  text: string,
  accent: AccentId,
  rate: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      const runSpeak = () => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = accent;
        utterance.rate = Math.min(1.5, Math.max(0.5, rate));
        utterance.pitch = 1;

        const voices = synth.getVoices();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        let started = false;
        const guard = window.setTimeout(() => {
          if (!started) {
            onEnd?.();
            resolve(false);
          }
        }, 1800);

        utterance.onstart = () => {
          started = true;
          window.clearTimeout(guard);
          onStart?.();
        };
        utterance.onend = () => {
          window.clearTimeout(guard);
          onEnd?.();
          resolve(true);
        };
        utterance.onerror = () => {
          window.clearTimeout(guard);
          onEnd?.();
          resolve(false);
        };

        synth.speak(utterance);
      };

      // 修复 Chromium 中 cancel() 后立即 speak() 吞音的已知问题
      if (synth.speaking || synth.pending) {
        synth.cancel();
        ttsTimer = window.setTimeout(() => {
          ttsTimer = null;
          runSpeak();
        }, 60);
      } else {
        runSpeak();
      }
    } catch {
      onEnd?.();
      resolve(false);
    }
  });
}

export async function speakEnglish(text: string, options?: SpeakOptions): Promise<SpeakResult> {
  const clean = text.trim();
  if (!clean || !isSpeechSupported()) {
    return { ok: false, engine: 'none' };
  }

  stopSpeaking();
  const accent = options?.accent ?? 'en-US';
  const rate = options?.rate ?? 1;

  const onlineOk = await playOnlineAudio(clean, accent, rate, options?.onStart, options?.onEnd);
  if (onlineOk) {
    return { ok: true, engine: 'audio' };
  }

  const ttsOk = await playBrowserTts(clean, accent, rate, options?.onStart, options?.onEnd);
  if (ttsOk) {
    return { ok: true, engine: 'tts' };
  }

  return { ok: false, engine: 'none' };
}
