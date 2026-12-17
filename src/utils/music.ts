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

export type MusicMode = "auto" | "manual";
export type MusicContext = "menu" | "match";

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

const MENU_PLAYLIST_IDS = [
  "jingle-bells-cozy",
  "wish-background-musicbox",
] as const;
const MATCH_TRACK_ID = "deck-the-halls-upbeat";

const TRACK_KEY = "santaseek_music_track";
const VOLUME_KEY = "santaseek_music_volume";
const MODE_KEY = "santaseek_music_mode";
const ENABLED_KEY = "santaseek_music_enabled";

export interface MusicState {
  isPlaying: boolean;
  enabled: boolean;
  mode: MusicMode;
  context: MusicContext;
  trackId: string;
  volume: number;
  usingFallback: boolean;
}

type Listener = (state: MusicState) => void;

class MusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private loadedSrc: string | null = null;
  private trackId: string;
  private mode: MusicMode;
  private context: MusicContext = "menu";
  private menuTrackIndex = 0;
  private volume: number;
  private duckFactor = 1;
  private duckFadeTimer: number | null = null;
  private duckRestoreTimer: number | null = null;
  private enabled: boolean;
  private isPlaying = false;
  private usingFallback = false;
  private unlockCleanup: (() => void) | null = null;
  private listeners = new Set<Listener>();

  // Web Audio music-box fallback state
  private synthCtx: AudioContext | null = null;
  private synthGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private noteIndex = 0;

  constructor() {
    this.mode = this.readMode();
    this.enabled = this.readEnabled();
    this.trackId =
      this.mode === "auto"
        ? MENU_PLAYLIST_IDS[0]
        : this.readTrackId();
    this.volume = this.readVolume();
  }

  private readMode(): MusicMode {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === "manual" || saved === "auto") return saved;
    } catch {
      // Ignore storage errors.
    }
    return "auto";
  }

  private readEnabled(): boolean {
    try {
      const saved = localStorage.getItem(ENABLED_KEY);
      if (saved === "false") return false;
    } catch {
      // Ignore storage errors.
    }
    return true;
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

  private getResolvedTrackId(): string {
    if (this.mode === "manual") {
      return this.trackId;
    }
    if (this.context === "match") {
      return MATCH_TRACK_ID;
    }
    return MENU_PLAYLIST_IDS[this.menuTrackIndex % MENU_PLAYLIST_IDS.length];
  }

  private getCurrentTrack(): MusicTrack {
    const activeId = this.getResolvedTrackId();
    return MUSIC_TRACKS.find((t) => t.id === activeId) ?? MUSIC_TRACKS[0];
  }

  private shouldLoopAudio(): boolean {
    return this.mode === "manual" || this.context === "match";
  }

  private applyEffectiveVolume(): void {
    const effective = Math.min(1, Math.max(0, this.volume * this.duckFactor));
    if (this.audio) {
      this.audio.volume = effective;
    }
    if (this.synthGain) {
      this.synthGain.gain.value = effective * 0.16;
    }
  }

  private clearDuckTimers(): void {
    if (this.duckFadeTimer !== null) {
      window.clearInterval(this.duckFadeTimer);
      this.duckFadeTimer = null;
    }
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
  }

  private rampDuckTo(target: number, durationMs: number, steps: number): void {
    if (this.duckFadeTimer !== null) {
      window.clearInterval(this.duckFadeTimer);
      this.duckFadeTimer = null;
    }
    const start = this.duckFactor;
    if (steps <= 0 || durationMs <= 0) {
      this.duckFactor = target;
      this.applyEffectiveVolume();
      return;
    }
    let currentStep = 0;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    this.duckFadeTimer = window.setInterval(() => {
      currentStep += 1;
      const t = Math.min(1, currentStep / steps);
      this.duckFactor = start + (target - start) * t;
      this.applyEffectiveVolume();
      if (currentStep >= steps) {
        if (this.duckFadeTimer !== null) {
          window.clearInterval(this.duckFadeTimer);
          this.duckFadeTimer = null;
        }
      }
    }, stepMs);
  }

  public duckMusic(durationMs: number): void {
    if (typeof window === "undefined") return;
    this.clearDuckTimers();
    this.rampDuckTo(0.12, 200, 8);
    const holdMs = Math.max(400, durationMs - 650);
    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      this.rampDuckTo(1.0, 450, 12);
    }, holdMs);
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return null;
    }
    if (!this.audio) {
      const el = new Audio();
      // Keep non-playing tracks unloaded to avoid ~21 MB initial fetch.
      el.preload = "none";
      el.loop = this.shouldLoopAudio();
      el.volume = Math.min(1, Math.max(0, this.volume * this.duckFactor));

      el.addEventListener("ended", () => {
        if (!this.enabled || this.shouldLoopAudio()) return;
        this.menuTrackIndex = (this.menuTrackIndex + 1) % MENU_PLAYLIST_IDS.length;
        this.trackId = MENU_PLAYLIST_IDS[this.menuTrackIndex];
        void this.play();
      });

      el.addEventListener("error", () => {
        if (this.enabled && this.isPlaying) {
          this.startSynthFallback();
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  private clearAutoplayUnlock(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup();
      this.unlockCleanup = null;
    }
  }

  private registerAutoplayUnlock(): void {
    if (typeof window === "undefined" || this.unlockCleanup) return;

    const unlock = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest?.("[data-music-control]")) {
        this.clearAutoplayUnlock();
        return;
      }
      this.clearAutoplayUnlock();
      if (this.enabled && !this.isPlaying) {
        void this.play();
      }
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    this.unlockCleanup = () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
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
    this.applyEffectiveVolume();

    this.usingFallback = true;
    this.noteIndex = 0;

    const scheduleStep = () => {
      if (!this.isPlaying || !this.synthCtx || !this.synthGain) return;
      const track = this.getCurrentTrack();
      const freq = track.melody[this.noteIndex % track.melody.length];
      this.noteIndex += 1;

      if (
        this.mode === "auto" &&
        this.context === "menu" &&
        this.noteIndex >= track.melody.length
      ) {
        this.noteIndex = 0;
        this.menuTrackIndex =
          (this.menuTrackIndex + 1) % MENU_PLAYLIST_IDS.length;
        this.trackId = MENU_PLAYLIST_IDS[this.menuTrackIndex];
        this.emit();
      }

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
      enabled: this.enabled,
      mode: this.mode,
      context: this.context,
      trackId: this.getResolvedTrackId(),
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

  initAutoStart(): void {
    if (this.enabled && !this.isPlaying) {
      void this.play();
    }
  }

  setContext(nextContext: MusicContext): void {
    if (this.context === nextContext) return;
    this.context = nextContext;

    if (this.mode !== "auto") {
      this.emit();
      return;
    }

    const nextTrackId = this.getResolvedTrackId();
    this.trackId = nextTrackId;

    if (this.enabled) {
      if (this.isPlaying) {
        void this.play();
      } else {
        this.emit();
      }
    } else {
      this.emit();
    }
  }

  async play(): Promise<void> {
    this.clearAutoplayUnlock();
    this.enabled = true;
    try {
      localStorage.setItem(ENABLED_KEY, "true");
    } catch {
      // Ignore storage errors.
    }

    const track = this.getCurrentTrack();
    this.trackId = track.id;
    this.isPlaying = true;
    this.stopSynthFallback();

    const audio = this.ensureAudioElement();
    if (!audio) {
      this.startSynthFallback();
      return;
    }

    audio.loop = this.shouldLoopAudio();
    if (this.loadedSrc !== track.src) {
      audio.src = track.src;
      this.loadedSrc = track.src;
    }
    this.applyEffectiveVolume();

    try {
      await audio.play();
      this.emit();
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError") {
        this.isPlaying = false;
        this.registerAutoplayUnlock();
        this.emit();
        return;
      }
      this.startSynthFallback();
    }
  }

  pause(): void {
    this.clearAutoplayUnlock();
    this.enabled = false;
    try {
      localStorage.setItem(ENABLED_KEY, "false");
    } catch {
      // Ignore storage errors.
    }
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

  setAutoMode(): void {
    this.mode = "auto";
    try {
      localStorage.setItem(MODE_KEY, "auto");
    } catch {
      // Ignore storage errors.
    }
    this.trackId = this.getResolvedTrackId();
    if (this.enabled) {
      void this.play();
    } else {
      this.emit();
    }
  }

  selectTrack(trackId: string): void {
    if (!MUSIC_TRACKS.some((t) => t.id === trackId)) return;
    this.mode = "manual";
    this.trackId = trackId;
    try {
      localStorage.setItem(MODE_KEY, "manual");
      localStorage.setItem(TRACK_KEY, trackId);
    } catch {
      // Ignore storage errors.
    }

    void this.play();
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // Ignore storage errors.
    }
    this.applyEffectiveVolume();
    this.emit();
  }
}

export const musicPlayer = new MusicPlayer();
