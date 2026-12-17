export const GAME_CONSTANTS = {
  PROP_WIDTH_RATIO: 0.024,
  HIT_RADIUS_X: 0.0165,
  MISS_COOLDOWN_MS: 1000,
  SAFE_MARGIN: 0.06,
  PLACEMENT_MARGIN: 0.025,
  MIN_ROTATION: -45,
  MAX_ROTATION: 45,
  MIN_PLAYERS_TO_START: 2,
  MAX_NAME_LENGTH: 20,
  MIN_CUSTOM_ROUNDS: 1,
  MAX_CUSTOM_ROUNDS: 50,
  DEFAULT_PROP_ID: "santa-cat",
  DEFAULT_MAP_ID: "christmas-village",
  DEFAULT_MAP_ASPECT_RATIO: 16 / 9,
  DEFAULT_DECOYS_PER_PROP: 9 as DecoyCountPerProp,
  DEFAULT_SEEKER_LIVES: 3,
  MIN_SEEKER_LIVES: 1,
  MAX_SEEKER_LIVES: 5,
  FINDS_PER_LIFE_RECOVERY: 3,
  DEFAULT_BLACKOUT_SECONDS: 15,
  MAX_BLACKOUT_SECONDS: 60,
  BLIZZARD_DURATION_MS: 5000,
  BLIZZARD_AREA_FRACTION: 0.08,
  MAX_ACTIVE_BLIZZARDS: 2,
  TAUNT_RADIUS_X: 0.08,
  TAUNT_COOLDOWN_MS: 5000,
  REACTION_COOLDOWN_MS: 1500,
  SCORING: {
    HIDER_MAX_TIME_POINTS: 100,
    HIDER_SURVIVAL_BONUS: 50,
    HIDER_TAUNT_SURVIVAL_BONUS: 25,
    SEEKER_POINTS_PER_FIND: 45,
    SEEKER_ALL_FOUND_BASE_BONUS: 20,
    SEEKER_ALL_FOUND_SPEED_BONUS_MAX: 80,
  },
} as const;

