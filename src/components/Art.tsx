"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Shop, Tier } from "@/lib/data";

const strokes: Record<Tier, [string, string]> = {
  common: ["#a89cb8", "#685d7c"],
  rare: ["#9b83ff", "#6243e0"],
  legendary: ["#9b83ff", "#e7c6ff"],
  gold: ["#c9a24a", "#7a5a12"],
};

export function SmokeLeaf({ tier, className }: { tier: Tier; className?: string }) {
  const [side, main] = strokes[tier];
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true" fill="none" strokeWidth="1.6" strokeLinecap="round">
      <path d="M60 140c-20-30 10-40 0-70s20-40 10-60" stroke={side} opacity={0.7} />
      <path d="M100 150c-25-35 15-45 0-80s25-45 12-65" stroke={main} />
      <path d="M140 140c-18-28 12-38 2-66s18-36 8-56" stroke={side} opacity={0.7} />
      <g transform="translate(100 112)" stroke={main} strokeWidth="1.3">
        <ellipse cx="0" cy="-18" rx="5" ry="18" />
        <ellipse cx="0" cy="-18" rx="5" ry="18" transform="rotate(-38)" />
        <ellipse cx="0" cy="-18" rx="5" ry="18" transform="rotate(38)" />
        <ellipse cx="0" cy="-14" rx="3.5" ry="14" transform="rotate(-75)" />
        <ellipse cx="0" cy="-14" rx="3.5" ry="14" transform="rotate(75)" />
      </g>
      {(tier === "legendary" || tier === "gold") && (
        <g stroke="none" fill={tier === "gold" ? "#fff6dc" : "#e7c6ff"}>
          <circle cx="38" cy="40" r="1.6" /><circle cx="160" cy="28" r="1.3" /><circle cx="170" cy="96" r="1.6" />
        </g>
      )}
    </svg>
  );
}

const stampColor: Record<Tier, string> = { common: "#685d7c", rare: "#6243e0", legendary: "#e7c6ff", gold: "#7a5a12" };

/** Logo réel du shop s'il existe, sinon un tampon avec son nom. */
export function ShopLogo({ shop, tier = "rare", size = 54 }: { shop: Shop; tier?: Tier; size?: number }) {
  const color = stampColor[tier];
  const [broken, setBroken] = useState(false);
  if (shop.logo && !broken) {
    return (
      <div className="-rotate-6 overflow-hidden rounded-full bg-white p-1" style={{ width: size, height: size, border: `1.5px dashed ${color}` }}>
        <img src={shop.logo} alt={`Logo ${shop.name}`} className="h-full w-full rounded-full object-contain" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      </div>
    );
  }
  const words = shop.name.replace(/coffeeshop/i, "").replace(/\(.*\)/, "").trim().toUpperCase().split(/\s+/).slice(0, 3);
  return (
    <div aria-hidden="true"
      className="flex -rotate-12 flex-col items-center justify-center rounded-full text-center font-mono leading-tight"
      style={{ width: size, height: size, border: `1.5px dashed ${color}`, color, fontSize: size / 7 }}>
      {words.map((w, i) => (<span key={i}>{w.slice(0, 9)}</span>))}
    </div>
  );
}
