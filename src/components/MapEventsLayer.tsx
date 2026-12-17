import { useState, type CSSProperties } from "react";
import type { MapEventPayload } from "../../shared/types";
import type { MapLightPoint } from "../data/maps";
import { useI18n } from "../i18n/I18nContext";
import { mulberry32, type MapEventAnchors } from "../utils/mapLayouts";

interface MapEventsLayerProps {
  mapId: string;
  events: MapEventPayload[];
  anchors: MapEventAnchors;
  lightPoints: MapLightPoint[];
}

const FIREWORK_PALETTE = [
  "#ff3b5c",
  "#fde047",
  "#34d399",
  "#38bdf8",
  "#e879f9",
] as const;

const SHOOTING_STAR_PALETTE = [
  "#fde047",
  "#38bdf8",
  "#34d399",
  "#f472b6",
] as const;

const GLOWING_EYES_PALETTE = [
  "#fef08a",
  "#fde047",
  "#4ade80",
  "#38bdf8",
  "#fb923c",
] as const;

const FIREFLY_PALETTE = [
  "#fde047",
  "#a3e635",
  "#38bdf8",
  "#fb7185",
] as const;

const FALLBACK_PARTY_LIGHTS: MapLightPoint[] = [
  { x: 0.16, y: 0.34, color: "#fde047", radius: 1.4 },
  { x: 0.32, y: 0.48, color: "#ef4444", radius: 1.4 },
  { x: 0.5, y: 0.28, color: "#38bdf8", radius: 1.4 },
  { x: 0.68, y: 0.46, color: "#22c55e", radius: 1.4 },
  { x: 0.84, y: 0.36, color: "#c084fc", radius: 1.4 },
  { x: 0.24, y: 0.72, color: "#fde047", radius: 1.4 },
  { x: 0.52, y: 0.68, color: "#ef4444", radius: 1.4 },
  { x: 0.78, y: 0.74, color: "#38bdf8", radius: 1.4 },
];

const DECOY_SPEECHES = {
  pt: [
    "É pavê ou pacumê?",
    "Quem botou uva passa?!",
    "Cadê o chester?",
    "Já pode abrir presente?",
    "Tô congelando aqui...",
  ],
  en: [
    "Is it Christmas yet?",
    "Who ate the cookies?!",
    "Freezing out here...",
    "Don't click me!",
    "Pass the eggnog!",
  ],
} as const;

function GrinchSpriteImg({ className }: { className: string }) {
  const [src, setSrc] = useState("/events/grinch.webp");
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => {
        if (src !== "/events/grinch-alt.webp") {
          setSrc("/events/grinch-alt.webp");
        }
      }}
      className={className}
    />
  );
}

