/**
 * Extensible Map Catalog for SantaSeek.
 *
 * Built-in procedural maps combine a 16:9 base scene, modular object sprites,
 * and 108 color-varied vector decoys deterministically from `(mapId, mapSeed)`.
 *
 * To add your own custom static illustrated map (PNG, WebP, JPG, or SVG):
 * 1. Drop the image file into `public/maps/` (e.g. `public/maps/my-waldo-map.webp`).
 * 2. Append a new MapDefinition entry to `MAPS` below without `procedural: true`
 *    and specify the exact `aspectRatio` (imageWidth / imageHeight).
 * 3. Optionally define `lightPoints` for subtle twinkling lights during Christmas Blackout mode.
 */
export interface MapLightPoint {
  x: number;
  y: number;
  color?: string;
  radius?: number;
}

export interface MapDefinition {
  id: string;
  name: {
    pt: string;
    en: string;
  };
  description: {
    pt: string;
    en: string;
  };
  imageUrl: string;
  aspectRatio: number;
  difficulty: "easy" | "medium" | "hard";
  author?: string;
  procedural?: boolean;
  lightPoints?: MapLightPoint[];
}

export const FALLBACK_LIGHT_POINTS: MapLightPoint[] = [
  { x: 0.14, y: 0.18, color: "#fef08a", radius: 1.25 },
  { x: 0.36, y: 0.24, color: "#fbbf24", radius: 1.15 },
  { x: 0.62, y: 0.2, color: "#fef08a", radius: 1.25 },
  { x: 0.85, y: 0.25, color: "#fbbf24", radius: 1.15 },
  { x: 0.2, y: 0.52, color: "#fde047", radius: 1.2 },
  { x: 0.5, y: 0.48, color: "#fef08a", radius: 1.3 },
  { x: 0.78, y: 0.55, color: "#fbbf24", radius: 1.2 },
  { x: 0.25, y: 0.82, color: "#fef08a", radius: 1.15 },
  { x: 0.55, y: 0.8, color: "#fbbf24", radius: 1.2 },
  { x: 0.82, y: 0.84, color: "#fde047", radius: 1.15 },
];

export const MAPS: MapDefinition[] = [
  {
    id: "christmas-village",
    name: {
      pt: "Vila Natalina Movimentada",
      en: "Bustling Christmas Village",
    },
    description: {
      pt: "Chalés nevados, pista de gelo, barracas de feira, trenós e pinheiros iluminados gerados a cada rodada.",
      en: "Snowy cottages, skating rink, holiday market stalls, sleighs, and illuminated trees procedurally arranged each round.",
    },
    imageUrl: "/maps/bases/village.webp",
    aspectRatio: 16 / 9,
    difficulty: "medium",
    author: "SantaSeek Studio",
    procedural: true,
    lightPoints: [
      { x: 0.869, y: 0.088, color: "#fef9c3", radius: 1.85 },
      { x: 0.22, y: 0.44, color: "#fef08a", radius: 1.35 },
      { x: 0.5, y: 0.46, color: "#fde047", radius: 1.45 },
      { x: 0.78, y: 0.44, color: "#fef08a", radius: 1.35 },
    ],
  },
  {
    id: "santa-workshop",
    name: {
      pt: "Oficina do Papai Noel",
      en: "Santa's Workshop",
    },
    description: {
      pt: "Lareira acolhedora, estantes de brinquedos, esteiras rolantes, bancadas e caixas de presentes.",
      en: "Cozy fireplace hearth, packed toy shelves, conveyor belts, workbenches, and gift crates.",
    },
    imageUrl: "/maps/bases/workshop.webp",
    aspectRatio: 16 / 9,
    difficulty: "medium",
    author: "SantaSeek Studio",
    procedural: true,
    lightPoints: [
      { x: 0.5, y: 0.225, color: "#fb923c", radius: 2.0 },
      { x: 0.12, y: 0.032, color: "#fbbf24", radius: 1.1 },
      { x: 0.35, y: 0.034, color: "#f87171", radius: 1.1 },
      { x: 0.65, y: 0.034, color: "#60a5fa", radius: 1.1 },
      { x: 0.88, y: 0.032, color: "#fbbf24", radius: 1.1 },
    ],
  },
  {
    id: "polar-station",
    name: {
      pt: "Estação do Expresso Polar",
      en: "Polar Express Station",
    },
    description: {
      pt: "Aurora boreal nos céus, locomotiva e vagões nos trilhos, relógio da estação, quiosques de chocolate e pinheiros.",
      en: "Northern lights above a snow-kissed locomotive and carriages, station clock, hot cocoa kiosks, and festive pines.",
    },
    imageUrl: "/maps/bases/polar-station.webp",
    aspectRatio: 16 / 9,
    difficulty: "hard",
    author: "SantaSeek Studio",
    procedural: true,
    lightPoints: [
      { x: 0.24, y: 0.42, color: "#fef08a", radius: 1.35 },
      { x: 0.5, y: 0.42, color: "#fde047", radius: 1.35 },
      { x: 0.76, y: 0.42, color: "#fef08a", radius: 1.35 },
      { x: 0.5, y: 0.7, color: "#fbbf24", radius: 1.25 },
    ],
  },
];

export function getMapById(id: string): MapDefinition {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
