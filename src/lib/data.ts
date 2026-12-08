import shopsJson from "@/data/shops.json";
import productsJson from "@/data/products.json";

export type Rarity = "common" | "rare" | "legendary";
export type Tier = Rarity | "gold";
export type Category = "weed" | "hash" | "preroll" | "edible" | "extract" | "cbd" | "other";
export const CATEGORIES: Category[] = ["weed", "hash", "preroll", "edible", "extract", "cbd", "other"];
export type Shop = {
  id: string; slug: string; name: string; district: string | null; address: string | null;
  hours: string | null; website: string | null; phone: string | null; menuDate: string | null;
  reliability: string; lat: number; lng: number; productCount: number; logo?: string | null;
  status: "active" | "check"; formerName: string | null; range: "gold" | "standard" | "budget" | null; medianWeed: number | null;
};
export type Product = {
  id: string; slug: string; shopId: string; name: string; strain: string; category: Category; gold: boolean;
  type: "indica" | "sativa" | "hybrid" | null; price: string | null; pricePerGram: number | null;
  priceBand: string | null; priceEst: number | null; thc: number | null; brand: string | null; description: string | null;
  menuDate: string | null; toCheck: boolean; rarity: Rarity; shopsWithStrain: number;
};

export const shops = shopsJson as Shop[];
export const products = productsJson as unknown as Product[];
export const shopById = new Map(shops.map((s) => [s.id, s]));
export const shopBySlug = new Map(shops.map((s) => [s.slug, s]));
export const productById = new Map(products.map((p) => [p.id, p]));
export const productsByShop = (shopId: string) => products.filter((p) => p.shopId === shopId);

export const cardNumber = (p: Product) => "#" + p.id.replace("F-", "");
export const tierOf = (p: Product): Tier => (p.gold ? "gold" : p.rarity);
export const tierRank: Record<Tier, number> = { gold: 0, legendary: 1, rare: 2, common: 3 };
export const byTier = (a: Product, b: Product) => tierRank[tierOf(a)] - tierRank[tierOf(b)] || (b.priceEst ?? b.pricePerGram ?? 0) - (a.priceEst ?? a.pricePerGram ?? 0) || a.name.localeCompare(b.name);

export function shortDistrict(d: string | null) {
  if (!d) return "";
  const m = d.match(/\(([^)]+)\)/);
  return (m ? m[1] : d).split("/")[0];
}

export function priceLabel(p: Product) {
  if (p.pricePerGram) return `${p.pricePerGram.toFixed(2).replace(".", ",").replace(",00", "")} €/g`;
  if (p.priceBand) return (p.priceBand.startsWith(">") ? "> " + p.priceBand.slice(1) : p.priceBand).replace(".", ",") + " €/g";
  return p.price ?? "–";
}
