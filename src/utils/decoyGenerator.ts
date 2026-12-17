import { PROPS } from "../data/props";

export const DECOY_VARIATIONS_PER_PROP = 11;

export interface DecoySprite {
  propId: string;
  variantIndex: number;
  image: HTMLImageElement;
}

type HexPaletteMap = Record<string, string>;

const HEX_COLOR_RE = /#[0-9a-fA-F]{6}/g;

/**
 * Eleven distinct alternative palettes for each of the 12 playable props.
 * None matches the original playable prop's signature colors.
 */
const PROP_PALETTES: Record<string, HexPaletteMap[]> = {
  "santa-cat": [
    // Grey tabby + royal blue hat
    { "#fb923c": "#94a3b8", "#f59e0b": "#64748b", "#fef3c7": "#f1f5f9", "#c83737": "#2563eb", "#16a34a": "#e11d48", "#e8b85b": "#fbbf24" },
    // Charcoal cat + purple hat
    { "#fb923c": "#475569", "#f59e0b": "#334155", "#fef3c7": "#e2e8f0", "#c83737": "#7c3aed", "#16a34a": "#f59e0b", "#e8b85b": "#38bdf8" },
    // Cream cat + teal hat
    { "#fb923c": "#fde68a", "#f59e0b": "#d97706", "#fef3c7": "#fffbeb", "#c83737": "#0d9488", "#16a34a": "#dc2626", "#e8b85b": "#f472b6" },
    // Chocolate cat + emerald hat
    { "#fb923c": "#92400e", "#f59e0b": "#78350f", "#fef3c7": "#fde68a", "#c83737": "#15803d", "#16a34a": "#e11d48", "#e8b85b": "#fde047" },
    // Snowy white cat + indigo hat
    { "#fb923c": "#e2e8f0", "#f59e0b": "#cbd5e1", "#fef3c7": "#ffffff", "#c83737": "#4f46e5", "#16a34a": "#0ea5e9", "#e8b85b": "#f59e0b" },
    // Slate blue cat + magenta hat
    { "#fb923c": "#64748b", "#f59e0b": "#475569", "#fef3c7": "#f8fafc", "#c83737": "#be185d", "#16a34a": "#14b8a6", "#e8b85b": "#fde047" },
    // Pale peach cat + cyan hat
    { "#fb923c": "#fdba74", "#f59e0b": "#ea580c", "#fef3c7": "#ffedd5", "#c83737": "#0284c7", "#16a34a": "#9333ea", "#e8b85b": "#facc15" },
    // Lilac cat + forest green hat
    { "#fb923c": "#c084fc", "#f59e0b": "#9333ea", "#fef3c7": "#f3e8ff", "#c83737": "#166534", "#16a34a": "#db2777", "#e8b85b": "#fcd34d" },
    // Caramel cat + navy hat
    { "#fb923c": "#d97706", "#f59e0b": "#b45309", "#fef3c7": "#fef9c3", "#c83737": "#1d4ed8", "#16a34a": "#ea580c", "#e8b85b": "#fde047" },
    // Mint tuxedo cat + gold hat
    { "#fb923c": "#6ee7b7", "#f59e0b": "#059669", "#fef3c7": "#ecfdf5", "#c83737": "#ca8a04", "#16a34a": "#2563eb", "#e8b85b": "#f472b6" },
    // Rose calico cat + slate hat
    { "#fb923c": "#f472b6", "#f59e0b": "#db2777", "#fef3c7": "#fdf2f8", "#c83737": "#334155", "#16a34a": "#14b8a6", "#e8b85b": "#fef08a" },
  ],
  elf: [
    { "#16a34a": "#2563eb", "#c83737": "#eab308", "#e8b85b": "#f8fafc" },
    { "#16a34a": "#7c3aed", "#c83737": "#ec4899", "#e8b85b": "#cbd5e1" },
    { "#16a34a": "#0d9488", "#c83737": "#f97316", "#e8b85b": "#fde047" },
    // Inverted suit colors (red tunic, green trim)
    { "#16a34a": "#c83737", "#c83737": "#16a34a", "#e8b85b": "#f8fafc" },
    { "#16a34a": "#1d4ed8", "#c83737": "#06b6d4", "#e8b85b": "#facc15" },
    { "#16a34a": "#9333ea", "#c83737": "#f59e0b", "#e8b85b": "#e2e8f0" },
    { "#16a34a": "#059669", "#c83737": "#6366f1", "#e8b85b": "#fde047" },
    { "#16a34a": "#d97706", "#c83737": "#0f766e", "#e8b85b": "#fef08a" },
    { "#16a34a": "#be185d", "#c83737": "#1e40af", "#e8b85b": "#f5d083" },
    { "#16a34a": "#0284c7", "#c83737": "#e11d48", "#e8b85b": "#bae6fd" },
    { "#16a34a": "#4f46e5", "#c83737": "#34d399", "#e8b85b": "#fde047" },
  ],
  "candy-cane": [
    { "#c83737": "#2563eb", "#16a34a": "#06b6d4", "#e8b85b": "#fbbf24" },
    { "#c83737": "#7c3aed", "#16a34a": "#ec4899", "#e8b85b": "#fde047" },
    { "#c83737": "#0d9488", "#16a34a": "#34d399", "#e8b85b": "#f97316" },
    { "#c83737": "#d97706", "#16a34a": "#f59e0b", "#e8b85b": "#2563eb" },
    { "#c83737": "#db2777", "#16a34a": "#9333ea", "#e8b85b": "#facc15" },
    { "#c83737": "#4f46e5", "#16a34a": "#38bdf8", "#e8b85b": "#f59e0b" },
    { "#c83737": "#65a30d", "#16a34a": "#059669", "#e8b85b": "#f43f5e" },
    { "#c83737": "#a21caf", "#16a34a": "#eab308", "#e8b85b": "#38bdf8" },
    { "#c83737": "#92400e", "#16a34a": "#d97706", "#e8b85b": "#fef08a" },
    { "#c83737": "#1d4ed8", "#16a34a": "#1e3a8a", "#e8b85b": "#38bdf8" },
    { "#c83737": "#be123c", "#16a34a": "#f97316", "#e8b85b": "#fde047" },
  ],
  snowman: [
    { "#c83737": "#2563eb", "#1f2937": "#1e3a8a", "#f97316": "#fb923c" },
    { "#c83737": "#7c3aed", "#1f2937": "#4c1d95", "#f97316": "#fbbf24" },
    { "#c83737": "#16a34a", "#1f2937": "#78350f", "#f97316": "#ea580c" },
    { "#c83737": "#0d9488", "#1f2937": "#334155", "#f97316": "#f59e0b" },
    { "#c83737": "#db2777", "#1f2937": "#881337", "#f97316": "#fb923c" },
    { "#c83737": "#eab308", "#1f2937": "#14532d", "#f97316": "#f43f5e" },
    { "#c83737": "#4f46e5", "#1f2937": "#374151", "#f97316": "#fbbf24" },
    { "#c83737": "#ea580c", "#1f2937": "#115e59", "#f97316": "#ef4444" },
    { "#c83737": "#9333ea", "#1f2937": "#312e81", "#f97316": "#f59e0b" },
    { "#c83737": "#0284c7", "#1f2937": "#0f172a", "#f97316": "#fb7185" },
    { "#c83737": "#059669", "#1f2937": "#064e3b", "#f97316": "#f59e0b" },
  ],
  reindeer: [
    // Brown nose
    { "#dc2626": "#78350f", "#fca5a5": "#a16207", "#16a34a": "#2563eb", "#a16207": "#92400e", "#b45309": "#78350f" },
    // Dark chocolate nose
    { "#dc2626": "#451a03", "#fca5a5": "#92400e", "#16a34a": "#db2777", "#a16207": "#b45309", "#b45309": "#92400e" },
    // Blue nose
    { "#dc2626": "#2563eb", "#fca5a5": "#93c5fd", "#16a34a": "#eab308", "#a16207": "#854d0e", "#b45309": "#a16207" },
    // Teal nose
    { "#dc2626": "#0d9488", "#fca5a5": "#5eead4", "#16a34a": "#f97316", "#a16207": "#78350f", "#b45309": "#92400e" },
    // Purple nose
    { "#dc2626": "#7c3aed", "#fca5a5": "#c4b5fd", "#16a34a": "#14b8a6", "#a16207": "#92400e", "#b45309": "#713f12" },
    // Gold nose
    { "#dc2626": "#eab308", "#fca5a5": "#fef08a", "#16a34a": "#dc2626", "#a16207": "#7c2d12", "#b45309": "#9a3412" },
    // Bubblegum pink nose
    { "#dc2626": "#ec4899", "#fca5a5": "#fbcfe8", "#16a34a": "#4f46e5", "#a16207": "#a16207", "#b45309": "#854d0e" },
    // Charcoal nose
    { "#dc2626": "#334155", "#fca5a5": "#94a3b8", "#16a34a": "#059669", "#a16207": "#ca8a04", "#b45309": "#a16207" },
    // Sky cyan nose
    { "#dc2626": "#0284c7", "#fca5a5": "#7dd3fc", "#16a34a": "#9333ea", "#a16207": "#9a3412", "#b45309": "#7c2d12" },
    // Emerald nose
    { "#dc2626": "#059669", "#fca5a5": "#6ee7b7", "#16a34a": "#6366f1", "#a16207": "#854d0e", "#b45309": "#713f12" },
    // Indigo nose
    { "#dc2626": "#4f46e5", "#fca5a5": "#a5b4fc", "#16a34a": "#0284c7", "#a16207": "#7c2d12", "#b45309": "#92400e" },
  ],
  gingerbread: [
    { "#b45309": "#78350f", "#f8f5ec": "#fef3c7", "#16a34a": "#2563eb", "#c83737": "#38bdf8", "#e8b85b": "#f472b6" },
    { "#b45309": "#d97706", "#f8f5ec": "#fce7f3", "#16a34a": "#9333ea", "#c83737": "#f59e0b", "#e8b85b": "#34d399" },
    { "#b45309": "#92400e", "#f8f5ec": "#e0f2fe", "#16a34a": "#db2777", "#c83737": "#2563eb", "#e8b85b": "#a855f7" },
    { "#b45309": "#a16207", "#f8f5ec": "#dcfce7", "#16a34a": "#0d9488", "#c83737": "#eab308", "#e8b85b": "#ef4444" },
    { "#b45309": "#c2410c", "#f8f5ec": "#f8fafc", "#16a34a": "#c83737", "#c83737": "#16a34a", "#e8b85b": "#38bdf8" },
    { "#b45309": "#854d0e", "#f8f5ec": "#fef9c3", "#16a34a": "#4f46e5", "#c83737": "#ec4899", "#e8b85b": "#14b8a6" },
    { "#b45309": "#7c2d12", "#f8f5ec": "#ffedd5", "#16a34a": "#0284c7", "#c83737": "#a855f7", "#e8b85b": "#fb923c" },
    { "#b45309": "#b45309", "#f8f5ec": "#ede9fe", "#16a34a": "#eab308", "#c83737": "#0d9488", "#e8b85b": "#ec4899" },
    { "#b45309": "#9a3412", "#f8f5ec": "#f1f5f9", "#16a34a": "#be185d", "#c83737": "#3b82f6", "#e8b85b": "#22c55e" },
    { "#b45309": "#ca8a04", "#f8f5ec": "#ecfeff", "#16a34a": "#1e40af", "#c83737": "#06b6d4", "#e8b85b": "#f43f5e" },
    { "#b45309": "#713f12", "#f8f5ec": "#fdf4ff", "#16a34a": "#059669", "#c83737": "#7c3aed", "#e8b85b": "#facc15" },
  ],
  "gift-box": [
    { "#c83737": "#2563eb", "#dc4848": "#3b82f6", "#e8b85b": "#e2e8f0", "#f5d083": "#ffffff" },
    { "#c83737": "#16a34a", "#dc4848": "#22c55e", "#e8b85b": "#dc2626", "#f5d083": "#fca5a5" },
    { "#c83737": "#7c3aed", "#dc4848": "#8b5cf6", "#e8b85b": "#fbbf24", "#f5d083": "#fef08a" },
    { "#c83737": "#0d9488", "#dc4848": "#14b8a6", "#e8b85b": "#f8fafc", "#f5d083": "#bae6fd" },
    { "#c83737": "#db2777", "#dc4848": "#ec4899", "#e8b85b": "#38bdf8", "#f5d083": "#e0f2fe" },
    { "#c83737": "#1e40af", "#dc4848": "#2563eb", "#e8b85b": "#f472b6", "#f5d083": "#fbcfe8" },
    { "#c83737": "#ea580c", "#dc4848": "#f97316", "#e8b85b": "#16a34a", "#f5d083": "#86efac" },
    { "#c83737": "#ca8a04", "#dc4848": "#eab308", "#e8b85b": "#be123c", "#f5d083": "#fda4af" },
    { "#c83737": "#6d28d9", "#dc4848": "#7c3aed", "#e8b85b": "#34d399", "#f5d083": "#a7f3d0" },
    { "#c83737": "#0284c7", "#dc4848": "#0ea5e9", "#e8b85b": "#fde047", "#f5d083": "#fef9c3" },
    { "#c83737": "#047857", "#dc4848": "#059669", "#e8b85b": "#f9a8d4", "#f5d083": "#fce7f3" },
  ],
  "jingle-bell": [
    { "#e8b85b": "#cbd5e1", "#f5d083": "#f1f5f9", "#d97706": "#64748b", "#16a34a": "#2563eb", "#c83737": "#38bdf8" },
    { "#e8b85b": "#c084fc", "#f5d083": "#e9d5ff", "#d97706": "#7c3aed", "#16a34a": "#0d9488", "#c83737": "#f472b6" },
    { "#e8b85b": "#fb7185", "#f5d083": "#fecdd3", "#d97706": "#be123c", "#16a34a": "#059669", "#c83737": "#fbbf24" },
    { "#e8b85b": "#60a5fa", "#f5d083": "#bfdbfe", "#d97706": "#1d4ed8", "#16a34a": "#4f46e5", "#c83737": "#f8fafc" },
    { "#e8b85b": "#ef4444", "#f5d083": "#fca5a5", "#d97706": "#991b1b", "#16a34a": "#15803d", "#c83737": "#fde047" },
    { "#e8b85b": "#34d399", "#f5d083": "#a7f3d0", "#d97706": "#047857", "#16a34a": "#0284c7", "#c83737": "#ec4899" },
    { "#e8b85b": "#d97706", "#f5d083": "#fbbf24", "#d97706": "#92400e", "#16a34a": "#7c3aed", "#c83737": "#38bdf8" },
    { "#e8b85b": "#f472b6", "#f5d083": "#fbcfe8", "#d97706": "#be185d", "#16a34a": "#14b8a6", "#c83737": "#fde047" },
    { "#e8b85b": "#38bdf8", "#f5d083": "#bae6fd", "#d97706": "#0369a1", "#16a34a": "#0f766e", "#c83737": "#f59e0b" },
    { "#e8b85b": "#a855f7", "#f5d083": "#d8b4fe", "#d97706": "#6b21a8", "#16a34a": "#2563eb", "#c83737": "#fb7185" },
    { "#e8b85b": "#94a3b8", "#f5d083": "#e2e8f0", "#d97706": "#475569", "#16a34a": "#047857", "#c83737": "#e11d48" },
  ],
  penguin: [
    { "#c83737": "#2563eb", "#1e293b": "#1e3a8a" },
    { "#c83737": "#16a34a", "#1e293b": "#1f2937" },
    { "#c83737": "#7c3aed", "#1e293b": "#312e81" },
    { "#c83737": "#0d9488", "#1e293b": "#0f172a" },
    { "#c83737": "#db2777", "#1e293b": "#334155" },
    { "#c83737": "#eab308", "#1e293b": "#1e293b" },
    { "#c83737": "#4f46e5", "#1e293b": "#1e1b4b" },
    { "#c83737": "#a21caf", "#1e293b": "#374151" },
    { "#c83737": "#0284c7", "#1e293b": "#334155" },
    { "#c83737": "#ea580c", "#1e293b": "#0f172a" },
    { "#c83737": "#059669", "#1e293b": "#1f2937" },
  ],
  "mini-santa": [
    { "#c83737": "#2563eb", "#e8b85b": "#e2e8f0" },
    { "#c83737": "#16a34a", "#e8b85b": "#fbbf24" },
    { "#c83737": "#7c3aed", "#e8b85b": "#f5d083" },
    { "#c83737": "#0d9488", "#e8b85b": "#fef08a" },
    { "#c83737": "#1e40af", "#e8b85b": "#fde047" },
    { "#c83737": "#d97706", "#e8b85b": "#f8fafc" },
    { "#c83737": "#db2777", "#e8b85b": "#bae6fd" },
    { "#c83737": "#6d28d9", "#e8b85b": "#cbd5e1" },
    { "#c83737": "#0284c7", "#e8b85b": "#facc15" },
    { "#c83737": "#059669", "#e8b85b": "#e2e8f0" },
    { "#c83737": "#334155", "#e8b85b": "#fbbf24" },
  ],
  ornament: [
    { "#c83737": "#2563eb", "#fca5a5": "#93c5fd", "#e8b85b": "#cbd5e1", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#16a34a", "#fca5a5": "#86efac", "#e8b85b": "#fbbf24", "#f8f5ec": "#fef3c7" },
    { "#c83737": "#7c3aed", "#fca5a5": "#d8b4fe", "#e8b85b": "#f5d083", "#f8f5ec": "#f3e8ff" },
    { "#c83737": "#0d9488", "#fca5a5": "#5eead4", "#e8b85b": "#fb7185", "#f8f5ec": "#ccfbf1" },
    { "#c83737": "#ca8a04", "#fca5a5": "#fef08a", "#e8b85b": "#dc2626", "#f8f5ec": "#fef9c3" },
    { "#c83737": "#db2777", "#fca5a5": "#fbcfe8", "#e8b85b": "#e2e8f0", "#f8f5ec": "#fce7f3" },
    { "#c83737": "#4f46e5", "#fca5a5": "#a5b4fc", "#e8b85b": "#38bdf8", "#f8f5ec": "#e0e7ff" },
    { "#c83737": "#ea580c", "#fca5a5": "#fdba74", "#e8b85b": "#fde047", "#f8f5ec": "#ffedd5" },
    { "#c83737": "#65a30d", "#fca5a5": "#bef264", "#e8b85b": "#14532d", "#f8f5ec": "#ecfccb" },
    { "#c83737": "#0284c7", "#fca5a5": "#7dd3fc", "#e8b85b": "#f472b6", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#a21caf", "#fca5a5": "#f0abfc", "#e8b85b": "#fcd34d", "#f8f5ec": "#fae8ff" },
  ],
  stocking: [
    { "#c83737": "#2563eb", "#16a34a": "#06b6d4", "#e8b85b": "#e2e8f0", "#f8f5ec": "#f1f5f9" },
    { "#c83737": "#16a34a", "#16a34a": "#c83737", "#e8b85b": "#fbbf24", "#f8f5ec": "#fef3c7" },
    { "#c83737": "#7c3aed", "#16a34a": "#ec4899", "#e8b85b": "#f5d083", "#f8f5ec": "#f3e8ff" },
    { "#c83737": "#0d9488", "#16a34a": "#1e3a8a", "#e8b85b": "#38bdf8", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#db2777", "#16a34a": "#be123c", "#e8b85b": "#fde047", "#f8f5ec": "#fce7f3" },
    { "#c83737": "#4f46e5", "#16a34a": "#0ea5e9", "#e8b85b": "#cbd5e1", "#f8f5ec": "#e0e7ff" },
    { "#c83737": "#ca8a04", "#16a34a": "#881337", "#e8b85b": "#fef08a", "#f8f5ec": "#fef9c3" },
    { "#c83737": "#059669", "#16a34a": "#0284c7", "#e8b85b": "#a7f3d0", "#f8f5ec": "#ecfdf5" },
    { "#c83737": "#a21caf", "#16a34a": "#4f46e5", "#e8b85b": "#f472b6", "#f8f5ec": "#fae8ff" },
    { "#c83737": "#1e40af", "#16a34a": "#f59e0b", "#e8b85b": "#38bdf8", "#f8f5ec": "#eff6ff" },
    { "#c83737": "#be123c", "#16a34a": "#0f766e", "#e8b85b": "#fcd34d", "#f8f5ec": "#fff1f2" },
  ],
};

function recolorSvg(svgText: string, colorMap: HexPaletteMap): string {
  return svgText.replace(HEX_COLOR_RE, (match) => {
    const replacement = colorMap[match.toLowerCase()];
    return replacement ?? match;
  });
}

function loadSvgImage(svgText: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode SVG decoy image"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  });
}

let decoyCachePromise: Promise<Map<string, DecoySprite[]>> | null = null;

async function buildDecoySprites(): Promise<Map<string, DecoySprite[]>> {
  const result = new Map<string, DecoySprite[]>();

  await Promise.all(
    PROPS.map(async (prop) => {
      try {
        const res = await fetch(prop.imageUrl);
        if (!res.ok) return;
        const svgText = await res.text();
        const palettes = PROP_PALETTES[prop.id] ?? [];
        const sprites: DecoySprite[] = [];

        await Promise.all(
          palettes
            .slice(0, DECOY_VARIATIONS_PER_PROP)
            .map(async (palette, variantIndex) => {
              try {
                const recolored = recolorSvg(svgText, palette);
                const image = await loadSvgImage(recolored);
                sprites.push({ propId: prop.id, variantIndex, image });
              } catch {
                // Skip individual malformed SVG variant gracefully.
              }
            })
        );

        sprites.sort((a, b) => a.variantIndex - b.variantIndex);
        if (sprites.length > 0) {
          result.set(prop.id, sprites);
        }
      } catch {
        // Skip unreachable prop SVG gracefully.
      }
    })
  );

  return result;
}

/**
 * Fetches all 12 playable prop SVGs once and caches up to 11 color-varied decoy
 * HTMLImageElements per prop (up to 132 distinct decoy sprites total).
 */
export function getDecoySprites(): Promise<Map<string, DecoySprite[]>> {
  if (!decoyCachePromise) {
    decoyCachePromise = buildDecoySprites().catch((err) => {
      decoyCachePromise = null;
      throw err;
    });
  }
  return decoyCachePromise;
}
