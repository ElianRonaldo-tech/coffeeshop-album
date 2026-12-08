// Toutes les options du créateur d'avatar. Ajouter une option = ajouter une entrée ici + son dessin dans Avatar.tsx.
export const SKIN = ["#fbe3d1", "#f6d2b8", "#eec1a0", "#e3ac84", "#d39a6e", "#c0855a", "#a86f47", "#8d5a37", "#74472b", "#5c3720", "#452817", "#f3d6c6"];
export const HAIR_COLORS = ["#1c1714", "#3b2618", "#5a3a22", "#7a4a2a", "#a0522d", "#c46a2b", "#d9b26f", "#efd9a6", "#b9b4ae", "#efeae4", "#7b5cfa", "#e07bb5", "#3fa39a", "#2f4fb8"];
export const EYE_COLORS = ["#3b2618", "#6b4423", "#4f7a3a", "#3f6fa0", "#7a8a96", "#2b2140"];
export const OUTFIT_COLORS = ["#2b2140", "#7b5cfa", "#b25bd6", "#f6efe4", "#c9a24a", "#3b3b3b", "#8a8f98", "#4f6d4a", "#2f4fb8", "#a33b3b", "#e8a35c", "#ffffff"];
export const BG_COLORS = ["#ece2fb", "#f6efe4", "#f1dca0", "#d9c8ff", "#c7e3d6", "#f4c9d6", "#cde0f4", "#2b2140", "#3a2a5c", "#e6dac8"];

export const FACE = ["oval", "round", "square", "long", "heart"] as const;
export const HAIR = ["none", "buzz", "short", "sidepart", "quiff", "curly", "afro", "bun", "ponytail", "bob", "long", "wavy", "braids", "mohawk", "mullet", "pixie", "spiky", "fringe"] as const;
export const EYES = ["round", "almond", "sleepy", "wide", "smile", "wink", "narrow"] as const;
export const BROWS = ["natural", "arched", "thick", "thin", "angled", "raised"] as const;
export const NOSE = ["small", "round", "long", "wide", "pointed"] as const;
export const MOUTH = ["smile", "grin", "neutral", "smirk", "laugh", "lips", "tongue", "o"] as const;
export const FACIAL_HAIR = ["none", "stubble", "mustache", "goatee", "short", "full", "chinstrap", "handlebar"] as const;
export const GLASSES = ["none", "round", "square", "aviator", "sunglasses", "cateye", "tinted", "visor"] as const;
export const HEADWEAR = ["none", "cap", "capback", "beanie", "bucket", "bandana", "headphones", "beret", "headband"] as const;
export const EARRINGS = ["none", "studs", "hoops", "single", "gold"] as const;
export const PIERCING = ["none", "nosering", "septum", "brow", "lip"] as const;
export const MARKS = ["none", "freckles", "blush", "mole", "scar", "dimples"] as const;
export const OUTFIT = ["tee", "hoodie", "jacket", "turtleneck", "shirt", "tank", "puffer", "vneck"] as const;
export const NECK = ["none", "chain", "pendant", "pearls", "scarf"] as const;

export type AvatarConfig = {
  bg: number; skin: number; face: number; hair: number; hairColor: number; eyes: number; eyeColor: number;
  brows: number; nose: number; mouth: number; facialHair: number; glasses: number; headwear: number;
  headwearColor: number; earrings: number; piercing: number; marks: number; outfit: number; outfitColor: number; neck: number;
};

export const DEFAULT_AVATAR: AvatarConfig = {
  bg: 0, skin: 3, face: 0, hair: 2, hairColor: 1, eyes: 1, eyeColor: 0, brows: 0, nose: 0, mouth: 0,
  facialHair: 0, glasses: 0, headwear: 0, headwearColor: 1, earrings: 0, piercing: 0, marks: 0, outfit: 1, outfitColor: 1, neck: 0,
};

export const LIMITS: Record<keyof AvatarConfig, number> = {
  bg: BG_COLORS.length, skin: SKIN.length, face: FACE.length, hair: HAIR.length, hairColor: HAIR_COLORS.length,
  eyes: EYES.length, eyeColor: EYE_COLORS.length, brows: BROWS.length, nose: NOSE.length, mouth: MOUTH.length,
  facialHair: FACIAL_HAIR.length, glasses: GLASSES.length, headwear: HEADWEAR.length, headwearColor: OUTFIT_COLORS.length,
  earrings: EARRINGS.length, piercing: PIERCING.length, marks: MARKS.length, outfit: OUTFIT.length, outfitColor: OUTFIT_COLORS.length, neck: NECK.length,
};

export function normalizeAvatar(raw: unknown): AvatarConfig {
  const out = { ...DEFAULT_AVATAR };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(LIMITS) as (keyof AvatarConfig)[]) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < LIMITS[k]) out[k] = v;
    }
  }
  return out;
}

export function randomAvatar(): AvatarConfig {
  const r = (n: number) => Math.floor(Math.random() * n);
  const c = Object.fromEntries((Object.keys(LIMITS) as (keyof AvatarConfig)[]).map((k) => [k, r(LIMITS[k])])) as AvatarConfig;
  // garder des tirages crédibles : moins d'accessoires d'un coup
  if (Math.random() < 0.6) c.glasses = 0;
  if (Math.random() < 0.6) c.headwear = 0;
  if (Math.random() < 0.6) c.facialHair = 0;
  if (Math.random() < 0.7) c.piercing = 0;
  if (Math.random() < 0.5) c.marks = 0;
  if (Math.random() < 0.7) c.hairColor = r(10);
  return c;
}
