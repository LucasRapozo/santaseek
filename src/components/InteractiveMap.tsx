import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import {
  Check,
  Crown,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Snowflake,
  X,
} from "lucide-react";
import {
  GAME_CONSTANTS,
  type ActiveBlizzard,
  type DecoyCountPerProp,
  type MapEventPayload,
} from "../../shared/types";
import { FALLBACK_LIGHT_POINTS, type MapDefinition } from "../data/maps";
import { getPropById } from "../data/props";
import { useProceduralMap } from "../hooks/useProceduralMap";
import type { SeekPingItem, TauntItem } from "../hooks/useRoomConnection";
import { useI18n } from "../i18n/I18nContext";
import { mulberry32 } from "../utils/mapLayouts";
import { MapEventsLayer } from "./MapEventsLayer";

export type PlacementRenderVariant =
  | "own-draft"
  | "own-confirmed"
  | "other-hider"
  | "seeker-hidden"
  | "spectator-hidden"
  | "found"
  | "survivor";

export interface RenderPlacement {
  playerId: string;
  playerName?: string;
  propId: string;
  x: number;
  y: number;
  rotation: number;
  variant: PlacementRenderVariant;
  highlighted?: boolean;
  isSelf?: boolean;
}

interface InteractiveMapProps {
  map: MapDefinition;
  mapSeed?: number;
  decoyCountPerProp?: DecoyCountPerProp;
  placements: RenderPlacement[];
  pings?: SeekPingItem[];
  blizzards?: ActiveBlizzard[];
  taunts?: TauntItem[];
  mapEvents?: MapEventPayload[];
  isSeekerView?: boolean;
  blackoutActive?: boolean;
  interactive?: boolean;
  disabledCursor?: boolean;
  enableFullscreen?: boolean;
  fullscreenOverlay?: ReactNode;
  onMapClick?: (x: number, y: number) => void;
}

const DRAG_THRESHOLD_MOUSE_PX = 6;
const DRAG_THRESHOLD_TOUCH_PX = 8;

const BLIZZARD_TEXTURE_CANDIDATES = [
  "/effects/blizzard-cloud.webp",
  "/effects/blizzard-cloud.png",
] as const;

let blizzardTextureResolvedUrl: string | null = null;
let blizzardTextureChecked = false;
let blizzardTextureProbing = false;
const blizzardTextureListeners = new Set<(url: string | null) => void>();

function probeImageCandidate(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0 && img.naturalHeight > 0);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

async function probeBlizzardTexture(): Promise<void> {
  if (
    typeof window === "undefined" ||
    blizzardTextureChecked ||
    blizzardTextureProbing
  ) {
    return;
  }
  blizzardTextureProbing = true;
  let foundUrl: string | null = null;
  for (const candidate of BLIZZARD_TEXTURE_CANDIDATES) {
    if (await probeImageCandidate(candidate)) {
      foundUrl = candidate;
      break;
    }
  }
  blizzardTextureResolvedUrl = foundUrl;
  blizzardTextureChecked = true;
  blizzardTextureProbing = false;
  for (const listener of blizzardTextureListeners) {
    listener(foundUrl);
  }
}

const BLIZZARD_CLOUD_PUFFS = [
  { left: "50%", top: "50%", size: "66%", rotate: 0, variant: "a", delay: "0s" },
  { left: "28%", top: "42%", size: "52%", rotate: -26, variant: "b", delay: "0.3s" },
  { left: "72%", top: "38%", size: "50%", rotate: 32, variant: "a", delay: "0.6s" },
  { left: "34%", top: "70%", size: "48%", rotate: -48, variant: "b", delay: "0.2s" },
  { left: "68%", top: "68%", size: "52%", rotate: 40, variant: "a", delay: "0.5s" },
  { left: "50%", top: "24%", size: "46%", rotate: 18, variant: "b", delay: "0.4s" },
  { left: "48%", top: "76%", size: "44%", rotate: -18, variant: "a", delay: "0.7s" },
] as const;

