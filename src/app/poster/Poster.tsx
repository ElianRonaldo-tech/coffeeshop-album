"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePlaces, dishesForPlace, dishById, distanceKm, placeArea, type Dish, type Place } from "@/lib/data";
import { useMyPosition } from "@/lib/geo";
import { useApp } from "@/components/Providers";
import { StarsInput } from "@/components/Stars";
import { MiniCard, catLabel } from "@/components/GameCard";
import { saveMeal } from "@/lib/meals";
import { Camera } from "./Camera";

const VERIFY_RADIUS_M = 150;
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const field = "min-h-12 w-full rounded-2xl border border-line-2 bg-night-2 px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none";
const chip = (on: boolean) => `min-h-10 shrink-0 rounded-full px-4 text-sm ${on ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 bg-night-2 text-ink"}`;

/** Poster un repas en trois gestes : photo en direct, resto, plat + note + petit mot. */
export function Poster() {
  const { t, session, authReady, refreshTastings, refreshUserDishes } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const data = usePlaces();
  const { pos, ask } = useMyPosition();

  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [camera, setCamera] = useState(true);
  const [placeId, setPlaceId] = useState<string | null>(sp.get("place"));
  const [placeQ, setPlaceQ] = useState("");
  const [dish, setDish] = useState<Dish | null>(() => { const id = sp.get("dish"); return id ? dishById(id) : null; });
  const [newDish, setNewDish] = useState("");
  const [dishQ, setDishQ] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [more, setMore] = useState(false);
  const [ambiance, setAmbiance] = useState(0);
  const [service, setService] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Dish | null>(null);
  const asked = useRef(false);

  useEffect(() => { if (authReady && !session) router.replace(`/login?next=${encodeURIComponent(`/poster?${sp.toString()}`)}`); }, [authReady, session, router, sp]);
  useEffect(() => { if (!asked.current) { asked.current = true; ask(); } }, [ask]);

  const nearby = useMemo(() => (data && pos ? [...data.list].sort((a, b) => distanceKm(pos, a) - distanceKm(pos, b)).slice(0, 6) : []), [data, pos]);
  // Resto le plus proche choisi tout seul si on est dessus.
  useEffect(() => {
    if (!placeId && nearby[0] && pos && distanceKm(pos, nearby[0]) * 1000 <= VERIFY_RADIUS_M) setPlaceId(nearby[0].id); // eslint-disable-line react-hooks/set-state-in-effect
  }, [nearby, pos, placeId]);

  const place: Place | null = (placeId && data?.byId.get(placeId)) || null;
  const placeResults = useMemo(() => {
    const n = norm(placeQ.trim());
    return data && n.length >= 2 ? data.list.filter((p) => norm(`${p.n} ${p.v}`).includes(n)).slice(0, 8) : [];
  }, [data, placeQ]);
  const menu = useMemo(() => (place ? dishesForPlace(place) : []), [place]);
  const dishChoices = useMemo(() => {
    const n = norm(dishQ.trim());
    return menu.filter((d) => !n || norm(d.name).includes(n)).slice(0, n ? 20 : 12);
  }, [menu, dishQ]);
  const dist = pos && place ? Math.round(distanceKm(pos, place) * 1000) : null;
  const verified = dist != null && dist <= VERIFY_RADIUS_M;
  const dishName = dish?.name ?? newDish.trim();
  const ready = !!photo && !!place && dishName.length >= 2 && rating > 0;

  async function publish() {
    if (!ready || !session || !place) return;
    setBusy(true); setErr(null);
    try {
      const [id] = await saveMeal({
        uid: session.user.id, placeId: place.id, photo, comment, verified, distance: dist, ambiance, service,
        items: [{ dishId: dish?.id ?? null, name: dishName, category: dish?.category ?? "autre", drink: false, rating }],
      });
      await Promise.all([refreshUserDishes(), refreshTastings()]);
      setDone(dishById(id));
    } catch (x) { console.error(x); setErr(t.mealError); } finally { setBusy(false); }
  }

  if (camera) {
    return <Camera onClose={() => (photo ? setCamera(false) : router.back())}
      onShot={(b) => { setPhoto(b); setPreview(URL.createObjectURL(b)); setCamera(false); }} />;
  }

  if (done) {
    return (
      <div className="flex min-h-[80dvh] flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="font-display text-3xl font-bold">{t.mealSaved}</h1>
        <div className="w-40"><MiniCard d={done} place={place} reveal={0} /></div>
        {verified && <p className="text-sm text-leaf-soft">✓ {t.verifiedVisit}</p>}
        <div className="flex w-full max-w-xs flex-col gap-2">
          <Link href="/fil" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft font-semibold text-night">{t.seeFeed}</Link>
          <Link href="/album" className="flex min-h-12 items-center justify-center rounded-full border border-line-2 font-semibold">{t.seeAlbum}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <button onClick={() => setCamera(true)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl" aria-label={t.retakePhoto}>
          {preview && <img src={preview} alt={t.mealPhoto} className="h-full w-full object-cover" />}
          <span className="absolute inset-x-0 bottom-0 bg-black/45 py-0.5 text-center text-[10px] text-white">{t.retake}</span>
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-tight">{t.newPost}</h1>
          {place && <p className={`text-xs ${verified ? "text-leaf-soft" : "text-mute"}`}>{verified ? `✓ ${t.verifiedHere}` : dist != null ? t.notVerified : t.geoUnknownShort}</p>}
        </div>
      </div>

      {/* Où ? */}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-mute">{t.where}</h2>
        {place ? (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-night-2 p-3">
            <div className="min-w-0"><div className="truncate font-semibold">{place.n}</div><div className="truncate text-xs text-mute">{catLabel(place.c, t)} · {placeArea(place)}</div></div>
            <button onClick={() => { setPlaceId(null); setDish(null); }} className="min-h-10 px-2 text-sm text-leaf-soft">{t.change}</button>
          </div>
        ) : (
          <>
            {nearby.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {nearby.map((p) => <button key={p.id} onClick={() => setPlaceId(p.id)} className={chip(false)}>{p.n} · {Math.round(distanceKm(pos!, p) * 1000)} m</button>)}
              </div>
            )}
            <input value={placeQ} onChange={(e) => setPlaceQ(e.target.value)} placeholder={t.searchPlaces} aria-label={t.searchPlaces} className={field} />
            {placeResults.map((p) => (
              <button key={p.id} onClick={() => { setPlaceId(p.id); setPlaceQ(""); }} className="flex flex-col items-start border-b border-line py-2 text-left">
                <span className="font-semibold">{p.n}</span><span className="text-xs text-mute">{catLabel(p.c, t)} · {placeArea(p)}</span>
              </button>
            ))}
          </>
        )}
      </section>

      {/* Quoi ? */}
      {place && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-mute">{t.what}</h2>
          {menu.length > 8 && <input value={dishQ} onChange={(e) => setDishQ(e.target.value)} placeholder={t.searchMenu} aria-label={t.searchMenu} className={field} />}
          {menu.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {dishChoices.map((d) => <button key={d.id} onClick={() => { setDish(dish?.id === d.id ? null : d); setNewDish(""); }} aria-pressed={dish?.id === d.id} className={chip(dish?.id === d.id)}>{d.name}</button>)}
            </div>
          )}
          <input value={newDish} onChange={(e) => { setNewDish(e.target.value); setDish(null); }} maxLength={80}
            placeholder={menu.length ? t.otherDish : t.dishNamePh} aria-label={t.newDishName} className={field} />
        </section>
      )}

      {/* Note + petit mot */}
      {place && dishName.length >= 2 && (
        <section className="flex flex-col gap-3">
          <div className="rounded-2xl border border-line bg-night-2 px-3 py-1"><StarsInput label={t.yourRating} value={rating} onChange={setRating} /></div>
          <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={140} placeholder={t.friendNotePh} aria-label={t.friendNote} className={field} />
          <button onClick={() => setMore(!more)} className="self-start text-sm text-leaf-soft">{more ? t.lessDetails : t.moreDetails}</button>
          {more && (
            <div className="rounded-2xl border border-line bg-night-2 px-3 py-1">
              <StarsInput label={t.ambiance} value={ambiance} onChange={setAmbiance} />
              <StarsInput label={t.service} value={service} onChange={setService} />
            </div>
          )}
        </section>
      )}

      {err && <p role="alert" className="text-center text-sm text-leaf-soft">{err}</p>}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-4 pb-2">
        <button onClick={publish} disabled={!ready || busy}
          className="min-h-13 w-full rounded-full bg-leaf-soft py-3.5 font-semibold text-night shadow-lg disabled:opacity-40">
          {busy ? t.saving : ready ? t.publish : !place ? t.pickPlace : dishName.length < 2 ? t.pickDish : t.pickRating}
        </button>
      </div>
    </div>
  );
}
