"use client";
import { useEffect, useRef, useState } from "react";

/** Tirer vers le bas en haut de page pour rafraîchir, comme dans les apps. Renvoie la hauteur tirée (0 au repos). */
export function usePullToRefresh(onRefresh: () => void, threshold = 70) {
  const [pull, setPull] = useState(0);
  const start = useRef<number | null>(null);
  const cb = useRef(onRefresh);
  useEffect(() => { cb.current = onRefresh; });
  useEffect(() => {
    let current = 0;
    const down = (e: TouchEvent) => { start.current = window.scrollY <= 0 ? e.touches[0].clientY : null; };
    const move = (e: TouchEvent) => {
      if (start.current === null) return;
      const d = e.touches[0].clientY - start.current;
      current = d > 0 ? Math.min(110, d * 0.5) : 0; setPull(current);
    };
    const up = () => {
      if (current >= threshold) { navigator.vibrate?.(10); cb.current(); setTimeout(() => setPull(0), 500); } else setPull(0);
      start.current = null; current = 0;
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", up);
    return () => { window.removeEventListener("touchstart", down); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", up); };
  }, [threshold]);
  return pull;
}
