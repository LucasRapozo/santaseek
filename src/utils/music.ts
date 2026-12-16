export interface MusicTrack {
  id: string;
  src: string;
  title: {
    pt: string;
    en: string;
  };
  tempoMs: number;
  melody: number[];
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "jingle-bells-cozy",
    src: "/audio/jingle-bells-cozy.mp3",
    title: {
      pt: "Jingle Bells (Aconchegante)",
      en: "Jingle Bells (Cozy)",
    },
    tempoMs: 280,
    melody: [
      329.63, 329.63, 329.63, 0,
      329.63, 329.63, 329.63, 0,
      329.63, 392.0, 261.63, 293.66, 329.63, 0, 0, 0,
      349.23, 349.23, 349.23, 349.23,
      349.23, 329.63, 329.63, 329.63,
      329.63, 293.66, 293.66, 329.63, 293.66, 0, 392.0, 0,
    ],
  },
  {
    id: "deck-the-halls-upbeat",
    src: "/audio/deck-the-halls-upbeat.mp3",
    title: {
      pt: "Deck the Halls (Animada)",
      en: "Deck the Halls (Upbeat)",
    },
    tempoMs: 240,
    melody: [
      392.0, 349.23, 329.63, 293.66, 261.63, 293.66, 329.63, 261.63,
      293.66, 329.63, 349.23, 293.66, 329.63, 293.66, 261.63, 0,
      392.0, 349.23, 329.63, 293.66, 261.63, 293.66, 329.63, 261.63,
      293.66, 329.63, 349.23, 293.66, 261.63, 0, 0, 0,
    ],
  },
  {
    id: "wish-background-musicbox",
    src: "/audio/wish-background-musicbox.mp3",
    title: {
      pt: "We Wish You a Merry Christmas (Caixinha)",
      en: "We Wish You a Merry Christmas (Music Box)",
    },
    tempoMs: 310,
    melody: [
      261.63, 349.23, 349.23, 392.0, 349.23, 329.63, 293.66, 293.66,
      293.66, 392.0, 392.0, 440.0, 392.0, 349.23, 329.63, 261.63,
      261.63, 440.0, 440.0, 493.88, 440.0, 392.0, 349.23, 293.66,
      261.63, 261.63, 293.66, 392.0, 329.63, 349.23, 0, 0,
    ],
  },
];

const TRACK_KEY = "santaseek_music_track";
const VOLUME_KEY = "santaseek_music_volume";

export interface MusicState {
  isPlaying: boolean;
  trackId: string;
  volume: number;
  usingFallback: boolean;
}

type Listener = (state: MusicState) => void;

class MusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private loadedSrc: string | null = null;
  private trackId: string;
  private volume: number;
  private isPlaying = false;
  private usingFallback = false;
  private listeners = new Set<Listener>();

  // Web Audio music-box fallback state
  private synthCtx: AudioContext | null = null;
  private synthGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private noteIndex = 0;

  constructor() {
    this.trackId = this.readTrackId();
    this.volume = this.readVolume();
  }

  private readTrackId(): string {
    try {
      const saved = localStorage.getItem(TRACK_KEY);
      if (saved && MUSIC_TRACKS.some((t) => t.id === saved)) return saved;
    } catch {
      // Ignore storage errors.
    }
    return MUSIC_TRACKS[0].id;
  }

  private readVolume(): number {
    try {
      const raw = localStorage.getItem(VOLUME_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed));
      }
    } catch {
      // Ignore storage errors.
    }
    return 0.35;
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private getCurrentTrack(): MusicTrack {
    return MUSIC_TRACKS.find((t) => t.id === this.trackId) ?? MUSIC_TRACKS[0];
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return null;
    }
    if (!this.audio) {
      const el = new Audio();
      // Critical: avoid preloading ~21 MB of MP3 audio on initial page load.
      el.preload = "none";
      el.loop = true;
      el.volume = this.volume;
      el.addEventListener("error", () => {
        if (this.isPlaying) {
          this.startSynthFallback();
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  private startSynthFallback(): void {
    this.stopSynthFallback();
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.synthCtx) {
      try {
        this.synthCtx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (this.synthCtx.state === "suspended") {
      void this.synthCtx.resume().catch(() => {});
    }

    if (!this.synthGain) {
      this.synthGain = this.synthCtx.createGain();
      this.synthGain.connect(this.synthCtx.destination);
    }
    this.synthGain.gain.value = this.volume * 0.16;

    this.usingFallback = true;
    this.noteIndex = 0;

    const scheduleStep = () => {
      if (!this.isPlaying || !this.synthCtx || !this.synthGain) return;
      const track = this.getCurrentTrack();
      const freq = track.melody[this.noteIndex % track.melody.length];
      this.noteIndex += 1;

      if (freq > 0) {
        const now = this.synthCtx.currentTime;
        const osc = this.synthCtx.createOscillator();
        const env = this.synthCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * 2, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.35, now + 0.015);
        env.gain.exponentialRampToValueAtTime(
          0.0001,
          now + track.tempoMs / 1000
        );
        osc.connect(env);
        env.connect(this.synthGain);
        osc.start(now);
        osc.stop(now + track.tempoMs / 1000 + 0.02);
      }
    };

    const track = this.getCurrentTrack();
    scheduleStep();
    this.synthTimer = window.setInterval(scheduleStep, track.tempoMs);
    this.emit();
  }

  private stopSynthFallback(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    this.usingFallback = false;
  }

  getState(): MusicState {
    return {
      isPlaying: this.isPlaying,
      trackId: this.trackId,
      volume: this.volume,
      usingFallback: this.usingFallback,
    };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  async play(): Promise<void> {
    const track = this.getCurrentTrack();
    this.isPlaying = true;
    this.stopSynthFallback();

    const audio = this.ensureAudioElement();
    if (!audio) {
      this.startSynthFallback();
      return;
    }

    if (this.loadedSrc !== track.src) {
      audio.src = track.src;
      this.loadedSrc = track.src;
    }
    audio.volume = this.volume;

    try {
      await audio.play();
      this.emit();
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError") {
        this.isPlaying = false;
        this.emit();
        return;
      }
      this.startSynthFallback();
    }
  }

  pause(): void {
    this.isPlaying = false;
    this.audio?.pause();
    this.stopSynthFallback();
    this.emit();
  }

  toggle(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      void this.play();
    }
  }

  selectTrack(trackId: string): void {
    if (!MUSIC_TRACKS.some((t) => t.id === trackId)) return;
    this.trackId = trackId;
    try {
      localStorage.setItem(TRACK_KEY, trackId);
    } catch {
      // Ignore storage errors.
    }

    if (this.isPlaying) {
      void this.play();
    } else {
      this.emit();
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // Ignore storage errors.
    }
    if (this.audio) {
      this.audio.volume = this.volume;
    }
    if (this.synthGain) {
      this.synthGain.gain.value = this.volume * 0.16;
    }
    this.emit();
  }
}

export const musicPlayer = new MusicPlayer();
