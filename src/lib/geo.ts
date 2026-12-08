"use client";
import { useCallback, useState } from "react";

export type Pos = { lat: number; lng: number; acc: number };

/** Position du téléphone, demandée seulement quand l'utilisateur appuie sur un bouton. */
export function useMyPosition() {
  const [pos, setPos] = useState<Pos | null>(null);
  const [state, setState] = useState<"idle" | "asking" | "ok" | "denied" | "unavailable">("idle");
  const ask = useCallback(() => new Promise<Pos | null>((resolve) => {
    if (!("geolocation" in navigator)) { setState("unavailable"); resolve(null); return; }
    setState("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => { const v = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; setPos(v); setState("ok"); resolve(v); },
      (e) => { setState(e.code === 1 ? "denied" : "unavailable"); resolve(null); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }), []);
  return { pos, state, ask };
}
