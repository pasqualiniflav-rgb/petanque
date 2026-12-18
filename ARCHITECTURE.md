# Architecture technique

Décisions du 18 décembre 2026, chat dédié à la couche technique. Ce document dit comment le code est rangé, pourquoi, et où va la technique après la v1. Le chantier qui y mène est dans mission-decoupe.md. Le même texte est dans le dépôt, à la racine, sous le nom `ARCHITECTURE.md` : c'est celui que lisent les sessions Claude Code.

## Tranché par Flavio

- **Le chantier technique se fait tout de suite.** Le lot 7 est en pause le temps de la découpe.
- **Le code est rangé en modules**, pour que plusieurs sessions Claude Code travaillent en même temps, chacune sur sa branche. Sa phrase : « le lancer n'a rien à voir avec le terrain, qui n'a rien à voir avec le décor, qui n'a rien à voir avec les réglages ».
- **Le plan voit jusqu'à tout le cadrage** : classé, boutique, paiements, concours.
- **Serveur et hébergement après la v1** : gratuit, carte bancaire acceptée.
- La carte des modules ci-dessous (« ça me va »).

## Ce qui a été mesuré

Dépôt lu le 18 décembre 2026 (commit eb8a13c, lot 7 à la livraison 3).

- `App.jsx` : 4 825 lignes, 250 Ko. Le composant `Petanque` en occupe 2 442, avec 32 états, 52 refs, 25 effets et une soixantaine de fonctions internes. Il contient les écrans, le chrono, la synchro et deux boucles de lancer presque identiques (celle du lanceur, celle des autres appareils).
- Autour du composant, dans le même fichier : les règles, la physique, le bot, le son, Firebase, un ancien décor, la charte, le didacticiel, l'aide, les styles.
- Pas de serveur de jeu. Chaque téléphone lit la partie et la réécrit en entier dans Firebase, depuis 8 endroits du code. La dernière écriture arrivée gagne, et la version est l'heure du téléphone. La base n'a aucune connexion de joueur.
- Pas de `package.json`. Le jeu se compile par une commande recopiée de `BUILD.md`, et `app.js` compilé est rangé dans le dépôt à la main. React est chargé depuis un autre site.
- 264 Ko de notes dans le dépôt, dont 145 pour `BACKLOG.md`. Aucune notice ne dit à une session quoi lire.
- Ce qui est solide : 10 bancs de test, et une physique qui donne le même résultat au bit près sur tous les appareils.

## Le principe

Deux sessions peuvent travailler en même temps si elles n'écrivent jamais dans le même fichier. Le code est donc rangé par sujet, un dossier par sujet, et les sujets ne se parlent que par quelques formes fixées d'avance.

Les exemples de Flavio sont justes. Le décor et les réglages ne dépendent de rien. Le lancer et le terrain sont indépendants à une nuance près : le lancer est le geste du doigt, qui produit un coup ; le terrain est une carte ; les deux se rencontrent dans la physique, qui fait rouler la boule du coup sur la carte. Cela fait trois modules, et la physique est le seul endroit où ils se touchent.

## Les modules

Chaque module est un dossier de `src/`, avec son code, ses tests et sa notice.

| Module | Ce qu'il possède | Ce qu'il reçoit |
| --- | --- | --- |
| `lancer` | Le geste, la visée, la cible, la dispersion | La caméra ; il sort un coup |
| `physique` | Le vol, le roulé, les chocs, le dessin entre deux pas | Un coup et le terrain ; elle sort des positions |
| `terrain` | Les cotes du terrain, la carte à lire et sa teinte | Rien |
| `bot` | Le choix du coup, les niveaux | L'état de la partie ; il sort un coup |
| `regles` | Le tour, le score, la mène, la pause, la tournée, les figures d'office | Les positions |
| `decor` | Le ciel, les collines, les arbres, le muret | La caméra |
| `sol` | Le sable, les lignes, les boules, les ombres, les traces ; la couche 3D | La caméra et les positions |
| `personnages` | Les figures, leurs images, leurs poses | La caméra, qui lance |
| `partie` | Firebase, le salon, les absents : tout ce qui lit et écrit une partie | Les coups |
| `ecrans` | Un dossier par groupe d'écrans : accueil, salon, jeu, fin, réglages, didacticiel, tournée | L'état de la partie |
| `son` | Les cigales, la musique, les cris | Ce qui se passe dans le jeu |
| `app` (hors de `src/`) | L'enveloppe iOS et Android | Le jeu compilé |

