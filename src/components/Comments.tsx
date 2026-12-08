"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { UserPic } from "./UserPic";
import { supabase } from "@/lib/supabase";
import { ago, type Comment } from "@/lib/social";

/** Commentaires d'un repas, avec la zone pour écrire. */
export function Comments({ mealId, onCount }: { mealId: string; onCount?: (n: number) => void }) {
  const { t, lang, session } = useApp();
  const [list, setList] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    if (!supabase) return;
    const r = await supabase.rpc("meal_comments_list", { p_meal: mealId });
    const l = (r.data as Comment[]) ?? [];
    setList(l); onCount?.(l.length);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [mealId]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !session || !body.trim()) return;
    setBusy(true);
    await supabase.from("meal_comments").insert({ meal_id: mealId, user_id: session.user.id, body: body.trim() });
    setBody(""); setBusy(false); load();
  }
  return (
    <>
      <ul className="flex-1 overflow-y-auto px-4">
        {list.length === 0 && <li className="py-6 text-center text-sm text-mute">{t.noComments}</li>}
        {list.map((c) => (
          <li key={c.id} className="flex gap-2.5 py-2">
            <Link href={`/u?p=${encodeURIComponent(c.pseudo)}`}><UserPic photo={c.photo} avatar={c.avatar} size={32} name={c.pseudo} /></Link>
            <p className="text-sm"><span className="font-semibold">{c.pseudo}</span> {c.body}<span className="block text-[11px] text-dim">{ago(c.created_at, lang)}</span></p>
          </li>
        ))}
      </ul>
      {session && (
        <form onSubmit={send} className="flex gap-2 border-t border-line px-4 py-3">
          <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={t.addComment} aria-label={t.addComment}
            className="min-h-11 flex-1 rounded-full border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
          <button disabled={busy || !body.trim()} className="min-h-11 px-3 font-semibold text-leaf-soft disabled:opacity-40">{t.send}</button>
        </form>
      )}
    </>
  );
}