export function MapEventsLayer({
  mapId,
  events,
  anchors,
  lightPoints,
}: MapEventsLayerProps) {
  const { locale } = useI18n();
  if (events.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-[28] overflow-hidden"
    >
      {events.map((event) => {
        switch (event.kind) {
          case "santa_sleigh": {
            const topPct = 9 + (event.variantIndex % 4);
            return (
              <div
                key={event.id}
                style={{ top: `${topPct}%`, width: "14%", aspectRatio: "2.25 / 1" }}
                className="event-sleigh-fly pointer-events-none select-none absolute"
              >
                <span className="absolute top-[42%] -left-5 h-1.5 w-1.5 rounded-full bg-gold-300/80 shadow-[0_0_8px_rgba(253,224,71,0.95)]" />
                <span className="absolute top-[56%] -left-9 h-1 w-1 rounded-full bg-amber-200/75 shadow-[0_0_6px_rgba(253,224,71,0.9)]" />
                <span className="absolute top-[30%] -left-3 h-1 w-1 rounded-full bg-white/80" />
                <img
                  src="/events/santa-sleigh.webp"
                  alt=""
                  draggable={false}
                  className="pointer-events-none select-none h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
                />
              </div>
            );
          }

          case "holiday_truck": {
            const topPct = 23.5 + (event.variantIndex % 2) * 1.2;
            return (
              <div
                key={event.id}
                style={{ top: `${topPct}%`, width: "11.5%", aspectRatio: "1.99 / 1" }}
                className="event-truck-cruise pointer-events-none select-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <img
                  src="/events/holiday-truck.webp"
                  alt=""
                  draggable={false}
                  className="pointer-events-none select-none h-full w-full object-contain drop-shadow-[0_0_12px_rgba(253,224,71,0.5)]"
                />
              </div>
            );
          }

          case "santa_chimney": {
            const runLeft = event.seed % 2 === 1;
            return (
              <div key={event.id} className="pointer-events-none select-none absolute inset-0">
                {/* Dark overlay extinguishing fireplace glow during Santa drop */}
                <div
                  style={{
                    left: "50%",
                    top: "21.8%",
                    width: "6.4%",
                    height: "9.2%",
                    transform: "translate(-50%, -50%)",
                    borderRadius: "48% 48% 12% 12%",
                    background:
                      "radial-gradient(circle, rgba(20, 18, 22, 0.96) 0%, rgba(36, 32, 36, 0.92) 70%, rgba(28, 25, 28, 0) 100%)",
                  }}
                  className="event-chimney-fire-out pointer-events-none select-none absolute"
                />

                {/* Bursting soot & smoke puffs */}
                {[
                  { x: 49, y: 24, size: "4.2%", delay: "0.05s" },
                  { x: 51, y: 23, size: "5.2%", delay: "0.18s" },
                  { x: 48.5, y: 22, size: "4.8%", delay: "0.32s" },
                  { x: 51.5, y: 25, size: "3.8%", delay: "0.45s" },
                ].map((puff, idx) => (
                  <div
                    key={idx}
                    style={{
                      left: `${puff.x}%`,
                      top: `${puff.y}%`,
                      width: puff.size,
                      aspectRatio: "1 / 1",
                      animationDelay: puff.delay,
                      background:
                        "radial-gradient(circle, rgba(148, 163, 184, 0.88) 0%, rgba(71, 85, 105, 0.65) 55%, transparent 100%)",
                    }}
                    className="event-smoke-burst pointer-events-none select-none absolute rounded-full"
                  />
                ))}

                {/* Sooty Santa dashing out of the fireplace (cropped cleanly away from left reindeer edge) */}
                <div
                  style={{
                    width: "8.2%",
                    aspectRatio: "1.12 / 1",
                    animationDelay: "0.85s",
                  }}
                  className={`${
                    runLeft ? "event-santa-run-left" : "event-santa-run-right"
                  } pointer-events-none select-none absolute overflow-hidden opacity-0`}
                >
                  <img
                    src="/events/santa-soot-run.webp"
                    alt=""
                    draggable={false}
                    style={{
                      width: "168%",
                      height: "100%",
                      maxWidth: "none",
                      marginLeft: "-68%",
                    }}
                    className="pointer-events-none select-none object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                  />
                </div>
              </div>
            );
          }

          case "frozen_mariah":
          case "frozen_teteu": {
            const spot =
              mapId === "christmas-village"
                ? anchors.iceRinkCenter ?? { x: 0.5, y: 0.62 }
                : anchors.trackSideSpots.length > 0
                  ? anchors.trackSideSpots[
                      event.variantIndex % anchors.trackSideSpots.length
                    ]
                  : { x: 0.5, y: 0.62 };
            const isMariah = event.kind === "frozen_mariah";

            return (
              <div
                key={event.id}
                style={{
                  left: `${spot.x * 100}%`,
                  top: `${spot.y * 100}%`,
                  width: "9.5%",
                  aspectRatio: "1 / 1",
                }}
                className="event-ice-shiver pointer-events-none select-none absolute"
              >
                {/* Floating muffled musical notes */}
                <span
                  style={{ left: "32%", top: "-10%", animationDelay: "0.1s" }}
                  className="event-note-float absolute text-xs font-black text-sky-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] sm:text-sm"
                >
                  ♪
                </span>
                <span
                  style={{ left: "68%", top: "-14%", animationDelay: "0.55s" }}
                  className="event-note-float absolute text-sm font-black text-cyan-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] sm:text-base"
                >
                  ♫
                </span>

                <div className="relative h-full w-full overflow-hidden rounded-xl">
                  {/* Back ice block */}
                  <img
                    src="/events/ice-block.webp"
                    alt=""
                    draggable={false}
                    className="pointer-events-none select-none absolute inset-0 h-full w-full object-contain opacity-90"
                  />

                  {/* Frozen meme portrait nested inside the ice cube */}
                  <div className="absolute inset-[13%] flex items-center justify-center overflow-hidden rounded-lg">
                    <img
                      src={isMariah ? "/events/mariah.webp" : "/events/mc-teteu.webp"}
                      alt=""
                      draggable={false}
                      className={`pointer-events-none select-none object-contain brightness-105 saturate-75 drop-shadow-[0_0_8px_rgba(186,230,253,0.75)] ${
                        isMariah ? "h-full w-auto" : "h-full w-full"
                      }`}
                    />
                  </div>

                  {/* Translucent front frost layer */}
                  <img
                    src="/events/ice-block.webp"
                    alt=""
                    draggable={false}
                    className="pointer-events-none select-none absolute inset-0 h-full w-full object-contain opacity-60 mix-blend-screen"
                  />
                </div>
              </div>
            );
          }

          case "polar_bear": {
            const spot =
              anchors.polarBearSpots.length > 0
                ? anchors.polarBearSpots[
                    event.variantIndex % anchors.polarBearSpots.length
                  ]
                : { x: 0.16, y: 0.64 };

            return (
              <div
                key={event.id}
                style={{
                  left: `${spot.x * 100}%`,
                  top: `${spot.y * 100}%`,
                  width: "7.2%",
                  aspectRatio: "1.02 / 1",
                }}
                className="event-bear-wave pointer-events-none select-none absolute overflow-hidden"
              >
                <img
                  src="/events/polar-bear.webp"
                  alt=""
                  draggable={false}
                  style={{
                    width: "180%",
                    height: "100%",
                    maxWidth: "none",
                    marginLeft: "-80%",
                  }}
                  className="pointer-events-none select-none object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]"
                />
              </div>
            );
          }

          case "home_alone": {
            const spot =
              anchors.chaletWindows.length > 0
                ? anchors.chaletWindows[
                    event.variantIndex % anchors.chaletWindows.length
                  ]
                : { x: 0.25, y: 0.5 };

            return (
              <div
                key={event.id}
                style={{
                  left: `${spot.x * 100}%`,
                  top: `${spot.y * 100}%`,
                  width: "4.8%",
                  aspectRatio: "0.86 / 1",
                }}
                className="event-home-alone-shake pointer-events-none select-none absolute overflow-hidden rounded-t-md border-2 border-amber-950/90 bg-amber-300/85 shadow-[0_0_16px_rgba(253,224,71,0.8)]"
              >
                <img
                  src="/events/home-alone-kid.webp"
                  alt=""
                  draggable={false}
                  className="pointer-events-none select-none h-full w-full object-cover object-top"
                />
              </div>
            );
          }

          case "grinch_steal": {
            const fromLeft = event.seed % 2 === 0;
            const topPct = 58 + (event.variantIndex % 3) * 8;
            return (
              <div
                key={event.id}
                style={{
                  top: `${topPct}%`,
                  width: "10.5%",
                  aspectRatio: "1.5 / 1",
                }}
                className={`${
                  fromLeft ? "event-grinch-left" : "event-grinch-right"
                } pointer-events-none select-none absolute`}
              >
                <GrinchSpriteImg className="pointer-events-none select-none h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]" />
              </div>
            );
          }

          case "train_steam": {
            const chimney = anchors.locomotiveChimney;
            if (!chimney) return null;
            return (
              <div
                key={event.id}
                style={{
                  left: `${chimney.x * 100}%`,
                  top: `${chimney.y * 100}%`,
                  width: "4.5%",
                  aspectRatio: "1 / 1",
                }}
                className="pointer-events-none select-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                {[0, 0.5, 1.0, 1.5, 2.0, 2.5].map((delay, idx) => (
                  <div
                    key={idx}
                    style={{
                      left: "50%",
                      top: "50%",
                      animationDelay: `${delay}s`,
                      background:
                        "radial-gradient(circle, rgba(248, 250, 252, 0.95) 0%, rgba(226, 232, 240, 0.72) 55%, transparent 100%)",
                    }}
                    className="event-train-puff pointer-events-none select-none absolute h-full w-full rounded-full opacity-0"
                  />
                ))}
              </div>
            );
          }

          case "decoy_speech": {
            if (anchors.decoySpots.length === 0) return null;
            const decoy =
              anchors.decoySpots[event.variantIndex % anchors.decoySpots.length];
            const lines = DECOY_SPEECHES[locale];
            const line = lines[event.variantIndex % lines.length];
            const safeX = Math.min(88, Math.max(12, decoy.x * 100));
            const safeY = Math.max(8, (decoy.y - 0.032) * 100);

            return (
              <div
                key={event.id}
                style={{
                  left: `${safeX}%`,
                  top: `${safeY}%`,
                }}
                className="event-speech-pop pointer-events-none select-none absolute"
              >
                <div className="relative rounded-xl border border-pine-950/90 bg-snow-50 px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap text-pine-950 shadow-lg sm:text-xs">
                  {line}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-pine-950/90 bg-snow-50"
                  />
                </div>
              </div>
            );
          }

          case "blackout_fireworks": {
            const rng = mulberry32(event.seed);
            const burstCount = 2 + (event.seed % 2);
            const sectorStarts = [0.16, 0.42, 0.66];
            const bursts = Array.from({ length: burstCount }, (_, bIdx) => {
              const bx = sectorStarts[bIdx % sectorStarts.length] + rng() * 0.16;
              const by = 0.15 + rng() * 0.36;
              const primary =
                FIREWORK_PALETTE[
                  Math.floor(rng() * FIREWORK_PALETTE.length)
                ];
              const secondary =
                FIREWORK_PALETTE[
                  (FIREWORK_PALETTE.indexOf(primary) + 1 + Math.floor(rng() * 3)) %
                    FIREWORK_PALETTE.length
                ];
              const delaySec = bIdx * 0.78;
              const sparks = Array.from({ length: 12 }, (_, sIdx) => {
                const angle = (sIdx / 12) * Math.PI * 2 + (rng() - 0.5) * 0.25;
                const dist = 32 + rng() * 28;
                return {
                  dx: `${Math.round(Math.cos(angle) * dist)}px`,
                  dy: `${Math.round(Math.sin(angle) * dist)}px`,
                  color: sIdx % 2 === 0 ? primary : secondary,
                };
              });
              return { bx, by, primary, secondary, delaySec, sparks };
            });

            return (
              <div
                key={event.id}
                className="pointer-events-none select-none absolute inset-0"
              >
                {bursts.map((burst, bIdx) => (
                  <div
                    key={bIdx}
                    style={{
                      left: `${burst.bx * 100}%`,
                      top: `${burst.by * 100}%`,
                    }}
                    className="pointer-events-none select-none absolute"
                  >
                    {/* Brief ~0.28s luminous micro-flash around each burst */}
                    <div
                      style={{
                        width: "160px",
                        height: "160px",
                        animationDelay: `${burst.delaySec + 0.16}s`,
                        background: `radial-gradient(circle, ${burst.primary}aa 0%, ${burst.secondary}44 45%, transparent 72%)`,
                      }}
                      className="event-fw-flash pointer-events-none select-none absolute rounded-full"
                    />
                    {burst.sparks.map((spark, sIdx) => (
                      <span
                        key={sIdx}
                        style={
                          {
                            backgroundColor: spark.color,
                            boxShadow: `0 0 8px 2px ${spark.color}`,
                            animationDelay: `${burst.delaySec + 0.18}s`,
                            "--fw-dx": spark.dx,
                            "--fw-dy": spark.dy,
                          } as CSSProperties
                        }
                        className="event-fw-spark pointer-events-none select-none absolute h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2"
                      />
                    ))}
                  </div>
                ))}
              </div>
            );
          }

          case "blackout_lights_party": {
            const points =
              lightPoints.length > 0 ? lightPoints : FALLBACK_PARTY_LIGHTS;

            return (
              <div
                key={event.id}
                className="event-party-envelope pointer-events-none select-none absolute inset-0"
              >
                {points.map((lp, idx) => {
                  const sizePct = Math.max(2.1, (lp.radius ?? 1.25) * 2.15);
                  const phaseDelay = `-${(idx % 5) * 0.21}s`;
                  return (
                    <span
                      key={`${lp.x}-${lp.y}-${idx}`}
                      style={{
                        left: `${lp.x * 100}%`,
                        top: `${lp.y * 100}%`,
                        width: `${sizePct}%`,
                        aspectRatio: "1 / 1",
                        transform: "translate(-50%, -50%)",
                      }}
                      className="pointer-events-none select-none absolute flex items-center justify-center"
                    >
                      <span
                        style={{ animationDelay: phaseDelay }}
                        className="event-lights-party-neon pointer-events-none select-none block h-[42%] w-[42%] rounded-full"
                      />
                    </span>
                  );
                })}
              </div>
            );
          }

          case "blackout_shooting_stars": {
            const rng = mulberry32(event.seed);
            const starCount = 3 + (event.seed % 2);
            const stars = Array.from({ length: starCount }, (_, idx) => {
              const fromLeft = idx % 2 === 0;
              const startX = fromLeft
                ? 0.08 + rng() * 0.38
                : 0.54 + rng() * 0.36;
              const startY = 0.05 + rng() * 0.16;
              const angleDeg = fromLeft
                ? 18 + rng() * 14
                : 148 + rng() * 14;
              const rad = (angleDeg * Math.PI) / 180;
              const travel = 175 + rng() * 75;
              const color =
                SHOOTING_STAR_PALETTE[idx % SHOOTING_STAR_PALETTE.length];
              return {
                startX,
                startY,
                dx: `${Math.round(Math.cos(rad) * travel)}px`,
                dy: `${Math.round(Math.sin(rad) * travel)}px`,
                angle: `${Math.round(angleDeg)}deg`,
                color,
                delaySec: idx * 0.65,
              };
            });

            return (
              <div
                key={event.id}
                className="pointer-events-none select-none absolute inset-0"
              >
                {stars.map((star, idx) => (
                  <div
                    key={idx}
                    style={
                      {
                        left: `${star.startX * 100}%`,
                        top: `${star.startY * 100}%`,
                        width: "8.5%",
                        height: "3px",
                        animationDelay: `${star.delaySec}s`,
                        "--star-dx": star.dx,
                        "--star-dy": star.dy,
                        "--star-angle": star.angle,
                      } as CSSProperties
                    }
                    className="event-shooting-star pointer-events-none select-none absolute flex items-center"
                  >
                    <div
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${star.color} 72%, #ffffff 100%)`,
                        filter: `drop-shadow(0 0 8px ${star.color})`,
                      }}
                      className="h-full w-full rounded-full"
                    />
                    <span
                      style={{
                        boxShadow: `0 0 10px 3px ${star.color}`,
                      }}
                      className="-ml-1 h-2 w-2 shrink-0 rounded-full bg-white"
                    />
                  </div>
                ))}
              </div>
            );
          }

          case "blackout_glowing_eyes": {
            // Strictly read from generated map decoys — never player placements
            if (anchors.decoySpots.length === 0) return null;
            const rng = mulberry32(event.seed);
            const targetCount = Math.min(
              anchors.decoySpots.length,
              3 + (event.seed % 2)
            );
            const chosenIndices = new Set<number>();
            let safety = 0;
            while (chosenIndices.size < targetCount && safety < 40) {
              safety += 1;
              chosenIndices.add(Math.floor(rng() * anchors.decoySpots.length));
            }
            const eyePairs = Array.from(chosenIndices).map((spotIdx, i) => {
              const spot = anchors.decoySpots[spotIdx];
              const color =
                GLOWING_EYES_PALETTE[
                  (event.variantIndex + i) % GLOWING_EYES_PALETTE.length
                ];
              return { spot, color, delaySec: i * 0.14 };
            });

            return (
              <div
                key={event.id}
                className="pointer-events-none select-none absolute inset-0"
              >
                {eyePairs.map((pair, idx) => (
                  <div
                    key={idx}
                    style={{
                      left: `${pair.spot.x * 100}%`,
                      top: `${Math.max(4, (pair.spot.y - 0.005) * 100)}%`,
                    }}
                    className="event-glowing-eyes-fade pointer-events-none select-none absolute"
                  >
                    <div
                      style={{ animationDelay: `${pair.delaySec}s` }}
                      className="event-glowing-eyes-blink pointer-events-none select-none flex items-center gap-[3px]"
                    >
                      <span
                        style={{
                          backgroundColor: pair.color,
                          boxShadow: `0 0 8px 2px ${pair.color}`,
                        }}
                        className="h-[5px] w-[5px] rounded-full sm:h-[6px] sm:w-[6px]"
                      />
                      <span
                        style={{
                          backgroundColor: pair.color,
                          boxShadow: `0 0 8px 2px ${pair.color}`,
                        }}
                        className="h-[5px] w-[5px] rounded-full sm:h-[6px] sm:w-[6px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            );
          }

          case "blackout_fireflies": {
            const rng = mulberry32(event.seed);
            const fireflies = Array.from({ length: 16 }, (_, idx) => {
              const x = 0.06 + rng() * 0.88;
              const y = 0.16 + rng() * 0.76;
              const color = FIREFLY_PALETTE[idx % FIREFLY_PALETTE.length];
              const drift = () => `${Math.round((rng() - 0.5) * 68)}px`;
              return {
                x,
                y,
                color,
                delaySec: rng() * 0.45,
                pulseDelaySec: rng() * 1.1,
                x1: drift(),
                y1: drift(),
                x2: drift(),
                y2: drift(),
                x3: drift(),
                y3: drift(),
              };
            });

            return (
              <div
                key={event.id}
                className="pointer-events-none select-none absolute inset-0"
              >
                {fireflies.map((ff, idx) => (
                  <div
                    key={idx}
                    style={
                      {
                        left: `${ff.x * 100}%`,
                        top: `${ff.y * 100}%`,
                        animationDelay: `${ff.delaySec}s`,
                        "--ff-x1": ff.x1,
                        "--ff-y1": ff.y1,
                        "--ff-x2": ff.x2,
                        "--ff-y2": ff.y2,
                        "--ff-x3": ff.x3,
                        "--ff-y3": ff.y3,
                      } as CSSProperties
                    }
                    className="event-firefly-drift pointer-events-none select-none absolute"
                  >
                    <span
                      style={{ animationDelay: `${ff.pulseDelaySec}s` }}
                      className="event-firefly-pulse pointer-events-none select-none relative flex items-center justify-center"
                    >
                      <span
                        style={{
                          background: `radial-gradient(circle, ${ff.color}aa 0%, transparent 72%)`,
                        }}
                        className="absolute h-5 w-5 rounded-full"
                      />
                      <span
                        style={{
                          backgroundColor: ff.color,
                          boxShadow: `0 0 8px 2px ${ff.color}`,
                        }}
                        className="relative h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2"
                      />
                    </span>
                  </div>
                ))}
              </div>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
