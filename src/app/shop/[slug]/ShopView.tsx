"use client";
import { useMemo, useState } from "react";
import { shopById, productsByShop, byTier, shortDistrict, CATEGORIES, type Category } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { MiniCard, catLabel } from "@/components/GameCard";
import { ShopLogo } from "@/components/Art";
import { BackLink } from "@/components/BackLink";
import { fmt } from "@/lib/i18n";

type Filter = "all" | "gold" | Category;

export function ShopView({ shopId }: { shopId: string }) {
  const { t, tastings } = useApp();
  const shop = shopById.get(shopId)!;
  const all = useMemo(() => productsByShop(shopId).sort(byTier), [shopId]);
  const [f, setF] = useState<Filter>("all");
  const owned = all.filter((p) => tastings.has(p.id)).length;
  const rel = shop.reliability === "A" ? t.reliabilityA : shop.reliability === "C" ? t.reliabilityC : t.reliabilityD;
  const cats = CATEGORIES.filter((c) => all.some((p) => p.category === c));
  const goldCount = all.filter((p) => p.gold).length;
  const filters: { key: Filter; label: string; n: number }[] = [
    { key: "all", label: t.all, n: all.length },
    ...(goldCount ? [{ key: "gold" as Filter, label: t.gold, n: goldCount }] : []),
    ...cats.map((c) => ({ key: c as Filter, label: catLabel(c, t), n: all.filter((p) => p.category === c).length })),
  ];
  const sections = f === "all"
    ? cats.map((c) => ({ key: c, title: catLabel(c, t), items: all.filter((p) => p.category === c) }))
    : [{ key: f, title: "", items: f === "gold" ? all.filter((p) => p.gold) : all.filter((p) => p.category === f) }];

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <header className="flex items-start gap-4">
        <ShopLogo shop={shop} size={76} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-bold leading-tight">{shop.name}</h1>
          <p className="text-sm text-mute">{shortDistrict(shop.district)}</p>
          {shop.formerName && <p className="text-xs text-mute">{fmt(t.formerly, { name: shop.formerName })}</p>}
          {shop.range === "gold" && <span className="mr-1.5 mt-2 inline-block rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold text-ink">★ {t.shopGold}</span>}
          <span className={`mt-2 inline-block rounded-full border px-2.5 py-1 text-[11px] ${shop.reliability === "A" ? "border-leaf/50 text-leaf-soft" : "border-line-2 text-mute"}`}>{rel}</span>
          {shop.menuDate && shop.reliability !== "D" && <p className="mt-1 text-[11px] text-mute">{fmt(t.menuFrom, { date: shop.menuDate })}</p>}
        </div>
      </header>

      {shop.range === "gold" && shop.medianWeed && <p className="-mt-2 text-xs text-gold-ink">{fmt(t.shopGoldHint, { p: shop.medianWeed })}</p>}
      {shop.status === "check" && <p className="rounded-2xl border border-dashed border-neon/50 p-3 text-sm text-neon-soft">{t.statusCheck}</p>}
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
        <div className="h-1.5 rounded-full bg-ink/10"><div className="h-1.5 rounded-full bg-gradient-to-r from-leaf to-neon" style={{ width: `${all.length ? Math.max(owned ? 4 : 0, (owned / all.length) * 100) : 0}%` }} /></div>
      </div>

      {all.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {filters.map((x) => (
            <button key={x.key} onClick={() => setF(x.key)} aria-pressed={f === x.key}
              className={`min-h-10 shrink-0 rounded-full px-4 text-sm ${f === x.key
                ? (x.key === "gold" ? "bg-gold font-semibold text-ink" : "bg-leaf-soft font-semibold text-night")
                : (x.key === "gold" ? "border border-gold text-gold-ink" : "border border-line-2 text-mute")}`}>
              {x.label} <span className="font-mono text-[11px] opacity-70">{x.n}</span>
            </button>
          ))}
        </div>
      )}
      {goldCount > 0 && f === "gold" && <p className="text-xs text-mute">{t.goldHint}</p>}
      {sections.map((s) => (
        <section key={s.key} className="flex flex-col gap-2.5">
          {s.title && <h2 className="flex items-baseline justify-between font-display text-lg font-bold">{s.title}<span className="font-mono text-xs font-normal text-mute">{s.items.length}</span></h2>}
          <div className="grid grid-cols-3 gap-2.5">{s.items.map((p) => <MiniCard key={p.id} p={p} />)}</div>
        </section>
      ))}
    </div>
  );
}
