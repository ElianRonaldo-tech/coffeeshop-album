"use client";
import { useMemo } from "react";
import { useApp } from "./Providers";
import { dishById, type Dish } from "@/lib/data";
import { earned } from "@/lib/trophies";

/** Résumé de mon album : plats, restos, trophées, meilleur plat. */
export function useAlbumStats() {
  const { tastings, dishesVersion } = useApp();
  return useMemo(() => {
    const entries = [...tastings.values()];
    const dishes = entries.map((e) => dishById(e.dish_id)).filter(Boolean) as Dish[];
    const places = new Set(dishes.map((d) => d.placeId)).size;
    const bestEntry = entries.filter((e) => e.rating != null && dishById(e.dish_id))
      .sort((a, b) => (b.rating! - a.rating!) || b.last.localeCompare(a.last))[0];
    return { dishes, places, trophies: earned(dishes, places), best: bestEntry ? { dish: dishById(bestEntry.dish_id)!, rating: bestEntry.rating! } : null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tastings, dishesVersion]);
}
