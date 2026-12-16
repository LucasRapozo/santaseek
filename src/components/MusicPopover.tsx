import { useEffect, useRef, useState } from "react";
import { Music, Pause, Play, Sparkles, Volume2 } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { MUSIC_TRACKS, musicPlayer, type MusicState } from "../utils/music";

export function MusicPopover() {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<MusicState>(() => musicPlayer.getState());
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return musicPlayer.subscribe(setState);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div ref={wrapperRef} data-music-control="true" className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={t("music.buttonTitle")}
        aria-expanded={open}
        className={`flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-lg border p-1.5 text-xs font-semibold transition sm:min-h-9 sm:min-w-9 sm:px-2 ${
          state.isPlaying
            ? "border-gold-400/55 bg-gold-400/20 text-gold-300"
            : "border-snow-50/15 bg-pine-900/70 text-snow-50/75 hover:border-gold-400/35 hover:text-snow-50"
        }`}
      >
        <Music
          className={`h-4 w-4 ${state.isPlaying ? "animate-pulse" : ""}`}
        />
        <span className="hidden md:inline">{t("music.label")}</span>
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-gold-400/30 bg-pine-950/98 p-3.5 shadow-2xl md:bg-pine-950/95 md:backdrop-blur-md sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-76">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-snow-50">
              {t("music.title")}
            </span>
            <button
              type="button"
              onClick={() => musicPlayer.toggle()}
              className="flex min-h-9 items-center gap-1.5 rounded-lg bg-crimson-500 px-3 py-1.5 text-xs font-bold text-snow-50 transition hover:bg-crimson-400"
            >
              {state.isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>{t("music.pause")}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t("music.play")}</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-snow-50/10 bg-pine-900/70 px-2.5 py-2">
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-gold-300" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.volume}
              onChange={(e) => musicPlayer.setVolume(Number(e.target.value))}
              aria-label={t("music.volume")}
              className="w-full accent-gold-400"
            />
            <span className="w-8 text-right font-mono text-[11px] font-semibold text-snow-50/75">
              {Math.round(state.volume * 100)}%
            </span>
          </div>

          <div className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => musicPlayer.setAutoMode()}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                state.mode === "auto"
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "border-transparent bg-pine-900/40 text-snow-50/75 hover:bg-pine-800/70"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span className="truncate">{t("music.autoMode")}</span>
                </div>
                <p className="mt-0.5 truncate text-[10px] opacity-75">
                  {t("music.autoHint")}
                </p>
              </div>
              {state.mode === "auto" && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
              )}
            </button>

            <div className="my-1.5 h-px bg-snow-50/10" />

            {MUSIC_TRACKS.map((track) => {
              const isActive = state.trackId === track.id;
              const isFixedSelected = state.mode === "manual" && isActive;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => musicPlayer.selectTrack(track.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition ${
                    isFixedSelected
                      ? "border-gold-400/50 bg-gold-400/15 text-gold-300"
                      : isActive
                        ? "border-snow-50/15 bg-pine-900/80 text-snow-50"
                        : "border-transparent bg-pine-900/40 text-snow-50/75 hover:bg-pine-800/70"
                  }`}
                >
                  <span className="truncate">{track.title[locale]}</span>
                  {isActive && state.isPlaying && (
                    <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-gold-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
