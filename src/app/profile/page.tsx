"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { LANGS } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { APP_NAME } from "@/config/brand";

export default function ProfilePage() {
  const { t, lang, setLang, session, pseudo } = useApp();
  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-3xl font-bold">{t.profileTitle}</h1>
      {session ? (
        <div className="card-legendary flex items-center gap-4 rounded-3xl p-5">
          <div className="grid h-14 w-14 place-items-center rounded-full border border-dashed border-neon font-display text-xl text-neon-soft">{(pseudo ?? "?").slice(0, 1).toUpperCase()}</div>
          <div className="font-display text-2xl font-bold">{pseudo ?? "…"}</div>
        </div>
      ) : (
        <Link href="/login?next=/profile" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 font-semibold text-night">{t.signup}</Link>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-mute">{t.language}</legend>
        <div className="flex gap-2">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
              className={`min-h-11 flex-1 rounded-full text-sm ${lang === l.code ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-[#c9cfcb]"}`}>{l.label}</button>
          ))}
        </div>
      </fieldset>
      {session && supabase && (
        <button onClick={() => supabase!.auth.signOut()} className="min-h-11 rounded-full border border-line-2 text-mute">{t.logout}</button>
      )}
      <p className="pt-6 text-center font-mono text-[11px] tracking-widest text-dim">{APP_NAME.toUpperCase()} · {t.prototype}</p>
    </div>
  );
}
