import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PartySocket from "partysocket";
import type { CloseEvent as PartyCloseEvent } from "partysocket/ws";
import type {
  ClientMessage,
  JoinIntent,
  MapEventPayload,
  PlayerPublic,
  ReactionEmoji,
  RoomSettings,
  RoomStateSnapshot,
  ServerMessage,
  SystemEventCode,
} from "../../shared/types";

export type ConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export type SeekResultPayload = Extract<ServerMessage, { type: "SEEK_RESULT" }>;

export interface SeekPingItem {
  id: string;
  hit: boolean;
  x: number;
  y: number;
  timestamp: number;
}

export interface FloatingReactionItem {
  id: string;
  emoji: ReactionEmoji;
  senderName: string;
  timestamp: number;
  offsetX: number;
}

export interface TauntItem {
  id: string;
  x: number;
  y: number;
  timestamp: number;
}

interface UseRoomConnectionOptions {
  roomCode: string | null;
  intent: JoinIntent;
  playerName: string;
  propId: string;
  onSeekResult?: (msg: SeekResultPayload) => void;
  onTauntTriggered?: (taunt: TauntItem) => void;
  onMapEvent?: (event: MapEventPayload) => void;
  onSystemEvent?: (code: SystemEventCode, actorName?: string) => void;
  onErrorMessage?: (message: string) => void;
  onRoomNotFound?: (code: string, message: string) => void;
}

const PLAYER_ID_KEY = "santaseek_player_id";
const PARTY_NAME = "santa-seek-room";
const PING_TTL_MS = 2600;
const REACTION_TTL_MS = 3200;
const TAUNT_TTL_MS = 3000;

