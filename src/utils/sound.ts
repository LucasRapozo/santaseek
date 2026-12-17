import type { MapEventKind } from "../../shared/types";
import { musicPlayer } from "./music";

const MUTE_STORAGE_KEY = "santaseek_muted";

const SFX_PATHS = {
  HO_HO_HO: "/audio/sfx/ho-ho-ho.mp3",
  BLIZZARD_WIND: "/audio/sfx/blizzard-wind.mp3",
  SCENE_SWITCH: "/audio/sfx/scene-switch.mp3",
  SEEK_HIT: "/audio/sfx/seek-hit.mp3",
  LIFE_LOST: "/audio/sfx/life-lost.mp3",
  LIFE_GAIN: "/audio/sfx/life-gain.mp3",
  PODIUM_FANFARE: "/audio/easter-eggs/podium-fanfare.mp3",
  MARIAH_DEFROST: "/audio/easter-eggs/mariah.mp3",
  TETEU_DEFROST: "/audio/easter-eggs/mc-teteu.mp3",
  SLEIGH_BELLS: "/audio/easter-eggs/sleigh-bells.mp3",
  CHIMNEY_FALL: "/audio/easter-eggs/chimney-fall.mp3",
  TRAIN_WHISTLE: "/audio/easter-eggs/train-whistle.mp3",
  HOME_ALONE: "/audio/easter-eggs/home-alone.mp3",
  GRINCH_GIGGLE: "/audio/easter-eggs/grinch-giggle.mp3",
} as const;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private failedSfxUrls = new Set<string>();
  private audioBufferCache = new Map<string, Promise<AudioBuffer>>();

  constructor() {
    this.muted = this.readStoredMute();
  }

  private readStoredMute(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        now + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playSfxFileWithFallback(
    src: string,
    volume: number,
    fallback: () => void,
    options?: { maxDurationMs?: number; fadeOutMs?: number }
  ): void {
    if (this.muted) return;

    if (
      typeof window === "undefined" ||
      typeof Audio === "undefined" ||
      this.failedSfxUrls.has(src)
    ) {
      fallback();
      return;
    }

    const audio = new Audio();
    audio.preload = "none";
    audio.volume = Math.min(1, Math.max(0, volume));
    audio.src = src;

    let settled = false;
    let fadeTimer: number | null = null;
    let stopTimer: number | null = null;

    const cleanupTimers = () => {
      if (fadeTimer !== null) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
      }
      if (stopTimer !== null) {
        window.clearTimeout(stopTimer);
        stopTimer = null;
      }
    };

    const triggerFallback = () => {
      if (settled) return;
      settled = true;
      cleanupTimers();
      this.failedSfxUrls.add(src);
      fallback();
    };

    audio.addEventListener("error", triggerFallback, { once: true });

    void audio
      .play()
      .then(() => {
        if (settled) return;
        if (options?.maxDurationMs) {
          const maxMs = options.maxDurationMs;
          const fadeMs = Math.min(maxMs, options.fadeOutMs ?? 600);
          const fadeStartDelay = Math.max(0, maxMs - fadeMs);

          stopTimer = window.setTimeout(() => {
            const startVol = audio.volume;
            const steps = 12;
            let step = 0;
            fadeTimer = window.setInterval(() => {
              step += 1;
              const ratio = Math.max(0, 1 - step / steps);
              audio.volume = startVol * ratio;
              if (step >= steps) {
                cleanupTimers();
                audio.pause();
                audio.currentTime = 0;
              }
            }, Math.max(20, Math.round(fadeMs / steps)));
          }, fadeStartDelay);
        }
      })
      .catch((err) => {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError") {
          cleanupTimers();
          return;
        }
        triggerFallback();
      });
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors.
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playPlace(): void {
    this.playTone(520, 660, 0.075, "sine", 0.08);
  }

  playConfirm(): void {
    this.playTone(523.25, 523.25, 0.1, "triangle", 0.1, 0);
    this.playTone(783.99, 783.99, 0.16, "triangle", 0.11, 0.08);
  }

  playHit(): void {
    this.playSfxFileWithFallback(SFX_PATHS.SEEK_HIT, 0.65, () => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone(freq, freq, 0.18, "triangle", 0.12, idx * 0.055);
      });
      this.playTone(1318.5, 1318.5, 0.22, "sine", 0.08, 0.16);
      this.playTone(1567.98, 1567.98, 0.24, "sine", 0.075, 0.21);
    });
  }

  playMiss(subtle = false): void {
    this.playTone(190, 115, 0.14, "triangle", subtle ? 0.045 : 0.11);
  }

  playLifeLost(subtle = false): void {
    this.playSfxFileWithFallback(
      SFX_PATHS.LIFE_LOST,
      subtle ? 0.32 : 0.65,
      () => {
        const gainScale = subtle ? 0.45 : 1;
        this.playTone(260, 92, 0.19, "sawtooth", 0.095 * gainScale, 0);
        this.playTone(125, 48, 0.21, "triangle", 0.14 * gainScale, 0.015);
      }
    );
  }

  playTick(): void {
    this.playTone(880, 880, 0.035, "sine", 0.05);
  }

  playPhaseStart(): void {
    const chord = [261.63, 329.63, 392.0, 493.88];
    chord.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.24, "sine", 0.06, idx * 0.03);
    });
  }

  playSceneSwitch(): void {
    this.playSfxFileWithFallback(SFX_PATHS.SCENE_SWITCH, 0.6, () => {
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft airy whoosh + sparkling crystal bell
      const dur = 0.36;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(600, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + dur);
      filter.Q.setValueAtTime(2.6, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + dur + 0.02);

      this.playTone(1318.5, 1318.5, 0.22, "sine", 0.085, 0.06);
      this.playTone(1975.5, 1975.5, 0.26, "sine", 0.065, 0.13);
    });
  }

  playRoundEnd(): void {
    const fanfare = [392.0, 523.25, 659.25, 783.99];
    fanfare.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.22, "triangle", 0.1, idx * 0.08);
    });
  }

  playLifeRecovered(): void {
    this.playSfxFileWithFallback(SFX_PATHS.LIFE_GAIN, 0.7, () => {
      const fanfare = [659.25, 783.99, 1318.5, 1046.5, 1174.66, 1567.98];
      fanfare.forEach((freq, idx) => {
        this.playTone(freq, freq, 0.11, "triangle", 0.1, idx * 0.055);
        this.playTone(freq, freq, 0.11, "sine", 0.055, idx * 0.055);
      });
    });
  }

  playBlackoutStart(): void {
    this.playTone(220, 92, 0.45, "sine", 0.1, 0);
    this.playTone(165, 74, 0.5, "triangle", 0.07, 0.06);
  }

  playDrumroll(durationSec = 1.2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const totalHits = Math.max(8, Math.round(durationSec * 15));
    const noiseLen = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    let cursor = 0;
    for (let i = 0; i < totalHits; i++) {
      const progress = i / Math.max(1, totalHits - 1);
      const step = (durationSec / totalHits) * (1.2 - 0.42 * progress);
      const start = ctx.currentTime + cursor;
      cursor += step;

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100 + progress * 450, start);
      filter.Q.setValueAtTime(1.8, start);

      const hitVol = 0.028 + 0.075 * progress;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(hitVol, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(start);
      src.stop(start + 0.055);

      if (i % 2 === 0) {
        this.playTone(110, 82, 0.06, "triangle", 0.03 + 0.04 * progress, cursor);
      }
    }
  }

  playPodiumStep(rank: 2 | 3): void {
    const chord =
      rank === 3
        ? [261.63, 329.63, 392.0, 523.25]
        : [293.66, 369.99, 440.0, 587.33];
    chord.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.24, "triangle", 0.1, idx * 0.045);
      this.playTone(freq * 2, freq * 2, 0.2, "sine", 0.045, idx * 0.045);
    });
  }

  playPodiumFanfare(): void {
    musicPlayer.duckMusic(4200);
    this.playSfxFileWithFallback(SFX_PATHS.PODIUM_FANFARE, 0.72, () => {
      const notes = [
        { freq: 392.0, delay: 0, dur: 0.14 },
        { freq: 523.25, delay: 0.12, dur: 0.14 },
        { freq: 659.25, delay: 0.24, dur: 0.16 },
        { freq: 783.99, delay: 0.38, dur: 0.24 },
        { freq: 659.25, delay: 0.6, dur: 0.14 },
        { freq: 783.99, delay: 0.72, dur: 0.14 },
        { freq: 1046.5, delay: 0.86, dur: 0.75 },
      ];
      for (const n of notes) {
        this.playTone(n.freq, n.freq, n.dur, "triangle", 0.13, n.delay);
        this.playTone(n.freq, n.freq, n.dur, "sine", 0.06, n.delay);
      }
      // Sparkling victory bells
      this.playTone(1318.5, 1318.5, 0.65, "sine", 0.065, 0.88);
      this.playTone(1567.98, 1567.98, 0.7, "sine", 0.06, 0.92);
      this.playTone(2093.0, 2093.0, 0.85, "sine", 0.05, 0.98);
    });
  }

  private loadDecodedBuffer(
    ctx: AudioContext,
    url: string
  ): Promise<AudioBuffer> {
    const existing = this.audioBufferCache.get(url);
    if (existing) return existing;

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .catch((err) => {
        this.audioBufferCache.delete(url);
        throw err;
      });

    this.audioBufferCache.set(url, promise);
    return promise;
  }

  /**
   * Decodes and plays a short meme audio clip routed through a progressive
   * ice-block / deep-well DSP chain (sweeping lowpass + bandpass cavern delay)
   * while softly ducking the background soundtrack.
   */
  playDefrostingMemeAudio(url: string, maxDurationMs = 5500): void {
    if (this.muted || typeof window === "undefined") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    void this.loadDecodedBuffer(ctx, url)
      .then((buffer) => {
        if (this.muted) return;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }

        const playDur = Math.min(maxDurationMs / 1000, buffer.duration);
        if (playDur <= 0.1) return;

        musicPlayer.duckMusic(Math.round(playDur * 1000) + 300);

        const start = ctx.currentTime + 0.02;
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const iceLowpass = ctx.createBiquadFilter();
        iceLowpass.type = "lowpass";
        iceLowpass.Q.setValueAtTime(2.0, start);
        iceLowpass.frequency.setValueAtTime(360, start);
        iceLowpass.frequency.exponentialRampToValueAtTime(650, start + playDur);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.0001, start);
        masterGain.gain.linearRampToValueAtTime(0.85, start + 0.15);
        const fadeOutStart = Math.max(start + 0.16, start + playDur - 0.35);
        masterGain.gain.setValueAtTime(0.85, fadeOutStart);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, start + playDur);

        // Deep-well / ice-cavern echo parallel branch
        const delay = ctx.createDelay(0.5);
        delay.delayTime.setValueAtTime(0.095, start);

        const wellBandpass = ctx.createBiquadFilter();
        wellBandpass.type = "bandpass";
        wellBandpass.frequency.setValueAtTime(550, start);
        wellBandpass.Q.setValueAtTime(1.6, start);

        const feedbackGain = ctx.createGain();
        feedbackGain.gain.setValueAtTime(0.34, start);

        const wetGain = ctx.createGain();
        wetGain.gain.setValueAtTime(0.45, start);

        source.connect(iceLowpass);
        iceLowpass.connect(masterGain);

        iceLowpass.connect(delay);
        delay.connect(wellBandpass);
        wellBandpass.connect(feedbackGain);
        feedbackGain.connect(delay);
        wellBandpass.connect(wetGain);
        wetGain.connect(masterGain);

        masterGain.connect(ctx.destination);
        source.start(start, 0, playDur);
      })
      .catch(() => {
        // Ignore decode errors so event visuals still run cleanly.
      });
  }

  private playSleighBells(): void {
    this.playSfxFileWithFallback(SFX_PATHS.SLEIGH_BELLS, 0.55, () => {
      const bellFreqs = [2093, 2637, 2349, 2637, 3136, 2637, 2093, 2637];
      bellFreqs.forEach((f, idx) => {
        this.playTone(f, f * 1.01, 0.12, "sine", 0.045, idx * 0.14);
      });
      this.playTone(523.25, 659.25, 0.45, "triangle", 0.055, 0.05);
    });
  }

  private playChimneyFall(): void {
    this.playSfxFileWithFallback(SFX_PATHS.CHIMNEY_FALL, 0.62, () => {
      // Falling whistle + chimney thud + sizzling fire extinguish + quick pattering steps
      this.playTone(620, 140, 0.36, "sine", 0.08, 0);
      this.playTone(130, 52, 0.18, "triangle", 0.14, 0.34);

      const ctx = this.ensureContext();
      if (ctx) {
        const dur = 0.65;
        const start = ctx.currentTime + 0.36;
        const size = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, size, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < size; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(1600, start);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.095, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(start);
        noise.stop(start + dur + 0.02);
      }

      for (let i = 0; i < 6; i++) {
        this.playTone(210 - (i % 2) * 35, 110, 0.06, "triangle", 0.055, 0.95 + i * 0.12);
      }
    });
  }

  private playIceCrack(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const offsets = [0, 0.09, 0.22];
    for (const off of offsets) {
      const start = ctx.currentTime + off;
      const size = Math.floor(ctx.sampleRate * 0.07);
      const buf = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.25));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2800, start);
      filter.Q.setValueAtTime(2.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.065);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(start);
      noise.stop(start + 0.075);
    }
  }

  private playTrainWhistle(): void {
    this.playSfxFileWithFallback(SFX_PATHS.TRAIN_WHISTLE, 0.62, () => {
      const puffs = [0, 0.42];
      puffs.forEach((delay, idx) => {
        const dur = idx === 0 ? 0.3 : 0.72;
        this.playTone(587.33, 582, dur, "triangle", 0.075, delay);
        this.playTone(739.99, 734, dur, "triangle", 0.055, delay);
        this.playTone(880, 872, dur, "sine", 0.035, delay);
      });
    });
  }

  private playHomeAloneSurprise(): void {
    this.playSfxFileWithFallback(SFX_PATHS.HOME_ALONE, 0.6, () => {
      this.playTone(440, 880, 0.14, "triangle", 0.09, 0);
      this.playTone(880, 1174.66, 0.22, "sine", 0.085, 0.1);
      this.playTone(987.77, 783.99, 0.18, "triangle", 0.07, 0.26);
    });
  }

  private playGrinchGiggle(): void {
    this.playSfxFileWithFallback(SFX_PATHS.GRINCH_GIGGLE, 0.6, () => {
      // Sneaky tiptoe pizzicato notes + mischievous chuckle
      const tiptoe = [196, 207.65, 220, 233.08];
      tiptoe.forEach((freq, idx) => {
        this.playTone(freq, freq * 0.96, 0.08, "triangle", 0.07, idx * 0.18);
      });
      const chuckle = [392, 349.23, 329.63, 293.66];
      chuckle.forEach((freq, idx) => {
        this.playTone(freq, freq * 0.9, 0.09, "sawtooth", 0.04, 1.05 + idx * 0.13);
      });
    });
  }

  private playTruckChime(): void {
    this.playTone(440, 440, 0.22, "triangle", 0.055, 0);
    this.playTone(554.37, 554.37, 0.34, "triangle", 0.06, 0.14);
    this.playTone(659.25, 659.25, 0.4, "sine", 0.045, 0.28);
  }

  private playPolarBearWave(): void {
    this.playTone(523.25, 523.25, 0.16, "sine", 0.06, 0);
    this.playTone(659.25, 659.25, 0.18, "sine", 0.06, 0.11);
    this.playTone(783.99, 783.99, 0.24, "sine", 0.055, 0.22);
  }

  private playSpeechPop(): void {
    this.playTone(380, 720, 0.08, "sine", 0.06, 0);
  }

  private playFilteredNoiseBurst(
    filterType: BiquadFilterType,
    frequency: number,
    q: number,
    durationSec: number,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const size = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, start);
    filter.Q.setValueAtTime(q, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, volume), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(start);
    noise.stop(start + durationSec + 0.02);
  }

  private playBlackoutFireworks(): void {
    const bursts = [0, 0.78, 1.56];
    bursts.forEach((base, idx) => {
      // Rising whistle followed by crackle burst & sparkle glints
      this.playTone(420 + idx * 45, 1480, 0.2, "sine", 0.032, base);
      this.playFilteredNoiseBurst(
        "bandpass",
        1050 + idx * 140,
        1.2,
        0.3,
        0.13,
        base + 0.19
      );
      this.playTone(130, 48, 0.14, "triangle", 0.085, base + 0.19);
      [1950, 2420, 2890].forEach((freq, glintIdx) => {
        this.playTone(
          freq,
          freq * 0.94,
          0.09,
          "sine",
          0.028,
          base + 0.23 + glintIdx * 0.055
        );
      });
    });
  }

  private playBlackoutLightsParty(): void {
    this.playFilteredNoiseBurst("highpass", 2600, 1.0, 0.075, 0.08, 0);
    const notes = [
      523.25, 659.25, 783.99, 1046.5, 880, 1174.66, 1318.5, 1046.5, 1318.5,
      1567.98,
    ];
    notes.forEach((freq, idx) => {
      const delay = 0.06 + idx * 0.09;
      this.playTone(freq, freq, 0.13, "triangle", 0.05, delay);
      this.playTone(freq * 2, freq * 2, 0.1, "sine", 0.025, delay);
    });
  }

  private playBlackoutShootingStars(): void {
    const waveA = [1046.5, 1318.5, 1567.98, 1975.53, 2349.32, 2637.02];
    waveA.forEach((freq, idx) => {
      const delay = idx * 0.095;
      this.playTone(freq, freq * 1.01, 0.34, "sine", 0.045, delay);
      this.playTone(freq * 0.5, freq * 0.5, 0.26, "triangle", 0.025, delay);
    });
    const waveB = [1174.66, 1479.98, 1760, 2217.46, 2637.02];
    waveB.forEach((freq, idx) => {
      this.playTone(freq, freq * 1.01, 0.34, "sine", 0.038, 0.9 + idx * 0.1);
    });
  }

  private playBlackoutGlowingEyes(): void {
    // Soft curious owl coo + subtle double blink plinks in the dark
    this.playTone(466.16, 392.0, 0.22, "sine", 0.055, 0.05);
    this.playTone(440.0, 349.23, 0.28, "sine", 0.05, 0.36);
    this.playTone(987.77, 783.99, 0.07, "sine", 0.035, 1.32);
    this.playTone(987.77, 783.99, 0.07, "sine", 0.032, 2.62);
  }

  private playBlackoutFireflies(): void {
    const shimmer = [880, 1174.66, 1318.5, 1760, 1567.98, 2093, 1396.91, 1975.53];
    shimmer.forEach((freq, idx) => {
      this.playTone(freq, freq * 1.02, 0.28, "sine", 0.035, idx * 0.24);
    });
  }

  playMapEventSfx(kind: MapEventKind): void {
    switch (kind) {
      case "santa_sleigh":
        this.playSleighBells();
        break;
      case "santa_chimney":
        this.playChimneyFall();
        break;
      case "frozen_mariah":
        this.playIceCrack();
        this.playDefrostingMemeAudio(SFX_PATHS.MARIAH_DEFROST, 5400);
        break;
      case "frozen_teteu":
        this.playIceCrack();
        this.playDefrostingMemeAudio(SFX_PATHS.TETEU_DEFROST, 5200);
        break;
      case "holiday_truck":
        this.playTruckChime();
        break;
      case "polar_bear":
        this.playPolarBearWave();
        break;
      case "home_alone":
        this.playHomeAloneSurprise();
        break;
      case "grinch_steal":
        this.playGrinchGiggle();
        break;
      case "train_steam":
        this.playTrainWhistle();
        break;
      case "decoy_speech":
        this.playSpeechPop();
        break;
      case "blackout_fireworks":
        this.playBlackoutFireworks();
        break;
      case "blackout_lights_party":
        this.playBlackoutLightsParty();
        break;
      case "blackout_shooting_stars":
        this.playBlackoutShootingStars();
        break;
      case "blackout_glowing_eyes":
        this.playBlackoutGlowingEyes();
        break;
      case "blackout_fireflies":
        this.playBlackoutFireflies();
        break;
      default:
        break;
    }
  }

  playSantaLaugh(): void {
    this.playSfxFileWithFallback(SFX_PATHS.HO_HO_HO, 0.65, () => {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const syllables = [
        { delay: 0, startFreq: 148, endFreq: 118, dur: 0.19 },
        { delay: 0.23, startFreq: 138, endFreq: 108, dur: 0.19 },
        { delay: 0.46, startFreq: 130, endFreq: 92, dur: 0.28 },
      ];

      for (const s of syllables) {
        const start = ctx.currentTime + s.delay;
        const osc = ctx.createOscillator();
        const subOsc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(s.startFreq, start);
        osc.frequency.exponentialRampToValueAtTime(s.endFreq, start + s.dur);

        subOsc.type = "triangle";
        subOsc.frequency.setValueAtTime(s.startFreq * 0.5, start);
        subOsc.frequency.exponentialRampToValueAtTime(
          s.endFreq * 0.5,
          start + s.dur
        );

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(620, start);
        filter.Q.setValueAtTime(3.2, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + s.dur);

        osc.connect(filter);
        subOsc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        subOsc.start(start);
        osc.stop(start + s.dur + 0.02);
        subOsc.stop(start + s.dur + 0.02);
      }
    });
  }

  playBlizzard(): void {
    this.playSfxFileWithFallback(
      SFX_PATHS.BLIZZARD_WIND,
      0.55,
      () => {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // 5s howling blizzard wind synthesis with dual sweeping bandpass filters
        const dur = 5.0;
        const now = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * dur);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noiseA = ctx.createBufferSource();
        noiseA.buffer = buffer;
        const noiseB = ctx.createBufferSource();
        noiseB.buffer = buffer;

        const lowWind = ctx.createBiquadFilter();
        lowWind.type = "bandpass";
        lowWind.Q.setValueAtTime(3.5, now);
        lowWind.frequency.setValueAtTime(280, now);
        lowWind.frequency.linearRampToValueAtTime(640, now + 1.1);
        lowWind.frequency.linearRampToValueAtTime(340, now + 2.4);
        lowWind.frequency.linearRampToValueAtTime(760, now + 3.6);
        lowWind.frequency.linearRampToValueAtTime(260, now + dur);

        const howlWind = ctx.createBiquadFilter();
        howlWind.type = "bandpass";
        howlWind.Q.setValueAtTime(7.5, now);
        howlWind.frequency.setValueAtTime(520, now);
        howlWind.frequency.exponentialRampToValueAtTime(1180, now + 1.35);
        howlWind.frequency.exponentialRampToValueAtTime(540, now + 2.75);
        howlWind.frequency.exponentialRampToValueAtTime(1060, now + 3.85);
        howlWind.frequency.exponentialRampToValueAtTime(410, now + dur);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.14, now + 0.35);
        masterGain.gain.setValueAtTime(0.13, now + 3.9);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        const howlGain = ctx.createGain();
        howlGain.gain.setValueAtTime(0.42, now);

        noiseA.connect(lowWind);
        lowWind.connect(masterGain);
        noiseB.connect(howlWind);
        howlWind.connect(howlGain);
        howlGain.connect(masterGain);
        masterGain.connect(ctx.destination);

        noiseA.start(now);
        noiseB.start(now);
        noiseA.stop(now + dur + 0.03);
        noiseB.stop(now + dur + 0.03);
      },
      { maxDurationMs: 5000, fadeOutMs: 900 }
    );
  }
}

export const soundEngine = new SoundEngine();
