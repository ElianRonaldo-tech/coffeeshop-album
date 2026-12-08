"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePlaces, dishById, dishesForPlace, distanceKm, placeArea, type Place, type PlaceCat } from "@/lib/data";
import { useMyPosition } from "@/lib/geo";
import { useApp } from "@/components/Providers";
import { fmt } from "@/lib/i18n";
import { APP_NAME } from "@/config/brand";
import { PlaceStamp } from "@/components/Art";
import { catLabel } from "@/components/GameCard";

const PlaceMap = dynamic(() => import("@/components/PlaceMap").then((m) => m.PlaceMap), {
  ssr: false, loading: () => <div className="h-full w-full bg-night-2" />,
});

type Filter = "fast_food" | "restaurant" | "boulangerie" | "pop" | PlaceCat;
const QUICK: Filter[] = ["fast_food", "pop", "burger", "kebab", "tacos", "pizza", "friterie", "poulet", "sandwich", "asiatique", "oriental", "restaurant", "boulangerie"];
const LIST_MAX = 60;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function Explore() {
  const { t, tastings, dishesVersion } = useApp();
  const data = usePlaces();
  const { pos, state: geo, ask } = useMyPosition();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filter>("fast_food");
  const [selId, setSelId] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => { if (!localStorage.getItem("welcome-seen")) router.replace("/bienvenue"); }, [router]);

  const visited = useMemo(() => {
    const s = new Set<string>();
    tastings.forEach((tg) => { const d = dishById(tg.dish_id); if (d) s.add(d.placeId); });
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tastings, dishesVersion]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const n = norm(q.trim());
    return data.list.filter((p) =>
      (f === "fast_food" || f === "restaurant" || f === "boulangerie" ? p.s === f || (f === "boulangerie" && p.s === "glacier")
        : f === "pop" ? !!p.pop : p.c === f)
      && (!n || norm(`${p.n} ${p.v} ${p.q ?? ""} ${p.a ?? ""}`).includes(n)));
  }, [data, q, f]);

  const list = useMemo(() => {
    const arr = [...filtered];
    if (pos) arr.sort((a, b) => distanceKm(pos, a) - distanceKm(pos, b));
    else arr.sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0) || (a.v === "Lille" ? 0 : 1) - (b.v === "Lille" ? 0 : 1) || a.n.localeCompare(b.n));
    return arr.slice(0, LIST_MAX);
  }, [filtered, pos]);

  const sel: Place | null = (selId && data?.byId.get(selId)) || null;
  const chipLabel = (x: Filter) => x === "fast_food" ? t.fastFoods : x === "restaurant" ? t.restaurants : x === "boulangerie" ? t.bakeries : x === "pop" ? `★ ${t.popular}` : catLabel(x, t);

  return (
    <div>
      <div className="relative h-[50dvh] min-h-[320px] overflow-hidden">
        <PlaceMap places={filtered} selected={sel} onSelect={setSelId} visited={visited} me={pos} />
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-night via-night/70 to-transparent px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="font-mono text-[11px] tracking-[0.16em] text-leaf-soft">{APP_NAME.toUpperCase()} · {t.prototype}</div>
          <h1 className="font-display text-3xl font-bold">{t.exploreTitle}</h1>
          <p className="text-sm text-mute">{data ? fmt(t.exploreSub, { n: data.list.length.toLocaleString("fr-FR") }) : "…"}</p>
        </div>
        <button onClick={() => ask()} className="absolute right-3 top-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] z-10 flex min-h-10 items-center gap-1.5 rounded-full border border-line-2 bg-night-2/95 px-3 text-xs font-semibold shadow">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
          {geo === "asking" ? "…" : t.nearMe}
        </button>
        {sel && (
          <div className="absolute inset-x-3 bottom-3 z-10">
            <div className="card-rare flex items-center gap-3 rounded-2xl p-3">
              <PlaceStamp place={sel} size={48} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-lg font-bold">{sel.n}</div>
                <div className="truncate text-xs text-mute">{catLabel(sel.c, t)} · {placeArea(sel)}{pos ? ` · ${distanceKm(pos, sel).toFixed(1).replace(".", ",")} km` : ""}</div>
              </div>
              <Link href={`/resto?id=${encodeURIComponent(sel.id)}`} className="flex min-h-11 items-center rounded-full bg-leaf-soft px-4 text-sm font-semibold text-night">{t.seePlace}</Link>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3 px-4 pt-4">
        {(geo === "denied" || geo === "unavailable") && <p className="text-xs text-neon-soft">{t.geoDenied}</p>}
        <label className="sr-only" htmlFor="place-search">{t.searchPlaces}</label>
        <input id="place-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaces}
          className="min-h-12 rounded-2xl border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {QUICK.map((x) => (
            <button key={x} onClick={() => setF(x)} aria-pressed={f === x}
              className={`min-h-10 shrink-0 rounded-full px-4 text-sm ${f === x
                ? (x === "pop" ? "bg-gold font-semibold text-ink" : "bg-leaf-soft font-semibold text-night")
                : (x === "pop" ? "border border-gold text-gold-ink" : "border border-line-2 text-mute")}`}>{chipLabel(x)}</button>
          ))}
        </div>
        <span className="text-xs text-mute">{fmt(pos ? t.placesNear : t.placesCount, { n: filtered.length, shown: list.length })}</span>
        <ul className="flex flex-col gap-2">
          {list.map((p) => {
            const known = dishesForPlace(p).length;
            return (
              <li key={p.id}>
                <Link href={`/resto?id=${encodeURIComponent(p.id)}`} className="flex items-center gap-3 rounded-2xl border border-line bg-night-2 p-3 active:bg-panel">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: visited.has(p.id) ? "#f08a3c" : p.pop ? "#c9a24a" : "#e0453a" }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-semibold">{p.n}{p.pop && <span className="text-xs text-gold" aria-label={t.popular}>★</span>}</div>
                    <div className="truncate text-xs text-mute">{catLabel(p.c, t)} · {placeArea(p)}</div>
                  </div>
                  <span className="shrink-0 text-right font-mono text-xs text-mute">
                    {pos ? `${distanceKm(pos, p).toFixed(1).replace(".", ",")} km` : known ? fmt(t.nDishes, { n: known }) : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="pb-2 pt-4 text-center text-[11px] text-dim">{t.osmCredit}</p>
      </div>
    </div>
  );
}
