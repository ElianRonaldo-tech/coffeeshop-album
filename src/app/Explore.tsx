"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { shops, productById, shortDistrict, type Shop } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { fmt } from "@/lib/i18n";
import { APP_NAME } from "@/config/brand";
import { ShopLogo } from "@/components/Art";

const ShopMap = dynamic(() => import("@/components/ShopMap").then((m) => m.ShopMap), {
  ssr: false, loading: () => <div className="h-full w-full bg-night-2" />,
});

export function Explore() {
  const { t, tastings } = useApp();
  const [q, setQ] = useState("");
  const [goldOnly, setGoldOnly] = useState(false);
  const [sel, setSel] = useState<Shop | null>(null);

  const ownedByShop = useMemo(() => {
    const m = new Map<string, number>();
    tastings.forEach((tg) => { const p = productById.get(tg.product_id); if (p) m.set(p.shopId, (m.get(p.shopId) ?? 0) + 1); });
    return m;
  }, [tastings]);
  const visited = useMemo(() => new Set(ownedByShop.keys()), [ownedByShop]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return shops.filter((s) => !goldOnly || s.range === "gold").filter((s) => !n || s.name.toLowerCase().includes(n) || (s.district ?? "").toLowerCase().includes(n))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [q, goldOnly]);

  return (
    <div>
      <div className="relative h-[52dvh] min-h-[320px] overflow-hidden">
        <ShopMap selected={sel?.id ?? null} onSelect={setSel} visitedShopIds={visited} />
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-night via-night/70 to-transparent px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="font-mono text-[11px] tracking-[0.16em] text-leaf-soft">{APP_NAME.toUpperCase()} · {t.prototype}</div>
          <h1 className="font-display text-3xl font-bold">{t.exploreTitle}</h1>
          <p className="text-sm text-mute">{fmt(t.exploreSub, { n: shops.length })}</p>
        </div>
        {sel && (
          <div className="absolute inset-x-3 bottom-3 z-10">
            <div className="card-rare flex items-center gap-3 rounded-2xl p-3">
              <ShopLogo shop={sel} size={48} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-lg font-bold">{sel.name}</div>
                <div className="truncate text-xs text-mute">{shortDistrict(sel.district)} · {ownedByShop.get(sel.id) ?? 0} / {sel.productCount} {t.cards}</div>
              </div>
              <Link href={`/shop/${sel.slug}`} className="flex min-h-11 items-center rounded-full bg-leaf-soft px-4 text-sm font-semibold text-night">{t.seeShop}</Link>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3 px-4 pt-4">
        <label className="sr-only" htmlFor="shop-search">{t.searchShops}</label>
        <input id="shop-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchShops}
          className="min-h-12 rounded-2xl border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
        <div className="flex gap-2">
          <button onClick={() => setGoldOnly(!goldOnly)} aria-pressed={goldOnly}
            className={`min-h-10 rounded-full px-4 text-sm ${goldOnly ? "bg-gold font-semibold text-ink" : "border border-gold text-gold-ink"}`}>★ {t.goldShopsOnly}</button>
          <span className="self-center text-xs text-mute">{list.length} shops</span>
        </div>
        <ul className="flex flex-col gap-2">
          {list.map((s) => {
            const own = ownedByShop.get(s.id) ?? 0;
            return (
              <li key={s.id}>
                <Link href={`/shop/${s.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-night-2 p-3 active:bg-panel">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: own ? "#b25bd6" : s.range === "gold" ? "#c9a24a" : "#7b5cfa" }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-semibold">{s.name}{s.range === "gold" && <span className="text-xs text-gold" aria-label={t.shopGold}>★</span>}</div>
                    <div className="truncate text-xs text-mute">{shortDistrict(s.district)}</div>
                  </div>
                  <span className="font-mono text-xs text-mute">{own} / {s.productCount}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
