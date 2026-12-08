"use client";
import Link from "next/link";
import { type Product, shopById, cardNumber, priceLabel, shortDistrict } from "@/lib/data";
import { useApp } from "./Providers";
import { SmokeLeaf, Stamp } from "./Art";
import type { Dict } from "@/lib/i18n";

const catLabel = (c: string, t: Dict) => (c === "weed" ? t.weed : c === "hash" ? t.hash : c === "rosin" ? "Rosin" : c === "preroll" ? "Pre-roll" : c === "edible" ? "Edible" : t.other);

const labelColor = { common: "text-mute", rare: "text-leaf-soft", legendary: "text-neon-soft" } as const;
const barColor = {
  common: "bg-[#b9c4bf]",
  rare: "bg-leaf shadow-[0_0_8px_rgba(110,224,160,0.6)]",
  legendary: "bg-gradient-to-r from-leaf to-neon shadow-[0_0_8px_rgba(255,140,196,0.6)]",
} as const;

function Bar({ label, value, max, text, rarity }: { label: string; value: number | null; max: number; text: string; rarity: Product["rarity"] }) {
  const pct = value == null ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 text-mute">{label}</span>
      <div className="h-1.5 flex-1 rounded-full bg-white/10">
        <div className={`h-1.5 rounded-full ${barColor[rarity]}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-9 text-right font-mono">{text}</span>
    </div>
  );
}

export function BigCard({ p }: { p: Product }) {
  const { t, tastings } = useApp();
  const shop = shopById.get(p.shopId)!;
  const mine = tastings.get(p.id);
  return (
    <div className={`card-${p.rarity} mx-auto flex w-full max-w-[320px] flex-col gap-3 rounded-[22px] p-4`}>
      <div className="flex items-center justify-between">
        <span className={`font-mono text-[11px] tracking-[0.12em] ${labelColor[p.rarity]}`}>
          {t[p.rarity].toUpperCase()} · {cardNumber(p)}
        </span>
        <span className="text-xs text-mute">{p.type ? t[p.type] : catLabel(p.category, t)}</span>
      </div>
      <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-2xl bg-black/25">
        <SmokeLeaf rarity={p.rarity} className="h-40 w-48" />
        <div className="absolute bottom-2.5 right-2.5"><Stamp name={shop.name} rarity={p.rarity} /></div>
      </div>
      <div>
        <h1 className="font-display text-2xl font-bold leading-tight">{p.name}</h1>
        <p className="text-sm text-mute">@ {shop.name} · {shortDistrict(shop.district)}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Bar label={t.taste} value={mine?.taste ?? null} max={5} text={mine?.taste ? String(mine.taste) : "–"} rarity={p.rarity} />
        <Bar label={t.effect} value={mine?.effect ?? null} max={5} text={mine?.effect ? String(mine.effect) : "–"} rarity={p.rarity} />
        <Bar label={t.strength} value={p.thc} max={30} text={p.thc ? `${p.thc}%` : "–"} rarity={p.rarity} />
      </div>
      <div className="mt-1 flex justify-between gap-3 border-t border-white/10 pt-2.5 text-xs text-mute">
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
  return (
    <Link
      href={`/card/${p.id}`}
      className={`card-${p.rarity} ${owned ? "" : "card-locked"} flex min-h-[168px] flex-col gap-1.5 rounded-xl p-2.5 transition active:scale-[0.98]`}
    >
      <div className="flex items-center justify-between">
        <span className={`font-mono text-[8px] tracking-widest ${labelColor[p.rarity]}`}>{t[p.rarity].toUpperCase()}</span>
        {owned && <span className="text-[10px] text-leaf-soft" aria-label={t.inAlbum}>●</span>}
      </div>
      <div className="flex flex-1 items-center justify-center rounded-lg bg-black/20">
        <SmokeLeaf rarity={p.rarity} className="h-14 w-16" />
      </div>
      <div className="font-display text-[13px] font-bold leading-tight line-clamp-2">{p.name}</div>
      <div className="text-[10px] leading-tight text-mute">
        {showShop ? `@ ${shop.name}` : priceLabel(p)}
      </div>
    </Link>
  );
}
