"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { dishById, usePlaces, byTier, tierOf, type Dish } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { MiniCard } from "@/components/GameCard";
import { fmt } from "@/lib/i18n";

export default function AlbumPage() {
  const { t, session, tastings, authReady, dishesVersion } = useApp();
  const data = usePlaces();
  const [mode, setMode] = useState<"place" | "rarity">("place");
  const mine = useMemo(() => [...tastings.values()].map((x) => dishById(x.dish_id)).filter(Boolean) as Dish[],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tastings, dishesVersion]);
  const placeIds = [...new Set(mine.map((d) => d.placeId))];
  const level = 1 + Math.floor(mine.length / 5);

  const groups: { key: string; title: string; items: Dish[] }[] = mode === "place"
    ? placeIds.map((id) => ({ key: id, title: data?.byId.get(id)?.n ?? "…", items: mine.filter((d) => d.placeId === id) }))
    : (["gold", "legendary", "rare", "common"] as const).map((r) => ({ key: r, title: r === "gold" ? t.gold : t[r], items: mine.filter((d) => tierOf(d) === r) })).filter((g) => g.items.length);

  return (
    <div className="flex flex-col gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">{t.albumTitle}</h1>
        {session && <span className="rounded-full border border-neon/50 px-2.5 py-1 text-xs text-neon-soft">{fmt(t.eaterLevel, { n: level })}</span>}
      </div>
      {!session && authReady ? (
        <Link href="/login?next=/album" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 text-center font-semibold text-night">{t.loginToAdd}</Link>
      ) : (
        <>
          <div className="text-sm">{fmt(t.albumStats, { cards: mine.length, places: placeIds.length })}</div>
          <div className="flex gap-2">
            {(["place", "rarity"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`min-h-9 rounded-full px-4 text-sm ${mode === m ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>
                {m === "place" ? t.byPlace : t.byRarity}</button>
            ))}
          </div>
          {mine.length === 0 && <p className="rounded-2xl border border-dashed border-line-2 p-6 text-center text-sm text-mute">{t.albumEmpty}</p>}
          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                {mode === "place" ? <Link href={`/resto?id=${encodeURIComponent(g.key)}`} className="font-display text-lg font-bold">{g.title} →</Link>
                  : <h2 className="font-display text-lg font-bold">{g.title}</h2>}
                <span className="font-mono text-xs text-mute">{g.items.length}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {g.items.sort(byTier).map((d) => <MiniCard key={d.id} d={d} place={data?.byId.get(d.placeId)} showPlace={mode === "rarity"} />)}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
