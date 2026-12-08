"use client";
import { useMemo, useState } from "react";
import { products, shopById, rarityRank } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { MiniCard } from "@/components/GameCard";
import { fmt } from "@/lib/i18n";

export default function AddPage() {
  const { t } = useApp();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (n.length < 2) return [];
    return products.filter((p) => p.name.toLowerCase().includes(n) || p.strain.toLowerCase().includes(n) || shopById.get(p.shopId)!.name.toLowerCase().includes(n))
      .sort((a, b) => rarityRank[a.rarity] - rarityRank[b.rarity]).slice(0, 60);
  }, [q]);
  return (
    <div className="flex flex-col gap-4 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">{t.addTitle}</h1>
      <p className="text-sm text-mute">{t.addSub}</p>
      <label className="sr-only" htmlFor="strain-search">{t.searchStrain}</label>
      <input id="strain-search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchStrain}
        className="min-h-12 rounded-2xl border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
      {q.trim().length >= 2 && <div className="text-xs text-mute">{fmt(t.results, { n: list.length })}</div>}
      <div className="grid grid-cols-3 gap-2.5">{list.map((p) => <MiniCard key={p.id} p={p} showShop />)}</div>
    </div>
  );
}
