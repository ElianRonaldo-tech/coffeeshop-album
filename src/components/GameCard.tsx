"use client";
import Link from "next/link";
import { type Dish, type Place, type Tier, cardNumber, priceLabel, placeArea, tierOf } from "@/lib/data";
import { useApp } from "./Providers";
import { FoodIcon, PlaceStamp } from "./Art";
import { StarsView } from "./Stars";
import type { Dict } from "@/lib/i18n";

const labelColor: Record<Tier, string> = { common: "text-mute", rare: "text-leaf-soft", legendary: "text-[#ffd9b8]", gold: "text-gold-ink" };

export const catLabel = (c: string, t: Dict) => (t[`cat_${c}` as keyof Dict] as string | undefined) ?? c.charAt(0).toUpperCase() + c.slice(1).replace(/[_-]/g, " ");
export const tierLabel = (d: Dish, t: Dict) => (d.gold ? `GOLD · ${t[d.rarity].toUpperCase()}` : t[d.rarity].toUpperCase());

export function BigCard({ d, place }: { d: Dish; place: Place | null }) {
  const { t, tastings } = useApp();
  const mine = tastings.get(d.id);
  const tier = tierOf(d);
  return (
    <div className={`card-${tier} card-tilt mx-auto flex w-full max-w-[320px] flex-col gap-3 rounded-[22px] p-4`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        const st = e.currentTarget.style;
        st.setProperty("--ry", `${(x - 0.5) * 14}deg`); st.setProperty("--rx", `${(0.5 - y) * 14}deg`);
        st.setProperty("--gx", `${x * 100}%`); st.setProperty("--gy", `${y * 100}%`); st.setProperty("--glare", tier === "common" ? "0.25" : "0.6");
      }}
      onPointerLeave={(e) => { const st = e.currentTarget.style; st.setProperty("--rx", "0deg"); st.setProperty("--ry", "0deg"); st.setProperty("--glare", "0"); }}>
      <div className="flex items-center justify-between">
        <span className={`font-mono text-[11px] font-medium tracking-[0.12em] ${labelColor[tier]}`}>{tierLabel(d, t)} · {cardNumber(d)}</span>
        <span className="text-xs text-mute">{catLabel(d.category, t)}</span>
      </div>
      <div className="card-art relative flex h-48 items-center justify-center overflow-hidden rounded-2xl">
        <FoodIcon category={d.category} tier={tier} className="h-32 w-32" />
        {place && <div className="absolute bottom-2.5 right-2.5"><PlaceStamp place={place} tier={tier} /></div>}
      </div>
      <div>
        <h1 className="font-display text-2xl font-bold leading-tight">{d.name}</h1>
        {place && <p className="text-sm text-mute">@ {place.n} · {placeArea(place)}</p>}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-mute">{t.yourRating}</span>
        {mine?.rating ? <StarsView value={mine.rating} size={18} /> : <span className="text-xs text-dim">{t.notTastedYet}</span>}
      </div>
      <div className="mt-1 flex justify-between gap-3 border-t border-current/15 pt-2.5 text-xs text-mute">
        <span className="line-clamp-2">{d.description ?? (d.kind === "signature" ? t.signatureHint : d.pending ? t.pendingDish : catLabel(d.category, t))}</span>
        <span className="shrink-0 font-mono">{priceLabel(d)}</span>
      </div>
    </div>
  );
}

export function MiniCard({ d, place, showPlace = false, reveal }: { d: Dish; place?: Place | null; showPlace?: boolean; reveal?: number }) {
  const { t, tastings } = useApp();
  const owned = tastings.has(d.id);
  const tier = tierOf(d);
  return (
    <Link href={`/plat?id=${encodeURIComponent(d.id)}`}
      style={reveal != null ? { animationDelay: `${reveal * 0.18}s` } : undefined}
      className={`card-${tier} ${owned || reveal != null ? "" : "card-locked"} ${reveal != null ? "card-reveal" : ""} flex min-h-[168px] flex-col gap-1.5 rounded-xl p-2.5 transition active:scale-[0.98]`}>
      <div className="flex items-center justify-between gap-1">
        <span className={`truncate font-mono text-[8px] font-medium tracking-widest ${labelColor[tier]}`}>{d.gold ? "GOLD" : t[d.rarity].toUpperCase()}</span>
        {owned && <span className={`text-[10px] ${labelColor[tier]}`} aria-label={t.inAlbum}>●</span>}
      </div>
      <div className="card-art flex flex-1 items-center justify-center rounded-lg">
        <FoodIcon category={d.category} tier={tier} className="h-14 w-14" />
      </div>
      <div className="line-clamp-2 font-display text-[13px] font-bold leading-tight">{d.name}</div>
      <div className="truncate text-[10px] leading-tight text-mute">{showPlace && place ? `@ ${place.n}` : priceLabel(d)}</div>
    </Link>
  );
}
