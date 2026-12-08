"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Burger, LAYERS, type Layer } from "./Burger";
import { FoodIcon } from "@/components/Art";
import { APP_NAME } from "@/config/brand";

const RED = "#d8322a", CREAM = "#fbf1e1", BROWN = "#2b1410", MUSTARD = "#f2b52a";

/** Avancement du défilement à travers un bloc (0 quand il arrive, 1 quand il part). */
function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(Math.min(1, Math.max(0, total > 0 ? -r.top / total : r.top < window.innerHeight / 2 ? 1 : 0)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return [ref, p] as const;
}

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setR(m.matches);
    const f = () => setR(m.matches); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const span = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));

// Position verticale (en % de la hauteur du dessin) de chaque couche une fois le burger éclaté.
const LABEL_Y: Record<Layer, number> = { bunTop: 18.5, lettuce: 40, tomato: 51, cheese: 63, patty: 76, bunBottom: 93 };
const FEATURES: Record<Layer, [string, string]> = {
  bunTop: ["La carte", "Les 2 499 adresses de la métropole lilloise, de la friterie du coin au resto du dimanche."],
  lettuce: ["La note", "Chaque plat noté sur 5, à la demi-étoile près."],
  tomato: ["La preuve", "Ton téléphone confirme que tu étais sur place."],
  cheese: ["L'album", "Chaque plat goûté devient une carte. Les plus rares brillent."],
  patty: ["Les potes", "Tu vois ce qu'ils mangent, et tu leur lances : va goûter ça et dis-moi."],
  bunBottom: ["Le classement", "Trophées et classement des plus gros mangeurs de ta bande."],
};

export const WELCOME_SEEN = "welcome-seen";

