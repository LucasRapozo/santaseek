import { useEffect, useState } from "react";
import {
  FALLBACK_LIGHT_POINTS,
  type MapDefinition,
  type MapLightPoint,
} from "../data/maps";
import { isProceduralMapId } from "../utils/mapLayouts";
import {
  getCachedProceduralMap,
  renderProceduralMap,
  type ProceduralMapResult,
} from "../utils/mapRenderer";

const DEFAULT_MAP_SEED = 1;

export interface ResolvedProceduralMap {
  imageUrl: string;
  lightPoints: MapLightPoint[];
  isGenerating: boolean;
}

export function useProceduralMap(
  map: MapDefinition,
  mapSeed?: number
): ResolvedProceduralMap {
  const isProcedural = Boolean(map.procedural && isProceduralMapId(map.id));
  const effectiveSeed = mapSeed ?? DEFAULT_MAP_SEED;

  const [rendered, setRendered] = useState<ProceduralMapResult | null>(() => {
    if (!isProcedural || !isProceduralMapId(map.id)) return null;
    return getCachedProceduralMap(map.id, effectiveSeed);
  });

  useEffect(() => {
    if (!isProcedural || !isProceduralMapId(map.id)) {
      setRendered(null);
      return;
    }

    const cached = getCachedProceduralMap(map.id, effectiveSeed);
    if (cached) {
      setRendered(cached);
      return;
    }

    let cancelled = false;
    setRendered(null);

    renderProceduralMap(map.id, effectiveSeed)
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
  }, [isProcedural, map.id, effectiveSeed]);

  if (!isProcedural) {
    return {
      imageUrl: map.imageUrl,
      lightPoints: map.lightPoints ?? FALLBACK_LIGHT_POINTS,
      isGenerating: false,
    };
  }

  return {
    imageUrl: rendered?.objectUrl ?? map.imageUrl,
    lightPoints:
      rendered?.lightPoints ?? map.lightPoints ?? FALLBACK_LIGHT_POINTS,
    isGenerating: !rendered,
  };
}
