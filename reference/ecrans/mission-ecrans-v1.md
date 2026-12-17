# Ordre de mission : les écrans de la v1

Version du 17 décembre 2026. Elle suit les lots 7, 8 et 9 de mission-lancer-donnee.md (le terrain en 3D, les chocs, le terrain à lire). Les livraisons qui ne touchent pas à l'écran de jeu (accueil, réglages, salon, fins) peuvent passer plus tôt si cela évite d'attendre : Claude Code le propose dans son plan, Flavio décide.

## Ce que c'est

La refonte de tous les écrans de la v1 dans la direction F, et les comportements nouveaux qu'ils demandent. Ce n'est pas que de l'habillage : la pause par joueur, la revanche, la figure d'office, le didacticiel avec Le Papé, la fin de mène vue du dessus et le récap de groupe sont du jeu à écrire.

- Le périmètre : perimetre-v1.md. Le jeu d'apéro entre amis, une partie contre l'ordinateur, le didacticiel. Pas de compte, rien à vendre, aucune notification.
- Le comportement : cadrage-accueil.md fait foi (parcours 1 à 7 et « Décisions de Flavio prises sur les maquettes »).
- L'image et les textes : les 64 maquettes font foi.

## Références

À poser dans le dépôt sous `reference/ecrans/` (archive `ecrans-reference.zip` fournie par Flavio) :

- `maquettes/` : les 64 écrans, un fichier `.dc.html` par écran, en 390 × 844, avec tous les styles écrits en ligne. Lire le HTML : couleurs, tailles, rayons, ombres et textes s'y trouvent. `canvas.json` donne le titre de chaque écran et sa rangée.
- `textes-ecrans.md` : tous les textes, écran par écran, dans l'ordre du canevas.
- Le canevas en ligne : https://claude.ai/artifact/J4AnG7jcTe3BfyWr5fceA5.
- Les images des maquettes dont l'adresse commence par `/_blob/` (les vues du terrain) ne sont pas dans l'archive : à ces endroits, c'est le vrai jeu qui s'affiche (planche K, lot 7).

## Règles

1. **Les maquettes font foi pour l'image et le texte, cadrage-accueil.md pour le comportement.** En cas de contradiction, signaler sans trancher.
2. **Rien n'est ajouté ni retiré de son propre chef** : pas d'emoji, pas de texte d'aide en plus, pas d'écran en plus, pas de bouton en plus.
3. **Portrait 390 × 844.** Vérifier aussi à 360 px de large, et sur iPhone avec l'encoche et la barre du bas.
4. **Une seule charte : F.** Les polices Fraunces et Caveat sont embarquées dans le jeu, pas chargées depuis un autre site. Les couleurs sont rangées dans un seul fichier. L'ancienne charte (plaques émaillées, Alfa Slab One, Oswald) sort du code à la dernière livraison ; DESIGN.md est réécrit pour F. Cela remplace les règles 6 et 8 de mission-lancer-donnee.md.
5. **Les textes sont ceux des maquettes, mot pour mot**, rangés dans un seul fichier pour être relus d'un coup. Flavio les a acceptés « pour le moment ».
6. **Plancher tactile 44 px.**
7. **Le lancer ne bouge pas** : geste, physique, caméra, couche 3D. `tests/empreinte.js` donne la même sortie avant et après chaque livraison.
8. **Le navigateur et l'app montrent les mêmes écrans.** Rien ne propose de télécharger l'app.

## D'abord, un plan court

Avant de coder, écrire et montrer à Flavio : le découpage proposé au regard du code actuel ; ce qui entre dans l'état partagé (pauses prises, revanche, pseudo, figure, numéro, options de l'hôte) ; ce que devient une partie en cours ; les bancs touchés.

## Les livraisons

Chacune se pousse en ligne et s'essaie sur l'iPhone de Flavio avant la suivante. L'ordre est aussi l'ordre de priorité : si le temps manque, c'est Flavio qui dit ce qui glisse.

### 1. Le socle

Les polices, les couleurs et les pièces qui reviennent partout : bouton principal (rouge, ombre dure en dessous), bouton secondaire (crème), feuille qui monte du bas, carte de papier légèrement tournée, fond du village (ciel, collines lavande, prairie, sable). Rien de visible ne change encore pour le joueur.

### 2. L'écran de jeu

Maquettes : `JeuOrdi`, `JeuTrois`, `JeuAutre`, `TourBot`, `BotRemplace`, `ChronoRouge`, `Cri`, `Cochonnet`, `CochonnetRelance`, `FinMene`. Voir aussi la planche K (direction-graphique-ecran-de-jeu.md).

