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
  DEFAULT_PROP_ID: "santa-cat",
  DEFAULT_MAP_ID: "christmas-village",
  DEFAULT_MAP_ASPECT_RATIO: 1.6,
  SCORING: {
    HIDER_MAX_TIME_POINTS: 100,
    HIDER_SURVIVAL_BONUS: 50,
    SEEKER_POINTS_PER_FIND: 45,
    SEEKER_ALL_FOUND_BASE_BONUS: 20,
    SEEKER_ALL_FOUND_SPEED_BONUS_MAX: 80,
  },
} as const;

export type RoomPhase = "LOBBY" | "HIDING" | "SEEKING" | "ROUND_RESULTS";

export type SeekerMode = "sequential" | "random";

export interface RoomSettings {
  mapId: string;
  mapAspectRatio: number;
  hidingDuration: number;
  seekingDuration: number;
  seekerMode: SeekerMode;
  maxRounds: number;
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
  endedReason: "all_found" | "timeout" | "host_ended";
  scores: RoundScoreEntry[];
  isMatchComplete: boolean;
}

export interface RoomStateSnapshot {
  roomCode: string;
  phase: RoomPhase;
  roundNumber: number;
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
  seekerCooldownUntil: number;
  roundResults: RoundResultsSummary | null;
  serverNow: number;
}

export type ClientMessage =
  | { type: "JOIN"; playerId: string; name: string; propId: string }
  | { type: "UPDATE_PROFILE"; name?: string; propId?: string }
  | { type: "UPDATE_SETTINGS"; settings: Partial<RoomSettings> }
  | { type: "START_GAME" }
  | { type: "SET_PLACEMENT"; x: number; y: number; rotation: number }
  | { type: "CONFIRM_PLACEMENT" }
  | { type: "SEEK_CLICK"; x: number; y: number }
  | { type: "NEXT_ROUND" }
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
  | "SEEKER_DISCONNECTED";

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
      revealedPlacement?: PropPlacement;
      hiderName?: string;
      propId?: string;
    }
  | { type: "SYSTEM_EVENT"; code: SystemEventCode; actorName?: string }
  | { type: "ERROR"; code: string; message: string }
  | { type: "PONG"; clientTime: number; serverNow: number };

export interface HealthResponse {
  ok: boolean;
  service: string;
  room: string;
}
