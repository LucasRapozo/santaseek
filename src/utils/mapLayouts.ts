import { GAME_CONSTANTS, type DecoyCountPerProp } from "../../shared/types";
import type { MapLightPoint } from "../data/maps";
import { PROPS } from "../data/props";
import { DECOY_VARIATIONS_PER_PROP } from "./decoyGenerator";

export type ProceduralMapId =
  | "christmas-village"
  | "santa-workshop"
  | "polar-station";

export function isProceduralMapId(id: string): id is ProceduralMapId {
  return (
    id === "christmas-village" ||
    id === "santa-workshop" ||
    id === "polar-station"
  );
}

/**
 * Deterministic 32-bit PRNG (Mulberry32) so every client with the same
 * `(mapId, mapSeed)` computes the exact same layout and decoy positions.
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MAP_CANVAS_ASPECT_RATIO = 16 / 9;

export interface LightOffset {
  rx: number;
  ry: number;
  color: string;
  radius: number;
}

export interface ObjectCollisionInset {
  x: number;
  top: number;
  bottom: number;
}

export interface BlockedRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ObjectSpec {
  id: string;
  imageUrl: string;
  aspectRatio: number;
  baseWidth: number;
  layer: "ground" | "object";
  cropTopRatio?: number;
  collisionInset?: ObjectCollisionInset;
  lightOffsets?: LightOffset[];
}

export interface PlacedSceneObject {
  spec: ObjectSpec;
  x: number;
  bottomY: number;
  width: number;
  height: number;
  flipX: boolean;
  rotationDeg: number;
  sortY: number;
}

export interface PlacedDecoy {
  propId: string;
  variantIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotationDeg: number;
  flipX: boolean;
  sortY: number;
}

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapEventAnchors {
  iceRinkCenter?: MapPoint;
  chaletWindows: MapPoint[];
  locomotiveChimney?: MapPoint;
  trackSideSpots: MapPoint[];
  polarBearSpots: MapPoint[];
  decoySpots: MapPoint[];
}

export const EMPTY_MAP_EVENT_ANCHORS: MapEventAnchors = {
  chaletWindows: [],
  trackSideSpots: [],
  polarBearSpots: [],
  decoySpots: [],
};

export interface ScenePlan {
  baseImageUrl: string;
  layoutIndex: number;
  groundObjects: PlacedSceneObject[];
  sceneObjects: PlacedSceneObject[];
  blockedRects: BlockedRect[];
  decoys: PlacedDecoy[];
  lightPoints: MapLightPoint[];
  eventAnchors: MapEventAnchors;
}

interface ObjectSlot {
  type: string;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  jitterX?: number;
  jitterY?: number;
}

interface PolarTrainConfig {
  locomotiveX: number;
  carriages: 1 | 2 | 3;
  facing: "right" | "left";
}

interface MapLayoutTemplate {
  ground: ObjectSlot[];
  objects: ObjectSlot[];
  train?: PolarTrainConfig;
}

const OBJECT_SPECS: Record<ProceduralMapId, Record<string, ObjectSpec>> = {
  "christmas-village": {
    "ice-rink": {
      id: "ice-rink",
      imageUrl: "/maps/objects/village/ice-rink.webp",
      aspectRatio: 560 / 359,
      baseWidth: 0.22,
      layer: "ground",
    },
    chalet: {
      id: "chalet",
      imageUrl: "/maps/objects/village/chalet.webp",
      aspectRatio: 560 / 498,
      baseWidth: 0.135,
      layer: "object",
      lightOffsets: [
        { rx: 0.36, ry: 0.44, color: "#fde047", radius: 1.05 },
        { rx: 0.21, ry: 0.72, color: "#fde047", radius: 1.15 },
        { rx: 0.51, ry: 0.72, color: "#fde047", radius: 1.15 },
        { rx: 0.79, ry: 0.72, color: "#fde047", radius: 1.15 },
      ],
    },
    stall: {
      id: "stall",
      imageUrl: "/maps/objects/village/stall.webp",
      aspectRatio: 560 / 482,
      baseWidth: 0.11,
      layer: "object",
      lightOffsets: [
        { rx: 0.23, ry: 0.46, color: "#fef08a", radius: 1.0 },
        { rx: 0.42, ry: 0.46, color: "#fef08a", radius: 1.0 },
        { rx: 0.62, ry: 0.46, color: "#fef08a", radius: 1.0 },
        { rx: 0.81, ry: 0.46, color: "#fef08a", radius: 1.0 },
      ],
    },
    tree: {
      id: "tree",
      imageUrl: "/maps/objects/village/tree.webp",
      aspectRatio: 368 / 560,
      baseWidth: 0.08,
      layer: "object",
      collisionInset: { x: 0.08, top: 0.06, bottom: 0.02 },
      lightOffsets: [
        { rx: 0.5, ry: 0.09, color: "#fbbf24", radius: 1.3 },
        { rx: 0.42, ry: 0.42, color: "#f87171", radius: 0.85 },
        { rx: 0.62, ry: 0.56, color: "#60a5fa", radius: 0.85 },
        { rx: 0.35, ry: 0.68, color: "#fef08a", radius: 0.85 },
      ],
    },
    sleigh: {
      id: "sleigh",
      imageUrl: "/maps/objects/village/sleigh.webp",
      aspectRatio: 560 / 450,
      baseWidth: 0.105,
      layer: "object",
    },
    lamppost: {
      id: "lamppost",
      imageUrl: "/maps/objects/village/lamppost.webp",
      aspectRatio: 208 / 560,
      baseWidth: 0.036,
      layer: "object",
      collisionInset: { x: 0.08, top: 0.06, bottom: 0.02 },
      lightOffsets: [{ rx: 0.5, ry: 0.2, color: "#fef08a", radius: 1.45 }],
    },
  },
  "santa-workshop": {
    rug: {
      id: "rug",
      imageUrl: "/maps/objects/workshop/rug.webp",
      aspectRatio: 560 / 345,
      baseWidth: 0.22,
      layer: "ground",
    },
    shelf: {
      id: "shelf",
      imageUrl: "/maps/objects/workshop/shelf.webp",
      aspectRatio: 560 / 380,
      baseWidth: 0.15,
      layer: "object",
    },
    conveyor: {
      id: "conveyor",
      imageUrl: "/maps/objects/workshop/conveyor.webp",
      aspectRatio: 560 / 219,
      baseWidth: 0.21,
      layer: "object",
    },
    workbench: {
      id: "workbench",
      imageUrl: "/maps/objects/workshop/workbench.webp",
      aspectRatio: 560 / 305,
      baseWidth: 0.135,
      layer: "object",
    },
    "wrapping-desk": {
      id: "wrapping-desk",
      imageUrl: "/maps/objects/workshop/wrapping-desk.webp",
      aspectRatio: 560 / 434,
      baseWidth: 0.125,
      layer: "object",
    },
    crate: {
      id: "crate",
      imageUrl: "/maps/objects/workshop/crate.webp",
      aspectRatio: 498 / 508,
      baseWidth: 0.068,
      layer: "object",
    },
  },
  "polar-station": {
    locomotive: {
      id: "locomotive",
      imageUrl: "/maps/objects/polar-station/locomotive.webp",
      aspectRatio: 719 / 396,
      baseWidth: 0.205,
      layer: "object",
      lightOffsets: [
        { rx: 0.82, ry: 0.37, color: "#fef08a", radius: 1.5 },
        { rx: 0.16, ry: 0.48, color: "#fbbf24", radius: 1.05 },
      ],
    },
    carriage: {
      id: "carriage",
      imageUrl: "/maps/objects/polar-station/carriage.webp",
      aspectRatio: 720 / (311 * (1 - 0.095)),
      baseWidth: 0.205,
      layer: "object",
      cropTopRatio: 0.095,
      lightOffsets: [
        { rx: 0.2, ry: 0.5, color: "#fde047", radius: 1.05 },
        { rx: 0.4, ry: 0.5, color: "#fde047", radius: 1.05 },
        { rx: 0.6, ry: 0.5, color: "#fde047", radius: 1.05 },
        { rx: 0.8, ry: 0.5, color: "#fde047", radius: 1.05 },
      ],
    },
    kiosk: {
      id: "kiosk",
      imageUrl: "/maps/objects/polar-station/kiosk.webp",
      aspectRatio: 549 / 560,
      baseWidth: 0.12,
      layer: "object",
      lightOffsets: [
        { rx: 0.22, ry: 0.48, color: "#fef08a", radius: 1.05 },
        { rx: 0.52, ry: 0.52, color: "#fef08a", radius: 1.05 },
        { rx: 0.78, ry: 0.49, color: "#fef08a", radius: 1.05 },
      ],
    },
    "clock-tower": {
      id: "clock-tower",
      imageUrl: "/maps/objects/polar-station/clock-tower.webp",
      aspectRatio: 222 / 560,
      baseWidth: 0.068,
      layer: "object",
      collisionInset: { x: 0.08, top: 0.06, bottom: 0.02 },
      lightOffsets: [
        { rx: 0.5, ry: 0.28, color: "#fef08a", radius: 1.4 },
        { rx: 0.48, ry: 0.62, color: "#f87171", radius: 0.85 },
        { rx: 0.56, ry: 0.76, color: "#60a5fa", radius: 0.85 },
      ],
    },
    bench: {
      id: "bench",
      imageUrl: "/maps/objects/polar-station/bench.webp",
      aspectRatio: 560 / 374,
      baseWidth: 0.095,
      layer: "object",
    },
    "pine-tree": {
      id: "pine-tree",
      imageUrl: "/maps/objects/polar-station/pine-tree.webp",
      aspectRatio: 375 / 560,
      baseWidth: 0.082,
      layer: "object",
      collisionInset: { x: 0.08, top: 0.06, bottom: 0.02 },
      lightOffsets: [
        { rx: 0.5, ry: 0.08, color: "#fbbf24", radius: 1.3 },
        { rx: 0.44, ry: 0.46, color: "#60a5fa", radius: 0.85 },
        { rx: 0.62, ry: 0.64, color: "#fef08a", radius: 0.85 },
      ],
    },
  },
};

const VILLAGE_BASE_LIGHTS: MapLightPoint[] = [
  { x: 0.869, y: 0.088, color: "#fef9c3", radius: 1.85 },
];

const WORKSHOP_BASE_LIGHTS: MapLightPoint[] = [
  { x: 0.5, y: 0.225, color: "#fb923c", radius: 2.0 },
  { x: 0.06, y: 0.032, color: "#fbbf24", radius: 1.0 },
  { x: 0.16, y: 0.036, color: "#f87171", radius: 1.0 },
  { x: 0.26, y: 0.032, color: "#60a5fa", radius: 1.0 },
  { x: 0.36, y: 0.036, color: "#fbbf24", radius: 1.0 },
  { x: 0.64, y: 0.036, color: "#60a5fa", radius: 1.0 },
  { x: 0.74, y: 0.032, color: "#f87171", radius: 1.0 },
  { x: 0.84, y: 0.036, color: "#fbbf24", radius: 1.0 },
  { x: 0.94, y: 0.032, color: "#60a5fa", radius: 1.0 },
];

const POLAR_STATION_BASE_LIGHTS: MapLightPoint[] = [
  { x: 0.15, y: 0.12, color: "#6ee7b7", radius: 1.35 },
  { x: 0.52, y: 0.1, color: "#5eead4", radius: 1.35 },
  { x: 0.84, y: 0.14, color: "#6ee7b7", radius: 1.35 },
];

/**
 * 10 distinct structural layouts for Vila Natalina Movimentada.
 */
