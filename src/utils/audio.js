// Web Speech API 國語語音播報與 Web Audio API 音效合成

let isMuted = false;

export function setAudioMuted(muted) {
  isMuted = muted;
  if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getAudioMuted() {
  return isMuted;
}

/**
 * 封裝國語語音播報函式 (lang = 'zh-TW', rate = 0.85)
 */
export function speak(text, onEnd) {
  if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-TW';
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // 優先選擇台灣國語語音
    const voices = window.speechSynthesis.getVoices();
    const zhTwVoice =
      voices.find((v) => v.lang === 'zh-TW') ||
      voices.find((v) => v.lang.startsWith('zh'));
    if (zhTwVoice) {
      utterance.voice = zhTwVoice;
    }

    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    if (onEnd) onEnd();
  }
}

export function stopSpeak() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

// 共用 AudioContext
let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playNote(ctx, freq, startTime, duration, type = 'sine', gainVal = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * 播放系統回饋音效：'collect' | 'success' | 'error' | 'fanfare' | 'tick'
 */
export function playTone(kind) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  if (kind === 'collect') {
    playNote(ctx, 587.33, now, 0.1, 'triangle', 0.2); // D5
    playNote(ctx, 880.0, now + 0.07, 0.14, 'triangle', 0.2); // A5
  } else if (kind === 'success') {
    playNote(ctx, 523.25, now, 0.12, 'sine', 0.22); // C5
    playNote(ctx, 659.25, now + 0.1, 0.12, 'sine', 0.22); // E5
    playNote(ctx, 783.99, now + 0.2, 0.24, 'sine', 0.24); // G5
  } else if (kind === 'error') {
    playNote(ctx, 329.63, now, 0.18, 'sine', 0.16); // E4
    playNote(ctx, 261.63, now + 0.15, 0.25, 'sine', 0.16); // C4
  } else if (kind === 'fanfare') {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((n, idx) => {
      playNote(ctx, n, now + idx * 0.12, idx === 3 ? 0.45 : 0.15, 'triangle', 0.22);
    });
  } else if (kind === 'tick') {
    playNote(ctx, 660, now, 0.05, 'sine', 0.08);
  }
}
