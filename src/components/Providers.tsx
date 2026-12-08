"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { DICTS, type Dict, type Lang } from "@/lib/i18n";
import { supabase, type Tasting } from "@/lib/supabase";

type Ctx = {
  lang: Lang; setLang: (l: Lang) => void; t: Dict;
  session: Session | null; pseudo: string | null; authReady: boolean;
  tastings: Map<string, Tasting>; refreshTastings: () => Promise<void>;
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
  return nav === "fr" || nav === "nl" ? nav : "en";
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [session, setSession] = useState<Session | null>(null);
  const [pseudo, setPseudo] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [tastings, setTastings] = useState<Map<string, Tasting>>(new Map());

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
    if (!supabase || !uid) { setTastings(new Map()); return; }
    const { data } = await supabase.from("tastings").select("*").eq("user_id", uid);
    setTastings(new Map((data ?? []).map((r: Tasting) => [r.product_id, r])));
  }, [uid]);

  useEffect(() => {
    refreshTastings();
    if (!supabase || !uid) { setPseudo(null); return; }
    supabase.from("profiles").select("pseudo").eq("id", uid).single()
      .then(({ data }) => setPseudo(data?.pseudo ?? null));
  }, [uid, refreshTastings]);

  const value = useMemo(
    () => ({ lang, setLang, t: DICTS[lang], session, pseudo, authReady, tastings, refreshTastings }),
    [lang, setLang, session, pseudo, authReady, tastings, refreshTastings]
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