**Le moteur.** `physique`, `regles`, `terrain`, `bot` et les calculs de `lancer` n'ont ni écran ni réseau. Ils tournent tels quels dans les tests, et tourneront tels quels sur le serveur du classé.

## Le tronc commun

Ce sont les fichiers que tous les modules utilisent. Ils sont petits et changent rarement.

| Dossier | Ce qu'il contient |
| --- | --- |
| `contrats` | Les formes échangées : l'état d'une partie, un coup, le fichier des réglages en chiffres |
| `camera` | La caméra unique, que toutes les couches reçoivent à chaque image |
| `boucle` | Ce qui se passe quand quelqu'un lance, chez lui et chez les autres : l'élan, le vol, l'arrivée, le retour de la caméra. Une seule boucle d'images, hors de React. Elle dessine une liste de couches sans les connaître |
| `socle` | Les couleurs, les polices, les boutons et les pièces communes des écrans |
| `outils` | Le compteur `?mesure`, les bancs, les scripts de vérification |

## Les règles du travail en parallèle

1. **Une session, un module, une branche.** La branche s'appelle `module/sujet`, par exemple `decor/lavande`. Une mission qui traverse plusieurs modules les déclare TOUS au départ, et personne d'autre ne travaille dans ces modules pendant ce temps. Si elle change un contrat, elle commence par là, seule, sur `main` (règle 4), et ne touche aux modules qu'ensuite. Exemple : les lots 7, 8 et 9 se suivent et traversent `contrats`, `physique`, `sol` et `terrain`.
2. **Une session n'écrit que dans le dossier de son module.** S'il lui faut un changement ailleurs, elle s'arrête et le dit à Flavio. Elle ne le fait pas.
3. **Un module n'utilise un autre module que par sa porte d'entrée** (son fichier `index.js`), jamais par ses fichiers internes.
4. **Le tronc commun ne se modifie que sur `main`**, par une seule session, quand rien d'autre n'est en cours. Les branches ouvertes reprennent `main` ensuite.
5. **Le jeu compilé n'est plus rangé dans le dépôt.** Un robot le compile à chaque envoi : `main` va à l'adresse du jeu, chaque branche à sa propre adresse d'essai, pour l'iPhone de Flavio.
6. **Chaque module porte ses tests et sa notice.** Une commande lance tous les tests. Une branche ne se fusionne que si les tests passent, si les frontières sont respectées (règles 2 et 3, vérifiées par un script) et si elle n'a touché que son dossier.
7. **Une copie du dépôt par session** sur le Mac de Flavio, sinon les sessions s'écrasent.

Ce qui ne se fait pas en parallèle : deux sessions sur le même module, et tout changement du tronc commun. Exemple avec la file du 18 décembre : le décor, les personnages, les écrans et l'app avancent ensemble ; le lot 7 (la couche 3D), le lot 8 (les chocs) et le lot 9 (le terrain à lire) traversent chacun plusieurs modules et se partagent `contrats`, `physique`, `sol` et `terrain`, donc ils se suivent.

## Le rangement du dépôt

Précisé le 18 décembre, 16 h. Une session ne lit que ce qui sert à son module.

| Dossier | Ce qu'il contient | Qui le lit |
| --- | --- | --- |
| La racine | `package.json`, `CLAUDE.md`, `ARCHITECTURE.md`, et rien du jeu | Toutes les sessions |
| `src/` | Le code, un dossier par module, chacun avec ses tests et sa notice | La session du module |
| `app/` | L'enveloppe iOS et Android | La session de l'app |
| `missions/` | Un fichier par mission ouverte | La session de cette mission |
| `reference/` | Les maquettes et les modèles, un dossier par sujet | La session dont la mission ou la notice nomme le dossier |
| `captures/` | Les preuves en image, un dossier par mission | Personne, sauf demande de Flavio |
| `archives/` | Les missions closes, l'ancien backlog | Personne, sauf demande de Flavio |

Une capture n'entre dans le dépôt que si une mission la demande comme preuve. Une mission close part dans `archives/`.

## Ce que la découpe règle, et ce qu'elle ne règle pas

