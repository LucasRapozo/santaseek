import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { Check, Crown, Minus, Plus, RotateCcw, X } from "lucide-react";
import { GAME_CONSTANTS } from "../../shared/types";
import type { MapDefinition } from "../data/maps";
import { getPropById } from "../data/props";
import type { SeekPingItem } from "../hooks/useRoomConnection";
import { useI18n } from "../i18n/I18nContext";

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
  placements: RenderPlacement[];
  pings?: SeekPingItem[];
  interactive?: boolean;
  disabledCursor?: boolean;
  onMapClick?: (x: number, y: number) => void;
}

const DRAG_THRESHOLD_PX = 6;

export function InteractiveMap({
  map,
  placements,
  pings = [],
  interactive = false,
  disabledCursor = false,
  onMapClick,
}: InteractiveMapProps) {
  const { locale, t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageWrapperRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);

  const activePointersRef = useRef<Set<number>>(new Set());
  const pointerDownRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: Math.round(800 / map.aspectRatio),
  });
  const [scale, setScale] = useState(1);

  const updateStageSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const availW = Math.max(240, el.clientWidth - 16);
    const availH = Math.max(180, el.clientHeight - 16);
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
  }, [map.aspectRatio]);

  useEffect(() => {
    updateStageSize();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      updateStageSize();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateStageSize]);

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
    activePointersRef.current.add(e.pointerId);
    if (activePointersRef.current.size > 1 || e.button !== 0) {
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

    if (!interactive || !onMapClick || !start) return;
    if (start.pointerId !== e.pointerId) return;
    if (activePointersRef.current.size > 0) return;

    const dist = Math.hypot(
      e.clientX - start.clientX,
      e.clientY - start.clientY
    );
    if (dist >= DRAG_THRESHOLD_PX) return;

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
    pointerDownRef.current = null;
  };

  const cursorClass = !interactive
    ? "cursor-grab active:cursor-grabbing"
    : disabledCursor
      ? "cursor-not-allowed"
      : "cursor-crosshair";

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-gold-400/20 bg-pine-950/90 shadow-inner"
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
        onTransformed={(_ref, state) => setScale(state.scale)}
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
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                style={{
                  width: stageSize.width,
                  height: stageSize.height,
                }}
                className={`relative inline-block select-none touch-none ${cursorClass}`}
              >
                <img
                  src={map.imageUrl}
                  alt={map.name[locale]}
                  draggable={false}
                  className="pointer-events-none block h-full w-full rounded-lg object-fill shadow-2xl"
                />

                {/* Prop Overlay Layer */}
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
                </div>
              </div>
            </TransformComponent>

            {/* Floating Map Zoom Controls */}
            <div className="absolute right-3 bottom-3 z-30 flex items-center gap-1 rounded-xl border border-snow-50/15 bg-pine-950/85 p-1 shadow-xl backdrop-blur-md">
              <button
                type="button"
                onClick={() => zoomOut(0.4)}
                title={t("map.zoomOut")}
                className="rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-11 text-center font-mono text-xs font-semibold text-gold-300">
                {scale.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => zoomIn(0.4)}
                title={t("map.zoomIn")}
                className="rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50"
              >
                <Plus className="h-4 w-4" />
              </button>
              <div className="mx-0.5 h-4 w-px bg-snow-50/15" />
              <button
                type="button"
                onClick={() => resetTransform()}
                title={t("map.resetView")}
                className="rounded-lg p-1.5 text-snow-50/80 transition hover:bg-pine-800 hover:text-snow-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </TransformWrapper>
    </div>
  );
}
