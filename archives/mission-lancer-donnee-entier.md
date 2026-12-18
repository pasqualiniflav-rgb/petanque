# Ordre de mission : le lancer à la donnée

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

## Lot 1 : le moteur du lancer à la donnée

Des fonctions pures et leurs tests. Aucune interface dans ce lot.

### Deux échelles

Le prototype raisonne en mètres sur un terrain réaliste. Le jeu raisonne en pixels, et son terrain classique est compressé : ses boules sont très grossies par rapport à sa longueur. On garde donc deux échelles :

- **Les distances suivent le terrain.** Un mètre du prototype vaut `T.L / T.metres` pixels. Ajouter `metres` à chaque terrain dans `TERRAINS`. Proposition : `classique: 14`, `long: 10`. Les confirmer avec la table de calibrage ci-dessous, et signaler toute portée qui sortirait du terrain.
- **La précision suit la taille des boules.** La dispersion s'exprime en rayons de boule (`R_BOULE`). Ainsi le rapport entre le cercle et la boule reste celui du prototype, quel que soit le terrain.

### Le corps lancé

Ajouter `corpsDonnee(T, coup, point, sup)` à côté de `corpsLance`, avec `coup` parmi `roulette`, `demi`, `plombee`, `tir`, `coch`, et `point` le point de chute déjà tiré, en coordonnées terrain. Elle rend un corps au même format que `corpsLance` : départ `departDe(T)`, direction vers le point, `air` égal à la distance jusqu'au point de chute.

- **Roulette, demi-portée, plombée.** En vol, la vitesse vaut `air` divisé par le nombre d'images du vol (durée de vol du prototype × 60). À l'atterrissage, la vitesse est multipliée par `atterrit`, calculé pour que le roulé après la chute égale celui du prototype, converti à l'échelle : vitesse de roulé = roulé × (1 − muRoll) / muRoll, puis `atterrit` = vitesse de roulé / vitesse en vol.
- **Tir.** Comme le tir actuel : `tir: true`, vitesse `vTir`, morsure du sable `T.amorti`, dérapage après un choc. Seul `air` change : il vaut la distance au point de chute. Une donnée posée sur une boule donne donc un tir au fer.
- **Cochonnet.** Trajectoire de demi-portée, roulé multiplié par `T.cochVif`, masse et rayon du cochonnet. `cochMin` s'applique comme aujourd'hui.

### Une seule retouche de `stepPhysics`

Généraliser la morsure d'atterrissage du tir : un corps peut porter son propre multiplicateur `atterrit`. S'il est absent, rien ne change (`T.amorti` pour le tir, rien pour le reste). Rien d'autre ne bouge dans `stepPhysics`.

### Formules de référence (prototype)

Pour une distance de chute D en mètres et un coup donné :

- Angle de départ θ : roulette 6°, demi-portée 32°, plombée 60°, tir 26°.
- Main : épaule à 0,98 m (accroupi) ou 1,40 m (debout, pour le tir), bras de 0,60 m ou 0,68 m, épaule avancée de 0,13 m ou 0,08 m. Hauteur de la main = épaule − bras × cos θ ; avancée = avancée de l'épaule + bras × sin θ.
- Dh = D − avancée de la main ; chute = hauteur de la main − 0,045.
- v = √( g × Dh² / (2 × cos²θ × (Dh × tan θ + chute)) ), avec g = 9,81.
- Durée de vol = Dh / (v × cos θ). Vitesse verticale à l'arrivée = v × sin θ − g × durée ; β, l'angle d'arrivée, en découle.
- Vitesse horizontale après la chute = v × cos θ × (1 − 0,9 × sin²β) ; roulé = vitesse² / (2 × 1,55).

Une table par coup (distance → durée de vol, roulé), calculée une fois au chargement, convient. Elle doit être identique sur tous les appareils.

### Table de calibrage (prototype, en mètres)

| D | Roulette : vol / roulé | Demi-portée : vol / roulé | Plombée : vol / roulé |
| --- | --- | --- | --- |
| 1 m | 0,29 s / 0,81 m | 0,40 s / 0,04 m | 0,50 s / 0,00 m |
| 2 m | 0,33 s / 6,77 m | 0,53 s / 0,62 m | 0,78 s / 0,04 m |
| 3 m | 0,36 s / 16,1 m | 0,64 s / 1,65 m | 0,98 s / 0,11 m |
| 4 m | 0,39 s / 27,1 m | 0,73 s / 2,85 m | 1,15 s / 0,19 m |
| 6 m | 0,44 s / 51,6 m | 0,89 s / 5,46 m | 1,42 s / 0,37 m |
| 8 m | 0,49 s / 78,0 m | 1,02 s / 8,18 m | 1,65 s / 0,55 m |
| 10 m | 0,53 s / 105 m | 1,14 s / 10,9 m | 1,85 s / 0,74 m |

Une roulette posée à plus de 2 m sort du terrain : c'est voulu, la roulette se pose court.

### La dispersion

`dispersion(T, distancePx, coup, s)` rend les deux demi-axes de l'ellipse, en pixels :

