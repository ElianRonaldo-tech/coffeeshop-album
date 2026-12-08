"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePlaces, dishesForPlace, dishById, distanceKm, placeArea, isDrink, type Dish } from "@/lib/data";
import { useMyPosition } from "@/lib/geo";
import { useApp } from "@/components/Providers";
import { BackLink } from "@/components/BackLink";
import { StarsInput } from "@/components/Stars";
import { MiniCard, catLabel } from "@/components/GameCard";
import { PlaceStamp } from "@/components/Art";
import { supabase } from "@/lib/supabase";
import { shrinkImage } from "@/lib/image";
import { fmt } from "@/lib/i18n";

/** Distance max (mètres) pour qu'une visite soit « vérifiée ». */
const VERIFY_RADIUS_M = 150;
const NEW_CATS = ["burger", "kebab", "tacos", "pizza", "sandwich", "poulet", "frites", "assiette", "bowl", "salade", "pates", "dessert", "autre"];
const input = "min-h-11 rounded-xl border border-line-2 bg-night-2 px-3 text-ink placeholder:text-dim focus:border-leaf focus:outline-none";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Item = { key: string; dishId: string | null; name: string; category: string; drink: boolean; price: string; rating: number; comment: string };

export function MealForm() {
  const { t, session, authReady, refreshTastings, refreshUserDishes } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const placeId = sp.get("place") ?? "";
  const preDish = sp.get("dish");
  const data = usePlaces();
  const place = data?.byId.get(placeId) ?? null;
  const { pos, state: geo, ask } = useMyPosition();

  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [nd, setNd] = useState({ name: "", category: "burger", drink: false, price: "" });
  const [ambiance, setAmbiance] = useState(0);
  const [service, setService] = useState(0);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const [anon, setAnon] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Dish[] | null>(null);
  const asked = useRef(false);

  useEffect(() => { if (authReady && !session) router.replace(`/login?next=${encodeURIComponent(`/repas?${sp.toString()}`)}`); }, [authReady, session, router, sp]);
  useEffect(() => { if (!asked.current) { asked.current = true; ask(); } }, [ask]);
  useEffect(() => {
    if (!preDish || items.length) return;
    const d = dishById(preDish);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (d) setItems([{ key: d.id, dishId: d.id, name: d.name, category: d.category, drink: isDrink(d), price: "", rating: 0, comment: "" }]);
  }, [preDish, items.length]);

  const menu = useMemo(() => (place ? dishesForPlace(place) : []), [place]);
  const choices = useMemo(() => {
    const n = norm(q.trim());
    return menu.filter((d) => !items.some((i) => i.dishId === d.id) && (!n || norm(d.name).includes(n))).slice(0, 24);
  }, [menu, q, items]);

  if (!data) return <div className="p-8 text-mute">…</div>;
  if (!place) return <div className="flex flex-col gap-4 px-4 pt-6"><BackLink /><p className="text-mute">{t.placeNotFound}</p><Link href="/add" className="text-leaf-soft">{t.addTitle} →</Link></div>;

  const dist = pos ? Math.round(distanceKm(pos, place) * 1000) : null;
  const verified = dist != null && dist <= VERIFY_RADIUS_M;

  const addKnown = (d: Dish) => setItems((xs) => [...xs, { key: d.id, dishId: d.id, name: d.name, category: d.category, drink: isDrink(d), price: "", rating: 0, comment: "" }]);
  const addNew = () => {
    const name = nd.name.trim();
    if (name.length < 2) return;
    setItems((xs) => [...xs, { key: `new-${Date.now()}`, dishId: null, name, category: nd.drink ? "boisson" : nd.category, drink: nd.drink, price: nd.price, rating: 0, comment: "" }]);
    setNd({ name: "", category: nd.category, drink: false, price: "" }); setAdding(false);
  };
  const upd = (key: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function onPhoto(f: File | undefined) {
    if (!f) return;
    try { const b = await shrinkImage(f); setPhoto(b); setPreview(URL.createObjectURL(b)); } catch { setErr(t.photoError); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !session) return;
    if (!items.length) { setErr(t.needOneItem); return; }
    setBusy(true); setErr(null);
    try {
      const uid = session.user.id;
      // 1. Plats absents de la carte : on les crée (en attente de validation)
      const created: Record<string, string> = {};
      for (const it of items.filter((i) => !i.dishId)) {
        const price = it.price ? Number(it.price.replace(",", ".")) : null;
        const { data: row, error } = await supabase.from("user_dishes").insert({
          place_id: place!.id, name: it.name, category: it.drink ? "boisson" : it.category, is_drink: it.drink, price: Number.isFinite(price) ? price : null,
        }).select("id").single();
        if (error) throw error;
        created[it.key] = row.id;
      }
      // 2. Photo
      let photo_path: string | null = null;
      if (photo) {
        photo_path = `${uid}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from("meal-photos").upload(photo_path, photo, { contentType: "image/jpeg" });
        if (up.error) throw up.error;
      }
      // 3. Repas
      const { data: meal, error: mErr } = await supabase.from("meals").insert({
        place_id: place!.id, ambiance: ambiance || null, service: service || null,
        comment: comment.trim() || null, private_note: note.trim() || null, photo_path, anonymous: anon,
        verified, distance_m: dist,
      }).select("id").single();
      if (mErr) throw mErr;
      // 4. Plats et boissons notés
      const rows = items.map((it) => ({ meal_id: meal.id, dish_id: it.dishId ?? created[it.key], is_drink: it.drink, rating: it.rating || null, comment: it.comment.trim() || null }));
      const { error: iErr } = await supabase.from("meal_items").insert(rows);
      if (iErr) throw iErr;
      await Promise.all([refreshUserDishes(), refreshTastings()]);
      setDone(rows.map((r) => dishById(r.dish_id)).filter(Boolean) as Dish[]);
      window.scrollTo({ top: 0 });
    } catch (x) {
      console.error(x);
      setErr(t.mealError);
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-5 px-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <h1 className="font-display text-3xl font-bold">{t.mealSaved}</h1>
        <p className="text-sm text-mute">{fmt(t.mealSavedSub, { n: done.length, place: place.n })}{verified ? ` ${t.mealVerified}` : ""}</p>
        <div className="grid grid-cols-3 gap-2.5">{done.map((d, i) => <MiniCard key={d.id} d={d} place={place} reveal={i} />)}</div>
        <Link href="/album" className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft font-semibold text-night">{t.seeAlbum}</Link>
        <Link href={`/resto?id=${encodeURIComponent(place.id)}`} className="text-center text-sm text-leaf-soft">@ {place.n} →</Link>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <header className="flex items-center gap-3">
        <PlaceStamp place={place} size={56} />
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-tight">{t.rateMeal}</h1>
          <p className="truncate text-sm text-mute">{place.n} · {placeArea(place)}</p>
        </div>
      </header>

      {/* Preuve de visite */}
      <div className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-sm ${verified ? "border-leaf/40 bg-leaf/10" : "border-dashed border-line-2"}`}>
        <span>{geo === "asking" ? t.geoChecking : verified ? `✓ ${t.verifiedHere}` : dist != null ? fmt(t.tooFar, { m: dist > 2000 ? `${(dist / 1000).toFixed(1).replace(".", ",")} km` : `${dist} m` }) : t.geoUnknown}</span>
        {!verified && geo !== "asking" && <button type="button" onClick={() => ask()} className="min-h-10 shrink-0 rounded-full border border-line-2 px-3 text-xs font-semibold">{t.retry}</button>}
      </div>

      {/* Ce qui a été mangé et bu */}
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-bold">{t.whatYouAte}</h2>
        {items.map((it) => (
          <div key={it.key} className="flex flex-col gap-2 rounded-2xl border border-line-2 bg-panel p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><div className="font-semibold">{it.name}</div><div className="text-xs text-mute">{catLabel(it.category, t)}{!it.dishId ? ` · ${t.newDish}` : ""}</div></div>
              <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))} className="min-h-9 px-2 text-xs text-mute underline">{t.remove}</button>
            </div>
            <StarsInput label={it.drink ? t.drinkRating : t.dishRating} value={it.rating} onChange={(n) => upd(it.key, { rating: n })} />
            <input value={it.comment} onChange={(e) => upd(it.key, { comment: e.target.value })} maxLength={500} placeholder={t.itemCommentPh} className={input} />
          </div>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={menu.length ? t.searchMenu : t.noMenuYet} aria-label={t.searchMenu} className={input} disabled={!menu.length} />
        {choices.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {choices.map((d) => (
              <button type="button" key={d.id} onClick={() => addKnown(d)} className="min-h-10 rounded-full border border-line-2 bg-night-2 px-3 text-sm">
                + {d.name}{d.pending ? " ·" : ""}
              </button>
            ))}
          </div>
        )}
        {adding ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-leaf/50 p-3">
            <input autoFocus value={nd.name} onChange={(e) => setNd({ ...nd, name: e.target.value })} maxLength={80} placeholder={t.newDishName} className={input} />
            <div className="flex gap-2">
              {[false, true].map((dr) => (
                <button key={String(dr)} type="button" onClick={() => setNd({ ...nd, drink: dr })} aria-pressed={nd.drink === dr}
                  className={`min-h-10 flex-1 rounded-full text-sm ${nd.drink === dr ? "bg-leaf-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>{dr ? t.aDrink : t.aDish}</button>
              ))}
            </div>
            {!nd.drink && (
              <select value={nd.category} onChange={(e) => setNd({ ...nd, category: e.target.value })} aria-label={t.category} className={input}>
                {NEW_CATS.map((c) => <option key={c} value={c}>{catLabel(c, t)}</option>)}
              </select>
            )}
            <input value={nd.price} onChange={(e) => setNd({ ...nd, price: e.target.value })} inputMode="decimal" placeholder={t.priceOptional} className={input} />
            <p className="text-xs text-mute">{t.newDishHint}</p>
            <div className="flex gap-2">
              <button type="button" onClick={addNew} className="min-h-11 flex-1 rounded-full bg-leaf-soft text-sm font-semibold text-night">{t.add}</button>
              <button type="button" onClick={() => setAdding(false)} className="min-h-11 rounded-full px-4 text-sm text-mute">{t.cancel}</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="min-h-11 rounded-full border border-dashed border-line-2 text-sm text-mute">{t.notOnMenu}</button>
        )}
      </section>

      {/* Le lieu */}
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-bold">{t.thePlace}</h2>
        <StarsInput label={t.ambiance} value={ambiance} onChange={setAmbiance} />
        <StarsInput label={t.service} value={service} onChange={setService} />
      </section>

      {/* Photo et avis */}
      <section className="flex flex-col gap-3">
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 text-sm text-mute">
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
          {preview ? t.changePhoto : `📷 ${t.addPhoto}`}
        </label>
        {preview && <img src={preview} alt={t.mealPhoto} className="max-h-64 w-full rounded-2xl object-cover" />}
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={2000} placeholder={t.publicReviewPh} aria-label={t.publicReview} className={`${input} py-3`} />
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder={t.privateNotePh} aria-label={t.privateNote} className={`${input} py-3`} />
        <fieldset className="flex gap-2">
          <legend className="mb-1.5 text-sm text-mute">{t.postAs}</legend>
          {[false, true].map((a) => (
            <button key={String(a)} type="button" onClick={() => setAnon(a)} aria-pressed={anon === a}
              className={`min-h-10 flex-1 rounded-full text-sm ${anon === a ? "bg-neon-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>{a ? t.anonymous : t.signed}</button>
          ))}
        </fieldset>
      </section>

      {err && <p role="alert" className="text-center text-sm text-leaf-soft">{err}</p>}
      <button disabled={busy || !items.length} className="sticky bottom-24 min-h-12 rounded-full bg-leaf-soft font-semibold text-night shadow-lg disabled:opacity-50">
        {busy ? t.saving : items.length ? fmt(t.saveMeal, { n: items.length }) : t.needOneItem}
      </button>
    </form>
  );
}
