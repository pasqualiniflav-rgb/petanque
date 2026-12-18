# Ordre de mission : lot 7

> Éclaté le 18 décembre 2026 par la découpe (livraison 1) : un fichier par
> lot ouvert, et les lots clos dans `archives/`. **Le texte du lot est repris
> mot pour mot** ; seul cet encadré et le cadrage ci-dessous ont été ajoutés,
> parce qu'ils valent encore et qu'une session ne lit plus que son fichier.
>
> Ce lot est EN PAUSE à sa livraison 3 (commit e9affcc) le temps de la
> découpe ; ses livraisons 4 et 5 reprennent après. Il traverse plusieurs
> modules : il les déclare tous au départ et commence par
> le contrat, seul sur `main` (règle 1 d'`ARCHITECTURE.md`).

## Lot 7 : la fronde et la vue du dessus s'en vont ; le décor enrichi ; le terrain en 3D

Réécrit le 16 décembre 2026 à 22 h 30 (il remplace la version du 15 décembre au soir, qui posait le gravier A en WebGL). Trois décisions de Flavio :

- 16 décembre (cadrage-accueil.md, perimetre-v1.md) : la fronde et la vue du dessus sortent de la v1 dès que le lancer est validé.
- 15 décembre au soir : le **décor enrichi** de `maquette-sols.html`.
- 16 décembre au soir : **le terrain en 3D, « sol peint »** (planches M et M2 du canevas), dans la v1. Le décor et Marius restent dessinés en F ; le sol, les boules, la cible et les ombres passent en 3D avec Three.js.
- 16 décembre, 23 h : **les boules de la planche N3** : moitié couleur de l'équipe, moitié acier qui reflète le ciel et le sable, horizon très doux, stries, reflet blanc, fin trait bleu nuit.

À faire une fois le lot 6 quinquies poussé et le lancer validé au téléphone par Flavio. De préférence dans une nouvelle session Claude Code.

Références, à poser dans le dépôt sous `reference/sol3d/` (archive `sol3d-reference.zip` fournie par Flavio) :

- `sol3d.js` : le code de la couche 3D qui a produit les écrans de référence. Sol peint, aire de jeu et lignes en pointillé crème, boules de N3 (matière peinte : couleur de l'équipe et acier qui reflète ciel et sable), cochonnet et son anneau, ombres de contact, ombre du platane hors champ, brume vers le muret, cible (anneau crème, fanion, cercle de précision), trous et sillons ;
- `etats-m2.json` : les cinq moments de la planche (repos, main posée, vol, arrivée, plombée loin), avec la caméra et les corps ;
- `planche/` : les cinq écrans assemblés (sol peint de M2, boules de N3), la référence visuelle ; `couche-3d/` : la couche 3D seule ;
- `LISEZMOI.md` et `rendu.html`.

Pour le décor : `maquette-sols.html`, réglage « Décor enrichi » : `DECOR_F` et `collinesF`, `DECOR_R`, `dessinerDecorRiche`, `muretRiche`, et la mise en cache du fond (`FOND`).

### 1. La fronde et la vue du dessus s'en vont

Le lancer à la Donnée devient le seul lancer, la vue joueur la seule vue : le code, les réglages, le didacticiel de la fronde et les bancs qui ne servaient qu'à elles sont retirés. Une partie en cours chez un joueur qui avait choisi la fronde ou la vue du dessus continue normalement.

**Le chrono sans cible posée** (décision de Flavio, 17 décembre, 16 h 18 : « il faut punir plus que ça » ; arbitrée le 17 décembre au soir sur les mesures ci-dessous). Depuis la livraison 1, ce lancer partait vers la zone de chute du coup en cours et tombait à quelques dizaines de centimètres du cochonnet : laisser filer le temps n'était presque plus puni. Il doit rester un lancer au hasard, comme avant le retrait de la fronde (décision du 15 décembre, lancer-donnee-v2.md).

- **On tire l'endroit où la boule doit S'ARRÊTER**, pas son point de chute : c'est l'arrêt qui dit si le lancer est bon ou perdu, et entre les deux il y a le roulé, qui est long. `chutePour` donne ensuite le point de chute qui mène à cet arrêt, sur la même direction — exactement ce que fait `zoneDeChute`.
- L'arrêt est tiré au hasard sur toute l'aire de jeu, de 2 m du cercle à la ligne de fond et sur toute la largeur, sans tenir compte du cochonnet, avec le coup en cours et la main qui tremble (s = 1,95). La boule peut donc finir loin, ou sortir.
- Pour le cochonnet : l'arrêt est tiré au hasard dans la zone valable (6 à 10 m), pour ne pas enchaîner les relances.
- **Écarté : tirer le point de CHUTE au hasard.** Essayé d'abord, parce que c'est ce que disait la première rédaction. Un « demi » posé à 10 m roule encore une dizaine de mètres et finit hors du terrain : 79 % des boules mortes, contre 10 % à la fronde. Tirer l'arrêt retombe sur elle au dixième près.
- Preuve (faite, `tests/chrono.js`) : 200 lancers du chrono sans cible, par coup, distance moyenne au cochonnet et part de boules mortes. **La fronde d'avant le lot, rejouée sur les sources de 6135f9f : 3,19 m et 10,0 % de mortes.** Livré : roulette 3,33 m / 17,0 %, demi 3,38 m / 9,0 %, plombée 3,30 m / 7,5 %, tir 3,16 m / 5,0 %. Livraison 1, pour mémoire : 0,49 m et 0 %.

### 2. Trois couches, une caméra

- Derrière : le décor enrichi en canvas 2D (ciel, nuages, collines, lavande, herbe, oliviers, cyprès, muret). En cache tant que la caméra ne bouge pas.
- Au milieu : la couche 3D, un canvas WebGL à fond transparent, dans un module à part (par exemple `sol3d.js`), pas dans `App.jsx`. Elle remplace le sol, les lignes, les boules et leurs ombres, la cible et le cercle de précision dessinés en 2D.
- Devant : Marius en canvas 2D, la poussière, puis l'interface (plaque, boutons, médaillon) en HTML.
- Les trois couches reçoivent à chaque image la même caméra : celle de `vuejoueur.js` (position, cible, focale `F0`, centre `CY`, zoom). Aucune caméra propre à la couche 3D.
- Le canvas WebGL est retourné horizontalement (`transform: scaleX(-1)`) : une caméra Three.js qui regarde vers +z montre +x à gauche. C'est expliqué dans `LISEZMOI.md`.
- Le sol 3D s'arrête au pied du muret (z = 16,72 m).
- Ce qui ne change pas : caméra, geste, physique, règles, figures, interface. Marius reste la silhouette provisoire en F.
- Three.js est ajouté au bundle existant (esbuild), pas chargé depuis un CDN.

### 3. La fluidité

Objectif sur iPhone : 60 images par seconde, pire image d'au plus 33 ms, au repos, pendant le zoom, pendant le vol et à l'arrivée. Le compteur `?mesure` donne le coût de chaque couche (décor, 3D, Marius). Les ombres portées (le platane) sont calculées une fois, pas à chaque image. Ne pas baisser la qualité du sol ou du décor sans le signaler.

**Le dessin entre deux pas** (ajouté le 16 décembre, 23 h 10, après le cinquième essai : « le prototype est plus fluide »). Aujourd'hui, chaque image dessine la boule à la position du dernier pas de physique (1/60 s), alors que la caméra avance avec le temps réel. Comme l'intervalle entre deux images bouge d'une milliseconde ou deux, certaines images ne jouent aucun pas (la boule reste sur place) et la suivante en joue deux (elle saute). Pour une gigue de 1 ms, cela fait environ une image sur vingt pendant le vol : la boule tressaute, la caméra et le sol glissent. Le prototype n'a pas ce défaut, il avance du temps réel exact à chaque image.

- Chaque image dessine les boules et le cochonnet entre le pas précédent et le pas courant, au prorata de ce qui reste dans l'accumulateur (`accu / PAS_PHYS`). La caméra suit cette position dessinée, pas celle du dernier pas.
- La physique ne change pas : mêmes pas, même suite, même résultat au bit près. Seul le dessin est interpolé.
- Vaut pour le lanceur, pour les autres appareils et pour la réplique, dans la couche 3D comme dans ce qui reste en 2D (traces, poussière, ombres).

### Preuves du lot 7

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| La fronde et la vue du dessus sont parties | recherche dans le code et les réglages ; une partie ancienne qui les avait choisies se charge et se joue |
| Le jeu ressemble aux planches M2 et N3 | les cinq moments de `etats-m2.json` rejoués dans le jeu, en 390 × 844 à densité 2, côte à côte avec `planche/` : boules, cochonnet, cible, lignes et pied du muret à moins de 3 px ; teinte moyenne du sol à moins de 5 % |
| Les couches tombent l'une sur l'autre | au repos, en zoom, en vol et à l'arrivée : le cochonnet et les quatre coins du terrain projetés par la caméra 2D et rendus par la couche 3D, à moins de 1 px |
| La fluidité est connue | tableau images par seconde et pire image par phase, avec le coût de chaque couche, dans Chrome avec le processeur ralenti ×4 ; puis l'essai de Flavio sur iPhone avec `?mesure` |
| La boule ne tressaute plus | même lancer dans le prototype et dans le jeu, à 60 images par seconde avec une gigue de 1 ms entre images, puis à 30 : déplacement de la boule à l'écran image par image, hors chute et chocs ; aucune image où la boule reste sur place, aucune où elle avance de plus de 1,5 fois l'image d'avant ; courbes superposées à celles du prototype |
| Le poids est connu | taille du fichier du jeu avant et après Three.js, et temps du premier chargement en 4G lente simulée |
| Rien d'autre n'a cassé | les bancs passent ; mêmes résultats de lancer qu'avant le lot |

Pour la suite : le lot 8 (les chocs en 3D), juste après ce lot. Puis le lot 9, le terrain à lire (cadrage-terrain-aleatoire.md, dans la v1), qui dessine ses cailloux et ses zones dans cette couche 3D.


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
