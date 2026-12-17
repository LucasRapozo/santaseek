import { useCallback, useEffect, useRef, useState } from "react";
import { Snowflake, WifiOff } from "lucide-react";
import {
  GAME_CONSTANTS,
  type JoinIntent,
  type MapEventPayload,
  type RoomPhase,
  type SystemEventCode,
} from "../shared/types";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { FloatingReactions } from "./components/FloatingReactions";
import { Header } from "./components/Header";
import { HidingPhase } from "./components/HidingPhase";
import { HomeScreen } from "./components/HomeScreen";
import { HowToPlayModal } from "./components/HowToPlayModal";
import { LobbyScreen } from "./components/LobbyScreen";
import { PodiumPhase } from "./components/PodiumPhase";
import { RoundResultsPhase } from "./components/RoundResultsPhase";
import { SeekingPhase } from "./components/SeekingPhase";
import { Snowfall } from "./components/Snowfall";
import { ToastContainer, type ToastItem, type ToastVariant } from "./components/ToastContainer";
import { getPropById } from "./data/props";
import { I18nProvider, useI18n } from "./i18n/I18nContext";
import { useRoomConnection, type SeekResultPayload } from "./hooks/useRoomConnection";
import { isProceduralMapId } from "./utils/mapLayouts";
import { renderProceduralMap } from "./utils/mapRenderer";
import { getRoomCodeFromUrl, setRoomCodeInUrl } from "./utils/roomCode";
import { musicPlayer } from "./utils/music";
import { soundEngine } from "./utils/sound";

const NAME_STORAGE_KEY = "santaseek_player_name";
const PROP_STORAGE_KEY = "santaseek_prop_id";
const SNOW_STORAGE_KEY = "santaseek_snow";

