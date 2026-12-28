import { readLocal, writeLocal } from "./storage";

const SOUND_ENABLED_KEY = "playbrainscape-sound-enabled";
let audioCtx: AudioContext | null = null;

export function isFeedbackSoundEnabled(): boolean {
  return readLocal(SOUND_ENABLED_KEY, false);
}

export function setFeedbackSoundsEnabled(enabled: boolean): void {
  writeLocal(SOUND_ENABLED_KEY, enabled);
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  try {
    audioCtx ??= new AudioContextClass();
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().catch((error: unknown) => {
        console.warn("Could not resume audio feedback.", error);
      });
    }
    return audioCtx;
  } catch (error) {
    console.warn("Could not initialize audio feedback.", error);
    return null;
  }
}

export function playFeedbackSound(type: "click" | "error" | "win", enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    if (type === "click" || type === "error") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (type === "click") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.linearRampToValueAtTime(130, now + 0.14);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      }
      return;
    }

    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const noteOsc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const startAt = now + index * 0.08;
      noteOsc.type = "sine";
      noteOsc.frequency.setValueAtTime(frequency, startAt);
      noteGain.gain.setValueAtTime(0.07, startAt);
      noteGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.25);
      noteOsc.connect(noteGain).connect(ctx.destination);
      noteOsc.start(startAt);
      noteOsc.stop(startAt + 0.26);
    });
  } catch (error) {
    console.warn("Could not play audio feedback.", error);
  }
}
