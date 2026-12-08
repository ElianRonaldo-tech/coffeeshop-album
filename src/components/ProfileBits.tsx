"use client";
import { useApp } from "./Providers";
import type { Profile } from "@/lib/supabase";
import { fmt } from "@/lib/i18n";

export function ProfileChips({ p }: { p: Profile }) {
  const { t } = useApp();
  const chips = [
    p.experience ? t[`exp_${p.experience}`] : null,
    p.favorite_type ? (p.favorite_type === "all" ? `${t.favoriteType} : ${t.any}` : t[p.favorite_type]) : null,
    p.favorite_form ? t[`cat_${p.favorite_form}` as "cat_weed"] : null,
    [p.home_city, p.country].filter(Boolean).join(", ") || null,
  ].filter(Boolean) as string[];
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c) => <span key={c} className="rounded-full border border-line-2 bg-night-2 px-2.5 py-1 text-xs text-mute">{c}</span>)}
    </div>
  );
}

export function MemberSince({ date }: { date: string }) {
  const { t, lang } = useApp();
  return <span className="text-xs text-mute">{fmt(t.memberSince, { date: new Date(date).toLocaleDateString(lang, { month: "long", year: "numeric" }) })}</span>;
}
