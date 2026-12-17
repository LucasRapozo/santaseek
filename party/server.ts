import {
  Server,
  routePartykitRequest,
  type Connection,
  type ConnectionContext,
  type WSMessage,
} from "partyserver";
import {
  GAME_CONSTANTS,
  REACTION_EMOJIS,
  type ActiveBlizzard,
  type ClientMessage,
  type HealthResponse,
  type JoinIntent,
  type MapEventKind,
  type MapEventPayload,
  type PlayerPublic,
  type PropPlacement,
  type ReactionEmoji,
  type RoomPhase,
  type RoomSettings,
  type RoomStateSnapshot,
  type RoundResultsSummary,
  type RoundScoreEntry,
  type ServerMessage,
  type SystemEventCode,
} from "../shared/types";

interface InternalPlayer {
  id: string;
  name: string;
  propId: string;
  score: number;
  connected: boolean;
  joinedAt: number;
}

const HOST_TRANSFER_GRACE_MS = 4000;
const LOBBY_DISCONNECT_CLEANUP_MS = 20000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeName(raw: string | undefined, fallback: string): string {
  const cleaned = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) return fallback;
  return cleaned.slice(0, GAME_CONSTANTS.MAX_NAME_LENGTH);
}

function sanitizePropId(raw: string | undefined): string {
  const cleaned = (raw ?? "").trim();
  return cleaned || GAME_CONSTANTS.DEFAULT_PROP_ID;
}

export interface Env {
  SantaSeekRoom: DurableObjectNamespace<SantaSeekServer>;
}

export class SantaSeekServer extends Server<Env> {
  static options = {
    hibernate: false,
  };

  private players = new Map<string, InternalPlayer>();
  private connToPlayer = new Map<string, string>();
  private playerToConn = new Map<string, Connection>();
  private placements = new Map<string, PropPlacement>();
  private activeHiderIds = new Set<string>();
  private pastSeekerIds = new Set<string>();

  private hostTransferTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private lobbyCleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private blizzardCleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private mapEventTimers: ReturnType<typeof setTimeout>[] = [];
  private emptyRoomCleanupTimer: ReturnType<typeof setTimeout> | null = null;
  private phaseTimeout: ReturnType<typeof setTimeout> | null = null;

  private isInitialized = false;
  private phase: RoomPhase = "LOBBY";
  private roundNumber = 0;
  private mapSeed = SantaSeekServer.generateMapSeed();
  private hostId: string | null = null;
  private seekerId: string | null = null;
  private phaseStartedAt: number | null = null;
  private phaseEndsAt: number | null = null;
  private podiumStartedAt: number | null = null;
  private seekerCooldownUntil = 0;
  private seekerLivesMax: number | null = GAME_CONSTANTS.DEFAULT_SEEKER_LIVES;
  private seekerLivesRemaining: number | null = GAME_CONSTANTS.DEFAULT_SEEKER_LIVES;
  private seekerFindsCount = 0;
  private activeBlizzards: ActiveBlizzard[] = [];
  private blizzardUsedIds = new Set<string>();
  private tauntedIds = new Set<string>();
  private tauntCooldowns = new Map<string, number>();
  private reactionCooldowns = new Map<string, number>();
  private roundResults: RoundResultsSummary | null = null;

  private static readonly BUILTIN_MAP_ASPECT_RATIOS: Record<string, number> = {
    "christmas-village": 16 / 9,
    "santa-workshop": 16 / 9,
    "polar-station": 16 / 9,
  };

  private static readonly MAP_EVENT_DURATIONS_MS: Record<MapEventKind, number> = {
    santa_sleigh: 7200,
    santa_chimney: 6600,
    frozen_mariah: 5400,
    frozen_teteu: 5200,
    holiday_truck: 8000,
    polar_bear: 5600,
    home_alone: 3600,
    grinch_steal: 5600,
    train_steam: 4600,
    decoy_speech: 3400,
    blackout_fireworks: 4000,
    blackout_lights_party: 4500,
    blackout_shooting_stars: 4000,
    blackout_glowing_eyes: 4000,
    blackout_fireflies: 5000,
  };

  private static readonly BLACKOUT_EVENT_POOLS: Record<string, MapEventKind[]> = {
    "christmas-village": [
      "blackout_fireworks",
      "blackout_lights_party",
      "blackout_shooting_stars",
      "blackout_glowing_eyes",
      "blackout_fireflies",
    ],
    "santa-workshop": [
      "blackout_fireworks",
      "blackout_lights_party",
      "blackout_glowing_eyes",
      "blackout_fireflies",
    ],
    "polar-station": [
      "blackout_fireworks",
      "blackout_lights_party",
      "blackout_shooting_stars",
      "blackout_glowing_eyes",
      "blackout_fireflies",
    ],
  };

  private static readonly MEME_EVENT_WEIGHTS: Record<
    string,
    Array<{ kind: MapEventKind; weight: number }>
  > = {
    "christmas-village": [
      { kind: "frozen_mariah", weight: 3 },
      { kind: "frozen_teteu", weight: 3 },
      { kind: "holiday_truck", weight: 2 },
      { kind: "polar_bear", weight: 2 },
      { kind: "home_alone", weight: 2 },
      { kind: "decoy_speech", weight: 2 },
    ],
    "santa-workshop": [
      { kind: "grinch_steal", weight: 4 },
      { kind: "decoy_speech", weight: 2 },
    ],
    "polar-station": [
      { kind: "frozen_mariah", weight: 3 },
      { kind: "frozen_teteu", weight: 3 },
      { kind: "polar_bear", weight: 2 },
      { kind: "train_steam", weight: 2 },
      { kind: "decoy_speech", weight: 2 },
    ],
  };

