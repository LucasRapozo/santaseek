import { useEffect, useState } from "react";
import { GAME_CONSTANTS, type DecoyCountPerProp } from "../../shared/types";
import {
  FALLBACK_LIGHT_POINTS,
  type MapDefinition,
  type MapLightPoint,
} from "../data/maps";
import {
  EMPTY_MAP_EVENT_ANCHORS,
  isProceduralMapId,
  type MapEventAnchors,
} from "../utils/mapLayouts";
import {
  getCachedLobbyPreview,
  getCachedProceduralMap,
  makeProceduralMapKey,
  renderLobbyPreview,
  renderProceduralMap,
  type ProceduralMapResult,
} from "../utils/mapRenderer";

const DEFAULT_MAP_SEED = 1;

export interface ResolvedProceduralMap {
  imageUrl: string | null;
  lightPoints: MapLightPoint[];
  eventAnchors: MapEventAnchors;
  isReady: boolean;
  isGenerating: boolean;
}

export function useProceduralMap(
  map: MapDefinition,
  mapSeed?: number,
  decoyCountPerProp: DecoyCountPerProp = GAME_CONSTANTS.DEFAULT_DECOYS_PER_PROP
): ResolvedProceduralMap {
  const isProcedural = Boolean(map.procedural && isProceduralMapId(map.id));
  const effectiveSeed = mapSeed ?? DEFAULT_MAP_SEED;
  const expectedKey =
    isProcedural && isProceduralMapId(map.id)
      ? makeProceduralMapKey(map.id, effectiveSeed, decoyCountPerProp)
      : null;

  const [rendered, setRendered] = useState<ProceduralMapResult | null>(() => {
    if (!isProcedural || !isProceduralMapId(map.id)) return null;
    return getCachedProceduralMap(map.id, effectiveSeed, decoyCountPerProp);
  });

  useEffect(() => {
    if (!isProcedural || !isProceduralMapId(map.id)) {
      setRendered(null);
      return;
    }

    const cached = getCachedProceduralMap(
      map.id,
      effectiveSeed,
      decoyCountPerProp
    );
    if (cached) {
      setRendered(cached);
      return;
    }

    let cancelled = false;
    setRendered(null);

    renderProceduralMap(map.id, effectiveSeed, decoyCountPerProp)
      .then((res) => {
        if (!cancelled) {
          setRendered(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRendered(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isProcedural, map.id, effectiveSeed, decoyCountPerProp]);

  if (!isProcedural) {
    return {
      imageUrl: map.imageUrl,
      lightPoints: map.lightPoints ?? FALLBACK_LIGHT_POINTS,
      eventAnchors: EMPTY_MAP_EVENT_ANCHORS,
      isReady: true,
      isGenerating: false,
    };
  }

  const cachedNow = isProceduralMapId(map.id)
    ? getCachedProceduralMap(map.id, effectiveSeed, decoyCountPerProp)
    : null;
  const activeResult =
    cachedNow ?? (rendered && rendered.key === expectedKey ? rendered : null);

  return {
    imageUrl: activeResult?.objectUrl ?? null,
    lightPoints:
      activeResult?.lightPoints ?? map.lightPoints ?? FALLBACK_LIGHT_POINTS,
    eventAnchors: activeResult?.eventAnchors ?? EMPTY_MAP_EVENT_ANCHORS,
    isReady: activeResult !== null,
    isGenerating: activeResult === null,
  };
}

export function useLobbyMapPreviews(
  maps: MapDefinition[]
): Record<string, string> {
  const [previews, setPreviews] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const m of maps) {
      if (m.procedural && isProceduralMapId(m.id)) {
        const cached = getCachedLobbyPreview(m.id);
        if (cached) {
          initial[m.id] = cached;
        }
      }
    }
    return initial;
  });

  useEffect(() => {
    let cancelled = false;

    for (const m of maps) {
      if (!m.procedural || !isProceduralMapId(m.id)) continue;
      if (getCachedLobbyPreview(m.id)) continue;

      renderLobbyPreview(m.id)
        .then((url) => {
          if (!cancelled) {
            setPreviews((prev) =>
              prev[m.id] === url ? prev : { ...prev, [m.id]: url }
            );
          }
        })
        .catch(() => {
          // Keep static base thumbnail on failure.
        });
    }

    return () => {
      cancelled = true;
    };
  }, [maps]);

  return previews;
}