const VILLAGE_LAYOUTS: MapLayoutTemplate[] = [
  // 0: Classic Plaza Rink
  {
    ground: [{ type: "ice-rink", x: 0.5, y: 0.79, scale: 1.08 }],
    objects: [
      { type: "chalet", x: 0.13, y: 0.43, scale: 0.98 },
      { type: "chalet", x: 0.36, y: 0.39, scale: 0.92 },
      { type: "chalet", x: 0.79, y: 0.42, scale: 1.0 },
      { type: "tree", x: 0.54, y: 0.47, scale: 1.15 },
      { type: "tree", x: 0.25, y: 0.48, scale: 0.9 },
      { type: "tree", x: 0.67, y: 0.48, scale: 0.95 },
      { type: "tree", x: 0.09, y: 0.78, scale: 1.02 },
      { type: "tree", x: 0.91, y: 0.76, scale: 1.05 },
      { type: "stall", x: 0.2, y: 0.7, scale: 1.0 },
      { type: "stall", x: 0.78, y: 0.71, scale: 1.02 },
      { type: "sleigh", x: 0.42, y: 0.91, scale: 1.0 },
      { type: "sleigh", x: 0.84, y: 0.92, scale: 0.95, flipX: true },
      { type: "lamppost", x: 0.31, y: 0.56 },
      { type: "lamppost", x: 0.65, y: 0.57 },
      { type: "lamppost", x: 0.35, y: 0.85 },
      { type: "lamppost", x: 0.66, y: 0.86 },
      { type: "lamppost", x: 0.11, y: 0.58 },
    ],
  },
  // 1: Frozen Lake North
  {
    ground: [{ type: "ice-rink", x: 0.48, y: 0.51, scale: 1.12 }],
    objects: [
      { type: "chalet", x: 0.12, y: 0.42, scale: 0.95 },
      { type: "chalet", x: 0.87, y: 0.43, scale: 0.98, flipX: true },
      { type: "chalet", x: 0.16, y: 0.86, scale: 1.06 },
      { type: "chalet", x: 0.82, y: 0.88, scale: 1.08, flipX: true },
      { type: "stall", x: 0.41, y: 0.76, scale: 1.02 },
      { type: "stall", x: 0.58, y: 0.78, scale: 1.0 },
      { type: "sleigh", x: 0.5, y: 0.93, scale: 1.05 },
      { type: "tree", x: 0.27, y: 0.4, scale: 0.92 },
      { type: "tree", x: 0.7, y: 0.4, scale: 0.95 },
      { type: "tree", x: 0.08, y: 0.66, scale: 1.0 },
      { type: "tree", x: 0.92, y: 0.67, scale: 1.02 },
      { type: "tree", x: 0.31, y: 0.92, scale: 1.05 },
      { type: "tree", x: 0.69, y: 0.92, scale: 1.05 },
      { type: "lamppost", x: 0.33, y: 0.6 },
      { type: "lamppost", x: 0.67, y: 0.6 },
      { type: "lamppost", x: 0.29, y: 0.76 },
      { type: "lamppost", x: 0.71, y: 0.76 },
    ],
  },
  // 2: Fairground Market Street
  {
    ground: [{ type: "ice-rink", x: 0.8, y: 0.82, scale: 1.02 }],
    objects: [
      { type: "chalet", x: 0.16, y: 0.42, scale: 1.0 },
      { type: "chalet", x: 0.52, y: 0.4, scale: 0.95 },
      { type: "chalet", x: 0.83, y: 0.42, scale: 1.02, flipX: true },
      { type: "stall", x: 0.15, y: 0.72, scale: 1.05 },
      { type: "stall", x: 0.36, y: 0.72, scale: 1.02 },
      { type: "stall", x: 0.56, y: 0.74, scale: 1.04 },
      { type: "sleigh", x: 0.38, y: 0.92, scale: 1.05 },
      { type: "tree", x: 0.34, y: 0.41, scale: 0.94 },
      { type: "tree", x: 0.68, y: 0.41, scale: 0.96 },
      { type: "tree", x: 0.07, y: 0.56, scale: 0.98 },
      { type: "tree", x: 0.93, y: 0.57, scale: 1.0 },
      { type: "tree", x: 0.14, y: 0.92, scale: 1.08 },
      { type: "tree", x: 0.63, y: 0.93, scale: 1.06 },
      { type: "lamppost", x: 0.25, y: 0.58 },
      { type: "lamppost", x: 0.46, y: 0.58 },
      { type: "lamppost", x: 0.68, y: 0.58 },
      { type: "lamppost", x: 0.48, y: 0.88 },
    ],
  },
  // 3: Pine Forest Hamlet
  {
    ground: [{ type: "ice-rink", x: 0.22, y: 0.81, scale: 1.0 }],
    objects: [
      { type: "chalet", x: 0.26, y: 0.42, scale: 0.98 },
      { type: "chalet", x: 0.74, y: 0.44, scale: 1.02, flipX: true },
      { type: "chalet", x: 0.82, y: 0.84, scale: 1.05 },
      { type: "stall", x: 0.51, y: 0.65, scale: 1.0 },
      { type: "stall", x: 0.56, y: 0.88, scale: 1.04 },
      { type: "sleigh", x: 0.49, y: 0.46, scale: 0.94 },
      { type: "tree", x: 0.09, y: 0.44, scale: 1.05 },
      { type: "tree", x: 0.4, y: 0.39, scale: 0.92 },
      { type: "tree", x: 0.6, y: 0.4, scale: 0.95 },
      { type: "tree", x: 0.91, y: 0.43, scale: 1.04 },
      { type: "tree", x: 0.08, y: 0.7, scale: 1.02 },
      { type: "tree", x: 0.38, y: 0.76, scale: 1.06 },
      { type: "tree", x: 0.68, y: 0.69, scale: 1.04 },
      { type: "tree", x: 0.93, y: 0.68, scale: 1.06 },
      { type: "lamppost", x: 0.38, y: 0.58 },
      { type: "lamppost", x: 0.64, y: 0.58 },
      { type: "lamppost", x: 0.44, y: 0.91 },
      { type: "lamppost", x: 0.7, y: 0.89 },
    ],
  },
  // 4: Twin Chalets Avenue
  {
    ground: [{ type: "ice-rink", x: 0.5, y: 0.84, scale: 1.1 }],
    objects: [
      { type: "chalet", x: 0.14, y: 0.45, scale: 1.02 },
      { type: "chalet", x: 0.86, y: 0.45, scale: 1.02, flipX: true },
      { type: "chalet", x: 0.4, y: 0.38, scale: 0.9 },
      { type: "chalet", x: 0.62, y: 0.38, scale: 0.9, flipX: true },
      { type: "stall", x: 0.2, y: 0.74, scale: 1.02 },
      { type: "stall", x: 0.8, y: 0.74, scale: 1.02 },
      { type: "sleigh", x: 0.5, y: 0.56, scale: 0.96 },
      { type: "tree", x: 0.27, y: 0.41, scale: 0.9 },
      { type: "tree", x: 0.74, y: 0.41, scale: 0.9 },
      { type: "tree", x: 0.08, y: 0.88, scale: 1.06 },
      { type: "tree", x: 0.92, y: 0.88, scale: 1.06 },
      { type: "tree", x: 0.34, y: 0.66, scale: 0.95 },
      { type: "tree", x: 0.66, y: 0.66, scale: 0.95 },
      { type: "lamppost", x: 0.26, y: 0.59 },
      { type: "lamppost", x: 0.74, y: 0.59 },
      { type: "lamppost", x: 0.33, y: 0.89 },
      { type: "lamppost", x: 0.67, y: 0.89 },
    ],
  },
  // 5: Corner Rink & Sleigh Caravan
  {
    ground: [{ type: "ice-rink", x: 0.19, y: 0.49, scale: 1.0 }],
    objects: [
      { type: "chalet", x: 0.47, y: 0.41, scale: 0.98 },
      { type: "chalet", x: 0.77, y: 0.42, scale: 1.0, flipX: true },
      { type: "chalet", x: 0.22, y: 0.87, scale: 1.08 },
      { type: "stall", x: 0.54, y: 0.8, scale: 1.04 },
      { type: "stall", x: 0.82, y: 0.78, scale: 1.02 },
      { type: "sleigh", x: 0.39, y: 0.66, scale: 0.98 },
      { type: "sleigh", x: 0.72, y: 0.92, scale: 1.04, flipX: true },
      { type: "tree", x: 0.33, y: 0.4, scale: 0.92 },
      { type: "tree", x: 0.62, y: 0.41, scale: 0.94 },
      { type: "tree", x: 0.92, y: 0.44, scale: 1.02 },
      { type: "tree", x: 0.08, y: 0.72, scale: 1.04 },
      { type: "tree", x: 0.66, y: 0.66, scale: 0.98 },
      { type: "tree", x: 0.93, y: 0.9, scale: 1.06 },
      { type: "lamppost", x: 0.34, y: 0.54 },
      { type: "lamppost", x: 0.58, y: 0.57 },
      { type: "lamppost", x: 0.83, y: 0.57 },
      { type: "lamppost", x: 0.4, y: 0.89 },
    ],
  },
  // 6: Crescent Village Festival
  {
    ground: [{ type: "ice-rink", x: 0.5, y: 0.6, scale: 1.04 }],
    objects: [
      { type: "chalet", x: 0.12, y: 0.45, scale: 0.96 },
      { type: "chalet", x: 0.88, y: 0.45, scale: 0.96, flipX: true },
      { type: "chalet", x: 0.5, y: 0.91, scale: 1.08 },
      { type: "stall", x: 0.23, y: 0.83, scale: 1.04 },
      { type: "stall", x: 0.77, y: 0.83, scale: 1.04 },
      { type: "sleigh", x: 0.32, y: 0.44, scale: 0.92 },
      { type: "tree", x: 0.46, y: 0.39, scale: 0.92 },
      { type: "tree", x: 0.66, y: 0.4, scale: 0.94 },
      { type: "tree", x: 0.14, y: 0.68, scale: 1.0 },
      { type: "tree", x: 0.86, y: 0.68, scale: 1.0 },
      { type: "tree", x: 0.08, y: 0.92, scale: 1.06 },
      { type: "tree", x: 0.92, y: 0.92, scale: 1.06 },
      { type: "lamppost", x: 0.31, y: 0.62 },
      { type: "lamppost", x: 0.69, y: 0.62 },
      { type: "lamppost", x: 0.37, y: 0.92 },
      { type: "lamppost", x: 0.63, y: 0.92 },
    ],
  },
  // 7: Diagonal Cozy Boulevard
  {
    ground: [{ type: "ice-rink", x: 0.76, y: 0.53, scale: 1.02 }],
    objects: [
      { type: "chalet", x: 0.14, y: 0.42, scale: 1.0 },
      { type: "chalet", x: 0.39, y: 0.44, scale: 0.96 },
      { type: "chalet", x: 0.69, y: 0.86, scale: 1.08, flipX: true },
      { type: "stall", x: 0.16, y: 0.78, scale: 1.04 },
      { type: "stall", x: 0.46, y: 0.75, scale: 1.02 },
      { type: "stall", x: 0.86, y: 0.77, scale: 1.0 },
      { type: "sleigh", x: 0.33, y: 0.92, scale: 1.04 },
      { type: "tree", x: 0.55, y: 0.4, scale: 0.96 },
      { type: "tree", x: 0.92, y: 0.42, scale: 0.98 },
      { type: "tree", x: 0.07, y: 0.62, scale: 0.98 },
      { type: "tree", x: 0.31, y: 0.65, scale: 0.94 },
      { type: "tree", x: 0.6, y: 0.62, scale: 0.98 },
      { type: "tree", x: 0.51, y: 0.93, scale: 1.06 },
      { type: "lamppost", x: 0.25, y: 0.57 },
      { type: "lamppost", x: 0.54, y: 0.57 },
      { type: "lamppost", x: 0.78, y: 0.69 },
      { type: "lamppost", x: 0.9, y: 0.92 },
    ],
  },
  // 8: Evergreen Circle Village
  {
    ground: [{ type: "ice-rink", x: 0.5, y: 0.69, scale: 1.06 }],
    objects: [
      { type: "chalet", x: 0.22, y: 0.42, scale: 0.98 },
      { type: "chalet", x: 0.78, y: 0.42, scale: 0.98, flipX: true },
      { type: "stall", x: 0.5, y: 0.44, scale: 0.98 },
      { type: "stall", x: 0.19, y: 0.87, scale: 1.04 },
      { type: "sleigh", x: 0.81, y: 0.89, scale: 1.05, flipX: true },
      { type: "tree", x: 0.08, y: 0.44, scale: 1.02 },
      { type: "tree", x: 0.37, y: 0.41, scale: 0.92 },
      { type: "tree", x: 0.63, y: 0.41, scale: 0.92 },
      { type: "tree", x: 0.92, y: 0.44, scale: 1.02 },
      { type: "tree", x: 0.14, y: 0.66, scale: 1.0 },
      { type: "tree", x: 0.86, y: 0.66, scale: 1.0 },
      { type: "tree", x: 0.4, y: 0.93, scale: 1.06 },
      { type: "tree", x: 0.6, y: 0.93, scale: 1.06 },
      { type: "lamppost", x: 0.33, y: 0.59 },
      { type: "lamppost", x: 0.67, y: 0.59 },
      { type: "lamppost", x: 0.33, y: 0.82 },
      { type: "lamppost", x: 0.67, y: 0.82 },
    ],
  },
  // 9: West Side Market Square
  {
    ground: [{ type: "ice-rink", x: 0.25, y: 0.58, scale: 1.04 }],
    objects: [
      { type: "chalet", x: 0.15, y: 0.39, scale: 0.92 },
      { type: "chalet", x: 0.61, y: 0.43, scale: 1.0 },
      { type: "chalet", x: 0.86, y: 0.45, scale: 1.0, flipX: true },
      { type: "chalet", x: 0.62, y: 0.88, scale: 1.08 },
      { type: "stall", x: 0.43, y: 0.71, scale: 1.02 },
      { type: "stall", x: 0.84, y: 0.82, scale: 1.04 },
      { type: "sleigh", x: 0.23, y: 0.88, scale: 1.06 },
      { type: "tree", x: 0.38, y: 0.4, scale: 0.94 },
      { type: "tree", x: 0.74, y: 0.41, scale: 0.94 },
      { type: "tree", x: 0.08, y: 0.76, scale: 1.04 },
      { type: "tree", x: 0.4, y: 0.92, scale: 1.06 },
      { type: "tree", x: 0.92, y: 0.65, scale: 1.02 },
      { type: "lamppost", x: 0.43, y: 0.55 },
      { type: "lamppost", x: 0.69, y: 0.58 },
      { type: "lamppost", x: 0.13, y: 0.9 },
      { type: "lamppost", x: 0.74, y: 0.91 },
    ],
  },
];

