"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { dishById, usePlaces } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { BigCard, catLabel } from "@/components/GameCard";
import { BackLink } from "@/components/BackLink";
import { StarsView } from "@/components/Stars";
import { supabase, type PublicReview } from "@/lib/supabase";
import { TastingForm } from "./TastingForm";
import { Avatar } from "@/components/avatar/Avatar";
import { normalizeAvatar } from "@/components/avatar/options";

export function DishView() {
  const { t, session, lang } = useApp();
  const id = useSearchParams().get("id") ?? "";
  const d = dishById(id);
  const places = usePlaces();
  const place = d ? places?.byId.get(d.placeId) ?? null : null;
  const [reviews, setReviews] = useState<PublicReview[]>([]);

  async function loadReviews() {
    if (!supabase || !id) return;
    const res = await supabase.rpc("get_reviews", { p_product_id: id });
    setReviews((res.data as PublicReview[]) ?? []);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadReviews(); }, [id]);

  if (!d) return <div className="flex flex-col gap-4 px-4 pt-6"><BackLink /><p className="text-mute">{t.dishNotFound}</p></div>;

  const rows: [string, string | null][] = [
    [t.category, catLabel(d.category, t)],
    [t.price, d.price != null ? `${String(d.price).replace(".", ",")} €${d.kind === "chain" ? ` (${t.indicative})` : ""}` : null],
    [t.description, d.description],
    [t.source, d.kind === "chain" ? t.sourceChain : d.kind === "signature" ? t.sourcePress : d.date ? `${t.sourceMenu} · ${d.date}` : t.sourceMenu],
  ];

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <BigCard d={d} place={place} />
      {place && <Link href={`/resto?id=${encodeURIComponent(place.id)}`} className="text-center text-sm text-leaf-soft">@ {place.n} →</Link>}

      <dl className="flex flex-col gap-2 rounded-2xl border border-line bg-night-2 p-4 text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-mute">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      {session ? (
        <TastingForm dishId={d.id} onSaved={loadReviews} />
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/plat?id=${d.id}`)}`} className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 text-center font-semibold text-night">
          {t.loginToAdd}
        </Link>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t.reviews}</h2>
        {reviews.length === 0 && <p className="text-sm text-mute">{t.noReviews}</p>}
        {reviews.map((r) => (
          <article key={r.id} className="rounded-2xl border border-line bg-night-2 p-4">
            <div className="flex items-center gap-2.5 text-xs text-mute">
              {r.pseudo ? (
                <Link href={`/u?p=${encodeURIComponent(r.pseudo)}`} className="flex items-center gap-2 font-semibold text-ink">
                  <Avatar config={normalizeAvatar(r.avatar)} size={32} title={r.pseudo} />{r.pseudo}
                </Link>
              ) : (
                <span className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-ink/10 font-display text-ink">?</span>{t.anonymousUser}</span>
              )}
              <span className="ml-auto">{new Date(r.created_at).toLocaleDateString(lang)}</span>
            </div>
            {r.taste ? <div className="mt-1.5"><StarsView value={r.taste} /></div> : null}
            <p className="mt-2 whitespace-pre-line text-sm">{r.review}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
