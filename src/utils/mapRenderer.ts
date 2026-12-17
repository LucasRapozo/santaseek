import { GAME_CONSTANTS, type DecoyCountPerProp } from "../../shared/types";
import type { MapLightPoint } from "../data/maps";
import { getDecoySprites, type DecoySprite } from "./decoyGenerator";
import {
  generateScenePlan,
  type MapEventAnchors,
  type PlacedDecoy,
  type PlacedSceneObject,
  type ProceduralMapId,
  type ScenePlan,
} from "./mapLayouts";

export const COMPOSITE_WIDTH = 1920;
export const COMPOSITE_HEIGHT = 1080;
export const PREVIEW_WIDTH = 480;
export const PREVIEW_HEIGHT = 270;
export const LOBBY_PREVIEW_SEED = 20261225;

export interface ProceduralMapResult {
  key: string;
  objectUrl: string;
  lightPoints: MapLightPoint[];
  eventAnchors: MapEventAnchors;
}

const imageLoadCache = new Map<string, Promise<HTMLImageElement>>();
const renderedResultCache = new Map<string, ProceduralMapResult>();
const pendingRenderCache = new Map<string, Promise<ProceduralMapResult>>();
const MAX_CACHED_MAPS = 2;

const lobbyPreviewCache = new Map<ProceduralMapId, string>();
const pendingPreviewCache = new Map<ProceduralMapId, Promise<string>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const existing = imageLoadCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load map asset: ${url}`));
    img.src = url;
  }).catch((err) => {
    imageLoadCache.delete(url);
    throw err;
  });

  imageLoadCache.set(url, promise);
  return promise;
}

function drawSceneObject(
  ctx: CanvasRenderingContext2D,
  item: PlacedSceneObject,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number
): void {
  const destW = item.width * canvasWidth;
  const destH = item.height * canvasHeight;
  const centerX = item.x * canvasWidth;
  const bottomPx = item.bottomY * canvasHeight;
  const topPx = bottomPx - destH;

  const cropTopRatio = item.spec.cropTopRatio ?? 0;
  const sx = 0;
  const sy = Math.round(img.naturalHeight * cropTopRatio);
  const sw = img.naturalWidth;
  const sh = Math.max(1, img.naturalHeight - sy);

  ctx.save();
  ctx.translate(centerX, bottomPx);
  if (item.rotationDeg !== 0) {
    ctx.rotate((item.rotationDeg * Math.PI) / 180);
  }
  if (item.flipX) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    img,
    sx,
    sy,
    sw,
    sh,
    -destW / 2,
    topPx - bottomPx,
    destW,
    destH
  );
  ctx.restore();
}

function drawDecoySprite(
  ctx: CanvasRenderingContext2D,
  decoy: PlacedDecoy,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number
): void {
  const destW = decoy.width * canvasWidth;
  const destH = decoy.height * canvasHeight;
  const centerX = decoy.x * canvasWidth;
  const centerY = decoy.y * canvasHeight;

  ctx.save();
  ctx.translate(centerX, centerY);
  if (decoy.rotationDeg !== 0) {
    ctx.rotate((decoy.rotationDeg * Math.PI) / 180);
  }
  if (decoy.flipX) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, -destW / 2, -destH / 2, destW, destH);
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob) {
          resolve(webpBlob);
          return;
        }
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            resolve(pngBlob);
          } else {
            reject(new Error("Canvas toBlob returned null"));
          }
        }, "image/png");
      },
      "image/webp",
      quality
    );
  });
}

async function loadPlanAssets(plan: ScenePlan): Promise<{
  assetMap: Map<string, HTMLImageElement>;
  decoyMap: Map<string, DecoySprite[]>;
}> {
  const uniqueObjectUrls = Array.from(
    new Set([
      plan.baseImageUrl,
      ...plan.groundObjects.map((o) => o.spec.imageUrl),
      ...plan.sceneObjects.map((o) => o.spec.imageUrl),
    ])
  );

  const [loadedImages, decoyMap] = await Promise.all([
    Promise.all(
      uniqueObjectUrls.map(async (url) => [url, await loadImage(url)] as const)
    ),
    getDecoySprites(),
  ]);

  return {
    assetMap: new Map<string, HTMLImageElement>(loadedImages),
    decoyMap,
  };
}

/**
 * Renders the 4 strict visual layers with zero artificial shadows:
 * 1. Base illustration
 * 2. Ground objects (ice rink / rugs)
 * 3. Scene structures sorted by Y ascending
 * 4. All decoy characters sorted by Y ascending, always above all structures
 */
function composeSceneToCanvas(
  plan: ScenePlan,
  assetMap: Map<string, HTMLImageElement>,
  decoyMap: Map<string, DecoySprite[]>,
  width: number,
  height: number
): HTMLCanvasElement {
  const baseImg = assetMap.get(plan.baseImageUrl);
  if (!baseImg) {
    throw new Error(`Missing base image: ${plan.baseImageUrl}`);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable");
  }

  // Layer 1: Base illustration
  ctx.drawImage(baseImg, 0, 0, width, height);

  // Layer 2: Ground layer
  for (const ground of plan.groundObjects) {
    const img = assetMap.get(ground.spec.imageUrl);
    if (img) drawSceneObject(ctx, ground, img, width, height);
  }

  // Layer 3: Structural scene objects (Y-sorted among themselves)
  const sortedObjects = [...plan.sceneObjects].sort((a, b) => a.sortY - b.sortY);
  for (const obj of sortedObjects) {
    const img = assetMap.get(obj.spec.imageUrl);
    if (img) drawSceneObject(ctx, obj, img, width, height);
  }

  // Layer 4: All decoy sprites (Y-sorted among themselves, always above all objects)
  const sortedDecoys = [...plan.decoys].sort((a, b) => a.sortY - b.sortY);
  for (const decoy of sortedDecoys) {
    const variants = decoyMap.get(decoy.propId);
    const sprite = variants?.[decoy.variantIndex];
    if (sprite) drawDecoySprite(ctx, decoy, sprite.image, width, height);
  }

  return canvas;
}

function cacheRenderedResult(
  key: string,
  result: ProceduralMapResult
): void {
  renderedResultCache.set(key, result);
  while (renderedResultCache.size > MAX_CACHED_MAPS) {
    const oldestKey = renderedResultCache.keys().next().value;
    if (!oldestKey) break;
    const evicted = renderedResultCache.get(oldestKey);
    renderedResultCache.delete(oldestKey);
    if (evicted) {
      URL.revokeObjectURL(evicted.objectUrl);
    }
  }
}

export function makeProceduralMapKey(
  mapId: ProceduralMapId,
  mapSeed: number,
  decoyCountPerProp: DecoyCountPerProp
): string {
  return `${mapId}:${mapSeed}:${decoyCountPerProp}`;
}

export function getCachedProceduralMap(
  mapId: ProceduralMapId,
  mapSeed: number,
  decoyCountPerProp: DecoyCountPerProp = GAME_CONSTANTS.DEFAULT_DECOYS_PER_PROP
): ProceduralMapResult | null {
  return (
    renderedResultCache.get(
      makeProceduralMapKey(mapId, mapSeed, decoyCountPerProp)
    ) ?? null
  );
}

/**
 * Composes a deterministic 1920x1080 map canvas from the base illustration,
 * ground layers, Y-sorted structural objects, and SVG decoys.
 */
export async function renderProceduralMap(
  mapId: ProceduralMapId,
  mapSeed: number,
  decoyCountPerProp: DecoyCountPerProp = GAME_CONSTANTS.DEFAULT_DECOYS_PER_PROP
): Promise<ProceduralMapResult> {
  const key = makeProceduralMapKey(mapId, mapSeed, decoyCountPerProp);
  const cached = renderedResultCache.get(key);
  if (cached) {
    renderedResultCache.delete(key);
    renderedResultCache.set(key, cached);
    return cached;
  }

  const inflight = pendingRenderCache.get(key);
  if (inflight) {
    return inflight;
  }

  const work = (async (): Promise<ProceduralMapResult> => {
    const plan = generateScenePlan(mapId, mapSeed, decoyCountPerProp);
    const { assetMap, decoyMap } = await loadPlanAssets(plan);
    const canvas = composeSceneToCanvas(
      plan,
      assetMap,
      decoyMap,
      COMPOSITE_WIDTH,
      COMPOSITE_HEIGHT
    );
    const blob = await canvasToBlob(canvas, 0.92);
    const objectUrl = URL.createObjectURL(blob);
    const result: ProceduralMapResult = {
      key,
      objectUrl,
      lightPoints: plan.lightPoints,
      eventAnchors: plan.eventAnchors,
    };

    cacheRenderedResult(key, result);
    return result;
  })();

  pendingRenderCache.set(key, work);
  try {
    return await work;
  } finally {
    pendingRenderCache.delete(key);
  }
}

export function getCachedLobbyPreview(mapId: ProceduralMapId): string | null {
  return lobbyPreviewCache.get(mapId) ?? null;
}

/**
 * Generates and caches a lightweight 480x270 showcase thumbnail populated
 * with objects and 108 decoys for the Lobby map selector.
 */
export async function renderLobbyPreview(mapId: ProceduralMapId): Promise<string> {
  const cached = lobbyPreviewCache.get(mapId);
  if (cached) return cached;

  const inflight = pendingPreviewCache.get(mapId);
  if (inflight) return inflight;

  const work = (async (): Promise<string> => {
    const plan = generateScenePlan(mapId, LOBBY_PREVIEW_SEED, 9);
    const { assetMap, decoyMap } = await loadPlanAssets(plan);
    const canvas = composeSceneToCanvas(
      plan,
      assetMap,
      decoyMap,
      PREVIEW_WIDTH,
      PREVIEW_HEIGHT
    );
    const blob = await canvasToBlob(canvas, 0.84);
    const objectUrl = URL.createObjectURL(blob);
    lobbyPreviewCache.set(mapId, objectUrl);
    return objectUrl;
  })();

  pendingPreviewCache.set(mapId, work);
  try {
    return await work;
  } finally {
    pendingPreviewCache.delete(mapId);
  }
}
