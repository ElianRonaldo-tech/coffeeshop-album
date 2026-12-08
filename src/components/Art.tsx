import type { Rarity } from "@/lib/data";

const strokes: Record<Rarity, [string, string]> = {
  common: ["#7e8c87", "#9aa8a2"],
  rare: ["#6ee0a0", "#6ee0a0"],
  legendary: ["#6ee0a0", "#ff8cc4"],
};

export function SmokeLeaf({ rarity, className }: { rarity: Rarity; className?: string }) {
  const [side, main] = strokes[rarity];
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true" fill="none" strokeWidth="1.6" strokeLinecap="round">
      <path d="M60 140c-20-30 10-40 0-70s20-40 10-60" stroke={side} opacity={rarity === "common" ? 1 : 0.55} />
      <path d="M100 150c-25-35 15-45 0-80s25-45 12-65" stroke={main} />
      <path d="M140 140c-18-28 12-38 2-66s18-36 8-56" stroke={side} opacity={rarity === "common" ? 1 : 0.55} />
      <g transform="translate(100 112)" stroke={main} strokeWidth="1.3">
        <ellipse cx="0" cy="-18" rx="5" ry="18" />
        <ellipse cx="0" cy="-18" rx="5" ry="18" transform="rotate(-38)" />
        <ellipse cx="0" cy="-18" rx="5" ry="18" transform="rotate(38)" />
        <ellipse cx="0" cy="-14" rx="3.5" ry="14" transform="rotate(-75)" />
        <ellipse cx="0" cy="-14" rx="3.5" ry="14" transform="rotate(75)" />
      </g>
      {rarity === "legendary" && (
        <g stroke="none">
          <circle cx="38" cy="40" r="1.5" fill="#ffd6ea" />
          <circle cx="160" cy="28" r="1.2" fill="#c2f2d4" />
          <circle cx="170" cy="96" r="1.5" fill="#ffd6ea" />
        </g>
      )}
    </svg>
  );
}

export function Stamp({ name, rarity, size = 54 }: { name: string; rarity: Rarity; size?: number }) {
  const color = rarity === "legendary" ? "#ff8cc4" : rarity === "rare" ? "#6ee0a0" : "#7e8c87";
  const words = name.replace(/coffeeshop/i, "").replace(/\(.*\)/, "").trim().toUpperCase().split(/\s+/).slice(0, 3);
  return (
    <div
      className="flex -rotate-12 flex-col items-center justify-center rounded-full text-center font-mono leading-tight"
      style={{ width: size, height: size, border: `1.5px dashed ${color}`, color, fontSize: size / 7 }}
    >
      {words.map((w, i) => (<span key={i}>{w.slice(0, 9)}</span>))}
    </div>
  );
}
