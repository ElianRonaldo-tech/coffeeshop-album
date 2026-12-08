import type { Dish } from "./data";
import { kindOf } from "@/components/Art";

/** Trophées calculés à partir de l'album (les classements entre amis viendront avec l'étape 4). */
export type Trophy = { id: string; icon: string; need: number; count: (ds: Dish[], places: number) => number };
export const TROPHIES: Trophy[] = [
  { id: "first", icon: "🍽️", need: 1, count: (ds) => ds.length },
  { id: "ten", icon: "🔟", need: 10, count: (ds) => ds.length },
  { id: "fifty", icon: "🏅", need: 50, count: (ds) => ds.length },
  { id: "explorer", icon: "🧭", need: 5, count: (_, p) => p },
  { id: "burger", icon: "🍔", need: 5, count: (ds) => ds.filter((d) => kindOf(d.category) === "burger").length },
  { id: "kebab", icon: "🥙", need: 5, count: (ds) => ds.filter((d) => kindOf(d.category) === "kebab").length },
  { id: "tacos", icon: "🌮", need: 3, count: (ds) => ds.filter((d) => kindOf(d.category) === "taco").length },
  { id: "pizza", icon: "🍕", need: 5, count: (ds) => ds.filter((d) => kindOf(d.category) === "pizza").length },
  { id: "sweet", icon: "🍩", need: 5, count: (ds) => ds.filter((d) => kindOf(d.category) === "dessert").length },
  { id: "legend", icon: "✨", need: 3, count: (ds) => ds.filter((d) => d.rarity === "legendary").length },
];
export const earned = (ds: Dish[], places: number) => TROPHIES.filter((t) => t.count(ds, places) >= t.need);
