# Ordre de mission : lot 8

> Éclaté le 18 décembre 2026 par la découpe (livraison 1) : un fichier par
> lot ouvert, et les lots clos dans `archives/`. **Le texte du lot est repris
> mot pour mot** ; seul cet encadré et le cadrage ci-dessous ont été ajoutés,
> parce qu'ils valent encore et qu'une session ne lit plus que son fichier.
>
> Ce lot attend la fin de la découpe (`missions/mission-decoupe.md`), et il
> traverse plusieurs modules : il les déclare tous au départ et commence par
> le contrat, seul sur `main` (règle 1 d'`ARCHITECTURE.md`).

## Lot 8 : les chocs du prototype, en 3D

Ajouté le 17 décembre 2026. À faire juste après le lot 7 et avant le terrain à lire (décision de Flavio).

**Pourquoi.** La règle de Flavio n'a pas changé : le jeu reprend le prototype à l'identique. Le lot 6 ter a repris les lois du prototype (freinage, chute, rebond), mais il a laissé les chocs dans le plan : après un tir, les boules finissent jusqu'à environ 1 m de l'endroit où le prototype les met (écart chiffré dans BACKLOG.md). La preuve « les chocs sont ceux du prototype » du lot 6 ter (moins de 5 cm) n'est donc pas tenue. Ce lot la fait tenir. Ce n'est pas un écart « à décider » : c'est un écart à corriger.

### D'abord, un plan court

Avant de coder, écrire et montrer à Flavio : ce qui change dans l'état partagé, ce que devient une partie en cours, le coût attendu pour les bots, les bancs dont les références vont bouger.

### À faire

- **La simulation porte la hauteur.** Chaque corps en mouvement a une position et une vitesse verticales. Le vol, la chute, le rebond et les chocs se calculent en 3D, avec les lois de `integrate` et `collide` du prototype (chocs mats, coefficient 0,5 ; masses 1 et 0,04), en pas fixes de 1/60 s.
- **Ce que cela doit rendre** : une boule qui arrive d'en haut frappe selon la hauteur du contact, comme dans le prototype (le tir au fer et le carreau, la boule qui retombe sur une autre, le cochonnet qui saute quand il est frappé).
- **L'état partagé** : y porter ce qu'il faut pour que tous les appareils rejouent le même lancer, au bit près. Dire comment se comportent une partie en cours et un appareil resté sur l'ancienne version.
- **La hauteur dessinée n'est plus reconstruite** (`hauteurDeVol`) : la couche 3D du lot 7 dessine la hauteur de la simulation.
- **Les bots** simulent avec la même physique. Leurs niveaux restent distincts et leur temps de réflexion reste dans l'enveloppe actuelle.
- **Ce qui ne change pas** : le geste, la visée, la caméra, la durée des lancers, le ressenti validé sur ab3a477, les règles de jeu, le départage des lancers concurrents (lot 6 sexies).

### Preuves du lot 8

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Les chocs sont ceux du prototype | les trois situations du lot 6 ter (demi-portée qui touche une boule, roulette qui arrive dans le groupe du cochonnet, tir au fer), plus une plombée qui retombe sur une boule et un tir sur le cochonnet, rejouées dans le prototype et dans le jeu : positions après l'arrêt à moins de 5 cm |
| Les courbes se superposent | pour ces cinq situations, position, hauteur et vitesse de chaque corps à chaque image, jeu et prototype superposés, à 60 et à 30 images par seconde : écart d'au plus 5 cm et 5 % |
| Un lancer sans choc n'a pas bougé | les six lancers du tableau du lot 6 ter : mêmes durées et mêmes positions finales qu'avant le lot |
| Tous les appareils finissent pareil | deux clients, les cinq situations : même état final, au bit près ; un client resté sur l'ancienne version est traité comme le plan l'a dit |
| Les bots tiennent | temps de réflexion par coup avant et après ; Fada plus précis que Pointeur, plus précis que Fanny |
| Rien d'autre n'a cassé | les bancs passent ; ceux dont les références changent donnent l'ancienne et la nouvelle valeur |
| Sur le téléphone | essai de Flavio : quelques tirs au fer dans le prototype, puis les mêmes dans le jeu |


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
