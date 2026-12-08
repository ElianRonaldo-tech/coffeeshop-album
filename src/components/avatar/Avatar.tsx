import { useId } from "react";
import {
  type AvatarConfig, BG_COLORS, SKIN, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS,
  FACE, HAIR, EYES, BROWS, NOSE, MOUTH, FACIAL_HAIR, GLASSES, HEADWEAR, EARRINGS, PIERCING, MARKS, OUTFIT, NECK,
} from "./options";

const INK = "#2b2140";

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function Face({ shape, fill }: { shape: string; fill: string }) {
  switch (shape) {
    case "round": return <ellipse cx="100" cy="93" rx="41" ry="43" fill={fill} />;
    case "square": return <rect x="61" y="48" width="78" height="88" rx="26" fill={fill} />;
    case "long": return <ellipse cx="100" cy="92" rx="35" ry="49" fill={fill} />;
    case "heart": return <path d="M61 82 C61 58 79 46 100 46 C121 46 139 58 139 82 C139 110 121 132 100 138 C79 132 61 110 61 82Z" fill={fill} />;
    default: return <ellipse cx="100" cy="92" rx="38" ry="46" fill={fill} />;
  }
}

function HairBack({ style, c }: { style: string; c: string }) {
  switch (style) {
    case "afro": return <circle cx="100" cy="78" r="60" fill={c} />;
    case "bob": return <path d="M54 90 C50 50 74 36 100 36 C126 36 150 50 146 90 L148 130 C140 136 128 136 122 130 L122 98 L78 98 L78 130 C72 136 60 136 52 130Z" fill={c} />;
    case "long": return <path d="M56 88 C50 46 76 34 100 34 C124 34 150 46 144 88 L152 170 C138 178 124 176 120 160 L120 100 L80 100 L80 160 C76 176 62 178 48 170Z" fill={c} />;
    case "wavy": return <path d="M56 88 C50 46 76 34 100 34 C124 34 150 46 144 88 Q154 104 146 120 Q156 136 148 152 Q154 166 140 172 Q126 176 122 160 L120 100 L80 100 L78 160 Q74 176 60 172 Q46 166 52 152 Q44 136 54 120 Q46 104 56 88Z" fill={c} />;
    case "ponytail": return <path d="M128 58 C150 62 160 90 154 120 C150 140 160 150 156 160 C146 150 138 132 140 110 C142 90 136 74 124 66Z" fill={c} />;
    case "braids": return (
      <g fill={c}>
        {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={`l${i}`} cx="64" cy={104 + i * 11} rx="7" ry="6.5" />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={`r${i}`} cx="136" cy={104 + i * 11} rx="7" ry="6.5" />)}
      </g>
    );
    case "mullet": return <path d="M62 88 L60 130 C70 138 80 134 84 126 L116 126 C120 134 130 138 140 130 L138 88Z" fill={c} />;
    case "bun": return <circle cx="100" cy="30" r="16" fill={c} />;
    default: return null;
  }
}

