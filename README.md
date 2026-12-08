# Puffport — prototype (privé)

App web (PWA) pour explorer les coffeeshops d'Amsterdam et collectionner chaque weed goûtée comme une carte.

> Le nom de l'app se change dans `src/config/brand.ts`.

## Ce qu'il y a dedans
- **Explorer** : carte d'Amsterdam avec les 31 shops, recherche par nom ou quartier.
- **Fiche shop** : adresse, horaires, fiabilité du menu, toutes ses cartes (filtre herbe / hash / autres).
- **Carte** « variété @ shop » : rareté, prix, THC, description du shop, avis publics.
- **Album** : tes cartes rangées par shop ou par rareté, ta progression.
- **Comptes avec pseudo** (Supabase), note goût / effet, note perso privée, avis signé ou anonyme.
- **3 langues** : anglais, néerlandais, français (Profil > Langue).
- Écran « 18 ans ou plus » à la première visite.

## Rareté des cartes
- **Légendaire** : vendue dans un seul shop et haut de gamme (THC ≥ 25 %, herbe ≥ 18 €/g, ou rosin).
- **Rare** : dans 1 ou 2 shops et premium (THC ≥ 20 % ou ≥ 14 €/g).
- **Commune** : tout le reste.

Règle dans `scripts/export_data.py`, qui régénère `src/data/*.json` depuis le fichier Excel des coffeeshops.

## Lancer en local
```bash
npm install
cp .env.example .env.local   # puis mets l'URL et la clé "publishable" de ton projet Supabase
npm run dev
```

## Base de données
Le schéma est dans `supabase/migrations/0001_init.sql` (profils, carnet, avis + règles de sécurité).

## Données
Carte : © OpenStreetMap, fond CARTO. Menus : relevés de décembre 2026, à vérifier sur place.
