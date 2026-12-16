import { useCallback, useEffect, useRef, useState } from "react";
import {
  GAME_CONSTANTS,
  type JoinIntent,
  type RoomPhase,
  type SystemEventCode,
} from "../shared/types";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { FloatingReactions } from "./components/FloatingReactions";
import { Header } from "./components/Header";
import { HidingPhase } from "./components/HidingPhase";
import { HomeScreen } from "./components/HomeScreen";
import { LobbyScreen } from "./components/LobbyScreen";
import { RoundResultsPhase } from "./components/RoundResultsPhase";
import { SeekingPhase } from "./components/SeekingPhase";
import { Snowfall } from "./components/Snowfall";
import { ToastContainer, type ToastItem, type ToastVariant } from "./components/ToastContainer";
import { getPropById } from "./data/props";
import { I18nProvider, useI18n } from "./i18n/I18nContext";
import { useRoomConnection, type SeekResultPayload } from "./hooks/useRoomConnection";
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
          soundEngine.playLifeRecovered();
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
    actions,
    reconnect,
  } = useRoomConnection({
    roomCode,
    intent: roomIntent,
    playerName: playerName.trim() || "Noel",
    propId,
    onSeekResult: handleSeekResult,
    onTauntTriggered: handleTauntTriggered,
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
    setRoomCodeInUrl(roomCode);
  }, [roomCode]);

  const handleChangeProfile = (nextName: string, nextPropId: string) => {
    setPlayerName(nextName);
    setPropId(nextPropId);
    try {
      localStorage.setItem(NAME_STORAGE_KEY, nextName);
      localStorage.setItem(PROP_STORAGE_KEY, nextPropId);
    } catch {
      // Ignore storage failures.
    }
  };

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
    <div className="relative isolate flex min-h-dvh w-full flex-col overflow-x-clip bg-pine-950 text-snow-50">
      <Snowfall enabled={snowEnabled} />

      <Header
        roomCode={roomCode}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(soundEngine.toggleMute())}
        snowEnabled={snowEnabled}
        onToggleSnow={handleToggleSnow}
        onLeaveRoom={handleLeaveRoom}
      />

      {roomCode && roomState && (
        <ConnectionBanner status={connectionStatus} onReconnect={reconnect} />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <FloatingReactions reactions={recentReactions} />

      <div className="relative z-10 flex w-full min-w-0 flex-1 flex-col">
        {!roomCode ? (
          <HomeScreen
            initialInviteCode={initialInviteCode}
            playerName={playerName}
            propId={propId}
            externalError={homeError}
            onClearExternalError={() => setHomeError(null)}
            onChangeProfile={handleChangeProfile}
            onEnterRoom={handleEnterRoom}
          />
        ) : !roomState ? (
          <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
            <div className="max-w-md rounded-2xl border border-gold-400/25 bg-pine-900/85 p-6 shadow-xl">
              <p className="text-base font-semibold text-snow-50">
                {connectionStatus === "disconnected"
                  ? t("conn.disconnected")
                  : t("conn.connecting")}
              </p>
              <p className="mt-2 text-xs text-snow-50/60">{t("conn.localHint")}</p>
              {connectionStatus === "disconnected" && (
                <button
                  type="button"
                  onClick={reconnect}
                  className="mt-4 rounded-xl bg-crimson-500 px-4 py-2 text-xs font-bold text-snow-50 transition hover:bg-crimson-400"
                >
                  {t("conn.retry")}
                </button>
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
            onNextRound={actions.nextRound}
            onResetMatch={actions.resetMatch}
            onBackToLobby={actions.backToLobby}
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
