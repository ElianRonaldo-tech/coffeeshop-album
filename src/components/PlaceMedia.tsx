"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { PlaceStamp } from "./Art";
import { illustrationFor } from "@/lib/photos";
import type { Place } from "@/lib/data";

export type Media = { photo: string | null; photoSource: string | null; logo: string | null };
const cache = new Map<string, Promise<Media>>();

/** Photo et logo d'un resto (site officiel, sinon photo d'illustration). */
export function usePlaceMedia(id: string | null | undefined) {
  const [m, setM] = useState<{ id: string; media: Media } | null>(null);
  useEffect(() => {
    if (!id) return;
    if (!cache.has(id)) cache.set(id, fetch(`/api/place-media?id=${encodeURIComponent(id)}&format=json`).then((r) => r.json()).catch(() => ({ photo: null, photoSource: null, logo: null })));
    let live = true;
    cache.get(id)!.then((media) => { if (live) setM({ id, media }); });
    return () => { live = false; };
  }, [id]);
  return m && m.id === id ? m.media : null;
}

/** Photo du resto, avec repli sur une photo d'illustration si l'image ne charge pas. */
export function PlacePhoto({ place, src, className = "", w = 900 }: { place: Place; src?: string | null; className?: string; w?: number }) {
  const fallback = illustrationFor(place.c, place.id, w);
  const [err, setErr] = useState<string | null>(null);
  const want = src === undefined ? `/api/place-media?id=${encodeURIComponent(place.id)}` : src ?? fallback;
  const url = err === want ? fallback : want;
  return <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setErr(want)} className={`object-cover ${className}`} />;
}

/** Logo rond de l'enseigne, sinon le tampon avec le nom. */
export function PlaceLogo({ place, size = 48, src }: { place: Place; size?: number; src?: string | null }) {
  const [failed, setFailed] = useState(false);
  const url = src === undefined ? `/api/place-media?id=${encodeURIComponent(place.id)}&type=logo` : src;
  if (failed || !url) return <span className="grid shrink-0 place-items-center rounded-full bg-night-2" style={{ width: size, height: size }}><PlaceStamp place={place} size={size * 0.92} /></span>;
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line" style={{ width: size, height: size }}>
      <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-[72%] w-[72%] object-contain" />
    </span>
  );
}