/**
 * 10 distinct structural layouts for Oficina do Papai Noel.
 * Shelves hug the back wall outside the central fireplace [0.40..0.60].
 */
const WORKSHOP_LAYOUTS: MapLayoutTemplate[] = [
  // 0: Twin Conveyor Production Hall
  {
    ground: [{ type: "rug", x: 0.5, y: 0.66, scale: 1.15 }],
    objects: [
      { type: "shelf", x: 0.14, y: 0.31, scale: 0.96 },
      { type: "shelf", x: 0.3, y: 0.31, scale: 0.94 },
      { type: "shelf", x: 0.7, y: 0.31, scale: 0.94 },
      { type: "shelf", x: 0.86, y: 0.31, scale: 0.96 },
      { type: "conveyor", x: 0.24, y: 0.52, scale: 1.0 },
      { type: "conveyor", x: 0.76, y: 0.52, scale: 1.0 },
      { type: "workbench", x: 0.18, y: 0.77, scale: 1.04 },
      { type: "wrapping-desk", x: 0.81, y: 0.79, scale: 1.05 },
      { type: "wrapping-desk", x: 0.5, y: 0.86, scale: 1.06 },
      { type: "crate", x: 0.08, y: 0.63 },
      { type: "crate", x: 0.36, y: 0.84 },
      { type: "crate", x: 0.65, y: 0.84 },
      { type: "crate", x: 0.92, y: 0.64 },
      { type: "crate", x: 0.39, y: 0.45, scale: 0.9 },
      { type: "crate", x: 0.61, y: 0.45, scale: 0.9 },
    ],
  },
  // 1: Central Gift Wrapping Assembly
  {
    ground: [
      { type: "rug", x: 0.24, y: 0.69, scale: 0.95 },
      { type: "rug", x: 0.76, y: 0.69, scale: 0.95 },
    ],
    objects: [
      { type: "shelf", x: 0.16, y: 0.31, scale: 0.98 },
      { type: "shelf", x: 0.84, y: 0.31, scale: 0.98 },
      { type: "conveyor", x: 0.5, y: 0.5, scale: 1.05 },
      { type: "workbench", x: 0.16, y: 0.53, scale: 0.98 },
      { type: "workbench", x: 0.84, y: 0.53, scale: 0.98 },
      { type: "wrapping-desk", x: 0.28, y: 0.84, scale: 1.05 },
      { type: "wrapping-desk", x: 0.72, y: 0.84, scale: 1.05 },
      { type: "crate", x: 0.5, y: 0.69, scale: 1.05 },
      { type: "crate", x: 0.09, y: 0.88, scale: 1.05 },
      { type: "crate", x: 0.91, y: 0.88, scale: 1.05 },
      { type: "crate", x: 0.34, y: 0.41, scale: 0.9 },
      { type: "crate", x: 0.66, y: 0.41, scale: 0.9 },
      { type: "crate", x: 0.5, y: 0.9, scale: 1.04 },
    ],
  },
  // 2: Carpentry West & Wrapping East
  {
    ground: [{ type: "rug", x: 0.5, y: 0.84, scale: 1.08 }],
    objects: [
      { type: "shelf", x: 0.14, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.3, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.72, y: 0.31, scale: 0.98 },
      { type: "workbench", x: 0.17, y: 0.53, scale: 1.0 },
      { type: "workbench", x: 0.38, y: 0.57, scale: 1.0 },
      { type: "workbench", x: 0.18, y: 0.81, scale: 1.05 },
      { type: "conveyor", x: 0.77, y: 0.48, scale: 1.02 },
      { type: "wrapping-desk", x: 0.66, y: 0.74, scale: 1.02 },
      { type: "wrapping-desk", x: 0.86, y: 0.79, scale: 1.05 },
      { type: "crate", x: 0.52, y: 0.45, scale: 0.92 },
      { type: "crate", x: 0.53, y: 0.64 },
      { type: "crate", x: 0.37, y: 0.89 },
      { type: "crate", x: 0.68, y: 0.92 },
      { type: "crate", x: 0.92, y: 0.59 },
    ],
  },
  // 3: Shipping Crates Yard
  {
    ground: [{ type: "rug", x: 0.5, y: 0.61, scale: 1.04 }],
    objects: [
      { type: "shelf", x: 0.15, y: 0.31, scale: 0.96 },
      { type: "shelf", x: 0.85, y: 0.31, scale: 0.96 },
      { type: "workbench", x: 0.21, y: 0.55, scale: 1.0 },
      { type: "wrapping-desk", x: 0.79, y: 0.55, scale: 1.0 },
      { type: "conveyor", x: 0.5, y: 0.72, scale: 1.08 },
      { type: "crate", x: 0.12, y: 0.82, scale: 1.08 },
      { type: "crate", x: 0.24, y: 0.86, scale: 1.05 },
      { type: "crate", x: 0.76, y: 0.86, scale: 1.05 },
      { type: "crate", x: 0.88, y: 0.82, scale: 1.08 },
      { type: "crate", x: 0.32, y: 0.41, scale: 0.92 },
      { type: "crate", x: 0.68, y: 0.41, scale: 0.92 },
      { type: "crate", x: 0.45, y: 0.91, scale: 1.04 },
      { type: "crate", x: 0.56, y: 0.91, scale: 1.04 },
    ],
  },
  // 4: U-Shaped Craftsman Floor
  {
    ground: [{ type: "rug", x: 0.5, y: 0.67, scale: 1.1 }],
    objects: [
      { type: "shelf", x: 0.14, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.86, y: 0.31, scale: 0.95 },
      { type: "conveyor", x: 0.21, y: 0.48, scale: 0.98 },
      { type: "wrapping-desk", x: 0.79, y: 0.5, scale: 1.0 },
      { type: "workbench", x: 0.16, y: 0.74, scale: 1.04 },
      { type: "workbench", x: 0.84, y: 0.74, scale: 1.04 },
      { type: "wrapping-desk", x: 0.39, y: 0.88, scale: 1.06 },
      { type: "workbench", x: 0.62, y: 0.88, scale: 1.04 },
      { type: "crate", x: 0.33, y: 0.41, scale: 0.9 },
      { type: "crate", x: 0.67, y: 0.41, scale: 0.9 },
      { type: "crate", x: 0.5, y: 0.52 },
      { type: "crate", x: 0.25, y: 0.92 },
      { type: "crate", x: 0.76, y: 0.92 },
    ],
  },
  // 5: Triple Workbench Studio
  {
    ground: [
      { type: "rug", x: 0.33, y: 0.75, scale: 0.9 },
      { type: "rug", x: 0.7, y: 0.56, scale: 0.9 },
    ],
    objects: [
      { type: "shelf", x: 0.15, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.3, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.7, y: 0.31, scale: 0.95 },
      { type: "shelf", x: 0.85, y: 0.31, scale: 0.95 },
      { type: "workbench", x: 0.17, y: 0.53, scale: 1.0 },
      { type: "workbench", x: 0.45, y: 0.52, scale: 0.98 },
      { type: "wrapping-desk", x: 0.8, y: 0.54, scale: 1.0 },
      { type: "conveyor", x: 0.69, y: 0.82, scale: 1.06 },
      { type: "wrapping-desk", x: 0.22, y: 0.82, scale: 1.05 },
      { type: "crate", x: 0.08, y: 0.72 },
      { type: "crate", x: 0.41, y: 0.84, scale: 1.04 },
      { type: "crate", x: 0.5, y: 0.72 },
      { type: "crate", x: 0.91, y: 0.78 },
      { type: "crate", x: 0.59, y: 0.45, scale: 0.9 },
    ],
  },
  // 6: Express Conveyor Centerpiece
  {
    ground: [{ type: "rug", x: 0.5, y: 0.86, scale: 1.12 }],
    objects: [
      { type: "shelf", x: 0.18, y: 0.31, scale: 0.98 },
      { type: "shelf", x: 0.82, y: 0.31, scale: 0.98 },
      { type: "conveyor", x: 0.34, y: 0.54, scale: 1.02 },
      { type: "conveyor", x: 0.66, y: 0.54, scale: 1.02 },
      { type: "workbench", x: 0.14, y: 0.76, scale: 1.04 },
      { type: "wrapping-desk", x: 0.86, y: 0.76, scale: 1.04 },
      { type: "wrapping-desk", x: 0.38, y: 0.86, scale: 1.04 },
      { type: "workbench", x: 0.63, y: 0.87, scale: 1.04 },
      { type: "crate", x: 0.1, y: 0.52 },
      { type: "crate", x: 0.9, y: 0.52 },
      { type: "crate", x: 0.5, y: 0.45, scale: 0.9 },
      { type: "crate", x: 0.24, y: 0.92 },
      { type: "crate", x: 0.76, y: 0.92 },
    ],
  },
  // 7: Cozy Hearth Corner
  {
    ground: [{ type: "rug", x: 0.5, y: 0.62, scale: 1.04 }],
    objects: [
      { type: "shelf", x: 0.14, y: 0.31, scale: 0.96 },
      { type: "shelf", x: 0.3, y: 0.31, scale: 0.92 },
      { type: "shelf", x: 0.7, y: 0.31, scale: 0.92 },
      { type: "shelf", x: 0.86, y: 0.31, scale: 0.96 },
      { type: "workbench", x: 0.18, y: 0.59, scale: 1.02 },
      { type: "wrapping-desk", x: 0.5, y: 0.72, scale: 1.06 },
      { type: "wrapping-desk", x: 0.82, y: 0.6, scale: 1.02 },
      { type: "conveyor", x: 0.25, y: 0.88, scale: 1.04 },
      { type: "workbench", x: 0.78, y: 0.88, scale: 1.04 },
      { type: "crate", x: 0.35, y: 0.58 },
      { type: "crate", x: 0.65, y: 0.58 },
      { type: "crate", x: 0.08, y: 0.82 },
      { type: "crate", x: 0.92, y: 0.82 },
      { type: "crate", x: 0.5, y: 0.92 },
    ],
  },
  // 8: Twin Lines & Diagonal Benches
  {
    ground: [{ type: "rug", x: 0.24, y: 0.72, scale: 1.0 }],
    objects: [
      { type: "shelf", x: 0.15, y: 0.31, scale: 0.96 },
      { type: "shelf", x: 0.85, y: 0.31, scale: 0.96 },
      { type: "conveyor", x: 0.26, y: 0.49, scale: 1.0 },
      { type: "wrapping-desk", x: 0.75, y: 0.5, scale: 1.02 },
      { type: "workbench", x: 0.49, y: 0.64, scale: 1.04 },
      { type: "workbench", x: 0.17, y: 0.82, scale: 1.06 },
      { type: "conveyor", x: 0.74, y: 0.82, scale: 1.04 },
      { type: "crate", x: 0.36, y: 0.88 },
      { type: "crate", x: 0.52, y: 0.9 },
      { type: "crate", x: 0.92, y: 0.66 },
      { type: "crate", x: 0.08, y: 0.64 },
      { type: "crate", x: 0.4, y: 0.44, scale: 0.9 },
      { type: "crate", x: 0.61, y: 0.44, scale: 0.9 },
    ],
  },
  // 9: Toymakers Galore
  {
    ground: [{ type: "rug", x: 0.74, y: 0.7, scale: 1.04 }],
    objects: [
      { type: "shelf", x: 0.16, y: 0.31, scale: 0.98 },
      { type: "shelf", x: 0.7, y: 0.31, scale: 0.96 },
      { type: "shelf", x: 0.86, y: 0.31, scale: 0.96 },
      { type: "workbench", x: 0.22, y: 0.53, scale: 1.02 },
      { type: "wrapping-desk", x: 0.51, y: 0.53, scale: 1.0 },
      { type: "conveyor", x: 0.81, y: 0.52, scale: 0.98 },
      { type: "wrapping-desk", x: 0.17, y: 0.83, scale: 1.05 },
      { type: "workbench", x: 0.47, y: 0.84, scale: 1.05 },
      { type: "wrapping-desk", x: 0.81, y: 0.83, scale: 1.05 },
      { type: "crate", x: 0.36, y: 0.41, scale: 0.9 },
      { type: "crate", x: 0.08, y: 0.68 },
      { type: "crate", x: 0.34, y: 0.7 },
      { type: "crate", x: 0.64, y: 0.71 },
      { type: "crate", x: 0.64, y: 0.92 },
    ],
  },
];

