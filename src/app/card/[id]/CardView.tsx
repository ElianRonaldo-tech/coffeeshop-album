"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { productById, shopById, priceLabel } from "@/lib/data";
import { useApp } from "@/components/Providers";
import { BigCard } from "@/components/GameCard";
import { BackLink } from "@/components/BackLink";
import { supabase, type PublicReview } from "@/lib/supabase";
import { TastingForm } from "./TastingForm";
import { Avatar } from "@/components/avatar/Avatar";
import { normalizeAvatar } from "@/components/avatar/options";

export function CardView({ id }: { id: string }) {
  const { t, session, lang } = useApp();
  const p = productById.get(id)!;
  const shop = shopById.get(p.shopId)!;
  const [reviews, setReviews] = useState<PublicReview[]>([]);

  const loadReviews = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.rpc("get_reviews", { p_product_id: id });
    setReviews((data as PublicReview[]) ?? []);
  }, [id]);
  useEffect(() => { loadReviews(); }, [loadReviews]);

  const rows: [string, string | null][] = [
    [t.price, p.price ? `${p.price}${p.pricePerGram ? ` (${priceLabel(p)})` : ""}` : priceLabel(p)],
    [t.strength, p.thc ? `THC ${p.thc}%` : null],
    [t.shopSays, p.description],
    [t.brand, p.brand],
    [t.source, p.menuDate ? `Menu · ${p.menuDate}` : null],
  ];

  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <BackLink />
      <BigCard p={p} />
      <Link href={`/shop/${shop.slug}`} className="text-center text-sm text-leaf-soft">@ {shop.name} →</Link>

      <dl className="flex flex-col gap-2 rounded-2xl border border-line bg-night-2 p-4 text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-mute">{k}</dt><dd>{v}</dd></div>
        ))}
        {p.toCheck && <div className="text-xs text-neon-soft">⚠ {t.toCheck}</div>}
      </dl>

      {session ? (
        <TastingForm productId={id} onSaved={loadReviews} />
      ) : (
        <Link href={`/login?next=/card/${id}`} className="flex min-h-12 items-center justify-center rounded-full bg-leaf-soft px-5 text-center font-semibold text-night">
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
            <div className="mt-1 font-mono text-xs text-leaf-soft">
              {r.taste ? `${t.taste} ${r.taste}/5` : ""}{r.taste && r.effect ? " · " : ""}{r.effect ? `${t.effect} ${r.effect}/5` : ""}
            </div>
            <p className="mt-2 whitespace-pre-line text-sm">{r.review}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
