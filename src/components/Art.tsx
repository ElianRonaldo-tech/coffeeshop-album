import type { Place, Tier } from "@/lib/data";

const strokes: Record<Tier, [string, string]> = {
  common: ["#bfa999", "#6f5a50"],
  rare: ["#f08a6a", "#c22f25"],
  legendary: ["#f08a6a", "#ffd9b8"],
  gold: ["#c9a24a", "#7a5a12"],
};

type Kind = "burger" | "pizza" | "kebab" | "taco" | "fries" | "chicken" | "sandwich" | "bowl" | "dessert" | "bread" | "drink" | "plate";
const KIND: Record<string, Kind> = {
  burger: "burger", pizza: "pizza", kebab: "kebab", tacos: "taco", friterie: "fries", frites: "fries", accompagnement: "fries",
  poulet: "chicken", box: "chicken", sandwich: "sandwich", panini: "sandwich", wrap: "sandwich",
  asiatique: "bowl", pates: "bowl", healthy: "bowl", salade: "bowl", bowl: "bowl", assiette: "bowl", oriental: "bowl",
  sucre: "dessert", dessert: "dessert", glacier: "dessert", boulangerie: "bread", "petit-dej": "bread",
  boisson: "drink", sauce: "drink",
};
export const kindOf = (category: string): Kind => KIND[category] ?? "plate";

/** Dessin au trait d'un type de plat (pas de photos à ce stade). */
export function FoodIcon({ category, tier = "rare", className }: { category: string; tier?: Tier; className?: string }) {
  const [side, main] = strokes[tier];
  const k = kindOf(category);
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none" stroke={main} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {k === "burger" && <><path d="M12 28c0-9 9-14 20-14s20 5 20 14z" /><path d="M10 34h44" stroke={side} /><path d="M12 39c4 2 8-2 12 0s8-2 12 0 8-2 12 0 4 0 4 0" stroke={side} /><path d="M13 44h38c0 4-3 6-6 6H19c-3 0-6-2-6-6z" /><path d="M24 20h1M32 18h1M40 21h1" /></>}
      {k === "pizza" && <><path d="M32 54L12 16c12-6 28-6 40 0z" /><path d="M15 22c11-5 23-5 34 0" stroke={side} /><circle cx="28" cy="28" r="3" /><circle cx="38" cy="31" r="2.5" /><circle cx="32" cy="41" r="2.5" /></>}
      {k === "kebab" && <><path d="M32 8v48" stroke={side} /><path d="M22 18h20l-2 30H24z" /><path d="M23 26h18M23 34h18M24 42h16" stroke={side} /></>}
      {k === "taco" && <><path d="M8 44a24 24 0 0 1 48 0z" /><path d="M14 40c4-6 8-4 12-8s8 2 12-2 8 2 12 8" stroke={side} /></>}
      {k === "fries" && <><path d="M18 30h28l-4 24H22z" /><path d="M22 30l-2-18M28 30l-1-20M34 30l1-21M40 30l3-17M44 30l4-12" stroke={side} /></>}
      {k === "chicken" && <><path d="M36 12c10 0 16 8 14 16-2 7-10 10-16 8l-12 12" /><circle cx="18" cy="50" r="4" stroke={side} /><circle cx="22" cy="46" r="3" stroke={side} /></>}
      {k === "sandwich" && <><path d="M8 34c0-8 10-12 24-12s24 4 24 12z" /><path d="M8 38h48" stroke={side} /><path d="M10 42c0 6 10 8 22 8s22-2 22-8" /></>}
      {k === "bowl" && <><path d="M10 32h44c0 12-10 20-22 20S10 44 10 32z" /><path d="M20 26c2-6 6-8 10-6M34 24c4-4 8-4 10 0" stroke={side} /><path d="M40 10l-8 18M48 12l-12 16" /></>}
      {k === "dessert" && <><path d="M20 30h24l-6 24H26z" /><path d="M22 30c-6-14 26-14 20 0" /><circle cx="32" cy="16" r="3" stroke={side} /></>}
      {k === "bread" && <><path d="M10 40c0-12 10-22 22-22s22 10 22 22c0 6-6 8-22 8S10 46 10 40z" /><path d="M22 26l4 8M32 24v10M42 26l-4 8" stroke={side} /></>}
      {k === "drink" && <><path d="M20 20h24l-3 34H23z" /><path d="M36 20l6-12h6" /><path d="M22 32h20" stroke={side} /></>}
      {k === "plate" && <><circle cx="32" cy="36" r="18" /><circle cx="32" cy="36" r="11" stroke={side} /><path d="M8 14v12c0 3 2 4 4 4v22M12 14v10M16 14v12c0 3-2 4-4 4M54 14c-4 2-6 8-6 14h6v24" /></>}
      {(tier === "legendary" || tier === "gold") && (
        <g stroke="none" fill={tier === "gold" ? "#fff6dc" : "#ffd9b8"}><circle cx="8" cy="10" r="1.3" /><circle cx="57" cy="8" r="1.1" /><circle cx="58" cy="40" r="1.3" /></g>
      )}
    </svg>
  );
}

const stampColor: Record<Tier, string> = { common: "#6f5a50", rare: "#c22f25", legendary: "#ffd9b8", gold: "#7a5a12" };

/** Tampon avec le nom du resto (pas de logos : ils appartiennent aux marques). */
export function PlaceStamp({ place, tier = "rare", size = 54 }: { place: Place; tier?: Tier; size?: number }) {
  const color = stampColor[tier];
  const words = place.n.replace(/\(.*\)/, "").trim().toUpperCase().split(/\s+/).filter((w) => w.length > 1 || place.n.length < 4).slice(0, 3);
  return (
    <div aria-hidden="true" className="flex shrink-0 -rotate-12 flex-col items-center justify-center rounded-full text-center font-mono leading-tight"
      style={{ width: size, height: size, border: `1.5px dashed ${color}`, color, fontSize: size / 7 }}>
      {words.map((w, i) => (<span key={i}>{w.slice(0, 9)}</span>))}
    </div>
  );
}