/**
 * 10 distinct structural layouts for Estação do Expresso Polar.
 * Only locomotive and carriages sit on the railway track band [0.34..0.56];
 * all kiosks, clock towers, benches and pine trees are kept cleanly below tracks.
 */
const POLAR_STATION_LAYOUTS: MapLayoutTemplate[] = [
  // 0: 3-Car Express Arriving from Left (Facing Right)
  {
    ground: [],
    train: { locomotiveX: 0.77, carriages: 3, facing: "right" },
    objects: [
      { type: "kiosk", x: 0.2, y: 0.78, scale: 1.0 },
      { type: "kiosk", x: 0.8, y: 0.79, scale: 1.0 },
      { type: "clock-tower", x: 0.5, y: 0.86, scale: 1.0 },
      { type: "bench", x: 0.36, y: 0.76 },
      { type: "bench", x: 0.64, y: 0.76, flipX: true },
      { type: "bench", x: 0.5, y: 0.94 },
      { type: "pine-tree", x: 0.07, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.93, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.14, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.86, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.29, y: 0.94, scale: 1.0 },
      { type: "pine-tree", x: 0.71, y: 0.94, scale: 1.0 },
    ],
  },
  // 1: 3-Car Express Heading Left
  {
    ground: [],
    train: { locomotiveX: 0.23, carriages: 3, facing: "left" },
    objects: [
      { type: "clock-tower", x: 0.21, y: 0.87, scale: 1.0 },
      { type: "kiosk", x: 0.49, y: 0.78, scale: 1.02 },
      { type: "kiosk", x: 0.79, y: 0.77, scale: 1.0 },
      { type: "bench", x: 0.35, y: 0.84 },
      { type: "bench", x: 0.64, y: 0.85, flipX: true },
      { type: "pine-tree", x: 0.07, y: 0.8, scale: 0.96 },
      { type: "pine-tree", x: 0.93, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.1, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.9, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.37, y: 0.94, scale: 1.0 },
      { type: "pine-tree", x: 0.56, y: 0.94, scale: 1.02 },
    ],
  },
  // 2: 2-Car Express Centered Eastbound
  {
    ground: [],
    train: { locomotiveX: 0.7, carriages: 2, facing: "right" },
    objects: [
      { type: "kiosk", x: 0.27, y: 0.78, scale: 1.0 },
      { type: "clock-tower", x: 0.14, y: 0.87, scale: 1.0 },
      { type: "clock-tower", x: 0.86, y: 0.87, scale: 1.0 },
      { type: "kiosk", x: 0.73, y: 0.82, scale: 1.02 },
      { type: "bench", x: 0.46, y: 0.73 },
      { type: "bench", x: 0.53, y: 0.9, flipX: true },
      { type: "bench", x: 0.31, y: 0.92 },
      { type: "pine-tree", x: 0.07, y: 0.81, scale: 0.96 },
      { type: "pine-tree", x: 0.93, y: 0.81, scale: 0.96 },
      { type: "pine-tree", x: 0.09, y: 0.95, scale: 1.06 },
      { type: "pine-tree", x: 0.91, y: 0.95, scale: 1.06 },
      { type: "pine-tree", x: 0.62, y: 0.81, scale: 0.96 },
    ],
  },
  // 3: 2-Car Express Centered Westbound
  {
    ground: [],
    train: { locomotiveX: 0.3, carriages: 2, facing: "left" },
    objects: [
      { type: "kiosk", x: 0.51, y: 0.78, scale: 1.02 },
      { type: "clock-tower", x: 0.35, y: 0.86, scale: 1.0 },
      { type: "kiosk", x: 0.77, y: 0.8, scale: 1.02 },
      { type: "bench", x: 0.2, y: 0.77 },
      { type: "bench", x: 0.64, y: 0.88 },
      { type: "bench", x: 0.47, y: 0.92, flipX: true },
      { type: "pine-tree", x: 0.08, y: 0.8, scale: 0.96 },
      { type: "pine-tree", x: 0.92, y: 0.8, scale: 0.96 },
      { type: "pine-tree", x: 0.1, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.9, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.26, y: 0.93, scale: 1.02 },
      { type: "pine-tree", x: 0.77, y: 0.94, scale: 1.0 },
    ],
  },
  // 4: 1-Car Short Dash Express (Lots of Plaza Space)
  {
    ground: [],
    train: { locomotiveX: 0.6, carriages: 1, facing: "right" },
    objects: [
      { type: "kiosk", x: 0.22, y: 0.78, scale: 1.0 },
      { type: "clock-tower", x: 0.44, y: 0.86, scale: 1.02 },
      { type: "kiosk", x: 0.66, y: 0.78, scale: 1.0 },
      { type: "kiosk", x: 0.35, y: 0.92, scale: 1.04 },
      { type: "bench", x: 0.54, y: 0.88 },
      { type: "bench", x: 0.8, y: 0.74, flipX: true },
      { type: "bench", x: 0.21, y: 0.92 },
      { type: "pine-tree", x: 0.07, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.93, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.08, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.91, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.74, y: 0.93, scale: 1.02 },
    ],
  },
  // 5: Dual Clock Promenade with 2-Car Westbound
  {
    ground: [],
    train: { locomotiveX: 0.36, carriages: 2, facing: "left" },
    objects: [
      { type: "clock-tower", x: 0.24, y: 0.87, scale: 1.0 },
      { type: "clock-tower", x: 0.76, y: 0.87, scale: 1.0 },
      { type: "kiosk", x: 0.5, y: 0.78, scale: 1.02 },
      { type: "bench", x: 0.37, y: 0.83 },
      { type: "bench", x: 0.63, y: 0.83, flipX: true },
      { type: "bench", x: 0.14, y: 0.92 },
      { type: "bench", x: 0.86, y: 0.92, flipX: true },
      { type: "pine-tree", x: 0.07, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.93, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.37, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.63, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.5, y: 0.94, scale: 1.04 },
    ],
  },
  // 6: Heavy 3-Car Night Express Right
  {
    ground: [],
    train: { locomotiveX: 0.84, carriages: 3, facing: "right" },
    objects: [
      { type: "kiosk", x: 0.19, y: 0.78, scale: 1.0 },
      { type: "kiosk", x: 0.53, y: 0.79, scale: 1.02 },
      { type: "clock-tower", x: 0.76, y: 0.87, scale: 1.02 },
      { type: "bench", x: 0.36, y: 0.74 },
      { type: "bench", x: 0.33, y: 0.9, flipX: true },
      { type: "bench", x: 0.66, y: 0.91 },
      { type: "pine-tree", x: 0.08, y: 0.8, scale: 0.96 },
      { type: "pine-tree", x: 0.92, y: 0.8, scale: 0.98 },
      { type: "pine-tree", x: 0.1, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.9, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.21, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.48, y: 0.94, scale: 1.0 },
    ],
  },
  // 7: 3-Car Morning Express Left
  {
    ground: [],
    train: { locomotiveX: 0.16, carriages: 3, facing: "left" },
    objects: [
      { type: "clock-tower", x: 0.39, y: 0.86, scale: 1.0 },
      { type: "kiosk", x: 0.66, y: 0.78, scale: 1.0 },
      { type: "kiosk", x: 0.22, y: 0.82, scale: 1.02 },
      { type: "bench", x: 0.52, y: 0.8 },
      { type: "bench", x: 0.82, y: 0.81, flipX: true },
      { type: "bench", x: 0.46, y: 0.93 },
      { type: "pine-tree", x: 0.08, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.92, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.09, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.91, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.31, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.7, y: 0.94, scale: 1.04 },
    ],
  },
  // 8: Festive Cocoa Square + 1-Car Local
  {
    ground: [],
    train: { locomotiveX: 0.38, carriages: 1, facing: "left" },
    objects: [
      { type: "kiosk", x: 0.24, y: 0.78, scale: 1.0 },
      { type: "kiosk", x: 0.5, y: 0.8, scale: 1.02 },
      { type: "kiosk", x: 0.78, y: 0.78, scale: 1.0 },
      { type: "clock-tower", x: 0.64, y: 0.86, scale: 1.0 },
      { type: "bench", x: 0.37, y: 0.9 },
      { type: "bench", x: 0.71, y: 0.92, flipX: true },
      { type: "pine-tree", x: 0.07, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.93, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.09, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.91, y: 0.94, scale: 1.06 },
      { type: "pine-tree", x: 0.23, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.81, y: 0.94, scale: 1.02 },
    ],
  },
  // 9: Snowbank Pines & 2-Car Express
  {
    ground: [],
    train: { locomotiveX: 0.64, carriages: 2, facing: "right" },
    objects: [
      { type: "clock-tower", x: 0.49, y: 0.86, scale: 1.0 },
      { type: "kiosk", x: 0.28, y: 0.78, scale: 1.02 },
      { type: "kiosk", x: 0.74, y: 0.78, scale: 1.02 },
      { type: "bench", x: 0.14, y: 0.86 },
      { type: "bench", x: 0.5, y: 0.93 },
      { type: "bench", x: 0.86, y: 0.86, flipX: true },
      { type: "pine-tree", x: 0.07, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.93, y: 0.79, scale: 0.96 },
      { type: "pine-tree", x: 0.09, y: 0.94, scale: 1.04 },
      { type: "pine-tree", x: 0.91, y: 0.94, scale: 1.04 },
      { type: "pine-tree", x: 0.37, y: 0.94, scale: 1.02 },
      { type: "pine-tree", x: 0.63, y: 0.94, scale: 1.02 },
    ],
  },
];

