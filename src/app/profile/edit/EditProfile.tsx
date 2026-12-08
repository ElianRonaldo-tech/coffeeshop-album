"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { supabase } from "@/lib/supabase";
import { AvatarEditor } from "@/components/avatar/AvatarEditor";
import { normalizeAvatar, randomAvatar, type AvatarConfig } from "@/components/avatar/options";
import { BackLink } from "@/components/BackLink";

const input = "min-h-12 rounded-xl border border-line-2 bg-night-2 px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none";

export function EditProfile() {
  const { t, session, profile, refreshProfile, authReady } = useApp();
  const router = useRouter();
  const welcome = useSearchParams().get("welcome") === "1";
  const [avatar, setAvatar] = useState<AvatarConfig>(() => randomAvatar());
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [albumPublic, setAlbumPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { if (authReady && !session) router.replace("/login?next=/profile/edit"); }, [authReady, session, router]);
  useEffect(() => {
    if (!profile) return;
    if (profile.avatar) setAvatar(normalizeAvatar(profile.avatar));
    setBio(profile.bio ?? ""); setCity(profile.home_city ?? ""); setCountry(profile.country ?? "");
    setAlbumPublic(profile.album_public);
  }, [profile]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); setMsg(null);
    const { error } = await supabase.from("profiles").update({
      avatar, bio: bio.trim() || null, home_city: city.trim() || null, country: country.trim() || null,
      album_public: albumPublic, updated_at: new Date().toISOString(),
    }).eq("id", session.user.id);
    setBusy(false);
    if (error) { setMsg(t.error); return; }
    await refreshProfile();
    router.push("/profile");
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      {!welcome && <BackLink />}
      <div>
        <h1 className="font-display text-3xl font-bold">{welcome ? t.createProfile : t.editProfile}</h1>
        {welcome && <p className="mt-1 text-sm text-mute">{t.welcomeProfile}</p>}
      </div>
      <AvatarEditor value={avatar} onChange={setAvatar} />
      <hr className="border-line" />
      <label className="flex flex-col gap-1.5 text-sm">
        <span>{t.bio}</span>
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder={t.bioPh} className={`${input} py-3`} />
        <span className="self-end font-mono text-[11px] text-dim">{bio.length}/280</span>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm"><span>{t.homeCity}</span><input value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} className={input} autoComplete="address-level2" /></label>
        <label className="flex flex-col gap-1.5 text-sm"><span>{t.country}</span><input value={country} onChange={(e) => setCountry(e.target.value)} maxLength={60} className={input} autoComplete="country-name" /></label>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={albumPublic} onChange={(e) => setAlbumPublic(e.target.checked)} className="h-5 w-5 accent-[#c22f25]" />
        {t.albumPublic}
      </label>
      <button disabled={busy} className="sticky bottom-24 min-h-12 rounded-full bg-leaf-soft font-semibold text-night shadow-lg disabled:opacity-60">{busy ? t.saving : t.save}</button>
      {msg && <p role="status" className="text-center text-sm text-neon-soft">{msg}</p>}
    </form>
  );
}
