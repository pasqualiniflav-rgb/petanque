# Ordre de mission : la découpe en modules

Version du 18 décembre 2026. Une seule session Claude Code, seule à écrire dans le dépôt pendant toute la mission. Le lot 7 est en pause à sa livraison 3 (commit e9affcc) ; il reprend après.

## Ce que c'est

Ranger le code en modules, sans rien changer au jeu, pour que plusieurs sessions Claude Code travaillent ensuite en même temps, chacune sur sa branche et dans son dossier (décision de Flavio, 18 décembre). La cible, les modules et les règles du travail en parallèle sont dans `ARCHITECTURE.md`, à la racine du dépôt : le lire en entier avant le plan.

À la fin de la mission, le joueur ne voit aucune différence. Ce qui change est pour les sessions suivantes.

## Ce qui existe

Mesuré le 18 décembre sur le commit eb8a13c.

- `App.jsx` : 4 825 lignes. Les lignes 1 à 2080 sont hors du composant (le compteur `?mesure`, la pause, les figures, les règles, le lancer, la physique, le bot, le son, Firebase, l'ancien décor en bande, la charte, le didacticiel, l'aide). Le composant `Petanque` va de la ligne 2081 à la ligne 4522 : 2 442 lignes, 32 états, 52 refs, 25 effets. Les styles suivent.
- Dans le composant : la caméra et l'élan, le dessin (`peindre`), le rejeu d'un lancer chez les autres (`lancerAnimationReplay`), la réception de Firebase (`integrer`, le flux, le sondage), le chrono et le lancer automatique, le salon (`join`, `mutate`, `start`), le lancer chez le lanceur (`throwBoule`, `perdreLancer`, `publierLancer`, `commit`), le geste (`donneeDown`, `donneeUp`), puis les morceaux d'écran et le rendu des quatre écrans (`entry`, `lobby`, `playing`, `finished`).
- Deux boucles d'images presque identiques : celle du lanceur dans `throwBoule`, celle des autres dans `lancerAnimationReplay`.
- 8 appels qui réécrivent la partie entière (`saveGame`, `ecrireGame`), plus ceux qui passent par `mutate`.
- `vuejoueur.js` (723 lignes) mêle la caméra, la projection, la poussière, le sol, les boules, le joueur et le dessin de la visée. `decor.js`, `figures.jsx` et `chartes.js` sont déjà à part.
- 10 bancs dans `tests/` (les missions précédentes disent encore « onze »), qui importent depuis `../App.jsx` et `../vuejoueur.js`. Trois pages de banc (`banc-visee.html`, `banc-deux-clients.html`, `banc-concurrents.html`) chargent `app.js` et React depuis un autre site.
- Pas de `package.json`. `app.js` compilé est rangé dans le dépôt. GitHub Pages sert la racine de `main`.
- Le dépôt compte 282 fichiers, dont 36 à la racine.
  - 72 captures (12 Mo). Aucune n'est citée par le code, les tests ou les bancs. Ce sont les preuves des lots 2 à 6, clos, sauf `l3-decor.png` qui est du lot 7.
  - 153 fichiers de référence, encore utiles : 68 pour les écrans, 71 pour les personnages, 14 pour le sol en 3D.
  - 264 Ko de notes : `BACKLOG.md` (145 Ko), `mission-lancer-donnee.md` (67 Ko, les lots 1 à 9 dans le désordre, dont seuls les lots 7, 8 et 9 sont ouverts), `BUILD.md` (20 Ko).
  - Des maquettes en double, à la racine et dans `docs/`.

## Règles

1. **Rien ne change pour le joueur.** Ni l'image, ni le geste, ni la physique, ni le chrono, ni ce qui s'écrit dans Firebase, ni l'ordre dans lequel cela s'écrit. Une partie en cours avant une livraison se charge et se termine après.
2. **On déplace, on ne réécrit pas.** Le corps d'une fonction part tel quel dans son nouveau fichier. Sont permis : les imports et les exports, et un paramètre à la place d'une variable que la fonction lisait autour d'elle. Aux livraisons 3 à 5, où il faut rebrancher, les lignes de logique restent les mêmes partout où c'est possible.
3. **Un défaut trouvé en chemin est noté, pas corrigé.** Il va dans la notice du module concerné.
4. **Rien n'est supprimé.** Ce qui semble mort (la migration des anciens terrains, la seconde charte, l'ancien décor en bande, les doublons de `docs/`, les captures des lots clos) est listé dans `A-RETIRER.md`, avec la preuve que rien ne s'en sert. Flavio décide.
5. **Les tests suivent leur module.** Aucun test n'est affaibli ni retiré. Un test ne change que pour son chemin d'import.
6. **Une seule session écrit dans le dépôt.** Seule exception : la session de l'app (mission-app.md), sur sa branche et dans `app/`, à partir de la fin de la livraison 1.
7. **Chaque livraison se pousse en ligne et s'essaie sur l'iPhone de Flavio avant la suivante.** Des commits petits, un par déplacement, pour pouvoir revenir en arrière.
8. **Gratuit.** Le dépôt est public et le reste. Rien qui demande une offre payante de GitHub ou d'un autre service. Aucun secret dans le dépôt.
9. **Ce qui demande les comptes de Flavio, c'est Flavio qui le fait.** Le plan lui donne la liste, clic par clic.
10. **Les noms sont en français**, comme dans le code actuel. Les dossiers sont ceux d'`ARCHITECTURE.md`.

