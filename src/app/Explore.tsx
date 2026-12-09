"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { usePlaces, dishById, distanceKm, placeArea, type Place, type PlaceCat } from "@/lib/data";
import { useMyPosition } from "@/lib/geo";
import { useApp } from "@/components/Providers";
import { PlacePhoto, PlaceLogo } from "@/components/PlaceMedia";
import { catLabel } from "@/components/GameCard";
import { UserPic } from "@/components/UserPic";
import { StarsView } from "@/components/Stars";
import { useAlbumStats } from "@/components/useAlbumStats";
import { useFriendsFavorites, useMyFavorites, HeartIcon, type FriendFav } from "@/lib/favorites";
import { fmt } from "@/lib/i18n";

const PlaceMap = dynamic(() => import("@/components/PlaceMap").then((m) => m.PlaceMap), {
  ssr: false, loading: () => <div className="h-full w-full bg-night-2" />,
});

type Filter = "all" | "fast_food" | "restaurant" | "boulangerie" | "pop" | "friends" | PlaceCat;
const QUICK: Filter[] = ["fast_food", "friends", "pop", "burger", "kebab", "tacos", "pizza", "friterie", "poulet", "sandwich", "asiatique", "restaurant", "boulangerie", "all"];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Accueil : la carte en plein écran, la recherche en haut, ton profil en haut à droite. */
export function Explore() {
  const { t, tastings, session, profile, dishesVersion } = useApp();
  const stats = useAlbumStats();
  const data = usePlaces();
  const { pos, state: geo, ask } = useMyPosition();
  const [f, setF] = useState<Filter>("fast_food");
  const [selId, setSelId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const uid = session?.user.id;
  const friendFavs = useFriendsFavorites(uid);
  const { favs, toggle: toggleFav } = useMyFavorites(uid);
  useEffect(() => { if (!localStorage.getItem("welcome-seen")) router.replace("/bienvenue"); }, [router]);

  const visited = useMemo(() => {
    const s = new Set<string>();
    tastings.forEach((tg) => { const d = dishById(tg.dish_id); if (d) s.add(d.placeId); });
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tastings, dishesVersion]);

  const filtered = useMemo(() => (data ? data.list.filter((p) =>
    f === "friends" ? !!friendFavs?.has(p.id) : f === "all" ? true : f === "fast_food" || f === "restaurant" ? p.s === f : f === "boulangerie" ? p.s === "boulangerie" || p.s === "glacier" : f === "pop" ? !!p.pop : p.c === f) : []), [data, f, friendFavs]);

  const results = useMemo(() => {
    const n = norm(q.trim());
    if (!data || n.length < 2) return [];
    const arr = data.list.filter((p) => norm(`${p.n} ${p.v} ${p.q ?? ""}`).includes(n));
    if (pos) arr.sort((a, b) => distanceKm(pos, a) - distanceKm(pos, b));
    return arr.slice(0, 30);
  }, [data, q, pos]);

  const sel: Place | null = (selId && data?.byId.get(selId)) || null;
  const chipLabel = (x: Filter) => x === "all" ? t.all : x === "fast_food" ? t.fastFoods : x === "restaurant" ? t.restaurants : x === "boulangerie" ? t.bakeries : x === "pop" ? `★ ${t.popular}` : x === "friends" ? `❤ ${t.friendsRecos}` : catLabel(x, t);
  const lovedBy = (ff: FriendFav) => fmt(t.lovedBy, { names: ff.pseudos.join(", ") }) + (ff.friends > ff.pseudos.length ? fmt(t.andMore, { n: ff.friends - ff.pseudos.length }) : "");
  const selFav = sel ? friendFavs?.get(sel.id) : undefined;

  return (
    <div className="relative h-[calc(100dvh-3.75rem-env(safe-area-inset-bottom))] overflow-hidden">
      <PlaceMap places={filtered} selected={sel} onSelect={setSelId} visited={visited} me={pos} />

      {/* Haut : recherche + mon profil */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <button onClick={() => setSearching(true)} className="pointer-events-auto flex min-h-12 flex-1 items-center gap-2 rounded-full border border-line bg-night-2/95 px-4 text-left text-sm text-dim shadow-md backdrop-blur">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            {t.searchPlaces}
          </button>
          <Link href={session ? "/profile" : "/login"} aria-label={t.tabProfile}
            className="pointer-events-auto flex min-h-12 items-center gap-2 rounded-full border border-line bg-night-2/95 py-1 pl-1 pr-3 shadow-md backdrop-blur">
            <UserPic photo={profile?.photo_path} avatar={profile?.avatar} size={40} name={profile?.pseudo} />
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold">🏆 {stats.trophies.length}</span>
              <span className="text-[11px] text-mute">{stats.dishes.length} {t.cards}</span>
            </span>
          </Link>
        </div>
        {stats.best && (
          <Link href={`/plat?id=${encodeURIComponent(stats.best.dish.id)}`} className="pointer-events-auto ml-auto flex max-w-[75%] items-center gap-2 rounded-full bg-ink/85 px-3 py-1.5 text-xs text-night shadow">
            <span className="shrink-0">{t.myBest}</span>
            <span className="truncate font-semibold">{stats.best.dish.name}</span>
            <StarsView value={stats.best.rating} size={11} />
          </Link>
        )}
        <div className="pointer-events-auto -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
          {QUICK.map((x) => (
            <button key={x} onClick={() => setF(x)} aria-pressed={f === x}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-[13px] shadow-sm ${f === x ? "bg-leaf-soft font-semibold text-night" : "bg-night-2/95 text-ink"}`}>{chipLabel(x)}</button>
          ))}
        </div>
        {f === "friends" && (!session || (friendFavs && friendFavs.size === 0)) && (
          <p className="pointer-events-auto rounded-2xl bg-night-2/95 p-3 text-center text-xs text-mute shadow">
            {!session ? <Link href="/login" className="text-leaf-soft">{t.friendsRecosLogin}</Link> : t.friendsRecosEmpty}
          </p>
        )}
      </div>

      {/* Autour de moi */}
      <button onClick={() => ask()} aria-label={t.nearMe}
        className={`absolute right-3 z-10 grid h-12 w-12 place-items-center rounded-full border border-line bg-night-2 shadow-md ${sel ? "bottom-36" : "bottom-4"}`}>
        {geo === "asking" ? "…" : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 11l18-8-8 18-2-8z" /></svg>}
      </button>
      {(geo === "denied" || geo === "unavailable") && <p className="absolute inset-x-3 bottom-20 rounded-xl bg-night-2 p-2 text-center text-xs text-neon-soft shadow">{t.geoDenied}</p>}

      {/* Resto sélectionné */}
      {sel && (
        <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-3 rounded-3xl border border-line bg-night-2 p-2.5 shadow-xl">
          <Link href={`/resto?id=${encodeURIComponent(sel.id)}`} className="relative h-16 w-16 shrink-0">
            <PlacePhoto key={sel.id} place={sel} w={240} className="h-16 w-16 rounded-2xl" />
            <span className="absolute -bottom-1.5 -right-1.5"><PlaceLogo key={sel.id} place={sel} size={26} /></span>
          </Link>
          <Link href={`/resto?id=${encodeURIComponent(sel.id)}`} className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-bold">{sel.n}</div>
            <div className="truncate text-xs text-mute">{catLabel(sel.c, t)} · {placeArea(sel)}{pos ? ` · ${distanceKm(pos, sel).toFixed(1).replace(".", ",")} km` : ""}</div>
            {selFav && <div className="truncate text-xs font-semibold text-leaf-soft">❤ {lovedBy(selFav)}</div>}
          </Link>
          {session && (
            <button onClick={() => toggleFav(sel.id)} aria-pressed={favs.has(sel.id)} aria-label={favs.has(sel.id) ? t.removeFavorite : t.addFavorite}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-panel ring-1 ring-line active:scale-90">
              <HeartIcon on={favs.has(sel.id)} />
            </button>
          )}
          <Link href={`/poster?place=${encodeURIComponent(sel.id)}`} aria-label={t.rateMealHere}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-leaf-soft text-night">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          </Link>
          <button onClick={() => setSelId(null)} aria-label={t.close} className="absolute -top-3 right-3 grid h-8 w-8 place-items-center rounded-full border border-line bg-night-2 text-sm shadow">✕</button>
        </div>
      )}

      {/* Recherche plein écran */}
      {searching && (
        <div className="absolute inset-0 z-30 flex flex-col bg-night">
          <div className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaces} aria-label={t.searchPlaces}
              className="min-h-12 flex-1 rounded-full border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
            <button onClick={() => { setSearching(false); setQ(""); }} className="min-h-12 px-2 text-sm font-semibold text-leaf-soft">{t.cancel}</button>
          </div>
          <ul className="flex-1 overflow-y-auto px-3 py-2">
            {results.map((p) => (
              <li key={p.id}>
                <button onClick={() => { setSelId(p.id); setSearching(false); setQ(""); }} className="flex w-full items-center gap-3 border-b border-line py-3 text-left">
                  <PlaceLogo place={p} size={40} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.n}</span><span className="block truncate text-xs text-mute">{catLabel(p.c, t)} · {placeArea(p)}</span></span>
                  {pos && <span className="font-mono text-xs text-mute">{distanceKm(pos, p).toFixed(1).replace(".", ",")} km</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
