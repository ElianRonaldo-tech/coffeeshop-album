"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "./Providers";
import { UserPic } from "./UserPic";
import { MiniCard } from "./GameCard";
import { StarsView } from "./Stars";
import { Sheet } from "./Sheet";
import { Comments } from "./Comments";
import { DishTile } from "./DishTile";
import { supabase, photoUrl, type Profile } from "@/lib/supabase";
import { follow, uploadProfilePhoto, type ProfileMeal, type ProfileSummary, type Person } from "@/lib/social";
import { dishById, usePlaces, type Dish } from "@/lib/data";
import { earned } from "@/lib/trophies";
import { fmt } from "@/lib/i18n";

type AlbumRow = { product_id: string; taste: number | null };

/** Profil façon Instagram : en-tête, meilleurs plats notés, trophées, puis la grille des photos. */
export function ProfileView({ pseudo }: { pseudo: string }) {
  const { t, session, profile: me, dishesVersion, refreshProfile } = useApp();
  const places = usePlaces();
  const own = !!me && me.pseudo.toLowerCase() === pseudo.toLowerCase();
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [sum, setSum] = useState<ProfileSummary | null>(null);
  const [meals, setMeals] = useState<ProfileMeal[]>([]);
  const [album, setAlbum] = useState<AlbumRow[]>([]);
  const [requests, setRequests] = useState<(Person & { follower_id: string })[]>([]);
  const [open, setOpen] = useState<ProfileMeal | null>(null);
  const [reload, setReload] = useState(0);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!supabase || !pseudo) { setP(null); return; } // eslint-disable-line react-hooks/set-state-in-effect
    const db = supabase;
    db.from("profiles").select("*").ilike("pseudo", pseudo).maybeSingle().then(({ data }) => setP((data as Profile) ?? null));
    db.rpc("profile_summary", { p_pseudo: pseudo }).then((r) => setSum(((r.data as ProfileSummary[]) ?? [])[0] ?? null));
    db.rpc("profile_meals", { p_pseudo: pseudo }).then((r) => setMeals((r.data as ProfileMeal[]) ?? []));
    db.rpc("get_public_album", { p_pseudo: pseudo }).then((r) => setAlbum((r.data as AlbumRow[]) ?? []));
    if (own) db.rpc("follow_requests").then((r) => setRequests((r.data as never[]) ?? []));
  }, [pseudo, own, reload, session]);

  const dishes = useMemo(() => album.map((a) => ({ d: dishById(a.product_id), r: a.taste != null ? Number(a.taste) : null }))
    .filter((x): x is { d: Dish; r: number | null } => !!x.d), [album, dishesVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = [...dishes].filter((x) => x.r != null).sort((a, b) => b.r! - a.r!).slice(0, 8);
  const trophies = earned(dishes.map((x) => x.d), new Set(dishes.map((x) => x.d.placeId)).size);

  if (p === undefined) return <div className="p-8 text-mute">…</div>;
  if (!p) return <p className="p-8 text-mute">{t.notFoundUser}</p>;

  async function toggleFollow() {
    if (!session || !sum) return;
    await follow(sum.id, !sum.my_status, session.user.id);
    setReload((n) => n + 1);
  }
  async function answer(id: string, ok: boolean) {
    if (!supabase || !session) return;
    if (ok) await supabase.from("follows").update({ status: "accepted" }).eq("follower_id", id).eq("followee_id", session.user.id);
    else await supabase.from("follows").delete().eq("follower_id", id).eq("followee_id", session.user.id);
    setReload((n) => n + 1);
  }

  const canSee = own || sum?.can_see;
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h1 className="flex items-center gap-1.5 font-display text-2xl font-bold">{p.pseudo}{p.is_private && <span className="text-base" aria-label={t.privateAccount}>🔒</span>}</h1>
        {own && <Link href="/profile/edit" aria-label={t.settings} className="grid h-11 w-11 place-items-center rounded-full">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
        </Link>}
      </header>

      <section className="flex items-center gap-5 px-4">
        {own && session ? (
          <label aria-label={t.tapToChangePhoto} className="relative shrink-0 cursor-pointer active:scale-95">
            <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              setUploading(true);
              if (await uploadProfilePhoto(session.user.id, f)) { await refreshProfile(); setReload((n) => n + 1); }
              setUploading(false);
            }} />
            <span className={uploading ? "opacity-50" : ""}><UserPic photo={p.photo_path} avatar={p.avatar} size={84} name={p.pseudo} /></span>
            <span className="absolute -bottom-0.5 -right-0.5 grid h-7 w-7 place-items-center rounded-full bg-leaf-soft text-lg font-bold leading-none text-night ring-2 ring-night" aria-hidden="true">+</span>
          </label>
        ) : <UserPic photo={p.photo_path} avatar={p.avatar} size={84} name={p.pseudo} />}
        <dl className="grid flex-1 grid-cols-3 text-center">
          {[[sum?.meals ?? 0, t.mealsShort], [sum?.followers ?? 0, t.followers], [sum?.following ?? 0, t.following]].map(([n, l]) => (
            <div key={String(l)}><dd className="font-display text-xl font-bold">{n}</dd><dt className="text-xs text-mute">{l}</dt></div>
          ))}
        </dl>
      </section>
      {(p.bio || p.home_city) && <div className="px-4 text-sm">{p.bio && <p className="whitespace-pre-line">{p.bio}</p>}{p.home_city && <p className="text-mute">📍 {p.home_city}</p>}</div>}

      <div className="flex gap-2 px-4">
        {own ? (
          <Link href="/profile/edit" className="flex min-h-10 flex-1 items-center justify-center rounded-xl bg-panel text-sm font-semibold ring-1 ring-line-2">{t.editProfile}</Link>
        ) : session && sum ? (
          <button onClick={toggleFollow} className={`min-h-10 flex-1 rounded-xl text-sm font-semibold ${sum.my_status ? "bg-panel ring-1 ring-line-2" : "bg-leaf-soft text-night"}`}>
            {sum.my_status === "accepted" ? t.followingBtn : sum.my_status === "pending" ? t.requested : sum.follows_me ? t.followBack : t.follow}
          </button>
        ) : null}
        {!own && session && sum && (!p.is_private || sum.my_status === "accepted" || sum.follows_me) && (
          <Link href={`/messages/chat?p=${encodeURIComponent(p.pseudo)}`} className="flex min-h-10 flex-1 items-center justify-center rounded-xl bg-panel text-sm font-semibold ring-1 ring-line-2">{t.message}</Link>
        )}
        {!own && !session && <Link href="/login" className="flex min-h-10 flex-1 items-center justify-center rounded-xl bg-leaf-soft text-sm font-semibold text-night">{t.follow}</Link>}
      </div>

      {own && requests.length > 0 && (
        <section className="mx-4 flex flex-col gap-2 rounded-2xl border border-line bg-night-2 p-3">
          <h2 className="text-sm font-semibold">{fmt(t.followRequests, { n: requests.length })}</h2>
          {requests.map((r) => (
            <div key={r.follower_id} className="flex items-center gap-2.5">
              <UserPic photo={r.photo} avatar={r.avatar} size={36} name={r.pseudo} />
              <span className="flex-1 text-sm font-semibold">{r.pseudo}</span>
              <button onClick={() => answer(r.follower_id, true)} className="min-h-9 rounded-lg bg-leaf-soft px-3 text-xs font-semibold text-night">{t.accept}</button>
              <button onClick={() => answer(r.follower_id, false)} className="min-h-9 rounded-lg px-2 text-xs text-mute">{t.decline}</button>
            </div>
          ))}
        </section>
      )}

      {!canSee ? (
        <div className="mx-4 flex flex-col items-center gap-2 rounded-2xl border border-line p-8 text-center">
          <span className="text-3xl" aria-hidden="true">🔒</span>
          <p className="font-semibold">{t.privateAccount}</p>
          <p className="text-sm text-mute">{t.privateHint}</p>
        </div>
      ) : (
        <>
          {/* Meilleurs plats notés */}
          {top.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="px-4 font-display text-lg font-bold">{own ? t.myTopDishes : t.topDishes}</h2>
              <div className="-mb-1 flex gap-2.5 overflow-x-auto px-4 pb-2">
                {top.map(({ d, r }) => (
                  <div key={d.id} className="flex w-28 shrink-0 flex-col gap-1">
                    <MiniCard d={d} place={places?.byId.get(d.placeId)} showPlace />
                    <StarsView value={r} size={12} />
                  </div>
                ))}
              </div>
            </section>
          )}
          {/* Trophées */}
          {trophies.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto px-4">
              {trophies.map((tr) => (
                <Link href="/classement" key={tr.id} className="flex shrink-0 items-center gap-1 rounded-full bg-panel px-3 py-1.5 text-xs ring-1 ring-line">
                  <span aria-hidden="true">{tr.icon}</span>{t[`tr_${tr.id}` as "tr_first"]}
                </Link>
              ))}
            </div>
          )}
          {/* Grille des photos */}
          <section className="grid grid-cols-3 gap-0.5">
            {meals.map((m) => {
              const url = photoUrl(m.meal_photo);
              const d = m.items[0] ? dishById(m.items[0].dish_id) : null;
              return (
                <button key={m.id} onClick={() => setOpen(m)} className="relative aspect-square overflow-hidden bg-panel" aria-label={d?.name ?? t.mealPhoto}>
                  {url ? <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    : <DishTile dish={d} compact />}
                </button>
              );
            })}
          </section>
          {meals.length === 0 && <p className="px-4 py-8 text-center text-sm text-mute">{own ? t.noPostsOwn : t.noPosts}</p>}
        </>
      )}

      {open && (
        <Sheet title={places?.byId.get(open.place_id)?.n ?? ""} onClose={() => setOpen(null)}>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {photoUrl(open.meal_photo) ? <img src={photoUrl(open.meal_photo)!} alt="" className="aspect-square w-full object-cover" />
              : <div className="aspect-[5/4] w-full"><DishTile dish={open.items[0] ? dishById(open.items[0].dish_id) : null} rating={open.items[0]?.rating} /></div>}
            <div className="flex flex-col gap-1 px-4 py-2">
              {open.items.map((it) => { const d = dishById(it.dish_id); return d ? (
                <Link key={it.dish_id} href={`/plat?id=${encodeURIComponent(d.id)}`} className="flex items-center gap-2 text-sm"><span className="font-semibold">{d.name}</span>{it.rating != null && <StarsView value={Number(it.rating)} size={13} />}</Link>) : null; })}
            </div>
            <Comments mealId={open.id} />
          </div>
        </Sheet>
      )}
    </div>
  );
}
