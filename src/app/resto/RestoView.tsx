"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { usePlaces, dishesForPlace, placeArea, dishById } from "@/lib/data";
import { supabase, type PlaceReview } from "@/lib/supabase";
import { ReviewCard } from "@/components/Review";
import { StarsView } from "@/components/Stars";
import { fmt } from "@/lib/i18n";
import { useApp } from "@/components/Providers";
import { PlacePhoto, PlaceLogo, usePlaceMedia } from "@/components/PlaceMedia";
import { useFriendsFavorites, useMyFavorites, HeartIcon } from "@/lib/favorites";
import { MiniCard, catLabel } from "@/components/GameCard";
import { BackLink } from "@/components/BackLink";

export function RestoView() {
  const { t, tastings, session, dishesVersion } = useApp();
  const id = useSearchParams().get("id") ?? "";
  const data = usePlaces();
  const place = data?.byId.get(id) ?? null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => (place ? dishesForPlace(place) : []), [place, dishesVersion]);
  const [f, setF] = useState("all");
  const [stats, setStats] = useState<{ meals: number; avg_ambiance: number | null; avg_service: number | null; avg_dishes: number | null } | null>(null);
  const [reviews, setReviews] = useState<PlaceReview[]>([]);
  useEffect(() => {
    if (!supabase || !id) return;
    supabase.rpc("place_stats", { p_place_id: id }).then((r) => setStats(((r.data as never[]) ?? [])[0] ?? null));
    supabase.rpc("place_reviews", { p_place_id: id }).then((r) => setReviews((r.data as PlaceReview[]) ?? []));
  }, [id]);
  const uid = session?.user.id;
  const friendFav = useFriendsFavorites(uid)?.get(id);
  const { favs, toggle: toggleFav } = useMyFavorites(uid);
  const media = usePlaceMedia(id);

  if (!data) return <div className="p-8 text-mute">…</div>;
  if (!place) return <div className="flex flex-col gap-4 px-4 pt-6"><BackLink /><p className="text-mute">{t.placeNotFound}</p></div>;

  const owned = all.filter((d) => tastings.has(d.id)).length;
  const LAST = ["accompagnement", "frites", "sauce", "boisson", "dessert", "menu_enfant"];
  const cats = [...new Set(all.map((d) => d.category))].sort((x, y) =>
    (LAST.indexOf(x) - LAST.indexOf(y)) || all.filter((d) => d.category === y).length - all.filter((d) => d.category === x).length);
  const sections = f === "all" ? cats.map((c) => ({ key: c, title: catLabel(c, t), items: all.filter((d) => d.category === c) }))
    : [{ key: f, title: "", items: all.filter((d) => d.category === f) }];
  const addr = [place.a, place.cp, place.v].filter(Boolean).join(", ");
  const badges = [place.pop && `★ ${t.popular}`, place.ch && t.chain, place.halal && t.halal, place.veg && t.veggie].filter(Boolean) as string[];

  return (
    <div className="flex flex-col gap-5 px-4">
      {/* Couverture : photo du resto, logo de l'enseigne */}
      <div className="relative -mx-4 h-64 overflow-hidden bg-panel">
        {media && <PlacePhoto place={place} src={media.photo} className="h-full w-full" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />
        <div className="absolute left-2 top-[max(0.5rem,env(safe-area-inset-top))] rounded-full bg-night/90 px-2 shadow"><BackLink /></div>
        {session && (
          <button onClick={() => toggleFav(place.id)} aria-pressed={favs.has(place.id)} aria-label={favs.has(place.id) ? t.removeFavorite : t.addFavorite}
            className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full bg-night/90 shadow active:scale-90">
            <HeartIcon on={favs.has(place.id)} size={24} />
          </button>
        )}
        <div className="absolute inset-x-4 bottom-3 flex items-end gap-3 text-white">
          {media && <PlaceLogo place={place} size={58} src={media.logo} />}
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold leading-tight drop-shadow">{place.n}</h1>
            <p className="text-sm text-white/85">{catLabel(place.c, t)} · {placeArea(place)}</p>
          </div>
        </div>
        {media && <span className="absolute bottom-1 right-2 text-[9px] text-white/60">{media.photoSource ? `${t.photoFrom} ${new URL(media.photoSource).hostname.replace(/^www\./, "")}` : t.photoIllustration}</span>}
      </div>
      <header className="-mt-2 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            {badges.map((b) => <span key={b} className={`rounded-full px-2.5 py-1 text-[11px] ${b.startsWith("★") ? "bg-gold font-semibold text-ink" : "border border-line-2 text-mute"}`}>{b}</span>)}
          </div>
          {friendFav && <p className="text-sm font-semibold text-leaf-soft">❤ {fmt(t.lovedBy, { names: friendFav.pseudos.join(", ") })}{friendFav.friends > friendFav.pseudos.length ? fmt(t.andMore, { n: friendFav.friends - friendFav.pseudos.length }) : ""}</p>}
      </header>

      {place.chk && <p className="rounded-2xl border border-dashed border-neon/50 p-3 text-sm text-neon-soft">{t.placeCheck}</p>}
      <dl className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-night-2 p-4 text-sm">
        {addr && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.address}</dt><dd>
          <a className="text-leaf-soft underline-offset-2 hover:underline" target="_blank" rel="noreferrer"
            href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=19/${place.lat}/${place.lng}`}>{addr}</a></dd></div>)}
        {place.h && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.hours}</dt><dd className="break-words">{place.h}</dd></div>)}
        {place.t && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.phone}</dt><dd><a className="text-leaf-soft" href={`tel:${place.t.replace(/\s/g, "")}`}>{place.t}</a></dd></div>)}
        {place.w && (<div className="flex gap-3"><dt className="w-24 shrink-0 text-mute">{t.website}</dt><dd className="truncate">
          <a className="text-leaf-soft" target="_blank" rel="noreferrer" href={place.w.startsWith("http") ? place.w : `https://${place.w}`}>{place.w.replace(/^https?:\/\/(www\.)?/, "")}</a></dd></div>)}
      </dl>

      <div className="grid grid-cols-3 gap-2 text-center">
        {([[t.ambiance, stats?.avg_ambiance], [t.service, stats?.avg_service], [t.dishesAvg, stats?.avg_dishes]] as [string, number | null | undefined][]).map(([k, v]) => (
          <div key={k} className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-night-2 p-2.5">
            <span className="text-[11px] text-mute">{k}</span>
            {v != null ? <><StarsView value={Number(v)} size={12} /><span className="font-mono text-xs">{String(v).replace(".", ",")}</span></> : <span className="text-xs text-dim">–</span>}
          </div>
        ))}
      </div>
      <p className="-mt-3 text-center text-xs text-mute">{fmt(t.nMealsHere, { n: stats?.meals ?? 0 })}</p>
      <Link href={session ? `/poster?place=${encodeURIComponent(place.id)}` : `/login?next=${encodeURIComponent(`/poster?place=${place.id}`)}`}
        className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 font-semibold text-night shadow-[0_0_20px_rgba(224,69,58,0.3)]">{t.rateMealHere}</Link>

      {all.length > 0 ? (
        <>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm"><span>{t.yourProgress}</span><span className="font-mono text-mute">{owned} / {all.length}</span></div>
            <div className="h-1.5 rounded-full bg-ink/10"><div className="h-1.5 rounded-full bg-gradient-to-r from-leaf to-neon" style={{ width: `${Math.max(owned ? 4 : 0, (owned / all.length) * 100)}%` }} /></div>
          </div>
          {cats.length > 1 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {[{ key: "all", label: t.all, n: all.length }, ...cats.map((c) => ({ key: c, label: catLabel(c, t), n: all.filter((d) => d.category === c).length }))].map((x) => (
                <button key={x.key} onClick={() => setF(x.key)} aria-pressed={f === x.key}
                  className={`min-h-10 shrink-0 rounded-full px-4 text-sm ${f === x.key ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>
                  {x.label} <span className="font-mono text-[11px] opacity-70">{x.n}</span>
                </button>
              ))}
            </div>
          )}
          {all.some((d) => d.kind === "chain") && <p className="-mt-2 text-xs text-mute">{t.chainMenuHint}</p>}
          {sections.map((s) => (
            <section key={s.key} className="flex flex-col gap-2.5">
              {s.title && <h2 className="flex items-baseline justify-between font-display text-lg font-bold">{s.title}<span className="font-mono text-xs font-normal text-mute">{s.items.length}</span></h2>}
              <div className="grid grid-cols-3 gap-2.5">{s.items.map((d) => <MiniCard key={d.id} d={d} />)}</div>
            </section>
          ))}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-line-2 p-5 text-center text-sm text-mute">
          <p className="font-semibold text-ink">{t.noMenuTitle}</p>
          <p className="mt-1">{t.noMenuBody}</p>
        </div>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t.reviews}</h2>
        {reviews.length === 0 && <p className="text-sm text-mute">{t.noReviews}</p>}
        {reviews.map((r) => (
          <ReviewCard key={r.id} r={{ ...r, rating: null }}>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">
              {r.ambiance != null && <span>{t.ambiance} {String(r.ambiance).replace(".", ",")}/5</span>}
              {r.service != null && <span>{t.service} {String(r.service).replace(".", ",")}/5</span>}
              {r.items.map((it) => { const d = dishById(it.dish_id); return d ? <span key={it.dish_id}>{d.name}{it.rating != null ? ` ${String(it.rating).replace(".", ",")}/5` : ""}</span> : null; })}
            </div>
          </ReviewCard>
        ))}
      </section>
      <Link href="/" className="text-center text-sm text-leaf-soft">{t.backToMap}</Link>
    </div>
  );
}
