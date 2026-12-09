// Photo et logo d'un resto, pour la démo : on lit l'image de partage (og:image) et l'icône du site officiel du resto.
// Sécurité : on ne va chercher que les sites listés dans nos données (pas d'URL libre), avec un délai court.
// Résultat mis en cache 7 jours chez Vercel. Sans image trouvée : photo d'illustration (photo) ou 404 (logo).
import places from "../../../../public/data/places.json";
import { illustrationFor } from "@/lib/photos";

type P = { id: string; n: string; c: string; w?: string; ch?: string };
const byId = new Map((places as P[]).map((p) => [p.id, p]));

// Sites officiels des grandes enseignes (pour leur logo).
const CHAIN_SITES: Record<string, string> = {
  "McDonald's": "https://www.mcdonalds.fr", "Paul": "https://www.paul.fr", "Burger King": "https://www.burgerking.fr",
  "Domino's": "https://www.dominos.fr", "Subway": "https://www.subway.com/fr-FR", "KFC": "https://www.kfc.fr", "O'Tacos": "https://www.o-tacos.com",
  "Ange": "https://www.boulangerie-ange.fr", "Boulangerie Louise": "https://www.boulangerielouise.com", "3 Brasseurs": "https://www.3brasseurs.com",
  "Quick": "https://www.quick.fr", "Marie Blachère": "https://www.marieblachere.com", "Au Bureau": "https://www.aubureau.fr", "Flunch": "https://www.flunch.fr",
  "Pizza Hut": "https://www.pizzahut.fr", "Hippopotamus": "https://www.hippopotamus.fr", "Chicken Street": "https://www.chickenstreet.fr",
  "La Mie Câline": "https://www.lamiecaline.com", "Memphis": "https://www.memphis-coffee.com", "Pokawa": "https://www.pokawa.com",
  "Buffalo Grill": "https://www.buffalo-grill.fr", "Five Guys": "https://www.fiveguys.fr", "Popeyes": "https://www.popeyes.fr", "Sushi Shop": "https://www.sushishop.fr",
  "Big Fernand": "https://bigfernand.com", "Bioburger": "https://www.bioburger.fr", "Pitaya": "https://www.pitaya-thaistreetfood.com", "Bolkiri": "https://www.bolkiri.fr",
  "Mezzo di Pasta": "https://www.mezzodipasta.fr", "La Pataterie": "https://www.lapataterie.com", "Le Paradis du Fruit": "https://www.leparadisdufruit.fr",
  "Pizza Paï": "https://www.pizzapai.fr", "Campanile": "https://www.campanile.com", "Banette": "https://www.banette.fr", "Basilic & Co": "https://www.basilic-and-co.com",
};
// Article Wikipédia (fr) de chaque enseigne : on y retrouve le logo officiel (propriété P154 de Wikidata).
const CHAIN_WIKI: Record<string, string> = {
  "McDonald's": "McDonald's", "Burger King": "Burger King", "KFC": "KFC", "Subway": "Subway (restaurant)", "Domino's": "Domino's Pizza",
  "Quick": "Quick (restaurant)", "Paul": "Paul (entreprise)", "O'Tacos": "O'Tacos", "Pizza Hut": "Pizza Hut", "Five Guys": "Five Guys",
  "Popeyes": "Popeyes", "Flunch": "Flunch", "Hippopotamus": "Hippopotamus (restaurant)", "Buffalo Grill": "Buffalo Grill", "Sushi Shop": "Sushi Shop",
  "Marie Blachère": "Marie Blachère", "La Mie Câline": "La Mie Câline", "Memphis": "Memphis Coffee", "3 Brasseurs": "Les 3 Brasseurs",
  "Au Bureau": "Au Bureau", "Big Fernand": "Big Fernand", "Campanile": "Campanile (hôtellerie)", "Pokawa": "Pokawa", "Bioburger": "Bioburger",
  "Chicken Street": "Chicken Street", "Ange": "Boulangerie Ange", "Banette": "Banette", "La Pataterie": "La Pataterie", "Pizza Paï": "Pizza Paï",
  "Le Paradis du Fruit": "Le Paradis du Fruit", "Mezzo di Pasta": "Mezzo di Pasta", "Starbucks": "Starbucks", "Brioche Dorée": "Brioche Dorée",
};
async function wikiFile(chain: string, prop: "P154" | "P18") {
  const title = CHAIN_WIKI[chain]; if (!title) return null;
  try {
    const h = { "user-agent": "MiamClubDemo/0.1 (prototype; logo lookup)" };
    const a = await fetch(`https://fr.wikipedia.org/w/api.php?action=query&prop=pageprops&redirects=1&format=json&titles=${encodeURIComponent(title)}`, { headers: h, signal: AbortSignal.timeout(4000) }).then((r) => r.json());
    const page = Object.values(a?.query?.pages ?? {})[0] as { pageprops?: { wikibase_item?: string } } | undefined;
    const qid = page?.pageprops?.wikibase_item; if (!qid) return null;
    const b = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetclaims&property=${prop}&format=json&entity=${qid}`, { headers: h, signal: AbortSignal.timeout(4000) }).then((r) => r.json());
    const file = b?.claims?.[prop]?.[0]?.mainsnak?.datavalue?.value as string | undefined;
    return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, "_"))}?width=${prop === "P154" ? 256 : 900}` : null;
  } catch { return null; }
}
const CHAIN_DOMAINS = Object.fromEntries(Object.entries(CHAIN_SITES).map(([k, v]) => [k, new URL(v).hostname.replace(/^www\./, "")]));

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const WEEK = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";

