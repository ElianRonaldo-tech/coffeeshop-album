"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/components/Providers";
import { LANGS, fmt } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { APP_NAME } from "@/config/brand";
import { Avatar } from "@/components/avatar/Avatar";
import { normalizeAvatar } from "@/components/avatar/options";
import { ProfileChips, MemberSince } from "@/components/ProfileBits";
import { dishById } from "@/lib/data";

export default function ProfilePage() {
  const { t, lang, setLang, session, profile, tastings, mealsCount, dishesVersion } = useApp();
  const stats = useMemo(() => {
    const ps = [...tastings.values()].map((x) => dishById(x.dish_id)).filter(Boolean);
    return { cards: ps.length, places: new Set(ps.map((p) => p!.placeId)).size, legendary: ps.filter((p) => p!.rarity === "legendary").length, meals: mealsCount };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tastings, mealsCount, dishesVersion]);

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">{t.profileTitle}</h1>
      {session ? (
        <>
          <section className="card-rare flex flex-col items-center gap-3 rounded-3xl p-5 text-center">
            <Avatar config={normalizeAvatar(profile?.avatar)} size={120} title={profile?.pseudo} />
            <div>
              <div className="font-display text-2xl font-bold">{profile?.pseudo ?? "…"}</div>
              <span className="text-xs text-leaf-soft">{fmt(t.eaterLevel, { n: 1 + Math.floor(stats.cards / 5) })}</span>
            </div>
            {profile?.bio && <p className="whitespace-pre-line text-sm">{profile.bio}</p>}
            {profile && <ProfileChips p={profile} />}
            {profile && <MemberSince date={profile.created_at} />}
            {!profile?.avatar && <p className="text-sm text-mute">{t.welcomeProfile}</p>}
            <Link href="/profile/edit" className="flex min-h-11 items-center rounded-full bg-leaf-soft px-5 text-sm font-semibold text-night">
              {profile?.avatar ? t.editProfile : t.createProfile}
            </Link>
          </section>
          <dl className="grid grid-cols-4 gap-2 text-center">
            {[[t.cards, stats.cards], [t.placesShort, stats.places], [t.legendary, stats.legendary], [t.mealsShort, stats.meals]].map(([k, v]) => (
              <div key={String(k)} className="rounded-2xl border border-line bg-night-2 p-3">
                <dd className="font-display text-xl font-bold">{v}</dd><dt className="text-[11px] capitalize text-mute">{k}</dt>
              </div>
            ))}
          </dl>
          {profile && <Link href={`/u?p=${encodeURIComponent(profile.pseudo)}`} className="text-center text-sm text-leaf-soft">{t.seeProfile} →</Link>}
        </>
      ) : (
        <Link href="/login?next=/profile" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 font-semibold text-night">{t.signup}</Link>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-mute">{t.language}</legend>
        <div className="flex gap-2">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
              className={`min-h-11 flex-1 rounded-full text-sm ${lang === l.code ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>{l.label}</button>
          ))}
        </div>
      </fieldset>
      {session && supabase && (
        <button onClick={() => supabase!.auth.signOut()} className="min-h-11 rounded-full border border-line-2 text-mute">{t.logout}</button>
      )}
      <Link href="/bienvenue" className="text-center text-sm text-leaf-soft">{t.replayWelcome}</Link>
      <p className="pt-6 text-center font-mono text-[11px] tracking-widest text-dim">{APP_NAME.toUpperCase()} · {t.prototype}</p>
    </div>
  );
}
