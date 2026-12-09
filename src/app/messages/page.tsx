"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { UserPic } from "@/components/UserPic";
import { BackLink } from "@/components/BackLink";
import { RowSkeleton } from "@/components/Skeleton";
import { ago, loadConversations, type Conversation } from "@/lib/social";

export default function MessagesPage() {
  const { t, lang, session, authReady } = useApp();
  const [list, setList] = useState<Conversation[] | null>(null);
  useEffect(() => { if (session) loadConversations().then(setList); }, [session]);

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-night/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <BackLink />
        <h1 className="flex-1 text-center font-display text-xl font-bold">{t.messages}</h1>
        <span className="w-16" aria-hidden="true" />
      </header>
      {!session && authReady && (
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <Link href="/login?next=/messages" className="rounded-full bg-leaf-soft px-6 py-3 font-semibold text-night">{t.signup}</Link>
        </div>
      )}
      {session && list === null && <RowSkeleton />}
      {list?.length === 0 && <p className="px-8 py-16 text-center text-sm text-mute">{t.noConversations}</p>}
      <ul>
        {list?.map((c) => (
          <li key={c.other_id}>
            <Link href={`/messages/chat?p=${encodeURIComponent(c.pseudo)}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-panel">
              <UserPic photo={c.photo} avatar={c.avatar} size={52} name={c.pseudo} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="flex items-baseline gap-2"><span className={`min-w-0 flex-1 truncate text-sm ${c.unread ? "font-bold" : "font-semibold"}`}>{c.pseudo}</span>
                  <span className={`shrink-0 text-xs ${c.unread ? "font-semibold text-leaf-soft" : "text-dim"}`}>{ago(c.last_at, lang)}</span></p>
                <p className={`truncate text-sm ${c.unread ? "font-semibold text-ink" : "text-mute"}`}>
                  {c.last_mine ? `${t.you} : ` : ""}{c.last_body}
                </p>
              </div>
              {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-leaf px-1.5 text-[11px] font-bold text-night">{c.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
