"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRef, useState } from "react";
import { useApp } from "./Providers";
import { UserPic } from "./UserPic";
import { StarsView } from "./Stars";
import { DishTile } from "./DishTile";
import { PlaceLogo } from "./PlaceMedia";
import { photoUrl } from "@/lib/supabase";
import { ago, setLike, type FeedItem } from "@/lib/social";
import { dishById, usePlaces } from "@/lib/data";

/** Le « miam » : un like en forme de burger. */
export function MiamIcon({ on, size = 26 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={on ? "#e0453a" : "none"} stroke={on ? "#c22f25" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round">
      <path d="M4 11c0-4 3.6-6.5 8-6.5S20 7 20 11z" /><path d="M3 14h18" fill="none" /><path d="M4.5 17h15c0 1.8-1.3 3-3 3h-9c-1.7 0-3-1.2-3-3z" />
    </svg>
  );
}

export function PostCard({ post, onComments }: { post: FeedItem; onComments: (p: FeedItem) => void }) {
  const { t, lang, session } = useApp();
  const places = usePlaces();
  const place = places?.byId.get(post.place_id);
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [burst, setBurst] = useState(false);
  const lastTap = useRef(0);
  const photo = photoUrl(post.meal_photo);
  const main = post.items[0];
  const dish = main ? dishById(main.dish_id) : null;

  async function toggle(force?: boolean) {
    if (!session) return;
    const on = force ?? !liked;
    if (on === liked) return;
    setLiked(on); setLikes((n) => n + (on ? 1 : -1));
    if (on) navigator.vibrate?.(12);
    await setLike(post.id, on, session.user.id);
  }
  function tap() {
    const now = Date.now();
    if (now - lastTap.current < 300) { toggle(true); setBurst(true); setTimeout(() => setBurst(false), 700); }
    lastTap.current = now;
  }

  return (
    <article className="border-b border-line pb-3">
      <header className="flex items-center gap-2.5 px-4 py-2.5">
        <Link href={`/u?p=${encodeURIComponent(post.pseudo)}`}><UserPic photo={post.photo} avatar={post.avatar} size={36} name={post.pseudo} /></Link>
        <div className="min-w-0 flex-1 leading-tight">
          <Link href={`/u?p=${encodeURIComponent(post.pseudo)}`} className="text-sm font-semibold">{post.pseudo}</Link>
          {place && <Link href={`/resto?id=${encodeURIComponent(place.id)}`} className="flex items-center gap-1 truncate text-xs text-mute">{place.ch && <PlaceLogo place={place} size={16} />}<span className="truncate">{place.n}</span>{post.verified && <span className="shrink-0 text-leaf-soft" title={t.verifiedVisit}>✓</span>}</Link>}
        </div>
        <span className="text-xs text-dim">{ago(post.eaten_at, lang)}</span>
      </header>
      <div className={`relative w-full select-none bg-panel ${photo ? "aspect-square" : "aspect-[5/4]"}`} onClick={tap}>
        {photo ? <img src={photo} alt={dish?.name ?? t.mealPhoto} loading="lazy" className="h-full w-full object-cover" draggable={false} />
          : <DishTile dish={dish} rating={main?.rating} />}
        {burst && <div className="miam-burst absolute inset-0 grid place-items-center"><MiamIcon on size={110} /></div>}
      </div>
      <div className="flex items-center gap-4 px-4 pt-2.5">
        <button onClick={() => toggle()} aria-pressed={liked} aria-label={t.miam} className="flex min-h-10 items-center gap-1.5 active:scale-90">
          <MiamIcon on={liked} /><span className="text-sm font-semibold">{likes > 0 ? likes : ""}</span>
        </button>
        <button onClick={() => onComments(post)} aria-label={t.comments} className="flex min-h-10 items-center gap-1.5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" strokeLinejoin="round" /></svg>
          <span className="text-sm font-semibold">{post.comments > 0 ? post.comments : ""}</span>
        </button>
      </div>
      <div className="flex flex-col gap-1 px-4 pt-1">
        {post.items.map((it) => {
          const d = dishById(it.dish_id);
          return d ? (
            <Link key={it.dish_id} href={`/plat?id=${encodeURIComponent(d.id)}`} className="flex items-center gap-2 text-sm">
              <span className="font-semibold">{d.name}</span>{it.rating != null && <StarsView value={Number(it.rating)} size={13} />}
            </Link>
          ) : null;
        })}
        {post.comment && <p className="text-sm"><span className="font-semibold">{post.pseudo}</span> {post.comment}</p>}
      </div>
    </article>
  );
}
