"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./Providers";

const icons = {
  map: <><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" /><path d="M9 4v14M15 6v14" /></>,
  feed: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M3.5 15l5-4 4 3 3-2 5 4" /><circle cx="15.5" cy="8.5" r="1.5" /></>,
  album: <><rect x="4" y="3" width="11" height="15" rx="2" /><path d="M9 21h9a2 2 0 0 0 2-2V7" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
};

/** Barre du bas : uniquement des icônes, le bouton photo au centre. */
export function TabBar() {
  const { t } = useApp();
  const path = usePathname();
  const tab = (href: string, label: string, icon: React.ReactNode, active: boolean) => (
    <Link key={href} href={href} aria-label={label} aria-current={active ? "page" : undefined}
      className={`grid h-12 w-12 place-items-center rounded-2xl transition ${active ? "text-leaf-soft" : "text-dim"}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
    </Link>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center justify-around px-3 py-1.5">
        {tab("/", t.tabExplore, icons.map, path === "/" || path.startsWith("/resto"))}
        {tab("/fil", t.tabFeed, icons.feed, path.startsWith("/fil"))}
        <Link href="/poster" aria-label={t.tabAdd}
          className="grid h-12 w-14 place-items-center rounded-2xl bg-leaf-soft text-night shadow-[0_4px_14px_rgba(194,47,37,0.35)] active:scale-95">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
        </Link>
        {tab("/album", t.tabAlbum, icons.album, path.startsWith("/album") || path.startsWith("/plat"))}
        {tab("/profile", t.tabProfile, icons.profile, path.startsWith("/profile") || path.startsWith("/u") || path.startsWith("/login"))}
      </div>
    </nav>
  );
}
