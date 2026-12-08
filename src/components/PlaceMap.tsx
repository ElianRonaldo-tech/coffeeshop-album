"use client";
import { useEffect, useRef } from "react";
import * as ml from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap, GeoJSONSource } from "maplibre-gl";
import type { Place } from "@/lib/data";

ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
export const LILLE: [number, number] = [3.0573, 50.6329];

function colorOf(p: Place, visited: Set<string>) {
  if (visited.has(p.id)) return "#f08a3c";
  if (p.pop) return "#c9a24a";
  return p.s === "fast_food" ? "#e0453a" : "#bfa999";
}

function toGeo(places: Place[], visited: Set<string>): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: places.map((p) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [p.lng, p.lat] },
      properties: { id: p.id, col: colorOf(p, visited) },
    })),
  };
}

export function PlaceMap({ places, selected, onSelect, visited, me }: {
  places: Place[]; selected: Place | null; onSelect: (id: string) => void; visited: Set<string>; me: { lat: number; lng: number } | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const ready = useRef(false);
  const latest = useRef({ places, visited, selected, onSelect });
  latest.current = { places, visited, selected, onSelect };
  const meMarker = useRef<ml.Marker | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const m = new ml.Map({ container: box.current, style: STYLE, center: LILLE, zoom: 12.6, attributionControl: { compact: true } });
    map.current = m;
    m.on("load", () => {
      const { places: ps, visited: v } = latest.current;
      m.addSource("places", { type: "geojson", data: toGeo(ps, v), cluster: true, clusterRadius: 42, clusterMaxZoom: 14 });
      m.addSource("sel", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "clusters", type: "circle", source: "places", filter: ["has", "point_count"],
        paint: { "circle-color": "#c22f25", "circle-opacity": 0.85, "circle-stroke-color": "#fffaf3", "circle-stroke-width": 2,
          "circle-radius": ["step", ["get", "point_count"], 14, 20, 18, 100, 24] } });
      m.addLayer({ id: "cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12, "text-font": ["Montserrat Medium", "Open Sans Bold"] },
        paint: { "text-color": "#fffaf3" } });
      m.addLayer({ id: "points", type: "circle", source: "places", filter: ["!", ["has", "point_count"]],
        paint: { "circle-color": ["get", "col"], "circle-radius": 6, "circle-stroke-color": "#fffaf3", "circle-stroke-width": 1.5 } });
      m.addLayer({ id: "sel", type: "circle", source: "sel",
        paint: { "circle-color": "#c22f25", "circle-radius": 10, "circle-stroke-color": "#fffaf3", "circle-stroke-width": 3 } });
      m.on("click", "points", (e) => { const id = e.features?.[0]?.properties?.id; if (id) latest.current.onSelect(String(id)); });
      m.on("click", "clusters", async (e) => {
        const f = e.features?.[0]; if (!f) return;
        const z = await (m.getSource("places") as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id);
        m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z });
      });
      for (const l of ["points", "clusters"]) {
        m.on("mouseenter", l, () => { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", l, () => { m.getCanvas().style.cursor = ""; });
      }
      ready.current = true;
      paintSel();
    });
    return () => { ready.current = false; m.remove(); map.current = null; };
  }, []);

  function paintSel() {
    const m = map.current; const s = latest.current.selected;
    if (!m || !ready.current) return;
    (m.getSource("sel") as GeoJSONSource).setData({ type: "FeatureCollection",
      features: s ? [{ type: "Feature", geometry: { type: "Point", coordinates: [s.lng, s.lat] }, properties: {} }] : [] });
  }

  useEffect(() => {
    if (map.current && ready.current) (map.current.getSource("places") as GeoJSONSource).setData(toGeo(places, visited));
  }, [places, visited]);

  useEffect(() => {
    paintSel();
    if (selected && map.current) map.current.easeTo({ center: [selected.lng, selected.lat], zoom: Math.max(map.current.getZoom(), 15), duration: 500 });
  }, [selected]);

  useEffect(() => {
    const m = map.current; if (!m || !me) return;
    if (!meMarker.current) {
      const el = document.createElement("div");
      el.style.cssText = "width:16px;height:16px;border-radius:50%;background:#2b1a16;border:3px solid #fffaf3;box-shadow:0 0 0 6px rgba(43,26,22,0.18)";
      meMarker.current = new ml.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(m);
    } else meMarker.current.setLngLat([me.lng, me.lat]);
    m.easeTo({ center: [me.lng, me.lat], zoom: 15, duration: 600 });
  }, [me]);

  return <div ref={box} className="h-full w-full" />;
}