- Le terrain prend tout l'écran. La plaque de score flotte sur le ciel ; la rangée des quatre coups (Roulette, Demi, Plombée, Tir) est posée sur le bas de l'image.
- La plaque porte les scores (deux ou trois équipes), le nom du joueur à la couleur de son équipe, ses boules restantes en petits ronds, la mène et le chrono. Sous 10 secondes, le chrono passe au rouge.
- Hors de son tour, les quatre coups sont grisés. Un bot se signale par le mot « bot » à côté de son nom. Quand un bot joue pour un absent : « Collègue joue pour Kévin ».
- Le bouton du menu est à droite, sous la plaque.
- Le médaillon du joueur n'apparaît que si la cible est loin (règle de la planche K).
- Un cri du Sud s'affiche en surimpression, sans déplacer le terrain : « Oh peuchère ! », « Ciel prend le point ».
- Le cochonnet : « Lance le cochonnet » à la place des quatre coups. Pendant ce lancer seulement, deux traits très fins et discrets sur le sol marquent la zone valable (6 à 10 m), puis disparaissent. Raté : « Trop loin », « Relance-le entre les deux traits. » Aucun texte ne parle de mètres.
- La fin d'une mène : le vrai terrain vu du dessus, cadré sur le cochonnet, toutes les boules à leur vraie place et à la même taille. Les boules qui marquent, autant qu'il y en a, sont cerclées et reliées au cochonnet par un pointillé ; les autres restent bien visibles. Le cadrage contient le cochonnet, les boules qui marquent et la première boule adverse. Texte : « Fin de la mène », « Ciel marque 2 points ».
- Sortent du jeu : « Revoir le dernier coup » et « X tient le point ». Pas d'étiquette « CARREAU ! ».
- La ligne d'aide ne s'affiche qu'au didacticiel et à l'échauffement, ou si le réglage est activé ; elle est en haut du terrain.

### 3. L'accueil et les réglages

Maquettes : `Main`, `AccueilReprendre`, `PremiereOuverture`, `Reglages`, `ModifPseudo`, `Lancement`.

- L'accueil : le titre, puis « Jouer entre amis », « Rejoindre avec un code », « Jouer contre l'ordinateur », « Apprendre à jouer », et les réglages en petit.
- « Reprendre la partie » passe en tête quand une partie est en cours, avec sa ligne de rappel (« contre Collègue · 4 à 6, mène 5 »).
- À la première ouverture, la proposition du didacticiel monte par-dessus l'accueil : « Apprendre à jouer » ou « Plus tard ». Elle ne revient pas.
- Les réglages sont un panneau qui glisse par-dessus, le même depuis l'accueil, le salon et la partie : musique, sons et cigales, cris des autres joueurs, travelling du lancer, ligne d'aide (désactivée par défaut), pseudo.
- L'écran de lancement reprend le décor et le titre de l'accueil, sans les boutons.

### 4. Contre l'ordinateur

Maquettes : `ChoixNiveau`, `JeuOrdi`, `Pause`, `FinOrdi`, `PerduOrdi`, `FannyOrdi`.