/** Présentation au premier lancement : le burger se décompose au défilement pour montrer chaque fonction. */
export function Landing() {
  const router = useRouter();
  const finish = () => { localStorage.setItem(WELCOME_SEEN, "1"); router.push("/"); };
  const reduced = useReducedMotion();
  const [storyRef, sp] = useScrollProgress<HTMLElement>();
  const [cardsRef, cp] = useScrollProgress<HTMLElement>();
  const spread = reduced ? 1 : span(sp, 0.06, 0.34) * (1 - span(sp, 0.86, 0.98));
  const labelsOut = reduced ? 0 : span(sp, 0.82, 0.88);
  const fan = reduced ? 1 : span(cp, 0.1, 0.6);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 639px)");
    const f = () => setNarrow(m.matches); f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  return (
    <div style={{ background: CREAM, color: BROWN }} className="overflow-x-clip font-sans">
      {/* Accueil */}
      <section style={{ background: RED, color: CREAM }} className="relative flex min-h-dvh flex-col justify-between px-6 pb-10 pt-8 md:px-14">
        <header className="flex items-center justify-between">
          <span className="font-display text-xl font-bold">{APP_NAME}</span>
          <button onClick={finish} className="rounded-full border-2 px-4 py-2 text-sm font-semibold" style={{ borderColor: CREAM }}>Passer</button>
        </header>
        <div className="grid items-end gap-8 md:grid-cols-[1.3fr_1fr]">
          <h1 className="font-display text-[clamp(3.2rem,11vw,9.5rem)] font-bold leading-[0.86] tracking-[-0.04em]">
            Ne choisis plus un resto.<br />Choisis un plat.
          </h1>
          <div className="flex flex-col gap-5 md:pb-4">
            <p className="max-w-[34ch] text-lg leading-snug md:text-xl">
              Note le plat exact que tu as adoré, garde-le dans ton album et dis à tes potes où aller manger. À Lille d’abord.
            </p>
            <a href="#histoire" className="w-fit rounded-full px-6 py-3.5 font-semibold" style={{ background: CREAM, color: RED }}>Fais défiler pour découvrir</a>
          </div>
        </div>
      </section>

      {/* Le burger éclaté, piloté par le défilement */}
      <section id="histoire" ref={storyRef} className="relative" style={{ height: reduced ? "auto" : "520vh" }}>
        <div className={`${reduced ? "" : "sticky top-0"} flex h-dvh items-center justify-center overflow-hidden`}>
          <div className="relative h-[86dvh] w-full max-w-6xl">
            <Burger spread={spread} style={narrow ? { transform: `translateX(${(1 - spread) * 51}%)` } : undefined} className="absolute left-[-34%] top-0 h-full w-auto sm:left-[2%] md:left-1/2 md:-translate-x-1/2" />
            {LAYERS.map((l, i) => {
              const start = 0.3 + i * 0.075;
              const o = reduced ? 1 : span(sp, start, start + 0.06) * (1 - labelsOut);
              const right = i % 2 === 0;
              return (
                <div key={l} className={`absolute left-[50%] w-[46%] md:w-[30%] ${right ? "md:left-[64%]" : "md:left-[6%] md:text-right"}`}
                  style={{ top: `${LABEL_Y[l]}%`, opacity: o, transform: `translateY(calc(-50% + ${(1 - o) * 14}px))` }}>
                  <div className={`flex items-center gap-3 ${right ? "" : "md:flex-row-reverse"}`}>
                    <span className="hidden h-px flex-1 md:block" style={{ background: BROWN, opacity: 0.35 }} />
                    <h2 className="font-display text-xl font-bold md:text-3xl">{FEATURES[l][0]}</h2>
                  </div>
                  <p className="mt-1 text-sm leading-snug md:text-base" style={{ color: "#6b4a3f" }}>{FEATURES[l][1]}</p>
                </div>
              );
            })}
            <p className="absolute inset-x-0 bottom-[6%] text-center font-display text-3xl font-bold md:text-5xl"
              style={{ opacity: reduced ? 0 : span(sp, 0.92, 0.99) }}>Tout ça tient dans ta poche.</p>
          </div>
        </div>
      </section>

      {/* L'album en cartes */}
      <section ref={cardsRef} style={{ background: BROWN, color: CREAM, height: reduced ? "auto" : "220vh" }} className="relative">
        <div className={`${reduced ? "" : "sticky top-0"} grid h-dvh items-center gap-10 px-6 md:grid-cols-2 md:px-14`}>
          <div className="max-w-md">
            <h2 className="font-display text-5xl font-bold leading-[0.95] tracking-[-0.03em] md:text-6xl">Ton estomac a une collection.</h2>
            <p className="mt-5 text-lg leading-snug" style={{ color: "#e9d3c2" }}>
              Le Big Mac d’à côté est une carte commune. Le burger au Maroilles du Vieux-Lille, beaucoup plus rare. Le plat signature cité par la presse brille comme une carte légendaire.
            </p>
          </div>
          <div className="relative mx-auto h-[360px] w-[300px]">
            {([["common", "Big Mac", "McDonald's Lille-Centre", "burger", -1], ["rare", "Le Brigitte", "Big Fernand, Vieux-Lille", "burger", 0], ["legendary", "Kebab assiette", "Le Pacha, Wazemmes", "kebab", 1]] as const).map(([tier, name, place, cat, k]) => (
              <div key={name} className={`card-${tier} absolute left-1/2 top-1/2 flex h-[300px] w-[210px] flex-col gap-2 rounded-[20px] p-3.5`}
                style={{ transform: `translate(-50%, -50%) translateX(${k * 92 * fan}px) translateY(${Math.abs(k) * 18 * fan}px) rotate(${k * 12 * fan}deg)`, zIndex: k === 0 ? 2 : 1, color: tier === "legendary" ? CREAM : BROWN }}>
                <span className="text-[11px] font-semibold" style={{ opacity: 0.75 }}>{tier === "common" ? "Commune" : tier === "rare" ? "Rare" : "Légendaire"}</span>
                <div className="card-art flex flex-1 items-center justify-center rounded-xl"><FoodIcon category={cat} tier={tier} className="h-24 w-24" /></div>
                <div className="font-display text-lg font-bold leading-tight">{name}</div>
                <div className="text-xs" style={{ opacity: 0.7 }}>{place}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lille */}
      <section className="px-6 py-24 md:px-14 md:py-32">
        <h2 className="max-w-4xl font-display text-[clamp(2.4rem,6vw,4.8rem)] font-bold leading-[0.95] tracking-[-0.03em]">
          973 fast-foods, 1 086 restos et 429 boulangeries, déjà sur la carte.
        </h2>
        <p className="mt-6 max-w-[60ch] text-lg leading-relaxed" style={{ color: "#6b4a3f" }}>
          Wazemmes, le Vieux-Lille, Fives, Moulins, Villeneuve-d’Ascq, Roubaix, Tourcoing et 84 autres communes de la métropole. Il manque ta friterie préférée ? Tu l’ajoutes en mangeant.
        </p>
      </section>

      {/* Fin */}
      <section style={{ background: MUSTARD, color: BROWN }} className="px-6 py-20 md:px-14">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <h2 className="max-w-2xl font-display text-5xl font-bold leading-[0.95] tracking-[-0.03em] md:text-7xl">Ton prochain repas mérite une carte.</h2>
          <button onClick={finish} className="rounded-full px-7 py-4 text-lg font-semibold" style={{ background: RED, color: CREAM }}>C&apos;est parti</button>
        </div>
      </section>
      <footer className="px-6 py-8 text-xs md:px-14" style={{ color: "#6b4a3f" }}>
        {APP_NAME} est un nom provisoire. Carte et lieux © les contributeurs d&apos;OpenStreetMap.
      </footer>
    </div>
  );
}