const LAYOUTS_BY_MAP: Record<ProceduralMapId, MapLayoutTemplate[]> = {
  "christmas-village": VILLAGE_LAYOUTS,
  "santa-workshop": WORKSHOP_LAYOUTS,
  "polar-station": POLAR_STATION_LAYOUTS,
};

const BASE_IMAGES_BY_MAP: Record<ProceduralMapId, string> = {
  "christmas-village": "/maps/bases/village.webp",
  "santa-workshop": "/maps/bases/workshop.webp",
  "polar-station": "/maps/bases/polar-station.webp",
};

const BASE_LIGHTS_BY_MAP: Record<ProceduralMapId, MapLightPoint[]> = {
  "christmas-village": VILLAGE_BASE_LIGHTS,
  "santa-workshop": WORKSHOP_BASE_LIGHTS,
  "polar-station": POLAR_STATION_BASE_LIGHTS,
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function buildPlacedObject(
  spec: ObjectSpec,
  x: number,
  bottomY: number,
  scale = 1,
  flipX = false,
  rotationDeg = 0
): PlacedSceneObject {
  const width = spec.baseWidth * scale;
  const height = (width * MAP_CANVAS_ASPECT_RATIO) / spec.aspectRatio;
  const safeX = clamp(x, width * 0.5 + 0.012, 1 - width * 0.5 - 0.012);
  return {
    spec,
    x: safeX,
    bottomY,
    width,
    height,
    flipX,
    rotationDeg,
    sortY: bottomY,
  };
}

function hasObjectCollision(
  candidate: PlacedSceneObject,
  existing: PlacedSceneObject[]
): boolean {
  for (const other of existing) {
    if (candidate.spec.layer !== other.spec.layer) continue;
    const dx = Math.abs(candidate.x - other.x);
    const dy = Math.abs(candidate.bottomY - other.bottomY);
    const minDx = (candidate.width + other.width) * 0.36;
    const minDy = 0.055;
    if (dx < minDx && dy < minDy) {
      return true;
    }
  }
  return false;
}

function buildTrainObjects(
  specs: Record<string, ObjectSpec>,
  train: PolarTrainConfig,
  jitterY: number
): PlacedSceneObject[] {
  const locoSpec = specs.locomotive;
  const carSpec = specs.carriage;
  if (!locoSpec || !carSpec) return [];

  const railBottomY = clamp(0.515 + jitterY, 0.506, 0.526);
  const stepX = 0.197;
  const dir = train.facing === "right" ? -1 : 1;
  const result: PlacedSceneObject[] = [];

  result.push(
    buildPlacedObject(
      locoSpec,
      train.locomotiveX,
      railBottomY,
      1,
      train.facing === "left",
      0
    )
  );

  for (let idx = 1; idx <= train.carriages; idx++) {
    const cx = train.locomotiveX + dir * stepX * idx;
    result.push(buildPlacedObject(carSpec, cx, railBottomY, 1, false, 0));
  }

  return result;
}

function collectObjectLightPoints(
  objects: PlacedSceneObject[],
  baseLights: MapLightPoint[]
): MapLightPoint[] {
  const points: MapLightPoint[] = baseLights.map((p) => ({ ...p }));

  for (const obj of objects) {
    const offsets = obj.spec.lightOffsets;
    if (!offsets || offsets.length === 0) continue;

    const left = obj.x - obj.width / 2;
    const top = obj.bottomY - obj.height;

    for (const off of offsets) {
      const rx = obj.flipX ? 1 - off.rx : off.rx;
      const lx = left + rx * obj.width;
      const ly = top + off.ry * obj.height;
      if (lx >= 0.01 && lx <= 0.99 && ly >= 0.01 && ly <= 0.99) {
        points.push({
          x: lx,
          y: ly,
          color: off.color,
          radius: off.radius,
        });
      }
    }
  }

  return points;
}

function samplePlayableDecoyCoord(
  mapId: ProceduralMapId,
  rng: () => number
): { x: number; y: number } {
  if (mapId === "christmas-village") {
    return {
      x: 0.035 + rng() * 0.93,
      y: 0.265 + rng() * 0.685,
    };
  }

  if (mapId === "santa-workshop") {
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = 0.035 + rng() * 0.93;
      const y = 0.295 + rng() * 0.655;
      if (x > 0.43 && x < 0.57 && y < 0.325) continue;
      return { x, y };
    }
    return {
      x: rng() < 0.5 ? 0.06 + rng() * 0.34 : 0.6 + rng() * 0.34,
      y: 0.34 + rng() * 0.6,
    };
  }

  // polar-station: station platform and foreground snowbanks strictly below the track band [0.34..0.56]
  return {
    x: 0.035 + rng() * 0.93,
    y: 0.57 + rng() * 0.385,
  };
}

