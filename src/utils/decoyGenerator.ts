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
    // Silver grey cat + royal blue hat
    { "#fb923c": "#94a3b8", "#f59e0b": "#64748b", "#fef3c7": "#f1f5f9", "#c83737": "#2563eb", "#f8f5ec": "#dbeafe", "#16a34a": "#e11d48", "#e8b85b": "#fbbf24" },
    // Charcoal cat + purple hat
    { "#fb923c": "#475569", "#f59e0b": "#334155", "#fef3c7": "#e2e8f0", "#c83737": "#7c3aed", "#f8f5ec": "#f3e8ff", "#16a34a": "#f59e0b", "#e8b85b": "#38bdf8" },
    // Butter cream cat + teal hat
    { "#fb923c": "#fde68a", "#f59e0b": "#ca8a04", "#fef3c7": "#fffbeb", "#c83737": "#0d9488", "#f8f5ec": "#ccfbf1", "#16a34a": "#e11d48", "#e8b85b": "#f472b6" },
    // Dark espresso cat + emerald hat
    { "#fb923c": "#78350f", "#f59e0b": "#451a03", "#fef3c7": "#fde68a", "#c83737": "#15803d", "#f8f5ec": "#dcfce7", "#16a34a": "#e11d48", "#e8b85b": "#fde047" },
    // Snowy white cat + indigo hat
    { "#fb923c": "#e2e8f0", "#f59e0b": "#94a3b8", "#fef3c7": "#ffffff", "#c83737": "#4f46e5", "#f8f5ec": "#e0e7ff", "#16a34a": "#0ea5e9", "#e8b85b": "#f59e0b" },
    // Steel blue cat + magenta hat
    { "#fb923c": "#60a5fa", "#f59e0b": "#2563eb", "#fef3c7": "#eff6ff", "#c83737": "#be185d", "#f8f5ec": "#fce7f3", "#16a34a": "#14b8a6", "#e8b85b": "#fde047" },
    // Icy sky cat + cyan hat
    { "#fb923c": "#7dd3fc", "#f59e0b": "#0284c7", "#fef3c7": "#f0f9ff", "#c83737": "#0284c7", "#f8f5ec": "#e0f2fe", "#16a34a": "#9333ea", "#e8b85b": "#facc15" },
    // Lilac cat + forest green hat
    { "#fb923c": "#c084fc", "#f59e0b": "#9333ea", "#fef3c7": "#f3e8ff", "#c83737": "#166534", "#f8f5ec": "#dcfce7", "#16a34a": "#db2777", "#e8b85b": "#fcd34d" },
    // Periwinkle cat + navy hat
    { "#fb923c": "#818cf8", "#f59e0b": "#4f46e5", "#fef3c7": "#eef2ff", "#c83737": "#1d4ed8", "#f8f5ec": "#dbeafe", "#16a34a": "#f59e0b", "#e8b85b": "#fde047" },
    // Mint tuxedo cat + gold hat
    { "#fb923c": "#6ee7b7", "#f59e0b": "#059669", "#fef3c7": "#ecfdf5", "#c83737": "#ca8a04", "#f8f5ec": "#fef9c3", "#16a34a": "#2563eb", "#e8b85b": "#f472b6" },
    // Rose calico cat + plum hat
    { "#fb923c": "#f472b6", "#f59e0b": "#db2777", "#fef3c7": "#fdf2f8", "#c83737": "#6d28d9", "#f8f5ec": "#f3e8ff", "#16a34a": "#14b8a6", "#e8b85b": "#fef08a" },
  ],
  elf: [
    { "#16a34a": "#2563eb", "#c83737": "#eab308", "#e8b85b": "#f8fafc" },
    { "#16a34a": "#7c3aed", "#c83737": "#ec4899", "#e8b85b": "#cbd5e1" },
    { "#16a34a": "#0d9488", "#c83737": "#f97316", "#e8b85b": "#fde047" },
    { "#16a34a": "#c83737", "#c83737": "#16a34a", "#e8b85b": "#f8fafc" },
    { "#16a34a": "#1d4ed8", "#c83737": "#06b6d4", "#e8b85b": "#facc15" },
    { "#16a34a": "#9333ea", "#c83737": "#f59e0b", "#e8b85b": "#e2e8f0" },
    { "#16a34a": "#0369a1", "#c83737": "#f43f5e", "#e8b85b": "#fde047" },
    { "#16a34a": "#d97706", "#c83737": "#0f766e", "#e8b85b": "#fef08a" },
    { "#16a34a": "#be185d", "#c83737": "#1e40af", "#e8b85b": "#f5d083" },
    { "#16a34a": "#0284c7", "#c83737": "#e11d48", "#e8b85b": "#bae6fd" },
    { "#16a34a": "#4f46e5", "#c83737": "#34d399", "#e8b85b": "#fde047" },
  ],
  "candy-cane": [
    // Near-original red stripes with different bow/knot colors (4 variants)
    { "#16a34a": "#2563eb", "#e8b85b": "#cbd5e1" },
    { "#16a34a": "#eab308", "#e8b85b": "#e2e8f0" },
    { "#f8f5ec": "#dcfce7", "#16a34a": "#7c3aed", "#e8b85b": "#f472b6" },
    { "#f8f5ec": "#fef3c7", "#c83737": "#be123c", "#16a34a": "#0d9488", "#e8b85b": "#38bdf8" },
    // Non-red striped variants (7 variants)
    { "#c83737": "#2563eb", "#16a34a": "#06b6d4", "#e8b85b": "#fbbf24" },
    { "#c83737": "#7c3aed", "#16a34a": "#ec4899", "#e8b85b": "#fde047" },
    { "#c83737": "#0d9488", "#16a34a": "#34d399", "#e8b85b": "#f97316" },
    { "#c83737": "#d97706", "#16a34a": "#f59e0b", "#e8b85b": "#2563eb" },
    { "#c83737": "#db2777", "#16a34a": "#9333ea", "#e8b85b": "#facc15" },
    { "#c83737": "#4f46e5", "#16a34a": "#38bdf8", "#e8b85b": "#f59e0b" },
    { "#c83737": "#16a34a", "#16a34a": "#eab308", "#e8b85b": "#38bdf8" },
  ],
  snowman: [
    { "#c83737": "#eab308", "#1f2937": "#1d4ed8", "#f8f5ec": "#e0f2fe", "#f97316": "#fb923c" },
    { "#c83737": "#06b6d4", "#1f2937": "#15803d", "#f8f5ec": "#ecfdf5", "#f97316": "#fbbf24" },
    { "#c83737": "#65a30d", "#1f2937": "#6d28d9", "#f8f5ec": "#f3e8ff", "#f97316": "#ea580c" },
    { "#c83737": "#ec4899", "#1f2937": "#9f1239", "#f8f5ec": "#fce7f3", "#f97316": "#f59e0b" },
    { "#c83737": "#3b82f6", "#1f2937": "#0f766e", "#f8f5ec": "#ccfbf1", "#f97316": "#fb923c" },
    { "#c83737": "#8b5cf6", "#1f2937": "#b45309", "#f8f5ec": "#fef9c3", "#f97316": "#f43f5e" },
    { "#c83737": "#f97316", "#1f2937": "#a21caf", "#f8f5ec": "#fae8ff", "#f97316": "#fbbf24" },
    { "#c83737": "#10b981", "#1f2937": "#3730a3", "#f8f5ec": "#e0e7ff", "#f97316": "#ef4444" },
    { "#c83737": "#f59e0b", "#1f2937": "#0369a1", "#f8f5ec": "#cffafe", "#f97316": "#ea580c" },
    { "#c83737": "#0284c7", "#1f2937": "#4d7c0f", "#f8f5ec": "#f0fdf4", "#f97316": "#fb7185" },
    { "#c83737": "#14b8a6", "#1f2937": "#7c2d12", "#f8f5ec": "#ffedd5", "#f97316": "#f59e0b" },
  ],
  reindeer: [
    // Cool silver-grey coat + royal blue nose
    { "#b45309": "#94a3b8", "#a16207": "#64748b", "#fde68a": "#e2e8f0", "#78350f": "#475569", "#dc2626": "#2563eb", "#fca5a5": "#93c5fd", "#16a34a": "#e11d48", "#e8b85b": "#fbbf24" },
    // Sandy beige coat + forest green nose
    { "#b45309": "#d6b384", "#a16207": "#b89364", "#fde68a": "#fef3c7", "#78350f": "#92400e", "#dc2626": "#16a34a", "#fca5a5": "#86efac", "#16a34a": "#2563eb", "#e8b85b": "#f472b6" },
    // Arctic cream coat + brown nose
    { "#b45309": "#e5e7eb", "#a16207": "#cbd5e1", "#fde68a": "#ffffff", "#78350f": "#64748b", "#dc2626": "#78350f", "#fca5a5": "#a16207", "#16a34a": "#db2777", "#e8b85b": "#38bdf8" },
    // Bright caramel coat + teal nose
    { "#b45309": "#eab308", "#a16207": "#ca8a04", "#fde68a": "#fef9c3", "#78350f": "#854d0e", "#dc2626": "#0d9488", "#fca5a5": "#5eead4", "#16a34a": "#4f46e5", "#e8b85b": "#f8fafc" },
    // Dark espresso coat + purple nose
    { "#b45309": "#57321a", "#a16207": "#3f2110", "#fde68a": "#d6b384", "#78350f": "#291408", "#dc2626": "#7c3aed", "#fca5a5": "#c4b5fd", "#16a34a": "#14b8a6", "#e8b85b": "#fde047" },
    // Misty blue-grey coat + gold nose
    { "#b45309": "#7c93b0", "#a16207": "#5c7290", "#fde68a": "#e0f2fe", "#78350f": "#334155", "#dc2626": "#eab308", "#fca5a5": "#fef08a", "#16a34a": "#e11d48", "#e8b85b": "#cbd5e1" },
    // Tawny peach coat + charcoal nose
    { "#b45309": "#e09161", "#a16207": "#c47447", "#fde68a": "#ffedd5", "#78350f": "#9a3412", "#dc2626": "#334155", "#fca5a5": "#94a3b8", "#16a34a": "#0284c7", "#e8b85b": "#fde047" },
    // Rosy taupe coat + sky cyan nose
    { "#b45309": "#b88c99", "#a16207": "#966b78", "#fde68a": "#fce7f3", "#78350f": "#6b3746", "#dc2626": "#0284c7", "#fca5a5": "#7dd3fc", "#16a34a": "#9333ea", "#e8b85b": "#fef08a" },
    // Lavender-grey coat + pink nose
    { "#b45309": "#a599c7", "#a16207": "#8276a8", "#fde68a": "#ede9fe", "#78350f": "#4c1d95", "#dc2626": "#ec4899", "#fca5a5": "#fbcfe8", "#16a34a": "#10b981", "#e8b85b": "#fde047" },
    // Olive-khaki coat + indigo nose
    { "#b45309": "#9ca36f", "#a16207": "#7d8452", "#fde68a": "#ecfccb", "#78350f": "#3f6212", "#dc2626": "#4f46e5", "#fca5a5": "#a5b4fc", "#16a34a": "#d97706", "#e8b85b": "#f8fafc" },
    // Copper-rust coat + dark chocolate nose
    { "#b45309": "#c86438", "#a16207": "#a14824", "#fde68a": "#ffedd5", "#78350f": "#6b2511", "#dc2626": "#451a03", "#fca5a5": "#92400e", "#16a34a": "#06b6d4", "#e8b85b": "#fde047" },
  ],
  gingerbread: [
    // Dark cocoa dough + blue icing
    { "#b45309": "#5c2d16", "#f8f5ec": "#e0f2fe", "#16a34a": "#2563eb", "#c83737": "#38bdf8", "#e8b85b": "#f472b6" },
    // Pale vanilla dough + strawberry icing
    { "#b45309": "#eab875", "#f8f5ec": "#fce7f3", "#16a34a": "#9333ea", "#c83737": "#f59e0b", "#e8b85b": "#34d399" },
    // Golden honey dough + lavender icing
    { "#b45309": "#d99b26", "#f8f5ec": "#e9d5ff", "#16a34a": "#db2777", "#c83737": "#2563eb", "#e8b85b": "#a855f7" },
    // Matcha green dough + mint icing
    { "#b45309": "#658b4e", "#f8f5ec": "#dcfce7", "#16a34a": "#0d9488", "#c83737": "#eab308", "#e8b85b": "#f43f5e" },
    // Berry pink dough + cream icing
    { "#b45309": "#c96a7a", "#f8f5ec": "#fef3c7", "#16a34a": "#1e40af", "#c83737": "#06b6d4", "#e8b85b": "#38bdf8" },
    // Ube lavender dough + lemon icing
    { "#b45309": "#8b6fa8", "#f8f5ec": "#fef9c3", "#16a34a": "#4f46e5", "#c83737": "#ec4899", "#e8b85b": "#14b8a6" },
    // Oat grey dough + peach icing
    { "#b45309": "#8d7f74", "#f8f5ec": "#ffedd5", "#16a34a": "#0284c7", "#c83737": "#a855f7", "#e8b85b": "#fb923c" },
    // Cinnamon orange dough + teal icing
    { "#b45309": "#d46a31", "#f8f5ec": "#ccfbf1", "#16a34a": "#eab308", "#c83737": "#0d9488", "#e8b85b": "#ec4899" },
    // Frost blue dough + silver icing
    { "#b45309": "#5b84b1", "#f8f5ec": "#f1f5f9", "#16a34a": "#be185d", "#c83737": "#3b82f6", "#e8b85b": "#22c55e" },
    // Lemon shortbread dough + sky icing
    { "#b45309": "#d4c26a", "#f8f5ec": "#bae6fd", "#16a34a": "#1e40af", "#c83737": "#06b6d4", "#e8b85b": "#f43f5e" },
    // Espresso brownie dough + butter icing
    { "#b45309": "#4a2518", "#f8f5ec": "#fde68a", "#16a34a": "#059669", "#c83737": "#7c3aed", "#e8b85b": "#facc15" },
  ],
  "gift-box": [
    // Near-original red boxes with distinctly recolored ribbons (4 variants)
    { "#e8b85b": "#16a34a", "#f5d083": "#4ade80" },
    { "#e8b85b": "#cbd5e1", "#f5d083": "#ffffff" },
    { "#e8b85b": "#2563eb", "#f5d083": "#93c5fd" },
    { "#e8b85b": "#0891b2", "#f5d083": "#67e8f9" },
    // Non-red gift boxes (7 variants)
    { "#c83737": "#16a34a", "#dc4848": "#22c55e", "#e8b85b": "#dc2626", "#f5d083": "#fca5a5" },
    { "#c83737": "#2563eb", "#dc4848": "#3b82f6", "#e8b85b": "#fbbf24", "#f5d083": "#fef08a" },
    { "#c83737": "#7c3aed", "#dc4848": "#8b5cf6", "#e8b85b": "#fbbf24", "#f5d083": "#fef08a" },
    { "#c83737": "#0d9488", "#dc4848": "#14b8a6", "#e8b85b": "#f8fafc", "#f5d083": "#bae6fd" },
    { "#c83737": "#ca8a04", "#dc4848": "#eab308", "#e8b85b": "#be123c", "#f5d083": "#fda4af" },
    { "#c83737": "#ea580c", "#dc4848": "#f97316", "#e8b85b": "#16a34a", "#f5d083": "#86efac" },
    { "#c83737": "#1e40af", "#dc4848": "#2563eb", "#e8b85b": "#f472b6", "#f5d083": "#fbcfe8" },
  ],
  "jingle-bell": [
    // Near-original gold/brass bells with distinct holly & berry colors (4 variants)
    { "#16a34a": "#2563eb", "#c83737": "#38bdf8" },
    { "#16a34a": "#7c3aed", "#c83737": "#f472b6" },
    { "#16a34a": "#0d9488", "#c83737": "#e2e8f0" },
    { "#e8b85b": "#eab308", "#f5d083": "#fde047", "#d97706": "#b45309", "#16a34a": "#be123c", "#c83737": "#2563eb" },
    // Non-gold bells (7 variants)
    { "#e8b85b": "#cbd5e1", "#f5d083": "#f1f5f9", "#d97706": "#64748b", "#16a34a": "#2563eb", "#c83737": "#38bdf8" },
    { "#e8b85b": "#fb7185", "#f5d083": "#fecdd3", "#d97706": "#be123c", "#16a34a": "#059669", "#c83737": "#fbbf24" },
    { "#e8b85b": "#60a5fa", "#f5d083": "#bfdbfe", "#d97706": "#1d4ed8", "#16a34a": "#4f46e5", "#c83737": "#f8fafc" },
    { "#e8b85b": "#ef4444", "#f5d083": "#fca5a5", "#d97706": "#991b1b", "#16a34a": "#15803d", "#c83737": "#fde047" },
    { "#e8b85b": "#34d399", "#f5d083": "#a7f3d0", "#d97706": "#047857", "#16a34a": "#0284c7", "#c83737": "#ec4899" },
    { "#e8b85b": "#c084fc", "#f5d083": "#e9d5ff", "#d97706": "#7c3aed", "#16a34a": "#0d9488", "#c83737": "#f472b6" },
    { "#e8b85b": "#d97706", "#f5d083": "#fbbf24", "#d97706": "#92400e", "#16a34a": "#7c3aed", "#c83737": "#38bdf8" },
  ],
  penguin: [
    // Varied dark-plumage hues + bright non-red hats/scarves
    { "#1e293b": "#1d4ed8", "#c83737": "#eab308", "#f8f5ec": "#e0f2fe", "#f59e0b": "#fb923c" },
    { "#1e293b": "#5b21b6", "#c83737": "#06b6d4", "#f8f5ec": "#f3e8ff", "#f59e0b": "#fbbf24" },
    { "#1e293b": "#0f766e", "#c83737": "#10b981", "#f8f5ec": "#ccfbf1", "#f59e0b": "#ea580c" },
    { "#1e293b": "#3b82f6", "#c83737": "#a855f7", "#f8f5ec": "#eff6ff", "#f59e0b": "#f59e0b" },
    { "#1e293b": "#166534", "#c83737": "#ec4899", "#f8f5ec": "#dcfce7", "#f59e0b": "#fbbf24" },
    { "#1e293b": "#86198f", "#c83737": "#f97316", "#f8f5ec": "#fae8ff", "#f59e0b": "#38bdf8" },
    { "#1e293b": "#78350f", "#c83737": "#84cc16", "#f8f5ec": "#fef3c7", "#f59e0b": "#fb7185" },
    { "#1e293b": "#3730a3", "#c83737": "#38bdf8", "#f8f5ec": "#e0e7ff", "#f59e0b": "#f59e0b" },
    { "#1e293b": "#0284c7", "#c83737": "#fbbf24", "#f8f5ec": "#f0f9ff", "#f59e0b": "#ea580c" },
    { "#1e293b": "#881337", "#c83737": "#8b5cf6", "#f8f5ec": "#fff1f2", "#f59e0b": "#fbbf24" },
    { "#1e293b": "#475569", "#c83737": "#14b8a6", "#f8f5ec": "#f1f5f9", "#f59e0b": "#f97316" },
  ],
  "mini-santa": [
    { "#c83737": "#2563eb", "#f8f5ec": "#dbeafe", "#e8b85b": "#cbd5e1", "#f43f5e": "#60a5fa" },
    { "#c83737": "#16a34a", "#f8f5ec": "#dcfce7", "#e8b85b": "#fbbf24", "#f43f5e": "#fb923c" },
    { "#c83737": "#7c3aed", "#f8f5ec": "#f3e8ff", "#e8b85b": "#38bdf8", "#f43f5e": "#e879f9" },
    { "#c83737": "#0d9488", "#f8f5ec": "#ccfbf1", "#e8b85b": "#fef08a", "#f43f5e": "#2dd4bf" },
    { "#c83737": "#1e40af", "#f8f5ec": "#e0e7ff", "#e8b85b": "#fde047", "#f43f5e": "#818cf8" },
    { "#c83737": "#d97706", "#f8f5ec": "#fef3c7", "#e8b85b": "#f8fafc", "#f43f5e": "#fbbf24" },
    { "#c83737": "#be185d", "#f8f5ec": "#fce7f3", "#e8b85b": "#bae6fd", "#f43f5e": "#f472b6" },
    { "#c83737": "#ea580c", "#f8f5ec": "#ffedd5", "#e8b85b": "#fde047", "#f43f5e": "#fb923c" },
    { "#c83737": "#0284c7", "#f8f5ec": "#cffafe", "#e8b85b": "#facc15", "#f43f5e": "#38bdf8" },
    { "#c83737": "#15803d", "#f8f5ec": "#ecfccb", "#e8b85b": "#e2e8f0", "#f43f5e": "#4ade80" },
    { "#c83737": "#334155", "#f8f5ec": "#f1f5f9", "#e8b85b": "#fbbf24", "#f43f5e": "#94a3b8" },
  ],
  ornament: [
    // Near-original red ornaments with non-gold accents (4 variants)
    { "#e8b85b": "#16a34a", "#f8f5ec": "#fef3c7" },
    { "#e8b85b": "#2563eb", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#be123c", "#fca5a5": "#fda4af", "#e8b85b": "#cbd5e1", "#f8f5ec": "#22c55e" },
    { "#c83737": "#dc2626", "#fca5a5": "#fecaca", "#e8b85b": "#06b6d4", "#f8f5ec": "#f472b6" },
    // Non-red ornaments (7 variants)
    { "#c83737": "#2563eb", "#fca5a5": "#93c5fd", "#e8b85b": "#cbd5e1", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#16a34a", "#fca5a5": "#86efac", "#e8b85b": "#fbbf24", "#f8f5ec": "#fef3c7" },
    { "#c83737": "#7c3aed", "#fca5a5": "#d8b4fe", "#e8b85b": "#f5d083", "#f8f5ec": "#f3e8ff" },
    { "#c83737": "#0d9488", "#fca5a5": "#5eead4", "#e8b85b": "#fb7185", "#f8f5ec": "#ccfbf1" },
    { "#c83737": "#ca8a04", "#fca5a5": "#fef08a", "#e8b85b": "#dc2626", "#f8f5ec": "#fef9c3" },
    { "#c83737": "#db2777", "#fca5a5": "#fbcfe8", "#e8b85b": "#e2e8f0", "#f8f5ec": "#fce7f3" },
    { "#c83737": "#ea580c", "#fca5a5": "#fdba74", "#e8b85b": "#fde047", "#f8f5ec": "#ffedd5" },
  ],
  stocking: [
    // Near-original red stockings with distinct toe/heel colors (4 variants)
    { "#16a34a": "#2563eb", "#e8b85b": "#cbd5e1" },
    { "#c83737": "#b91c1c", "#16a34a": "#eab308", "#e8b85b": "#16a34a", "#f8f5ec": "#fef3c7" },
    { "#c83737": "#be123c", "#16a34a": "#7c3aed", "#e8b85b": "#06b6d4" },
    { "#16a34a": "#0284c7", "#e8b85b": "#f472b6", "#f8f5ec": "#e0f2fe" },
    // Non-red stockings (7 variants)
    { "#c83737": "#2563eb", "#16a34a": "#06b6d4", "#e8b85b": "#e2e8f0", "#f8f5ec": "#f1f5f9" },
    { "#c83737": "#16a34a", "#16a34a": "#c83737", "#e8b85b": "#fbbf24", "#f8f5ec": "#fef3c7" },
    { "#c83737": "#7c3aed", "#16a34a": "#ec4899", "#e8b85b": "#f5d083", "#f8f5ec": "#f3e8ff" },
    { "#c83737": "#0d9488", "#16a34a": "#1e3a8a", "#e8b85b": "#38bdf8", "#f8f5ec": "#e0f2fe" },
    { "#c83737": "#db2777", "#16a34a": "#be123c", "#e8b85b": "#fde047", "#f8f5ec": "#fce7f3" },
    { "#c83737": "#ca8a04", "#16a34a": "#881337", "#e8b85b": "#fef08a", "#f8f5ec": "#fef9c3" },
    { "#c83737": "#4f46e5", "#16a34a": "#0ea5e9", "#e8b85b": "#cbd5e1", "#f8f5ec": "#e0e7ff" },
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