async function page(url: string) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(5000) });
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return null;
    const html = (await r.text()).slice(0, 400_000);
    return { html, base: r.url };
  } catch { return null; }
}
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
const abs = (u: string, base: string) => { try { const x = new URL(u.replace(/&amp;/g, "&"), base); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; } };

function ogImage(html: string, base: string) {
  for (const tag of html.match(/<meta[^>]+>/gi) ?? []) {
    const key = (attr(tag, "property") ?? attr(tag, "name") ?? "").toLowerCase();
    if (["og:image", "og:image:url", "og:image:secure_url", "twitter:image"].includes(key)) { const c = attr(tag, "content"); if (c) return abs(c, base); }
  }
  return null;
}
function bestIcon(html: string, base: string) {
  let best: { url: string; score: number } | null = null;
  for (const tag of html.match(/<link[^>]+>/gi) ?? []) {
    const rel = (attr(tag, "rel") ?? "").toLowerCase(); const href = attr(tag, "href");
    if (!href || !rel.includes("icon")) continue;
    const size = Number((attr(tag, "sizes") ?? "").split("x")[0]) || (rel.includes("apple") ? 180 : href.endsWith(".svg") ? 150 : 32);
    const url = abs(href, base); if (!url) continue;
    if (!best || size > best.score) best = { url, score: size };
  }
  return best && best.score >= 64 ? best.url : null;
}

async function resolve(p: P, kind: "photo" | "logo") {
  const own = p.w ? (p.w.startsWith("http") ? p.w : `https://${p.w}`) : null;
  const chain = p.ch ? CHAIN_SITES[p.ch] : undefined;
  const site = kind === "logo" ? chain ?? own : own ?? chain ?? null;
  if (kind === "logo" && p.ch) { const w = await wikiFile(p.ch, "P154"); if (w) return { url: w, source: "https://commons.wikimedia.org" }; }
  const doc = site ? await page(site) : null;
  let url = doc ? (kind === "photo" ? ogImage(doc.html, doc.base) : bestIcon(doc.html, doc.base)) : null;
  let source: string | null = url && doc ? doc.base : null;
  if (!url && kind === "logo" && p.ch && CHAIN_DOMAINS[p.ch]) { url = `https://www.google.com/s2/favicons?domain=${CHAIN_DOMAINS[p.ch]}&sz=128`; source = chain ?? null; }
  if (!url && kind === "photo" && p.ch) { url = await wikiFile(p.ch, "P18"); source = url ? "https://commons.wikimedia.org" : null; }
  if (!url && kind === "photo") { url = illustrationFor(p.c, p.id); source = null; }
  return { url, source };
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const p = byId.get(q.get("id") ?? "");
  if (!p) return new Response("not found", { status: 404 });
  if (q.get("format") === "json") {
    const [photo, logo] = await Promise.all([resolve(p, "photo"), resolve(p, "logo")]);
    return Response.json({ photo: photo.url, photoSource: photo.source, logo: logo.url }, { headers: { "cache-control": WEEK } });
  }
  const { url } = await resolve(p, q.get("type") === "logo" ? "logo" : "photo");
  if (!url) return new Response(null, { status: 404, headers: { "cache-control": WEEK } });
  return new Response(null, { status: 302, headers: { location: url, "cache-control": WEEK } });
}