interface BlizzardCloudLayer {
  offsetXPct: number;
  offsetYPct: number;
  sizePct: number;
  animClass: string;
  delaySec: string;
}

const BLIZZARD_SPIN_CLASSES = [
  "blizzard-vortex-cw",
  "blizzard-vortex-ccw",
  "blizzard-vortex-inner",
  "blizzard-vortex-inner-ccw",
  "blizzard-vortex-cw",
] as const;

function hashStringToSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0 || 1;
}

function buildBlizzardCloudLayers(
  blizzardId: string,
  radiusX: number
): BlizzardCloudLayer[] {
  const rng = mulberry32(hashStringToSeed(blizzardId));
  const maxOffsetContainerPct = (0.02 / Math.max(0.05, radiusX * 2)) * 100;

  const quadrants = [0, 1, 2, 3];
  for (let i = quadrants.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = quadrants[i];
    quadrants[i] = quadrants[j];
    quadrants[j] = tmp;
  }

  const layers: BlizzardCloudLayer[] = [];

  const centerAngle = rng() * Math.PI * 2;
  const centerRadius = (0.12 + rng() * 0.22) * maxOffsetContainerPct;
  layers.push({
    offsetXPct: Math.cos(centerAngle) * centerRadius,
    offsetYPct: Math.sin(centerAngle) * centerRadius,
    sizePct: Math.round(86 + rng() * 8),
    animClass: BLIZZARD_SPIN_CLASSES[0],
    delaySec: `-${(rng() * 4.5).toFixed(2)}s`,
  });

  for (let idx = 0; idx < 4; idx++) {
    const q = quadrants[idx];
    const angle = q * (Math.PI / 2) + (rng() - 0.5) * 0.7;
    const radius = (0.62 + rng() * 0.38) * maxOffsetContainerPct;
    layers.push({
      offsetXPct: Math.cos(angle) * radius,
      offsetYPct: Math.sin(angle) * radius,
      sizePct: Math.round(78 + rng() * 18),
      animClass: BLIZZARD_SPIN_CLASSES[idx + 1],
      delaySec: `-${(rng() * 4.5).toFixed(2)}s`,
    });
  }

  return layers;
}

