import openpyxl, json, re, unicodedata, sys
coords = json.loads(sys.argv[1])
wb = openpyxl.load_workbook('/mnt/project-files/coffeeshops/base_coffeeshops_amsterdam_v1.xlsx', read_only=True)
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode()
    return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
shops=[]; byid={}
for r in wb['Coffeeshops'].iter_rows(min_row=2, values_only=True):
    if not r[0]: continue
    s=dict(id=r[0], slug=slug(r[1]), name=r[1], district=r[2], address=r[3], hours=r[4], website=r[5], phone=r[6],
           menuDate=str(r[8]) if r[8] else None, reliability=(r[9] or 'D')[0], lat=coords[r[0]][0], lng=coords[r[0]][1])
    shops.append(s); byid[r[0]]=s
count={}
prods=[]
for r in wb['Fiches produit'].iter_rows(min_row=2, values_only=True):
    if not r[0]: continue
    prods.append(r)
    count.setdefault(r[4] or r[3], set()).add(r[1])
out=[]
for r in prods:
    v=r[4] or r[3]; n=len(count[v])
    top=(r[10] and float(r[10])>=25 and r[5]!='hash') or (r[8] and float(r[8])>=18 and r[5]=='weed') or r[5]=='rosin'
    mid=(r[10] and float(r[10])>=20) or (r[8] and float(r[8])>=14) or ('>€14' in (r[9] or ''))
    rar='legendary' if (n==1 and top) else ('rare' if (n<=2 and (mid or top)) else 'common')
    t=(r[6] or '').lower()
    t='indica' if 'indica' in t else 'sativa' if 'sativa' in t else 'hybrid' if 'hybrid' in t or 'hybride' in t else None
    cat={'weed':'weed','hash':'hash','preroll':'preroll','edible':'edible','rosin':'extract'}.get(r[5],'other')
    ppg=r[8] and float(r[8])
    gold=bool(ppg and ((cat=='weed' and ppg>=18) or (cat=='hash' and ppg>=45) or (cat=='extract' and ppg>=60)))
    out.append(dict(id=r[0], slug=slug(f"{r[3]}-{r[0]}"), shopId=r[1], name=r[3], strain=v, category=cat, gold=gold, type=t,
        price=r[7], pricePerGram=r[8], priceBand=(r[9] or '').replace(' (bande Greenmeister)','') or None, thc=r[10], brand=r[11],
        description=r[12], menuDate=str(r[14]) if r[14] else None, toCheck=bool(r[15]), rarity=rar, shopsWithStrain=n))
for s in shops:
    s['productCount']=sum(1 for p in out if p['shopId']==s['id'])
json.dump(shops, open('src/data/shops.json','w'), ensure_ascii=False, indent=1)
json.dump(out, open('src/data/products.json','w'), ensure_ascii=False)
from collections import Counter
print(len(shops), len(out), Counter(p['rarity'] for p in out), Counter(p['category'] for p in out), Counter(s['reliability'] for s in shops))
