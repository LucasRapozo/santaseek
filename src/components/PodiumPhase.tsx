import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Crown, Medal, RotateCcw, Sparkles, Trophy, Users } from "lucide-react";
import type { PlayerPublic, RoomStateSnapshot } from "../../shared/types";
import { getPropById } from "../data/props";
import { useI18n } from "../i18n/I18nContext";
import { soundEngine } from "../utils/sound";

interface PodiumPhaseProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  clockOffset: number;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

interface RankedPlayer {
  player: PlayerPublic;
  displayRank: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: string;
  opacity: number;
}

const CONFETTI_COLORS = ["#dc4848", "#f5d083", "#34d399", "#f8f5ec", "#e8b85b"];

function PodiumConfetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = document.documentElement.clientWidth || window.innerWidth;
    let height = document.documentElement.clientHeight || window.innerHeight;

    const pieces: ConfettiPiece[] = Array.from({ length: 84 }, (_, idx) => ({
      x: Math.random() * width,
      y: -Math.random() * height * 0.85,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 1.6,
      vy: 2.1 + Math.random() * 2.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      opacity: 0.78 + Math.random() * 0.22,
    }));

    const resize = () => {
      width = document.documentElement.clientWidth || window.innerWidth;
      height = document.documentElement.clientHeight || window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        p.x += p.vx + Math.sin(p.rot) * 0.45;
        p.y += p.vy;
        p.rot += p.vRot;

        if (p.y > height + 16) {
          p.y = -14;
          p.x = Math.random() * width;
        }
        if (p.x > width + 16) p.x = -12;
        if (p.x < -16) p.x = width + 12;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ transform: "translateZ(0)", willChange: "transform" }}
      className="pointer-events-none select-none fixed inset-0 z-40 block h-full w-full"
    />
  );
}

