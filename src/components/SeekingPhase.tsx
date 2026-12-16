import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  Flag,
  Search,
  Sparkles,
} from "lucide-react";
import { GAME_CONSTANTS, type RoomStateSnapshot } from "../../shared/types";
import { getMapById } from "../data/maps";
import { getPropById } from "../data/props";
import { useCountdown } from "../hooks/useCountdown";
import type { SeekPingItem } from "../hooks/useRoomConnection";
import { useI18n } from "../i18n/I18nContext";
import { soundEngine } from "../utils/sound";
import { InteractiveMap, type RenderPlacement } from "./InteractiveMap";

interface SeekingPhaseProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  clockOffset: number;
  recentPings: SeekPingItem[];
  onSeekClick: (x: number, y: number) => void;
  onForceEndRound: () => void;
}

export function SeekingPhase({
  roomState,
  playerId,
  clockOffset,
  recentPings,
  onSeekClick,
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

  const isOnCooldown = isSeeker && cooldownRemainingMs > 0;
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
    if (!isSeeker || isOnCooldown) return;
    onSeekClick(x, y);
  };

  const seekerDisconnected = seeker ? !seeker.connected : false;

  return (
    <main className="mx-auto flex h-[calc(100dvh-3.5rem)] w-full max-w-7xl flex-col gap-2.5 px-3 py-3 sm:px-5">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-400/20 bg-pine-900/85 px-4 py-2.5 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2.5">
          {isSeeker ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson-400/50 bg-crimson-500/20 px-3 py-0.5 text-xs font-bold text-crimson-200">
              <Search className="h-3.5 w-3.5" />
              <span>{t("seeking.roleSeeker")}</span>
            </span>
          ) : isActiveHider ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-400/15 px-3 py-0.5 text-xs font-bold text-gold-300">
              <Eye className="h-3.5 w-3.5" />
              <span>{t("seeking.roleSpectator")}</span>
            </span>
          )}

          <span className="text-xs font-semibold text-snow-50/75">
            {t("hiding.round", { round: roomState.roundNumber })}
          </span>

          <span className="rounded-lg border border-snow-50/10 bg-pine-950/60 px-2.5 py-0.5 text-xs font-bold text-gold-300">
            {t("seeking.foundProgress", {
              found: foundCount,
              total: roomState.hiderTotalCount,
            })}
          </span>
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

      {/* Target Checklist Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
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

      {/* Main Map Viewport */}
      <div className="relative min-h-0 flex-1">
        <InteractiveMap
          map={map}
          placements={renderPlacements}
          pings={recentPings}
          interactive={isSeeker && !isOnCooldown}
          disabledCursor={isOnCooldown}
          onMapClick={handleMapClick}
        />

        {/* Cooldown Indicator for Seeker */}
        {isOnCooldown && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 w-56 -translate-x-1/2 rounded-xl border border-crimson-400/60 bg-pine-950/90 px-3.5 py-2 shadow-xl backdrop-blur-md">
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

        {/* Spectator Status Banner */}
        {!isSeeker && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-gold-400/30 bg-pine-950/88 px-4 py-1.5 text-center text-xs font-semibold text-snow-50/90 shadow-lg backdrop-blur-md">
            {isActiveHider
              ? me?.found
                ? t("seeking.spectatorFoundMsg")
                : t("seeking.spectatorHiddenMsg")
              : t("seeking.lateJoinerMsg")}
          </div>
        )}
      </div>
    </main>
  );
}
