"use client";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/Providers";
import { shrinkImage } from "@/lib/image";

/** Appareil photo en direct (caméra arrière). Si le navigateur refuse, on ouvre l'appareil photo du téléphone. */
export function Camera({ onShot, onClose }: { onShot: (b: Blob) => void; onClose: () => void }) {
  const { t } = useApp();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [failed, setFailed] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false });
        if (off) { s.getTracks().forEach((x) => x.stop()); return; }
        stream.current = s;
        if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      } catch { setFailed(true); }
    })();
    return () => { off = true; stream.current?.getTracks().forEach((x) => x.stop()); stream.current = null; };
  }, [facing]);

  function shoot() {
    const v = video.current; if (!v || !v.videoWidth) return;
    // Photo carrée (format des posts), centrée.
    const side = Math.min(v.videoWidth, v.videoHeight), out = Math.min(side, 1440);
    const c = document.createElement("canvas"); c.width = c.height = out;
    const g = c.getContext("2d")!;
    if (facing === "user") { g.translate(out, 0); g.scale(-1, 1); }
    g.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, out, out);
    setFlash(true); setTimeout(() => setFlash(false), 180);
    c.toBlob((b) => b && onShot(b), "image/jpeg", 0.85);
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={onClose} aria-label={t.close} className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-lg">✕</button>
        <span className="text-sm font-semibold">{t.shootTitle}</span>
        <button onClick={() => setFacing(facing === "environment" ? "user" : "environment")} aria-label={t.flipCamera} className="grid h-11 w-11 place-items-center rounded-full bg-white/15">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v12H4z" /><path d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2" /></svg>
        </button>
      </div>
      <div className="relative mx-auto mt-6 aspect-square w-full max-w-xl overflow-hidden bg-neutral-900">
        {!failed && <video ref={video} playsInline muted className={`h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />}
        {failed && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-sm text-white/80">{t.cameraBlocked}</p>
            <label className="cursor-pointer rounded-full bg-white px-5 py-3 font-semibold text-black">
              <input type="file" accept="image/*" capture="environment" className="sr-only"
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) onShot(await shrinkImage(f, 1440)); }} />
              {t.openCamera}
            </label>
          </div>
        )}
        {flash && <div className="absolute inset-0 bg-white" />}
      </div>
      <div className="relative flex flex-1 items-center justify-center pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* Galerie : choisir une photo déjà prise */}
        <label aria-label={t.fromGallery} className="absolute left-8 grid h-12 w-12 cursor-pointer place-items-center rounded-xl bg-white/15 ring-1 ring-white/40 active:scale-95">
          <input type="file" accept="image/*" className="sr-only"
            onChange={async (e) => { const f = e.target.files?.[0]; if (f) onShot(await shrinkImage(f, 1440)); }} />
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="M3.5 18l5.5-5 4 3.5 3-2.5 4.5 4" /></svg>
        </label>
        {!failed && (
          <button onClick={shoot} aria-label={t.takePhoto} className="h-20 w-20 rounded-full border-4 border-white p-1.5 active:scale-95">
            <span className="block h-full w-full rounded-full bg-white" />
          </button>
        )}
      </div>
    </div>
  );
}
