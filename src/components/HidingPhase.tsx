import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock, EyeOff, Lock, RotateCw, Users } from "lucide-react";
import { GAME_CONSTANTS, type RoomStateSnapshot } from "../../shared/types";
import { getMapById } from "../data/maps";
import { getPropById } from "../data/props";
import { useCountdown } from "../hooks/useCountdown";
import { useProceduralMap } from "../hooks/useProceduralMap";
import { useI18n } from "../i18n/I18nContext";
import { InteractiveMap, type RenderPlacement } from "./InteractiveMap";

interface HidingPhaseProps {
  roomState: RoomStateSnapshot;
  playerId: string;
  clockOffset: number;
  onSetPlacement: (x: number, y: number, rotation: number) => void;
  onConfirmPlacement: () => void;
  onPlayPlace?: () => void;
  onPlayConfirm?: () => void;
}

export function HidingPhase({
  roomState,
  playerId,
  clockOffset,
  onSetPlacement,
  onConfirmPlacement,
  onPlayPlace,
  onPlayConfirm,
}: HidingPhaseProps) {
  const { locale, t } = useI18n();
  const map = useMemo(
    () => getMapById(roomState.settings.mapId),
    [roomState.settings.mapId]
  );

  // Silently pre-render and cache the procedural map during HIDING (even for Seeker)
  // so SEEKING starts instantaneously with zero fallback flash.
  useProceduralMap(map, roomState.mapSeed, roomState.settings.decoyCountPerProp);

  const me = roomState.players.find((p) => p.id === playerId);
  const seeker = roomState.players.find((p) => p.id === roomState.seekerId);
  const myServerPlacement = roomState.placements.find(
    (p) => p.playerId === playerId
  );

  const [draftRotation, setDraftRotation] = useState(
    myServerPlacement?.rotation ?? 0
  );
  const rotThrottleRef = useRef<number | null>(null);

  useEffect(() => {
    if (myServerPlacement) {
      setDraftRotation(myServerPlacement.rotation);
    }
  }, [myServerPlacement?.rotation]);

  useEffect(() => {
    return () => {
      if (rotThrottleRef.current !== null) {
        window.clearTimeout(rotThrottleRef.current);
      }
    };
  }, []);

  const { secondsLeft, progress } = useCountdown(
    roomState.phaseEndsAt,
    roomState.settings.hidingDuration,
    clockOffset
  );

  const isSeeker = me?.isSeeker ?? false;
  const isActiveHider = me?.isActiveHider ?? false;
  const isConfirmed = myServerPlacement?.confirmed ?? false;

  // Seeker NEVER renders InteractiveMap during HIDING.
  if (isSeeker) {
    const readyPct =
      roomState.hiderTotalCount > 0
        ? Math.round(
            (roomState.hiderReadyCount / roomState.hiderTotalCount) * 100
          )
        : 0;

    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8">
        <div className="w-full rounded-3xl border border-crimson-400/35 bg-pine-900/95 p-7 text-center shadow-2xl md:bg-gradient-to-b md:from-pine-900/95 md:to-pine-950/95 md:backdrop-blur-md sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-crimson-400/45 bg-crimson-500/15 text-crimson-300 shadow-lg">
            <EyeOff className="h-10 w-10 animate-pulse" />
          </div>

          <span className="mt-5 inline-block rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-bold text-gold-300 uppercase">
            {t("hiding.round", { round: roomState.roundNumber })}
          </span>

          <h1 className="mt-3 font-display text-2xl font-bold text-snow-50 sm:text-3xl">
            {t("hiding.seekerHeadline")}
          </h1>
          <p className="mt-2.5 text-sm text-snow-50/75">
            {t("hiding.seekerSub")}
          </p>

          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-snow-50/15 bg-pine-900 px-6 py-3">
              <Clock className="h-5 w-5 text-gold-300" />
              <span className="font-mono text-3xl font-bold text-snow-50">
                {secondsLeft}s
              </span>
            </div>

            <div className="w-full max-w-sm">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-snow-50/80">
                <span>{t("hiding.phaseTitle")}</span>
                <span className="text-gold-300">
                  {t("hiding.readyCount", {
                    ready: roomState.hiderReadyCount,
                    total: roomState.hiderTotalCount,
                  })}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-pine-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-crimson-500 to-gold-400 transition-all duration-300"
                  style={{ width: `${readyPct}%` }}
                />
              </div>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-gold-400/20 bg-pine-900/70 px-4 py-3 text-xs text-snow-50/70">
            {t("hiding.seekerTip")}
          </p>
        </div>
      </main>
    );
  }

  // Late joiner waiting screen
  if (!isActiveHider) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-8 text-center">
        <div className="w-full rounded-3xl border border-gold-400/25 bg-pine-900/95 p-7 shadow-xl md:bg-pine-900/85 md:backdrop-blur-md">
          <h1 className="font-display text-2xl font-bold text-snow-50">
            {t("hiding.lateJoinerTitle")}
          </h1>
          <p className="mt-2 text-sm text-snow-50/75">
            {t("hiding.lateJoinerDesc")}
          </p>
          <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-snow-50/15 bg-pine-950/70 px-4 py-2 text-sm font-bold text-gold-300">
            <Clock className="h-4 w-4" />
            <span>{secondsLeft}s</span>
            <span className="text-snow-50/30">•</span>
            <span>
              {t("hiding.readyCount", {
                ready: roomState.hiderReadyCount,
                total: roomState.hiderTotalCount,
              })}
            </span>
          </div>
        </div>
      </main>
    );
  }

  const myProp = getPropById(me?.propId ?? GAME_CONSTANTS.DEFAULT_PROP_ID);

  const renderPlacements: RenderPlacement[] = roomState.placements.map((p) => {
    const isSelf = p.playerId === playerId;
    if (isSelf) {
      return {
        playerId: p.playerId,
        propId: p.propId,
        x: p.x,
        y: p.y,
        rotation: draftRotation,
        variant: p.confirmed ? "own-confirmed" : "own-draft",
        isSelf: true,
      };
    }
    return {
      playerId: p.playerId,
      propId: p.propId,
      x: p.x,
      y: p.y,
      rotation: p.rotation,
      variant: "other-hider",
    };
  });

  const handleMapClick = (rawX: number, rawY: number) => {
    if (isConfirmed) return;
    const m = GAME_CONSTANTS.PLACEMENT_MARGIN;
    const x = Math.min(1 - m, Math.max(m, rawX));
    const y = Math.min(1 - m, Math.max(m, rawY));
    onPlayPlace?.();
    onSetPlacement(x, y, draftRotation);
  };

  const handleRotationChange = (nextRot: number) => {
    if (isConfirmed || !myServerPlacement) return;
    setDraftRotation(nextRot);
    if (rotThrottleRef.current !== null) {
      window.clearTimeout(rotThrottleRef.current);
    }
    rotThrottleRef.current = window.setTimeout(() => {
      onSetPlacement(myServerPlacement.x, myServerPlacement.y, nextRot);
    }, 60);
  };

  const handleConfirm = () => {
    if (!myServerPlacement || isConfirmed) return;
    onPlayConfirm?.();
    onConfirmPlacement();
  };

  const hidingFullscreenOverlay = (
    <>
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[calc(100%-8.5rem)] flex-wrap items-center gap-2 rounded-xl border border-gold-400/25 bg-pine-950/95 px-3 py-1.5 text-xs font-semibold shadow-xl md:bg-pine-950/80 md:backdrop-blur-md sm:top-3 sm:left-3">
        <span className="flex items-center gap-1 text-snow-50/85">
          <Users className="h-3.5 w-3.5 text-gold-300" />
          {t("hiding.readyCount", {
            ready: roomState.hiderReadyCount,
            total: roomState.hiderTotalCount,
          })}
        </span>
        <span
          className={`flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-xs font-bold ${
            secondsLeft <= 10
              ? "animate-pulse border-crimson-400/60 bg-crimson-500/25 text-crimson-200"
              : "border-gold-400/35 bg-pine-900/90 text-gold-300"
          }`}
        >
          <Clock className="h-3 w-3" />
          <span>{secondsLeft}s</span>
        </span>
      </div>

      {!myServerPlacement && (
        <div className="pointer-events-none absolute top-14 left-1/2 max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full border border-gold-400/45 bg-pine-950/95 px-3.5 py-1 text-center text-xs font-semibold text-gold-300 shadow-lg md:bg-pine-950/90 md:backdrop-blur-md">
          {t("hiding.clickToPlace")}
        </div>
      )}

      <div className="pointer-events-auto absolute right-2.5 bottom-16 left-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-snow-50/15 bg-pine-950/95 px-3 py-2 shadow-xl md:bg-pine-950/85 md:backdrop-blur-md sm:right-auto sm:bottom-3 sm:left-3 sm:max-w-[calc(100%-16.5rem)]">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-400/35 bg-pine-900 p-1">
            <img
              src={myProp.imageUrl}
              alt={myProp.name[locale]}
              className="h-full w-full object-contain"
              style={{ transform: `rotate(${draftRotation}deg)` }}
            />
          </div>
          <RotateCw className="h-3.5 w-3.5 shrink-0 text-gold-300" />
          <input
            type="range"
            min={GAME_CONSTANTS.MIN_ROTATION}
            max={GAME_CONSTANTS.MAX_ROTATION}
            step={1}
            disabled={!myServerPlacement || isConfirmed}
            value={draftRotation}
            onChange={(e) => handleRotationChange(Number(e.target.value))}
            className="h-5 w-24 accent-gold-400 disabled:opacity-40 sm:w-28"
          />
          <span className="w-9 text-right font-mono text-[11px] font-bold text-gold-300">
            {draftRotation > 0 ? `+${draftRotation}°` : `${draftRotation}°`}
          </span>
          <button
            type="button"
            disabled={!myServerPlacement || isConfirmed || draftRotation === 0}
            onClick={() => handleRotationChange(0)}
            className="min-h-8 rounded-lg border border-snow-50/15 bg-pine-900/80 px-2 py-1 text-[11px] font-semibold text-snow-50/80 transition hover:border-snow-50/35 disabled:opacity-40"
          >
            {t("hiding.resetRotation")}
          </button>
        </div>

        {isConfirmed ? (
          <div className="flex min-h-8 items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200">
            <Lock className="h-3.5 w-3.5" />
            <span>{t("hiding.confirmedLabel")}</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!myServerPlacement}
            onClick={handleConfirm}
            className="flex min-h-8 items-center gap-1.5 rounded-xl bg-crimson-500 px-3.5 py-1.5 text-xs font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 disabled:cursor-not-allowed disabled:bg-pine-800 disabled:text-snow-50/40"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{t("hiding.confirmBtn")}</span>
          </button>
        )}
      </div>
    </>
  );

  return (
    <main className="mx-auto flex h-[calc(100dvh-3.5rem)] w-full max-w-7xl flex-col gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-5 sm:py-3">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-400/20 bg-pine-900/95 px-3 py-2 shadow-lg md:bg-pine-900/85 md:backdrop-blur-md sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
            {t("hiding.phaseTitle")}
          </span>
          <span className="text-xs font-semibold text-snow-50/75">
            {t("hiding.round", { round: roomState.roundNumber })}
          </span>
          {seeker && (
            <span className="hidden text-xs text-snow-50/65 sm:inline">
              • {t("hiding.hiderBanner", { seeker: seeker.name })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1 text-xs font-semibold text-snow-50/80">
            <Users className="h-3.5 w-3.5 text-gold-300" />
            {t("hiding.readyCount", {
              ready: roomState.hiderReadyCount,
              total: roomState.hiderTotalCount,
            })}
          </span>

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-sm font-bold ${
              secondsLeft <= 10
                ? "animate-pulse border-crimson-400/60 bg-crimson-500/25 text-crimson-200"
                : "border-gold-400/35 bg-pine-950/70 text-gold-300"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{secondsLeft}s</span>
          </div>
        </div>

        {/* Thin progress bar along bottom edge */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-pine-800">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-gold-400 transition-all duration-150"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      {/* Map Viewport */}
      <div className="relative min-h-0 flex-1">
        <InteractiveMap
          map={map}
          mapSeed={roomState.mapSeed}
          decoyCountPerProp={roomState.settings.decoyCountPerProp}
          placements={renderPlacements}
          interactive={!isConfirmed}
          enableFullscreen
          fullscreenOverlay={hidingFullscreenOverlay}
          onMapClick={handleMapClick}
        />

        {!myServerPlacement && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-20 max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full border border-gold-400/45 bg-pine-950/95 px-3.5 py-1.5 text-center text-xs font-semibold text-gold-300 shadow-lg md:bg-pine-950/90 md:backdrop-blur-md">
            {t("hiding.clickToPlace")}
          </div>
        )}
      </div>

      {/* Bottom Floating Control Dock */}
      <div className="flex min-w-0 max-w-full flex-col gap-2.5 rounded-2xl border border-snow-50/15 bg-pine-900/95 px-3.5 py-2.5 shadow-xl md:bg-pine-900/90 md:backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-pine-950/75 p-1.5">
              <img
                src={myProp.imageUrl}
                alt={myProp.name[locale]}
                className="h-full w-full object-contain"
                style={{ transform: `rotate(${draftRotation}deg)` }}
              />
            </div>
            <div>
              <p className="text-xs font-bold text-snow-50">
                {myProp.name[locale]}
              </p>
              <p className="text-[11px] text-snow-50/60">
                {t("hiding.otherHidersHint")}
              </p>
            </div>
          </div>
        </div>

        {/* Rotation Controls */}
        <div className="flex items-center gap-2">
          <RotateCw className="h-4 w-4 shrink-0 text-gold-300" />
          <span className="hidden text-xs font-semibold text-snow-50/75 sm:inline">
            {t("hiding.rotation")}
          </span>
          <input
            type="range"
            min={GAME_CONSTANTS.MIN_ROTATION}
            max={GAME_CONSTANTS.MAX_ROTATION}
            step={1}
            disabled={!myServerPlacement || isConfirmed}
            value={draftRotation}
            onChange={(e) => handleRotationChange(Number(e.target.value))}
            className="h-6 flex-1 accent-gold-400 disabled:opacity-40 sm:w-36 sm:flex-none"
          />
          <span className="w-10 text-right font-mono text-xs font-bold text-gold-300">
            {draftRotation > 0 ? `+${draftRotation}°` : `${draftRotation}°`}
          </span>
          <button
            type="button"
            disabled={!myServerPlacement || isConfirmed || draftRotation === 0}
            onClick={() => handleRotationChange(0)}
            className="min-h-11 rounded-lg border border-snow-50/15 bg-pine-950/60 px-3 py-1 text-xs font-semibold text-snow-50/75 transition hover:border-snow-50/35 disabled:opacity-40 sm:min-h-8 sm:px-2 sm:text-[11px]"
          >
            {t("hiding.resetRotation")}
          </button>
        </div>

        {/* Confirm CTA */}
        {isConfirmed ? (
          <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200">
            <Lock className="h-4 w-4" />
            <span>{t("hiding.confirmedLabel")}</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!myServerPlacement}
            onClick={handleConfirm}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-crimson-500 px-5 py-2.5 text-sm font-bold text-snow-50 shadow-lg transition hover:bg-crimson-400 disabled:cursor-not-allowed disabled:bg-pine-800 disabled:text-snow-50/40 sm:w-auto"
          >
            <Check className="h-4 w-4" />
            <span>{t("hiding.confirmBtn")}</span>
          </button>
        )}
      </div>
    </main>
  );
}