function HairFront({ style, c }: { style: string; c: string }) {
  const dark = shade(c, -0.08);
  switch (style) {
    case "buzz": return <path d="M62 82 C62 54 80 44 100 44 C120 44 138 54 138 82 C132 64 118 56 100 56 C82 56 68 64 62 82Z" fill={c} opacity="0.85" />;
    case "short": return <path d="M58 86 C54 52 76 36 100 36 C126 36 146 52 142 86 C138 70 128 60 112 58 C100 62 82 62 70 66 C64 72 60 78 58 86Z" fill={c} />;
    case "sidepart": return <g><path d="M58 92 C52 50 78 34 104 36 C130 38 148 56 142 92 C138 72 130 62 118 58 C104 66 80 62 66 70 C61 76 59 82 58 92Z" fill={c} /><path d="M86 40 Q90 52 84 62" stroke={dark} strokeWidth="2" fill="none" /></g>;
    case "quiff": return <path d="M60 84 C56 56 70 42 86 38 C90 22 118 20 128 32 C142 40 146 58 140 84 C134 66 122 58 104 58 C86 58 70 66 60 84Z" fill={c} />;
    case "curly": return (
      <g fill={c}>
        <path d="M60 84 C58 60 78 46 100 46 C122 46 142 60 140 84 C130 70 116 62 100 62 C84 62 70 70 60 84Z" />
        {[[62, 76, 11], [68, 60, 13], [82, 48, 14], [100, 43, 15], [118, 48, 14], [132, 60, 13], [138, 76, 11]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
      </g>
    );
    case "afro": return <path d="M60 80 C60 60 80 50 100 50 C120 50 140 60 140 80 C130 66 116 60 100 60 C84 60 70 66 60 80Z" fill={c} />;
    case "bun": return <path d="M60 86 C56 54 78 42 100 42 C122 42 144 54 140 86 C134 68 118 60 100 60 C82 60 66 68 60 86Z" fill={c} />;
    case "ponytail": return <path d="M60 88 C56 54 78 40 100 40 C124 40 144 54 140 88 C134 68 118 60 100 60 C82 60 66 70 60 88Z" fill={c} />;
    case "bob": case "long": case "wavy": return <path d="M60 86 C58 52 80 40 100 40 C120 40 142 52 140 86 C132 70 120 62 106 60 C96 68 76 72 60 86Z" fill={c} />;
    case "braids": return <g><path d="M60 86 C58 52 80 40 100 40 C120 40 142 52 140 86 C132 66 116 58 100 58 C84 58 68 66 60 86Z" fill={c} /><path d="M100 41 L100 58" stroke={dark} strokeWidth="2" /></g>;
    case "mohawk": return <g><path d="M62 82 C62 56 80 46 100 46 C120 46 138 56 138 82 C132 66 118 58 100 58 C82 58 68 66 62 82Z" fill={c} opacity="0.35" /><path d="M90 66 C86 40 94 18 100 12 C106 18 114 40 110 66Z" fill={c} /></g>;
    case "mullet": return <path d="M58 86 C54 52 76 36 100 36 C126 36 146 52 142 86 C138 70 128 60 112 58 C100 62 82 62 70 66 C64 72 60 78 58 86Z" fill={c} />;
    case "pixie": return <path d="M58 92 C54 54 76 38 102 38 C128 38 146 54 142 84 C134 70 124 66 112 66 L76 84 C68 86 62 90 58 92Z" fill={c} />;
    case "spiky": return <path d="M60 84 L56 58 L70 64 L68 40 L84 52 L90 28 L102 46 L114 26 L118 48 L134 38 L132 62 L146 58 L140 84 C130 68 116 60 100 60 C84 60 70 68 60 84Z" fill={c} />;
    case "fringe": return <path d="M57 94 C52 52 76 36 100 36 C124 36 148 52 143 94 L139 78 C120 72 80 72 61 78Z" fill={c} />;
    default: return null;
  }
}

function Eyes({ style, c }: { style: string; c: string }) {
  const L = 84, R = 116, Y = 93;
  const iris = (x: number, r = 3.6) => <g><circle cx={x} cy={Y} r={r} fill={c} /><circle cx={x + 1.2} cy={Y - 1.2} r="1.1" fill="#fff" /></g>;
  switch (style) {
    case "round": return <g>{iris(L, 4.2)}{iris(R, 4.2)}</g>;
    case "almond": return <g>{[L, R].map((x) => <g key={x}><ellipse cx={x} cy={Y} rx="7" ry="4" fill="#fff" />{iris(x, 3.2)}</g>)}</g>;
    case "sleepy": return <g>{[L, R].map((x) => <g key={x}><ellipse cx={x} cy={Y + 1} rx="6.5" ry="3.5" fill="#fff" />{iris(x, 3)}<path d={`M${x - 7} ${Y - 0.5} Q${x} ${Y - 3} ${x + 7} ${Y - 0.5}`} stroke={INK} strokeWidth="2.2" fill="none" /></g>)}</g>;
    case "wide": return <g>{[L, R].map((x) => <g key={x}><circle cx={x} cy={Y} r="6.5" fill="#fff" stroke={INK} strokeWidth="1" />{iris(x, 3.8)}</g>)}</g>;
    case "smile": return <g>{[L, R].map((x) => <path key={x} d={`M${x - 6} ${Y + 1} Q${x} ${Y - 6} ${x + 6} ${Y + 1}`} stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />)}</g>;
    case "wink": return <g>{iris(L, 4)}<path d={`M${R - 6} ${Y + 1} Q${R} ${Y - 5} ${R + 6} ${Y + 1}`} stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" /></g>;
    case "narrow": return <g>{[L, R].map((x) => <g key={x}><ellipse cx={x} cy={Y} rx="6.5" ry="2.4" fill="#fff" /><circle cx={x} cy={Y} r="2.3" fill={c} /></g>)}</g>;
    default: return null;
  }
}

function Brows({ style, c }: { style: string; c: string }) {
  const p = (d1: string, d2: string, w: number) => <g stroke={c} strokeWidth={w} fill="none" strokeLinecap="round"><path d={d1} /><path d={d2} /></g>;
  switch (style) {
    case "arched": return p("M76 82 Q84 74 92 80", "M108 80 Q116 74 124 82", 3);
    case "thick": return p("M76 81 Q84 76 92 79", "M108 79 Q116 76 124 81", 5);
    case "thin": return p("M77 81 Q84 77 91 80", "M109 80 Q116 77 123 81", 1.6);
    case "angled": return p("M76 78 L92 81", "M108 81 L124 78", 3.2);
    case "raised": return p("M76 77 Q84 71 92 76", "M108 76 Q116 71 124 77", 3);
    default: return p("M77 81 Q84 77 91 80", "M109 80 Q116 77 123 81", 3);
  }
}

function Nose({ style, skin }: { style: string; skin: string }) {
  const s = shade(skin, -0.18);
  const st = { stroke: s, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" as const };
  switch (style) {
    case "round": return <path d="M95 106 Q100 111 105 106" {...st} />;
    case "long": return <path d="M100 92 L104 108 L97 109" {...st} />;
    case "wide": return <g><path d="M92 106 Q100 112 108 106" {...st} /><circle cx="95" cy="107" r="1.3" fill={s} /><circle cx="105" cy="107" r="1.3" fill={s} /></g>;
    case "pointed": return <path d="M100 95 L106 108 L99 108" {...st} />;
    default: return <path d="M100 99 Q104 106 99 108" {...st} />;
  }
}

function Mouth({ style }: { style: string }) {
  const st = { stroke: INK, strokeWidth: 2.4, fill: "none", strokeLinecap: "round" as const };
  switch (style) {
    case "grin": return <g><path d="M88 116 Q100 129 112 116Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" /></g>;
    case "neutral": return <path d="M91 119 L109 119" {...st} />;
    case "smirk": return <path d="M91 120 Q103 122 110 114" {...st} />;
    case "laugh": return <g><path d="M87 115 Q100 134 113 115Z" fill={INK} /><path d="M93 125 Q100 130 107 125 Q100 121 93 125Z" fill="#e07b8a" /></g>;
    case "lips": return <g><path d="M89 118 Q95 113 100 116 Q105 113 111 118 Q100 126 89 118Z" fill="#b85a6a" /><path d="M89 118 Q100 120 111 118" stroke="#8e3f4e" strokeWidth="1" fill="none" /></g>;
    case "tongue": return <g><path d="M89 116 Q100 126 111 116" {...st} /><path d="M98 121 Q100 129 104 121Z" fill="#e07b8a" /></g>;
    case "o": return <ellipse cx="100" cy="119" rx="4" ry="5" fill={INK} />;
    default: return <path d="M90 116 Q100 125 110 116" {...st} />;
  }
}

function FacialHair({ style, c }: { style: string; c: string }) {
  const mustache = <path d="M88 112 Q94 107 100 110 Q106 107 112 112 Q106 116 100 113 Q94 116 88 112Z" fill={c} />;
  switch (style) {
    case "stubble": return <path d="M65 102 C69 128 86 140 100 140 C114 140 131 128 135 102 C127 120 114 128 100 128 C86 128 73 120 65 102Z" fill={c} opacity="0.3" />;
    case "mustache": return mustache;
    case "goatee": return <g>{mustache}<path d="M93 124 Q100 140 107 124 Q100 128 93 124Z" fill={c} /></g>;
    case "short": return <g><path d="M64 98 C66 130 84 142 100 142 C116 142 134 130 136 98 C130 116 118 124 112 121 Q100 112 88 121 C82 124 70 116 64 98Z" fill={c} opacity="0.9" />{mustache}</g>;
    case "full": return <g><path d="M62 94 C60 142 84 156 100 156 C116 156 140 142 138 94 C132 116 118 126 112 123 Q100 113 88 123 C82 126 68 116 62 94Z" fill={c} />{mustache}</g>;
    case "chinstrap": return <path d="M64 98 C68 128 84 140 100 140 C116 140 132 128 136 98" stroke={c} strokeWidth="5" fill="none" />;
    case "handlebar": return <path d="M86 113 Q93 106 100 110 Q107 106 114 113 Q120 114 122 108 Q124 116 114 116 Q106 116 100 113 Q94 116 86 116 Q76 116 78 108 Q80 114 86 113Z" fill={c} />;
    default: return null;
  }
}

function Glasses({ style }: { style: string }) {
  const f = { stroke: INK, strokeWidth: 2.4, fill: "none" };
  const bridge = <path d="M95 92 Q100 89 105 92" {...f} />;
  switch (style) {
    case "round": return <g><circle cx="84" cy="93" r="10.5" {...f} /><circle cx="116" cy="93" r="10.5" {...f} />{bridge}</g>;
    case "square": return <g><rect x="72" y="85" width="23" height="16" rx="3" {...f} /><rect x="105" y="85" width="23" height="16" rx="3" {...f} />{bridge}</g>;
    case "aviator": return <g><path d="M72 87 L96 87 Q96 104 84 104 Q72 104 72 87Z" fill="#c9a24a" fillOpacity="0.35" stroke="#7a5a12" strokeWidth="1.8" /><path d="M104 87 L128 87 Q128 104 116 104 Q104 104 104 87Z" fill="#c9a24a" fillOpacity="0.35" stroke="#7a5a12" strokeWidth="1.8" /><path d="M96 89 L104 89" stroke="#7a5a12" strokeWidth="1.8" /></g>;
    case "sunglasses": return <g><rect x="71" y="85" width="25" height="15" rx="6" fill={INK} /><rect x="104" y="85" width="25" height="15" rx="6" fill={INK} /><path d="M96 90 L104 90" stroke={INK} strokeWidth="2.4" /></g>;
    case "cateye": return <g><path d="M70 86 Q84 82 96 88 Q94 102 83 101 Q72 100 70 86Z" {...f} /><path d="M130 86 Q116 82 104 88 Q106 102 117 101 Q128 100 130 86Z" {...f} />{bridge}</g>;
    case "tinted": return <g><circle cx="84" cy="93" r="10.5" fill="#7b5cfa" fillOpacity="0.35" stroke={INK} strokeWidth="2" /><circle cx="116" cy="93" r="10.5" fill="#7b5cfa" fillOpacity="0.35" stroke={INK} strokeWidth="2" />{bridge}</g>;
    case "visor": return <rect x="66" y="85" width="68" height="15" rx="7.5" fill="#b25bd6" fillOpacity="0.75" stroke={INK} strokeWidth="1.5" />;
    default: return null;
  }
}

function Headwear({ style, c }: { style: string; c: string }) {
  const d = shade(c, -0.15);
  switch (style) {
    case "cap": return <g><path d="M59 72 C59 44 80 32 100 32 C120 32 141 44 141 72Z" fill={c} /><ellipse cx="100" cy="72" rx="50" ry="8" fill={d} /><circle cx="100" cy="33" r="3" fill={d} /></g>;
    case "capback": return <g><path d="M59 74 C59 44 80 32 100 32 C120 32 141 44 141 74Z" fill={c} /><rect x="59" y="68" width="82" height="6" fill={d} /><rect x="92" y="62" width="16" height="9" rx="2" fill={shade(c, 0.2)} /></g>;
    case "beanie": return <g><path d="M58 76 C56 40 78 24 100 24 C122 24 144 40 142 76Z" fill={c} /><rect x="55" y="64" width="90" height="15" rx="7" fill={d} /><circle cx="100" cy="22" r="7" fill={d} /></g>;
    case "bucket": return <g><path d="M64 66 C64 42 80 34 100 34 C120 34 136 42 136 66Z" fill={c} /><path d="M48 78 L64 62 L136 62 L152 78 C120 84 80 84 48 78Z" fill={d} /></g>;
    case "bandana": return <g><path d="M59 70 C60 46 80 38 100 38 C120 38 140 46 141 70 C120 62 80 62 59 70Z" fill={c} /><path d="M140 62 L156 70 L150 78 L140 70Z" fill={d} /><circle cx="80" cy="54" r="1.6" fill="#fff" /><circle cx="100" cy="48" r="1.6" fill="#fff" /><circle cx="120" cy="54" r="1.6" fill="#fff" /></g>;
    case "headphones": return <g><path d="M58 92 C56 36 144 36 142 92" stroke={c} strokeWidth="6" fill="none" /><rect x="50" y="80" width="14" height="28" rx="6" fill={d} /><rect x="136" y="80" width="14" height="28" rx="6" fill={d} /></g>;
    case "beret": return <g><ellipse cx="94" cy="48" rx="46" ry="15" fill={c} transform="rotate(-8 94 48)" /><rect x="96" y="28" width="4" height="8" rx="2" fill={d} /></g>;
    case "headband": return <path d="M60 64 C80 56 120 56 140 64 L140 72 C120 64 80 64 60 72Z" fill={c} />;
    default: return null;
  }
}

function Outfit({ style, c, skin }: { style: string; c: string; skin: string }) {
  const d = shade(c, -0.15);
  const body = <path d="M28 204 C30 170 56 152 100 152 C144 152 170 170 172 204Z" fill={c} />;
  switch (style) {
    case "hoodie": return <g>{body}<path d="M68 158 C70 140 130 140 132 158 C122 150 78 150 68 158Z" fill={d} /><path d="M92 160 L90 182 M108 160 L110 182" stroke={shade(c, 0.25)} strokeWidth="2" /></g>;
    case "jacket": return <g>{body}<path d="M84 152 L100 186 L116 152Z" fill="#f6efe4" /><path d="M78 152 L100 190 L86 204 L64 160Z M122 152 L100 190 L114 204 L136 160Z" fill={d} /></g>;
    case "turtleneck": return <g>{body}<rect x="83" y="134" width="34" height="26" rx="9" fill={d} /></g>;
    case "shirt": return <g>{body}<path d="M86 150 L100 166 L92 172 L80 156Z M114 150 L100 166 L108 172 L120 156Z" fill="#fffaf2" /><circle cx="100" cy="178" r="1.8" fill={d} /><circle cx="100" cy="190" r="1.8" fill={d} /></g>;
    case "tank": return <g><path d="M28 204 C30 170 56 152 100 152 C144 152 170 170 172 204Z" fill={skin} /><path d="M70 160 L76 158 Q100 180 124 158 L130 160 L140 204 L60 204Z" fill={c} /></g>;
    case "puffer": return <g>{body}<path d="M40 176 Q100 168 160 176 M34 192 Q100 184 166 192" stroke={d} strokeWidth="3" fill="none" /><rect x="84" y="140" width="32" height="18" rx="8" fill={c} /></g>;
    case "vneck": return <g>{body}<path d="M86 152 L100 174 L114 152Z" fill={skin} /></g>;
    default: return <g>{body}<path d="M86 152 Q100 166 114 152Z" fill={skin} /></g>;
  }
}

function Neckwear({ style }: { style: string }) {
  switch (style) {
    case "chain": return <path d="M86 154 Q100 172 114 154" stroke="#c9a24a" strokeWidth="2.4" fill="none" strokeDasharray="3 1.5" />;
    case "pendant": return <g><path d="M86 154 Q100 170 114 154" stroke="#c9a24a" strokeWidth="1.6" fill="none" /><circle cx="100" cy="168" r="4" fill="#7b5cfa" stroke="#c9a24a" strokeWidth="1.4" /></g>;
    case "pearls": return <g fill="#fffaf2" stroke="#d6c7b0" strokeWidth="0.6">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = i / 8; return <circle key={i} cx={86 + 28 * t} cy={154 + 14 * Math.sin(Math.PI * t)} r="2.3" />; })}</g>;
    case "scarf": return <path d="M78 146 Q100 160 122 146 L126 156 Q100 172 74 156Z M110 160 L116 190 L106 190 L102 162Z" fill="#b25bd6" />;
    default: return null;
  }
}