function getOrCreatePlayerId(): string {
  try {
    const existing = sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function useRoomConnection({
  roomCode,
  intent,
  playerName,
  propId,
  onSeekResult,
  onTauntTriggered,
  onMapEvent,
  onSystemEvent,
  onErrorMessage,
  onRoomNotFound,
}: UseRoomConnectionOptions) {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const socketRef = useRef<PartySocket | null>(null);
  const hasConnectedOnceRef = useRef(false);
  const hasJoinedRoomRef = useRef(false);
  const rejectedRef = useRef(false);

  const intentRef = useRef(intent);
  intentRef.current = intent;

  const profileRef = useRef({ playerName, propId });
  profileRef.current = { playerName, propId };

  const callbacksRef = useRef({
    onSeekResult,
    onTauntTriggered,
    onMapEvent,
    onSystemEvent,
    onErrorMessage,
    onRoomNotFound,
  });
  callbacksRef.current = {
    onSeekResult,
    onTauntTriggered,
    onMapEvent,
    onSystemEvent,
    onErrorMessage,
    onRoomNotFound,
  };

  const [roomState, setRoomState] = useState<RoomStateSnapshot | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("idle");
  const [clockOffset, setClockOffset] = useState(0);
  const [recentPings, setRecentPings] = useState<SeekPingItem[]>([]);
  const [recentReactions, setRecentReactions] = useState<
    FloatingReactionItem[]
  >([]);
  const [recentTaunts, setRecentTaunts] = useState<TauntItem[]>([]);
  const [recentMapEvents, setRecentMapEvents] = useState<MapEventPayload[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const send = useCallback((msg: ClientMessage) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(msg));
    return true;
  }, []);

  useEffect(() => {
    if (!roomCode) {
      socketRef.current = null;
      hasConnectedOnceRef.current = false;
      hasJoinedRoomRef.current = false;
      rejectedRef.current = false;
      setRoomState(null);
      setConnectionStatus("idle");
      setRecentPings([]);
      setRecentReactions([]);
      setRecentTaunts([]);
      setRecentMapEvents([]);
      setLastError(null);
      return;
    }

    const host = import.meta.env.VITE_PARTYKIT_HOST || "127.0.0.1:1999";
    hasConnectedOnceRef.current = false;
    hasJoinedRoomRef.current = false;
    rejectedRef.current = false;
    setConnectionStatus("connecting");
    setLastError(null);

    const socket = new PartySocket({
      host,
      party: PARTY_NAME,
      room: roomCode.toLowerCase(),
      id: playerId,
    });
    socketRef.current = socket;

    const handleOpen = () => {
      hasConnectedOnceRef.current = true;
      setConnectionStatus("connected");
      setLastError(null);
      const effectiveIntent: JoinIntent = hasJoinedRoomRef.current
        ? "join"
        : intentRef.current;
      socket.send(
        JSON.stringify({
          type: "JOIN",
          playerId,
          name: profileRef.current.playerName,
          propId: profileRef.current.propId,
          intent: effectiveIntent,
        } satisfies ClientMessage)
      );
      socket.send(
        JSON.stringify({
          type: "PING",
          clientTime: Date.now(),
        } satisfies ClientMessage)
      );
    };

    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== "string") return;
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data) as ServerMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case "ROOM_STATE":
          hasJoinedRoomRef.current = true;
          setRoomState(msg.state);
          setClockOffset(msg.state.serverNow - Date.now());
          if (msg.state.phase !== "SEEKING") {
            setRecentMapEvents([]);
          }
          break;
        case "PONG": {
          const rtt = Date.now() - msg.clientTime;
          const estimatedServerNow = msg.serverNow + rtt / 2;
          setClockOffset(estimatedServerNow - Date.now());
          break;
        }
        case "SEEK_RESULT": {
          const ping: SeekPingItem = {
            id: msg.id,
            hit: msg.hit,
            x: msg.x,
            y: msg.y,
            timestamp: Date.now(),
          };
          setRecentPings((prev) => [...prev.slice(-18), ping]);
          window.setTimeout(() => {
            setRecentPings((prev) => prev.filter((p) => p.id !== ping.id));
          }, PING_TTL_MS);
          callbacksRef.current.onSeekResult?.(msg);
          break;
        }
        case "REACTION_BROADCAST": {
          const item: FloatingReactionItem = {
            id: msg.id,
            emoji: msg.emoji,
            senderName: msg.senderName,
            timestamp: Date.now(),
            offsetX: Math.round((Math.random() - 0.5) * 44),
          };
          setRecentReactions((prev) => [...prev.slice(-14), item]);
          window.setTimeout(() => {
            setRecentReactions((prev) => prev.filter((r) => r.id !== item.id));
          }, REACTION_TTL_MS);
          break;
        }
        case "TAUNT_TRIGGERED": {
          const taunt: TauntItem = {
            id: msg.id,
            x: msg.x,
            y: msg.y,
            timestamp: Date.now(),
          };
          setRecentTaunts((prev) => [...prev.slice(-8), taunt]);
          window.setTimeout(() => {
            setRecentTaunts((prev) => prev.filter((t) => t.id !== taunt.id));
          }, TAUNT_TTL_MS);
          callbacksRef.current.onTauntTriggered?.(taunt);
          break;
        }
        case "MAP_EVENT": {
          const evt = msg.event;
          setRecentMapEvents((prev) => [...prev.slice(-5), evt]);
          window.setTimeout(() => {
            setRecentMapEvents((prev) => prev.filter((item) => item.id !== evt.id));
          }, evt.durationMs + 400);
          callbacksRef.current.onMapEvent?.(evt);
          break;
        }
        case "SYSTEM_EVENT":
          callbacksRef.current.onSystemEvent?.(msg.code, msg.actorName);
          break;
        case "ERROR":
          setLastError(msg.message);
          if (msg.code === "ROOM_NOT_FOUND") {
            rejectedRef.current = true;
            socket.close();
            callbacksRef.current.onRoomNotFound?.(msg.code, msg.message);
            break;
          }
          callbacksRef.current.onErrorMessage?.(msg.message);
          break;
        default:
          break;
      }
    };

    const handleClose = (event: PartyCloseEvent) => {
      if (rejectedRef.current) return;
      if (event.code === 4004) {
        rejectedRef.current = true;
        socket.close();
        callbacksRef.current.onRoomNotFound?.(
          "ROOM_NOT_FOUND",
          "Room not found or already closed."
        );
        return;
      }
      setConnectionStatus(
        hasConnectedOnceRef.current ? "reconnecting" : "disconnected"
      );
    };

    const handleError = () => {
      if (rejectedRef.current) return;
      setConnectionStatus(
        hasConnectedOnceRef.current ? "reconnecting" : "disconnected"
      );
    };

    socket.addEventListener("open", handleOpen);
    socket.addEventListener("message", handleMessage);
    socket.addEventListener("close", handleClose);
    socket.addEventListener("error", handleError);

    return () => {
      socket.removeEventListener("open", handleOpen);
      socket.removeEventListener("message", handleMessage);
      socket.removeEventListener("close", handleClose);
      socket.removeEventListener("error", handleError);
      socket.close();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [roomCode, playerId, reconnectNonce]);

  const me: PlayerPublic | null = useMemo(() => {
    if (!roomState) return null;
    return roomState.players.find((p) => p.id === playerId) ?? null;
  }, [roomState, playerId]);

  const actions = useMemo(
    () => ({
      updateProfile: (patch: { name?: string; propId?: string }) =>
        send({ type: "UPDATE_PROFILE", ...patch }),
      updateName: (name: string) => send({ type: "UPDATE_NAME", name }),
      selectProp: (propId: string) => send({ type: "SELECT_PROP", propId }),
      updateSettings: (settings: Partial<RoomSettings>) =>
        send({ type: "UPDATE_SETTINGS", settings }),
      startGame: () => send({ type: "START_GAME" }),
      setPlacement: (x: number, y: number, rotation: number) =>
        send({ type: "SET_PLACEMENT", x, y, rotation }),
      confirmPlacement: () => send({ type: "CONFIRM_PLACEMENT" }),
      seekClick: (x: number, y: number) => send({ type: "SEEK_CLICK", x, y }),
      sendReaction: (emoji: ReactionEmoji) =>
        send({ type: "SEND_REACTION", emoji }),
      castBlizzard: (x: number, y: number) =>
        send({ type: "CAST_BLIZZARD", x, y }),
      triggerTaunt: () => send({ type: "TRIGGER_TAUNT" }),
      nextRound: () => send({ type: "NEXT_ROUND" }),
      showPodium: () => send({ type: "SHOW_PODIUM" }),
      playAgain: () => send({ type: "PLAY_AGAIN" }),
      returnToLobby: () => send({ type: "RETURN_TO_LOBBY" }),
      backToLobby: () => send({ type: "BACK_TO_LOBBY" }),
      resetMatch: () => send({ type: "RESET_MATCH" }),
      forceEndRound: () => send({ type: "FORCE_END_ROUND" }),
      leaveRoom: () => {
        send({ type: "LEAVE" });
      },
    }),
    [send]
  );

  const reconnect = useCallback(() => {
    setReconnectNonce((n) => n + 1);
  }, []);

  return {
    roomState,
    connectionStatus,
    playerId,
    me,
    clockOffset,
    recentPings,
    recentReactions,
    recentTaunts,
    recentMapEvents,
    lastError,
    actions,
    reconnect,
  };
}
