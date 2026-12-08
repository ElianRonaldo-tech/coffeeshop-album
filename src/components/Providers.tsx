"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { DICTS, type Dict, type Lang } from "@/lib/i18n";
import { supabase, type AlbumEntry, type Profile } from "@/lib/supabase";
import { registerUserDishes, type UserDishRow } from "@/lib/data";

type Ctx = {
  lang: Lang; setLang: (l: Lang) => void; t: Dict;
  session: Session | null; pseudo: string | null; profile: Profile | null; refreshProfile: () => Promise<void>; authReady: boolean;
  tastings: Map<string, AlbumEntry>; mealsCount: number; refreshTastings: () => Promise<void>;
  dishesVersion: number; refreshUserDishes: () => Promise<void>;
};
const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

function detectLang(): Lang {
  const saved = localStorage.getItem("lang") as Lang | null;
  if (saved && saved in DICTS) return saved;
  const nav = navigator.language.slice(0, 2);
  return nav === "en" || nav === "nl" ? nav : "fr";
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [tastings, setTastings] = useState<Map<string, AlbumEntry>>(new Map());
  const [mealsCount, setMealsCount] = useState(0);
  const [dishesVersion, setDishesVersion] = useState(0);

  useEffect(() => {
    const l = detectLang();
    setLangState(l);
    document.documentElement.lang = l;
  }, []);
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("lang", l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  const refreshTastings = useCallback(async () => {
    if (!supabase || !uid) { setTastings(new Map()); setMealsCount(0); return; }
    const [items, meals] = await Promise.all([
      supabase.from("meal_items").select("dish_id, rating, created_at").eq("user_id", uid),
      supabase.from("meals").select("id", { count: "exact", head: true }).eq("user_id", uid),
    ]);
    const m = new Map<string, AlbumEntry>();
    for (const r of (items.data ?? []) as { dish_id: string; rating: number | null; created_at: string }[]) {
      const e = m.get(r.dish_id);
      const rating = r.rating != null ? Number(r.rating) : null;
      if (!e) m.set(r.dish_id, { dish_id: r.dish_id, rating, times: 1, last: r.created_at });
      else { e.times++; if (rating != null && (e.rating == null || rating > e.rating)) e.rating = rating; if (r.created_at > e.last) e.last = r.created_at; }
    }
    setTastings(m); setMealsCount(meals.count ?? 0);
  }, [uid]);

  const refreshProfile = useCallback(async () => {
    if (!supabase || !uid) { setProfile(null); return; }
    const { data } = await supabase.from("profiles").select("*").eq("id", uid).single();
    setProfile((data as Profile) ?? null);
  }, [uid]);

  const refreshUserDishes = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("user_dishes").select("id, place_id, name, category, is_drink, price, status").neq("status", "rejected").limit(5000);
    registerUserDishes((data ?? []) as UserDishRow[]);
    setDishesVersion((v) => v + 1);
  }, []);

  useEffect(() => { refreshUserDishes(); }, [refreshUserDishes, uid]);
  useEffect(() => { refreshTastings(); refreshProfile(); }, [refreshTastings, refreshProfile]);

  const value = useMemo(
    () => ({ lang, setLang, t: DICTS[lang], session, pseudo: profile?.pseudo ?? null, profile, refreshProfile, authReady, tastings, mealsCount, refreshTastings, dishesVersion, refreshUserDishes }),
    [lang, setLang, session, profile, refreshProfile, authReady, tastings, mealsCount, refreshTastings, dishesVersion, refreshUserDishes]
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
