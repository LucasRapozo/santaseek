import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  Flag,
  Heart,
  Infinity as InfinityIcon,
  Megaphone,
  Moon,
  Search,
  Snowflake,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  GAME_CONSTANTS,
  REACTION_EMOJIS,
  type MapEventPayload,
  type ReactionEmoji,
  type RoomStateSnapshot,
} from "../../shared/types";
import { getMapById } from "../data/maps";
import { getPropById } from "../data/props";
import { useCountdown } from "../hooks/useCountdown";
import type { SeekPingItem, TauntItem } from "../hooks/useRoomConnection";
import { useI18n } from "../i18n/I18nContext";
import { soundEngine } from "../utils/sound";
import { InteractiveMap, type RenderPlacement } from "./InteractiveMap";

interface SeekingPhaseProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  clockOffset: number;
  recentPings: SeekPingItem[];
  recentTaunts: TauntItem[];
  activeMapEvents: MapEventPayload[];
  onSeekClick: (x: number, y: number) => void;
  onCastBlizzard: (x: number, y: number) => void;
  onTriggerTaunt: () => void;
  onSendReaction: (emoji: ReactionEmoji) => void;
  onForceEndRound: () => void;
}

export function SeekingPhase({
  roomState,
  playerId,
  clockOffset,
  recentPings,
  recentTaunts,
  activeMapEvents,
  onSeekClick,
  onCastBlizzard,
  onTriggerTaunt,
  onSendReaction,
  onForceEndRound,
}: SeekingPhaseProps) {
  const { locale, t } = useI18n();
  const map = useMemo(
    () => getMapById(roomState.settings.mapId),
    [roomState.settings.mapId]
  );

  const me = roomState.players.find((p) => p.id === playerId);
  const seeker = roomState.players.find((p) => p.id === roomState.seekerId);
  const isSeeker = me?.isSeeker ?? false;
  const isActiveHider = me?.isActiveHider ?? false;
  const isHost = me?.isHost ?? false;

  const [isTargetingBlizzard, setIsTargetingBlizzard] = useState(false);
  const [reactionCooldownUntil, setReactionCooldownUntil] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [blackoutPlayed, setBlackoutPlayed] = useState(false);
  const [mobileTargetsOpen, setMobileTargetsOpen] = useState(false);

  const { secondsLeft, progress } = useCountdown(
    roomState.phaseEndsAt,
    roomState.settings.seekingDuration,
    clockOffset,
    (sec) => {
      if (sec > 0 && sec <= 10) {
        soundEngine.playTick();
      }
    }
  );

  const [cooldownRemainingMs, setCooldownRemainingMs] = useState(0);

  useEffect(() => {
    const computeCooldown = () => {
      const serverNow = Date.now() + clockOffset;
      return Math.max(0, roomState.seekerCooldownUntil - serverNow);
    };

    const initial = computeCooldown();
    setCooldownRemainingMs(initial);
    if (initial <= 0) return;

    const interval = window.setInterval(() => {
      const rem = computeCooldown();
      setCooldownRemainingMs(rem);
      if (rem <= 0) {
        window.clearInterval(interval);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [roomState.seekerCooldownUntil, clockOffset]);

  // Keep a lightweight timer for taunt & reaction cooldown displays.
  const myTauntCooldownUntil = me?.tauntCooldownUntil ?? 0;
  useEffect(() => {
    const serverNow = Date.now() + clockOffset;
    const needsTauntTick = myTauntCooldownUntil > serverNow;
    const needsReactionTick = reactionCooldownUntil > Date.now();
    if (!needsTauntTick && !needsReactionTick) return;

    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(timer);
  }, [myTauntCooldownUntil, reactionCooldownUntil, clockOffset]);

  useEffect(() => {
    if (me?.blizzardUsed || me?.found) {
      setIsTargetingBlizzard(false);
    }
  }, [me?.blizzardUsed, me?.found]);

  const isOnCooldown = isSeeker && cooldownRemainingMs > 0;
  const isBlackoutActive =
    roomState.settings.blackoutSeconds > 0 &&
    secondsLeft > 0 &&
    secondsLeft <= roomState.settings.blackoutSeconds;

  useEffect(() => {
    if (isBlackoutActive && !blackoutPlayed) {
      setBlackoutPlayed(true);
      soundEngine.playBlackoutStart();
    } else if (!isBlackoutActive && blackoutPlayed) {
      setBlackoutPlayed(false);
    }
  }, [isBlackoutActive, blackoutPlayed]);
  const cooldownPct = Math.min(
    100,
    Math.round((cooldownRemainingMs / GAME_CONSTANTS.MISS_COOLDOWN_MS) * 100)
  );

  const hiders = useMemo(
    () => roomState.players.filter((p) => p.isActiveHider),
    [roomState.players]
  );
  const foundCount = hiders.filter((p) => p.found).length;
  const playerNames = useMemo(
    () => new Map(roomState.players.map((p) => [p.id, p.name])),
    [roomState.players]
  );

  const renderPlacements: RenderPlacement[] = useMemo(() => {
    return roomState.placements.map((p) => {
      if (p.found) {
        return {
          playerId: p.playerId,
          playerName: playerNames.get(p.playerId),
          propId: p.propId,
          x: p.x,
          y: p.y,
          rotation: p.rotation,
          variant: "found",
          isSelf: p.playerId === playerId,
        };
      }
      if (isSeeker || !isActiveHider) {
        return {
          playerId: p.playerId,
          propId: p.propId,
          x: p.x,
          y: p.y,
          rotation: p.rotation,
          variant: "seeker-hidden",
          isSelf: false,
        };
      }
      return {
        playerId: p.playerId,
        playerName: playerNames.get(p.playerId),
        propId: p.propId,
        x: p.x,
        y: p.y,
        rotation: p.rotation,
        variant: "spectator-hidden",
        isSelf: p.playerId === playerId,
      };
    });
  }, [roomState.placements, playerNames, playerId, isSeeker, isActiveHider]);

  const handleMapClick = (x: number, y: number) => {
    if (isSeeker) {
      if (isOnCooldown) return;
      onSeekClick(x, y);
      return;
    }
    if (
      isActiveHider &&
      !me?.found &&
      isTargetingBlizzard &&
      !me?.blizzardUsed
    ) {
      setIsTargetingBlizzard(false);
      onCastBlizzard(x, y);
    }
  };

  const handleReactionClick = (emoji: ReactionEmoji) => {
    if (Date.now() < reactionCooldownUntil) return;
    setReactionCooldownUntil(Date.now() + GAME_CONSTANTS.REACTION_COOLDOWN_MS);
    setNowMs(Date.now());
    onSendReaction(emoji);
  };

  const seekerDisconnected = seeker ? !seeker.connected : false;
  const livesMax = roomState.seekerLivesMax;
  const livesRemaining = roomState.seekerLivesRemaining;

  const isFoundHider = Boolean(me?.found);
  const blizzardsAtCap =
    roomState.activeBlizzards.length >= GAME_CONSTANTS.MAX_ACTIVE_BLIZZARDS;
  const canUseBlizzard =
    isActiveHider &&
    !isFoundHider &&
    !(me?.blizzardUsed ?? false) &&
    !blizzardsAtCap;

  const tauntRemainingSec = Math.max(
    0,
    Math.ceil((myTauntCooldownUntil - (nowMs + clockOffset)) / 1000)
  );
  const canTaunt = isActiveHider && !(me?.found ?? false) && tauntRemainingSec === 0;
  const reactionOnCooldown = nowMs < reactionCooldownUntil;

  const seekingFullscreenOverlay = (
    <>
      <div className="pointer-events-auto absolute top-2.5 left-2.5 flex max-w-[calc(100%-8.5rem)] flex-wrap items-center gap-1.5 rounded-xl border border-gold-400/25 bg-pine-950/95 px-2.5 py-1.5 shadow-xl md:bg-pine-950/80 md:backdrop-blur-md sm:top-3 sm:left-3 sm:gap-2 sm:px-3">
        <div
          className={`flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-xs font-bold ${
            secondsLeft <= 15
              ? "animate-pulse border-crimson-400/70 bg-crimson-500/30 text-crimson-100"
              : "border-gold-400/35 bg-pine-900/90 text-gold-300"
          }`}
        >
          <Clock className="h-3 w-3" />
          <span>{secondsLeft}s</span>
        </div>

        <div
          className="flex items-center gap-1 rounded-lg border border-crimson-400/30 bg-pine-900/90 px-2 py-0.5 text-xs font-bold text-crimson-200"
          title={t("seeking.livesLabel")}
        >
          {livesMax === null || livesRemaining === null ? (
            <span className="inline-flex items-center gap-1 text-gold-300">
              <Heart className="h-3.5 w-3.5 fill-crimson-500 text-crimson-400" />
              <InfinityIcon className="h-3.5 w-3.5" />
            </span>
          ) : (
            Array.from({ length: livesMax }, (_, idx) => {
              const filled = idx < livesRemaining;
              return (
                <Heart
                  key={idx}
                  className={`h-3 w-3 transition-all duration-200 ${
                    filled
                      ? "scale-100 fill-crimson-500 text-crimson-400"
                      : "scale-90 text-snow-50/20"
                  }`}
                />
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileTargetsOpen(true)}
          className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-gold-400/30 bg-pine-900/90 px-2 py-0.5 text-xs font-bold text-gold-300 transition hover:bg-pine-800"
        >
          <Users className="h-3 w-3" />
          <span>
            {foundCount}/{roomState.hiderTotalCount}
          </span>
        </button>

        {isBlackoutActive && (
          <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/60 bg-pine-900/95 px-2 py-0.5 text-[11px] font-bold text-gold-300">
            <Moon className="h-3 w-3 animate-pulse" />
            <span>{t("seeking.blackoutActive")}</span>
          </span>
        )}

        {seekerDisconnected && (
          <>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
              <AlertTriangle className="h-3 w-3" />
              <span className="hidden sm:inline">{t("seeking.seekerDisconnected")}</span>
            </span>
            {isHost && (
              <button
                type="button"
                onClick={onForceEndRound}
                className="inline-flex min-h-7 items-center gap-1 rounded-lg bg-crimson-500 px-2 py-0.5 text-[11px] font-bold text-snow-50 transition hover:bg-crimson-400"
              >
                <Flag className="h-3 w-3" />
                <span>{t("seeking.forceEnd")}</span>
              </button>
            )}
          </>
        )}
      </div>

      {isTargetingBlizzard && (
        <div className="pointer-events-auto absolute top-14 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-sky-300/60 bg-pine-950/95 px-3.5 py-1.5 text-xs font-bold text-sky-200 shadow-xl md:backdrop-blur-md">
          <Snowflake className="h-3.5 w-3.5 animate-spin text-sky-300" />
          <span className="whitespace-nowrap">{t("seeking.blizzardTarget")}</span>
          <button
            type="button"
            onClick={() => setIsTargetingBlizzard(false)}
            className="rounded-full bg-white/10 p-0.5 text-snow-50/80 hover:bg-white/20"
            aria-label={t("seeking.blizzardCancel")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {isOnCooldown && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 w-56 -translate-x-1/2 rounded-xl border border-crimson-400/60 bg-pine-950/95 px-3.5 py-2 shadow-xl md:bg-pine-950/90 md:backdrop-blur-md sm:bottom-4">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-crimson-200">
            <span>{t("seeking.cooldown")}</span>
            <span className="font-mono">
              {(cooldownRemainingMs / 1000).toFixed(1)}s
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-pine-800">
            <div
              className="h-full bg-crimson-500 transition-[width] duration-75"
              style={{ width: `${cooldownPct}%` }}
            />
          </div>
        </div>
      )}

      {!isSeeker && (
        <div className="pointer-events-auto absolute right-2.5 bottom-16 left-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-snow-50/15 bg-pine-950/95 px-2.5 py-1.5 shadow-xl md:bg-pine-950/85 md:backdrop-blur-md sm:right-auto sm:bottom-3 sm:left-3 sm:max-w-[calc(100%-16.5rem)] sm:gap-2">
          {isActiveHider && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={
                  !canUseBlizzard && (!isTargetingBlizzard || isFoundHider)
                }
                title={
                  isFoundHider && !me?.blizzardUsed
                    ? t("seeking.blizzardFoundHint")
                    : undefined
                }
                onClick={() => setIsTargetingBlizzard((v) => !v)}
                className={`inline-flex min-h-9 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  isTargetingBlizzard && !isFoundHider
                    ? "border-sky-300 bg-sky-500/30 text-sky-100"
                    : me?.blizzardUsed || isFoundHider
                      ? "border-snow-50/10 bg-pine-900/60 text-snow-50/40"
                      : blizzardsAtCap
                        ? "border-amber-400/35 bg-amber-500/10 text-amber-200/80"
                        : "border-sky-300/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                } disabled:cursor-not-allowed`}
              >
                <Snowflake className="h-3.5 w-3.5" />
                <span>
                  {isTargetingBlizzard && !isFoundHider
                    ? t("seeking.blizzardCancel")
                    : me?.blizzardUsed
                      ? t("seeking.blizzardUsed")
                      : isFoundHider
                        ? t("seeking.blizzardLockedFound")
                        : blizzardsAtCap
                          ? t("seeking.blizzardWaitSlot")
                          : t("seeking.blizzardBtn")}
                </span>
              </button>

              {!(me?.found ?? false) && (
                <button
                  type="button"
                  disabled={!canTaunt}
                  onClick={onTriggerTaunt}
                  title={t("seeking.tauntBonusHint")}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                    canTaunt
                      ? "border-gold-400/50 bg-gold-400/20 text-gold-300 hover:bg-gold-400/30"
                      : "border-snow-50/10 bg-pine-900/60 text-snow-50/45"
                  } disabled:cursor-not-allowed`}
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>{t("seeking.tauntBtn")}</span>
                  {tauntRemainingSec > 0 ? (
                    <span className="font-mono text-[11px]">
                      ({t("seeking.tauntCooldown", { sec: tauntRemainingSec })})
                    </span>
                  ) : !me?.hasTaunted ? (
                    <span className="rounded bg-pine-950/70 px-1 py-0.5 text-[10px] text-emerald-300">
                      +25
                    </span>
                  ) : null}
                </button>
              )}
            </div>
          )}

          <div className="flex max-w-full shrink-0 items-center gap-1 overflow-x-auto">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={reactionOnCooldown}
                onClick={() => handleReactionClick(emoji)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-snow-50/10 bg-pine-900/80 text-base leading-none transition-colors duration-150 hover:border-gold-400/40 hover:bg-white/15 disabled:opacity-45 disabled:hover:border-snow-50/10 disabled:hover:bg-pine-900/80"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <main className="mx-auto flex h-[calc(100dvh-3.5rem)] w-full max-w-7xl flex-col gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-5 sm:py-3">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-400/20 bg-pine-900/95 px-3 py-2 shadow-lg md:bg-pine-900/85 md:backdrop-blur-md sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          {isSeeker ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson-400/50 bg-crimson-500/20 px-2.5 py-0.5 text-xs font-bold text-crimson-200">
              <Search className="h-3.5 w-3.5" />
              <span>{t("seeking.roleSeeker")}</span>
            </span>
          ) : isActiveHider ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                me?.found
                  ? "border-amber-400/45 bg-amber-500/15 text-amber-200"
                  : "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {me?.found ? t("seeking.roleFound") : t("seeking.roleHider")}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-400/15 px-2.5 py-0.5 text-xs font-bold text-gold-300">
              <Eye className="h-3.5 w-3.5" />
              <span>{t("seeking.roleSpectator")}</span>
            </span>
          )}

          <span className="hidden text-xs font-semibold text-snow-50/75 sm:inline">
            {t("hiding.round", { round: roomState.roundNumber })}
          </span>

          <span className="hidden rounded-lg border border-snow-50/10 bg-pine-950/60 px-2.5 py-0.5 text-xs font-bold text-gold-300 md:inline">
            {t("seeking.foundProgress", {
              found: foundCount,
              total: roomState.hiderTotalCount,
            })}
          </span>

          {/* Mobile Targets Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileTargetsOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gold-400/30 bg-pine-950/70 px-2.5 py-1 text-xs font-bold text-gold-300 transition hover:bg-pine-800 md:hidden"
          >
            <Users className="h-3.5 w-3.5" />
            <span>
              {t("seeking.targetsBtn", {
                found: foundCount,
                total: roomState.hiderTotalCount,
              })}
            </span>
          </button>

          {/* Seeker Lives HUD */}
          <div
            className="flex items-center gap-1 rounded-lg border border-crimson-400/30 bg-pine-950/70 px-2.5 py-0.5 text-xs font-bold text-crimson-200"
            title={t("seeking.livesLabel")}
          >
            {livesMax === null || livesRemaining === null ? (
              <span className="inline-flex items-center gap-1 text-gold-300">
                <Heart className="h-3.5 w-3.5 fill-crimson-500 text-crimson-400" />
                <InfinityIcon className="h-3.5 w-3.5" />
              </span>
            ) : (
              Array.from({ length: livesMax }, (_, idx) => {
                const filled = idx < livesRemaining;
                return (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 transition-all duration-200 ${
                      filled
                        ? "scale-100 fill-crimson-500 text-crimson-400"
                        : "scale-90 text-snow-50/20"
                    }`}
                  />
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {seekerDisconnected && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{t("seeking.seekerDisconnected")}</span>
              </span>
              {isHost && (
                <button
                  type="button"
                  onClick={onForceEndRound}
                  className="inline-flex items-center gap-1 rounded-lg bg-crimson-500 px-2.5 py-1 text-xs font-bold text-snow-50 transition hover:bg-crimson-400"
                >
                  <Flag className="h-3 w-3" />
                  <span>{t("seeking.forceEnd")}</span>
                </button>
              )}
            </div>
          )}

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 font-mono text-sm font-bold ${
              secondsLeft <= 15
                ? "animate-pulse border-crimson-400/70 bg-crimson-500/30 text-crimson-100"
                : "border-gold-400/35 bg-pine-950/70 text-gold-300"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{secondsLeft}s</span>
          </div>

          {isBlackoutActive && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/60 bg-pine-950/90 px-2.5 py-0.5 text-xs font-bold text-gold-300 shadow-[0_0_12px_rgba(232,184,91,0.35)]">
              <Moon className="h-3 w-3 animate-pulse" />
              <span>{t("seeking.blackoutActive")}</span>
            </span>
          )}
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-pine-800">
          <div
            className={`h-full transition-all duration-150 ${
              secondsLeft <= 15
                ? "bg-crimson-500"
                : "bg-gradient-to-r from-crimson-500 to-gold-400"
            }`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      {/* Desktop Target Checklist Strip */}
      <div className="hidden items-center gap-2 overflow-x-auto pb-0.5 md:flex">
        {hiders.map((hider) => {
          const prop = getPropById(hider.propId);
          return (
            <div
              key={hider.id}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                hider.found
                  ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-200/75 line-through"
                  : "border-snow-50/15 bg-pine-900/80 text-snow-50"
              }`}
            >
              <img
                src={prop.imageUrl}
                alt={prop.name[locale]}
                className="h-4.5 w-4.5 object-contain"
              />
              <span>{hider.name}</span>
              {hider.found && <Check className="h-3.5 w-3.5 text-emerald-400" />}
            </div>
          );
        })}
      </div>

      {/* Targets Bottom Sheet / Drawer */}
      {mobileTargetsOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-end bg-black/75 md:bg-black/60 md:backdrop-blur-xs sm:items-center sm:justify-center sm:p-4"
          onClick={() => setMobileTargetsOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-gold-400/30 bg-pine-950 p-4 pb-6 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-base font-bold text-snow-50">
                {t("seeking.targetsTitle")} ({foundCount}/{roomState.hiderTotalCount})
              </span>
              <button
                type="button"
                onClick={() => setMobileTargetsOpen(false)}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-snow-50/15 bg-pine-900 text-snow-50/80"
                aria-label={t("common.close")}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="grid max-h-[50dvh] grid-cols-2 gap-2 overflow-y-auto">
              {hiders.map((hider) => {
                const prop = getPropById(hider.propId);
                return (
                  <div
                    key={hider.id}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                      hider.found
                        ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-200/75 line-through"
                        : "border-snow-50/15 bg-pine-900/80 text-snow-50"
                    }`}
                  >
                    <img
                      src={prop.imageUrl}
                      alt={prop.name[locale]}
                      className="h-6 w-6 shrink-0 object-contain"
                    />
                    <span className="truncate">{hider.name}</span>
                    {hider.found && (
                      <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Map Viewport */}
      <div className="relative min-h-0 flex-1">
        <InteractiveMap
          map={map}
          mapSeed={roomState.mapSeed}
          decoyCountPerProp={roomState.settings.decoyCountPerProp}
          placements={renderPlacements}
          pings={recentPings}
          blizzards={roomState.activeBlizzards}
          taunts={recentTaunts}
          mapEvents={activeMapEvents}
          isSeekerView={isSeeker}
          blackoutActive={isBlackoutActive}
          interactive={(isSeeker && !isOnCooldown) || isTargetingBlizzard}
          disabledCursor={isSeeker && isOnCooldown}
          enableFullscreen
          fullscreenOverlay={seekingFullscreenOverlay}
          onMapClick={handleMapClick}
        />

        {/* Blizzard Targeting Prompt */}
        {isTargetingBlizzard && (
          <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-sky-300/60 bg-pine-950/95 px-4 py-1.5 text-xs font-bold text-sky-200 shadow-xl md:backdrop-blur-md">
            <Snowflake className="h-3.5 w-3.5 animate-spin text-sky-300" />
            <span>{t("seeking.blizzardTarget")}</span>
            <button
              type="button"
              onClick={() => setIsTargetingBlizzard(false)}
              className="rounded-full bg-white/10 p-0.5 text-snow-50/80 hover:bg-white/20"
              aria-label={t("seeking.blizzardCancel")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Cooldown Indicator for Seeker */}
        {isOnCooldown && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 w-56 -translate-x-1/2 rounded-xl border border-crimson-400/60 bg-pine-950/95 px-3.5 py-2 shadow-xl md:bg-pine-950/90 md:backdrop-blur-md">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-crimson-200">
              <span>{t("seeking.cooldown")}</span>
              <span className="font-mono">
                {(cooldownRemainingMs / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-pine-800">
              <div
                className="h-full bg-crimson-500 transition-[width] duration-75"
                style={{ width: `${cooldownPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Hider / Spectator Abilities & Reactions Bar */}
      {!isSeeker && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-snow-50/12 bg-pine-900/95 px-3 py-2 shadow-xl md:bg-pine-900/90 md:backdrop-blur-md sm:px-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {isActiveHider && (
              <>
                <button
                  type="button"
                  disabled={
                    !canUseBlizzard && (!isTargetingBlizzard || isFoundHider)
                  }
                  title={
                    isFoundHider && !me?.blizzardUsed
                      ? t("seeking.blizzardFoundHint")
                      : undefined
                  }
                  onClick={() => setIsTargetingBlizzard((v) => !v)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:min-h-9 sm:px-3 ${
                    isTargetingBlizzard && !isFoundHider
                      ? "border-sky-300 bg-sky-500/30 text-sky-100"
                      : me?.blizzardUsed || isFoundHider
                        ? "border-snow-50/10 bg-pine-950/40 text-snow-50/40"
                        : blizzardsAtCap
                          ? "border-amber-400/35 bg-amber-500/10 text-amber-200/80"
                          : "border-sky-300/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                  } disabled:cursor-not-allowed`}
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>
                    {isTargetingBlizzard && !isFoundHider
                      ? t("seeking.blizzardCancel")
                      : me?.blizzardUsed
                        ? t("seeking.blizzardUsed")
                        : isFoundHider
                          ? t("seeking.blizzardLockedFound")
                          : blizzardsAtCap
                            ? t("seeking.blizzardWaitSlot")
                            : t("seeking.blizzardBtn")}
                  </span>
                </button>

                {!(me?.found ?? false) && (
                  <button
                    type="button"
                    disabled={!canTaunt}
                    onClick={onTriggerTaunt}
                    title={t("seeking.tauntBonusHint")}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:min-h-9 sm:px-3 ${
                      canTaunt
                        ? "border-gold-400/50 bg-gold-400/20 text-gold-300 hover:bg-gold-400/30"
                        : "border-snow-50/10 bg-pine-950/40 text-snow-50/45"
                    } disabled:cursor-not-allowed`}
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>{t("seeking.tauntBtn")}</span>
                    {tauntRemainingSec > 0 ? (
                      <span className="font-mono text-[11px]">
                        ({t("seeking.tauntCooldown", { sec: tauntRemainingSec })})
                      </span>
                    ) : !me?.hasTaunted ? (
                      <span className="hidden rounded bg-pine-950/60 px-1.5 py-0.5 text-[10px] text-emerald-300 sm:inline">
                        +25
                      </span>
                    ) : null}
                  </button>
                )}
              </>
            )}

            {!isActiveHider && (
              <span className="text-xs font-medium text-snow-50/70">
                {t("seeking.lateJoinerMsg")}
              </span>
            )}
          </div>

          {/* Live Emoji Reaction Strip */}
          <div className="flex max-w-full shrink-0 items-center gap-1.5 overflow-x-auto">
            <span className="mr-1 hidden text-[11px] font-semibold text-snow-50/60 sm:inline">
              {t("seeking.reactionsLabel")}
            </span>
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={reactionOnCooldown}
                onClick={() => handleReactionClick(emoji)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-snow-50/10 bg-pine-950/60 text-base leading-none transition-colors duration-150 hover:border-gold-400/40 hover:bg-white/15 disabled:opacity-45 disabled:hover:border-snow-50/10 disabled:hover:bg-pine-950/60 sm:h-9 sm:w-9"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