export function InteractiveMap({
  map,
  mapSeed,
  decoyCountPerProp,
  placements,
  pings = [],
  blizzards = [],
  taunts = [],
  mapEvents = [],
  isSeekerView = false,
  blackoutActive = false,
  interactive = false,
  disabledCursor = false,
  enableFullscreen = false,
  fullscreenOverlay,
  onMapClick,
}: InteractiveMapProps) {
  const { locale, t } = useI18n();
  const {
    imageUrl: resolvedMapUrl,
    lightPoints: dynamicLightPoints,
    eventAnchors,
    isReady: isMapUrlReady,
  } = useProceduralMap(map, mapSeed, decoyCountPerProp);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageWrapperRef = useRef<HTMLDivElement | null>(null);
  const mapImgRef = useRef<HTMLImageElement | null>(null);
  const currentResolvedUrlRef = useRef<string | null>(resolvedMapUrl);
  currentResolvedUrlRef.current = resolvedMapUrl;
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const markImageDecoded = useCallback((src: string) => {
    const img = mapImgRef.current;
    if (img && typeof img.decode === "function") {
      img
        .decode()
        .catch(() => {
          // Proceed when image loaded even if explicit decode rejects.
        })
        .finally(() => {
          if (currentResolvedUrlRef.current === src) {
            setLoadedSrc(src);
          }
        });
      return;
    }
    if (currentResolvedUrlRef.current === src) {
      setLoadedSrc(src);
    }
  }, []);

  useEffect(() => {
    if (!resolvedMapUrl) {
      setLoadedSrc(null);
      return;
    }
    const img = mapImgRef.current;
    if (
      img &&
      img.complete &&
      img.naturalWidth > 0 &&
      img.getAttribute("src") === resolvedMapUrl
    ) {
      markImageDecoded(resolvedMapUrl);
      return;
    }
    setLoadedSrc((prev) => (prev === resolvedMapUrl ? prev : null));
  }, [resolvedMapUrl, markImageDecoded]);

  const isMapVisualReady = Boolean(
    isMapUrlReady && resolvedMapUrl && loadedSrc === resolvedMapUrl
  );

  const activePointersRef = useRef<Set<number>>(new Set());
  const hadMultiTouchRef = useRef(false);
  const pointerDownRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: Math.round(800 / map.aspectRatio),
  });
  const propPx = Math.max(10, stageSize.width * GAME_CONSTANTS.PROP_WIDTH_RATIO);
  const [scale, setScale] = useState(1);
  const [flashPos, setFlashPos] = useState<{ x: number; y: number }>({
    x: 0.5,
    y: 0.5,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const didRequestNativeFsRef = useRef(false);
  const hasMountedFsRef = useRef(false);
  const [blizzardTextureUrl, setBlizzardTextureUrl] = useState<string | null>(
    () => blizzardTextureResolvedUrl
  );

  useEffect(() => {
    blizzardTextureListeners.add(setBlizzardTextureUrl);
    if (blizzards.length > 0 && !blizzardTextureChecked) {
      void probeBlizzardTexture();
    }
    setBlizzardTextureUrl(blizzardTextureResolvedUrl);
    return () => {
      blizzardTextureListeners.delete(setBlizzardTextureUrl);
    };
  }, [blizzards.length]);

  const updateFlashlightFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const wrapper = imageWrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      setFlashPos({ x: nx, y: ny });
    },
    []
  );

  const recenterFlashlight = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    updateFlashlightFromClientPoint(
      cRect.left + cRect.width / 2,
      cRect.top + cRect.height / 2
    );
  }, [updateFlashlightFromClientPoint]);

  const isTouchInputRef = useRef<boolean>(
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)").matches
      : false
  );
  const blackoutRafRef = useRef<number | null>(null);

  const scheduleTouchRecenter = useCallback(() => {
    if (blackoutRafRef.current !== null) {
      window.cancelAnimationFrame(blackoutRafRef.current);
    }
    blackoutRafRef.current = window.requestAnimationFrame(() => {
      blackoutRafRef.current = null;
      recenterFlashlight();
    });
  }, [recenterFlashlight]);

  useEffect(() => {
    return () => {
      if (blackoutRafRef.current !== null) {
        window.cancelAnimationFrame(blackoutRafRef.current);
        blackoutRafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (blackoutActive && isTouchInputRef.current) {
      scheduleTouchRecenter();
    }
  }, [blackoutActive, stageSize, isFullscreen, scheduleTouchRecenter]);

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    if (
      typeof document !== "undefined" &&
      !document.fullscreenElement &&
      typeof document.documentElement?.requestFullscreen === "function"
    ) {
      didRequestNativeFsRef.current = true;
      document.documentElement.requestFullscreen().catch(() => {
        didRequestNativeFsRef.current = false;
      });
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (
      typeof document !== "undefined" &&
      didRequestNativeFsRef.current &&
      document.fullscreenElement &&
      typeof document.exitFullscreen === "function"
    ) {
      didRequestNativeFsRef.current = false;
      document.exitFullscreen().catch(() => {});
    } else {
      didRequestNativeFsRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && didRequestNativeFsRef.current) {
        didRequestNativeFsRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        exitFullscreen();
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isFullscreen, exitFullscreen]);

  useEffect(() => {
    if (!isFullscreen || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  useEffect(() => {
    return () => {
      if (
        didRequestNativeFsRef.current &&
        typeof document !== "undefined" &&
        document.fullscreenElement &&
        typeof document.exitFullscreen === "function"
      ) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const updateStageSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const pad = isFullscreen ? 4 : 16;
    const availW = Math.max(240, el.clientWidth - pad);
    const availH = Math.max(180, el.clientHeight - pad);
    let width = availW;
    let height = width / map.aspectRatio;
    if (height > availH) {
      height = availH;
      width = height * map.aspectRatio;
    }
    setStageSize({
      width: Math.floor(width),
      height: Math.floor(height),
    });
  }, [map.aspectRatio, isFullscreen]);

  useEffect(() => {
    updateStageSize();
    const el = containerRef.current;
    window.addEventListener("resize", updateStageSize);
    const observer =
      el && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            updateStageSize();
          })
        : null;
    if (el && observer) {
      observer.observe(el);
    }
    return () => {
      window.removeEventListener("resize", updateStageSize);
      observer?.disconnect();
    };
  }, [updateStageSize]);

  useEffect(() => {
    if (!hasMountedFsRef.current) {
      hasMountedFsRef.current = true;
      return;
    }
    const frameId = window.requestAnimationFrame(() => {
      updateStageSize();
      transformRef.current?.resetTransform(0);
      if (blackoutActive) {
        recenterFlashlight();
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [isFullscreen, updateStageSize, blackoutActive, recenterFlashlight]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "+" || e.key === "=") {
        transformRef.current?.zoomIn(0.35);
      } else if (e.key === "-") {
        transformRef.current?.zoomOut(0.35);
      } else if (e.key === "0") {
        transformRef.current?.resetTransform();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") {
      isTouchInputRef.current = true;
    } else if (e.pointerType === "mouse") {
      isTouchInputRef.current = false;
    }
    if (blackoutActive && (isTouchInputRef.current || e.pointerType === "touch")) {
      scheduleTouchRecenter();
    }
    activePointersRef.current.add(e.pointerId);
    if (activePointersRef.current.size > 1) {
      hadMultiTouchRef.current = true;
      pointerDownRef.current = null;
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") {
      pointerDownRef.current = null;
      return;
    }
    pointerDownRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
    };
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    const start = pointerDownRef.current;
    pointerDownRef.current = null;

    if (hadMultiTouchRef.current) {
      if (activePointersRef.current.size === 0) {
        hadMultiTouchRef.current = false;
      }
      return;
    }

    if (!isMapVisualReady || !interactive || !onMapClick || !start) return;
    if (start.pointerId !== e.pointerId) return;
    if (activePointersRef.current.size > 0) return;

    const threshold =
      e.pointerType === "touch"
        ? DRAG_THRESHOLD_TOUCH_PX
        : DRAG_THRESHOLD_MOUSE_PX;
    const dist = Math.hypot(
      e.clientX - start.clientX,
      e.clientY - start.clientY
    );
    if (dist >= threshold) return;

    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;

    onMapClick(x, y);
  };

  const handlePointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      hadMultiTouchRef.current = false;
    }
    pointerDownRef.current = null;
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!blackoutActive) return;
    if (e.pointerType === "touch") {
      isTouchInputRef.current = true;
      scheduleTouchRecenter();
      return;
    }
    if (e.pointerType === "mouse") {
      isTouchInputRef.current = false;
    }
    if (isTouchInputRef.current) {
      scheduleTouchRecenter();
      return;
    }
    if (activePointersRef.current.size <= 1) {
      updateFlashlightFromClientPoint(e.clientX, e.clientY);
    }
  };

  const lightPoints =
    dynamicLightPoints.length > 0 ? dynamicLightPoints : FALLBACK_LIGHT_POINTS;
  const flashlightRadiusPx = Math.round(
    96 / Math.max(0.9, Math.min(2.2, scale))
  );

  const cursorClass = !interactive
    ? "cursor-grab active:cursor-grabbing"
    : disabledCursor
      ? "cursor-not-allowed"
      : "cursor-crosshair";

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-[60] flex h-dvh w-screen items-center justify-center overflow-hidden rounded-none border-0 bg-pine-950"
          : "relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-gold-400/20 bg-pine-950/90 shadow-inner"
      }
    >
      <TransformWrapper
        ref={transformRef}
        initialScale={1}
        minScale={0.9}
        maxScale={6}
        centerOnInit
        limitToBounds
        doubleClick={{ disabled: true }}
        wheel={{ step: 0.14 }}
        panning={{ velocityDisabled: false }}
        onPanning={() => {
          if (blackoutActive && isTouchInputRef.current) {
            scheduleTouchRecenter();
          }
        }}
        onPinching={() => {
          if (blackoutActive && isTouchInputRef.current) {
            scheduleTouchRecenter();
          }
        }}
        onTransformed={(_ref, state) => {
          setScale(state.scale);
          if (blackoutActive && isTouchInputRef.current) {
            scheduleTouchRecenter();
          }
        }}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <TransformComponent
              wrapperStyle={{ width: "100%", height: "100%" }}
              contentStyle={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                ref={imageWrapperRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                style={{
                  width: stageSize.width,
                  height: stageSize.height,
                }}
                className={`relative inline-block select-none touch-none ${cursorClass}`}
              >
                {resolvedMapUrl && (
                  <img
                    ref={mapImgRef}
                    src={resolvedMapUrl}
                    alt={map.name[locale]}
                    draggable={false}
                    onLoad={() => markImageDecoded(resolvedMapUrl)}
                    className={`pointer-events-none block h-full w-full rounded-lg object-fill shadow-2xl ${
                      isMapVisualReady ? "opacity-100" : "opacity-0"
                    }`}
                  />
                )}

                {/* Prop & Effects Overlay Layer — strictly gated until composed map decodes */}
                {isMapVisualReady && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
                  {placements.map((p) => {
                    const prop = getPropById(p.propId);
                    const isOtherHider = p.variant === "other-hider";
                    const isSeekerHidden = p.variant === "seeker-hidden";
                    const showLabel =
                      !isSeekerHidden &&
                      (p.variant === "found" ||
                        p.variant === "survivor" ||
                        (p.variant === "spectator-hidden" && p.isSelf));

                    return (
                      <div
                        key={p.playerId}
                        style={{
                          left: `${p.x * 100}%`,
                          top: `${p.y * 100}%`,
                          width: `${GAME_CONSTANTS.PROP_WIDTH_RATIO * 100}%`,
                          aspectRatio: "1 / 1",
                          transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
                        }}
                        className={`pointer-events-none select-none absolute transition-[transform,opacity] duration-150 ${
                          isOtherHider ? "opacity-35" : "opacity-100"
                        } ${p.highlighted ? "z-30 scale-125" : "z-10"}`}
                      >
                        {/* Variant Ring */}
                        {p.variant === "own-draft" && (
                          <span className="absolute -inset-1.5 animate-pulse rounded-full border-2 border-dashed border-gold-400 bg-gold-400/15 shadow-[0_0_14px_rgba(232,184,91,0.55)]" />
                        )}
                        {p.variant === "own-confirmed" && (
                          <span className="absolute -inset-1.5 rounded-full border-2 border-emerald-400 bg-emerald-400/15 shadow-[0_0_12px_rgba(52,211,153,0.45)]" />
                        )}
                        {p.variant === "other-hider" && (
                          <span className="absolute -inset-1 rounded-full border border-dashed border-white/60" />
                        )}
                        {p.variant === "spectator-hidden" && (
                          <span
                            className={`absolute -inset-1 rounded-full border ${
                              p.isSelf
                                ? "border-2 border-gold-400 bg-gold-400/15"
                                : "border-sky-200/60 bg-sky-300/10"
                            }`}
                          />
                        )}
                        {p.variant === "found" && (
                          <span className="absolute -inset-1.5 rounded-full border-2 border-emerald-400 bg-emerald-500/20 shadow-[0_0_14px_rgba(16,185,129,0.5)]" />
                        )}
                        {p.variant === "survivor" && (
                          <span className="absolute -inset-2 animate-pulse rounded-full border-2 border-gold-300 bg-gold-400/25 shadow-[0_0_18px_rgba(245,208,131,0.85)]" />
                        )}
                        {p.highlighted && (
                          <span className="absolute -inset-3 rounded-full border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.85)]" />
                        )}

                        <img
                          src={prop.imageUrl}
                          alt={isSeekerHidden ? "" : prop.name[locale]}
                          draggable={false}
                          className={`pointer-events-none select-none relative h-full w-full object-contain ${
                            isSeekerHidden
                              ? ""
                              : "drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                          }`}
                        />

                        {p.variant === "own-confirmed" && (
                          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                        {p.variant === "survivor" && (
                          <span className="absolute -top-2 -right-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-gold-400 text-pine-950 shadow">
                            <Crown className="h-2.5 w-2.5" />
                          </span>
                        )}

                        {showLabel && p.playerName && (
                          <span
                            style={{
                              transform: `translate(-50%, 0) rotate(${-p.rotation}deg)`,
                            }}
                            className={`absolute top-full left-1/2 mt-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-md ${
                              p.variant === "survivor"
                                ? "border border-gold-300 bg-pine-950/90 text-gold-300"
                                : p.variant === "found"
                                  ? "border border-emerald-400/60 bg-pine-950/90 text-emerald-200"
                                  : "border border-gold-400/60 bg-pine-950/90 text-gold-300"
                            }`}
                          >
                            {p.playerName}
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {/* Christmas Blackout Darkness & Flashlight */}
                  {blackoutActive && (
                    <>
                      <div
                        style={{
                          background: `radial-gradient(circle ${flashlightRadiusPx}px at ${flashPos.x * 100}% ${flashPos.y * 100}%, rgba(3, 9, 7, 0) 0%, rgba(3, 9, 7, ${isSeekerView ? 0.35 : 0.08}) 42%, rgba(3, 9, 7, ${isSeekerView ? 0.95 : 0.45}) 100%)`,
                        }}
                        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-700"
                      />

                      {/* Subtle Twinkling Map Light Points */}
                      <div className="pointer-events-none absolute inset-0 z-25">
                        {lightPoints.map((lp, idx) => {
                          const sizePct = lp.radius ?? 1.25;
                          const color = lp.color ?? "#fef08a";
                          return (
                            <span
                              key={`${lp.x}-${lp.y}-${idx}`}
                              style={{
                                left: `${lp.x * 100}%`,
                                top: `${lp.y * 100}%`,
                                width: `${sizePct}%`,
                                aspectRatio: "1 / 1",
                                background: `radial-gradient(circle, ${color} 0%, transparent 72%)`,
                                animationDelay: `${(idx % 7) * 0.35}s`,
                              }}
                              className="blackout-twinkle absolute rounded-full"
                            />
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* Live Seeker Click Pings */}
                  {pings.map((ping) => (
                    <div
                      key={ping.id}
                      style={{
                        left: `${ping.x * 100}%`,
                        top: `${ping.y * 100}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                      className="pointer-events-none absolute z-40"
                    >
                      {ping.hit ? (
                        <div className="relative flex items-center justify-center">
                          <span className="ping-hit-ring h-12 w-12 rounded-full border-3 border-gold-300 bg-gold-400/20" />
                        </div>
                      ) : (
                        <div className="relative flex items-center justify-center">
                          <span className="ping-miss-ring h-10 w-10 rounded-full border-2 border-crimson-400 bg-crimson-500/20" />
                          <span className="absolute flex h-4 w-4 items-center justify-center rounded-full bg-crimson-500/90 text-white shadow">
                            <X className="h-3 w-3 stroke-[3]" />
                          </span>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Localized Blizzards (5 Spaced Deterministic Cloud Layers) */}
                  {blizzards.map((b) => {
                    const cloudLayers = blizzardTextureUrl
                      ? buildBlizzardCloudLayers(b.id, b.radiusX)
                      : null;

                    return (
                      <div
                        key={b.id}
                        style={{
                          left: `${b.x * 100}%`,
                          top: `${b.y * 100}%`,
                          width: `${b.radiusX * 2 * 100}%`,
                          aspectRatio: "1 / 1",
                          transform: "translate(-50%, -50%)",
                        }}
                        className={`pointer-events-none absolute z-30 ${
                          isSeekerView ? "opacity-100" : "opacity-45"
                        }`}
                      >
                        {cloudLayers ? (
                          cloudLayers.map((layer, idx) => (
                            <div
                              key={idx}
                              style={{
                                left: `${50 + layer.offsetXPct}%`,
                                top: `${50 + layer.offsetYPct}%`,
                                width: `${layer.sizePct}%`,
                                height: `${layer.sizePct}%`,
                                transform: "translate(-50%, -50%)",
                              }}
                              className="pointer-events-none absolute"
                            >
                              <img
                                src={blizzardTextureUrl ?? ""}
                                alt=""
                                draggable={false}
                                style={{ animationDelay: layer.delaySec }}
                                className={`${layer.animClass} pointer-events-none select-none h-full w-full object-contain ${
                                  isSeekerView
                                    ? idx === 0
                                      ? "opacity-100 drop-shadow-[0_4px_14px_rgba(186,230,253,0.45)]"
                                      : "opacity-100"
                                    : idx === 0 || idx === 4
                                      ? "opacity-85"
                                      : "opacity-80"
                                }`}
                              />
                            </div>
                          ))
                        ) : (
                          BLIZZARD_CLOUD_PUFFS.map((puff, idx) => (
                            <div
                              key={idx}
                              style={{
                                left: puff.left,
                                top: puff.top,
                                width: puff.size,
                                height: puff.size,
                                transform: `translate(-50%, -50%) rotate(${puff.rotate}deg)`,
                              }}
                              className="absolute"
                            >
                              <div
                                style={{
                                  animationDelay: puff.delay,
                                  background: isSeekerView
                                    ? "radial-gradient(circle at 42% 38%, rgba(255,255,255,1) 0%, rgba(224,242,254,0.98) 60%, rgba(186,230,253,0.65) 85%, transparent 100%)"
                                    : "radial-gradient(circle at 42% 38%, rgba(240,249,255,0.68) 0%, rgba(186,230,253,0.42) 60%, transparent 100%)",
                                }}
                                className={`h-full w-full rounded-full ${
                                  puff.variant === "a"
                                    ? "blizzard-cloud-a"
                                    : "blizzard-cloud-b"
                                }`}
                              />
                            </div>
                          ))
                        )}

                        {/* Blowing snow streaks & frost flakes */}
                        <div className="blizzard-gust absolute inset-[16%]">
                          <span className="absolute top-[28%] left-[12%] h-1 w-6 rounded-full bg-white/80 blur-[0.5px]" />
                          <span className="absolute top-[54%] left-[34%] h-1 w-8 rounded-full bg-sky-100/85 blur-[0.5px]" />
                          <span className="absolute top-[72%] left-[20%] h-1 w-5 rounded-full bg-white/75 blur-[0.5px]" />
                          <Snowflake
                            className={`absolute top-[24%] left-[56%] h-4 w-4 ${
                              isSeekerView ? "text-sky-400/85" : "text-sky-200/80"
                            }`}
                          />
                          <Snowflake
                            className={`absolute top-[58%] left-[30%] h-3.5 w-3.5 ${
                              isSeekerView ? "text-sky-500/80" : "text-sky-200/75"
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* HO! HO! HO! Staggered Stacked Taunts */}
                  {taunts.map((taunt) => (
                    <div
                      key={taunt.id}
                      style={{
                        left: `${taunt.x * 100}%`,
                        top: `${taunt.y * 100}%`,
                      }}
                      className="taunt-stack-wrapper pointer-events-none select-none absolute z-[45] flex flex-col-reverse items-center"
                    >
                      <span
                        style={{ fontSize: `${Math.round(propPx * 0.34)}px` }}
                        className="taunt-ho-text taunt-ho-1 whitespace-nowrap font-display leading-[0.88] font-black tracking-wide text-crimson-400"
                      >
                        HO!
                      </span>
                      <span
                        style={{ fontSize: `${Math.round(propPx * 0.44)}px` }}
                        className="taunt-ho-text taunt-ho-2 -mb-[1px] whitespace-nowrap font-display leading-[0.88] font-black tracking-wide text-gold-300"
                      >
                        HO!
                      </span>
                      <span
                        style={{ fontSize: `${Math.round(propPx * 0.56)}px` }}
                        className="taunt-ho-text taunt-ho-3 -mb-[1px] whitespace-nowrap font-display leading-[0.88] font-black tracking-wide text-crimson-400"
                      >
                        HO!
                      </span>
                    </div>
                  ))}

                  {/* Synchronized Procedural Map Events & Easter Eggs */}
                  <MapEventsLayer
                    mapId={map.id}
                    events={mapEvents}
                    anchors={eventAnchors}
                    lightPoints={lightPoints}
                  />
                  </div>
                )}
              </div>
            </TransformComponent>

            {isFullscreen && (
              <button
                type="button"
                onClick={exitFullscreen}
                title={t("map.exitFullscreen")}
                aria-label={t("map.exitFullscreen")}
                className="pointer-events-auto absolute top-2.5 right-2.5 z-50 flex min-h-9 items-center gap-1.5 rounded-xl border border-gold-400/40 bg-pine-950/95 px-3 py-1.5 text-xs font-bold text-gold-300 shadow-xl transition hover:bg-pine-800 md:bg-pine-950/85 md:backdrop-blur-md sm:top-3 sm:right-3"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>{t("map.exitFullscreenShort")}</span>
              </button>
            )}

            {isFullscreen && fullscreenOverlay && (
              <div className="pointer-events-none absolute inset-0 z-40">
                {fullscreenOverlay}
              </div>
            )}

            {/* Floating Map Zoom Controls */}
            <div className="absolute right-2.5 bottom-2.5 z-50 flex items-center gap-0.5 rounded-xl border border-snow-50/15 bg-pine-950/95 p-1 shadow-xl md:bg-pine-950/85 md:backdrop-blur-md sm:right-3 sm:bottom-3 sm:gap-1">
              <button
                type="button"
                onClick={() => zoomOut(0.4)}
                title={t("map.zoomOut")}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50 sm:min-h-8 sm:min-w-8"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-10 text-center font-mono text-xs font-semibold text-gold-300">
                {scale.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => zoomIn(0.4)}
                title={t("map.zoomIn")}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50 sm:min-h-8 sm:min-w-8"
              >
                <Plus className="h-4 w-4" />
              </button>
              <div className="mx-0.5 h-4 w-px bg-snow-50/15" />
              <button
                type="button"
                onClick={() => resetTransform()}
                title={t("map.resetView")}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50 sm:min-h-8 sm:min-w-8"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              {enableFullscreen && (
                <>
                  <div className="mx-0.5 h-4 w-px bg-snow-50/15" />
                  <button
                    type="button"
                    onClick={isFullscreen ? exitFullscreen : enterFullscreen}
                    title={
                      isFullscreen
                        ? t("map.exitFullscreen")
                        : t("map.enterFullscreen")
                    }
                    aria-label={
                      isFullscreen
                        ? t("map.exitFullscreen")
                        : t("map.enterFullscreen")
                    }
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-gold-300 transition hover:bg-pine-800 hover:text-gold-300 sm:min-h-8 sm:min-w-8"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </TransformWrapper>

      {!isMapVisualReady && (
        <div className="absolute inset-0 z-[45] flex flex-col items-center justify-center gap-3 bg-pine-950 px-4 text-center">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-gold-400/25 border-t-gold-400" />
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
              <Snowflake className="h-5 w-5 animate-pulse" />
            </div>
          </div>
          <p className="font-display text-sm font-bold text-snow-50 sm:text-base">
            {t("map.preparing")}
          </p>
        </div>
      )}
    </div>
  );
}
