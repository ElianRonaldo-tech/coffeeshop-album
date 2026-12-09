"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";

/** Sur iPhone (Safari), propose d'ajouter l'app à l'écran d'accueil pour l'ouvrir en plein écran comme une vraie app. */
export function InstallHint() {
  const { t } = useApp();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (ios && !standalone && !localStorage.getItem("install-hint")) { const id = setTimeout(() => setShow(true), 2500); return () => clearTimeout(id); }
  }, []);
  if (!show) return null;
  const close = () => { localStorage.setItem("install-hint", "1"); setShow(false); };
  return (
    <div role="dialog" aria-label={t.installTitle} className="sheet-up fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex items-center gap-3 rounded-3xl border border-line bg-night-2 p-3 shadow-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/apple-touch-icon.png" alt="" className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-1 text-sm leading-snug">
        <p className="font-semibold">{t.installTitle}</p>
        <p className="text-mute">{t.installBody}</p>
      </div>
      <button onClick={close} aria-label={t.close} className="grid h-10 w-10 place-items-center rounded-full text-mute">✕</button>
    </div>
  );
}
