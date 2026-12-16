export type RoomPhase = "LOBBY" | "HIDING" | "SEEKING" | "ROUND_RESULTS";

export interface HealthResponse {
  ok: boolean;
  service: string;
  room: string;
}
