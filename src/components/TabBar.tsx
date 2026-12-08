"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./Providers";

const icons = {
  explore: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  album: <><rect x="4" y="3" width="11" height="15" rx="2" /><path d="M9 21h9a2 2 0 0 0 2-2V7" /></>,
  add: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
};

export function TabBar() {
  const { t } = useApp();
  const path = usePathname();
  const tabs = [
    { href: "/", label: t.tabExplore, icon: icons.explore, active: path === "/" || path.startsWith("/resto") },
    { href: "/album", label: t.tabAlbum, icon: icons.album, active: path.startsWith("/album") || path.startsWith("/plat") },
    { href: "/add", label: t.tabAdd, icon: icons.add, active: path.startsWith("/add") },
    { href: "/profile", label: t.tabProfile, icon: icons.profile, active: path.startsWith("/profile") || path.startsWith("/login") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-xl justify-around px-2 py-2">
        {tabs.map((tab) => (
          <Link key={tab.href} href={tab.href}
            className={`flex min-h-11 min-w-16 flex-col items-center justify-center gap-1 text-[11px] ${tab.active ? "text-leaf-soft" : "text-dim"}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{tab.icon}</svg>
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