  private static generateMapSeed(): number {
    return (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1;
  }

  private static createDefaultSettings(): RoomSettings {
    return {
      mapId: GAME_CONSTANTS.DEFAULT_MAP_ID,
      mapAspectRatio: GAME_CONSTANTS.DEFAULT_MAP_ASPECT_RATIO,
      hidingDuration: 35,
      seekingDuration: 120,
      seekerMode: "sequential",
      maxRounds: null,
      seekerLives: GAME_CONSTANTS.DEFAULT_SEEKER_LIVES,
      blackoutSeconds: GAME_CONSTANTS.DEFAULT_BLACKOUT_SECONDS,
      decoyCountPerProp: GAME_CONSTANTS.DEFAULT_DECOYS_PER_PROP,
    };
  }

  private settings: RoomSettings = SantaSeekServer.createDefaultSettings();

  onRequest(req: Request): Response {
    if (req.method === "GET") {
      const payload: HealthResponse = {
        ok: true,
        service: "santaseek-party",
        room: this.name,
      };
      return Response.json(payload);
    }
    return new Response("Method Not Allowed", { status: 405 });
  }

  onConnect(_conn: Connection, _ctx: ConnectionContext): void {
    // Client sends JOIN immediately upon opening to bind persistent playerId.
  }

  onMessage(sender: Connection, message: WSMessage): void {
    if (typeof message !== "string") return;

    let parsed: ClientMessage;
    try {
      parsed = JSON.parse(message) as ClientMessage;
    } catch {
      this.sendToConnection(sender, {
        type: "ERROR",
        code: "INVALID_JSON",
        message: "Malformed message payload.",
      });
      return;
    }

    if (!parsed || typeof parsed.type !== "string") return;

    switch (parsed.type) {
      case "PING":
        this.sendToConnection(sender, {
          type: "PONG",
          clientTime: parsed.clientTime,
          serverNow: Date.now(),
        });
        break;
      case "JOIN":
        this.handleJoin(
          sender,
          parsed.playerId,
          parsed.name,
          parsed.propId,
          parsed.intent
        );
        break;
      case "UPDATE_PROFILE":
        this.handleUpdateProfile(sender, parsed.name, parsed.propId);
        break;
      case "UPDATE_NAME":
        this.handleUpdateName(sender, parsed.name);
        break;
      case "SELECT_PROP":
        this.handleSelectProp(sender, parsed.propId);
        break;
      case "UPDATE_SETTINGS":
        this.handleUpdateSettings(sender, parsed.settings);
        break;
      case "START_GAME":
        this.handleStartGame(sender);
        break;
      case "SET_PLACEMENT":
        this.handleSetPlacement(sender, parsed.x, parsed.y, parsed.rotation);
        break;
      case "CONFIRM_PLACEMENT":
        this.handleConfirmPlacement(sender);
        break;
      case "SEEK_CLICK":
        this.handleSeekClick(sender, parsed.x, parsed.y);
        break;
      case "SEND_REACTION":
        this.handleSendReaction(sender, parsed.emoji);
        break;
      case "CAST_BLIZZARD":
        this.handleCastBlizzard(sender, parsed.x, parsed.y);
        break;
      case "TRIGGER_TAUNT":
        this.handleTriggerTaunt(sender);
        break;
      case "NEXT_ROUND":
        this.handleNextRound(sender);
        break;
      case "SHOW_PODIUM":
        this.handleShowPodium(sender);
        break;
      case "PLAY_AGAIN":
      case "RESET_MATCH":
        this.handleResetMatch(sender);
        break;
      case "RETURN_TO_LOBBY":
      case "BACK_TO_LOBBY":
        this.handleBackToLobby(sender);
        break;
      case "FORCE_END_ROUND":
        this.handleForceEndRound(sender);
        break;
      case "LEAVE":
        this.handleLeave(sender);
        break;
      default:
        break;
    }
  }

  onClose(conn: Connection): void {
    const playerId = this.connToPlayer.get(conn.id);
    if (!playerId) return;

    this.connToPlayer.delete(conn.id);
    const currentConn = this.playerToConn.get(playerId);
    if (currentConn && currentConn.id !== conn.id) {
      // Player already reconnected on a newer socket.
      return;
    }
    this.playerToConn.delete(playerId);

    const player = this.players.get(playerId);
    if (!player) return;

    player.connected = false;

    if (
      playerId === this.seekerId &&
      (this.phase === "HIDING" || this.phase === "SEEKING")
    ) {
      this.broadcastEvent("SEEKER_DISCONNECTED", player.name);
    }

    if (playerId === this.hostId) {
      this.scheduleHostTransfer(playerId);
    }

    if (this.phase === "LOBBY") {
      this.scheduleLobbyCleanup(playerId);
    } else if (this.getConnectedPlayers().length === 0) {
      this.scheduleEmptyRoomCleanup();
    }

    this.broadcastState();
  }

  onAlarm(): void {
    if (this.phaseEndsAt === null) return;
    if (Date.now() + 50 >= this.phaseEndsAt) {
      this.handlePhaseTimeout(this.roundNumber, this.phase);
    } else {
      // Re-arm if alarm fired slightly early.
      void this.ctx.storage.setAlarm(this.phaseEndsAt);
    }
  }

  private handleJoin(
    conn: Connection,
    rawPlayerId: string,
    rawName: string,
    rawPropId: string,
    rawIntent?: JoinIntent
  ): void {
    const playerId = (rawPlayerId ?? "").trim();
    if (!playerId) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_PLAYER_ID",
        message: "Missing player identifier.",
      });
      return;
    }

    const intent: JoinIntent = rawIntent === "create" ? "create" : "join";
    if (intent === "join" && (!this.isInitialized || this.players.size === 0)) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "ROOM_NOT_FOUND",
        message: "Room not found or already closed.",
      });
      try {
        conn.close(4004, "ROOM_NOT_FOUND");
      } catch {
        // Ignore socket close errors.
      }
      return;
    }

    if (intent === "create") {
      this.isInitialized = true;
    }

    // Bind socket <-> playerId and cancel any pending disconnect timers.
    this.clearEmptyRoomCleanupTimer();
    this.clearTimerMapEntry(this.hostTransferTimers, playerId);
    this.clearTimerMapEntry(this.lobbyCleanupTimers, playerId);

    const previousConn = this.playerToConn.get(playerId);
    if (previousConn && previousConn.id !== conn.id) {
      this.connToPlayer.delete(previousConn.id);
    }

    this.connToPlayer.set(conn.id, playerId);
    this.playerToConn.set(playerId, conn);

    const existing = this.players.get(playerId);
    if (existing) {
      existing.connected = true;
      if (this.phase === "LOBBY") {
        existing.name = sanitizeName(rawName, existing.name);
        existing.propId = sanitizePropId(rawPropId);
      }
      if (!this.hostId || !this.players.get(this.hostId)?.connected) {
        this.hostId = playerId;
      }
      this.broadcastState();
      return;
    }

    const fallbackName = `Player ${this.players.size + 1}`;
    const player: InternalPlayer = {
      id: playerId,
      name: sanitizeName(rawName, fallbackName),
      propId: sanitizePropId(rawPropId),
      score: 0,
      connected: true,
      joinedAt: Date.now(),
    };

    this.players.set(playerId, player);

    if (!this.hostId || !this.players.get(this.hostId)?.connected) {
      this.hostId = playerId;
    }

    this.broadcastEvent("PLAYER_JOINED", player.name);
    this.broadcastState();
  }

  private syncRoundResultsName(playerId: string, nextName: string): void {
    if (this.phase !== "ROUND_RESULTS" || !this.roundResults) return;
    if (this.roundResults.seekerId === playerId) {
      this.roundResults.seekerName = nextName;
    }
    for (const entry of this.roundResults.scores) {
      if (entry.playerId === playerId) {
        entry.playerName = nextName;
      }
    }
  }

  private handleUpdateProfile(
    conn: Connection,
    name?: string,
    propId?: string
  ): void {
    const player = this.getPlayerByConn(conn);
    if (!player) return;

    if (this.phase !== "LOBBY" && this.phase !== "ROUND_RESULTS") {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_PHASE",
        message: "Profile can only be updated in the lobby or between rounds.",
      });
      return;
    }

    if (name !== undefined) {
      player.name = sanitizeName(name, player.name);
      this.syncRoundResultsName(player.id, player.name);
    }
    if (propId !== undefined) {
      player.propId = sanitizePropId(propId);
    }

    this.broadcastState();
  }

  private handleUpdateName(conn: Connection, rawName: string): void {
    const player = this.getPlayerByConn(conn);
    if (!player) return;

    if (this.phase !== "LOBBY" && this.phase !== "ROUND_RESULTS") {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_PHASE",
        message: "Nickname can only be changed in the lobby or between rounds.",
      });
      return;
    }

    const trimmed = (rawName ?? "").trim().replace(/\s+/g, " ");
    if (trimmed.length < 1 || trimmed.length > GAME_CONSTANTS.MAX_NAME_LENGTH) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_NAME",
        message: "Nickname must be between 1 and 20 characters.",
      });
      return;
    }

    player.name = trimmed;
    this.syncRoundResultsName(player.id, trimmed);
    this.broadcastState();
  }

  private handleSelectProp(conn: Connection, rawPropId: string): void {
    const player = this.getPlayerByConn(conn);
    if (!player) return;

    if (this.phase !== "LOBBY" && this.phase !== "ROUND_RESULTS") {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_PHASE",
        message: "Prop can only be changed in the lobby or between rounds.",
      });
      return;
    }

    const cleaned = (rawPropId ?? "").trim();
    if (!cleaned) return;

    player.propId = cleaned;
    this.broadcastState();
  }

  private handleUpdateSettings(
    conn: Connection,
    patch: Partial<RoomSettings>
  ): void {
    const player = this.getPlayerByConn(conn);
    if (!player) return;

    if (player.id !== this.hostId) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NOT_HOST",
        message: "Only the host can change room settings.",
      });
      return;
    }

    if (this.phase !== "LOBBY") {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "INVALID_PHASE",
        message: "Settings can only be changed in the lobby.",
      });
      return;
    }

    if (typeof patch.mapId === "string" && patch.mapId.trim()) {
      const nextMapId = patch.mapId.trim();
      this.settings.mapId = nextMapId;
      if (
        patch.mapAspectRatio === undefined &&
        nextMapId in SantaSeekServer.BUILTIN_MAP_ASPECT_RATIOS
      ) {
        this.settings.mapAspectRatio =
          SantaSeekServer.BUILTIN_MAP_ASPECT_RATIOS[nextMapId];
      }
    }
    if (
      typeof patch.mapAspectRatio === "number" &&
      Number.isFinite(patch.mapAspectRatio)
    ) {
      this.settings.mapAspectRatio = clamp(patch.mapAspectRatio, 0.4, 3.0);
    }
    if (
      typeof patch.hidingDuration === "number" &&
      Number.isFinite(patch.hidingDuration)
    ) {
      this.settings.hidingDuration = Math.round(
        clamp(patch.hidingDuration, 10, 120)
      );
    }
    if (
      typeof patch.seekingDuration === "number" &&
      Number.isFinite(patch.seekingDuration)
    ) {
      this.settings.seekingDuration = Math.round(
        clamp(patch.seekingDuration, 30, 300)
      );
    }
    if (
      patch.seekerMode === "sequential" ||
      patch.seekerMode === "random"
    ) {
      this.settings.seekerMode = patch.seekerMode;
    }
    if (patch.maxRounds === null || patch.maxRounds === 0) {
      this.settings.maxRounds = null;
    } else if (
      typeof patch.maxRounds === "number" &&
      Number.isFinite(patch.maxRounds)
    ) {
      this.settings.maxRounds = Math.round(
        clamp(
          patch.maxRounds,
          GAME_CONSTANTS.MIN_CUSTOM_ROUNDS,
          GAME_CONSTANTS.MAX_CUSTOM_ROUNDS
        )
      );
    }
    if (patch.seekerLives === null) {
      this.settings.seekerLives = null;
    } else if (
      typeof patch.seekerLives === "number" &&
      Number.isFinite(patch.seekerLives)
    ) {
      this.settings.seekerLives = Math.round(
        clamp(
          patch.seekerLives,
          GAME_CONSTANTS.MIN_SEEKER_LIVES,
          GAME_CONSTANTS.MAX_SEEKER_LIVES
        )
      );
    }
    if (
      typeof patch.blackoutSeconds === "number" &&
      Number.isFinite(patch.blackoutSeconds)
    ) {
      this.settings.blackoutSeconds = Math.round(
        clamp(patch.blackoutSeconds, 0, GAME_CONSTANTS.MAX_BLACKOUT_SECONDS)
      );
    }
    if (
      patch.decoyCountPerProp === 7 ||
      patch.decoyCountPerProp === 9 ||
      patch.decoyCountPerProp === 11
    ) {
      this.settings.decoyCountPerProp = patch.decoyCountPerProp;
    }

    this.broadcastState();
  }

  private handleStartGame(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player) return;

    if (player.id !== this.hostId) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NOT_HOST",
        message: "Only the host can start the game.",
      });
      return;
    }

    if (this.phase !== "LOBBY") return;

    const connectedPlayers = this.getConnectedPlayers();
    if (connectedPlayers.length < GAME_CONSTANTS.MIN_PLAYERS_TO_START) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NOT_ENOUGH_PLAYERS",
        message: "At least 2 connected players are required to start.",
      });
      return;
    }

    for (const p of this.players.values()) {
      p.score = 0;
    }
    this.roundNumber = 0;
    this.pastSeekerIds.clear();
    this.seekerId = null;

    this.startNewRound();
  }

  private handleSetPlacement(
    conn: Connection,
    x: number,
    y: number,
    rotation: number
  ): void {
    if (this.phase !== "HIDING") return;

    const player = this.getPlayerByConn(conn);
    if (!player || !this.activeHiderIds.has(player.id)) return;

    const existing = this.placements.get(player.id);
    if (existing?.confirmed) return;

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(rotation)
    ) {
      return;
    }

    const margin = GAME_CONSTANTS.PLACEMENT_MARGIN;
    const clampedX = clamp(x, margin, 1 - margin);
    const clampedY = clamp(y, margin, 1 - margin);
    const clampedRot = Math.round(
      clamp(rotation, GAME_CONSTANTS.MIN_ROTATION, GAME_CONSTANTS.MAX_ROTATION)
    );

    this.placements.set(player.id, {
      playerId: player.id,
      propId: player.propId,
      x: clampedX,
      y: clampedY,
      rotation: clampedRot,
      confirmed: false,
      found: false,
      foundAt: null,
      foundBy: null,
      hasTaunted: existing?.hasTaunted ?? false,
    });

    this.broadcastState();
  }

  private handleConfirmPlacement(conn: Connection): void {
    if (this.phase !== "HIDING") return;

    const player = this.getPlayerByConn(conn);
    if (!player || !this.activeHiderIds.has(player.id)) return;

    const placement = this.placements.get(player.id);
    if (!placement) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NO_PLACEMENT",
        message: "Place your prop on the map before confirming.",
      });
      return;
    }

    if (placement.confirmed) return;
    placement.confirmed = true;

    const allConnectedHidersConfirmed = Array.from(this.activeHiderIds).every(
      (hiderId) => {
        const hider = this.players.get(hiderId);
        if (!hider?.connected) return true;
        return this.placements.get(hiderId)?.confirmed === true;
      }
    );

    if (allConnectedHidersConfirmed && this.activeHiderIds.size > 0) {
      this.broadcastEvent("ALL_READY");
      this.transitionToSeeking();
      return;
    }

    this.broadcastState();
  }

  private handleSeekClick(conn: Connection, x: number, y: number): void {
    if (this.phase !== "SEEKING") return;

    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.seekerId) return;

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1
    ) {
      return;
    }

    const now = Date.now();
    if (now < this.seekerCooldownUntil) {
      return;
    }

    const clickX = clamp(x, 0, 1);
    const clickY = clamp(y, 0, 1);

    let bestHit: PropPlacement | null = null;
    let bestDist = Infinity;

    for (const placement of this.placements.values()) {
      if (placement.found) continue;
      const dx = clickX - placement.x;
      const dy = (clickY - placement.y) / this.settings.mapAspectRatio;
      const dist = Math.hypot(dx, dy);
      if (dist <= GAME_CONSTANTS.HIT_RADIUS_X && dist < bestDist) {
        bestDist = dist;
        bestHit = placement;
      }
    }

    const eventId = `${now}-${Math.random().toString(36).slice(2, 8)}`;

    if (bestHit) {
      bestHit.found = true;
      bestHit.foundAt = now;
      bestHit.foundBy = player.id;
      this.seekerFindsCount += 1;

      let lifeRecovered = false;
      if (
        this.seekerFindsCount % GAME_CONSTANTS.FINDS_PER_LIFE_RECOVERY === 0 &&
        this.seekerLivesMax !== null &&
        this.seekerLivesRemaining !== null &&
        this.seekerLivesRemaining < this.seekerLivesMax
      ) {
        this.seekerLivesRemaining += 1;
        lifeRecovered = true;
        this.broadcastEvent("LIFE_RECOVERED", player.name);
      }

      const hider = this.players.get(bestHit.playerId);
      const resultMsg: ServerMessage = {
        type: "SEEK_RESULT",
        id: eventId,
        hit: true,
        x: bestHit.x,
        y: bestHit.y,
        seekerId: player.id,
        seekerName: player.name,
        cooldownUntil: 0,
        timestamp: now,
        livesRemaining: this.seekerLivesRemaining,
        lifeRecovered,
        revealedPlacement: { ...bestHit },
        hiderName: hider?.name ?? "Hider",
        propId: bestHit.propId,
      };
      this.broadcastMessage(resultMsg);

      const remaining = this.getRemainingHiddenCount();
      if (remaining === 0) {
        this.transitionToRoundResults("all_found", now);
        return;
      }

      this.broadcastState();
      return;
    }

    this.seekerCooldownUntil = now + GAME_CONSTANTS.MISS_COOLDOWN_MS;
    let lifeLost = false;
    if (this.seekerLivesRemaining !== null) {
      this.seekerLivesRemaining = Math.max(0, this.seekerLivesRemaining - 1);
      lifeLost = true;
    }

    const missMsg: ServerMessage = {
      type: "SEEK_RESULT",
      id: eventId,
      hit: false,
      x: clickX,
      y: clickY,
      seekerId: player.id,
      seekerName: player.name,
      cooldownUntil: this.seekerCooldownUntil,
      timestamp: now,
      livesRemaining: this.seekerLivesRemaining,
      lifeLost,
    };
    this.broadcastMessage(missMsg);

    if (this.seekerLivesRemaining === 0) {
      this.broadcastEvent("OUT_OF_LIVES", player.name);
      this.transitionToRoundResults("out_of_lives", now);
      return;
    }

    this.broadcastState();
  }

  private handleSendReaction(conn: Connection, emoji: ReactionEmoji): void {
    if (this.phase !== "SEEKING" && this.phase !== "ROUND_RESULTS") return;

    const player = this.getPlayerByConn(conn);
    if (!player) return;
    if (this.phase === "SEEKING" && player.id === this.seekerId) return;
    if (!REACTION_EMOJIS.includes(emoji)) return;

    const now = Date.now();
    const cooldownUntil = this.reactionCooldowns.get(player.id) ?? 0;
    if (now < cooldownUntil) return;

    this.reactionCooldowns.set(
      player.id,
      now + GAME_CONSTANTS.REACTION_COOLDOWN_MS
    );

    this.broadcastMessage({
      type: "REACTION_BROADCAST",
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      emoji,
      senderName: player.name,
      timestamp: now,
    });
  }

  private handleCastBlizzard(conn: Connection, x: number, y: number): void {
    if (this.phase !== "SEEKING") return;

    const player = this.getPlayerByConn(conn);
    if (!player || !this.activeHiderIds.has(player.id)) return;

    const placement = this.placements.get(player.id);
    if (!placement || placement.found) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "BLIZZARD_FOUND",
        message: "Found players cannot cast Blizzard.",
      });
      return;
    }

    if (this.blizzardUsedIds.has(player.id)) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "BLIZZARD_USED",
        message: "Blizzard already used this round.",
      });
      return;
    }

    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      return;
    }

    const now = Date.now();
    this.pruneExpiredBlizzards(now);
    if (this.activeBlizzards.length >= GAME_CONSTANTS.MAX_ACTIVE_BLIZZARDS) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "BLIZZARD_LIMIT",
        message: "Maximum active blizzards reached.",
      });
      return;
    }

    const radiusX = Math.sqrt(
      GAME_CONSTANTS.BLIZZARD_AREA_FRACTION /
        (Math.PI * this.settings.mapAspectRatio)
    );
    const id = `bliz-${now}-${Math.random().toString(36).slice(2, 8)}`;
    const endsAt = now + GAME_CONSTANTS.BLIZZARD_DURATION_MS;

    this.blizzardUsedIds.add(player.id);
    this.activeBlizzards.push({
      id,
      casterId: player.id,
      casterName: player.name,
      x: clamp(x, 0, 1),
      y: clamp(y, 0, 1),
      radiusX,
      startedAt: now,
      endsAt,
    });

    const cleanupTimer = setTimeout(() => {
      this.blizzardCleanupTimers.delete(id);
      this.activeBlizzards = this.activeBlizzards.filter((b) => b.id !== id);
      if (this.phase === "SEEKING") {
        this.broadcastState();
      }
    }, GAME_CONSTANTS.BLIZZARD_DURATION_MS);
    this.blizzardCleanupTimers.set(id, cleanupTimer);

    this.broadcastEvent("BLIZZARD_CAST", player.name);
    this.broadcastState();
  }

  private handleTriggerTaunt(conn: Connection): void {
    if (this.phase !== "SEEKING") return;

    const player = this.getPlayerByConn(conn);
    if (!player || !this.activeHiderIds.has(player.id)) return;

    const placement = this.placements.get(player.id);
    if (!placement || placement.found) return;

    const now = Date.now();
    const cooldownUntil = this.tauntCooldowns.get(player.id) ?? 0;
    if (now < cooldownUntil) return;

    // Sample a random point on the server inside an 8% map radius disk around the prop.
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * GAME_CONSTANTS.TAUNT_RADIUS_X;
    const margin = GAME_CONSTANTS.SAFE_MARGIN;
    const tx = clamp(
      placement.x + Math.cos(angle) * dist,
      margin,
      1 - margin
    );
    const ty = clamp(
      placement.y + Math.sin(angle) * dist * this.settings.mapAspectRatio,
      margin,
      1 - margin
    );

    placement.hasTaunted = true;
    this.tauntedIds.add(player.id);
    this.tauntCooldowns.set(
      player.id,
      now + GAME_CONSTANTS.TAUNT_COOLDOWN_MS
    );

    this.broadcastMessage({
      type: "TAUNT_TRIGGERED",
      id: `taunt-${now}-${Math.random().toString(36).slice(2, 8)}`,
      x: tx,
      y: ty,
      timestamp: now,
    });
    this.broadcastState();
  }

  private handleNextRound(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.hostId) return;
    if (this.phase !== "ROUND_RESULTS") return;

    if (
      this.settings.maxRounds !== null &&
      this.roundNumber >= this.settings.maxRounds
    ) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "MATCH_COMPLETE",
        message: "Maximum number of rounds reached.",
      });
      return;
    }

    if (this.getConnectedPlayers().length < GAME_CONSTANTS.MIN_PLAYERS_TO_START) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NOT_ENOUGH_PLAYERS",
        message: "At least 2 connected players are required.",
      });
      return;
    }

    this.startNewRound();
  }

  private handleShowPodium(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.hostId) return;
    if (this.phase !== "ROUND_RESULTS" || this.roundNumber < 1) return;

    this.clearPhaseTimers();
    this.clearBlizzardTimers();
    this.clearMapEventTimers();

    const now = Date.now();
    this.phase = "PODIUM";
    this.podiumStartedAt = now;
    this.phaseStartedAt = now;
    this.phaseEndsAt = null;
    this.activeBlizzards = [];
    this.seekerCooldownUntil = 0;

    this.broadcastState();
  }

  private handleResetMatch(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.hostId) return;
    if (this.phase !== "ROUND_RESULTS" && this.phase !== "PODIUM") return;

    if (this.getConnectedPlayers().length < GAME_CONSTANTS.MIN_PLAYERS_TO_START) {
      this.sendToConnection(conn, {
        type: "ERROR",
        code: "NOT_ENOUGH_PLAYERS",
        message: "At least 2 connected players are required.",
      });
      return;
    }

    for (const p of this.players.values()) {
      p.score = 0;
    }
    this.roundNumber = 0;
    this.pastSeekerIds.clear();
    this.seekerId = null;
    this.podiumStartedAt = null;

    this.startNewRound();
  }

  private handleBackToLobby(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.hostId) return;
    if (this.phase !== "ROUND_RESULTS" && this.phase !== "PODIUM") return;

    const shouldResetMatch =
      this.phase === "PODIUM" || Boolean(this.roundResults?.isMatchComplete);

    this.clearPhaseTimers();
    this.clearBlizzardTimers();
    this.clearMapEventTimers();

    if (shouldResetMatch) {
      for (const p of this.players.values()) {
        p.score = 0;
      }
      this.roundNumber = 0;
      this.pastSeekerIds.clear();
    }

    this.phase = "LOBBY";
    this.podiumStartedAt = null;
    this.seekerId = null;
    this.activeHiderIds.clear();
    this.placements.clear();
    this.blizzardUsedIds.clear();
    this.tauntedIds.clear();
    this.tauntCooldowns.clear();
    this.activeBlizzards = [];
    this.seekerLivesMax = this.settings.seekerLives;
    this.seekerLivesRemaining = this.settings.seekerLives;
    this.seekerFindsCount = 0;
    this.phaseStartedAt = null;
    this.phaseEndsAt = null;
    this.podiumStartedAt = null;
    this.seekerCooldownUntil = 0;
    this.roundResults = null;

    // Remove disconnected players when returning to lobby.
    for (const [id, p] of this.players.entries()) {
      if (!p.connected) {
        this.players.delete(id);
      }
    }

    if (this.players.size === 0) {
      this.resetRoomToUninitialized();
      return;
    }

    this.broadcastState();
  }

  private handleForceEndRound(conn: Connection): void {
    const player = this.getPlayerByConn(conn);
    if (!player || player.id !== this.hostId) return;

    if (this.phase === "HIDING") {
      this.autoPlaceMissingHiders();
      this.transitionToSeeking();
    } else if (this.phase === "SEEKING") {
      this.transitionToRoundResults("host_ended", Date.now());
    }
  }

  private handleLeave(conn: Connection): void {
    const playerId = this.connToPlayer.get(conn.id);
    if (!playerId) return;

    this.clearTimerMapEntry(this.hostTransferTimers, playerId);
    this.clearTimerMapEntry(this.lobbyCleanupTimers, playerId);

    this.connToPlayer.delete(conn.id);
    if (this.playerToConn.get(playerId)?.id === conn.id) {
      this.playerToConn.delete(playerId);
    }

    const player = this.players.get(playerId);
    if (!player) return;

    player.connected = false;
    if (this.phase === "LOBBY") {
      this.players.delete(playerId);
    }

    if (this.players.size === 0) {
      this.resetRoomToUninitialized();
      return;
    }

    if (this.getConnectedPlayers().length === 0) {
      this.scheduleEmptyRoomCleanup();
    }

    if (playerId === this.hostId) {
      this.transferHostNow(playerId);
    }

    this.broadcastEvent("PLAYER_LEFT", player.name);
    this.broadcastState();
  }

  private startNewRound(): void {
    this.clearPhaseTimers();
    this.clearBlizzardTimers();
    this.clearMapEventTimers();

    const connected = this.getConnectedPlayers();
    if (connected.length < GAME_CONSTANTS.MIN_PLAYERS_TO_START) {
      this.phase = "LOBBY";
      this.broadcastState();
      return;
    }

    const chosenSeeker = this.pickNextSeeker(connected);
    this.roundNumber += 1;
    this.mapSeed = SantaSeekServer.generateMapSeed();
    this.seekerId = chosenSeeker.id;
    this.activeHiderIds.clear();
    this.placements.clear();
    this.blizzardUsedIds.clear();
    this.tauntedIds.clear();
    this.tauntCooldowns.clear();
    this.activeBlizzards = [];
    this.seekerLivesMax = this.settings.seekerLives;
    this.seekerLivesRemaining = this.settings.seekerLives;
    this.seekerFindsCount = 0;
    this.roundResults = null;
    this.podiumStartedAt = null;
    this.seekerCooldownUntil = 0;

    for (const p of connected) {
      if (p.id !== this.seekerId) {
        this.activeHiderIds.add(p.id);
      }
    }

    const now = Date.now();
    this.phase = "HIDING";
    this.phaseStartedAt = now;
    this.phaseEndsAt = now + this.settings.hidingDuration * 1000;

    this.schedulePhaseEnd(this.phaseEndsAt);
    this.broadcastState();
  }

  private transitionToSeeking(): void {
    this.clearPhaseTimers();
    this.clearMapEventTimers();

    const now = Date.now();
    this.phase = "SEEKING";
    this.phaseStartedAt = now;
    this.phaseEndsAt = now + this.settings.seekingDuration * 1000;
    this.seekerCooldownUntil = 0;

    this.schedulePhaseEnd(this.phaseEndsAt);
    this.scheduleSeekingMapEvents(now);
    this.broadcastState();
  }

  private transitionToRoundResults(
    reason: "all_found" | "timeout" | "host_ended" | "out_of_lives",
    endedAt: number
  ): void {
    this.clearPhaseTimers();
    this.clearBlizzardTimers();
    this.clearMapEventTimers();
    this.activeBlizzards = [];

    const seekingDurationMs = this.settings.seekingDuration * 1000;
    const startedAt = this.phaseStartedAt ?? endedAt;
    const elapsedMs = clamp(endedAt - startedAt, 0, seekingDurationMs);

    const scores: RoundScoreEntry[] = [];
    let foundCount = 0;

    for (const hiderId of this.activeHiderIds) {
      const hider = this.players.get(hiderId);
      const placement = this.placements.get(hiderId);
      if (!hider || !placement) continue;

      if (placement.found) {
        foundCount += 1;
      }

      const survivedMs =
        placement.found && placement.foundAt !== null
          ? clamp(placement.foundAt - startedAt, 0, seekingDurationMs)
          : seekingDurationMs;

      const timePoints = Math.round(
        (survivedMs / seekingDurationMs) *
          GAME_CONSTANTS.SCORING.HIDER_MAX_TIME_POINTS
      );
      const survivalBonus = placement.found
        ? 0
        : GAME_CONSTANTS.SCORING.HIDER_SURVIVAL_BONUS;
      const tauntBonus =
        !placement.found &&
        (placement.hasTaunted === true || this.tauntedIds.has(hiderId))
          ? GAME_CONSTANTS.SCORING.HIDER_TAUNT_SURVIVAL_BONUS
          : 0;
      const pointsEarned = timePoints + survivalBonus + tauntBonus;

      hider.score += pointsEarned;

      scores.push({
        playerId: hider.id,
        playerName: hider.name,
        propId: hider.propId,
        role: "hider",
        pointsEarned,
        totalScore: hider.score,
        survivedMs,
        survivedFullRound: !placement.found,
        tauntBonus: tauntBonus > 0 ? tauntBonus : undefined,
      });
    }

    const totalHiders = this.placements.size;
    const survivedCount = Math.max(0, totalHiders - foundCount);
    const allFound = totalHiders > 0 && survivedCount === 0;

    const seeker = this.seekerId ? this.players.get(this.seekerId) : undefined;
    if (seeker) {
      const findPoints =
        foundCount * GAME_CONSTANTS.SCORING.SEEKER_POINTS_PER_FIND;
      const speedBonus = allFound
        ? GAME_CONSTANTS.SCORING.SEEKER_ALL_FOUND_BASE_BONUS +
          Math.round(
            ((seekingDurationMs - elapsedMs) / seekingDurationMs) *
              GAME_CONSTANTS.SCORING.SEEKER_ALL_FOUND_SPEED_BONUS_MAX
          )
        : 0;
      const seekerPoints = findPoints + speedBonus;
      seeker.score += seekerPoints;

      scores.unshift({
        playerId: seeker.id,
        playerName: seeker.name,
        propId: seeker.propId,
        role: "seeker",
        pointsEarned: seekerPoints,
        totalScore: seeker.score,
        findsCount: foundCount,
        speedBonus,
      });
    }

    const isMatchComplete =
      this.settings.maxRounds !== null &&
      this.roundNumber >= this.settings.maxRounds;

    this.roundResults = {
      roundNumber: this.roundNumber,
      seekerId: this.seekerId ?? "",
      seekerName: seeker?.name ?? "Seeker",
      totalHiders,
      foundCount,
      survivedCount,
      allFound,
      endedReason: reason,
      scores,
      isMatchComplete,
    };

    this.phase = "ROUND_RESULTS";
    this.phaseStartedAt = endedAt;
    this.phaseEndsAt = null;
    this.seekerCooldownUntil = 0;

    this.broadcastState();
  }

  private handlePhaseTimeout(
    expectedRound: number,
    expectedPhase: RoomPhase
  ): void {
    if (this.roundNumber !== expectedRound || this.phase !== expectedPhase) {
      return;
    }

    if (expectedPhase === "HIDING") {
      this.autoPlaceMissingHiders();
      this.transitionToSeeking();
    } else if (expectedPhase === "SEEKING") {
      this.transitionToRoundResults("timeout", Date.now());
    }
  }

  private autoPlaceMissingHiders(): void {
    let anyAutoPlaced = false;

    for (const hiderId of this.activeHiderIds) {
      const hider = this.players.get(hiderId);
      if (!hider) continue;

      const existing = this.placements.get(hiderId);
      if (existing) {
        if (!existing.confirmed) {
          existing.confirmed = true;
        }
        continue;
      }

      const { x, y } = this.generateSafeRandomCoordinate();
      const rotation = Math.round((Math.random() - 0.5) * 60);

      this.placements.set(hiderId, {
        playerId: hiderId,
        propId: hider.propId,
        x,
        y,
        rotation,
        confirmed: true,
        found: false,
        foundAt: null,
        foundBy: null,
        hasTaunted: false,
      });
      anyAutoPlaced = true;
    }

    if (anyAutoPlaced) {
      this.broadcastEvent("AUTO_PLACED");
    }
  }

  private generateSafeRandomCoordinate(): { x: number; y: number } {
    const min = GAME_CONSTANTS.SAFE_MARGIN;
    const span = 1 - min * 2;
    const existingList = Array.from(this.placements.values());

    let bestX = min + Math.random() * span;
    let bestY = min + Math.random() * span;
    let bestMinDist = -1;

    for (let i = 0; i < 12; i++) {
      const cx = min + Math.random() * span;
      const cy = min + Math.random() * span;
      if (existingList.length === 0) {
        return { x: cx, y: cy };
      }
      let nearest = Infinity;
      for (const p of existingList) {
        const d = Math.hypot(
          cx - p.x,
          (cy - p.y) / this.settings.mapAspectRatio
        );
        if (d < nearest) nearest = d;
      }
      if (nearest > bestMinDist) {
        bestMinDist = nearest;
        bestX = cx;
        bestY = cy;
      }
    }

    return { x: bestX, y: bestY };
  }

  private pickNextSeeker(connected: InternalPlayer[]): InternalPlayer {
    const sorted = [...connected].sort((a, b) => a.joinedAt - b.joinedAt);

    if (this.settings.seekerMode === "random") {
      const candidates =
        sorted.length >= 2 && this.seekerId
          ? sorted.filter((p) => p.id !== this.seekerId)
          : sorted;
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      this.pastSeekerIds.add(picked.id);
      return picked;
    }

    let pool = sorted.filter((p) => !this.pastSeekerIds.has(p.id));
    if (pool.length === 0) {
      this.pastSeekerIds.clear();
      pool =
        sorted.length >= 2 && this.seekerId
          ? sorted.filter((p) => p.id !== this.seekerId)
          : sorted;
    }

    const chosen = pool[0] ?? sorted[0];
    this.pastSeekerIds.add(chosen.id);
    return chosen;
  }

  private schedulePhaseEnd(endsAt: number): void {
    const delayMs = Math.max(0, endsAt - Date.now());
    const expectedRound = this.roundNumber;
    const expectedPhase = this.phase;

    this.phaseTimeout = setTimeout(() => {
      this.handlePhaseTimeout(expectedRound, expectedPhase);
    }, delayMs);

    void this.ctx.storage.setAlarm(endsAt);
  }

  private clearPhaseTimers(): void {
    if (this.phaseTimeout !== null) {
      clearTimeout(this.phaseTimeout);
      this.phaseTimeout = null;
    }
    void this.ctx.storage.deleteAlarm();
  }

  private clearBlizzardTimers(): void {
    for (const timer of this.blizzardCleanupTimers.values()) {
      clearTimeout(timer);
    }
    this.blizzardCleanupTimers.clear();
  }

  private clearMapEventTimers(): void {
    for (const timer of this.mapEventTimers) {
      clearTimeout(timer);
    }
    this.mapEventTimers = [];
  }

  private pickWeightedMemeEvent(mapId: string): MapEventKind | null {
    const pool = SantaSeekServer.MEME_EVENT_WEIGHTS[mapId];
    if (!pool || pool.length === 0) return null;
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * totalWeight;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) return item.kind;
    }
    return pool[pool.length - 1].kind;
  }

  private scheduleSeekingMapEvents(seekingStartedAt: number): void {
    this.clearMapEventTimers();
    const mapId = this.settings.mapId;
    if (!(mapId in SantaSeekServer.BUILTIN_MAP_ASPECT_RATIOS)) return;

    const seekingMs = Math.max(15000, this.settings.seekingDuration * 1000);
    const blackoutMs = Math.min(
      seekingMs,
      Math.max(0, this.settings.blackoutSeconds) * 1000
    );
    const scheduled: Array<{ kind: MapEventKind; delayMs: number }> = [];

    // Categories 1 & 2 (Santa + Memes): strictly finish BEFORE blackout begins
    const lightWindowEnd = seekingMs - blackoutMs - 1500;
    if (lightWindowEnd > 4000) {
      const triggerSanta = Math.random() < 1 / 3;
      const triggerMeme = Math.random() < 1 / 3;

      const santaKind: MapEventKind =
        mapId === "santa-workshop" ? "santa_chimney" : "santa_sleigh";
      const memeKind = triggerMeme ? this.pickWeightedMemeEvent(mapId) : null;

      const candidates: MapEventKind[] = [];
      if (triggerSanta) candidates.push(santaKind);
      if (memeKind) candidates.push(memeKind);
      if (candidates.length === 2 && Math.random() < 0.5) {
        candidates.reverse();
      }

      const minStart = Math.max(2000, Math.round(lightWindowEnd * 0.15));
      const MIN_EVENT_GAP_MS = 8000;

      if (candidates.length === 2) {
        const [firstKind, secondKind] = candidates;
        const firstDur = SantaSeekServer.MAP_EVENT_DURATIONS_MS[firstKind];
        const secondDur = SantaSeekServer.MAP_EVENT_DURATIONS_MS[secondKind];
        const maxSecondStart = lightWindowEnd - secondDur;
        const maxFirstStart = Math.min(
          lightWindowEnd - firstDur,
          maxSecondStart - MIN_EVENT_GAP_MS
        );

        if (maxFirstStart >= minStart) {
          const firstUpper =
            minStart + Math.floor((maxFirstStart - minStart) * 0.55);
          const firstDelay =
            minStart +
            Math.floor(Math.random() * Math.max(1, firstUpper - minStart + 1));
          const secondMin = firstDelay + MIN_EVENT_GAP_MS;
          const secondDelay = clamp(
            secondMin +
              Math.floor(
                Math.random() * Math.max(1, maxSecondStart - secondMin + 1)
              ),
            secondMin,
            maxSecondStart
          );
          scheduled.push({ kind: firstKind, delayMs: firstDelay });
          scheduled.push({ kind: secondKind, delayMs: secondDelay });
        } else {
          // Light window cannot comfortably fit 2 spaced events; pick 1 that fits.
          for (const candidate of candidates) {
            const dur = SantaSeekServer.MAP_EVENT_DURATIONS_MS[candidate];
            const maxSingleStart = lightWindowEnd - dur;
            if (maxSingleStart >= minStart) {
              const delayMs =
                minStart +
                Math.floor(
                  Math.random() * Math.max(1, maxSingleStart - minStart + 1)
                );
              scheduled.push({ kind: candidate, delayMs });
              break;
            }
          }
        }
      } else if (candidates.length === 1) {
        const kind = candidates[0];
        const dur = SantaSeekServer.MAP_EVENT_DURATIONS_MS[kind];
        const maxSingleStart = lightWindowEnd - dur;
        if (maxSingleStart >= minStart) {
          const delayMs =
            minStart +
            Math.floor(
              Math.random() * Math.max(1, maxSingleStart - minStart + 1)
            );
          scheduled.push({ kind, delayMs });
        }
      }
    }

    // Category 3 (Exclusive Luminous Blackout Event): 40% chance when blackout >= 10s
    if (
      this.settings.blackoutSeconds >= 10 &&
      blackoutMs >= 10000 &&
      Math.random() < 0.4
    ) {
      const blackoutPool = SantaSeekServer.BLACKOUT_EVENT_POOLS[mapId];
      const blackoutStartMs = seekingMs - blackoutMs;
      const minBlackoutTrigger = blackoutStartMs + 1500;
      const maxBlackoutTrigger = seekingMs - 4000;

      if (
        blackoutPool &&
        blackoutPool.length > 0 &&
        maxBlackoutTrigger >= minBlackoutTrigger
      ) {
        const kind =
          blackoutPool[Math.floor(Math.random() * blackoutPool.length)];
        const span = maxBlackoutTrigger - minBlackoutTrigger;
        const delayMs =
          minBlackoutTrigger + Math.floor(Math.random() * Math.max(1, span + 1));
        scheduled.push({ kind, delayMs });
      }
    }

    if (scheduled.length === 0) return;

    const expectedRound = this.roundNumber;
    for (const item of scheduled) {
      const timer = setTimeout(() => {
        if (this.phase !== "SEEKING" || this.roundNumber !== expectedRound) {
          return;
        }
        const now = Math.max(Date.now(), seekingStartedAt + item.delayMs);
        const event: MapEventPayload = {
          id: `evt-${now}-${Math.random().toString(36).slice(2, 8)}`,
          kind: item.kind,
          seed: SantaSeekServer.generateMapSeed(),
          durationMs: SantaSeekServer.MAP_EVENT_DURATIONS_MS[item.kind],
          variantIndex: Math.floor(Math.random() * 1000),
          startedAt: now,
        };
        this.broadcastMessage({ type: "MAP_EVENT", event });
      }, item.delayMs);
      this.mapEventTimers.push(timer);
    }
  }

  private pruneExpiredBlizzards(now = Date.now()): void {
    this.activeBlizzards = this.activeBlizzards.filter((b) => b.endsAt > now);
  }

  private scheduleHostTransfer(disconnectedHostId: string): void {
    this.clearTimerMapEntry(this.hostTransferTimers, disconnectedHostId);
    const timer = setTimeout(() => {
      this.hostTransferTimers.delete(disconnectedHostId);
      const host = this.players.get(disconnectedHostId);
      if (this.hostId === disconnectedHostId && (!host || !host.connected)) {
        this.transferHostNow(disconnectedHostId);
        this.broadcastState();
      }
    }, HOST_TRANSFER_GRACE_MS);
    this.hostTransferTimers.set(disconnectedHostId, timer);
  }

  private scheduleLobbyCleanup(playerId: string): void {
    this.clearTimerMapEntry(this.lobbyCleanupTimers, playerId);
    const timer = setTimeout(() => {
      this.lobbyCleanupTimers.delete(playerId);
      const player = this.players.get(playerId);
      if (this.phase === "LOBBY" && player && !player.connected) {
        this.players.delete(playerId);
        if (this.players.size === 0) {
          this.resetRoomToUninitialized();
          return;
        }
        this.broadcastState();
      }
    }, LOBBY_DISCONNECT_CLEANUP_MS);
    this.lobbyCleanupTimers.set(playerId, timer);
  }

  private clearEmptyRoomCleanupTimer(): void {
    if (this.emptyRoomCleanupTimer !== null) {
      clearTimeout(this.emptyRoomCleanupTimer);
      this.emptyRoomCleanupTimer = null;
    }
  }

  private scheduleEmptyRoomCleanup(): void {
    this.clearEmptyRoomCleanupTimer();
    this.emptyRoomCleanupTimer = setTimeout(() => {
      this.emptyRoomCleanupTimer = null;
      if (this.getConnectedPlayers().length === 0) {
        this.resetRoomToUninitialized();
      }
    }, LOBBY_DISCONNECT_CLEANUP_MS);
  }

  private resetRoomToUninitialized(): void {
    this.clearPhaseTimers();
    this.clearBlizzardTimers();
    this.clearMapEventTimers();
    this.clearEmptyRoomCleanupTimer();
    for (const timer of this.hostTransferTimers.values()) {
      clearTimeout(timer);
    }
    this.hostTransferTimers.clear();
    for (const timer of this.lobbyCleanupTimers.values()) {
      clearTimeout(timer);
    }
    this.lobbyCleanupTimers.clear();

    this.players.clear();
    this.connToPlayer.clear();
    this.playerToConn.clear();
    this.placements.clear();
    this.activeHiderIds.clear();
    this.pastSeekerIds.clear();
    this.blizzardUsedIds.clear();
    this.tauntedIds.clear();
    this.tauntCooldowns.clear();
    this.reactionCooldowns.clear();
    this.activeBlizzards = [];

    this.phase = "LOBBY";
    this.roundNumber = 0;
    this.mapSeed = SantaSeekServer.generateMapSeed();
    this.hostId = null;
    this.seekerId = null;
    this.phaseStartedAt = null;
    this.phaseEndsAt = null;
    this.podiumStartedAt = null;
    this.seekerCooldownUntil = 0;
    this.settings = SantaSeekServer.createDefaultSettings();
    this.seekerLivesMax = this.settings.seekerLives;
    this.seekerLivesRemaining = this.settings.seekerLives;
    this.seekerFindsCount = 0;
    this.roundResults = null;
    this.isInitialized = false;
  }

  private transferHostNow(previousHostId: string): void {
    const nextHost = this.getConnectedPlayers()
      .filter((p) => p.id !== previousHostId)
      .sort((a, b) => a.joinedAt - b.joinedAt)[0];

    if (nextHost) {
      this.hostId = nextHost.id;
      this.broadcastEvent("HOST_CHANGED", nextHost.name);
    } else {
      this.hostId = null;
    }
  }

  private clearTimerMapEntry(
    map: Map<string, ReturnType<typeof setTimeout>>,
    key: string
  ): void {
    const existing = map.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      map.delete(key);
    }
  }

  private getPlayerByConn(conn: Connection): InternalPlayer | null {
    const playerId = this.connToPlayer.get(conn.id);
    if (!playerId) return null;
    return this.players.get(playerId) ?? null;
  }

  private getConnectedPlayers(): InternalPlayer[] {
    return Array.from(this.players.values()).filter((p) => p.connected);
  }

  private getRemainingHiddenCount(): number {
    let remaining = 0;
    for (const p of this.placements.values()) {
      if (!p.found) remaining += 1;
    }
    return remaining;
  }

  private buildSnapshotForPlayer(viewerId: string): RoomStateSnapshot {
    const now = Date.now();
    this.pruneExpiredBlizzards(now);
    const isActiveHider = this.activeHiderIds.has(viewerId);
    const isSeeker = viewerId === this.seekerId;

    // Anti-cheat filtering: hide all placements from the seeker during HIDING,
    // and anonymize unfound placements during SEEKING so props render visually without leaking owner identity.
    let visiblePlacements: PropPlacement[] = [];
    if (this.phase === "HIDING") {
      if (isActiveHider && !isSeeker) {
        visiblePlacements = Array.from(this.placements.values()).map((p) => ({
          ...p,
        }));
      }
    } else if (this.phase === "SEEKING") {
      if (isActiveHider && !isSeeker) {
        visiblePlacements = Array.from(this.placements.values()).map((p) => ({
          ...p,
        }));
      } else {
        visiblePlacements = Array.from(this.placements.values()).map(
          (p, idx) =>
            p.found
              ? { ...p }
              : {
                  playerId: `hidden-${idx}`,
                  propId: p.propId,
                  x: p.x,
                  y: p.y,
                  rotation: p.rotation,
                  confirmed: true,
                  found: false,
                  foundAt: null,
                  foundBy: null,
                }
        );
      }
    } else if (this.phase === "ROUND_RESULTS") {
      visiblePlacements = Array.from(this.placements.values()).map((p) => ({
        ...p,
      }));
    }

    const hiderIds = Array.from(this.activeHiderIds);
    const hiderReadyCount = hiderIds.filter(
      (id) => this.placements.get(id)?.confirmed === true
    ).length;

    const playersPublic: PlayerPublic[] = Array.from(this.players.values())
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => {
        const placement = this.placements.get(p.id);
        return {
          id: p.id,
          name: p.name,
          propId: p.propId,
          score: p.score,
          connected: p.connected,
          isHost: p.id === this.hostId,
          isSeeker: p.id === this.seekerId,
          isActiveHider: this.activeHiderIds.has(p.id),
          hasConfirmed: placement?.confirmed ?? false,
          found: placement?.found ?? false,
          blizzardUsed: this.blizzardUsedIds.has(p.id),
          tauntCooldownUntil: this.tauntCooldowns.get(p.id) ?? 0,
          hasTaunted: Boolean(placement?.hasTaunted || this.tauntedIds.has(p.id)),
          joinedAt: p.joinedAt,
        };
      });

    return {
      roomCode: this.name.toUpperCase(),
      phase: this.phase,
      roundNumber: this.roundNumber,
      mapSeed: this.mapSeed,
      settings: { ...this.settings },
      hostId: this.hostId,
      seekerId: this.seekerId,
      players: playersPublic,
      placements: visiblePlacements,
      hiderTotalCount: hiderIds.length,
      hiderReadyCount,
      hiddenRemainingCount: this.getRemainingHiddenCount(),
      phaseStartedAt: this.phaseStartedAt,
      phaseEndsAt: this.phaseEndsAt,
      podiumStartedAt: this.podiumStartedAt,
      seekerCooldownUntil: this.seekerCooldownUntil,
      seekerLivesMax: this.seekerLivesMax,
      seekerLivesRemaining: this.seekerLivesRemaining,
      seekerFindsCount: this.seekerFindsCount,
      activeBlizzards:
        this.phase === "SEEKING"
          ? this.activeBlizzards.map((b) => ({ ...b }))
          : [],
      roundResults: this.roundResults,
      serverNow: now,
    };
  }

  private broadcastState(): void {
    for (const [playerId, conn] of this.playerToConn.entries()) {
      const snapshot = this.buildSnapshotForPlayer(playerId);
      this.sendToConnection(conn, { type: "ROOM_STATE", state: snapshot });
    }
  }

  private broadcastEvent(code: SystemEventCode, actorName?: string): void {
    this.broadcastMessage({ type: "SYSTEM_EVENT", code, actorName });
  }

  private broadcastMessage(msg: ServerMessage): void {
    this.broadcast(JSON.stringify(msg));
  }

  private sendToConnection(conn: Connection, msg: ServerMessage): void {
    try {
      conn.send(JSON.stringify(msg));
    } catch {
      // Ignore closed socket errors.
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (
      (await routePartykitRequest(request, env)) ||
      new Response("Not Found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
