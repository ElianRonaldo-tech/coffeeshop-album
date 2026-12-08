"""Génère src/data/shops.json et products.json depuis la base v2 (coffeeshops/v2/*.json).
Usage : python3 scripts/export_data_v2.py /chemin/vers/coffeeshops/v2
"""
import json, re, sys, unicodedata
from collections import Counter, defaultdict

src = sys.argv[1]
S = json.load(open(f"{src}/shops.json")); P = json.load(open(f"{src}/products.json"))
EXTRA_COORDS = {"AMS-178": (52.3725695, 4.8594229)}  # NCC Power Flower, géocodé depuis l'adresse

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
def num(v):
    try: return float(v) if v not in ("", None) else None
    except ValueError: return None

shops, seen = [], set()
for s in S:
    if s["statut"] == "ferme": continue
    lat, lng = s.get("lat"), s.get("lng")
    if not lat and s["id"] in EXTRA_COORDS: lat, lng = EXTRA_COORDS[s["id"]]
    if not lat: continue
    sl = slug(s["nom"]); sl = sl if sl not in seen else f"{sl}-{s['id'].lower()}"; seen.add(sl)
    shops.append(dict(id=s["id"], slug=sl, name=s["nom"], formerName=s.get("ancien_nom") or None,
        status="active" if s["statut"] == "actif" else "check", district=s.get("quartier") or None,
        address=s.get("adresse") or None, hours=s.get("horaires") or None, website=s.get("site") or None,
        phone=s.get("telephone") or None, menuDate=s.get("date_menu") or None, reliability=s.get("fiabilite") or "D",
        lat=float(lat), lng=float(lng), logo=s.get("logo_url") or None, range=s.get("gamme_shop") or None,
        medianWeed=num(s.get("prix_weed_median_g"))))
ids = {s["id"] for s in shops}
P = [p for p in P if p["shop_id"] in ids]

count = defaultdict(set)
for p in P: count[(p["variete_normalisee"] or p["nom_affiche"]).lower()].add(p["shop_id"])

out = []
for p in P:
    cat = p["categorie"] if p["categorie"] in ("weed", "hash", "preroll", "edible", "extract", "cbd") else "other"
    ppg, est, thc = num(p["prix_g"]), num(p["prix_g_estime"]), num(p["thc"])
    n = len(count[(p["variete_normalisee"] or p["nom_affiche"]).lower()])
    # Gold (app) : les plus chers, sur prix réel uniquement.
    gold = bool(ppg and ((cat in ("weed", "cbd") and ppg >= 18) or (cat == "hash" and ppg >= 45) or (cat == "extract" and ppg >= 60)))
    top = (thc and thc >= 25 and cat != "hash") or (ppg and ppg >= 18 and cat == "weed") or cat == "extract"
    mid = (thc and thc >= 20) or (est and est >= 14)
    rarity = "legendary" if (n == 1 and top) else ("rare" if (n <= 2 and (mid or top)) else "common")
    t = (p.get("type") or "").lower()
    t = "indica" if "indica" in t else "sativa" if "sativa" in t else "hybrid" if "hybri" in t else None
    band = p.get("bande_prix") or None
    out.append(dict(id=p["id"], slug=slug(f"{p['nom_affiche']}-{p['id']}"), shopId=p["shop_id"], name=p["nom_affiche"],
        strain=p["variete_normalisee"] or p["nom_affiche"], category=cat, gold=gold, type=t,
        price=p.get("prix_affiche") or None, pricePerGram=ppg, priceBand=band, priceEst=est, thc=thc,
        brand=p.get("marque") or None, description=p.get("description") or None, menuDate=p.get("date_menu") or None,
        toCheck=bool(p.get("a_verifier")), rarity=rarity, shopsWithStrain=n))
for s in shops: s["productCount"] = sum(1 for p in out if p["shopId"] == s["id"])
json.dump(shops, open("src/data/shops.json", "w"), ensure_ascii=False, indent=1)
json.dump(out, open("src/data/products.json", "w"), ensure_ascii=False)
print(len(shops), "shops", Counter(s["status"] for s in shops), len(out), "produits",
      Counter(p["rarity"] for p in out), "gold", sum(p["gold"] for p in out), Counter(p["category"] for p in out),
      "logos", sum(1 for s in shops if s["logo"]))
