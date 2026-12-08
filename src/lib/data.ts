import shopsJson from "@/data/shops.json";
import productsJson from "@/data/products.json";

export type Rarity = "common" | "rare" | "legendary";
export type Shop = {
  id: string; slug: string; name: string; district: string | null; address: string | null;
  hours: string | null; website: string | null; phone: string | null; menuDate: string | null;
  reliability: string; lat: number; lng: number; productCount: number;
};
export type Product = {
  id: string; slug: string; shopId: string; name: string; strain: string; category: string;
  type: "indica" | "sativa" | "hybrid" | null; price: string | null; pricePerGram: number | null;
  priceBand: string | null; thc: number | null; brand: string | null; description: string | null;
  menuDate: string | null; toCheck: boolean; rarity: Rarity; shopsWithStrain: number;
};

export const shops = shopsJson as Shop[];
export const products = productsJson as unknown as Product[];
export const shopById = new Map(shops.map((s) => [s.id, s]));
export const shopBySlug = new Map(shops.map((s) => [s.slug, s]));
export const productById = new Map(products.map((p) => [p.id, p]));
export const productsByShop = (shopId: string) => products.filter((p) => p.shopId === shopId);

export const cardNumber = (p: Product) => "#" + p.id.replace("F-", "");
export const categoryGroup = (c: string) => (c === "weed" ? "weed" : c === "hash" ? "hash" : "other");
export const rarityRank: Record<Rarity, number> = { legendary: 0, rare: 1, common: 2 };

export function shortDistrict(d: string | null) {
  if (!d) return "";
  const m = d.match(/\(([^)]+)\)/);
  return (m ? m[1] : d).split("/")[0];
}

export function priceLabel(p: Product) {
  if (p.pricePerGram) return `${p.pricePerGram.toFixed(2).replace(".", ",").replace(",00", "")} €/g`;
  if (p.priceBand) return p.priceBand.replace(/€/g, "").replace("/g", "") + " €/g";
  return p.price ?? "–";
}