## D'abord, un plan court

Avant de coder, écrire et montrer à Flavio :

- pour chaque section d'`App.jsx` et de `vuejoueur.js`, et pour chaque fonction interne du composant, le module où elle va ;
- ce que contient chaque contrat (l'état d'une partie, un coup, les réglages en chiffres) ;
- les imports qui tourneraient en rond, et comment ils sont évités ;
- la façon de donner une adresse d'essai à chaque branche, ce que Flavio doit cliquer pour cela, et la preuve que c'est gratuit pour un dépôt public, vérifiée sur les pages de GitHub et non de mémoire ;
- ce qui ne peut pas être prouvé identique par une mesure, et comment ce sera vérifié ;
- ~~si le lot 8 (les chocs, dans `physique`) peut démarrer sur sa branche dès la fin de la livraison 2.~~ **Tranché le 18 décembre : non.** Le lot 8 porte la hauteur dans l'état partagé, donc il change un contrat, donc il se fait seul sur `main` (règle 1 d'`ARCHITECTURE.md`) ; il change aussi l'empreinte à dessein, et déborde sur `sol` et `son`. Le lot 8 et le lot 9 attendent la fin de la découpe.

## Les livraisons

### 0. La référence d'avant

Avant de toucher à quoi que ce soit, enregistrer dans `reference/decoupe/` :

- la sortie de `tests/empreinte.js` et celle des neuf autres bancs ;
- **l'empreinte de partie**, un banc neuf (`tests/empreinte-partie.js`, le onzième) : il rejoue par script la même partie que le journal des écritures ci-dessous et imprime en hexadécimal le tapis après chaque lancer et les scores après chaque mène. `tests/empreinte.js` prouve que le LANCER ne bouge pas ; celui-ci prouve que le TOUR DE JEU ne bouge pas — `makeBodies`, `noterTapis`, `scoreMene`, la fin de mène — et c'est lui qui attrapera une erreur de rebranchement aux livraisons 3 à 5. Le hasard lui est donné en paramètre : les sept `Math.random` de la logique du jeu prennent une source en paramètre, `Math.random` par défaut, donc le tirage du jeu ne change pas d'un iota ;
- pour une partie jouée par script dans `banc-visee.html` (créer, rejoindre, lancer le cochonnet, trois lancers, une fin de mène), le journal des écritures (`BANC.journal`) ;
- une capture 390 × 844 de chaque écran, horloge figée : l'accueil, le salon à 2 et à 3 équipes, le jeu aux cinq moments de la planche (repos, main posée, vol, arrivée, plombée loin), la tournée, la fin, l'aide, le didacticiel ;
- les chiffres de `?mesure` dans Chrome, processeur ralenti ×4, sur six lancers.

### 1. L'outillage

Le code du jeu ne bouge pas.

- Un `package.json` avec les versions fixées, et trois commandes : compiler (`npm run build`), lancer tous les bancs (`npm test`), lancer ceux d'un module (`npm test -- physique`). `npm test` compare l'empreinte à la référence.
- Le jeu compilé sort dans un dossier `dist/` complet (la page, le code, les polices, les sons), qui n'est plus rangé dans le dépôt. React y est embarqué, plus chargé depuis un autre site ; les deux fichiers de raccord (`react-shim.js`, `react-dom-client-shim.js`) n'ont plus de raison d'être et vont dans `A-RETIRER.md`.
- Un robot compile à chaque envoi. `main` est publié à l'adresse actuelle du jeu, qui ne change pas : https://pasqualiniflav-rgb.github.io/petanque/. Chaque autre branche est publiée à sa propre adresse, sous `/petanque/b/<branche>/`. Les liens de partie existants continuent de marcher.
- Les pages de banc chargent le jeu compilé du dossier `dist/`.
- `ARCHITECTURE.md` à la racine (fourni par Flavio), et un `CLAUDE.md` d'une page : la carte des dossiers, les commandes, les règles du travail en parallèle, et la consigne de lire la notice du module avant d'y travailler.

