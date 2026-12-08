"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { APP_NAME } from "@/config/brand";
import { LANGS } from "@/lib/i18n";

export function AgeGate() {
  const { t, lang, setLang } = useApp();
  const [state, setState] = useState<"unknown" | "ok" | "ask" | "denied">("unknown");
  useEffect(() => { setState(localStorage.getItem("age-ok") === "1" ? "ok" : "ask"); }, []);
  if (state === "ok" || state === "unknown") return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-night/95 p-6 backdrop-blur">
      <div className="card-rare flex w-full max-w-sm flex-col gap-5 rounded-3xl p-6 text-center">
        <div className="font-mono text-xs tracking-[0.2em] text-leaf-soft">{APP_NAME.toUpperCase()}</div>
        {state === "denied" ? (
          <p className="text-lg">{t.ageDenied}</p>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold">{t.ageTitle}</h1>
            <p className="text-sm text-mute">{t.ageBody}</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => { localStorage.setItem("age-ok", "1"); setState("ok"); }}
                className="min-h-12 rounded-full bg-leaf-soft font-semibold text-night">{t.ageYes}</button>
              <button onClick={() => setState("denied")} className="min-h-11 rounded-full border border-line-2 text-mute">{t.ageNo}</button>
            </div>
            <div className="flex justify-center gap-2">
              {LANGS.map((l) => (
                <button key={l.code} onClick={() => setLang(l.code)}
                  className={`min-h-9 rounded-full px-3 text-xs ${lang === l.code ? "bg-white/10 text-ink" : "text-mute"}`}>{l.code.toUpperCase()}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