const DEFAULT_OBJECT_COLLISION_INSET: ObjectCollisionInset = {
  x: 0.04,
  top: 0.05,
  bottom: 0.02,
};

function buildBlockedRects(sceneObjects: PlacedSceneObject[]): BlockedRect[] {
  const rects: BlockedRect[] = [];
  for (const obj of sceneObjects) {
    if (obj.spec.layer !== "object") continue;
    const rawLeft = obj.x - obj.width / 2;
    const rawRight = obj.x + obj.width / 2;
    const rawTop = obj.bottomY - obj.height;
    const rawBottom = obj.bottomY;
    const inset = obj.spec.collisionInset ?? DEFAULT_OBJECT_COLLISION_INSET;

    const left = rawLeft + obj.width * inset.x;
    const right = rawRight - obj.width * inset.x;
    const top = rawTop + obj.height * inset.top;
    const bottom = rawBottom - obj.height * inset.bottom;

    if (right > left && bottom > top) {
      rects.push({ left, right, top, bottom });
    }
  }
  return rects;
}

function intersectsBlockedRects(
  x: number,
  y: number,
  width: number,
  height: number,
  blockedRects: BlockedRect[]
): boolean {
  const halfW = width * 0.38;
  const halfH = height * 0.38;
  const dLeft = x - halfW;
  const dRight = x + halfW;
  const dTop = y - halfH;
  const dBottom = y + halfH;

  for (const r of blockedRects) {
    if (dLeft < r.right && dRight > r.left && dTop < r.bottom && dBottom > r.top) {
      return true;
    }
  }
  return false;
}

