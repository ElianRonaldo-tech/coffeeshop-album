"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { UserPic } from "./UserPic";
import { supabase } from "@/lib/supabase";
import { sendMessage, type Person } from "@/lib/social";
import type { Dish } from "@/lib/data";

type Friend = Person & { id: string };

/** « Recommande ce plat » : envoie le plat en message privé à un ou plusieurs amis. */
export function ShareDish({ dish, onDone }: { dish: Dish; onDone: () => void }) {
  const { t, session } = useApp();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [note, setNote] = useState(t.shareDefault);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!supabase || !session) return;
    const db = supabase;
    db.from("follows").select("followee_id").eq("follower_id", session.user.id).eq("status", "accepted").then(async ({ data }) => {
      const ids = (data ?? []).map((r) => r.followee_id as string);
      if (!ids.length) { setFriends([]); return; }
      const { data: ps } = await db.from("profiles").select("id, pseudo, avatar, photo_path").in("id", ids.slice(0, 200));
      setFriends(((ps ?? []) as { id: string; pseudo: string; avatar: unknown; photo_path: string | null }[])
        .map((p) => ({ id: p.id, pseudo: p.pseudo, avatar: p.avatar, photo: p.photo_path })).sort((a, b) => a.pseudo.localeCompare(b.pseudo)));
    });
  }, [session]);

  async function send() {
    const body = note.trim() || t.shareDefault;
    await Promise.all([...picked].map((id) => sendMessage(id, body, dish.id)));
    setSent(true); setTimeout(onDone, 900);
  }
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  if (sent) return <p className="px-4 py-10 text-center font-semibold text-leaf-soft">✓ {t.shareSent}</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-2">
        {friends === null && <p className="py-8 text-center text-mute">…</p>}
        {friends?.length === 0 && <p className="px-4 py-8 text-center text-sm text-mute">{t.shareNoFriends}</p>}
        <ul className="grid grid-cols-4 gap-y-3 py-2">
          {friends?.map((f) => (
            <li key={f.id}>
              <button onClick={() => toggle(f.id)} aria-pressed={picked.has(f.id)} className="flex w-full flex-col items-center gap-1">
                <span className="relative"><UserPic photo={f.photo} avatar={f.avatar} size={56} name={f.pseudo} ring={picked.has(f.id)} />
                  {picked.has(f.id) && <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-leaf-soft text-[11px] font-bold text-night ring-2 ring-night">✓</span>}</span>
                <span className="w-full truncate px-1 text-center text-[11px]">{f.pseudo}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 pt-2 pb-3">
        <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} aria-label={t.writeMessage}
          className="min-h-11 flex-1 rounded-full bg-panel px-4 text-sm ring-1 ring-line outline-none focus:ring-leaf" />
        <button onClick={send} disabled={!picked.size} className="min-h-11 rounded-full bg-leaf-soft px-4 text-sm font-semibold text-night disabled:opacity-40">
          {t.send}{picked.size > 1 ? ` (${picked.size})` : ""}
        </button>
      </div>
    </div>
  );
}
