# Ce qui reste devant

> Raccourci le 18 décembre 2026 par la découpe (livraison 1). Ce qui est
> livré est parti dans `archives/BACKLOG-livre.md`. Ce qui reste ouvert
> sera réparti dans les notices des modules à la livraison 6 ; d'ici là,
> il tient ici.
>
> Les lots 7, 8 et 9 ne sont plus ici : ils ont leur fichier dans
> `missions/`.

## 🏆 v2 — Compétitif (« chess.com de la pétanque »)

| # | Item | Détail | Effort | Dépend de |
|---|------|--------|--------|-----------|
| 9 | **Identité légère** | Pseudo réservé + authentification anonyme Firebase persistante (pas de mot de passe, pas d'email) | M | — |
| 10 | **Sécurisation Firebase** | Règles de lecture/écriture, fin du mode ouvert ; passage hors « mode test » | M | 9 |
| 11 | **Anti-triche serveur** | Cloud Function qui rejoue chaque lancer (la physique déterministe le permet) et rejette les résultats truqués | L | 10 |
| 12 | **Classement Elo** | Elo par pseudo, historique des parties, page classement | M | 9, 11 |
| 13 | **Matchmaking public (Elo vs inconnus)** | ⏸️ Conservé mais **dépriorisé** (analyse concurrentielle : le poison de la catégorie) — à rouvrir quand le jeu entre amis tournera fort | L | 9, 12 |
| 14 | **Mode 2 équipes** | Le format classique 1 c. 1 / doublette / triplette, nécessaire pour un Elo sérieux | S | — |
| 15 | **Spectateurs & partage** | Lien spectateur d'une partie en cours, replay complet d'une partie finie | M | — |
| 36 | **Page d'accueil hub** | Partie rapide 1-clic (vs bot, sans alcool, terrain classique), multijoueur, classement Elo, boutique | M | 9 |

## 🏔️ v3 — Contenus & profondeur

| # | Item | Détail | Effort | Dépend de |
|---|------|--------|--------|-----------|
| 16 | **Terrains à effets** | Gravier (freine), terrain dur (les tirs rebondissent), bosselé (déviations), dévers, racine de platane en obstacle | L | — |
| 17 | **Rotation de terrains** | Terrain du jour / choix en matchmaking | S | 16, 13 |
| 18 | **Tournois** | Bracket à élimination entre équipes, sur un code partagé | M | 14 |
| 19 | **Statistiques joueur** | % de carreaux, précision de pointé, mènes gagnées, historique d'ivresse 🍹 | M | 9 |
| 20 | **Cosmétiques** | Couleurs et motifs de boules, cochonnets fantaisie | M | 9 |

## 📱 v2.5 — Distribution & rétention *(ajouté après l'analyse concurrentielle)*

| # | Item | Détail | Effort | Dépend de |
|---|------|--------|--------|-----------|
| 30 | **PWA installable** | Icône sur l'écran d'accueil, plein écran, chargement instantané — le jeu « ressemble » à une app, sans store ni 290 Mo | S | — |
| 31 | **Notifications push** | « C'est ton tour ! », « Tournée reçue 🍹 » — LA clé de rétention d'un jeu au tour par tour (Android + iOS ≥ 16.4 en PWA) | M | 30 |
| 32 | **App native (wrapper Capacitor)** | Le même code web empaqueté pour App Store/Play. Modèle « un possède, tous jouent » : le porteur de l'app crée la partie et invite les autres par simple lien web | M | 30 |
| 33 | **Stratégie d'achats** | Stores : achat d'impulsion facile mais 15-30 % de commission ; web : Stripe ~2 %. Mixte : le Pastis Club vendu sur le web (modèle chess.com), le confort en app | M | 32 |

## 💰 v4 — Commercialisation

| # | Item | Détail | Effort | Dépend de |
|---|------|--------|--------|-----------|
| 21 | **Contenu alcool** | ⚠️ Bloquant pubs : version publique sans alcool (gages) ou vérification 18+ — **à valider avec un juriste** (loi Évin) | M | Juriste |
| 22 | **Marque** | Nom du jeu, logo, nom de domaine | S | Flavio |
| 23 | **Hébergement dédié** | Quitter GitHub Pages (interdit aux sites commerciaux) pour un hébergeur adapté | S | 22 |
| 24 | **Firebase Blaze** | Plan payant, quotas, monitoring des coûts | S | 10 |
| 25 | **RGPD & CMP** | Bannière de consentement certifiée, politique de confidentialité, mentions légales, modération des pseudos | M | 21, 23 |
| 26 | **Distribution** | Soumission aux portails de jeux (CrazyGames, Poki…) : trafic + partage de revenus, chemin le plus court vers les premiers euros | M | 21 |
| 27 | **Publicité directe** | Régie (rewarded ads : une pub pour rejouer/bonus) une fois le trafic établi | M | 25, 26 |
| 28 | **Pastis Club 🍹** | Abonnement premium : sans pub, stats avancées, terrains exclusifs, cosmétiques — le vrai moteur de revenus (modèle chess.com : ~88 % du CA en abonnements) | L | 19, 25 |
| 29 | **Encaisser** | Rattacher les revenus au statut d'indépendant — **à valider avec le comptable** | S | Comptable |
| 34 | **i18n : version anglaise** | Textes du jeu, de l'aide et du salon en anglais (sélection par la langue du navigateur) — prérequis des portails de jeux | M | 26 |

---

## Le chemin critique

**Marche graphique 1 → Bot (2-4) → PWA + notifications (30-31) → Identité (9) → Sécurisation (10-11) → Classement entre amis (12) → App stores (32) → Portails (21, 26) → Pastis Club (28, 33)**

Chaque étape rend la suivante possible : les graphismes réparent la première impression, le bot crée la rétention solo, les notifications ramènent les joueurs à chaque tour, l'identité permet le classement, le classement crée l'habitude, l'app donne la vitrine, et le trafic seul rend la monétisation intéressante. La pub n'arrive qu'en avant-dernier — comme chez le modèle de référence.
