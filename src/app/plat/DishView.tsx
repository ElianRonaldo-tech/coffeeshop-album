"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { dishById, usePlaces } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { BigCard, catLabel } from "@/components/GameCard";
import { BackLink } from "@/components/BackLink";
import { StarsView } from "@/components/Stars";
import { ReviewCard } from "@/components/Review";
import { supabase, type DishReview } from "@/lib/supabase";
import { fmt } from "@/lib/i18n";
import { Sheet } from "@/components/Sheet";
import { ShareDish } from "@/components/ShareDish";

export function DishView() {
  const { t, session, tastings, dishesVersion } = useApp();
  const id = useSearchParams().get("id") ?? "";
  const d = dishById(id);
  const places = usePlaces();
  const place = d ? places?.byId.get(d.placeId) ?? null : null;
  const [reviews, setReviews] = useState<DishReview[]>([]);
  const [stats, setStats] = useState<{ avg_rating: number | null; n: number } | null>(null);
  const [share, setShare] = useState(false);
  void dishesVersion;

  useEffect(() => {
    if (!supabase || !id) return;
    supabase.rpc("dish_reviews", { p_dish_id: id }).then((res) => setReviews((res.data as DishReview[]) ?? []));
    supabase.rpc("dish_stats", { p_dish_ids: [id] }).then((res) => setStats(((res.data as { avg_rating: number; n: number }[]) ?? [])[0] ?? { avg_rating: null, n: 0 }));
  }, [id]);

  if (!d) return <div className="flex flex-col gap-4 px-4 pt-6"><BackLink /><p className="text-mute">{places ? t.dishNotFound : "…"}</p></div>;

  const mine = tastings.get(d.id);
  const rows: [string, string | null][] = [
    [t.category, catLabel(d.category, t)],
    [t.price, d.price != null ? `${String(d.price).replace(".", ",")} €${d.kind === "chain" ? ` (${t.indicative})` : ""}` : null],
    [t.description, d.description],
    [t.source, d.kind === "chain" ? t.sourceChain : d.kind === "signature" ? t.sourcePress : d.kind === "user" ? (d.pending ? t.pendingDish : t.sourceUser) : d.date ? `${t.sourceMenu} · ${d.date}` : t.sourceMenu],
  ];
  const eatHref = `/poster?place=${encodeURIComponent(d.placeId)}&dish=${encodeURIComponent(d.id)}`;

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <BigCard d={d} place={place} />
      {place && <Link href={`/resto?id=${encodeURIComponent(place.id)}`} className="text-center text-sm text-leaf-soft">@ {place.n} →</Link>}

      <div className="flex items-center justify-between rounded-2xl border border-line bg-night-2 p-4">
        <div>
          <div className="text-xs text-mute">{t.communityRating}</div>
          {stats?.n ? <div className="flex items-center gap-2"><StarsView value={Number(stats.avg_rating)} size={18} /><span className="font-mono text-sm">{String(stats.avg_rating).replace(".", ",")}</span></div>
            : <div className="text-sm text-dim">{t.noRatingYet}</div>}
        </div>
        <span className="text-xs text-mute">{fmt(t.nRatings, { n: stats?.n ?? 0 })}</span>
      </div>

      <Link href={session ? eatHref : `/login?next=${encodeURIComponent(eatHref)}`}
        className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 text-center font-semibold text-night shadow-[0_0_20px_rgba(224,69,58,0.3)]">
        {mine ? fmt(t.ateAgain, { n: mine.times }) : t.iAteThis}
      </Link>
      {session && (
        <button onClick={() => setShare(true)} className="-mt-2 flex min-h-12 items-center justify-center gap-2 rounded-full bg-panel px-5 font-semibold ring-1 ring-line-2 active:scale-[.98]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M21 3L3 10.5l7 2.5 2.5 7z" /><path d="M10 13l5-5" strokeLinecap="round" /></svg>
          {t.recommendToFriend}
        </button>
      )}
      {share && <Sheet title={t.recommendToFriend} onClose={() => setShare(false)}><ShareDish dish={d} onDone={() => setShare(false)} /></Sheet>}

      <dl className="flex flex-col gap-2 rounded-2xl border border-line bg-night-2 p-4 text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-mute">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t.reviews}</h2>
        {reviews.length === 0 && <p className="text-sm text-mute">{t.noReviews}</p>}
        {reviews.map((r) => <ReviewCard key={r.id} r={r} />)}
      </section>
    </div>
  );
}
