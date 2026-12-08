"use client";
import { useEffect, useRef } from "react";
import * as ml from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap, Marker } from "maplibre-gl";

ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
import { shops, type Shop } from "@/lib/data";

const STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export function ShopMap({ selected, onSelect, visitedShopIds }: {
  selected: string | null; onSelect: (s: Shop) => void; visitedShopIds: Set<string>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef<Map<string, { m: Marker; el: HTMLButtonElement }>>(new Map());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || !box.current) return;
      const m = new ml.Map({
        container: box.current, style: STYLE, center: [4.893, 52.369], zoom: 13.2,
        attributionControl: { compact: true },
      });
      map.current = m;
      for (const s of shops) {
        const el = document.createElement("button");
        el.setAttribute("aria-label", s.name);
        el.style.cssText = "width:22px;height:22px;border-radius:50%;cursor:pointer;display:grid;place-items:center;background:transparent;border:none;padding:0";
        el.innerHTML = '<span style="display:block;width:12px;height:12px;border-radius:50%"></span>';
        el.addEventListener("click", (e) => { e.stopPropagation(); onSelectRef.current(s); });
        const mk = new ml.Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m);
        markers.current.set(s.id, { m: mk, el });
      }
      paint();
    });
    return () => { cancelled = true; map.current?.remove(); map.current = null; markers.current.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function paint() {
    markers.current.forEach(({ el }, id) => {
      const dot = el.firstElementChild as HTMLSpanElement;
      const visited = visitedShopIds.has(id);
      const sel = selected === id;
      const c = visited ? "#ff8cc4" : "#6ee0a0";
      dot.style.width = dot.style.height = sel ? "18px" : "12px";
      dot.style.background = c;
      dot.style.boxShadow = `0 0 0 ${sel ? 5 : 3}px ${c}33, 0 0 ${sel ? 22 : 12}px ${c}`;
      el.style.zIndex = sel ? "2" : "1";
    });
  }
  useEffect(() => {
    paint();
    const s = shops.find((x) => x.id === selected);
    if (s && map.current) map.current.easeTo({ center: [s.lng, s.lat], duration: 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, visitedShopIds]);

  return <div ref={box} className="h-full w-full" />;
}