function pickGridFallbackCoord(
  mapId: ProceduralMapId,
  width: number,
  height: number,
  blockedRects: BlockedRect[],
  decoys: PlacedDecoy[]
): { x: number; y: number } | null {
  const minY =
    mapId === "christmas-village"
      ? 0.265
      : mapId === "santa-workshop"
        ? 0.295
        : 0.57;
  const maxY = mapId === "polar-station" ? 0.955 : 0.95;

  let bestCoord: { x: number; y: number } | null = null;
  let bestMinDist = -1;

  for (let gx = 0.035; gx <= 0.965; gx += 0.025) {
    for (let gy = minY; gy <= maxY; gy += 0.025) {
      if (
        mapId === "santa-workshop" &&
        gx > 0.43 &&
        gx < 0.57 &&
        gy < 0.325
      ) {
        continue;
      }
      if (intersectsBlockedRects(gx, gy, width, height, blockedRects)) {
        continue;
      }

      let nearest = Number.POSITIVE_INFINITY;
      for (const existing of decoys) {
        const dist = Math.hypot(
          gx - existing.x,
          (gy - existing.y) / MAP_CANVAS_ASPECT_RATIO
        );
        if (dist < nearest) {
          nearest = dist;
        }
      }
      if (nearest > bestMinDist) {
        bestMinDist = nearest;
        bestCoord = { x: gx, y: gy };
      }
    }
  }

  return bestCoord;
}

function buildEventAnchors(
  mapId: ProceduralMapId,
  groundObjects: PlacedSceneObject[],
  sceneObjects: PlacedSceneObject[],
  blockedRects: BlockedRect[],
  decoys: PlacedDecoy[]
): MapEventAnchors {
  const iceRink = groundObjects.find((o) => o.spec.id === "ice-rink");
  const iceRinkCenter: MapPoint | undefined = iceRink
    ? {
        x: clamp(iceRink.x, 0.14, 0.86),
        y: clamp(iceRink.bottomY - iceRink.height * 0.52, 0.36, 0.86),
      }
    : undefined;

  const chaletWindows: MapPoint[] = [];
  for (const obj of sceneObjects) {
    if (obj.spec.id !== "chalet") continue;
    const rx = obj.flipX ? 1 - 0.51 : 0.51;
    const wx = obj.x - obj.width / 2 + rx * obj.width;
    const wy = obj.bottomY - obj.height + 0.72 * obj.height;
    if (wx >= 0.05 && wx <= 0.95 && wy >= 0.18 && wy <= 0.92) {
      chaletWindows.push({ x: wx, y: wy });
    }
  }

  const locomotive = sceneObjects.find((o) => o.spec.id === "locomotive");
  const locomotiveChimney: MapPoint | undefined = locomotive
    ? {
        x: clamp(
          locomotive.x -
            locomotive.width / 2 +
            (locomotive.flipX ? 1 - 0.73 : 0.73) * locomotive.width,
          0.04,
          0.96
        ),
        y: clamp(
          locomotive.bottomY - locomotive.height + 0.19 * locomotive.height,
          0.22,
          0.55
        ),
      }
    : undefined;

  const trackSideSpots: MapPoint[] = [];
  if (mapId === "polar-station") {
    for (const cy of [0.595, 0.645]) {
      for (const cx of [0.16, 0.28, 0.42, 0.58, 0.72, 0.84]) {
        if (!intersectsBlockedRects(cx, cy, 0.055, 0.08, blockedRects)) {
          trackSideSpots.push({ x: cx, y: cy });
        }
      }
    }
    if (trackSideSpots.length === 0) {
      trackSideSpots.push(
        { x: 0.24, y: 0.61 },
        { x: 0.5, y: 0.61 },
        { x: 0.76, y: 0.61 }
      );
    }
  }

  const polarBearSpots: MapPoint[] = [];
  if (mapId === "christmas-village") {
    if (iceRink) {
      const candidates: MapPoint[] = [
        {
          x: clamp(iceRink.x - iceRink.width * 0.56, 0.08, 0.92),
          y: clamp(iceRink.bottomY - iceRink.height * 0.36, 0.42, 0.88),
        },
        {
          x: clamp(iceRink.x + iceRink.width * 0.56, 0.08, 0.92),
          y: clamp(iceRink.bottomY - iceRink.height * 0.36, 0.42, 0.88),
        },
      ];
      for (const c of candidates) {
        if (!intersectsBlockedRects(c.x, c.y, 0.055, 0.075, blockedRects)) {
          polarBearSpots.push(c);
        }
      }
    }
    if (polarBearSpots.length === 0) {
      polarBearSpots.push({ x: 0.14, y: 0.62 }, { x: 0.86, y: 0.62 });
    }
  } else if (mapId === "polar-station") {
    if (trackSideSpots.length > 0) {
      polarBearSpots.push(...trackSideSpots.slice(0, 4));
    } else {
      polarBearSpots.push({ x: 0.14, y: 0.68 }, { x: 0.86, y: 0.68 });
    }
  }

  const decoySpots: MapPoint[] = decoys.map((d) => ({ x: d.x, y: d.y }));

  return {
    iceRinkCenter,
    chaletWindows,
    locomotiveChimney,
    trackSideSpots,
    polarBearSpots,
    decoySpots,
  };
}

