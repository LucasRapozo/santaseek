import type { MapLightPoint } from "../data/maps";
import { getDecoySprites } from "./decoyGenerator";
import {
  generateScenePlan,
  type PlacedDecoy,
  type PlacedSceneObject,
  type ProceduralMapId,
} from "./mapLayouts";

export const COMPOSITE_WIDTH = 1920;
export const COMPOSITE_HEIGHT = 1080;

export interface ProceduralMapResult {
  key: string;
  objectUrl: string;
  lightPoints: MapLightPoint[];
}

const imageLoadCache = new Map<string, Promise<HTMLImageElement>>();
const renderedResultCache = new Map<string, ProceduralMapResult>();
const pendingRenderCache = new Map<string, Promise<ProceduralMapResult>>();
const MAX_CACHED_MAPS = 2;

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

function drawGroundedShadow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  bottomY: number,
  width: number,
  height: number,
  alpha = 0.22
): void {
  ctx.save();
  ctx.fillStyle = `rgba(6, 16, 22, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(
    centerX,
    bottomY - height * 0.03,
    width * 0.44,
    Math.max(4, height * 0.075),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();
}

function drawSceneObject(
  ctx: CanvasRenderingContext2D,
  item: PlacedSceneObject,
  img: HTMLImageElement
): void {
  const destW = item.width * COMPOSITE_WIDTH;
  const destH = item.height * COMPOSITE_HEIGHT;
  const centerX = item.x * COMPOSITE_WIDTH;
  const bottomPx = item.bottomY * COMPOSITE_HEIGHT;
  const topPx = bottomPx - destH;

  if (item.spec.shadowWidthRatio) {
    drawGroundedShadow(
      ctx,
      centerX,
      bottomPx,
      destW * item.spec.shadowWidthRatio,
      destH,
      item.spec.layer === "ground" ? 0.1 : 0.22
    );
  }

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
  img: HTMLImageElement
): void {
  const destW = decoy.width * COMPOSITE_WIDTH;
  const destH = decoy.height * COMPOSITE_HEIGHT;
  const centerX = decoy.x * COMPOSITE_WIDTH;
  const centerY = decoy.y * COMPOSITE_HEIGHT;

  drawGroundedShadow(
    ctx,
    centerX,
    centerY + destH * 0.44,
    destW * 0.72,
    destH * 0.55,
    0.26
  );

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

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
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
      0.92
    );
  });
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

export function getCachedProceduralMap(
  mapId: ProceduralMapId,
  mapSeed: number
): ProceduralMapResult | null {
  return renderedResultCache.get(`${mapId}:${mapSeed}`) ?? null;
}

/**
 * Composes a deterministic 1920x1080 map canvas from the base illustration,
 * ground layers, Y-sorted structural objects, and 108 SVG decoys.
 */
export async function renderProceduralMap(
  mapId: ProceduralMapId,
  mapSeed: number
): Promise<ProceduralMapResult> {
  const key = `${mapId}:${mapSeed}`;
  const cached = renderedResultCache.get(key);
  if (cached) {
    return cached;
  }

  const inflight = pendingRenderCache.get(key);
  if (inflight) {
    return inflight;
  }

  const work = (async (): Promise<ProceduralMapResult> => {
    const plan = generateScenePlan(mapId, mapSeed);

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

    const assetMap = new Map<string, HTMLImageElement>(loadedImages);
    const baseImg = assetMap.get(plan.baseImageUrl);
    if (!baseImg) {
      throw new Error(`Missing base image: ${plan.baseImageUrl}`);
    }

    const canvas = document.createElement("canvas");
    canvas.width = COMPOSITE_WIDTH;
    canvas.height = COMPOSITE_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context unavailable");
    }

    // 1. Base illustration
    ctx.drawImage(baseImg, 0, 0, COMPOSITE_WIDTH, COMPOSITE_HEIGHT);

    // 2. Ground layer objects (ice rink, workshop rugs)
    for (const ground of plan.groundObjects) {
      const img = assetMap.get(ground.spec.imageUrl);
      if (img) drawSceneObject(ctx, ground, img);
    }

    // 3. Y-Sorted structural objects and 108 decoys for 2.5D depth
    type DrawEntry =
      | { kind: "object"; sortY: number; item: PlacedSceneObject }
      | { kind: "decoy"; sortY: number; item: PlacedDecoy };

    const drawList: DrawEntry[] = [
      ...plan.sceneObjects.map(
        (item): DrawEntry => ({ kind: "object", sortY: item.sortY, item })
      ),
      ...plan.decoys.map(
        (item): DrawEntry => ({ kind: "decoy", sortY: item.sortY, item })
      ),
    ];

    drawList.sort((a, b) => a.sortY - b.sortY);

    for (const entry of drawList) {
      if (entry.kind === "object") {
        const img = assetMap.get(entry.item.spec.imageUrl);
        if (img) drawSceneObject(ctx, entry.item, img);
      } else {
        const variants = decoyMap.get(entry.item.propId);
        const sprite = variants?.[entry.item.variantIndex];
        if (sprite) drawDecoySprite(ctx, entry.item, sprite.image);
      }
    }

    const blob = await canvasToBlob(canvas);
    const objectUrl = URL.createObjectURL(blob);
    const result: ProceduralMapResult = {
      key,
      objectUrl,
      lightPoints: plan.lightPoints,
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
