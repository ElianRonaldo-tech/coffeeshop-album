"use client";
import { useMemo, useState } from "react";
import { shopById, productsByShop, categoryGroup, rarityRank, shortDistrict } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { MiniCard } from "@/components/GameCard";
import { Stamp } from "@/components/Art";
import { BackLink } from "@/components/BackLink";
import { fmt } from "@/lib/i18n";

type Filter = "all" | "weed" | "hash" | "other";

export function ShopView({ shopId }: { shopId: string }) {
  const { t, tastings } = useApp();
  const shop = shopById.get(shopId)!;
  const all = useMemo(() => productsByShop(shopId).sort((a, b) => rarityRank[a.rarity] - rarityRank[b.rarity] || a.name.localeCompare(b.name)), [shopId]);
  const [f, setF] = useState<Filter>("all");
  const list = all.filter((p) => f === "all" || categoryGroup(p.category) === f);
  const owned = all.filter((p) => tastings.has(p.id)).length;
  const rel = shop.reliability === "A" ? t.reliabilityA : shop.reliability === "C" ? t.reliabilityC : t.reliabilityD;
  const filters: Filter[] = ["all", "weed", "hash", "other"];

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <header className="flex items-start gap-4">
        <Stamp name={shop.name} rarity="rare" size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-bold leading-tight">{shop.name}</h1>
          <p className="text-sm text-mute">{shortDistrict(shop.district)}</p>
          <span className={`mt-2 inline-block rounded-full border px-2.5 py-1 text-[11px] ${shop.reliability === "A" ? "border-leaf/50 text-leaf-soft" : "border-line-2 text-mute"}`}>
            {rel}
          </span>
          {shop.menuDate && shop.reliability !== "D" && <p className="mt-1 text-[11px] text-dim">{fmt(t.menuFrom, { date: shop.menuDate })}</p>}
        </div>
      </header>

      <dl className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-night-2 p-4 text-sm">
        {shop.address && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.address}</dt><dd>
          <a className="text-leaf-soft underline-offset-2 hover:underline" target="_blank" rel="noreferrer"
            href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(shop.address)}`}>{shop.address}</a></dd></div>)}
        {shop.hours && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.hours}</dt><dd>{shop.hours.replace(/\(site.*\)/, "")}</dd></div>)}
        {shop.website && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.website}</dt><dd className="truncate">
          <a className="text-leaf-soft" target="_blank" rel="noreferrer" href={shop.website.startsWith("http") ? shop.website : `https://${shop.website}`}>{shop.website.replace(/^https?:\/\//, "")}</a></dd></div>)}
      </dl>

      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-sm"><span>{t.yourProgress}</span><span className="font-mono text-mute">{owned} / {all.length}</span></div>
        <div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-gradient-to-r from-leaf to-neon" style={{ width: `${all.length ? Math.max(owned ? 4 : 0, (owned / all.length) * 100) : 0}%` }} /></div>
      </div>

      {all.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {filters.map((x) => (
            <button key={x} onClick={() => setF(x)}
              className={`min-h-9 shrink-0 rounded-full px-4 text-sm ${f === x ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-[#c9cfcb]"}`}>{t[x]}</button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2.5">
        {list.map((p) => <MiniCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