/**
 * Generates a deterministic layout, ground/scene object hierarchy,
 * color-varied decoy sprites, and dynamic blackout light points.
 */
export function generateScenePlan(
  mapId: ProceduralMapId,
  mapSeed: number,
  decoyCountPerProp: DecoyCountPerProp = GAME_CONSTANTS.DEFAULT_DECOYS_PER_PROP
): ScenePlan {
  const rng = mulberry32(mapSeed);
  const templates = LAYOUTS_BY_MAP[mapId];
  const layoutIndex = Math.floor(rng() * templates.length);
  const template = templates[layoutIndex];
  const specs = OBJECT_SPECS[mapId];

  const groundObjects: PlacedSceneObject[] = [];
  for (const slot of template.ground) {
    const spec = specs[slot.type];
    if (!spec) continue;
    const jx = (rng() - 0.5) * (slot.jitterX ?? 0.035);
    const jy = (rng() - 0.5) * (slot.jitterY ?? 0.025);
    const scale = (slot.scale ?? 1) * (0.96 + rng() * 0.08);
    const flipX = slot.flipX ?? rng() < 0.45;
    let placed = buildPlacedObject(
      spec,
      slot.x + jx,
      slot.y + jy,
      scale,
      flipX,
      0
    );
    if (mapId === "santa-workshop" && spec.id === "rug") {
      const overlapsFireplaceX =
        placed.x + placed.width / 2 > 0.38 &&
        placed.x - placed.width / 2 < 0.62;
      const minTopY = overlapsFireplaceX ? 0.34 : 0.305;
      const minBottomY = minTopY + placed.height;
      if (placed.bottomY < minBottomY) {
        placed = buildPlacedObject(
          spec,
          placed.x,
          Math.min(0.97, minBottomY),
          scale,
          flipX,
          0
        );
      }
    }
    groundObjects.push(placed);
  }

  const sceneObjects: PlacedSceneObject[] = [];

  if (template.train) {
    const trainJitterY = (rng() - 0.5) * 0.01;
    const trainObjs = buildTrainObjects(specs, template.train, trainJitterY);
    sceneObjects.push(...trainObjs);
  }

  for (const slot of template.objects) {
    const spec = specs[slot.type];
    if (!spec) continue;

    // Never place non-train objects on the polar-station tracks [0.34..0.56].
    const minY =
      mapId === "christmas-village"
        ? 0.28
        : mapId === "santa-workshop"
          ? spec.id === "shelf"
            ? 0.295
            : 0.36
          : spec.id === "clock-tower"
            ? 0.84
            : spec.id === "pine-tree"
              ? 0.78
              : spec.id === "kiosk"
                ? 0.76
                : 0.67;

    const maxY = spec.id === "shelf" ? 0.33 : 0.955;
    const baseJitterX = slot.jitterX ?? 0.04;
    const baseJitterY = slot.jitterY ?? (spec.id === "shelf" ? 0.015 : 0.032);
    const scale = (slot.scale ?? 1) * (0.94 + rng() * 0.12);
    const flipX = slot.flipX ?? rng() < 0.5;

    const clampWorkshopCandidate = (
      candidate: PlacedSceneObject
    ): PlacedSceneObject => {
      if (mapId !== "santa-workshop" || spec.id === "shelf") {
        return candidate;
      }
      const overlapsFireplaceX =
        candidate.x + candidate.width / 2 > 0.38 &&
        candidate.x - candidate.width / 2 < 0.62;
      const minTopY = overlapsFireplaceX ? 0.315 : 0.285;
      const safeBottomY = Math.min(
        maxY,
        Math.max(candidate.bottomY, minTopY + candidate.height)
      );
      if (safeBottomY === candidate.bottomY) return candidate;
      return buildPlacedObject(spec, candidate.x, safeBottomY, scale, flipX, 0);
    };

    let chosen: PlacedSceneObject | null = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidateX = slot.x + (rng() - 0.5) * baseJitterX;
      const candidateY = clamp(
        slot.y + (rng() - 0.5) * baseJitterY,
        minY,
        maxY
      );
      const rawCandidate = buildPlacedObject(
        spec,
        candidateX,
        candidateY,
        scale,
        flipX,
        0
      );
      if (
        mapId === "santa-workshop" &&
        spec.id === "shelf" &&
        rawCandidate.x + rawCandidate.width / 2 > 0.39 &&
        rawCandidate.x - rawCandidate.width / 2 < 0.61
      ) {
        continue;
      }
      const candidate = clampWorkshopCandidate(rawCandidate);
      if (!hasObjectCollision(candidate, sceneObjects)) {
        chosen = candidate;
        break;
      }
    }

    if (!chosen) {
      chosen = clampWorkshopCandidate(
        buildPlacedObject(
          spec,
          slot.x,
          clamp(slot.y, minY, maxY),
          scale,
          flipX,
          0
        )
      );
    }
    sceneObjects.push(chosen);
  }

  const blockedRects = buildBlockedRects(sceneObjects);

  // Generate decoyCountPerProp variations for each of the 12 props (84 / 108 / 132 total).
  const perProp = Math.min(DECOY_VARIATIONS_PER_PROP, Math.max(1, decoyCountPerProp));
  const decoySpecs: Array<{ propId: string; variantIndex: number }> = [];
  for (const prop of PROPS) {
    for (let v = 0; v < perProp; v++) {
      decoySpecs.push({ propId: prop.id, variantIndex: v });
    }
  }
  for (let i = decoySpecs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = decoySpecs[i];
    decoySpecs[i] = decoySpecs[j];
    decoySpecs[j] = tmp;
  }

  const decoys: PlacedDecoy[] = [];
  const basePropWidth = GAME_CONSTANTS.PROP_WIDTH_RATIO;

  for (const item of decoySpecs) {
    const scaleFactor = 0.94 + rng() * 0.12;
    const width = basePropWidth * scaleFactor;
    const height = width * MAP_CANVAS_ASPECT_RATIO;
    const rotationDeg = Math.round((rng() - 0.5) * 36);
    const flipX = rng() < 0.5;

    let bestX = 0.5;
    let bestY = 0.6;
    let placed = false;

    for (const minDist of [0.036, 0.028, 0.02, 0.012]) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const pt = samplePlayableDecoyCoord(mapId, rng);
        if (intersectsBlockedRects(pt.x, pt.y, width, height, blockedRects)) {
          continue;
        }
        let tooClose = false;
        for (const existing of decoys) {
          const dist = Math.hypot(
            pt.x - existing.x,
            (pt.y - existing.y) / MAP_CANVAS_ASPECT_RATIO
          );
          if (dist < minDist) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          bestX = pt.x;
          bestY = pt.y;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }

    if (!placed) {
      for (let attempt = 0; attempt < 48; attempt++) {
        const pt = samplePlayableDecoyCoord(mapId, rng);
        if (!intersectsBlockedRects(pt.x, pt.y, width, height, blockedRects)) {
          bestX = pt.x;
          bestY = pt.y;
          placed = true;
          break;
        }
      }
    }

    if (!placed) {
      const fallback = pickGridFallbackCoord(
        mapId,
        width,
        height,
        blockedRects,
        decoys
      );
      if (fallback) {
        bestX = fallback.x;
        bestY = fallback.y;
        placed = true;
      }
    }

    if (!placed) {
      const pt = samplePlayableDecoyCoord(mapId, rng);
      bestX = pt.x;
      bestY = pt.y;
    }

    decoys.push({
      propId: item.propId,
      variantIndex: item.variantIndex,
      x: bestX,
      y: bestY,
      width,
      height,
      rotationDeg,
      flipX,
      sortY: bestY + height * 0.42,
    });
  }

  const lightPoints = collectObjectLightPoints(
    sceneObjects,
    BASE_LIGHTS_BY_MAP[mapId]
  );

  const eventAnchors = buildEventAnchors(
    mapId,
    groundObjects,
    sceneObjects,
    blockedRects,
    decoys
  );

  return {
    baseImageUrl: BASE_IMAGES_BY_MAP[mapId],
    layoutIndex,
    groundObjects,
    sceneObjects,
    blockedRects,
    decoys,
    lightPoints,
    eventAnchors,
  };
}
