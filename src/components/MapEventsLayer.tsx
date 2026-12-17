import { useState } from "react";
import type { MapEventPayload } from "../../shared/types";
import { useI18n } from "../i18n/I18nContext";
import type { MapEventAnchors } from "../utils/mapLayouts";

interface MapEventsLayerProps {
  mapId: string;
  events: MapEventPayload[];
  anchors: MapEventAnchors;
}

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

export function MapEventsLayer({ mapId, events, anchors }: MapEventsLayerProps) {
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

          default:
            return null;
        }
      })}
    </div>
  );
}
