"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export type FriendFav = { place_id: string; friends: number; pseudos: string[] };

/** Restos mis en favoris par les gens que je suis. */
export function useFriendsFavorites(uid: string | null | undefined) {
  const [map, setMap] = useState<Map<string, FriendFav> | null>(null);
  useEffect(() => {
    if (!supabase || !uid) return;
    supabase.rpc("friends_favorites").then(({ data }) => setMap(new Map(((data as FriendFav[]) ?? []).map((f) => [f.place_id, f]))));
  }, [uid]);
  return uid ? map : null;
}

/** Mes favoris, avec un interrupteur. */
export function useMyFavorites(uid: string | null | undefined) {
  const [set, setSet] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!supabase || !uid) return;
    supabase.from("place_favorites").select("place_id").eq("user_id", uid).then(({ data }) => setSet(new Set((data ?? []).map((r) => r.place_id as string))));
  }, [uid]);
  async function toggle(placeId: string) {
    if (!supabase || !uid) return;
    const on = !set.has(placeId);
    setSet((s) => { const n = new Set(s); if (on) n.add(placeId); else n.delete(placeId); return n; });
    if (on) await supabase.from("place_favorites").insert({ user_id: uid, place_id: placeId });
    else await supabase.from("place_favorites").delete().eq("user_id", uid).eq("place_id", placeId);
  }
  return { favs: set, toggle };
}

export function HeartIcon({ on, size = 22 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={on ? "#e0453a" : "none"} stroke={on ? "#c22f25" : "currentColor"} strokeWidth="1.9" strokeLinejoin="round">
      <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
    </svg>
  );
}
