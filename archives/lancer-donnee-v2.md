# Lancer retenu : La Donnée v2

Décision du 15 décembre 2026. Parmi les cinq lancers du prototype « Pétanque : quatre lancers » (L'Élan, La Fronde à l'aiguille, Le Bras, La Donnée, La Donnée v2), c'est La Donnée v2 qui est validée.

Prototype de référence : https://claude.ai/artifact/W3xAX39MSZEw84cLn2y9b2 (lancer accessible directement par le lien suivi de #donnee2). Ordre de mission pour Claude Code : claude/mission-lancer-donnee.md (lots 1 à 7).

**État au 15 décembre 2026 au soir : en ligne, les lots 1 à 5 (dernier envoi à 17 h 17), jugés injouables au premier essai sur iPhone. Lot 6 (le prototype à l'identique) à lancer ; lot 7 (décor enrichi) après l'essai du lot 6.**

## Le principe

Le joueur choisit où la boule tombe et la hauteur du coup. Il ne règle aucune force : le jeu la calcule pour atteindre le point visé. La difficulté vient de deux choses : tenir sa main (la précision) et deviner de combien la boule roulera après sa chute.

Tout se fait en un seul geste, comme la Fronde (c'était le point fort relevé sur la Fronde) :

1. Poser le doigt un peu sous l'endroit visé : la cible apparaît juste au-dessus du doigt. Glisser pour l'ajuster.
2. Ne plus bouger : la caméra zoome sur la cible et le cercle de précision se resserre.
3. Lever le doigt : la boule part.

Le choix du coup se fait avant, par quatre boutons en bas d'écran : Roulette, Demi (demi-portée), Plombée, Tir.

## Le geste en détail (celui du prototype)

- La cible se place 84 px au-dessus du point de contact, pour que le doigt ne la cache pas.
- **Pas de fil pointillé entre la cible et le doigt** (décision de Flavio, 15 décembre au soir : il n'y voit pas d'intérêt). Le prototype en dessinait un ; c'est le seul écart avec lui.
- Une fois la cible posée, un nouveau toucher n'importe où l'ajuste en relatif : elle garde son écart avec le doigt au lieu de sauter dessous.
- Le doigt est considéré immobile tant qu'il reste à moins de 7 px du point où il s'est arrêté. Au-delà, la concentration repart de zéro.
- Un simple tap pose la cible sans lancer. Lever le doigt ne lance que si le doigt est resté immobile au moins 0,25 s.
- La correspondance doigt → sol est toujours calculée dans la vue de visée au repos, même pendant le zoom.

## Le cercle de précision

- Taille relative s selon le temps d'immobilité t : de 1,7 à 0,55 en 1,3 s (courbe douce), palier à 0,55 jusqu'à 2,4 s, puis remontée jusqu'à 1,95 vers 4,6 s (la main tremble). Respiration de ±20 % sur une période de 0,9 s.
- Rayon latéral en mètres : (0,06 + 0,018 × D) × s, où D est la distance de la cible au cercle de lancer.
- Rayon en profondeur : rayon latéral × facteur du coup (Roulette 1,4 ; Demi-portée 1,7 ; Plombée 2,1 ; Tir 1,4).
- Point de chute réel : tiré uniformément dans l'ellipse au moment où le doigt se lève.
- Quatre états visibles :
  - le doigt bouge : grand cercle, pointillé bleu nuit pâle ;
  - il se resserre : pointillé bleu nuit ;
  - main posée (s < 0,75) : cercle jaune pastis plein, trait bleu nuit ;
  - la main tremble : pointillé rouge garance.
- Ligne d'aide qui suit l'état : « Pose le doigt sous l'endroit visé », « Ajuste, puis ne bouge plus », « Ne bouge plus… », « Main posée : lève le doigt », « La main tremble », « Touche, ne bouge plus, puis lève le doigt ». Dans l'écran F (planche K), elle ne reste qu'au didacticiel et aux premières parties.
- Retour après le lancer : « Main posée », « Trop pressé » ou « La main tremblait ».

## Les coups

| Coup | Angle de départ | Posture |
| --- | --- | --- |
| Roulette | 6° | accroupi |
| Demi-portée | 32° | accroupi |
| Plombée | 60° | accroupi |
| Tir | 26° | debout |

La vitesse est calculée pour que la boule, lâchée de la main du joueur, tombe sur le point tiré. Ce qui se passe ensuite vient de la physique du terrain : à l'atterrissage, la boule perd une part de sa vitesse horizontale proportionnelle au carré du sinus de l'angle d'arrivée (0,9 pour une boule). Ensuite elle freine au roulé à 1,55 m/s². Une roulette roule donc beaucoup, une plombée presque pas. En tir, la donnée posée sur une boule donne un tir au fer.

## Arbitrages pour l'intégration (15 décembre 2026)

- Charte graphique : l'affichage du point visé est accepté, en exception à la règle « aucun point de chute affiché » de DESIGN.md, qui est à amender. Piste pour plus tard : rendre le point visé plus discret. Rien ne change pour l'instant.
- Multijoueur : les autres joueurs ne voient rien de la visée, ni la cible ni le cercle. Ils voient seulement le lancer. Le point de chute est tiré une seule fois, par l'appareil du lanceur, et c'est le lancer qui est transmis.
- Bots : ils jouent avec le même lancer, avec une dispersion fixée selon leur niveau (Fanny, Pointeur, Fada).
- Décidé dans cadrage-progression.md : le niveau Fanny s'appelle désormais Pitchoun, et il tire lui aussi ; le niveau Pointeur s'appelle Collègue. « Fanny » ne désigne plus que le match gagné à zéro. Les quinze adversaires des coupes ont leurs propres réglages : précision, lecture du jeu, penchant.
- Chrono de tour : à la fin du temps, la boule part directement avec la visée du joueur à cet instant (cible posée et état du cercle à ce moment). Sans cible posée, lancer au hasard comme aujourd'hui. Durée portée à 30 s avec la Donnée au lot 6 (la fronde garde 20 s).
- Cochonnet : il se lance aussi à la Donnée, au même geste, entre 6 et 10 m du cercle.
- Fronde : la Donnée devient le lancer par défaut ; la Fronde reste un temps en réglage, pour comparer en vraie partie, puis sera retirée.
- Curseurs : le mode curseurs est retiré.
- Les boutons Pointer et Tirer actuels sont remplacés par les quatre coups.
- Décidé dans cadrage-multijoueur.md : en match classé et en concours, le point de chute sera tiré par un programme côté serveur, et non par l'appareil du lanceur. Entre amis et en solo, rien ne change. La règle 3 de la mission vaut donc pour l'entre amis et le solo seulement.
- **Le prototype à l'identique (décidé le 15 décembre 2026 au soir).** Flavio veut retrouver exactement le prototype, sans adaptation ni compromis :
  - **Terrain unique : celui du prototype,** 4 m de large, cercle à 1,2 m de la ligne arrière, ligne de fond à 13,8 m devant le cercle, boule de 4,5 cm de rayon, à 275 px par mètre. Les terrains classique et long disparaissent.
  - **Vue de visée : la vue joueur, par défaut,** avec la caméra du prototype (vraie perspective, zoom de focale ×1,45 pendant la concentration, lointains grossis), son décor de terrain, et sa caméra qui suit la boule en vol.
  - **Geste et dessin du prototype tels quels, sauf le fil pointillé, retiré.** Rien n'est ajouté de son propre chef ; ce qui semblerait mauvais au pouce est signalé sans être changé.
  - La direction-graphique-ecran-de-jeu.md, qui prévoyait de viser vu du dessus avec un travelling, a été mise à jour dans ce sens. La direction graphique F (papier, couleurs, boutons, boules) n'est pas touchée.
- **Décor : le décor enrichi** (décidé le 15 décembre au soir, après essai au téléphone de « Pétanque : sols à l'essai », https://claude.ai/artifact/1dnBo1dnfVqsQBCjeVJVLo). Gravier sur toute la place, ombre de platane, brume, lavande, herbe, cyprès, muret de pierres sèches. Détail dans direction-graphique-ecran-de-jeu.md.
- **Boules** : la boule de base sera dessinée par le code, en métal, avec stries et reflet, et un liseré à la couleur de l'équipe (cadrage-skins.md). Ce n'est pas un skin ; les skins changent le reste de la boule.

## Suivi de l'intégration

- Lot 1 (moteur) livré et poussé le 15 décembre 2026, tous les tests vérifiés. Écarts acceptés : le tir touche le sable un sous-pas avant le point posé (frappe plein fer sur la face de la cible) ; tolérance du roulé à ±5 % plus la perte au seuil d'arrêt.
- Lot 2 (geste) livré et poussé le 15 décembre 2026. Écarts acceptés : ligne d'aide en bas du terrain ; caméra de visée du cochonnet sur le grand terrain calée au milieu de la zone légale. Arbitrages appliqués : boutons ROULETTE · DEMI · PLOMBÉE · TIR en 14 px ; point de la cible et fil pointillé sur la mini-carte du grand terrain (au lanceur seul).
- Lot 3 (chrono, bots, didacticiel) livré et poussé le 15 décembre 2026. Bots : Fada < Pointeur < Fanny (meilleure boule au cochonnet), réflexion plus rapide qu'avant. Chrono : la visée du moment part, sans cible lancer au hasard d'avant ; le message « Temps écoulé » reste affiché 3,5 s. Didacticiel de la Donnée en trois écrans ; celui de la fronde reste quand elle est choisie. DESIGN.md §6 amendé. Reste connu, d'avant : le bot ne sait pas poser court exprès pour pousser une boule ou boucher un trou.
- Lot 4 (vérification du terrain long) et lot 5 (corrections du terrain long et de la vue joueur, avance de caméra à 0,8 sur les deux terrains), livrés et poussés le 15 décembre 2026 (dernier envoi à 17 h 17). Ils deviennent caducs avec le lot 6, qui remplace les deux terrains et la caméra de la vue joueur.

## Premier essai en main (15 décembre 2026, iPhone, terrain classique, vue joueur puis vue du dessus)

Verdict de Flavio : injouable. Trois reproches : la visée saute, la visée est un ovale, on ne comprend pas le lien entre les tirets et le drapeau. Le chrono a aussi expiré deux fois pendant la prise en main. Le prototype, lui, lui avait plu au téléphone.

Cause : le jeu a repris les règles du prototype mais pas son image. Pas la même caméra (le prototype est une vraie perspective qui écrase la profondeur et rend le cercle rond et plat ; le jeu montre une vue du dessus et une perspective simplifiée), pas les mêmes proportions (sur le classique, le cercle est environ 3 fois plus gros par rapport au terrain), pas le même zoom (avance de caméra de 80 % au lieu d'un zoom doux). Le même tremblement du pouce qui ne faisait que bouger un peu le cercle du prototype fait surgir un grand ovale dans le jeu. La mission demandait que le prototype fasse foi pour le geste et les textes, pas pour l'image, et demandait la visée vu du dessus, que le prototype n'avait jamais eue.

## Lot 6 (à lancer) : le prototype, à l'identique

Terrain du prototype comme terrain unique ; vue joueur par défaut avec la caméra, le zoom, le décor et la caméra de vol du prototype ; geste et dessin du prototype sans retouche, sauf le fil pointillé, retiré ; chrono à 30 s. Preuve principale : captures côte à côte prototype et jeu dans la même situation, de la visée au vol, écart d'au plus 10 %. Détail dans claude/mission-lancer-donnee.md.

## Lot 7 (après l'essai du lot 6) : le décor enrichi

Le sol et le décor « décor enrichi » de maquette-sols.html remplacent ceux du prototype. Mesure de Flavio sur iPhone 16e, maquette en décor enrichi : 57 images par seconde en zoom, 49 en vol, 39 à 48 à l'arrivée (pire image jusqu'à 37 ms). Le sol sera donc posé avec WebGL dès ce lot ; objectif 60 images par seconde. Détail dans claude/mission-lancer-donnee.md.

## Ce qui reste

- Lot 6, puis nouvel essai en main ; puis lot 7.
- Réglages éventuels après l'essai : concentration des bots, vitesse du cercle.
- Retrait de la fronde, après comparaison en vraie partie.
- Refonte F de l'écran de jeu (planche K : plaque, boutons, médaillon, boules et personnage de F).
- Boule de base réaliste (métal, stries, reflet, liseré d'équipe) : maquette proposée, pas encore faite.
- Hors de ce chantier (déjà notés ailleurs) : tirage côté serveur pour le classé, point visé plus discret, bot qui pose court exprès, bots renommés (Pitchoun, Collègue) et Pitchoun qui tire, réglages des adversaires de coupe.
