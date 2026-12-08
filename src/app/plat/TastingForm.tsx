"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { supabase } from "@/lib/supabase";
import { StarsInput } from "@/components/Stars";

export function TastingForm({ dishId, onSaved }: { dishId: string; onSaved: () => void }) {
  const { t, session, tastings, refreshTastings } = useApp();
  const existing = tastings.get(dishId);
  const [open, setOpen] = useState(false);
  const [taste, setTaste] = useState(0);
  const [note, setNote] = useState("");
  const [review, setReview] = useState("");
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setTaste(existing?.taste ?? 0);
    setNote(existing?.private_note ?? ""); setReview(existing?.review ?? ""); setAnon(existing?.anonymous ?? false);
  }, [existing]);

  if (!supabase || !session) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const row = {
      user_id: session!.user.id, product_id: dishId,
      taste: taste || null,
      private_note: note.trim() || null, review: review.trim() || null,
      review_public: !!review.trim(), anonymous: anon,
    };
    const { error } = await supabase!.from("tastings").upsert(row, { onConflict: "user_id,product_id" });
    setBusy(false);
    if (error) { setMsg(t.error); return; }
    setMsg(existing ? t.updated : t.saved);
    setOpen(false);
    await refreshTastings(); onSaved();
  }
  async function remove() {
    if (!existing) return;
    setBusy(true);
    await supabase!.from("tastings").delete().eq("id", existing.id);
    setBusy(false); setOpen(false);
    await refreshTastings(); onSaved();
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        {msg && <div role="status" className="rounded-2xl border border-leaf/30 bg-leaf/10 p-3 text-center text-sm">{msg}</div>}
        <button onClick={() => setOpen(true)}
          className={`min-h-12 rounded-full px-5 font-semibold ${existing ? "border border-line-2 text-ink" : "bg-leaf-soft text-night shadow-[0_0_20px_rgba(224,69,58,0.35)]"}`}>
          {existing ? t.editMyCard : t.addToAlbum}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-2xl border border-line-2 bg-panel p-4">
      <h2 className="font-display text-lg font-bold">{t.yourRating}</h2>
      {/* Demi-étoiles activées à l'étape 2 (nouvelle base des repas). */}
      <StarsInput label={t.dishRating} value={taste} onChange={setTaste} half={false} />
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-mute">{t.privateNote}</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.privateNotePh} rows={2} maxLength={1000}
          className="rounded-xl border border-line-2 bg-night-2 p-3 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-mute">{t.publicReview}</span>
        <textarea value={review} onChange={(e) => setReview(e.target.value)} placeholder={t.publicReviewPh} rows={3} maxLength={2000}
          className="rounded-xl border border-line-2 bg-night-2 p-3 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
      </label>
      {review.trim() && (
        <fieldset className="flex gap-2">
          <legend className="mb-1.5 text-sm text-mute">{t.postAs}</legend>
          {[false, true].map((a) => (
            <button key={String(a)} type="button" onClick={() => setAnon(a)} aria-pressed={anon === a}
              className={`min-h-10 flex-1 rounded-full text-sm ${anon === a ? "bg-neon-soft font-semibold text-night" : "border border-line-2 text-mute"}`}>
              {a ? t.anonymous : t.signed}
            </button>
          ))}
        </fieldset>
      )}
      <button disabled={busy} className="min-h-12 rounded-full bg-leaf-soft font-semibold text-night disabled:opacity-60">{busy ? t.saving : t.save}</button>
      {existing && <button type="button" onClick={remove} disabled={busy} className="min-h-11 text-sm text-mute underline">{t.removeFromAlbum}</button>}
      {msg && <p role="status" className="text-center text-sm text-neon-soft">{msg}</p>}
    </form>
  );
}
