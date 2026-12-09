"use client";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/config/brand";

/** Écran de lancement façon app native : une fois par ouverture de l'app. */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "hide" | "gone">("show");
  useEffect(() => {
    if (sessionStorage.getItem("splash")) { setPhase("gone"); return; } // eslint-disable-line react-hooks/set-state-in-effect
    sessionStorage.setItem("splash", "1");
    const a = setTimeout(() => setPhase("hide"), 900), b = setTimeout(() => setPhase("gone"), 1300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div aria-hidden="true" className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#ef5a45] to-[#c22f25] transition-opacity duration-400 ${phase === "hide" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className="splash-pop h-28 w-28 rounded-[28px] shadow-2xl" />
      <span className="font-display text-3xl font-bold text-[#fbf3e6]">{APP_NAME}</span>
    </div>
  );
}