**Le rangement du dépôt** (précisé le 18 décembre, 16 h, à la demande de Flavio). Le but : une session ne lit que ce qui sert à son module.

- **Une racine courte** : `package.json`, `CLAUDE.md`, `ARCHITECTURE.md`, `A-RETIRER.md`, les fichiers que GitHub et le robot exigent à cet endroit, et les dossiers. Le code du jeu y reste jusqu'à la livraison 2, puis part sous `src/`.
- **`missions/`** : un fichier par mission ouverte. `mission-lancer-donnee.md` est éclaté : un fichier pour chacun des lots 7, 8 et 9, avec les règles de cadrage qui valent encore ; les lots clos (1 à 6 sexies) vont dans `archives/`. Le texte des lots ouverts est repris mot pour mot.
- **`BACKLOG.md`** : ce qui est clos va dans `archives/` ; ce qui reste ouvert est réparti dans les notices des modules à la livraison 6, et d'ici là tient dans un fichier court.
- **`BUILD.md`** : réduit à ce qui reste vrai. Ce qui décrit un banc part avec ce banc.
- **`reference/`** : un dossier par sujet (`ecrans`, `personnages`, `sol3d`, `maquettes` pour les anciennes maquettes de la racine). Une session n'ouvre que le dossier que sa mission ou la notice de son module nomme.
- **`captures/`** : les captures des lots clos sont listées dans `A-RETIRER.md` (elles restent dans l'historique de Git si Flavio les retire). Les nouvelles se rangent dans `captures/<mission>/`. Une capture n'entre dans le dépôt que si une mission la demande comme preuve.
- **`archives/`** : ce qui est clos. Personne ne le lit sans que Flavio le demande.
- **Dans `CLAUDE.md`** : `archives/`, `captures/` et les dossiers de `reference/` qui ne sont pas ceux de la mission ne se lisent pas, sauf demande de Flavio.

Ranger, c'est déplacer : la règle 4 vaut ici aussi. Les chemins cités dans les missions ouvertes et dans les bancs sont mis à jour.

À la fin de cette livraison, la session de l'app peut démarrer : elle embarque `dist/`.

### 2. Le déménagement

Tout ce qui est hors du composant part dans son module, sous `src/`. `vuejoueur.js` est réparti entre `camera`, `sol`, `personnages`, `lancer` (le dessin de la visée) et `physique` (la hauteur de vol). Les tests partent avec leur module. `decor.js`, `figures.jsx` et `chartes.js` rejoignent `decor`, `personnages` et `socle`.

À la fin, `App.jsx` ne contient plus que le composant, et chaque module a sa porte d'entrée (`index.js`).

### 3. La partie en ligne

Tout ce qui lit et écrit une partie sort du composant et va dans `partie` : le chargement, les écritures, le flux et le sondage, `integrer`, `mutate`, la réservation d'un lancer, le salon, les absents. Le composant ne fait plus aucun `fetch` : il lit l'état que `partie` lui donne et lui demande des actions (rejoindre, changer d'équipe, lancer, mettre en pause).

Les écritures restent les mêmes, dans le même ordre. Les rendre sûres est une autre mission (étape A d'`ARCHITECTURE.md`).

### 4. La boucle

Ce qui se passe quand quelqu'un lance sort du composant et va dans `boucle` : l'élan, le vol, l'arrivée, le retour de la caméra, `peindre`.

- Une seule boucle d'images à la place des deux. Chez le lanceur elle simule, chez les autres elle rejoue l'annonce : c'est la seule différence.
- La boucle vit hors de React et tient les trois canvas. React ne lui donne que le coup à jouer et reçoit le résultat.
- Elle dessine une liste de couches, dans l'ordre (décor, sol, devant), sans les connaître. Chaque couche reçoit la même caméra et les mêmes positions. Remplacer le sol en 2D par le sol en 3D (suite du lot 7) se fera dans `sol`, sans toucher à la boucle.

### 5. Les écrans

Le rendu sort du composant : un dossier par groupe d'écrans dans `src/ecrans/` (accueil, salon, jeu, fin, tournée, didacticiel, aide), les pièces communes et les styles dans `src/socle/`. Le composant racine ne fait plus que choisir l'écran à afficher.

Les écrans restent ceux d'aujourd'hui, à l'identique. Leur refonte est la mission des écrans de la v1, qui vient après.

### 6. Les frontières

- Un script (`npm run frontieres`) échoue si un module importe l'intérieur d'un autre module, ou si un module du moteur (`physique`, `regles`, `terrain`, `bot`, les calculs de `lancer`) importe React, le navigateur ou le réseau.
- Un second (`npm run perimetre -- <module>`) échoue si la branche a touché un fichier hors du dossier de son module.
- Une notice par module (`CLAUDE.md` dans son dossier) : ce qu'il possède, sa porte d'entrée, ses tests, son dossier de `reference/` s'il en a un, ce qu'il ne doit pas toucher, les défauts notés en chemin, ce qui reste ouvert de `BACKLOG.md`.
- Les captures de `reference/decoupe/` ont fini de servir : elles rejoignent `A-RETIRER.md`.
- Viser moins de 600 lignes par fichier de code. Au-dessus, le dire et dire pourquoi.
- **L'essai à blanc** : deux branches ouvertes en même temps sur deux modules (par exemple `decor/essai` et `son/essai`), chacune avec un changement visible, chacune essayée à son adresse, puis fusionnées l'une après l'autre sans conflit.
- Pour Flavio, une page : comment ouvrir une session sur un module (créer la branche, la copie du dépôt, où trouver l'adresse d'essai, comment fusionner).

## Preuves

À chaque livraison, comparées à la référence de la livraison 0.

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Le lancer n'a pas bougé | `tests/empreinte.js` : même sortie, bit pour bit ; les onze bancs passent (les dix d'avant, plus l'empreinte de partie) |
| Le tour de jeu n'a pas bougé | `tests/empreinte-partie.js` : même tapis après chaque lancer, mêmes scores après chaque mène, bit pour bit |
| Ce qui s'écrit dans Firebase n'a pas bougé | le journal des écritures de la partie jouée par script : mêmes écritures, même ordre, même contenu, aux heures et aux jetons tirés au hasard près |
| Les écrans n'ont pas bougé | les captures, horloge figée : identiques au pixel ; sinon l'écart est montré et expliqué |
| Le jeu n'est pas plus lent | `?mesure`, mêmes conditions : pas de couche plus coûteuse ; le poids du jeu compilé est donné, avec la part de React |
| Deux joueurs voient la même chose | `banc-deux-clients.html` et `banc-concurrents.html` passent comme avant |
| Les modules sont étanches (livraison 6) | les deux scripts passent ; l'essai à blanc se fusionne sans conflit |
| Une session lit peu (livraisons 1 et 6) | la liste des fichiers de la racine ; pour chaque module, le poids en Ko de ce qu'une session doit lire avant d'y travailler (`CLAUDE.md`, `ARCHITECTURE.md`, la notice, sa mission), à comparer aux 264 Ko de notes et aux 250 Ko d'`App.jsx` d'aujourd'hui |
| Rien n'a été supprimé en silence | `A-RETIRER.md` ; le diff ne retire que ce qui a été déplacé |
| Sur le téléphone | Flavio joue une partie contre l'ordinateur, et une partie à deux appareils, après chaque livraison |

## Ce que Flavio fait lui-même

- Poser `ARCHITECTURE.md` et ce fichier dans le dépôt.
- Arrêter la session du lot 7 avant de lancer celle-ci.
- Le ou les réglages du dépôt que demande la publication par le robot (le plan dit lesquels).
- Essayer chaque livraison sur l'iPhone.
- Décider de ce qui part de `A-RETIRER.md`.

## Après cette mission

Les sessions reprennent, en parallèle, selon `ARCHITECTURE.md` :

- le lot 7, livraisons 4 et 5 : la couche 3D, dans `sol` ;
- le lot 8 (les chocs) puis le lot 9 (le terrain à lire), l'un après l'autre et **jamais pendant la découpe** : chacun traverse plusieurs modules (`contrats`, `physique`, `sol`, `terrain`), donc chacun les déclare tous au départ et commence par le contrat, seul sur `main` (règle 1 d'`ARCHITECTURE.md`) ;
- les écrans de la v1 (mission-ecrans-v1.md), dans `socle` puis dans `ecrans` ;
- l'app, dans `app/`.

## Hors de cette mission

- Les écritures sûres, la connexion des joueurs, la base fermée, le serveur : étapes A à E d'`ARCHITECTURE.md`.
- Toute correction de défaut, toute retouche d'écran, toute suppression de code.
- Les lots 7, 8 et 9, les écrans de la v1, l'app.
- Passer le dépôt en privé.
