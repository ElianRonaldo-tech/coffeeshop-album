"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { PostCard, MiamIcon } from "@/components/PostCard";
import { Sheet } from "@/components/Sheet";
import { Comments } from "@/components/Comments";
import { PeopleSearch } from "@/components/PeopleSearch";
import { loadFeed, notificationsUnread, unreadCount, type FeedItem } from "@/lib/social";
import { HeartIcon } from "@/lib/favorites";
import { APP_NAME } from "@/config/brand";
import { PostSkeleton } from "@/components/Skeleton";
import { usePullToRefresh } from "@/components/usePullToRefresh";

export default function FeedPage() {
  const { t, session, authReady } = useApp();
  const [posts, setPosts] = useState<FeedItem[] | null>(null);
  const [more, setMore] = useState(true);
  const [open, setOpen] = useState<FeedItem | null>(null);
  const [people, setPeople] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notifs, setNotifs] = useState(0);

  const [tick, setTick] = useState(0);
  const pull = usePullToRefresh(() => setTick((n) => n + 1));
  useEffect(() => {
    if (!session) return;
    loadFeed().then((p) => { setPosts(p); setMore(p.length === 20); });
    unreadCount().then(setUnread);
    notificationsUnread().then(setNotifs);
  }, [session, tick]);

  async function next() {
    if (!posts?.length) return;
    const p = await loadFeed(posts[posts.length - 1].eaten_at);
    setPosts([...posts, ...p]); setMore(p.length === 20);
  }

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-night/95 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <h1 className="font-display text-2xl font-bold">{APP_NAME}</h1>
        <div className="-mr-2 flex items-center">
          <Link href="/classement" aria-label={t.ranking} className="grid h-11 w-10 place-items-center rounded-full">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4c0 3 1.5 4.5 3.5 4.7M17 6h3c0 3-1.5 4.5-3.5 4.7M12 14v3M8 20h8l-1-3H9z" /></svg>
          </Link>
          <Link href="/notifs" aria-label={notifs ? `${t.activity} (${notifs})` : t.activity} className="relative grid h-11 w-10 place-items-center rounded-full">
            <HeartIcon on={false} size={24} />
            {notifs > 0 && <span className="absolute right-0 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-leaf px-1 text-[10px] font-bold text-night">{notifs > 99 ? "99+" : notifs}</span>}
          </Link>
          <button onClick={() => setPeople(true)} aria-label={t.findFriends} className="grid h-11 w-10 place-items-center rounded-full">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M18 8v6M15 11h6" /></svg>
          </button>
          <Link href="/messages" aria-label={unread ? `${t.messages} (${unread})` : t.messages} className="relative grid h-11 w-10 place-items-center rounded-full">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M21 3L3 10.5l7 2.5 2.5 7z" /><path d="M10 13l5-5" strokeLinecap="round" /></svg>
            {unread > 0 && <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-leaf px-1 text-[10px] font-bold text-night">{unread > 99 ? "99+" : unread}</span>}
          </Link>
        </div>
      </header>
      {pull > 0 && <div className="flex justify-center overflow-hidden text-leaf-soft" style={{ height: pull }} aria-hidden="true"><span className={`mt-auto mb-2 inline-block ${pull >= 70 ? "animate-spin" : ""}`} style={{ transform: `rotate(${pull * 4}deg)` }}><MiamIcon on={pull >= 70} size={26} /></span></div>}
      {!session && authReady && (
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p className="text-mute">{t.feedLogin}</p>
          <Link href="/login?next=/fil" className="rounded-full bg-leaf-soft px-6 py-3 font-semibold text-night">{t.signup}</Link>
        </div>
      )}
      {session && posts === null && <><PostSkeleton /><PostSkeleton /></>}
      {session && posts?.length === 0 && (
        <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
          <p className="font-display text-xl font-bold">{t.feedEmptyTitle}</p>
          <p className="text-sm text-mute">{t.feedEmptyBody}</p>
          <button onClick={() => setPeople(true)} className="rounded-full bg-leaf-soft px-6 py-3 font-semibold text-night">{t.findFriends}</button>
          <Link href="/poster" className="text-sm text-leaf-soft">{t.postFirst}</Link>
        </div>
      )}
      {posts?.map((p) => <PostCard key={p.id} post={p} onComments={setOpen} />)}
      {more && posts && posts.length > 0 && <button onClick={next} className="py-6 text-sm text-leaf-soft">{t.loadMore}</button>}

      {open && <Sheet title={t.comments} onClose={() => setOpen(null)}>
        <Comments mealId={open.id} onCount={(n) => setPosts((ps) => ps?.map((x) => (x.id === open.id ? { ...x, comments: n } : x)) ?? null)} />
      </Sheet>}
      {people && <Sheet title={t.findFriends} onClose={() => setPeople(false)}><PeopleSearch /></Sheet>}
    </div>
  );
}