export function PodiumPhase({
  roomState,
  playerId,
  clockOffset,
  onPlayAgain,
  onReturnToLobby,
}: PodiumPhaseProps) {
  const { locale, t } = useI18n();
  const me = roomState.players.find((p) => p.id === playerId);
  const isHost = me?.isHost ?? false;
  const connectedCount = roomState.players.filter((p) => p.connected).length;
  const canStartNew = connectedCount >= 2;

  const rankedPlayers: RankedPlayer[] = useMemo(() => {
    const sorted = [...roomState.players].sort((a, b) =>
      b.score !== a.score ? b.score - a.score : a.joinedAt - b.joinedAt
    );
    const result: RankedPlayer[] = [];
    for (let i = 0; i < sorted.length; i++) {
      const displayRank =
        i > 0 && sorted[i].score === sorted[i - 1].score
          ? result[i - 1].displayRank
          : i + 1;
      result.push({ player: sorted[i], displayRank });
    }
    return result;
  }, [roomState.players]);

  const first = rankedPlayers[0] ?? null;
  const second = rankedPlayers[1] ?? null;
  const third = rankedPlayers[2] ?? null;
  const rest = rankedPlayers.slice(3);

  const fallbackStartRef = useRef<number>(Date.now());
  const effectiveStartMs = roomState.podiumStartedAt ?? fallbackStartRef.current;

  const computeStage = (elapsedMs: number): number => {
    if (elapsedMs >= 5500) return 4;
    if (elapsedMs >= 4500) return 3;
    if (elapsedMs >= 2700) return 2;
    if (elapsedMs >= 1200) return 1;
    return 0;
  };

  const [stage, setStage] = useState<number>(() => {
    const initialElapsed = Math.max(0, Date.now() + clockOffset - effectiveStartMs);
    return computeStage(initialElapsed);
  });

  const audioFiredRef = useRef({
    drum1: false,
    step3: false,
    step2: false,
    drum2: false,
    climax: false,
  });

  useEffect(() => {
    const initialElapsed = Math.max(0, Date.now() + clockOffset - effectiveStartMs);
    const fired = audioFiredRef.current;

    if (initialElapsed >= 4500) {
      fired.drum1 = true;
      fired.step3 = true;
      fired.step2 = true;
      fired.drum2 = true;
      if (initialElapsed > 5800) {
        fired.climax = true;
      }
    }

    const updateTimeline = () => {
      const elapsed = Math.max(0, Date.now() + clockOffset - effectiveStartMs);
      setStage(computeStage(elapsed));

      if (elapsed >= 0 && !fired.drum1) {
        fired.drum1 = true;
        soundEngine.playDrumroll(1.15);
      }
      if (elapsed >= 1200 && !fired.step3) {
        fired.step3 = true;
        if (third) {
          soundEngine.playPodiumStep(3);
        }
      }
      if (elapsed >= 2700 && !fired.step2) {
        fired.step2 = true;
        if (second) {
          soundEngine.playPodiumStep(2);
        }
      }
      if (elapsed >= 3000 && !fired.drum2) {
        fired.drum2 = true;
        soundEngine.playDrumroll(1.45);
      }
      if (elapsed >= 4500 && !fired.climax) {
        fired.climax = true;
        soundEngine.playPodiumFanfare();
      }
    };

    updateTimeline();
    const timer = window.setInterval(updateTimeline, 80);
    return () => window.clearInterval(timer);
  }, [clockOffset, effectiveStartMs, second, third]);

  const showThird = stage >= 1 && third !== null;
  const showSecond = stage >= 2 && second !== null;
  const showFirst = stage >= 3 && first !== null;
  const showRestAndControls = stage >= 4;

  const slots = useMemo(() => {
    const list: Array<{
      slotRank: 1 | 2 | 3;
      entry: RankedPlayer;
      revealed: boolean;
    }> = [];
    if (second) {
      list.push({ slotRank: 2, entry: second, revealed: showSecond });
    }
    if (first) {
      list.push({ slotRank: 1, entry: first, revealed: showFirst });
    }
    if (third) {
      list.push({ slotRank: 3, entry: third, revealed: showThird });
    }
    return list;
  }, [first, second, third, showFirst, showSecond, showThird]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-3 py-5 sm:px-5 sm:py-7">
      <PodiumConfetti active={showFirst} />

      <section className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-gold-400/35 bg-pine-900/95 px-4 py-6 text-center shadow-2xl md:bg-pine-900/85 md:backdrop-blur-md sm:px-8 sm:py-8">
        {/* Top Title */}
        <div className="relative z-10 flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-400/15 px-3.5 py-1 text-xs font-bold tracking-wide text-gold-300 uppercase">
            <Trophy className="h-3.5 w-3.5" />
            <span>
              {showFirst ? t("podium.championBadge") : t("podium.drumroll")}
            </span>
          </span>
          <h1 className="font-display text-3xl font-black tracking-tight text-snow-50 sm:text-5xl">
            {t("podium.title")}
          </h1>
          <p className="text-xs text-snow-50/70 sm:text-sm">
            {t("podium.subtitle")}
          </p>
        </div>

        {/* Podium Arena */}
        <div
          className={`relative mt-8 flex w-full items-end justify-center gap-2.5 pt-28 sm:mt-10 sm:gap-5 sm:pt-36 ${
            slots.length === 2 ? "max-w-lg" : "max-w-2xl"
          }`}
        >
          {slots.map(({ slotRank, entry, revealed }) => {
            const prop = getPropById(entry.player.propId);
            const isSelf = entry.player.id === playerId;
            const isFirst = slotRank === 1;
            const isSecond = slotRank === 2;

            const pillarHeightClass = isFirst
              ? "h-36 sm:h-48"
              : isSecond
                ? "h-24 sm:h-32"
                : "h-16 sm:h-24";

            const pillarStyleClass = isFirst
              ? "border-2 border-gold-300 bg-gradient-to-b from-gold-400/40 via-amber-500/20 to-pine-950/95 shadow-[0_0_28px_rgba(232,184,91,0.3)]"
              : isSecond
                ? "border-2 border-slate-300/75 bg-gradient-to-b from-slate-300/25 via-slate-400/10 to-pine-950/95"
                : "border-2 border-amber-600/80 bg-gradient-to-b from-amber-700/35 via-amber-800/15 to-pine-950/95";

            const placeLabel =
              entry.displayRank === 1
                ? t("podium.place1")
                : entry.displayRank === 2
                  ? t("podium.place2")
                  : t("podium.place3");

            return (
              <div
                key={entry.player.id}
                className={`relative flex min-w-0 flex-1 flex-col items-center ${
                  isFirst ? "z-20 max-w-[11.5rem] sm:max-w-[14rem]" : "z-10 max-w-[9.5rem] sm:max-w-[12rem]"
                }`}
              >
                {/* Spotlight descending on 1st place */}
                {isFirst && revealed && (
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(254, 240, 138, 0.36) 0%, rgba(232, 184, 91, 0.14) 62%, rgba(232, 184, 91, 0) 100%)",
                      clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
                    }}
                    className="podium-spotlight-in pointer-events-none absolute -top-44 left-1/2 -z-10 h-80 w-44 sm:-top-52 sm:h-96 sm:w-64"
                  />
                )}

                {/* Player Avatar + Name + Trophy (1st) */}
                {revealed ? (
                  <div className="podium-card-pop mb-2.5 flex w-full flex-col items-center">
                    {isFirst && (
                      <div className="relative mb-1.5 flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
                        <div
                          aria-hidden="true"
                          style={{
                            background:
                              "repeating-conic-gradient(from 0deg, rgba(245, 208, 131, 0.42) 0deg 15deg, transparent 15deg 36deg)",
                            maskImage:
                              "radial-gradient(circle, black 25%, transparent 72%)",
                            WebkitMaskImage:
                              "radial-gradient(circle, black 25%, transparent 72%)",
                          }}
                          className="podium-rays-spin pointer-events-none absolute top-1/2 left-1/2 h-28 w-28 rounded-full sm:h-36 sm:w-36"
                        />
                        <img
                          src="/events/podium-trophy.webp"
                          alt={t("podium.championBadge")}
                          draggable={false}
                          className="podium-trophy-float pointer-events-none select-none relative h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(232,184,91,0.5)] sm:h-18 sm:w-18"
                        />
                      </div>
                    )}

                    <div
                      className={`relative flex h-14 w-14 items-center justify-center rounded-2xl border-2 p-2 shadow-lg sm:h-16 sm:w-16 ${
                        isFirst
                          ? "border-gold-300 bg-[#2f2b18]"
                          : isSecond
                            ? "border-slate-300/80 bg-pine-950/90"
                            : "border-amber-600/80 bg-pine-950/90"
                      }`}
                    >
                      {isFirst ? (
                        <Crown className="absolute -top-2.5 -right-2.5 h-5 w-5 rounded-full bg-gold-400 p-0.5 text-pine-950 shadow" />
                      ) : (
                        <Medal
                          className={`absolute -top-2 -right-2 h-4.5 w-4.5 rounded-full bg-pine-950 p-0.5 ${
                            isSecond ? "text-slate-200" : "text-amber-500"
                          }`}
                        />
                      )}
                      <img
                        src={prop.imageUrl}
                        alt={prop.name[locale]}
                        draggable={false}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="mt-1.5 flex max-w-full items-center gap-1 px-1">
                      <span
                        className={`truncate text-xs font-extrabold sm:text-sm ${
                          isFirst ? "text-gold-300" : "text-snow-50"
                        }`}
                      >
                        {entry.player.name}
                      </span>
                      {isSelf && (
                        <span className="shrink-0 rounded bg-gold-400/20 px-1 py-0.5 text-[9px] font-bold text-gold-300">
                          {t("lobby.you")}
                        </span>
                      )}
                    </div>

                    <span className="mt-0.5 rounded-full border border-snow-50/15 bg-pine-950/85 px-2.5 py-0.5 font-mono text-[11px] font-bold text-gold-300 sm:text-xs">
                      {t("lobby.pts", { score: entry.player.score })}
                    </span>
                  </div>
                ) : (
                  <div className="mb-2.5 h-24 sm:h-28" aria-hidden="true" />
                )}

                {/* Podium Pillar */}
                <div className="w-full overflow-hidden rounded-t-2xl">
                  {revealed ? (
                    <div
                      className={`podium-step-rise flex w-full flex-col items-center justify-center rounded-t-2xl px-2 ${pillarHeightClass} ${pillarStyleClass}`}
                    >
                      <span
                        className={`font-display text-2xl font-black sm:text-4xl ${
                          isFirst
                            ? "text-gold-300"
                            : isSecond
                              ? "text-slate-200"
                              : "text-amber-400"
                        }`}
                      >
                        {entry.displayRank}º
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold tracking-wider text-snow-50/75 uppercase sm:text-xs">
                        {placeLabel}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`w-full rounded-t-2xl border-2 border-dashed border-snow-50/10 bg-pine-950/40 ${pillarHeightClass}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Remaining Players (4th+) & Host Controls */}
        {showRestAndControls && (
          <div className="podium-card-pop relative z-10 mt-6 flex w-full max-w-2xl flex-col gap-4 border-t border-snow-50/10 pt-5">
            {rest.length > 0 && (
              <div className="text-left">
                <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-snow-50/70 uppercase">
                  <Users className="h-3.5 w-3.5 text-gold-300" />
                  <span>{t("podium.otherPlayers")}</span>
                </h2>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {rest.map(({ player, displayRank }) => {
                    const prop = getPropById(player.propId);
                    const isSelf = player.id === playerId;
                    return (
                      <div
                        key={player.id}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 ${
                          isSelf
                            ? "border-gold-400/45 bg-[#242317]"
                            : "border-snow-50/10 bg-pine-950/75"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-6 shrink-0 font-mono text-xs font-bold text-snow-50/60">
                            {displayRank}º
                          </span>
                          <img
                            src={prop.imageUrl}
                            alt={prop.name[locale]}
                            className="h-6 w-6 shrink-0 object-contain"
                          />
                          <span className="truncate text-xs font-semibold text-snow-50">
                            {player.name}
                          </span>
                          {isSelf && (
                            <span className="rounded bg-gold-400/20 px-1 py-0.5 text-[9px] font-bold text-gold-300">
                              {t("lobby.you")}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-gold-300">
                          {t("lobby.pts", { score: player.score })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {isHost ? (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={!canStartNew}
                  onClick={onPlayAgain}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-crimson-500 px-5 py-3 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 disabled:cursor-not-allowed disabled:bg-pine-800 disabled:text-snow-50/40 sm:max-w-xs"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t("podium.playAgain")}</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-gold-400/40 bg-pine-950/80 px-5 py-3 text-sm font-bold text-gold-300 transition hover:bg-pine-800 hover:text-snow-50 sm:max-w-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("podium.returnToLobby")}</span>
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-snow-50/10 bg-pine-950/60 px-4 py-2.5 text-xs font-medium text-snow-50/75">
                <Sparkles className="h-3.5 w-3.5 text-gold-300" />
                <span>{t("podium.waitingHost")}</span>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