export const REACTION_EMOJIS = ["😂", "😱", "🥶", "👀", "🎄", "🔥"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export type RoomPhase = "LOBBY" | "HIDING" | "SEEKING" | "ROUND_RESULTS" | "PODIUM";

export type MapEventKind =
  | "santa_sleigh"
  | "santa_chimney"
  | "frozen_mariah"
  | "frozen_teteu"
  | "holiday_truck"
  | "polar_bear"
  | "home_alone"
  | "grinch_steal"
  | "train_steam"
  | "decoy_speech"
  | "blackout_fireworks"
  | "blackout_lights_party"
  | "blackout_shooting_stars"
  | "blackout_glowing_eyes"
  | "blackout_fireflies";

export interface MapEventPayload {
  id: string;
  kind: MapEventKind;
  seed: number;
  durationMs: number;
  variantIndex: number;
  startedAt: number;
}

export type JoinIntent = "create" | "join";

export type SeekerMode = "sequential" | "random";

export type DecoyCountPerProp = 7 | 9 | 11;

export interface RoomSettings {
  mapId: string;
  mapAspectRatio: number;
  hidingDuration: number;
  seekingDuration: number;
  seekerMode: SeekerMode;
  maxRounds: number | null;
  seekerLives: number | null;
  blackoutSeconds: number;
  decoyCountPerProp: DecoyCountPerProp;
}

export interface PlayerPublic {
  id: string;
  name: string;
  propId: string;
  score: number;
  connected: boolean;
  isHost: boolean;
  isSeeker: boolean;
  isActiveHider: boolean;
  hasConfirmed: boolean;
  found: boolean;
  blizzardUsed: boolean;
  tauntCooldownUntil: number;
  hasTaunted: boolean;
  joinedAt: number;
}

export interface PropPlacement {
  playerId: string;
  propId: string;
  x: number;
  y: number;
  rotation: number;
  confirmed: boolean;
  found: boolean;
  foundAt: number | null;
  foundBy: string | null;
  hasTaunted?: boolean;
}

export interface ActiveBlizzard {
  id: string;
  casterId: string;
  casterName: string;
  x: number;
  y: number;
  radiusX: number;
  startedAt: number;
  endsAt: number;
}

export interface RoundScoreEntry {
  playerId: string;
  playerName: string;
  propId: string;
  role: "seeker" | "hider";
  pointsEarned: number;
  totalScore: number;
  survivedMs?: number;
  survivedFullRound?: boolean;
  tauntBonus?: number;
  findsCount?: number;
  speedBonus?: number;
}

export interface RoundResultsSummary {
  roundNumber: number;
  seekerId: string;
  seekerName: string;
  totalHiders: number;
  foundCount: number;
  survivedCount: number;
  allFound: boolean;
  endedReason: "all_found" | "timeout" | "host_ended" | "out_of_lives";
  scores: RoundScoreEntry[];
  isMatchComplete: boolean;
}

export interface RoomStateSnapshot {
  roomCode: string;
  phase: RoomPhase;
  roundNumber: number;
  mapSeed: number;
  settings: RoomSettings;
  hostId: string | null;
  seekerId: string | null;
  players: PlayerPublic[];
  placements: PropPlacement[];
  hiderTotalCount: number;
  hiderReadyCount: number;
  hiddenRemainingCount: number;
  phaseStartedAt: number | null;
  phaseEndsAt: number | null;
  podiumStartedAt: number | null;
  seekerCooldownUntil: number;
  seekerLivesMax: number | null;
  seekerLivesRemaining: number | null;
  seekerFindsCount: number;
  activeBlizzards: ActiveBlizzard[];
  roundResults: RoundResultsSummary | null;
  serverNow: number;
}

export type ClientMessage =
  | {
      type: "JOIN";
      playerId: string;
      name: string;
      propId: string;
      intent: JoinIntent;
    }
  | { type: "UPDATE_PROFILE"; name?: string; propId?: string }
  | { type: "UPDATE_NAME"; name: string }
  | { type: "SELECT_PROP"; propId: string }
  | { type: "UPDATE_SETTINGS"; settings: Partial<RoomSettings> }
  | { type: "START_GAME" }
  | { type: "SET_PLACEMENT"; x: number; y: number; rotation: number }
  | { type: "CONFIRM_PLACEMENT" }
  | { type: "SEEK_CLICK"; x: number; y: number }
  | { type: "SEND_REACTION"; emoji: ReactionEmoji }
  | { type: "CAST_BLIZZARD"; x: number; y: number }
  | { type: "TRIGGER_TAUNT" }
  | { type: "NEXT_ROUND" }
  | { type: "SHOW_PODIUM" }
  | { type: "PLAY_AGAIN" }
  | { type: "RETURN_TO_LOBBY" }
  | { type: "BACK_TO_LOBBY" }
  | { type: "RESET_MATCH" }
  | { type: "FORCE_END_ROUND" }
  | { type: "LEAVE" }
  | { type: "PING"; clientTime: number };

export type SystemEventCode =
  | "HOST_CHANGED"
  | "PLAYER_JOINED"
  | "PLAYER_LEFT"
  | "ALL_READY"
  | "AUTO_PLACED"
  | "SEEKER_DISCONNECTED"
  | "LIFE_RECOVERED"
  | "OUT_OF_LIVES"
  | "BLIZZARD_CAST";

export type ServerMessage =
  | { type: "ROOM_STATE"; state: RoomStateSnapshot }
  | {
      type: "SEEK_RESULT";
      id: string;
      hit: boolean;
      x: number;
      y: number;
      seekerId: string;
      seekerName: string;
      cooldownUntil: number;
      timestamp: number;
      livesRemaining?: number | null;
      lifeLost?: boolean;
      lifeRecovered?: boolean;
      revealedPlacement?: PropPlacement;
      hiderName?: string;
      propId?: string;
    }
  | {
      type: "REACTION_BROADCAST";
      id: string;
      emoji: ReactionEmoji;
      senderName: string;
      timestamp: number;
    }
  | { type: "TAUNT_TRIGGERED"; id: string; x: number; y: number; timestamp: number }
  | { type: "MAP_EVENT"; event: MapEventPayload }
  | { type: "SYSTEM_EVENT"; code: SystemEventCode; actorName?: string }
  | { type: "ERROR"; code: string; message: string }
  | { type: "PONG"; clientTime: number; serverNow: number };

export interface HealthResponse {
  ok: boolean;
  service: string;
  room: string;
}
