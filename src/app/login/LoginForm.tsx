"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { supabase } from "@/lib/supabase";

export function LoginForm() {
  const { t } = useApp();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/album";
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [pseudo, setPseudo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMsg(null);
    try {
      if (mode === "signup") {
        const clean = pseudo.trim();
        const { data: free } = await supabase.rpc("pseudo_available", { p: clean });
        if (free === false) { setMsg(t.pseudoTaken); return; }
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { pseudo: clean }, emailRedirectTo: `${location.origin}${next}` },
        });
        if (error) { setMsg(error.message); return; }
        if (!data.session) { setMsg(t.checkEmail); return; }
        router.push("/profile/edit?welcome=1");
        return;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { setMsg(error.message); return; }
      }
      router.push(next);
    } finally { setBusy(false); }
  }

  const input = "min-h-12 rounded-xl border border-line-2 bg-night-2 px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none";
  return (
    <div className="flex flex-col gap-5 px-4 pt-[max(2rem,env(safe-area-inset-top))]">
      <div>
        <h1 className="font-display text-3xl font-bold">{t.loginTitle}</h1>
        <p className="mt-1 text-sm text-mute">{t.loginSub}</p>
      </div>
      {!supabase ? (
        <p className="rounded-2xl border border-dashed border-line-2 p-5 text-sm text-mute">{t.notConfigured}</p>
      ) : (
        <form onSubmit={submit} className="card-rare flex flex-col gap-4 rounded-3xl p-5">
          {mode === "signup" && (
            <label className="flex flex-col gap-1.5 text-sm">
              <span>{t.pseudo}</span>
              <input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.\-]+" value={pseudo} onChange={(e) => setPseudo(e.target.value)} className={input} autoComplete="nickname" />
              <span className="text-xs text-mute">{t.pseudoHelp}</span>
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm">
            <span>{t.email}</span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} autoComplete="email" />
            {mode === "signup" && <span className="text-xs text-mute">{t.emailHelp}</span>}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span>{t.password}</span>
            <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={input}
              autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          </label>
          <button disabled={busy} className="min-h-12 rounded-full bg-leaf-soft font-semibold text-night disabled:opacity-60">
            {mode === "signup" ? t.signup : t.signin}
          </button>
          {msg && <p role="status" className="text-center text-sm text-neon-soft">{msg}</p>}
          <button type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setMsg(null); }} className="min-h-11 text-sm text-mute underline">
            {mode === "signup" ? t.haveAccount : t.noAccount}
          </button>
        </form>
      )}
    </div>
  );
}
