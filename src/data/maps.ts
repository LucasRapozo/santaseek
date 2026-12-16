/**
 * Extensible Map Catalog for SantaSeek.
 *
 * To add your own custom illustrated map (PNG, WebP, JPG, or SVG):
 * 1. Drop the image file into `public/maps/` (e.g. `public/maps/my-waldo-map.webp`).
 * 2. Append a new MapDefinition entry to `MAPS` below with the exact
 *    `aspectRatio` (imageWidth / imageHeight) so server hit detection stays accurate.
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
      pt: "Chalés nevados, lago congelado, feira natalina, dezenas de pinheiros e moradores em festa.",
      en: "Snowy cottages, frozen skating pond, holiday stalls, evergreen woods, and festive villagers.",
    },
    imageUrl: "/maps/christmas-village.svg",
    aspectRatio: 1.6,
    difficulty: "medium",
    author: "SantaSeek Studio",
    lightPoints: [
      // Moon glow
      { x: 0.869, y: 0.078, color: "#fef9c3", radius: 1.9 },
      // Streetlamps
      { x: 0.091, y: 0.455, color: "#fef08a", radius: 1.35 },
      { x: 0.225, y: 0.45, color: "#fef08a", radius: 1.35 },
      { x: 0.403, y: 0.455, color: "#fef08a", radius: 1.35 },
      { x: 0.569, y: 0.435, color: "#fef08a", radius: 1.35 },
      { x: 0.731, y: 0.44, color: "#fef08a", radius: 1.35 },
      { x: 0.909, y: 0.47, color: "#fef08a", radius: 1.35 },
      { x: 0.475, y: 0.585, color: "#fef08a", radius: 1.35 },
      { x: 0.497, y: 0.76, color: "#fef08a", radius: 1.35 },
      { x: 0.784, y: 0.615, color: "#fef08a", radius: 1.35 },
      { x: 0.191, y: 0.725, color: "#fef08a", radius: 1.35 },
      // Grand Square Christmas Tree star + subtle fairy lights
      { x: 0.497, y: 0.331, color: "#fbbf24", radius: 1.55 },
      { x: 0.488, y: 0.395, color: "#f87171", radius: 0.95 },
      { x: 0.506, y: 0.425, color: "#60a5fa", radius: 0.95 },
      { x: 0.481, y: 0.452, color: "#fbbf24", radius: 0.95 },
      { x: 0.514, y: 0.46, color: "#34d399", radius: 0.95 },
      // Warm cottage windows
      { x: 0.056, y: 0.281, color: "#fde047", radius: 1.15 },
      { x: 0.261, y: 0.296, color: "#fde047", radius: 1.15 },
      { x: 0.386, y: 0.266, color: "#fde047", radius: 1.15 },
      { x: 0.566, y: 0.262, color: "#fde047", radius: 1.15 },
      { x: 0.796, y: 0.266, color: "#fde047", radius: 1.15 },
      { x: 0.062, y: 0.642, color: "#fde047", radius: 1.15 },
      { x: 0.873, y: 0.622, color: "#fde047", radius: 1.15 },
      { x: 0.078, y: 0.856, color: "#fde047", radius: 1.15 },
      { x: 0.877, y: 0.856, color: "#fde047", radius: 1.15 },
    ],
  },
  {
    id: "santa-workshop",
    name: {
      pt: "Oficina do Papai Noel",
      en: "Santa's Workshop",
    },
    description: {
      pt: "Esteiras de brinquedos, prateleiras lotadas, duendes trabalhando e pilhas de presentes coloridos.",
      en: "Toy conveyor belts, packed shelves, busy elves, cozy hearth, and mounds of colorful gifts.",
    },
    imageUrl: "/maps/santa-workshop.svg",
    aspectRatio: 1.6,
    difficulty: "hard",
    author: "SantaSeek Studio",
    lightPoints: [
      // Grand hearth firelight
      { x: 0.5, y: 0.345, color: "#fb923c", radius: 1.9 },
      // Flanking Christmas tree stars & ornaments
      { x: 0.397, y: 0.295, color: "#fbbf24", radius: 1.4 },
      { x: 0.603, y: 0.295, color: "#fbbf24", radius: 1.4 },
      { x: 0.39, y: 0.335, color: "#f87171", radius: 0.9 },
      { x: 0.405, y: 0.352, color: "#fde047", radius: 0.9 },
      { x: 0.595, y: 0.335, color: "#60a5fa", radius: 0.9 },
      { x: 0.612, y: 0.352, color: "#fde047", radius: 0.9 },
      // Ceiling garland fairy lights
      { x: 0.05, y: 0.032, color: "#fbbf24", radius: 1.05 },
      { x: 0.15, y: 0.036, color: "#f87171", radius: 1.05 },
      { x: 0.25, y: 0.032, color: "#60a5fa", radius: 1.05 },
      { x: 0.35, y: 0.036, color: "#fbbf24", radius: 1.05 },
      { x: 0.45, y: 0.032, color: "#f87171", radius: 1.05 },
      { x: 0.55, y: 0.032, color: "#60a5fa", radius: 1.05 },
      { x: 0.65, y: 0.036, color: "#fbbf24", radius: 1.05 },
      { x: 0.75, y: 0.032, color: "#f87171", radius: 1.05 },
      { x: 0.85, y: 0.036, color: "#60a5fa", radius: 1.05 },
      { x: 0.95, y: 0.032, color: "#fbbf24", radius: 1.05 },
      // Workbench & desk accents
      { x: 0.115, y: 0.46, color: "#fde047", radius: 1.0 },
      { x: 0.285, y: 0.46, color: "#fde047", radius: 1.0 },
      { x: 0.71, y: 0.46, color: "#fde047", radius: 1.0 },
      { x: 0.885, y: 0.46, color: "#fde047", radius: 1.0 },
      { x: 0.466, y: 0.823, color: "#fbbf24", radius: 1.15 },
    ],
  },
];

export function getMapById(id: string): MapDefinition {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
