"use client";
import Link from "next/link";
import { type Product, type Tier, shopById, cardNumber, priceLabel, shortDistrict, tierOf } from "@/lib/data";
import { useApp } from "./Providers";
import { SmokeLeaf, ShopLogo } from "./Art";
import type { Dict } from "@/lib/i18n";

const labelColor: Record<Tier, string> = { common: "text-mute", rare: "text-leaf-soft", legendary: "text-[#d9c8ff]", gold: "text-gold-ink" };
const barColor: Record<Tier, string> = {
  common: "bg-[#a89cb8]",
  rare: "bg-leaf",
  legendary: "bg-gradient-to-r from-[#9b83ff] to-[#e7c6ff]",
  gold: "bg-gradient-to-r from-[#c9a24a] to-[#8a6a1c]",
};
const trackColor: Record<Tier, string> = { common: "bg-ink/10", rare: "bg-ink/10", legendary: "bg-white/15", gold: "bg-[#7a5a12]/15" };

export const catLabel = (c: string, t: Dict) => t[`cat_${c}` as keyof Dict] ?? c;
export const tierLabel = (p: Product, t: Dict) => (p.gold ? `GOLD · ${t[p.rarity].toUpperCase()}` : t[p.rarity].toUpperCase());

function Bar({ label, value, max, text, tier }: { label: string; value: number | null; max: number; text: string; tier: Tier }) {
  const pct = value == null ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 text-mute">{label}</span>
      <div className={`h-1.5 flex-1 rounded-full ${trackColor[tier]}`}>
        <div className={`h-1.5 rounded-full ${barColor[tier]}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-9 text-right font-mono">{text}</span>
    </div>
  );
}

export function BigCard({ p }: { p: Product }) {
  const { t, tastings } = useApp();
  const shop = shopById.get(p.shopId)!;
  const mine = tastings.get(p.id);
  const tier = tierOf(p);
  return (
    <div className={`card-${tier} mx-auto flex w-full max-w-[320px] flex-col gap-3 rounded-[22px] p-4`}>
      <div className="flex items-center justify-between">
        <span className={`font-mono text-[11px] font-medium tracking-[0.12em] ${labelColor[tier]}`}>{tierLabel(p, t)} · {cardNumber(p)}</span>
        <span className="text-xs text-mute">{p.type ? t[p.type] : catLabel(p.category, t)}</span>
      </div>
      <div className="card-art relative flex h-48 items-center justify-center overflow-hidden rounded-2xl">
        <SmokeLeaf tier={tier} className="h-40 w-48" />
        <div className="absolute bottom-2.5 right-2.5"><ShopLogo shop={shop} tier={tier} /></div>
      </div>
      <div>
        <h1 className="font-display text-2xl font-bold leading-tight">{p.name}</h1>
        <p className="text-sm text-mute">@ {shop.name} · {shortDistrict(shop.district)}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Bar label={t.taste} value={mine?.taste ?? null} max={5} text={mine?.taste ? String(mine.taste) : "–"} tier={tier} />
        <Bar label={t.effect} value={mine?.effect ?? null} max={5} text={mine?.effect ? String(mine.effect) : "–"} tier={tier} />
        <Bar label={t.strength} value={p.thc} max={30} text={p.thc ? `${p.thc}%` : "–"} tier={tier} />
      </div>
      <div className="mt-1 flex justify-between gap-3 border-t border-current/15 pt-2.5 text-xs text-mute">
        <span className="line-clamp-1">{p.description ? `« ${p.description} »` : catLabel(p.category, t)}</span>
        <span className="shrink-0 font-mono">{priceLabel(p)}</span>
      </div>
    </div>
  );
}

export function MiniCard({ p, showShop = false }: { p: Product; showShop?: boolean }) {
  const { t, tastings } = useApp();
  const owned = tastings.has(p.id);
  const shop = shopById.get(p.shopId)!;
  const tier = tierOf(p);
  return (
    <Link href={`/card/${p.id}`}
      className={`card-${tier} ${owned ? "" : "card-locked"} flex min-h-[168px] flex-col gap-1.5 rounded-xl p-2.5 transition active:scale-[0.98]`}>
      <div className="flex items-center justify-between gap-1">
        <span className={`truncate font-mono text-[8px] font-medium tracking-widest ${labelColor[tier]}`}>{p.gold ? "GOLD" : t[p.rarity].toUpperCase()}</span>
        {owned && <span className={`text-[10px] ${labelColor[tier]}`} aria-label={t.inAlbum}>●</span>}
      </div>
      <div className="card-art flex flex-1 items-center justify-center rounded-lg">
        <SmokeLeaf tier={tier} className="h-14 w-16" />
      </div>
      <div className="line-clamp-2 font-display text-[13px] font-bold leading-tight">{p.name}</div>
      <div className="text-[10px] leading-tight text-mute">{showShop ? `@ ${shop.name}` : priceLabel(p)}</div>
    </Link>
  );
}
