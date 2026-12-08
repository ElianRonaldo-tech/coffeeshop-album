import { useEffect, useState } from "react";
import dishesJson from "@/data/dishes.json";

export type Rarity = "common" | "rare" | "legendary";
export type Tier = Rarity | "gold";

export type PlaceCat =
  | "burger" | "kebab" | "tacos" | "pizza" | "friterie" | "poulet" | "sandwich" | "asiatique" | "oriental"
  | "pates" | "healthy" | "sucre" | "autre" | "restaurant" | "boulangerie" | "glacier";
export const PLACE_CATS: PlaceCat[] = [
  "burger", "kebab", "tacos", "pizza", "friterie", "poulet", "sandwich", "asiatique", "oriental", "pates",
  "healthy", "sucre", "autre", "restaurant", "boulangerie", "glacier",
];

/** Un lieu de la métropole lilloise (données OpenStreetMap + presse). */
export type Place = {
  id: string; n: string; s: "fast_food" | "restaurant" | "boulangerie" | "glacier"; c: PlaceCat;
  lat: number; lng: number; v: string; ch?: string; a?: string; cp?: string; q?: string;
  w?: string; t?: string; h?: string; halal?: 1; veg?: 1; pop?: 1; chk?: 1;
};

/** Une carte « plat @ resto ». */
export type Dish = {
  id: string; placeId: string; name: string; category: string; price: number | null;
  description: string | null; source: string | null; date: string | null;
  kind: "menu" | "signature" | "chain" | "user"; rarity: Rarity; gold: boolean; pending?: boolean;
};

type RawDish = { id: string; place: string; n: string; c: string; price: number | null; d: string | null; src: string; date: string | null; kind: "menu" | "signature" };
type RawChain = { id: string; chain: string; n: string; c: string; price: number | null; src: string; date: string | null };
const raw = dishesJson as { dishes: RawDish[]; chains: RawChain[] };

const rarityOf = (kind: Dish["kind"]): Rarity => (kind === "chain" ? "common" : kind === "signature" ? "legendary" : "rare");
const fromRaw = (d: RawDish): Dish => ({
  id: d.id, placeId: d.place, name: d.n, category: d.c, price: d.price, description: d.d, source: d.src, date: d.date,
  kind: d.kind, rarity: rarityOf(d.kind), gold: false,
});
const fromChain = (c: RawChain, placeId: string): Dish => ({
  id: `${c.id}.${placeId}`, placeId, name: c.n, category: c.c, price: c.price, description: null, source: c.src, date: c.date,
  kind: "chain", rarity: "common", gold: false,
});

const ownDishes = raw.dishes.map(fromRaw);
const ownById = new Map(ownDishes.map((d) => [d.id, d]));
const chainById = new Map(raw.chains.map((c) => [c.id, c]));
const chainsWithMenu = new Set(raw.chains.map((c) => c.chain));

// Plats ajoutés par les utilisateurs (table user_dishes), chargés au démarrage par Providers.
export type UserDishRow = { id: string; place_id: string; name: string; category: string; is_drink: boolean; price: number | null; status: string };
const userDishes = new Map<string, Dish>();
export function registerUserDishes(rows: UserDishRow[]) {
  for (const r of rows) userDishes.set(r.id, {
    id: r.id, placeId: r.place_id, name: r.name, category: r.is_drink ? "boisson" : r.category, price: r.price != null ? Number(r.price) : null,
    description: null, source: null, date: null, kind: "user", rarity: "rare", gold: false, pending: r.status === "pending",
  });
}
export const isDrink = (d: Dish) => d.category === "boisson";

export function dishesForPlace(p: Place): Dish[] {
  const own = [...ownDishes.filter((d) => d.placeId === p.id), ...[...userDishes.values()].filter((d) => d.placeId === p.id)];
  const chain = p.ch && chainsWithMenu.has(p.ch) ? raw.chains.filter((c) => c.chain === p.ch).map((c) => fromChain(c, p.id)) : [];
  return [...own, ...chain].sort(byTier);
}

export function dishById(id: string): Dish | null {
  const own = ownById.get(id) ?? userDishes.get(id);
  if (own) return own;
  const dot = id.indexOf(".");
  if (dot < 0) return null;
  const c = chainById.get(id.slice(0, dot));
  return c ? fromChain(c, id.slice(dot + 1)) : null;
}

/** Tous les plats connus (les plats de chaîne sont déclinés dans chaque resto de la chaîne). */
export function allDishes(places: Place[]): Dish[] {
  const out = [...ownDishes, ...userDishes.values()];
  for (const p of places) if (p.ch && chainsWithMenu.has(p.ch)) for (const c of raw.chains) if (c.chain === p.ch) out.push(fromChain(c, p.id));
  return out;
}

export const tierOf = (d: Dish): Tier => (d.gold ? "gold" : d.rarity);
export const tierRank: Record<Tier, number> = { gold: 0, legendary: 1, rare: 2, common: 3 };
export const byTier = (a: Dish, b: Dish) => tierRank[tierOf(a)] - tierRank[tierOf(b)] || (b.price ?? 0) - (a.price ?? 0) || a.name.localeCompare(b.name);
export const cardNumber = (d: Dish) => "#" + d.id.split(".")[0].replace(/^[A-Z]+-0*/, "");
export const priceLabel = (d: Dish) => (d.price != null ? `${d.price.toFixed(2).replace(".", ",").replace(",00", "")} €` : "–");
export const placeArea = (p: Place) => (p.v === "Lille" && p.q ? p.q : p.v);

// Chargement des lieux (fichier séparé, ~125 Ko compressé), une seule fois par session.
type PlaceData = { list: Place[]; byId: Map<string, Place> };
let cache: PlaceData | null = null;
let pending: Promise<PlaceData> | null = null;
function loadPlaces(): Promise<PlaceData> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch("/data/places.json").then((r) => r.json()).then((list: Place[]) => {
    const d: PlaceData = { list, byId: new Map(list.map((p) => [p.id, p])) };
    cache = d;
    return d;
  });
  return pending;
}
export function usePlaces() {
  const [data, setData] = useState<PlaceData | null>(cache);
  useEffect(() => { if (!data) loadPlaces().then(setData); }, [data]);
  return data;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}
