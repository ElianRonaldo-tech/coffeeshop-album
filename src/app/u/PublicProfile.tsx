"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { supabase, type Profile } from "@/lib/supabase";
import { Avatar } from "@/components/avatar/Avatar";
import { normalizeAvatar } from "@/components/avatar/options";
import { ProfileChips, MemberSince } from "@/components/ProfileBits";
import { BackLink } from "@/components/BackLink";
import { MiniCard } from "@/components/GameCard";
import { dishById, byTier, usePlaces, type Dish } from "@/lib/data";
import { fmt } from "@/lib/i18n";

export function PublicProfile() {
  const { t } = useApp();
  const pseudo = useSearchParams().get("p") ?? "";
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [cards, setCards] = useState<Dish[]>([]);
  const data = usePlaces();

  useEffect(() => {
    if (!supabase || !pseudo) { setP(null); return; }
    supabase.from("profiles").select("*").ilike("pseudo", pseudo).maybeSingle().then(({ data }) => setP((data as Profile) ?? null));
    supabase.rpc("get_public_album", { p_pseudo: pseudo }).then(({ data }) =>
      setCards(((data as { product_id: string }[]) ?? []).map((r) => dishById(r.product_id)).filter(Boolean).sort(byTier as never) as Dish[]));
  }, [pseudo]);

  if (p === undefined) return <div className="p-8" />;
  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      {!p ? <p className="text-mute">{t.notFoundUser}</p> : (
        <>
          <section className="card-rare flex flex-col items-center gap-3 rounded-3xl p-5 text-center">
            <Avatar config={normalizeAvatar(p.avatar)} size={120} title={p.pseudo} />
            <div className="font-display text-2xl font-bold">{p.pseudo}</div>
            {p.bio && <p className="whitespace-pre-line text-sm">{p.bio}</p>}
            <ProfileChips p={p} />
            <MemberSince date={p.created_at} />
          </section>
          <section className="flex flex-col gap-2.5">
            <h2 className="flex items-baseline justify-between font-display text-lg font-bold">{t.publicAlbum}
              {p.album_public && <span className="font-mono text-xs font-normal text-mute">{fmt(t.albumStats, { cards: cards.length, places: new Set(cards.map((c) => c.placeId)).size })}</span>}</h2>
            {p.album_public ? (
              <div className="grid grid-cols-3 gap-2.5">{cards.map((c) => <MiniCard key={c.id} d={c} place={data?.byId.get(c.placeId)} showPlace />)}</div>
            ) : <p className="text-sm text-mute">{t.privateAlbum}</p>}
          </section>
        </>
      )}
    </div>
  );
}
