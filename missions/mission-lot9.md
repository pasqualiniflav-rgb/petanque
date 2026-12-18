# Ordre de mission : lot 9

> Éclaté le 18 décembre 2026 par la découpe (livraison 1) : un fichier par
> lot ouvert, et les lots clos dans `archives/`. **Le texte du lot est repris
> mot pour mot** ; seul cet encadré et le cadrage ci-dessous ont été ajoutés,
> parce qu'ils valent encore et qu'une session ne lit plus que son fichier.
>
> Ce lot attend la fin de la découpe (`missions/mission-decoupe.md`), et il
> traverse plusieurs modules : il les déclare tous au départ et commence par
> le contrat, seul sur `main` (règle 1 d'`ARCHITECTURE.md`).

## Lot 9 : le terrain à lire

Ajouté le 17 décembre 2026. À faire après les lots 7 et 8 : le terrain se dessine dans la couche 3D du lot 7 et sa physique s'appuie sur la simulation en hauteur du lot 8. Le cadrage est dans cadrage-terrain-aleatoire.md.

**Ce que Flavio a décidé.** Le terrain est fixe et se lit : une carte d'irrégularités par partie, la même pour tous les joueurs et pour toutes les mènes. Le même endroit agit toujours de la même façon. Tout ce qui touche le sol le subit, sans exception par coup. Ce qui dévie une boule se voit, discrètement (« sans trop en faire »). La carte n'a aucun lien avec le décor.

Références, à poser dans le dépôt sous `reference/terrain/` (archive `terrain-reference.zip` fournie par Flavio) :

- `maquette-terrain-sol-peint.html` : la maquette jouable validée, « Pétanque : le terrain à lire sur le sol peint » (https://claude.ai/artifact/TKYYxGB6cvrvP6p8RBboa2). Elle fait foi pour la carte, pour ce que fait le sol et pour ce qu'on voit. Sa physique est celle du prototype, plus le terrain : `tirerCarte`, `solEn`, `heurter`, `caillouSous`, `poserCochonnet`, `bruit`, et les lignes de `integrate` qui lisent `SOL`.
- `couche3d.js` : la couche 3D de cette maquette, lisible. Le dessin du terrain est dans `poserCarte` et `voir`.

Le rendu retenu est **« Teinte seule »** (le troisième du bouton œil ; la maquette s'ouvre dessus). Les trois autres rendus de la maquette (« Relief et teinte », « Relief seul », « Terrain caché ») sont écartés : n'en rien reprendre, en particulier pas le calque de relief.

### D'abord, un plan court

Avant de coder, écrire et montrer à Flavio : ce qui entre dans l'état partagé (la graine, ou la carte entière), ce que devient une partie en cours, le coût attendu pour les bots, les bancs dont les références vont bouger, et la réponse à la question « même résultat sur tous les navigateurs » ci-dessous.

### 1. La carte

- Une carte par partie, tirée à la création de la partie et gardée jusqu'aux 7 ou 13 points. Une revanche est une nouvelle partie : nouvelle carte (appliqué par défaut, à confirmer par Flavio).
- Elle contient cinq zones et douze cailloux, tirés comme dans `tirerCarte` de la maquette :
  - cinq zones, molles ou dures (deux de chaque, la cinquième au hasard), une par tranche de 2 m entre 2 et 12 m du cercle ; chaque zone est faite de deux ou trois ellipses qui se chevauchent (demi-axes de 0,3 à 1,2 m) ;
  - douze cailloux de 2 à 3,5 cm de rayon, entre 1,3 et 13,2 m du cercle, à 1,8 m de l'axe au plus, à 60 cm au moins les uns des autres.
- Le gravier fin n'est pas dans la carte : c'est un bruit calculé à partir de la position et de la graine (`bruit`).
- **Une partie sans carte** (commencée avant ce lot) se joue sur sol franc, comme aujourd'hui.

### 2. Le même résultat sur tous les appareils

La règle 3 tient toujours : aucun tirage dans la simulation. Le terrain n'est pas un hasard tiré au lancer, c'est une donnée de la partie ; chaque appareil rejoue le corps reçu sur la même carte.

Deux précautions, parce que les amis rejoignent depuis Safari, Chrome et l'app :

- **La carte doit être la même au bit près partout.** La maquette la tire avec `Math.cos` et `Math.sin`, dont le dernier bit peut différer d'un navigateur à l'autre. Soit la carte est tirée une fois par l'hôte et ses nombres voyagent dans l'état partagé, soit elle est tirée par un calcul qui n'utilise que les quatre opérations, `Math.imul` et `Math.sqrt`. Le dire dans le plan.
- **Les effets du sol ne doivent utiliser, dans la simulation, que les quatre opérations et `Math.sqrt`.** Les formules de la maquette qui passent par un sinus ou un cosinus (le poids d'une zone, la déviation d'un caillou, le serpentement du cochonnet) sont à réécrire sans fonction trigonométrique, avec le même résultat à 1 % près. Si la simulation actuelle en utilise déjà ailleurs, le signaler à Flavio sans le corriger dans ce lot.

### 3. Ce que fait le sol

Valeurs de départ, celles de la maquette (`SOL`). Flavio ne les a pas encore confirmées au pouce : elles sont regroupées dans un seul objet, et **un coefficient `SOL.force` (1 par défaut) multiplie tous les effets.** Pour l'essai de Flavio, `?terrain=0.5` (de 0 à 2) règle ce coefficient, dans une partie contre l'ordinateur seulement.

Le poids d'une zone en un point va de 0 au bord à 1 au cœur : f = 1 − u²/rx² − v²/rz² dans l'ellipse la plus favorable, puis poids = courbe douce de f / 0,4 (le plein effet est atteint bien avant le centre).

| Élément | Au roulé | À la chute |
| --- | --- | --- |
| Zone molle | freinage × (1 + 1,3 × poids), soit × 2,3 au cœur | la perte de vitesse horizontale est multipliée par (1 + 0,6 × poids) ; le rebond par (1 − 0,8 × poids) |
| Zone dure | freinage × (1 − 0,45 × poids), soit × 0,55 au cœur | perte × (1 − 0,35 × poids) ; rebond × (1 + 1,2 × poids) |
| Caillou | touché quand le centre de la boule passe à moins de (rayon du caillou + 0,55 × rayon de la boule), une seule fois par passage, au-dessus de 0,15 m/s. Pris de côté, il dévie : jusqu'à 9° pour une boule, 42° pour le cochonnet, × min(1,4 ; rayon / 3 cm), nul s'il est pris en plein ou frôlé, maximal entre les deux. Pris en plein, il freine : 12 % de vitesse en moins pour une boule, 35 % pour le cochonnet, rien s'il est frôlé. Le cochonnet saute (0,5 à 1,1 m/s vers le haut) | une boule ou un cochonnet qui tombe sur un caillou subit le même effet, avec une déviation × 1,5 |
| Gravier fin (cochonnet seul) | il serpente : sa direction tourne de 0,3 × bruit × vitesse radians par seconde (bruit entre −1 et 1, maille de 12 cm) | le cochonnet lancé s'arrête à (un dixième de la distance) × (0,7 à 1,3), 1,20 m au plus, et sa direction dévie de 15° au plus, le plus souvent peu (maille de 5 cm). Cela remplace l'arrêt fixe à un dixième du lot 6 bis |

- **Le tir** : le vol ne subit rien. Le terrain compte à la chute et au roulé, donc après l'impact ; le carreau reste possible. Un tir qui ne touche rien subit le sol en glissant.
- Le terrain n'agit qu'à l'intérieur des lignes. Les règles ne changent pas : boule morte, cochonnet entre 6 et 10 m, relance, points.
- Les trous laissés par les boules restent dessinés et n'agissent pas : second temps, hors de ce lot.

### 4. Ce qu'on voit : « Teinte seule »

Dans la couche 3D, comme dans `poserCarte` et `voir(2)` de `couche3d.js` :

- **Les zones** : une texture peinte une fois par carte et posée à plat sur l'aire de jeu (160 px par mètre), éclairée comme le sol, donc assombrie par l'ombre du platane. Zone molle : crème `rgba(253,247,230,.035)` ; zone dure : brun `rgba(176,140,92,.03)` ; six couches emboîtées, à 100, 92, 84, 76, 68 et 60 % de la zone, pour un bord doux. Dans le sol mou, 45 grains par zone, de 0,9 à 2 cm, clairs `rgba(255,252,240,.36)` ou sombres `rgba(168,132,86,.22)`.
- **Les cailloux** : de petits volumes plats et anguleux, aux couleurs `#B9A07A`, `#A89478`, `#C4AE8C`, `#B3A089`, éclairés, avec une ombre de contact, grossis au loin comme les boules (`grossi`).
- **Le gravier fin ne se voit pas.**
- Rien d'autre : pas de contour, pas d'étiquette, pas de relief. Tous les joueurs voient la même chose ; ce n'est pas une information de visée.
- Ne pas renforcer la teinte de son propre chef. Constat fait sur captures : sur le sol peint, le sol mou se voit très peu. Si, dans le jeu, une zone ne se lit pas à 7 m, le signaler à Flavio avec une capture.

### 5. Les bots

- Le Fada lit le terrain : ses essais simulés utilisent la carte.
- Le Collègue (l'actuel niveau Pointeur) le lit à moitié : ses essais utilisent la carte avec des effets à moitié de leur force.
- Le Pitchoun (l'actuel niveau Fanny) ne le lit pas : ses essais se font sur sol franc.
- Le lancer réel, lui, subit toujours le vrai terrain. Les niveaux restent distincts et le temps de réflexion reste dans l'enveloppe actuelle.

### Preuves du lot 9

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Sans carte, rien n'a bougé | `tests/empreinte.js` sur une partie sans carte : même sortie qu'avant le lot, au bit près ; une partie commencée avant le lot se charge et se joue |
| La carte est la même partout | dix graines : empreinte de la carte identique dans Node, dans Chrome et dans Safari sur l'iPhone (page de banc) |
| Le lancer finit pareil partout | les 72 lancers de `tests/empreinte.js` rejoués sur trois cartes : positions finales identiques au bit près dans Node, Chrome et Safari ; deux clients finissent sur le même état |
| Aucun tirage dans la simulation | le même corps sur la même carte, joué deux fois : résultat identique au bit près ; recherche de `Math.random`, `Math.sin`, `Math.cos`, `Math.atan2` dans le chemin de la simulation |
| Le sol fait ce qui est écrit | nouveau banc `tests/terrain.js`, sur des cartes d'essai : boule lancée à 3 m/s au roulé dans une zone uniforme : 2,90 m sur sol franc, 1,26 m en sol mou, 5,28 m en sol dur, à 2 % près ; caillou de 3 cm pris à mi-côté par une boule à 2 m/s : 9° de déviation et 6 % de vitesse en moins ; pris en plein : 0° et 12 % ; pour le cochonnet : 42° à mi-côté, 35 % en plein |
| Le cochonnet varie sans s'égarer | 400 jets entre 6 et 10 m sur sol franc : roulé entre 0,6 et 1,4 fois le dixième de la distance, médiane entre 0,95 et 1,05, jamais plus de 1,20 m ; écart de direction médian sous 4°, jamais plus de 17° |
| Le carreau reste possible | tir au fer sans dispersion sur une boule, sur vingt cartes : la boule tirée part dans les vingt cas ; nombre de carreaux avec et sans terrain, côte à côte |
| Un bon geste reste récompensé | demi-portée main posée (s = 0,55) vers un cochonnet à 7,5 m, 200 lancers sur vingt cartes, avec et sans terrain : distance moyenne au cochonnet dans les deux cas, pour que Flavio juge l'ampleur |
| Lire le terrain sert à quelque chose | 200 mènes par niveau sur dix cartes : Fada plus précis que Collègue, plus précis que Pitchoun ; temps de réflexion par coup avant et après |
| Ce qu'on voit est ce qui dévie | carte de graine 4, au repos et en « main posée », 390 × 844 à densité 2 : le contour des zones et les cailloux de la simulation, projetés par la caméra, tombent à moins de 3 px sur ceux de l'image ; côte à côte avec la maquette en « Teinte seule » |
| La fluidité n'a pas baissé | tableau `?mesure` par phase, avant et après le lot |
| Rien d'autre n'a cassé | les bancs passent ; ceux dont les références changent donnent l'ancienne et la nouvelle valeur |
| Sur le téléphone | essai de Flavio contre l'ordinateur, avec `?terrain=1`, puis `0.5` et `1.5`, pour fixer l'ampleur |

### Hors de ce lot

- Les trous des boules qui agissent sur les suivantes (second temps, déjà décidé).
- Le message de la maquette après le lancer (« sol mou », « caillou », « sol franc ») : pas décidé pour le jeu, ne pas l'ajouter.
- L'explication du terrain au didacticiel : avec la mission des écrans de la v1.
- Les adversaires des coupes et les niveaux : hors v1.


---

## Le cadrage qui vaut encore

Version du 15 décembre 2026

## Contexte et périmètre

Le lancer actuel, la fronde (tirer vers l'arrière : l'angle donne la direction, la longueur la force), est remplacé par défaut par le lancer à la donnée, validé sur prototype. Le joueur ne règle plus de force. Il pose l'endroit où la boule doit tomber, choisit la hauteur du coup, garde le doigt immobile pour se concentrer, et lève le doigt pour lancer. Le jeu calcule la vitesse qui envoie la boule sur ce point, à la dispersion près. Ensuite la boule roule selon le coup choisi : beaucoup en roulette, presque pas en plombée.

Ce qui est ajouté :

- Le lancer à la donnée, pour les boules et pour le cochonnet, dans les deux vues (dessus et joueur).
- Quatre coups à la place de Pointer et Tirer : Roulette, Demi-portée, Plombée, Tir.
- Un réglage local « Lancer : Donnée / Fronde », Donnée par défaut. La fronde reste le temps de comparer en vraie partie.
- Des bots qui jouent à la donnée.

Ce qui est retiré : le mode « curseurs » (le réglage, son interface et la clé `petanque.curseurs`).

Ce qui n'est pas touché :

- La fronde elle-même, quand elle est choisie en réglage : même geste, même corps lancé, même résultat au bit près.
- Les règles : calcul des points, fin de mène, fin de partie, cochonnet trop court (`cochMin`), boules mortes.
- Le protocole de synchronisation. Le lancer part toujours dans l'annonce existante (`replay.thrown`). Aucun nouveau champ dans l'état partagé.
- Les tournées, l'ivresse, la pause, les cris.

Références :

- Prototype : https://claude.ai/artifact/W3xAX39MSZEw84cLn2y9b2, lancer « La Donnée v2 » (adresse terminée par `#donnee2`). Le même fichier est livré avec cette mission : `maquette-lancer-donnee.html`, à ouvrir avec `#donnee2`. Il fait foi pour le geste, le cercle et les textes. Sa physique 3D en mètres est une référence de calibrage, pas du code à reprendre.
- Les autres lancers de ce fichier (L'Élan, La Fronde à l'aiguille, Le Bras, La Donnée v1) sont écartés. N'en rien reprendre.

## Règles de cadrage

Ces règles priment sur toute interprétation du prototype. En cas de doute, appliquer la règle et signaler l'écart plutôt que trancher seul.

1. **Portrait mobile 390 × 844.** Tout se vérifie en 390 px et en 360 px de large, sur les deux terrains.
2. **La visée ne sort pas de l'appareil.** Cible, cercle, état de concentration : rien n'est écrit dans Firebase. Les autres joueurs ne voient que le lancer. Seul le corps lancé part, dans l'annonce qui existe déjà.
3. **Le hasard reste hors de la simulation.** Le point de chute est tiré une seule fois, sur l'appareil du lanceur, au moment du lancer, comme le bruit angulaire aujourd'hui. Ensuite tout est déterministe : les autres appareils rejouent le corps reçu.
4. **La physique reste en unités du terrain.** La cible est convertie en coordonnées terrain à la frontière de l'interface. Aucune coordonnée écran ne descend dans le moteur.
5. **Aucune régression.** Avec la Fronde choisie, le jeu se comporte exactement comme aujourd'hui. Les corps existants (pointé, tir, cochonnet à la fronde) traversent `stepPhysics` au bit près comme avant, et tous les tests existants passent sans toucher à leurs références.
6. **Les couleurs passent par les chartes.** Les couleurs de la cible et du cercle sont déclarées dans `chartes.js`, pour les deux chartes. Aucune valeur en dur dans `App.jsx` ou `vuejoueur.js`.
7. **Plancher tactile 44 px.** Refus motivé si une contrainte de place semble l'imposer, jamais un passage en dessous décidé en silence.
8. **Pas de toast noir.** Tout message est une plaque émaillée (DESIGN.md).

Les lots se livrent dans l'ordre. Chacun se termine par ses preuves.

## Documentation

- DESIGN.md §6 : ajouter l'exception « Lancer à la donnée : la cible et le cercle de précision s'affichent pendant la visée, au lanceur seul. Aucune jauge de force. » La règle actuelle reste valable pour la fronde.
- BUILD.md : la commande de `tests/donnee.js`.
- BACKLOG.md : une section par lot avec son tableau de preuves, comme pour les lots précédents. Écarts et points non mesurés signalés.

## Hors de cette mission

- Rendre le point visé plus discret : piste notée, rien à faire pour l'instant.
- Retirer la fronde : mission suivante, après comparaison en vraie partie.
- Nouveaux sons ou vibrations.
