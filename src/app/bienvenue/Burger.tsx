/** Burger en couches, dessiné en SVG. `spread` (0 à 1) écarte les couches comme une vue éclatée. */
export const LAYERS = ["bunTop", "lettuce", "tomato", "cheese", "patty", "bunBottom"] as const;
export type Layer = (typeof LAYERS)[number];

// Décalage vertical de chaque couche quand le burger est complètement éclaté (en unités SVG).
const OFFSET: Record<Layer, number> = { bunTop: -250, lettuce: -140, tomato: -50, cheese: 40, patty: 130, bunBottom: 240 };

export function Burger({ spread, className, style }: { spread: number; className?: string; style?: React.CSSProperties }) {
  const y = (l: Layer) => OFFSET[l] * spread;
  const tilt = (l: Layer, i: number) => (i % 2 ? -1 : 1) * 3 * spread * (l === "cheese" ? 1.6 : 1);
  return (
    <svg viewBox="0 -320 400 960" className={className} style={style} role="img" aria-label="Un burger qui se décompose couche par couche">
      <defs>
        <linearGradient id="bun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2b062" /><stop offset="1" stopColor="#c9762f" /></linearGradient>
        <linearGradient id="patty" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a3f22" /><stop offset="1" stopColor="#4a2112" /></linearGradient>
      </defs>
      {LAYERS.map((l, i) => (
        <g key={l} style={{ transform: `translate(0px, ${y(l)}px) rotate(${tilt(l, i)}deg)`, transformOrigin: "200px 240px", transformBox: "view-box" }}>
          {l === "bunTop" && <g>
            <path d="M40 170 C40 70 120 40 200 40 S360 70 360 170 Q360 186 344 186 H56 Q40 186 40 170Z" fill="url(#bun)" />
            <path d="M70 120 C110 70 290 70 330 120" stroke="#fff3dd" strokeOpacity=".35" strokeWidth="10" strokeLinecap="round" fill="none" />
            {[[120, 95], [165, 78], [215, 74], [262, 84], [300, 108], [140, 130], [195, 118], [250, 125], [95, 140], [305, 145]].map(([cx, cy], k) => (
              <ellipse key={k} cx={cx} cy={cy} rx="7" ry="4" fill="#fff3dd" transform={`rotate(${k * 23} ${cx} ${cy})`} />))}
          </g>}
          {l === "lettuce" && <path d="M30 196 q15 -16 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 v14 q-15 16 -30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0 t-30 0z" fill="#79b844" />}
          {l === "tomato" && <g>{[[60, 120], [180, 125], [300, 120]].map(([x], k) => (
            <g key={k}><rect x={x - 22} y="208" width="104" height="22" rx="11" fill="#e0453a" /><rect x={x - 12} y="212" width="84" height="8" rx="4" fill="#f27a6a" /></g>))}</g>}
          {l === "cheese" && <path d="M34 232 H366 L346 252 Q330 252 326 270 Q322 252 300 252 H150 Q130 252 124 282 Q118 252 98 252 H54Z" fill="#f4c13a" />}
          {l === "patty" && <g><rect x="38" y="250" width="324" height="56" rx="28" fill="url(#patty)" />
            <path d="M70 268 h30 M130 286 h40 M210 266 h36 M270 288 h40 M300 266 h24" stroke="#2b1410" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" /></g>}
          {l === "bunBottom" && <path d="M46 310 H354 Q362 310 360 320 Q350 372 300 372 H100 Q50 372 40 320 Q38 310 46 310Z" fill="url(#bun)" />}
        </g>
      ))}
    </svg>
  );
}