- Latéral = (1,33 + 0,4 × Dm) × s × R_BOULE, où Dm est la distance de la cible au cercle de lancer en mètres du prototype.
- En profondeur = latéral × facteur du coup : roulette 1,4 ; demi-portée 1,7 ; plombée 2,1 ; tir 1,4 ; cochonnet 1,7.
- La concentration s dépend du temps d'immobilité t : de 1,7 à 0,55 en 1,3 s (courbe smoothstep), palier à 0,55 jusqu'à 2,4 s, puis de 0,55 à 1,95 jusqu'à 4,6 s. Le tout est multiplié par (1 + 0,2 × sin(2π × t / 0,9)).
- Le tirage se fait uniformément dans l'ellipse (rayon √u), grand axe le long de la direction du lancer. Il est fait par l'appelant avec `Math.random`, jamais dans la simulation.

### Preuves du lot 1

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Les corps existants n'ont pas bougé | tous les tests existants passent, `portees-reference.json` intact |
| La boule tombe là où on l'a visée | `tests/donnee.js` : pour chaque coup et chaque distance de la table, sans dispersion, écart entre chute visée et chute réelle ≤ 1 px |
| Le roulé suit le prototype | même test : roulé mesuré contre la table convertie, ±5 % (les roulés de moins de 10 px sont hors tolérance, à cause du seuil d'arrêt) |
| La durée de vol suit le prototype | nombre d'images en vol = durée × 60, à une image près |
| Le tir au fer chasse | donnée posée sur une boule adverse, sans dispersion : la boule frappée part, sur les deux terrains |
| Déterminisme | deux simulations du même corps : résultat identique au bit près |
| Dispersion | 10 000 tirages : 100 % dans l'ellipse, moyenne au centre à 2 % près |

## Lot 2 : le geste, dans les deux vues

### Le déroulé, identique au prototype

1. Le joueur pose le doigt un peu sous l'endroit visé : la cible apparaît 84 px CSS au-dessus du point de contact. Un fil pointillé relie la cible au bout du doigt pendant le réglage.
2. Il glisse pour ajuster. Une fois la cible posée, un nouveau toucher n'importe où l'ajuste en relatif : elle garde son écart avec le doigt au lieu de sauter dessous.
3. Il garde le doigt immobile, c'est-à-dire à moins de 7 px du point où il s'est arrêté : le cercle se resserre. Au-delà de 7 px, la concentration repart de zéro.
4. Il lève le doigt : la boule part, si le doigt est resté immobile au moins 0,25 s. Sinon, la cible reste posée et rien ne part. Un simple tap pose donc la cible sans lancer.

La conversion du doigt en point du terrain se fait toujours dans la vue de visée au repos, même quand la caméra zoome.

### La rangée de boutons

- Quatre boutons à la place de POINTER et TIRER : ROULETTE, DEMI-PORTÉE, PLOMBÉE, TIR. Même hauteur que la rangée actuelle, 44 px minimum. Choix par défaut : Demi-portée. Changer de coup pendant la visée garde la cible.
- Phase cochonnet : la place du bouton « LANCER LE COCHONNET » devient une plaque non cliquable « Pose le cochonnet », de même hauteur. Le cochonnet se lance au même geste.
- Ligne d'aide sous les boutons, qui suit l'état : « Pose le doigt sous l'endroit visé », « Ajuste, puis ne bouge plus », « Ne bouge plus… », « Main posée : lève le doigt », « La main tremble », « Touche, ne bouge plus, puis lève le doigt ». Elle ne doit pas agrandir la rangée : si le budget vertical de DESIGN.md §5 ter ne le permet pas, l'afficher en plaque discrète en bas du terrain, et le signaler.
- En vue joueur, le geste de la figure suit le coup : `tir` pour le tir, `point` pour les trois autres.

### Le dessin, dans les deux rendus

Étendre l'objet de visée passé à `drawField` et `dessinerVueJoueur` avec la cible, le cercle (ses deux demi-axes et son état) et la position du doigt pendant le réglage.

- La cible : un anneau pointillé crème, un piquet et son fanion jaune pastis, visibles au-dessus du doigt.
- Le cercle, en quatre états :
  - le doigt bouge : grand cercle, pointillé bleu nuit pâle ;
  - il se resserre : pointillé bleu nuit ;
  - main posée (s < 0,75) : rempli de jaune pastis, trait bleu nuit plein ;
  - la main tremble : pointillé rouge garance.
- En mode Donnée, le repère de direction actuel disparaît.

### Doigt → terrain

- Vue du dessus : l'inverse de la fenêtre de `drawField`, à partir de `posCanvas`.
- Vue joueur : écrire `deprojeter(v, T, x, y)` dans `vuejoueur.js`, l'inverse exact de `projeter`.

### La caméra pendant la visée

- Vue joueur : pendant la concentration (doigt immobile depuis plus de 0,15 s), la caméra avance en douceur vers la cible. Elle revient dès que le doigt bouge ou que la boule part.
- Vue du dessus, terrain classique : pas de zoom.
- Vue du dessus, terrain long : la caméra de visée se cale sur la cible, ou sur le cochonnet tant qu'aucune cible n'est posée. Elle se recentre quand le doigt se lève, jamais pendant le geste. Pendant un geste, la conversion utilise la caméra figée au moment où le doigt s'est posé. C'est un écart assumé avec la décision « visée recentrée sur le cercle de lancer », qui valait pour la fronde.

### Le retour au lanceur

Après le lancer, le lanceur seul voit « Main posée », « Trop pressé » ou « La main tremblait », en plaque émaillée, pendant 1,5 s.

### Réglage et curseurs

- Réglage local `petanque.lancer` (`donnee` ou `fronde`), Donnée par défaut, rangé avec les réglages de vue et de charte. Le changer n'écrit rien dans l'état partagé.
- Retirer les curseurs : le réglage, l'interface, la clé `petanque.curseurs`.

### Preuves du lot 2

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Rien de la visée ne part | diff des sites d'écriture Firebase avec le commit de départ : identiques ; aucune écriture pendant une visée (journal) |
| Les autres ne voient rien | deux clients côte à côte : pendant la visée de A, l'écran de B ne montre ni cible ni cercle |
| Le geste suit la maquette | captures 390 × 844 des quatre états du cercle, dans les deux vues |
| Le doigt ne cache pas la cible | capture avec le point de contact marqué : cible au moins 80 px au-dessus |
| Un tap ne lance pas | test du gestionnaire : immobile moins de 0,25 s, puis levé → cible posée, aucun lancer |
| L'inverse de la projection est exact | `deprojeter(projeter(p)) = p` à 0,5 px près sur 1 000 points, deux terrains |
| La fronde est intacte | réglage Fronde : même corps lancé qu'au commit de départ pour 50 gestes rejoués |
| Les curseurs sont partis | `grep curseurs` : 0 occurrence |
| Cibles tactiles | les quatre boutons mesurés à 44 px ou plus |
| Aucune fuite de charte | grep des couleurs ivoire dans `App.jsx` et `vuejoueur.js` : 0 occurrence |

## Lot 3 : le chrono et les bots

### Le chrono

- Temps écoulé, cible posée : la boule part avec la visée de cet instant, c'est-à-dire la cible et la concentration du moment. Doigt posé et immobile : la valeur de s à cet instant. Doigt levé ou en mouvement : s = 1,7.
- Temps écoulé sans cible posée : lancer au hasard, comme aujourd'hui.
- Lancer automatique exécuté par un autre appareil (joueur absent, 4 s de grâce) : cet appareil ne connaît pas la visée, il lance au hasard comme aujourd'hui.

### Les bots

- Les bots jouent toujours à la donnée, quel que soit le réglage de l'appareil qui les héberge.
- Ils cherchent comme aujourd'hui (essais simulés, meilleure note), mais sur un couple (coup, point de chute) : des points le long de la ligne qui va du cercle au cochonnet, et vers les boules adverses pour le tir, à plusieurs distances par coup, avec des décalages latéraux. Le coût de calcul reste dans l'enveloppe actuelle, sur les deux terrains (le grand terrain cherche moins large).
- Ensuite leur main tremble avec une concentration fixe : Fanny s = 1,5 ; Pointeur s = 0,8 ; Fada s = 0,55.
- Fanny ne tire pas, comme aujourd'hui.

### Preuves du lot 3

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Les niveaux se distinguent | `tests/bots.js` adapté : 200 mènes par niveau et par terrain ; distance moyenne au cochonnet Fada < Pointeur < Fanny |
| Le bot ne fige pas l'appareil | temps de réflexion par coup mesuré, inférieur ou égal à l'actuel, sur les deux terrains |
| Le chrono lance la visée du moment | test : cible posée, temps écoulé → corps lancé vers la cible, dispersion à la valeur de s attendue |
| Sans cible, rien ne change | test : temps écoulé sans cible → même lancer au hasard qu'aujourd'hui |

## Lot 4 : terrain long, vérification

- Captures 390 × 844, cochonnet à 9 ou 10 m, dans les deux vues : cible posée, cercle au plus serré, cercle qui tremble, et une roulette posée court (près du cercle de lancer).
- Mesurer à l'écran la largeur du cercle au plus serré et le diamètre d'une boule à la même distance. Seuil de lisibilité proposé : au moins 24 px pour le cercle.
- Signaler ce qui ne se lit pas ou ne se pose pas bien, sans corriger seul. Des propositions sont bienvenues.

## Documentation

- DESIGN.md §6 : ajouter l'exception « Lancer à la donnée : la cible et le cercle de précision s'affichent pendant la visée, au lanceur seul. Aucune jauge de force. » La règle actuelle reste valable pour la fronde.
- BUILD.md : la commande de `tests/donnee.js`.
- BACKLOG.md : une section par lot avec son tableau de preuves, comme pour les lots précédents. Écarts et points non mesurés signalés.

## Hors de cette mission

- Rendre le point visé plus discret : piste notée, rien à faire pour l'instant.
- Retirer la fronde : mission suivante, après comparaison en vraie partie.
- Nouveaux sons ou vibrations.

## Lot 6 : le prototype, à l'identique

Ajouté le 15 décembre 2026, après le premier essai au téléphone. Le lancer y a été jugé injouable : la visée saute, le cercle est un grand ovale, on ne comprend pas le lien entre les pointillés et le drapeau. Le prototype, lui, avait plu au téléphone. Le jeu en a repris les règles mais pas l'image.

Décision de Flavio : **le jeu reprend le prototype à l'identique.** Pas d'adaptation, pas de compromis. La référence est `maquette-lancer-donnee.html#donnee2`. Toutes les valeurs se lisent dans son source.

Ce qui reste au jeu : son interface autour du terrain (plaque de score, barre d'icônes, boutons des quatre coups, ligne d'aide, messages), ses figures, le multijoueur, les bots, le chrono. Tout le reste, de la visée jusqu'à l'arrêt de la boule, suit le prototype.

### 1. Le terrain du prototype, terrain unique

- Le terrain classique et le terrain long sont remplacés par un seul terrain, aux dimensions du prototype : 4 m de large ; le cercle de lancer à 1,2 m de la ligne arrière ; la ligne de fond à 13,8 m devant le cercle (`TER` dans le source).
- Échelle : 275 px par mètre. Boule de 0,045 m de rayon, cochonnet de 0,02 m (`PH.R` dans le source).
- Le cochonnet se lance entre 6 et 10 m du cercle.
- Plus de choix de terrain pour l'hôte. Une partie enregistrée sur l'un des anciens terrains passe sur celui-ci à la lecture.
- La dispersion reprend la formule du prototype en mètres : latéral = (0,06 + 0,018 × D) × s ; profondeur = latéral × facteur du coup (facteurs du prototype).
- Le moteur du lot 1 (vol, atterrissage, roulé) est gardé : il reproduit déjà la physique du prototype. Le recalibrer sur ce terrain.
- La fronde, encore en réglage, doit seulement rester jouable sur ce terrain : portées qui couvrent le terrain, sans calibrage fin.
- Les bots cherchent sur ce terrain ; leurs niveaux doivent rester distincts.

### 2. La vue de visée du prototype, par défaut pour tous

- La vue joueur devient la vue par défaut ; la vue du dessus reste en réglage.
- Une vraie perspective, avec les valeurs du prototype, le cercle de lancer pour origine : caméra en (0,36 ; 3,8 ; −3,4) m, qui regarde le point (0,01 ; 0 ; 8,3) m (`CAM_VISEE`) ; focale = min(largeur × 1,65 ; hauteur × 1,0) ; centre optique à 46 % de la hauteur (`VUE`).
- Pendant la concentration (doigt immobile depuis plus de 0,15 s), la caméra garde sa place, se tourne vers la cible et la focale zoome ×1,45, lissé au rythme du prototype (3 par seconde). `AVANCE_VISEE` disparaît.
- Les lointains sont grossis comme dans le prototype : facteur 1 + 1,15 × clamp((z − 2,5) / 8 ; 0 ; 1), z étant la profondeur caméra en mètres (`grossi`). Il s'applique aux boules, au cochonnet, à la cible et au cercle. Rayon minimal à l'écran : 3,2 px pour une boule, 2,6 px pour le cochonnet, qui garde un halo crème quand il est loin.
- Le décor du terrain suit le prototype : sable, petits cailloux, lignes blanches, cercle de lancer, ombres des boules, traces de chute et sillons.
- Les figures du jeu se placent dans cette caméra, de dos, comme le joueur du prototype.

### 3. Le geste et le dessin du prototype, sans retouche

- Les règles du prototype, telles quelles : cible 84 px au-dessus du doigt ; ajustement en relatif au toucher suivant ; immobile à moins de 7 px ; concentration au-delà de 0,15 s ; lancer si le doigt est resté immobile au moins 0,25 s ; conversion du doigt dans la vue de visée au repos.
- Le dessin du prototype, tel quel : anneau pointillé crème de la cible, piquet et fanion jaune pastis, cercle de précision dans ses quatre états et leurs couleurs.
- **Seul écart avec le prototype, décidé par Flavio le 15 décembre au soir : pas de fil pointillé entre la cible et le doigt.** Le prototype en dessine un pendant le réglage ; le jeu ne le dessine pas.
- Ne rien ajouter au prototype de son propre chef. Si une règle semble mauvaise au pouce, la signaler sans la changer.

### 4. Le vol et l'arrivée du prototype

- Pendant le vol, la caméra suit la boule comme dans le prototype (2,9 m derrière elle et 0,3 m sur le côté, à 1,75 m + 0,55 × la hauteur de la boule, jamais sous 1,4 m, en regardant 2,4 m devant elle ; lissage 3,4 par seconde), puis revient en vue de visée.
- Poussière à l'atterrissage, secousse légère sur une plombée, comme dans le prototype.

### 5. Le chrono

Le prototype n'en a pas ; le jeu en garde un : 30 s par lancer avec la Donnée, 20 s avec la fronde.

### Preuves du lot 6

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Le jeu ressemble au prototype | captures côte à côte, prototype `#donnee2` et jeu, même situation (cochonnet à 7,5 m, demi-portée, une boule rouge devant) : avant de toucher, cible posée, main posée, main qui tremble, boule en vol. Mesurer la hauteur de l'horizon, la position et la taille à l'écran du cochonnet et du cercle « main posée », la largeur du terrain à la hauteur du cochonnet : écart d'au plus 10 % avec le prototype |
| Le geste est celui du prototype | les valeurs du geste (84 px, 7 px, 0,15 s, 0,25 s, ×1,45) relues dans le code, une par une, contre le source du prototype |
| La conversion du doigt est exacte | aller-retour projection sur 1 000 points |
| Il n'y a plus qu'un terrain | aucune partie ne démarre sur un ancien terrain ; une partie ancienne est migrée |
| La physique suit le prototype | `tests/donnee.js` recalé sur le nouveau terrain : chute à 1 px près, roulé à ±5 % plus la perte au seuil d'arrêt |
| Les bots restent distincts | `tests/bots.js` sur le nouveau terrain : Fada < Pointeur < Fanny |
| Rien d'autre n'a cassé | les autres bancs passent, ou sont mis à jour pour le nouveau terrain avec l'explication de chaque changement |

## Lot 6 bis : corrections après l'essai au téléphone

Essai de Flavio sur iPhone, vidéo du 16 décembre.

1. **Marius visible pendant la visée.** Au repos et pendant la visée, Marius doit être visible de dos en bas de l'image, comme dans le prototype. Aujourd'hui on ne le voit pas au repos, et seulement le haut de sa tête pendant la concentration : la ligne d'aide posée en bas du terrain le cache, et il semble aussi placé plus bas que dans le prototype. Vérifie sa position et sa taille contre le prototype.
   Ligne d'aide (décision de Flavio) : elle s'affiche pendant le didacticiel, et c'est tout. Ensuite, un réglage local « Ligne d'aide » permet de l'activer ou de la désactiver ; désactivée par défaut. Quand elle s'affiche, elle se place en haut du terrain, sous la plaque, pour ne pas cacher Marius.

2. **Un retour sans saut.** Après l'arrivée de la boule, la caméra revient vers Marius en un seul mouvement continu, lissé comme dans le prototype, sans coupure. Dans la vidéo, elle fait un saut au moment du retour.

3. **La fluidité pendant le vol.** Dans la vidéo, pendant le vol, environ une image sur quatre est répétée (autour de 45 images par seconde ; l'enregistrement d'écran coûte aussi un peu). Ajoute dès maintenant le compteur `?mesure` prévu au lot 7, mesure le vol, trouve ce qui coûte et corrige-le. Objectif : 60 images par seconde, pire image d'au plus 33 ms, pendant le vol et le retour.

4. **Le cochonnet, comme en vrai.** Aujourd'hui il tombe sur la cible puis roule encore 5 à 6 m : il paraît balancé et finit souvent trop loin. Décision de Flavio : il tombe sur la cible et s'arrête un peu après, pas tout de suite, mais pas loin, comme en vrai. Valeur de départ : il roule environ 10 % de la distance (60 cm pour une cible à 6 m, 1 m à 10 m), jamais plus de 1,2 m. Son vol est une cloche douce, plus lente qu'une boule. La dispersion de la main s'applique toujours.

5. **Après une relance du cochonnet, la place est vide.** Dans la vidéo, après « Cochonnet trop loin — relance-le ! », l'écran rejoue le dernier lancer de la mène précédente, puis affiche les boules de cette mène pendant environ 8 s. Après une relance, aucune boule de la mène précédente ne doit apparaître et aucune réplique ne doit être rejouée : la vue revient directement à la visée du cochonnet. Trouve la cause (réplique du dernier lancer, tapis figé ou état de mène non remis à zéro) et corrige-la.

### Preuves du lot 6 bis

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Marius est à sa place | captures côte à côte, prototype et jeu, au repos et en « main posée », joueur compris : position et taille de Marius à moins de 10 % |
| La ligne d'aide ne cache plus personne | captures d'une partie normale (pas de ligne d'aide), du didacticiel et d'une partie avec le réglage activé (ligne en haut du terrain, Marius visible) |
| Le retour ne saute pas | position et orientation de la caméra relevées image par image, de l'arrivée de la boule au retour en visée : aucune coupure, aucun pas d'une image plus de deux fois plus grand que celui de l'image d'avant |
| La fluidité tient | tableau `?mesure` : images par seconde et pire image pendant le vol et le retour, Chrome avec le processeur ralenti ×4. La mesure sur iPhone sera faite par Flavio |
| Le cochonnet s'arrête comme en vrai | cibles de 6 à 10 m, sans dispersion : arrêt à 10 % de la distance au-delà de la cible, à 5 cm près, jamais plus de 1,2 m |
| La place est vide après une relance | mène jouée, puis cochonnet trop loin et relance : aucune réplique, aucune boule de la mène précédente ; vérifié aussi avec deux clients, avec capture |
| Rien d'autre n'a cassé | les onze bancs passent |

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

## Lot 6 ter : le temps et le roulé du prototype

Ajouté le 16 décembre 2026, après le deuxième essai au téléphone (vidéo de 56 s, iPhone, Safari, enregistrement d'écran actif). À faire avant le lot 7.

Deux défauts, mesurés sur la vidéo et dans le code au commit 6c14bb0. Le deuxième vient de cet ordre de mission lui-même (lot 1, « Le corps lancé ») : c'est lui qu'on corrige.

**Le jeu tourne au ralenti dès que l'écran rafraîchit moins de 60 fois par seconde.** La boucle du lancer exécute un pas de physique de 1/60 s par image affichée. Pendant le vol du cochonnet, la vidéo ne contient que 30 images distinctes par seconde : le jeu avance donc à mi-vitesse. Ce lancer dure environ 5 s du lâcher à l'arrêt, contre 2,1 s dans le prototype. Le prototype, lui, avance du temps réellement écoulé.

**Après la chute, la boule repart beaucoup trop vite.** Le lot 1 a demandé de retrouver la longueur du roulé du prototype avec le frottement du jeu (vitesse × `muRoll` à chaque image). Avec ce frottement, la vitesse reste proportionnelle à la distance qui reste à parcourir. Pour la même longueur, la boule doit donc repartir bien plus vite que dans le prototype, qui freine de façon constante. Vitesse juste après la chute :

| Coup | Chute | Roulé | Jeu | Prototype |
| --- | --- | --- | --- | --- |
| Roulette | 2 m | 6,8 m | 17,7 m/s | 4,6 m/s |
| Roulette | 3 m | 16,1 m | 42,1 m/s | 7,1 m/s |
| Demi-portée | 4 m | 2,9 m | 7,5 m/s | 3,0 m/s |
| Demi-portée | 5 m | 4,1 m | 10,8 m/s | 3,6 m/s |
| Plombée | 6 m | 0,4 m | 1,0 m/s | 1,1 m/s |

Dans la vidéo, une roulette arrive ainsi dans le groupe du cochonnet à la vitesse d'un tir et envoie une boule dans le coin du fond.

### 1. Le temps réel

À chaque image, la physique exécute autant de pas fixes de 1/60 s que le temps écoulé depuis l'image précédente en contient (un accumulateur ; le reste passe à l'image suivante), quatre pas au plus par image. La suite des pas ne change pas : la simulation reste identique pas pour pas sur tous les appareils, seul le nombre d'états dessinés change. Même règle pour tout ce qui bouge pendant un lancer (caméra, poussière, retour). Les bots et les bancs, qui simulent sans dessiner, ne changent pas.

### 2. La physique du prototype, au roulé et aux chocs

La référence citée dans « Contexte et périmètre » (« sa physique 3D en mètres est une référence de calibrage, pas du code à reprendre ») ne vaut plus pour ces lois : on reprend celles de `integrate` et `collide` du prototype, converties en pixels et en pas fixes de 1/60 s (sous-pas autorisés).

- Au roulé : freinage constant, 1,55 m/s² pour une boule, 2,4 m/s² pour le cochonnet ; arrêt sous 0,03 m/s. `muRoll` et `atterrit` disparaissent.
- À la chute : la vitesse horizontale perd 0,9 × sin² de l'angle d'arrivée pour une boule, 0,6 × sin² pour le cochonnet, comme dans le prototype. Le cochonnet garde la cloche et l'arrêt du lot 6 bis (un dixième de la distance, 1,20 m au plus) : seule sa vitesse au sol est recalculée pour ce freinage.
- Aux chocs : chocs mats, coefficient 0,5 ; masses du prototype (boule 1, cochonnet 0,04).
- Le tir : son vol, sa chute et ses chocs suivent les mêmes lois. Une donnée posée sur une boule reste un tir au fer.
- Les règles de jeu ne changent pas : boule morte, cochonnet hors limites, relance, points.
- La fronde, quand elle est choisie en réglage, suit la nouvelle physique ; ses portées restent celles du banc à 3 % près.

### 3. Une règle de preuve, pour ce lot et les suivants

Jusqu'ici, les preuves comparaient le jeu au prototype à l'arrivée (où la boule tombe, où elle s'arrête, combien d'images dure le vol). Les deux défauts de ce lot passaient donc. Désormais, tout ce qui bouge se compare aussi dans le temps : le même lancer est joué dans le prototype et dans le jeu, la position et la vitesse de la boule sont relevées à chaque image, et les deux courbes sont superposées. Ces mesures se font à 60 images par seconde et à 30, la cadence vue sur l'iPhone.

### Preuves du lot 6 ter

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Le temps est réel | un même lancer (demi-portée à 4 m, roulette à 2 m, cochonnet à 7,5 m) joué dans Chrome à 60 images par seconde, puis limité à 30 et à 20 : même durée du lâcher à l'arrêt, à une image près ; mêmes positions finales, au bit près |
| Le roulé est celui du prototype | tableau par coup (roulette 2 et 3 m, demi 4 et 5 m, plombée 6 m, cochonnet 7,5 m) : vitesse juste après la chute, vitesse à 1 m de l'arrêt, longueur et durée du roulé, jeu et prototype côte à côte ; écart d'au plus 5 % |
| Les chocs sont ceux du prototype | trois situations rejouées dans le prototype et dans le jeu : demi-portée qui touche une boule, roulette qui arrive dans le groupe du cochonnet, tir au fer ; positions après l'arrêt à moins de 5 cm |
| Le lancer a la durée du prototype | durées du lâcher à l'arrêt : demi-portée à 4 m 2,65 s, roulette à 2 m 3,28 s, plombée à 6,5 m 2,21 s, cochonnet à 7,5 m 2,09 s, à 5 % près, quel que soit le nombre d'images par seconde |
| Rien d'autre n'a cassé | les onze bancs passent ; ceux dont les références changent avec la physique (portées, carreau, bots, mortes) donnent l'ancienne et la nouvelle valeur, et les bots gardent leur ordre (Fada plus précis que Pointeur, plus précis que Fanny) |
| Les courbes se superposent | pour les six lancers du tableau, position et vitesse de la boule à chaque image, jeu et prototype superposés, à 60 et à 30 images par seconde : écart d'au plus 5 cm et 5 % |
| Sur le téléphone | essai de Flavio avec `?mesure`, sans enregistrement d'écran puis avec |

## Lot 6 quater : le départ immédiat et le rebond

Ajouté le 16 décembre 2026, après le troisième essai au téléphone (vidéo de 31 s, plombée). À faire avant le lot 7. Aucun de ces deux défauts ne vient du calcul à plat : ils se corrigent sans passer à la 3D.

### 1. La boule part tout de suite, comme dans le prototype

Dans la vidéo, l'écran reste figé 1,2 s entre le doigt levé et le départ de la boule. Le prototype enchaîne aussitôt l'élan du bras (0,22 s, `elancer` dans le source), puis le vol.

- Une part est voulue : le lancer local attend `startAt = maintenant + 600 ms`, pour que tous les appareils partent ensemble, et rien n'est dessiné pendant cette attente.
- L'autre part (environ 0,6 s) n'est pas expliquée. À mesurer avec `?mesure` : ajouter au compteur le temps entre le doigt levé et la première image du vol, et le coût de ce qui se passe au lâcher (copie de l'état, envoi, rendus React, premières images du vol).

À faire :

- Au lâcher, le lanceur voit aussitôt l'élan du prototype (0,22 s), puis le vol. Plus d'écran figé.
- `startAt` = moment du lâcher + 0,22 s : l'élan sert de délai de propagation. Un appareil qui reçoit l'annonce en retard part tout de suite et rattrape le temps perdu (accumulateur, quatre pas au plus par image) ; la suite des pas ne change pas.
- Supprimer la part non expliquée.

### 2. Le rebond de la plombée

Le lot 6 ter a ajouté le rebond du prototype : une plombée touche le sol, repart de quelques centimètres, puis retombe. Mais la hauteur dessinée (`hauteurDeVol`, dans `vuejoueur.js`) est reconstruite comme si la boule faisait toujours son grand vol depuis le cercle : distance parcourue depuis le cercle plus le vol restant, à la vitesse du moment. Après la chute, la vitesse est faible et la distance grande : la formule donne une cloche de plusieurs mètres. Calculé sur une plombée à 6,5 m : jusqu'à 4,4 m de haut dessinés pendant un rebond qui en fait 4 cm. La caméra de vol, qui monte avec la hauteur de la boule (1,75 m + 0,55 × hauteur), saute avec elle.

À faire : la hauteur d'un rebond se calcule depuis le point où il commence, avec sa propre vitesse verticale (au plus vz²/2g, environ 4 cm). La secousse de la plombée reste celle du prototype.

### Preuves du lot 6 quater

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| La boule part tout de suite | `?mesure` : temps du doigt levé à la boule qui quitte la main, au plus 0,25 s dans Chrome avec le processeur ralenti ×4 ; tableau de ce qui coûte au lâcher, avant et après |
| Les appareils restent ensemble | deux clients : écart de départ du vol mesuré ; un client qui reçoit l'annonce 0,5 s en retard rattrape et finit au même endroit, au bit près |
| Le rebond reste au sol | hauteur dessinée et hauteur de la caméra, image par image, pendant une plombée à 6,5 m : la courbe du jeu superposée à celle du prototype, rebond compris (au plus 5 cm) |
| Rien d'autre n'a cassé | les onze bancs passent |
| Sur le téléphone | essai de Flavio avec `?mesure` |

## Lot 6 quinquies : ne jamais attendre le réseau, et la caméra du prototype au lâcher

Ajouté le 16 décembre 2026, après le quatrième essai au téléphone (19 h 24, cochonnet, iPhone en 4G avec un VPN actif). À faire avant le lot 7.

Ce qu'on voit sur la vidéo : doigt levé, puis 0,4 s où presque rien ne bouge (l'élan du bras est caché sous les boutons, la caméra reste figée sur la visée), puis d'un coup la caméra a dézoomé et le cochonnet est déjà haut dans son vol.

Deux écarts avec le prototype, qui n'a pas de réseau et ne fige jamais la caméra :

- **Le vol attend encore le réseau.** Le lot 6 quater a fait de l'élan (0,22 s) le délai de propagation, en supposant un aller-retour Firebase plus court. En 4G avec un VPN, il est bien plus long : le vol part en retard, puis rattrape le temps réel en accéléré. D'où le cochonnet qui apparaît déjà en l'air.
- **La caméra reste figée pendant l'élan,** puis passe d'un coup de la visée au vol. Dans le prototype, dès que le doigt se lève, le zoom revient à 1 en douceur (`G.zoom = lerp(G.zoom, 1, 1 − e^(−3·dt))`) et la caméra glisse vers la caméra de vol, sans saut.

### 1. Le lanceur ne dépend plus du réseau

*Ajout de Flavio, en cours de lot : à la fin d'un lancer, le lanceur relit aussi la partie sur Firebase (`loadGame`) avant de publier l'état et de rendre la main. Même règle : aucune attente réseau ni au début ni à la fin d'un lancer ; les joueurs arrivés pendant le lancer se fusionnent après, sans bloquer l'écran. À prouver avec les 800 ms de latence.*

- Sur l'appareil du lanceur, l'élan puis le vol partent sur l'état local, à l'instant du lâcher, sans attendre aucune lecture ni écriture Firebase. L'annonce et la vérification partent en même temps et se règlent pendant le vol.
- Si la vérification échoue (l'état local n'était plus à jour, ou un autre appareil a lancé à sa place au même moment), le lancer gagnant, celui de Firebase, remplace proprement le lancer local. Écrire comment, et le prouver.
- Les autres appareils jouent le lancer reçu dès réception, à vitesse normale depuis le début, sans rattrapage accéléré. Ils ont un peu de retard sur le lanceur ; le résultat reste identique au bit près.

### 2. La caméra du prototype au lâcher

- Dès le lâcher, le zoom revient à 1 avec la loi du prototype, pendant l'élan, et la caméra enchaîne sur la caméra de vol sans rupture.
- La règle de continuité du lot 6 bis (aucun pas de caméra plus de deux fois plus grand que le précédent) vaut maintenant du lâcher à l'arrêt de la dernière boule, cochonnet compris.
- La première image du vol montre la boule qui quitte la main, jamais une boule déjà en l'air.

### Preuves du lot 6 quinquies

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Le lanceur n'attend pas le réseau | Chrome, processeur ralenti ×4, 800 ms de latence ajoutée à chaque lecture et écriture Firebase : temps du doigt levé à la boule qui quitte la main, au plus 0,25 s, sur six lancers dont un cochonnet |
| Le vol n'est jamais rattrapé en accéléré | sur ces six lancers, chez le lanceur et chez un second client : au plus un pas de physique par 1/60 s écoulée, de la première à la dernière image |
| La caméra ne saute plus | pas de caméra et zoom image par image, du lâcher à l'arrêt : aucun rapport supérieur à 2 ; courbe du zoom superposée à celle du prototype |
| Un conflit se règle proprement | deux clients qui lancent la même boule à 50 ms d'écart : un seul lancer reste, les deux écrans finissent sur le même état, rien n'est compté deux fois |
| Rien d'autre n'a cassé | les onze bancs passent |
| Sur le téléphone | essai de Flavio en 4G, avec et sans VPN, avec `?mesure` |

## Lot 6 sexies : c'est Firebase qui dit qui a lancé le premier

Ajouté le 16 décembre 2026, 23 h, à la vérification du lot 6 quinquies (ab3a477). Petit lot, à faire avant le lot 7.

**Livré le 17 décembre 2026 (commits 91aab6f à 6135f9f), en ligne.** Écarts avec le texte ci-dessous : la place de la réservation est `petanque/lancers-<code>/<version>` et non hors de `petanque/`, parce que les règles de la base n'ouvrent que cette branche ; la preuve sur la vraie base a été faite dans Chrome, il reste Safari sur iPhone. Résultats dans BACKLOG.md.

Le lot 6 quinquies est vérifié : onze bancs, plus aucune attente réseau dans le chemin du lancer, plus de rattrapage. Il reste un trou dans le départage de deux lancers concurrents.

**Le trou.** Après sa publication, le lanceur relit la partie et n'adopte l'état de Firebase que si `frais.rev > st.rev`. Or `rev` est l'heure du téléphone qui écrit, alors que c'est la dernière écriture arrivée chez Firebase qui l'emporte, et les deux ordres ne coïncident pas toujours. Exemple : A (4G + VPN, 800 ms) écrit à 3,00 s, B (wifi, 50 ms) à 3,05 s. L'écriture de B arrive la première, celle de A la dernière : Firebase garde A. B relit aussitôt, retrouve son propre état et n'adopte rien ; quand l'état de A lui arrive par le flux, `integrer` l'ignore (3,00 < 3,05). B reste sur sa boule, Firebase et A sur l'autre. Même chose si les horloges des deux téléphones sont décalées de plus que l'écart entre les deux lancers. Le test à 50 ms est passé parce que les deux clients avaient la même latence.

Ce cas arrive en vrai : le lancer automatique d'un absent (par un autre appareil, 4 s après la fin du chrono) contre l'absent qui lance au dernier moment ; un bot lancé par l'hôte pendant qu'un autre appareil, passé la grâce de 3 s, le lance aussi. Depuis le lot 6 quinquies, la fenêtre de conflit est la latence du réseau : jusqu'à une seconde en 4G avec un VPN.

**La règle : le premier arrivé chez Firebase gagne, et c'est Firebase qui le dit, pas les horloges.**

- Au lâcher, en même temps que l'annonce et sans l'attendre, l'appareil réserve la boule : une écriture qui ne réussit que si la place est vide (`if-match: null_etag`, requête conditionnelle de l'API REST), à une clé propre au tapis de départ (par exemple la `rev` de l'état d'où part le lancer), hors du nœud de la partie que `saveGame` réécrit en entier.
- Réservation obtenue : rien ne change.
- Réservation refusée (412) : l'appareil n'écrit plus rien pour ce lancer. Dès qu'il le sait, il arrête son vol et joue celui du gagnant depuis le début, à vitesse normale, comme un second client. Un mot à l'écran : « {nom} a lancé en même temps : c'est son lancer qui compte. »
- Si la réponse n'est pas arrivée à l'arrêt : l'état s'affiche et la main est rendue comme aujourd'hui ; la publication part quand la réponse arrive.
- La comparaison `frais.rev > st.rev` disparaît. La fusion des joueurs arrivés pendant le lancer reste.
- La `rev` d'un commit dépasse toute version reçue, même une annonce ignorée pendant le vol : aucun appareil ne doit pouvoir ignorer le commit du gagnant.
- D'abord, vérifier sur la vraie base, depuis Safari sur iPhone et depuis Chrome, qu'une écriture avec `if-match` passe (le navigateur doit avoir le droit d'envoyer cet en-tête) et que les règles de la base autorisent la clé choisie. Sinon, autre réservation : chaque appareil ajoute une entrée datée par le serveur (`{".sv": "timestamp"}`), relit après sa propre écriture, et la plus ancienne gagne.
- Les réservations d'une partie sont effacées à la nouvelle partie.

### Preuves du lot 6 sexies

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Deux lancers concurrents finissent pareil partout | sur la vraie base, deux onglets Chrome avec le vrai flux temps réel et une latence ajoutée par onglet (800 ms pour A, 50 ms pour B) ; écart de 50 ms dans un sens, puis dans l'autre ; puis les mêmes avec l'horloge de B avancée de 2 s. Dans les quatre cas, A, B et un troisième onglet finissent sur l'état de Firebase : une seule boule de plus, un seul décompte de moins |
| Le lanceur n'attend toujours pas le réseau | les mesures du lot 6 quinquies (doigt levé → boule qui quitte la main), refaites |
| Rien d'autre n'a cassé | les onze bancs passent |
