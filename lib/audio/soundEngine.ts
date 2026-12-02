import { readBrowserSnapshot, writeBrowserSnapshot } from "@/lib/storage/browserStore";

export const SOUND_PREFERENCE_KEY = "virtual-lab.sound-enabled";

export type LabSound = "pour" | "bubbles" | "electrical" | "biology" | "complete" | "error";

export function readSoundPreferenceSnapshot() {
  try {
    return readBrowserSnapshot(SOUND_PREFERENCE_KEY);
  } catch {
    return "";
  }
}

export function resolveSoundEnabled(snapshot: string, defaultEnabled = true) {
  if (snapshot === "enabled") return true;
  if (snapshot === "disabled") return false;
  return defaultEnabled;
}

export function persistSoundPreference(enabled: boolean) {
  try {
    writeBrowserSnapshot(SOUND_PREFERENCE_KEY, enabled ? "enabled" : "disabled");
    return true;
  } catch {
    return false;
  }
}

let audioContext: AudioContext | undefined;

export function playLabSound(sound: LabSound, enabled = true) {
  if (!enabled || typeof window === "undefined" || !window.AudioContext) return false;

  try {
    audioContext ??= new window.AudioContext();
    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => undefined);
    }

    const now = audioContext.currentTime;
    const tone = (
      frequency: number,
      offset: number,
      duration: number,
      volume = 0.035,
      waveform: OscillatorType = "sine",
      endFrequency?: number,
    ) => {
      const oscillator = audioContext?.createOscillator();
      const gain = audioContext?.createGain();
      if (!oscillator || !gain || !audioContext) return;

      const start = now + offset;
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.025, duration / 3));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.015);
    };

    switch (sound) {
      case "pour":
        tone(240, 0, 0.24, 0.022, "triangle", 150);
        tone(330, 0.08, 0.2, 0.012, "sine", 210);
        break;
      case "bubbles":
        tone(180, 0, 0.16, 0.025, "sine", 260);
        tone(250, 0.11, 0.19, 0.022, "sine", 360);
        tone(205, 0.23, 0.17, 0.018, "sine", 310);
        break;
      case "electrical":
        tone(720, 0, 0.065, 0.025, "triangle");
        tone(940, 0.055, 0.085, 0.022, "sine", 810);
        break;
      case "biology":
        tone(880, 0, 0.1, 0.018);
        tone(1175, 0.08, 0.14, 0.022);
        break;
      case "complete":
        tone(523, 0, 0.19, 0.027);
        tone(659, 0.13, 0.19, 0.027);
        tone(784, 0.26, 0.27, 0.03);
        break;
      case "error":
        tone(260, 0, 0.11, 0.019, "sine", 220);
        tone(220, 0.13, 0.12, 0.016, "sine", 185);
        break;
    }
    return true;
  } catch {
    return false;
  }
}