function Marks({ style }: { style: string }) {
  switch (style) {
    case "freckles": return <g fill="#a5663f" opacity="0.6">{[[74, 104], [79, 101], [83, 106], [117, 106], [121, 101], [126, 104], [78, 108], [122, 108]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" />)}</g>;
    case "blush": return <g fill="#e07b8a" opacity="0.3"><ellipse cx="76" cy="106" rx="7" ry="4" /><ellipse cx="124" cy="106" rx="7" ry="4" /></g>;
    case "mole": return <circle cx="114" cy="113" r="1.6" fill="#4a2e1f" />;
    case "scar": return <path d="M118 72 L124 88" stroke="#c98d7a" strokeWidth="1.8" strokeLinecap="round" />;
    case "dimples": return <g stroke={INK} strokeWidth="1.2" fill="none" opacity="0.5"><path d="M85 117 Q84 120 86 122" /><path d="M115 117 Q116 120 114 122" /></g>;
    default: return null;
  }
}

function Earrings({ style, ex }: { style: string; ex: [number, number] }) {
  const [l, r] = ex;
  switch (style) {
    case "studs": return <g fill="#e6dac8" stroke="#8f849f" strokeWidth="0.6"><circle cx={l} cy="104" r="2.2" /><circle cx={r} cy="104" r="2.2" /></g>;
    case "hoops": return <g stroke="#c9a24a" strokeWidth="1.8" fill="none"><circle cx={l} cy="108" r="4.5" /><circle cx={r} cy="108" r="4.5" /></g>;
    case "single": return <circle cx={l} cy="108" r="4.5" stroke="#b9b4ae" strokeWidth="1.8" fill="none" />;
    case "gold": return <g stroke="#c9a24a" strokeWidth="2.4" fill="none"><circle cx={l} cy="112" r="7.5" /><circle cx={r} cy="112" r="7.5" /></g>;
    default: return null;
  }
}

function Piercing({ style }: { style: string }) {
  const s = { stroke: "#b9b4ae", strokeWidth: 1.6, fill: "none" };
  switch (style) {
    case "nosering": return <circle cx="104.5" cy="108" r="2.6" {...s} />;
    case "septum": return <path d="M97 110 Q100 114.5 103 110" {...s} />;
    case "brow": return <g fill="#b9b4ae"><circle cx="119" cy="76" r="1.4" /><circle cx="122" cy="82" r="1.4" /></g>;
    case "lip": return <circle cx="104" cy="124" r="2.6" {...s} />;
    default: return null;
  }
}

export function Avatar({ config, size = 96, className, title, zoom = false }: { config: AvatarConfig; size?: number; className?: string; title?: string; zoom?: boolean }) {
  const id = useId().replace(/:/g, "");
  const skin = SKIN[config.skin];
  const hc = HAIR_COLORS[config.hairColor];
  const face = FACE[config.face];
  const halfW = face === "round" ? 41 : face === "long" ? 35 : face === "square" ? 39 : 38;
  const ex: [number, number] = [100 - halfW + 1, 100 + halfW - 1];
  const hair = HAIR[config.hair];
  const browColor = hair === "none" ? shade(hc, -0.1) : hc;
  return (
    <svg viewBox={zoom ? "48 54 104 104" : "0 0 200 200"} width={size} height={size} className={className} role="img" aria-label={title ?? "Avatar"}>
      <defs><clipPath id={`c${id}`}><circle cx="100" cy="100" r="100" /></clipPath></defs>
      <g clipPath={`url(#c${id})`}>
        <rect width="200" height="200" fill={BG_COLORS[config.bg]} />
        <g transform="translate(-12 -2) scale(1.12)">
        <HairBack style={hair} c={hc} />
        <rect x="88" y="118" width="24" height="40" rx="8" fill={shade(skin, -0.06)} />
        <Outfit style={OUTFIT[config.outfit]} c={OUTFIT_COLORS[config.outfitColor]} skin={skin} />
        <Neckwear style={NECK[config.neck]} />
        <circle cx={ex[0]} cy="96" r="8" fill={shade(skin, -0.04)} />
        <circle cx={ex[1]} cy="96" r="8" fill={shade(skin, -0.04)} />
        <Face shape={face} fill={skin} />
        <Marks style={MARKS[config.marks]} />
        <Eyes style={EYES[config.eyes]} c={EYE_COLORS[config.eyeColor]} />
        <Brows style={BROWS[config.brows]} c={browColor} />
        <Nose style={NOSE[config.nose]} skin={skin} />
        <Mouth style={MOUTH[config.mouth]} />
        <FacialHair style={FACIAL_HAIR[config.facialHair]} c={hc} />
        <Piercing style={PIERCING[config.piercing]} />
        <HairFront style={hair} c={hc} />
        <Headwear style={HEADWEAR[config.headwear]} c={OUTFIT_COLORS[config.headwearColor]} />
        <Glasses style={GLASSES[config.glasses]} />
        <Earrings style={EARRINGS[config.earrings]} ex={ex} />
        </g>
      </g>
    </svg>
  );
}
