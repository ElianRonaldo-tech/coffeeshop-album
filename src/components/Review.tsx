"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useApp } from "./Providers";
import { StarsView } from "./Stars";
import { Avatar } from "./avatar/Avatar";
import { normalizeAvatar } from "./avatar/options";
import { photoUrl, type DishReview } from "@/lib/supabase";

/** Un avis : auteur (ou anonyme), date, badge visite vérifiée, notes, texte, photo. */
export function ReviewCard({ r, children }: { r: DishReview; children?: React.ReactNode }) {
  const { t, lang } = useApp();
  const photo = photoUrl(r.photo_path);
  return (
    <article className="flex flex-col gap-2 rounded-2xl border border-line bg-night-2 p-4">
      <div className="flex items-center gap-2.5 text-xs text-mute">
        {r.pseudo ? (
          <Link href={`/u?p=${encodeURIComponent(r.pseudo)}`} className="flex items-center gap-2 font-semibold text-ink">
            <Avatar config={normalizeAvatar(r.avatar)} size={32} title={r.pseudo} />{r.pseudo}
          </Link>
        ) : (
          <span className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-ink/10 font-display text-ink">?</span>{t.anonymousUser}</span>
        )}
        {r.verified && <span className="rounded-full bg-leaf/10 px-2 py-0.5 text-[10px] font-semibold text-leaf-soft">✓ {t.verifiedVisit}</span>}
        <span className="ml-auto">{new Date(r.eaten_at).toLocaleDateString(lang)}</span>
      </div>
      {r.rating != null && <StarsView value={Number(r.rating)} />}
      {children}
      {r.comment && <p className="whitespace-pre-line text-sm">{r.comment}</p>}
      {photo && <img src={photo} alt={t.mealPhoto} loading="lazy" className="max-h-72 w-full rounded-xl object-cover" />}
    </article>
  );
}