| La gêne de Flavio | Ce que fait la découpe |
| --- | --- |
| Claude Code rame ou casse | Une session ne lit plus que son module et sa notice. Une retouche d'écran ne passe plus à côté de la synchro |
| Bugs de synchro en partie | Tout ce qui écrit dans Firebase est réuni dans `partie`. La cause elle-même se règle à l'étape A ci-dessous |
| Fluidité sur iPhone | Une seule boucle d'images, sortie de React. Aucune promesse : c'est `?mesure` sur l'iPhone qui dit quelle couche coûte |
| Peur pour la suite | Le moteur est prêt à tourner sur un serveur. Le reste est le plan ci-dessous |

## Après la v1 : la synchro, les comptes, le serveur

Dans l'ordre. Chaque étape est une mission à part.

**A. Des écritures sûres, sans serveur.** Aujourd'hui un téléphone lit la partie, la modifie et la réécrit en entier ; si un autre a écrit entre-temps, son écriture est perdue sans que personne le sache. Après la découpe, chaque écriture passe par `partie` et ne réussit que si la partie n'a pas changé depuis la lecture ; sinon le téléphone relit et recommence. Firebase sait le faire, le jeu s'en sert déjà pour départager deux lancers (lot 6 sexies). C'est ce qui retire la cause des bugs de synchro entre amis. À placer par Flavio : avant ou après TestFlight.

**B. Des joueurs connectés, une base fermée.** Aujourd'hui, avec l'adresse de la base, qui est dans le dépôt public, n'importe qui peut lire, réécrire ou effacer une partie. D'abord une identité invisible par appareil, sans compte à créer, pour que seuls les joueurs d'une partie puissent y écrire. Puis la connexion Apple ou Google de cadrage-compte-invite.md. À faire avant l'ouverture dans les stores.

**C. Le serveur du classé** (cadrage-multijoueur.md, « Triche »). Des programmes hébergés chez Firebase, qui réutilisent le moteur. Proposé, pour répondre aux deux questions laissées à la mission technique : le serveur tire le point de chute et rejoue lui-même la simulation, donc il connaît le score sans croire les téléphones ; les bots d'un match classé tournent sur le serveur, avec le même module `bot`. Le serveur apparie les joueurs et calcule les points.

**D. La monnaie, les achats, le concours.** Le solde en ronds n'est écrit que par le serveur. Un achat Apple ou Google est vérifié par le serveur avant d'être crédité. Le concours du dimanche à 18 h est un programme à heure fixe.

**E. L'offre Firebase.** Vérifié le 18 décembre 2026 sur les pages de Firebase : l'offre gratuite plafonne à 100 connexions en même temps, sans dérogation, et coupe le service quand un quota du mois est dépassé ; les programmes hébergés demandent l'offre à l'usage (Blaze), avec carte, gratuite sous 2 millions d'appels par mois, avec de petits frais de stockage possibles. Le passage à Blaze se fait donc avant l'étape C, et avant toute ouverture au public. Une alerte de budget est posée le même jour.

## À trancher plus tard

- Le moment de l'étape A : avant ou après TestFlight.
- Où vivent les comptes, les classements et les objets achetés : dans la base actuelle ou dans l'autre base de Firebase. Dans la mission du serveur.
- Le code hérité : la migration des anciens terrains, la seconde charte, l'ancien décor en bande, l'ancien didacticiel. La découpe déplace sans rien supprimer et dresse la liste ; Flavio dit ce qui part.
- Le jour où le dépôt passe en privé, la page du jeu quitte GitHub Pages pour un hébergement gratuit (celui de Firebase, dans le projet existant). La découpe le prépare : le jeu compilé devient un dossier qu'on pose où l'on veut. **Et de toute façon avant le commerce** : les conditions de GitHub interdisent d'utiliser Pages pour un site qui vend (« *not intended for or allowed to be used as a free web hosting service to run your online business, e-commerce site* », vérifié le 18 décembre 2026). La page du jeu déménage donc chez Firebase au plus tard quand le jeu devient commercial — c'est-à-dire avant l'étape D.

## Ce que ce document modifie ailleurs

- perimetre-v1.md : la découpe passe en tête de la file de Claude Code ; le lot 7 est en pause.
- mission-app.md : l'enveloppe embarque le dossier du jeu compilé ; elle attend la livraison 1 de la découpe.
- mission-ecrans-v1.md : les écrans se codent dans `src/ecrans/` et `src/socle/`, après la découpe.
- mission-lancer-donnee.md, lots 7 à 9 : la couche 3D va dans `sol`, les chocs dans `physique`, la carte dans `terrain`.
- cadrage-multijoueur.md, « À cadrer » : où tournent les bots du classé et comment le programme connaît le score ont une réponse proposée à l'étape C.
