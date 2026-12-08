"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { ProfileView } from "@/components/ProfileView";
import { LANGS } from "@/lib/i18n";

export default function ProfilePage() {
  const { t, lang, setLang, session, profile, authReady } = useApp();
  if (session && profile) return <ProfileView pseudo={profile.pseudo} />;
  if (session || !authReady) return <div className="p-8 text-mute">…</div>;
  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">{t.profileTitle}</h1>
      <Link href="/login?next=/profile" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 font-semibold text-night">{t.signup}</Link>
      <div className="flex gap-2">
        {LANGS.map((l) => (
          <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
            className={`min-h-11 flex-1 rounded-full text-sm ${lang === l.code ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>{l.label}</button>
        ))}
      </div>
    </div>
  );
}