- Un écran court : l'adversaire (Pitchoun, Collègue, Fada, en une, deux ou trois étoiles), 7 ou 13 points, « Jouer ». Les derniers choix sont retenus.
- Les niveaux s'appellent Pitchoun (l'ancien Fanny), Collègue (l'ancien Pointeur) et Fada, partout, dans le code comme à l'écran. Le Pitchoun tire lui aussi.
- La pause est libre : Reprendre, Réglages, Quitter. Une partie quittée se retrouve sur l'accueil et reprend où elle en était.
- Un seul écran de fin : « Gagné » ou « Perdu », le score, la carte du vainqueur, « FANNY » pour un 7-0 ou un 13-0, « Rejouer », « Accueil ».

### 5. Entre amis, avant la partie

Maquettes : `Prenom`, `PseudoJoueur`, `FigureHote`, `Figure`, `SalonHote`, `SalonHote3`, `DeplacerJoueur`, `DeplacerJoueur3`, `AjouterBot`, `Code`, `CodeInconnu`, `PartiePleine`, `PartieCommencee`, `SalonJoueur`, `SalonJoueur3`, `ChangerEquipe`, `Echauffement`, `PartieAnnulee`, `Retire`.

- Le pseudo est demandé à la première partie créée ou rejointe, puis retenu sur l'appareil. Qui en a un ne revoit pas cet écran. Un bouton propose un pseudo au hasard.
- La figure est donnée d'office à chacun, hôte compris, et annoncée avant le salon : « Tu es Le Boucher, n° 7, équipe Rouge ». Le numéro est unique dans la partie.
- Le salon de l'hôte : le code, « Partager le lien » (feuille de partage du téléphone, sinon copie du lien), les équipes, « Ajouter un bot » (Pitchoun, Collègue, Fada), les options (2 ou 3 équipes, 7 ou 13 points, cris du Sud, la tournée, désactivée par défaut), « Lancer la partie ».
- « ··· » sur la ligne d'un joueur ouvre une feuille : « Passer dans l'équipe… », une ligne par autre équipe, et pour l'hôte « Retirer de la partie ». Un joueur peut changer lui-même d'équipe par « ··· » sur sa propre ligne ; l'hôte garde la main sur tout le monde.
- Le salon d'un joueur : les équipes, le rappel des options en une phrase, « M'échauffer », et « On attend que Flavio lance la partie. » L'échauffement ouvre le terrain, où il lance seul avec la ligne d'aide ; il revient au salon quand il veut, et la partie démarre dès que l'hôte la lance.
- Le code refusé : inconnu, partie complète (9 joueurs), partie déjà commencée. Le message s'affiche sous les cases.
- Si l'hôte quitte le salon : « Partie annulée » chez les autres. Un joueur retiré voit « Retiré de la partie ». Les deux n'ont qu'un bouton : « Accueil ».

### 6. Entre amis, pendant et après la partie

Maquettes : `MenuHote`, `MenuJoueur`, `PauseHote`, `PauseAmis`, `QuitterConfirm`, `ConnexionPerdue`, `Tournee`, `TourneeChoix`, `Arrosee`, `FinAmis1`, `FinAmis1Deux`, `FinAmis2`, `FinAmis3`, `SalonRevanche`.

- **La pause par joueur.** Chaque joueur a 3 pauses de 30 secondes par partie, à prendre pendant son tour seulement, hôte compris. La pause arrête le chrono du tour ; à la fin des 30 secondes, ou dès « Reprendre », le chrono repart d'où il s'était arrêté. Le menu propose « Faire une pause » (« 30 secondes, il t'en reste 3 »), Réglages, Quitter la partie ; hors de son tour, « Faire une pause » est grisé (« pendant ton tour seulement »). Celui qui a pris la pause voit le décompte, « Il te reste 2 pauses. » et « Reprendre » ; les autres voient le décompte et « Inès fait une pause. »
- **Quitter** demande une confirmation : un bot prend la place, et l'on peut revenir avec le code.
- **Connexion perdue** : un bot joue pour le joueur en attendant, et l'écran le lui dit.
- **La tournée** : l'annonce (« Tournée ! », « Santé »), le choix de l'équipe arrosée quand il y a trois équipes (une ligne par autre équipe ; à deux équipes, pas de choix), et la vue de l'équipe arrosée. L'effet de la tournée sur le lancer est à vérifier avec la Donnée : dire dans le plan ce qu'il fait aujourd'hui.
- **La fin en trois étapes**, avec « Passer » : le score (le classement des équipes, la carte des vainqueurs, les tournées reçues par équipe quand la tournée est activée, « Fanny » si c'en est une) ; « La tablée » (meilleur pointeur, meilleur tireur, plus belle boule) ; « On remet ça ? » avec « Revanche » et « Accueil ».
- **La revanche.** Tout le monde a les deux mêmes boutons, hôte compris. « Revanche » ramène chacun au salon, le même, avec le même code et les mêmes équipes. L'hôte y voit qui est revenu (« 4 sur 6 de retour », « pas revenu » à côté du nom, la boule et le nom grisés, le « ··· » toujours actif), complète avec des bots et lance quand il veut. « Accueil » fait sortir le joueur, qui peut revenir avec le code tant que le salon existe. Si l'hôte fait « Accueil », le salon ferme et les autres voient « Partie annulée ».

### 7. Le didacticiel

Maquettes : `DidacCochonnet`, `Didac1`, `Didac2`, `DidacDemi`, `DidacPlombee`, `DidacTir`, `Didac3`, `Didac4`.

- Huit étapes, dans cet ordre : le cochonnet, le geste, la roulette, la demi-portée, la plombée, le tir, une mène contre Le Papé, la fin. Le Papé parle à chaque étape, avec le texte de la maquette.
- Les boutons des coups se dégrisent au fil des leçons : roulette, puis demi-portée, plombée, tir.
- La mène contre Le Papé se joue vraiment, avec le compte des points.
- À la fin : sa réplique, puis « Accueil ». On peut quitter à tout moment. Environ 3 minutes.
- L'ancien didacticiel en trois écrans est retiré.

## Les personnages

Les dessins de Flavio arrivent pendant la mission. Les écrans se construisent avec la silhouette provisoire ; une image qui arrive remplace la silhouette sans autre changement de code. Tant qu'une image manque, la silhouette reste.

**Trois emplacements seulement :**

1. De dos, en pied, en bas de l'écran de jeu : au repos, puis le lancer. Même place, même taille et même point d'ancrage (les pieds) que la silhouette actuelle.
2. De dos, en buste, sur la carte de figure (236 × 296 px) : annonce de la figure, fin contre l'ordinateur, fin entre amis. Le nom et le numéro sont écrits par le code sur le dos du polo, comme dans la maquette.
3. Le Papé de face, dans un médaillon rond : les leçons, la première ouverture, la fin du didacticiel.

**Cinq personnages pour la v1** : Le Marius, La Patronne, Le Minot, Le Papé, Le Maurice. Le Maurice est le visage du niveau Fada contre l'ordinateur et entre dans le tirage de la figure d'office.

**Le polo prend la couleur de l'équipe**, pour tous, Le Maurice compris (décision de Flavio, 17 décembre). Flavio dessine chaque image une seule fois, avec un polo uni d'une couleur repère qui n'apparaît nulle part ailleurs sur le personnage, sur fond transparent. Un script du dépôt (par exemple `outils/recolorer.js`) sort les trois fichiers, Ciel, Rouge et Sauge, aux couleurs d'équipe des maquettes.

- Le script traite chaque pixel selon sa part de couleur repère : un pixel de bord, mélangé au contour, reste mélangé. Pas de remplacement d'une couleur exacte, qui laisse un liseré.
- Il sort aussi une planche de contrôle par image, les trois couleurs côte à côte, que Flavio regarde avant que l'image entre dans le jeu.
- Le jeu ne recolore rien pendant une partie : il charge le bon fichier.
- Dans le plan : la liste exacte des images attendues par personnage (les poses du lancer comprises, calées sur l'animation actuelle), leurs noms de fichier et leur taille, pour que Flavio exporte une fois.

## Preuves

Volontairement légères. Par livraison :

| Ce qui doit être prouvé | Preuve |
| --- | --- |
| Les écrans ressemblent aux maquettes | une capture 390 × 844 de chaque écran de la livraison, à côté de sa maquette ; les écarts sont listés, pas mesurés au pixel |
| Les textes sont ceux des maquettes | le fichier des textes comparé à `textes-ecrans.md` |
| Le lancer n'a pas bougé | `tests/empreinte.js` : même sortie qu'avant la livraison ; les bancs passent |
| Ce qui se joue à plusieurs tient | livraisons 5 et 6 : deux clients, un passage complet (créer, rejoindre, changer d'équipe, jouer, pause, quitter et revenir, fin, revanche) ; les deux écrans disent la même chose à chaque étape |
| Une partie en cours survit | une partie commencée avant la livraison se charge et se termine |
| Sur le téléphone | l'essai de Flavio, dans Safari puis dans l'app |

À la dernière livraison : l'ancienne charte ne laisse aucune trace dans le code ni à l'écran, et un passage complet dans Chrome et dans Safari sur iPhone.

## À confirmer par Flavio

Proposé ici, pour ne pas bloquer ; rien de tout cela n'est décidé.

1. **Les trois mentions de « La tablée »**, dont le calcul restait à définir :
   - meilleur pointeur : le joueur dont les boules pointées (roulette, demi-portée, plombée) finissent en moyenne le plus près du cochonnet, avec au moins trois boules pointées ;
   - meilleur tireur : le joueur qui a chassé le plus de boules adverses au tir ; à égalité, celui qui a le moins tiré ;
   - plus belle boule : un carreau s'il y en a eu un, sinon la boule arrêtée le plus près du cochonnet de toute la partie ;
   - les bots n'en reçoivent pas, sauf si la partie ne compte qu'un humain.
2. **Le tirage des figures tant que cinq seulement sont dessinées.** La maquette annonce « Le Boucher », qui n'est pas dans les cinq. Proposé : la figure d'office est tirée parmi les figures dessinées, Le Papé excepté (il reste le professeur) ; au-delà de quatre joueurs, deux joueurs peuvent avoir la même figure, et le numéro et la couleur du polo les distinguent.
3. **Le Maurice** (déjà noté dans perimetre-v1.md) : parmi les bots, seul un Fada porte Le Maurice, et un joueur ne le reçoit pas d'office quand il l'affronte.
4. **Le terrain à lire au didacticiel** : les huit étapes n'en parlent pas. Proposé : rien dans la v1, on le découvre en jouant.

## Hors de cette mission

- Le compte Apple ou Google, la liste d'amis, l'écran d'ouverture à trois entrées (cadrage-compte-invite.md) : avec les stores.
- Les notifications, la boutique, la monnaie, les coupes, le multijoueur classé.
- L'enveloppe iOS et l'envoi sur TestFlight, l'icône de l'app : chantier à part (perimetre-v1.md).
- Les corrections de l'audit de l'interface (planche G).
