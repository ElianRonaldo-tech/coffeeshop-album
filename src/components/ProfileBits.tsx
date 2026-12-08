"use client";
import { useApp } from "./Providers";
import type { Profile } from "@/lib/supabase";
import { fmt } from "@/lib/i18n";

export function ProfileChips({ p }: { p: Profile }) {
  const where = [p.home_city, p.country].filter(Boolean).join(", ");
  if (!where) return null;
  return <span className="rounded-full border border-line-2 bg-night-2 px-2.5 py-1 text-xs text-mute">{where}</span>;
}

export function MemberSince({ date }: { date: string }) {
  const { t, lang } = useApp();
  return <span className="text-xs text-mute">{fmt(t.memberSince, { date: new Date(date).toLocaleDateString(lang, { month: "long", year: "numeric" }) })}</span>;
}
