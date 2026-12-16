const FESTIVE_PREFIXES = [
  "NOEL",
  "SNOW",
  "GIFT",
  "STAR",
  "PINE",
  "BELL",
  "YULE",
  "TREE",
  "COAL",
  "SLEIGH".slice(0, 4),
];

export function generateRoomCode(): string {
  const prefix =
    FESTIVE_PREFIXES[Math.floor(Math.random() * FESTIVE_PREFIXES.length)];
  const digits = Math.floor(20 + Math.random() * 80);
  return `${prefix}${digits}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4,6}$/.test(code);
}

export function getRoomCodeFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("room");
  if (!raw) return null;
  const normalized = normalizeRoomCode(raw);
  return isValidRoomCode(normalized) ? normalized : null;
}

export function setRoomCodeInUrl(code: string | null): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set("room", code);
  } else {
    url.searchParams.delete("room");
  }
  window.history.replaceState({}, "", url.toString());
}

export function buildInviteUrl(code: string): string {
  if (typeof window === "undefined") return `?room=${code}`;
  return `${window.location.origin}${window.location.pathname}?room=${code}`;
}
