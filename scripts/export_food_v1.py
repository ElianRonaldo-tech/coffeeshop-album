"""Construit les données de l'app food depuis /mnt/project-files/food-lille/v1.

Sorties : public/data/places.json (lieux, chargé à la demande) et src/data/dishes.json (plats).
Lancer depuis la racine du dépôt : python3 scripts/export_food_v1.py
"""
import json, re, unicodedata
from collections import Counter
from pathlib import Path

SRC = Path("/mnt/project-files/food-lille/v1")
lieux = json.load(open(SRC / "lieux.json"))
plats = json.load(open(SRC / "plats.json"))
chaines = json.load(open(SRC / "cartes_chaines.json"))
sigs = json.load(open(SRC / "plats_signature.json"))

osm_count = Counter(x["osm_id"] for x in lieux if x["osm_id"])
def place_id(x):
    o = x["osm_id"]
    return o if o and osm_count[o] == 1 else x["id"]

def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

CAT = {"fast_food_autre": "autre", "brasserie": "restaurant", "pâtes": "pates", "sucré": "sucre"}
mel_to_id, places = {}, []
for x in lieux:
    pid = place_id(x)
    mel_to_id[x["id"]] = pid
    if not isinstance(x["lat"], (int, float)): continue  # sans position, pas sur la carte
    cat = x["categorie"]
    if x["segment"] == "glacier": cat = "glacier"
    cat = CAT.get(cat, cat)
    p = {
        "id": pid, "n": x["nom"] or "Sans nom", "s": x["segment"], "c": cat,
        "lat": round(x["lat"], 6), "lng": round(x["lng"], 6), "v": x["commune"],
    }
    opt = {"ch": x["chaine"], "a": x["adresse"], "cp": x["code_postal"], "q": x["quartier"] or x["commune_associee"],
           "w": x["site"], "t": x["telephone"], "h": x["horaires"]}
    p.update({k: v for k, v in opt.items() if v})
    if x["halal"] in ("yes", "only"): p["halal"] = 1
    if x["vegetarien"] in ("yes", "only", "limited"): p["veg"] = 1
    if x["populaire"] == "oui": p["pop"] = 1
    if x["a_verifier"]: p["chk"] = 1
    places.append(p)

dishes = []
menu_names = {}
for d in plats:
    pid = mel_to_id[d["lieu_id"]]
    menu_names.setdefault(pid, set()).add(norm(d["nom"]))
    dishes.append({"id": d["id"], "place": pid, "n": d["nom"], "c": d["categorie"] or "autre",
                   "price": d["prix_eur"] if d["prix_eur"] not in ("", None) else None,
                   "d": d["description"] or None, "src": d["source"], "date": d["date_carte"] or None,
                   "kind": "menu"})
for d in sigs:
    pid = mel_to_id[d["lieu_id"]]
    k = norm(d["nom"])
    known = menu_names.get(pid, set())
    match = next((m for m in known if k and (k in m or m in k)), None)
    if match:  # déjà sur la carte : on marque le plat comme signature
        for dd in dishes:
            if dd["place"] == pid and norm(dd["n"]) == match: dd["kind"] = "signature"
        continue
    dishes.append({"id": d["id"], "place": pid, "n": d["nom"], "c": d["categorie"] or "autre", "price": None,
                   "d": d["description"] or None, "src": d["source"], "date": d["date_source"] or None, "kind": "signature"})
chain_tpl = [{"id": c["id"], "chain": c["chaine"], "n": c["nom"], "c": c["categorie"] or "autre",
              "price": float(c["prix_indicatif_eur"]) if str(c["prix_indicatif_eur"]).strip() else None,
              "src": c["source"], "date": c["date_carte"] or None} for c in chaines]

Path("public/data").mkdir(parents=True, exist_ok=True)
json.dump(places, open("public/data/places.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump({"dishes": dishes, "chains": chain_tpl}, open("src/data/dishes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(places), "lieux,", len(dishes), "plats,", len(chain_tpl), "plats de chaîne,",
      sum(1 for d in dishes if d["kind"] == "signature"), "signatures")
print(Counter(p["c"] for p in places).most_common())
