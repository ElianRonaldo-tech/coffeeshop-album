"use client";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { type AvatarConfig, LIMITS, randomAvatar, SKIN, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, BG_COLORS } from "./options";
import { useApp } from "@/components/Providers";
import type { Dict } from "@/lib/i18n";

type Key = keyof AvatarConfig;
const COLORS: Partial<Record<Key, string[]>> = {
  skin: SKIN, hairColor: HAIR_COLORS, eyeColor: EYE_COLORS, headwearColor: OUTFIT_COLORS, outfitColor: OUTFIT_COLORS, bg: BG_COLORS,
};
const GROUPS: { id: "face" | "hair" | "style" | "outfit"; keys: Key[] }[] = [
  { id: "face", keys: ["skin", "face", "eyes", "eyeColor", "brows", "nose", "mouth", "marks"] },
  { id: "hair", keys: ["hair", "hairColor", "facialHair"] },
  { id: "style", keys: ["glasses", "headwear", "headwearColor", "earrings", "piercing", "neck"] },
  { id: "outfit", keys: ["outfit", "outfitColor", "bg"] },
];
// Pour les aperçus, on zoome sur ce qui change.
const PREVIEW_FOCUS: Partial<Record<Key, Partial<AvatarConfig>>> = {
  headwearColor: { headwear: 1 },
};

const ZOOM = new Set<Key>(["eyes", "brows", "nose", "mouth", "marks", "glasses", "piercing"]);

export function AvatarEditor({ value, onChange }: { value: AvatarConfig; onChange: (c: AvatarConfig) => void }) {
  const { t } = useApp();
  const [group, setGroup] = useState<(typeof GROUPS)[number]["id"]>("face");
  const set = (k: Key, v: number) => onChange({ ...value, [k]: v });
  const label = (k: Key) => t[`av_${k}` as keyof Dict];

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-col items-center gap-3 bg-night/95 px-4 py-3 backdrop-blur">
        <Avatar config={value} size={148} className="drop-shadow-[0_6px_18px_rgba(43,33,64,0.18)]" />
        <button type="button" onClick={() => onChange(randomAvatar())}
          className="flex min-h-10 items-center gap-2 rounded-full border border-line-2 px-4 text-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></svg>
          {t.surprise}
        </button>
        <div className="flex w-full gap-1 rounded-full bg-ink/5 p-1" role="tablist">
          {GROUPS.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => setGroup(g.id)}
              className={`min-h-10 flex-1 rounded-full text-sm ${group === g.id ? "bg-leaf-soft font-semibold text-night" : "text-mute"}`}>
              {t[`av_group_${g.id}` as keyof Dict]}
            </button>
          ))}
        </div>
      </div>

      {GROUPS.find((g) => g.id === group)!.keys.map((k) => (
        <fieldset key={k} className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{label(k)}</legend>
          {COLORS[k] ? (
            <div className="flex flex-wrap gap-2">
              {COLORS[k]!.map((c, i) => (
                <button key={i} type="button" onClick={() => set(k, i)} aria-pressed={value[k] === i} aria-label={`${label(k)} ${i + 1}`}
                  className={`h-11 w-11 rounded-full border-2 ${value[k] === i ? "border-leaf-soft ring-2 ring-leaf/40" : "border-line"}`}
                  style={{ background: c }} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: LIMITS[k] }, (_, i) => (
                <button key={i} type="button" onClick={() => set(k, i)} aria-pressed={value[k] === i} aria-label={`${label(k)} ${i + 1}`}
                  className={`flex aspect-square items-center justify-center rounded-2xl border-2 bg-night-2 ${value[k] === i ? "border-leaf-soft" : "border-line"}`}>
                  <Avatar config={{ ...value, ...PREVIEW_FOCUS[k], [k]: i }} size={64} zoom={ZOOM.has(k)} />
                </button>
              ))}
            </div>
          )}
        </fieldset>
      ))}
    </div>
  );
}
