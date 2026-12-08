"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePlaces, allDishes, byTier, distanceKm, placeArea } from "@/lib/data";
import { useMyPosition } from "@/lib/geo";
import { useApp } from "@/components/Providers";
import { MiniCard, catLabel } from "@/components/GameCard";
import { fmt } from "@/lib/i18n";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function AddPage() {
  const { t } = useApp();
  const data = usePlaces();
  const { pos, state, ask } = useMyPosition();
  const [q, setQ] = useState("");
  const dishes = useMemo(() => (data ? allDishes(data.list) : []), [data]);
  const n = norm(q.trim());

  const near = useMemo(() => (data && pos ? [...data.list].sort((a, b) => distanceKm(pos, a) - distanceKm(pos, b)).slice(0, 8) : []), [data, pos]);
  const places = useMemo(() => (data && n.length >= 2 ? data.list.filter((p) => norm(`${p.n} ${p.v}`).includes(n)).slice(0, 8) : []), [data, n]);
  const found = useMemo(() => (n.length >= 2 ? dishes.filter((d) => norm(`${d.name} ${data?.byId.get(d.placeId)?.n ?? ""}`).includes(n)).sort(byTier).slice(0, 30) : []), [dishes, n, data]);

  const PlaceRow = ({ id }: { id: string }) => {
    const p = data!.byId.get(id)!;
    return (
      <Link href={`/repas?place=${encodeURIComponent(p.id)}`} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-night-2 p-3">
        <div className="min-w-0"><div className="truncate font-semibold">{p.n}</div><div className="truncate text-xs text-mute">{catLabel(p.c, t)} · {placeArea(p)}</div></div>
        {pos && <span className="shrink-0 font-mono text-xs text-mute">{Math.round(distanceKm(pos, p) * 1000)} m</span>}
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">{t.addTitle}</h1>
      <p className="text-sm text-mute">{t.addSub}</p>
      <button onClick={() => ask()} className="min-h-12 rounded-full bg-leaf-soft font-semibold text-night">{state === "asking" ? "…" : t.whereAmI}</button>
      {(state === "denied" || state === "unavailable") && <p className="text-xs text-neon-soft">{t.geoDenied}</p>}
      {near.length > 0 && (
        <section className="flex flex-col gap-2"><h2 className="font-display text-lg font-bold">{t.nearYou}</h2>{near.map((p) => <PlaceRow key={p.id} id={p.id} />)}</section>
      )}
      <label className="sr-only" htmlFor="dish-search">{t.searchDish}</label>
      <input id="dish-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchDish}
        className="min-h-12 rounded-2xl border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
      {n.length >= 2 && <div className="text-xs text-mute">{fmt(t.results, { n: places.length + found.length })}</div>}
      {places.length > 0 && <section className="flex flex-col gap-2"><h2 className="font-display text-lg font-bold">{t.placesTitle}</h2>{places.map((p) => <PlaceRow key={p.id} id={p.id} />)}</section>}
      {found.length > 0 && (
        <section className="flex flex-col gap-2"><h2 className="font-display text-lg font-bold">{t.dishesTitle}</h2>
          <div className="grid grid-cols-3 gap-2.5">{found.map((d) => <MiniCard key={d.id} d={d} place={data?.byId.get(d.placeId)} showPlace />)}</div>
        </section>
      )}
    </div>
  );
}
