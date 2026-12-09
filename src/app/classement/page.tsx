"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { UserPic } from "@/components/UserPic";
import { BackLink } from "@/components/BackLink";
import { StarsView } from "@/components/Stars";
import { DishTile } from "@/components/DishTile";
import { PlacePhoto } from "@/components/PlaceMedia";
import { loadDishesOfWeek, loadLeaderboard, type LeaderRow, type WeekDish } from "@/lib/social";
import { dishById, usePlaces } from "@/lib/data";
import { fmt } from "@/lib/i18n";

const PERIODS = [7, 30, 0] as const;

export default function RankingPage() {
  const { t, session, authReady } = useApp();
  const places = usePlaces();
  const [days, setDays] = useState<(typeof PERIODS)[number]>(7);
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [week, setWeek] = useState<WeekDish[]>([]);
  useEffect(() => { loadDishesOfWeek().then(setWeek); }, []);
  useEffect(() => { if (session) loadLeaderboard(days).then(setRows); }, [session, days]);

  const podium = rows?.slice(0, 3) ?? [];
  const rest = rows?.slice(3) ?? [];
  const label = (d: number) => (d === 7 ? t.thisWeek : d === 30 ? t.thisMonth : t.allTime);

  return (
    <div className="flex flex-col gap-6">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-night/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <BackLink />
        <h1 className="flex-1 text-center font-display text-xl font-bold">{t.ranking}</h1>
        <span className="w-16" aria-hidden="true" />
      </header>

      {/* Plat de la semaine */}
      {week.length > 0 && (() => {
        const top = week.map((w) => ({ w, d: dishById(w.dish_id) })).filter((x) => x.d);
        if (!top.length) return null;
        const first = top[0]; const place = places?.byId.get(first.d!.placeId);
        return (
          <section className="flex flex-col gap-3 px-4">
            <h2 className="font-display text-lg font-bold">🏅 {t.dishOfWeek}</h2>
            <Link href={`/plat?id=${encodeURIComponent(first.d!.id)}`} className="relative overflow-hidden rounded-3xl shadow-lg">
              <div className="aspect-[16/10] w-full">{place ? <PlacePhoto place={place} className="h-full w-full" /> : <DishTile dish={first.d!} />}</div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-x-4 bottom-3 text-white">
                <p className="font-display text-2xl font-bold leading-tight">{first.d!.name}</p>
                <p className="text-sm text-white/85">{place?.n}</p>
                <div className="mt-1 flex items-center gap-2"><StarsView value={Number(first.w.avg_rating)} size={15} /><span className="text-xs">{fmt(t.nRatings, { n: first.w.ratings })}</span></div>
              </div>
            </Link>
            {top.length > 1 && (
              <ol className="flex flex-col gap-1">
                {top.slice(1, 6).map(({ w, d }, i) => (
                  <li key={w.dish_id}>
                    <Link href={`/plat?id=${encodeURIComponent(d!.id)}`} className="flex items-center gap-3 rounded-2xl px-1 py-1.5 active:bg-panel">
                      <span className="w-5 text-center font-display font-bold text-mute">{i + 2}</span>
                      <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl"><DishTile dish={d!} compact iconOnly /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{d!.name}</span><span className="block truncate text-xs text-mute">{places?.byId.get(d!.placeId)?.n}</span></span>
                      <StarsView value={Number(w.avg_rating)} size={12} />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })()}

      {/* Classement des amis */}
      <section className="flex flex-col gap-3 px-4">
        <h2 className="font-display text-lg font-bold">🍔 {t.biggestEaters}</h2>
        <div className="flex gap-1 rounded-full bg-panel p-1 ring-1 ring-line" role="tablist">
          {PERIODS.map((d) => (
            <button key={d} role="tab" aria-selected={days === d} onClick={() => setDays(d)}
              className={`min-h-9 flex-1 rounded-full text-sm ${days === d ? "bg-leaf-soft font-semibold text-night shadow" : "text-mute"}`}>{label(d)}</button>
          ))}
        </div>
        {!session && authReady && <Link href="/login?next=/classement" className="rounded-2xl bg-panel p-4 text-center text-sm text-leaf-soft">{t.rankingLogin}</Link>}
        {session && rows === null && <p className="py-8 text-center text-mute">…</p>}
        {podium.length > 0 && (
          <div className="grid grid-cols-3 items-end gap-2 pt-4">
            {[podium[1], podium[0], podium[2]].map((r, i) => r ? (
              <Link key={r.user_id} href={`/u?p=${encodeURIComponent(r.pseudo)}`} className="flex flex-col items-center gap-1.5">
                <span className="relative">
                  <UserPic photo={r.photo} avatar={r.avatar} size={i === 1 ? 76 : 60} name={r.pseudo} ring={r.me} />
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-xl">{i === 1 ? "🥇" : i === 0 ? "🥈" : "🥉"}</span>
                </span>
                <span className="max-w-full truncate text-sm font-semibold">{r.pseudo}</span>
                <span className={`flex w-full flex-col items-center justify-end rounded-t-2xl ${i === 1 ? "h-24 bg-leaf-soft text-night" : i === 0 ? "h-16 bg-panel ring-1 ring-line" : "h-12 bg-panel ring-1 ring-line"}`}>
                  <span className="font-display text-xl font-bold">{r.meals}</span>
                  <span className="pb-1.5 text-[10px] opacity-80">{t.mealsShort}</span>
                </span>
              </Link>
            ) : <span key={i} />)}
          </div>
        )}
        <ol className="flex flex-col">
          {rest.map((r, i) => (
            <li key={r.user_id}>
              <Link href={`/u?p=${encodeURIComponent(r.pseudo)}`} className={`flex items-center gap-3 rounded-2xl px-2 py-2 ${r.me ? "bg-leaf/10 ring-1 ring-leaf/40" : "active:bg-panel"}`}>
                <span className="w-6 text-center font-display font-bold text-mute">{i + 4}</span>
                <UserPic photo={r.photo} avatar={r.avatar} size={40} name={r.pseudo} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.pseudo}{r.me ? ` (${t.you})` : ""}</span>
                  <span className="block text-xs text-mute">{fmt(t.rankLine, { d: r.dishes, p: r.places })}</span></span>
                <span className="font-display text-lg font-bold">{r.meals}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
