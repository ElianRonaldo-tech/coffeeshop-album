"use client";
import { useId } from "react";

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

function Star({ fill, size }: { fill: 0 | 0.5 | 1; size: number }) {
  const id = "h" + useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs><linearGradient id={id}><stop offset="50%" stopColor="#c9a24a" /><stop offset="50%" stopColor="transparent" /></linearGradient></defs>
      <path d={STAR} fill={fill === 1 ? "#c9a24a" : fill === 0.5 ? `url(#${id})` : "transparent"} stroke={fill ? "#a8842f" : "#cdb8a6"} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

const fills = (v: number) => [1, 2, 3, 4, 5].map((n) => (v >= n ? 1 : v >= n - 0.5 ? 0.5 : 0) as 0 | 0.5 | 1);

/** Affichage d'une note sur 5 (demi-étoiles comprises). */
export function StarsView({ value, size = 14 }: { value: number | null; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={value ? `${value}/5` : undefined}>
      {fills(value ?? 0).map((f, i) => <Star key={i} fill={f} size={size} />)}
    </span>
  );
}

/** Saisie d'une note : chaque étoile a deux moitiés cliquables (gauche = demi-étoile). */
export function StarsInput({ label, value, onChange, half = true }: { label: string; value: number; onChange: (n: number) => void; half?: boolean }) {
  return (
    <fieldset className="flex items-center justify-between gap-3">
      <legend className="sr-only">{label}</legend>
      <span className="text-sm text-mute" aria-hidden="true">{label}</span>
      <div className="flex items-center gap-1">
        {fills(value).map((f, i) => (
          <span key={i} className="relative h-10 w-10">
            <span className="pointer-events-none absolute inset-0 grid place-items-center"><Star fill={f} size={30} /></span>
            {half && (
              <button type="button" className="absolute inset-y-0 left-0 w-1/2" aria-label={`${label} ${i + 0.5}/5`}
                onClick={() => onChange(value === i + 0.5 ? 0 : i + 0.5)} />
            )}
            <button type="button" className={`absolute inset-y-0 right-0 ${half ? "w-1/2" : "w-full"}`} aria-label={`${label} ${i + 1}/5`}
              onClick={() => onChange(value === i + 1 ? 0 : i + 1)} />
          </span>
        ))}
        <span className="w-8 text-right font-mono text-xs text-mute">{value ? String(value).replace(".", ",") : "–"}</span>
      </div>
    </fieldset>
  );
}
