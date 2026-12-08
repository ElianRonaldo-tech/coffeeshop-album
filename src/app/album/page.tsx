"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { productById, shopById, products, rarityRank, type Product } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { MiniCard } from "@/components/GameCard";
import { fmt } from "@/lib/i18n";
import { FREE_ALBUM_LIMIT } from "@/config/brand";

export default function AlbumPage() {
  const { t, session, tastings, authReady } = useApp();
  const [mode, setMode] = useState<"shop" | "rarity">("shop");
  const mine = useMemo(() => [...tastings.values()].map((x) => productById.get(x.product_id)).filter(Boolean) as Product[], [tastings]);
  const shopIds = [...new Set(mine.map((p) => p.shopId))];
  const level = 1 + Math.floor(mine.length / 5);

  const groups: { key: string; title: string; total: number; items: Product[] }[] = mode === "shop"
    ? shopIds.map((id) => ({ key: id, title: shopById.get(id)!.name, total: shopById.get(id)!.productCount, items: mine.filter((p) => p.shopId === id) }))
    : (["legendary", "rare", "common"] as const).map((r) => ({ key: r, title: t[r], total: products.filter((p) => p.rarity === r).length, items: mine.filter((p) => p.rarity === r) })).filter((g) => g.items.length);

  return (
    <div className="flex flex-col gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">{t.albumTitle}</h1>
        {session && <span className="rounded-full border border-neon/50 px-2.5 py-1 text-xs text-neon-soft">{fmt(t.explorerLevel, { n: level })}</span>}
      </div>
      {!session && authReady ? (
        <Link href="/login?next=/album" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 text-center font-semibold text-night">{t.loginToAdd}</Link>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm"><span>{fmt(t.albumStats, { cards: mine.length, shops: shopIds.length })}</span>
              <span className="font-mono text-mute">{mine.length} / {products.length}</span></div>
            <div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-gradient-to-r from-leaf to-neon" style={{ width: `${mine.length ? Math.max(3, (mine.length / products.length) * 100) : 0}%` }} /></div>
            <div className="text-xs text-dim">{fmt(t.freeLimit, { n: Math.min(mine.length, FREE_ALBUM_LIMIT), max: FREE_ALBUM_LIMIT })}</div>
          </div>
          <div className="flex gap-2">
            {(["shop", "rarity"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={`min-h-9 rounded-full px-4 text-sm ${mode === m ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-[#c9cfcb]"}`}>
                {m === "shop" ? t.bySort : t.byRarity}</button>
            ))}
          </div>
          {mine.length === 0 && <p className="rounded-2xl border border-dashed border-line-2 p-6 text-center text-sm text-mute">{t.albumEmpty}</p>}
          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-lg font-bold">{g.title}</h2>
                <span className="font-mono text-xs text-mute">{g.items.length} / {g.total}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {g.items.sort((a, b) => rarityRank[a.rarity] - rarityRank[b.rarity]).map((p) => <MiniCard key={p.id} p={p} showShop={mode === "rarity"} />)}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
