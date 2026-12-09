"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/Providers";
import { UserPic } from "@/components/UserPic";
import { BackLink } from "@/components/BackLink";
import { supabase, type Profile } from "@/lib/supabase";
import { loadChat, sendMessage, type ChatMsg } from "@/lib/social";
import { dishById, usePlaces } from "@/lib/data";
import { DishTile } from "@/components/DishTile";

export function Chat() {
  const pseudo = useSearchParams().get("p") ?? "";
  const { t, lang, session } = useApp();
  const [other, setOther] = useState<Profile | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const places = usePlaces();

  useEffect(() => {
    if (!supabase || !session || !pseudo) return;
    supabase.from("profiles").select("*").ilike("pseudo", pseudo).maybeSingle().then(({ data }) => setOther((data as Profile) ?? null));
    loadChat(pseudo).then(setMsgs);
  }, [pseudo, session]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !other) return;
    setText(""); setError(false);
    const tmp: ChatMsg = { id: `tmp-${Date.now()}`, mine: true, body, dish_id: null, created_at: new Date().toISOString() };
    setMsgs((m) => [...(m ?? []), tmp]);
    if (!(await sendMessage(other.id, body))) { setError(true); setMsgs((m) => m?.filter((x) => x.id !== tmp.id) ?? null); setText(body); }
  }

  const time = (iso: string) => new Date(iso).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  const day = (iso: string) => new Date(iso).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" });

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-night/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <BackLink />
        <Link href={`/u?p=${encodeURIComponent(pseudo)}`} className="flex min-w-0 flex-1 items-center gap-2">
          <UserPic photo={other?.photo_path} avatar={other?.avatar} size={34} name={pseudo} />
          <span className="truncate font-semibold">{other?.pseudo ?? pseudo}</span>
        </Link>
      </header>

      <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
        {msgs === null && <p className="py-16 text-center text-mute">…</p>}
        {msgs?.map((m, i) => {
          const prev = msgs[i - 1];
          const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString();
          const dish = m.dish_id ? dishById(m.dish_id) : null;
          return (
            <div key={m.id} className="flex flex-col">
              {newDay && <p className="py-2 text-center text-[11px] text-dim">{day(m.created_at)}</p>}
              <div className={`flex max-w-[78%] flex-col gap-0.5 ${m.mine ? "self-end items-end" : "self-start items-start"}`}>
                {dish && (
                  <Link href={`/plat?id=${encodeURIComponent(dish.id)}`} className="flex w-56 items-center gap-2.5 overflow-hidden rounded-2xl bg-night-2 p-2 shadow-sm ring-1 ring-line">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl"><DishTile dish={dish} compact iconOnly /></span>
                    <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm font-semibold">{dish.name}</span>
                      <span className="block truncate text-xs text-mute">@ {places?.byId.get(dish.placeId)?.n}</span></span>
                  </Link>
                )}
                <p className={`whitespace-pre-line break-words rounded-3xl px-3.5 py-2 text-[15px] leading-snug ${m.mine ? "bg-leaf-soft text-night" : "bg-panel text-ink ring-1 ring-line"}`}>{m.body}</p>
                {(!msgs[i + 1] || msgs[i + 1].mine !== m.mine) && <span className="px-2 text-[10px] text-dim">{time(m.created_at)}</span>}
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      {error && <p className="px-4 pb-1 text-center text-xs text-leaf-soft">{t.cantMessage}</p>}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1000))} rows={1} placeholder={t.writeMessage} aria-label={t.writeMessage}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-3xl bg-panel px-4 py-2.5 text-[15px] ring-1 ring-line outline-none focus:ring-leaf" />
        <button type="submit" disabled={!text.trim() || !other} className="min-h-11 rounded-full bg-leaf-soft px-4 text-sm font-semibold text-night disabled:opacity-40">{t.send}</button>
      </form>
    </div>
  );
}
