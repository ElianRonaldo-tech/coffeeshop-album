"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { UserPic } from "@/components/UserPic";
import { BackLink } from "@/components/BackLink";
import { DishTile } from "@/components/DishTile";
import { RowSkeleton } from "@/components/Skeleton";
import { MiamIcon } from "@/components/PostCard";
import { ago, loadNotifications, markNotificationsSeen, type Notif } from "@/lib/social";
import { photoUrl } from "@/lib/supabase";
import { dishById } from "@/lib/data";

/** Activité : miams, commentaires, nouveaux abonnés. Les miams sur un même repas sont regroupés. */
type Row = Notif & { others: number };
function group(list: Notif[]): Row[] {
  const out: Row[] = []; const byMeal = new Map<string, Row>();
  for (const n of list) {
    if (n.kind === "like" && n.meal_id) {
      const g = byMeal.get(n.meal_id);
      if (g) { g.others++; continue; }
      const r = { ...n, others: 0 }; byMeal.set(n.meal_id, r); out.push(r);
    } else out.push({ ...n, others: 0 });
  }
  return out;
}

export default function NotifsPage() {
  const { t, lang, session, authReady } = useApp();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!session) return;
    loadNotifications().then((l) => { setNow(Date.now()); setRows(group(l)); markNotificationsSeen(); });
  }, [session]);

  const text = (n: Row) => n.kind === "like" ? (n.others ? t.notifLikeMany.replace("{n}", String(n.others)) : t.notifLike)
    : n.kind === "comment" ? `${t.notifComment} « ${n.body} »` : n.kind === "request" ? t.notifRequest : t.notifFollow;
  const recent = rows?.filter((n) => now - new Date(n.created_at).getTime() < 3 * 86400_000) ?? [];
  const older = rows?.filter((n) => now - new Date(n.created_at).getTime() >= 3 * 86400_000) ?? [];

  const item = (n: Row, i: number) => {
    const d = n.dish_id ? dishById(n.dish_id) : null; const photo = photoUrl(n.meal_photo);
    return (
      <li key={i} className="flex items-center gap-3 px-4 py-2.5">
        <Link href={`/u?p=${encodeURIComponent(n.pseudo)}`} className="relative">
          <UserPic photo={n.photo} avatar={n.avatar} size={46} name={n.pseudo} />
          {n.kind === "like" && <span className="absolute -bottom-1 -right-1 rounded-full bg-night p-0.5"><MiamIcon on size={16} /></span>}
        </Link>
        <p className="min-w-0 flex-1 text-sm leading-snug">
          <Link href={`/u?p=${encodeURIComponent(n.pseudo)}`} className="font-semibold">{n.pseudo}</Link> {text(n)} <span className="text-dim">{ago(n.created_at, lang)}</span>
        </p>
        {n.meal_id ? (
          <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg">{photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <DishTile dish={d} compact iconOnly />}</span>
        ) : n.kind === "request" ? (
          <Link href="/profile" className="min-h-9 rounded-lg bg-leaf-soft px-3 py-2 text-xs font-semibold text-night">{t.see}</Link>
        ) : (
          <Link href={`/u?p=${encodeURIComponent(n.pseudo)}`} className="min-h-9 rounded-lg bg-panel px-3 py-2 text-xs font-semibold ring-1 ring-line">{t.see}</Link>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-night/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <BackLink />
        <h1 className="flex-1 text-center font-display text-xl font-bold">{t.activity}</h1>
        <span className="w-16" aria-hidden="true" />
      </header>
      {!session && authReady && <Link href="/login?next=/notifs" className="m-6 rounded-2xl bg-panel p-4 text-center text-sm text-leaf-soft">{t.signup}</Link>}
      {session && rows === null && <RowSkeleton n={8} />}
      {rows?.length === 0 && <p className="px-8 py-16 text-center text-sm text-mute">{t.noActivity}</p>}
      {recent.length > 0 && <><h2 className="px-4 pt-3 text-sm font-bold">{t.newest}</h2><ul>{recent.map(item)}</ul></>}
      {older.length > 0 && <><h2 className="px-4 pt-3 text-sm font-bold">{t.earlier}</h2><ul>{older.map(item)}</ul></>}
    </div>
  );
}
