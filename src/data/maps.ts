/**
 * Extensible Map Catalog for SantaSeek.
 *
 * To add your own custom illustrated map (PNG, WebP, JPG, or SVG):
 * 1. Drop the image file into `public/maps/` (e.g. `public/maps/my-waldo-map.webp`).
 * 2. Append a new MapDefinition entry to `MAPS` below with the exact
 *    `aspectRatio` (imageWidth / imageHeight) so server hit detection stays accurate.
 */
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
}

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
  },
];

export function getMapById(id: string): MapDefinition {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