function loadStoredSnow(): boolean {
  try {
    return localStorage.getItem(SNOW_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

function loadStoredName(): string {
  try {
    return localStorage.getItem(NAME_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function loadStoredPropId(): string {
  try {
    return localStorage.getItem(PROP_STORAGE_KEY) || GAME_CONSTANTS.DEFAULT_PROP_ID;
  } catch {
    return GAME_CONSTANTS.DEFAULT_PROP_ID;
  }
}

function SantaSeekApp() {
  const { locale, t } = useI18n();
  const [initialInviteCode, setInitialInviteCode] = useState<string | null>(() =>
    getRoomCodeFromUrl()
  );
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomIntent, setRoomIntent] = useState<JoinIntent>("join");
  const [homeError, setHomeError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>(loadStoredName);
  const [propId, setPropId] = useState<string>(loadStoredPropId);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [snowEnabled, setSnowEnabled] = useState<boolean>(loadStoredSnow);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const prevPhaseRef = useRef<RoomPhase | null>(null);
  const playerIdRef = useRef<string>("");

  const pushToast = useCallback((message: string, variant: ToastVariant = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSeekResult = useCallback(
    (msg: SeekResultPayload) => {
      if (msg.hit) {
        soundEngine.playHit();
        if (msg.hiderName && msg.propId) {
          const prop = getPropById(msg.propId);
          pushToast(
            t("toast.found", {
              seeker: msg.seekerName,
              prop: prop.name[locale],
              hider: msg.hiderName,
            }),
            "hit"
          );
        }
      } else if (msg.lifeLost) {
        soundEngine.playLifeLost(msg.seekerId !== playerIdRef.current);
      } else {
        soundEngine.playMiss(msg.seekerId !== playerIdRef.current);
      }
    },
    [locale, pushToast, t]
  );

  const handleSystemEvent = useCallback(
    (code: SystemEventCode, actorName?: string) => {
      switch (code) {
        case "HOST_CHANGED":
          if (actorName) pushToast(t("toast.hostChanged", { name: actorName }), "info");
          break;
        case "PLAYER_JOINED":
          if (actorName) pushToast(t("toast.playerJoined", { name: actorName }), "info");
          break;
        case "PLAYER_LEFT":
          if (actorName) pushToast(t("toast.playerLeft", { name: actorName }), "info");
          break;
        case "ALL_READY":
          pushToast(t("toast.allReady"), "success");
          break;
        case "AUTO_PLACED":
          pushToast(t("toast.autoPlaced"), "warning");
          break;
        case "SEEKER_DISCONNECTED":
          if (actorName) pushToast(t("toast.seekerDisconnected", { name: actorName }), "warning");
          break;
        case "LIFE_RECOVERED":
          window.setTimeout(() => soundEngine.playLifeRecovered(), 220);
          if (actorName) pushToast(t("toast.lifeRecovered", { name: actorName }), "success");
          break;
        case "OUT_OF_LIVES":
          if (actorName) pushToast(t("toast.outOfLives", { name: actorName }), "warning");
          break;
        case "BLIZZARD_CAST":
          soundEngine.playBlizzard();
          if (actorName) pushToast(t("toast.blizzardCast", { name: actorName }), "info");
          break;
        default:
          break;
      }
    },
    [pushToast, t]
  );

  const handleErrorMessage = useCallback(
    (message: string) => {
      pushToast(message, "warning");
    },
    [pushToast]
  );

  const handleTauntTriggered = useCallback(() => {
    soundEngine.playSantaLaugh();
  }, []);

  const handleMapEvent = useCallback((event: MapEventPayload) => {
    soundEngine.playMapEventSfx(event.kind);
  }, []);

  const handleRoomNotFound = useCallback(() => {
    setRoomCode(null);
    setInitialInviteCode(null);
    setRoomCodeInUrl(null);
    setHomeError(t("home.roomNotFound"));
  }, [t]);

  const {
    roomState,
    connectionStatus,
    playerId,
    clockOffset,
    recentPings,
    recentReactions,
    recentTaunts,
    recentMapEvents,
    actions,
    reconnect,
  } = useRoomConnection({
    roomCode,
    intent: roomIntent,
    playerName: playerName.trim() || "Noel",
    propId,
    onSeekResult: handleSeekResult,
    onTauntTriggered: handleTauntTriggered,
    onMapEvent: handleMapEvent,
    onSystemEvent: handleSystemEvent,
    onErrorMessage: handleErrorMessage,
    onRoomNotFound: handleRoomNotFound,
  });

  playerIdRef.current = playerId;

  useEffect(() => {
    musicPlayer.initAutoStart();
  }, []);

  useEffect(() => {
    const nextPhase = roomState?.phase ?? null;
    const prevPhase = prevPhaseRef.current;

    const isMatchPhase = nextPhase === "HIDING" || nextPhase === "SEEKING";
    const wasMatchPhase = prevPhase === "HIDING" || prevPhase === "SEEKING";
    musicPlayer.setContext(isMatchPhase ? "match" : "menu");

    if (nextPhase && nextPhase !== prevPhase) {
      if (isMatchPhase && !wasMatchPhase) {
        soundEngine.playSceneSwitch();
      } else if (nextPhase === "SEEKING" && prevPhase === "HIDING") {
        soundEngine.playPhaseStart();
      } else if (nextPhase === "ROUND_RESULTS" && prevPhase !== null) {
        soundEngine.playRoundEnd();
      }
    }
    prevPhaseRef.current = nextPhase;
  }, [roomState?.phase]);

  useEffect(() => {
    const phase = roomState?.phase;
    const mapId = roomState?.settings.mapId;
    const mapSeed = roomState?.mapSeed;
    const decoyCount = roomState?.settings.decoyCountPerProp;
    if (
      (phase === "HIDING" || phase === "SEEKING") &&
      mapId &&
      isProceduralMapId(mapId) &&
      typeof mapSeed === "number"
    ) {
      void renderProceduralMap(mapId, mapSeed, decoyCount).catch(() => {
        // InteractiveMap keeps its loading gate active until rendering succeeds.
      });
    }
  }, [
    roomState?.phase,
    roomState?.settings.mapId,
    roomState?.mapSeed,
    roomState?.settings.decoyCountPerProp,
  ]);

  useEffect(() => {
    setRoomCodeInUrl(roomCode);
  }, [roomCode]);

  const handleChangeProfile = useCallback(
    (nextName: string, nextPropId: string) => {
      setPlayerName(nextName);
      setPropId(nextPropId);
      try {
        localStorage.setItem(NAME_STORAGE_KEY, nextName);
        localStorage.setItem(PROP_STORAGE_KEY, nextPropId);
      } catch {
        // Ignore storage failures.
      }
    },
    []
  );

  const handleUpdateNameInRoom = useCallback(
    (rawName: string) => {
      const trimmed = rawName.trim().replace(/\s+/g, " ");
      if (
        trimmed.length < 1 ||
        trimmed.length > GAME_CONSTANTS.MAX_NAME_LENGTH
      ) {
        return;
      }
      handleChangeProfile(trimmed, propId);
      actions.updateName(trimmed);
    },
    [actions, handleChangeProfile, propId]
  );

  const handleSelectPropInRoom = useCallback(
    (nextPropId: string) => {
      const cleaned = nextPropId.trim();
      if (!cleaned) return;
      handleChangeProfile(playerName, cleaned);
      actions.selectProp(cleaned);
    },
    [actions, handleChangeProfile, playerName]
  );

  const handleEnterRoom = (code: string, intent: JoinIntent) => {
    setHomeError(null);
    setRoomIntent(intent);
    setRoomCode(code);
  };

  const handleLeaveRoom = () => {
    actions.leaveRoom();
    setRoomCode(null);
  };

  const handleToggleSnow = () => {
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SNOW_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  };

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col overflow-x-clip text-snow-50">
      <div
        aria-hidden="true"
        className="app-bg-gradient pointer-events-none fixed inset-0 -z-10"
      />
      <Snowfall enabled={snowEnabled} />

      <Header
        roomCode={roomCode}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(soundEngine.toggleMute())}
        snowEnabled={snowEnabled}
        onToggleSnow={handleToggleSnow}
        onOpenHowToPlay={() => setHowToPlayOpen(true)}
        onLeaveRoom={handleLeaveRoom}
      />

      {roomCode && roomState && (
        <ConnectionBanner status={connectionStatus} onReconnect={reconnect} />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <FloatingReactions reactions={recentReactions} />
      <HowToPlayModal
        isOpen={howToPlayOpen}
        onClose={() => setHowToPlayOpen(false)}
      />

      <div className="relative flex w-full min-w-0 flex-1 flex-col">
        {!roomCode ? (
          <HomeScreen
            initialInviteCode={initialInviteCode}
            playerName={playerName}
            propId={propId}
            externalError={homeError}
            onClearExternalError={() => setHomeError(null)}
            onChangeProfile={handleChangeProfile}
            onEnterRoom={handleEnterRoom}
            onOpenHowToPlay={() => setHowToPlayOpen(true)}
          />
        ) : !roomState ? (
          <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
            <div className="w-full max-w-md rounded-3xl border border-gold-400/25 bg-pine-900/95 p-7 shadow-2xl md:bg-pine-900/85 md:backdrop-blur-md">
              {connectionStatus === "disconnected" ? (
                <>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-crimson-400/40 bg-crimson-500/15 text-crimson-300 shadow-inner">
                    <WifiOff className="h-7 w-7" />
                  </div>
                  <p className="mt-4 font-display text-lg font-bold text-snow-50">
                    {t("conn.disconnected")}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={reconnect}
                      className="min-h-10 rounded-xl bg-crimson-500 px-4 py-2 text-xs font-bold text-snow-50 shadow transition hover:bg-crimson-400"
                    >
                      {t("conn.retry")}
                    </button>
                    <button
                      type="button"
                      onClick={handleLeaveRoom}
                      className="min-h-10 rounded-xl border border-snow-50/20 bg-pine-950/70 px-4 py-2 text-xs font-semibold text-snow-50/85 transition hover:border-gold-400/40 hover:text-snow-50"
                    >
                      {t("conn.backHome")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                    <span className="absolute inset-0 animate-spin rounded-full border-2 border-gold-400/20 border-t-gold-400" />
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
                      <Snowflake className="h-6 w-6 animate-pulse" />
                    </div>
                  </div>
                  <p className="mt-4 font-display text-lg font-bold text-snow-50">
                    {roomIntent === "create"
                      ? t("conn.connecting")
                      : t("conn.enteringMatch")}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-snow-50/70">
                    {t("conn.connectingSub")}
                  </p>
                  <span className="mt-4 inline-block rounded-full border border-gold-400/30 bg-pine-950/70 px-3 py-1 font-mono text-xs font-bold tracking-widest text-gold-300">
                    {roomCode}
                  </span>
                </>
              )}
            </div>
          </main>
        ) : roomState.phase === "LOBBY" ? (
          <LobbyScreen
            roomState={roomState}
            playerId={playerId}
            onUpdateProfile={(patch) => {
              if (patch.name !== undefined || patch.propId !== undefined) {
                handleChangeProfile(
                  patch.name ?? playerName,
                  patch.propId ?? propId
                );
              }
              actions.updateProfile(patch);
            }}
            onUpdateName={handleUpdateNameInRoom}
            onUpdateSettings={actions.updateSettings}
            onStartGame={actions.startGame}
          />
        ) : roomState.phase === "HIDING" ? (
          <HidingPhase
            roomState={roomState}
            playerId={playerId}
            clockOffset={clockOffset}
            onSetPlacement={actions.setPlacement}
            onConfirmPlacement={actions.confirmPlacement}
            onPlayPlace={() => soundEngine.playPlace()}
            onPlayConfirm={() => soundEngine.playConfirm()}
          />
        ) : roomState.phase === "SEEKING" ? (
          <SeekingPhase
            roomState={roomState}
            playerId={playerId}
            clockOffset={clockOffset}
            recentPings={recentPings}
            recentTaunts={recentTaunts}
            activeMapEvents={recentMapEvents}
            onSeekClick={actions.seekClick}
            onCastBlizzard={actions.castBlizzard}
            onTriggerTaunt={actions.triggerTaunt}
            onSendReaction={actions.sendReaction}
            onForceEndRound={actions.forceEndRound}
          />
        ) : roomState.phase === "ROUND_RESULTS" ? (
          <RoundResultsPhase
            roomState={roomState}
            playerId={playerId}
            onUpdateName={handleUpdateNameInRoom}
            onSelectProp={handleSelectPropInRoom}
            onNextRound={actions.nextRound}
            onShowPodium={actions.showPodium}
            onResetMatch={actions.resetMatch}
            onBackToLobby={actions.backToLobby}
          />
        ) : roomState.phase === "PODIUM" ? (
          <PodiumPhase
            roomState={roomState}
            playerId={playerId}
            clockOffset={clockOffset}
            onPlayAgain={actions.playAgain}
            onReturnToLobby={actions.returnToLobby}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <SantaSeekApp />
    </I18nProvider>
  );
}
