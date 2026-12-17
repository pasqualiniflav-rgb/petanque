# 🎯 Pétanque en ligne — Backlog complet

*Effort : S = une session de travail · M = plusieurs sessions · L = chantier. Chaque version se termine par une partie test à 9.*

---

## ✅ v1 — Livré

Jeu à 9 joueurs (3 équipes) sans compte, hébergé sur GitHub Pages, synchro temps réel Firebase (SSE, top départ commun 0,6 s). Règles : cochonnet lancé par le premier joueur (min 6 m), 1-3 boules/joueur avec équilibrage des équipes inégales, pointé/tir différenciés (carreau), boule morte au fond, glitch des côtés conservé. Deux terrains au choix de l'hôte : Classique et Long 10 m (caméra + mini-carte). Difficulté : direction seule, réglages remélangés, valeurs masquées, timer 15 s puis lancer automatique. HUD : boules restantes, point en direct, replay du dernier coup. Ambiance : bleu ciel/jaune pastis, cigales (mp3 ou synthèse) + musique superposée dès l'accueil, son au premier geste. La tournée : offre après mène gagnée, ivresse progressive (écran + geste + son), tournée surprise à 3 mènes d'affilée, la Fanny.

---

## 🤖 v1.5 — Le bot & consolidation

| # | Item | Détail | Effort | Dépend de |
|---|------|--------|--------|-----------|
| G1 | **Marche graphique 1** 🎨 | ~~Décor de place de village, design du sable (traces persistantes, impacts de tir, grain, lumière chaude), boules métalliques à reflets, ombres~~ ✅ Fait — reste à déposer une vraie photo `decor.jpg` (panoramique ~5:1) si on en veut une. Marches 2 (pseudo-3D) et 3 (three.js) en réserve selon les tests | M | — |
| 1 | **Fichiers audio** | ~~Déposer `cigales.mp3` et `musique.mp3` à la racine du dépôt~~ ✅ Fait | S | Flavio |
| 2 | **Bot : cerveau** | ~~Le bot simule des lancers candidats avec la vraie physique et choisit le meilleur, bruité selon son niveau~~ ✅ Fait | M | — |
| 3 | **Bot : niveaux** | ~~3 difficultés~~ ✅ Fait : *Fanny* / *Pointeur* / *Fada*, du très maladroit au chirurgical | S | 2 |
| 4 | **Bot : au salon** | ~~L'hôte ajoute un bot dans n'importe quelle équipe ; jouable 100 % solo~~ ✅ Fait (les équipes de bots offrent même leur tournée) | S | 2 |
| 5 | **Bot remplaçant** | ~~Après 3 timeouts consécutifs d'un joueur, proposition de le remplacer par un bot~~ ✅ Fait (il garde son nom et ses boules, et reprend la main quand il revient) | S | 2 |
| 6 | **Écran d'aide** | ~~Règles + commandes en une page (les nouveaux arrivent sans rien connaître)~~ ✅ Fait — bouton « ? » présent sur les trois écrans | S | — |
| 7 | **Reprise de partie** | ~~Rejoindre en cours de partie proprement~~ ✅ Fait : on entre dans une équipe engagée et on reçoit ses boules à la mène suivante ; spectateur seulement si toutes les places sont prises | M | — |
| 8 | **QA multi-supports** | ~~Passe complète PC + mobiles, corrections~~ ✅ Fermé par le sprint mobile ci-dessous (retours de la partie test, 14 points traités) | M | — |

## 📱 Sprint mobile — retours de la partie test *(item 8)*

| # | Item | Détail | État |
|---|------|--------|------|
| A1 | **Synchro** | ~~Sauts/coupures entre un lancer, son affichage et le tour suivant~~ ✅ Corrigé — le rafraîchissement de fin de rejeu se croyait encore en animation et ne faisait rien (attente du sondage, 0-4 s) ; résultat officiel désormais en ~30 ms, tapis figé le temps qu'il arrive, pause de 3 s sur le tapis final en fin de mène, chronomètre local (plus de dérive d'horloge entre téléphones) | ✅ |
| B2 | **Lancer au doigt** | ~~Glisser-relâcher sur le terrain : direction + force, flèche de visée ; curseurs gardés en option~~ ✅ Fronde : on touche, on tire vers l'arrière, on relâche ; flèche + jauge de force ; « Préférer les curseurs » retenu sur l'appareil | ✅ |
| B3 | **Mise en page mobile** | ~~Zéro scroll, terrain agrandi, zones tactiles ≥ 44 px~~ ✅ Mesuré à 375×812 et 360×640 : aucun défilement, tous les boutons ≥ 44 px ; bandeau de résultat, indication du geste et messages dessinés dans le canvas, une seule rangée de commandes | ✅ |
| B4 | **Scoreboard de stade** | ~~Panneau d'affichage compact façon fronton de boulodrome~~ ✅ Fond sombre, chiffres lumineux, une colonne par équipe (score, ●, 🍹, qui tient le point), ligne de jeu avec mène, joueur au tour, chronomètre et outils | ✅ |
| B5 | **Boutons** | ~~Suppression d'Actualiser, ↺ pour revoir, ⌂ retour accueil~~ ✅ Outils regroupés dans le fronton : ↺ (quand un coup est à revoir), 🦗, 🎵, ?, ⌂ ; ⌂ aussi au salon | ✅ |
| C6 | **Sons** | ~~Plus de démarrage automatique : 🦗 et 🎵 seuls déclencheurs~~ ✅ | ✅ |
| C7 | **Chronomètre** | ~~15 → 20 s~~ ✅ (24 s de grâce avant qu'un autre appareil ne lance pour un absent) | ✅ |
| C8 | **Tournée** | ~~Popin bloquante pour l'équipe gagnante, expiration 20 s → Passer~~ ✅ La mène suivante attend le choix (joueurs, bots et chrono bloqués) ; l'hôte passe à 20 s ; testé : choix, Passer, expiration | ✅ |
| C9 | **Ivresse** | ~~Plus d'aléa sur le geste ; effets visuels et sonores conservés~~ ✅ Tangage, flou, vision double et son ralenti gardés ; la main ne tremble plus | ✅ |
| C10 | **Mode sans tournée** | ~~Option de l'hôte, préfigure la version tous publics~~ ✅ Réglage « Tournées de pastis : Avec / Sans » au salon ; sans : ni popin, ni verre surprise, ni ivresse | ✅ |
| C11 | **Accès** | ~~🎲 prénom provençal, code auto, « Partager le lien » (?partie=CODE)~~ ✅ Web Share, sinon presse-papiers, sinon lien affiché ; le lien pré-remplit le code | ✅ |
| D12 | **Pointé avec portée** | ~~La boule vole 40-60 % puis roule ; recalibrage des deux terrains, tests numériques~~ ✅ 50 % en vol (elle passe par-dessus les autres), portées conservées à ±1,3 % ; banc `tests/portees.js` documenté dans BUILD.md | ✅ |
| D13 | **Cochonnet** | ~~Calibration propre, un peu plus vif que les boules~~ ✅ 40 % en vol, +10 % de portée à force égale (constantes volCoch / cochVif par terrain, couvertes par le banc) | ✅ |
| D14 | **Fin de partie** | ~~Bonus : confettis, cochonnet doré, rappel de la Fanny~~ ✅ Confettis aux couleurs des équipes, cochonnet d'or, tampon FANNY ! et sa phrase (variante sobre en mode sans tournée) | ✅ |

## 🎨 Sprint polish — direction artistique (DESIGN.md)

| # | Item | État |
|---|------|------|
| A1 | Polices Alfa Slab One + Oswald auto-hébergées (`/fonts`, woff2, @font-face, sans CDN) | ✅ |
| A2 | Set d'icônes SVG inline trait 2 px (haut-parleur, note, aide, maison, rejouer, dé, partage, robot, verre, engrenage, croix, horloge) ; plus aucun émoji dans l'interface | ✅ |
| B3 | Fronton façon boulodrome : cadre bleu nuit émaillé, chiffres Oswald lumineux, compteur central « MÈNE N » + chrono, boules et verres en icônes | ✅ |
| B4 | Terrain pleine largeur sous cadre bois, décor de village conservé tel quel | ✅ |
| B5 | Bandeaux « ardoise » opaques collés en haut/bas du terrain ; rappels de geste effacés après les deux premiers lancers | ✅ |
| B6 | Boutons POINTER/TIRER imprimés, rangée d'icônes normalisée (maison, rejouer) | ✅ |
| B7 | Visée = direction seule (pleine / pointillée), boule tirée grossie + ombre détachée + traînée ; carreau resserré sur le classique (`muTir` 0,88 → 0,76 : 60 → 35 px de geste, banc `tests/carreau.js`) | ✅ |
| C8 | Accueil : enseigne « PÉTANQUE ! », accroche, plaque émaillée, « Nom de joueur », rien sous les icônes | ✅ |
| C9 | Salon : plaques et boutons à la charte, note d'équilibrage sous « Boules par joueur », bots en une ligne, puces avec robot SVG | ✅ |
| C10 | Pop-in tournée : plaque à double liseré, verre dessiné, « PASSER · N » | ✅ |
| C11 | Victoire : plaque crème contrastée, trophée dessiné, confettis conservés | ✅ |

## 🔧 Sprint retouches — retours de partie après le polish

| # | Item | État |
|---|------|------|
| A1 | Bot à qui on passe la main : reproduit à deux navigateurs (hôte parti → chrono à 0, rien ne se passe). Règle commune `doitJouerPourLeBot` : l'hôte, sinon n'importe quel client après 3 s de grâce, premier écrit gagne ; garde `enCours` contre les doubles lancers ; hôte remplacé joue pour son propre bot ; même grâce pour les tournées. `tests/bots.js` | ✅ |
| B2 | Fronton compact planté en haut du terrain, terrain bord à bord sur toute la hauteur, toutes les infos conservées | ✅ |
| B3 | Bords flous (dégradé) des côtés du terrain supprimés | ✅ |
| B4 | Panneau des curseurs compacté (étiquettes en ligne, une rangée par curseur) | ✅ |
| B5 | Plus aucun texte sur le sable : messages et résultat dans une ardoise au-dessus du terrain, rappels de geste supprimés | ✅ |
| B6 | Visée : courte ligne pointillée à faible opacité qui s'estompe pendant le glissé | ✅ |
| C7 | Polices diagnostiquées « error » (chemins de `polices.css` résolus en `/fonts/fonts/`) : `@font-face` désormais inlinés dans `index.html`, chargement vérifié (`document.fonts.check`) | ✅ |
| C8 | Alternatives Passion One / Fraunces : non préparées, la règle ne s'applique qu'une fois les vraies polices vues | ⏸️ |
| C9 | Plus de « La Pétanque » : l'aide s'intitule « PÉTANQUE ! — LES RÈGLES EN DEUX MINUTES » | ✅ |
| D10 | Salon : phrase sous le niveau des bots supprimée | ✅ |
| D11 | Accueil : accroche « 9 JOUEURS · 13 POINTS · 1 LIEN » | ✅ |

## 📐 Sprint affinage mobile — retours après re-test

| # | Item | État |
|---|------|------|
| A1 | Fronton sur une seule rangée (52 px) en surimpression : « ● CIEL 01 ●2 \| MÈNE 4 ⏱19 À TOI \| ROUGE 03 ●3 ● », chiffres lumineux conservés | ✅ |
| B2 | Sable sur toute la largeur du canvas, bandes hors-jeu visibles (côtés 28 px, fond 28 px, arrière 8 px), plus de remplissage flou | ✅ |
| B3 | Boules sorties : marquées mortes mais gardent leur vitesse, roulent sans collision jusqu'à la planche, restent grisées (55 %) et enregistrées `dead:true`, exclues du score et des tours. `tests/mortes.js` ; vérifié à deux navigateurs : position enregistrée = recalcul node au bit près | ✅ |
| C4 | Curseurs : poignées de 28 px, étiquette et curseur en ligne, LANCER pleine largeur, bloc ≤ 160 px | ✅ |
| D5 | Messages de fin de mène supprimés | ✅ |
| D6 | Cri du Sud quand l'équipe qui tient le point change (premier point compris), rotation sur compteur, pas sur le lancer qui termine la mène | ✅ |
| D7 | Cri en plaque en position absolue, 2,5 s ; plus aucun élément de flux ajouté ou retiré autour du terrain (ardoise, plaques d'info et cri en surimpression, bloc de commandes à hauteur fixe) — cadre mesuré identique avant/pendant/après | ✅ |
| — | Au passage : numéro de version `rev` rendu monotone (`max(Date.now(), rev + 1)`) — deux téléphones aux horloges décalées pouvaient s'ignorer mutuellement leurs états | ✅ |

## 🎯 Sprint pétanque vraie — sensations de jeu

| # | Item | État |
|---|------|------|
| A1 | Vitesses accélérées à portées conservées : ×2,2 sur le classique (son roulé s'éteint lentement, il fallait ça pour ~2 s), ×1,7 sur le long ; `mu/(1−mu)` divisé d'autant (le frottement s'applique dès la frame d'atterrissage) ; sous-pas 2 et 12 (< 11 px). `tests/vitesse.js` : portées ≤ 1,96 % de la référence figée, pointés 2,1–2,35 s | ✅ |
| A2 | Chocs mats : restitution tir 0,9 → 0,6 (la frappante garde 20 % vers l'avant, la frappée part avec 80 %), roulé 0,45 → 0,3 ; dérapage plus mordant (`skidMu` 0,80 / 0,78). Carreau toujours possible (39 px de geste sur le classique, la frappante meurt à 16 px de l'impact). Déterminisme à deux navigateurs : recalcul hors navigateur identique au bit près | ✅ |
| B3 | Largeur interne du canvas adaptée au ratio de la boîte (ResizeObserver, 396–640 px), sable sur toute la largeur, lignes centrées et inchangées, coordonnées physiques intouchées. Mesuré en 360×640 : 0 px de côté | ✅ |
| C4 | Cris du Sud à partir de la 3ᵉ boule de la mène | ✅ |
| C5 | Pointer / Tirer toujours visibles, grisés hors tour | ✅ |
| C6 | Lancer seul : un bot Pointeur complète une équipe vide, bandeau « Marius complète Équipe rouge » | ✅ |
| C7 | Mini-didacticiel en 3 étapes illustrées à la première partie sur l'appareil, revoyable depuis l'aide | ✅ |
| D8 | Backlog v2 : page d'accueil hub | ✅ |
| — | Au passage : un joueur qui rejoint pendant un lancer n'est plus effacé par le commit (fusion des joueurs avant l'écriture) | ✅ |

## 🧭 Sprint cohérence — retours de partie

| # | Item | État |
|---|------|------|
| A1 | Une boule qui touche une ligne de côté est morte, comme au fond : elle garde sa vitesse, roule hors des lignes sans collision, reste grisée. `tests/mortes.js` (frôler la ligne = morte, 2 px avant = vivante) ; déterminisme vérifié à deux navigateurs | ✅ |
| B2 | Ivresse : moments de clarté — le flou/tangage oscille entre net et trouble, fenêtres de netteté de 54 % du cycle au niveau 1 à 3 % au niveau 6, cycle qui s'allonge. CSS seulement | ✅ |
| B3 | Annonce de tournée reçue dans le même bandeau que les cris du Sud, plus d'écran sombre ; pop-in de choix conforme à la maquette (elle paraissait en serif tant que les polices ne chargeaient pas) | ✅ |
| B4 | Victoire : plaque émaillée centrée verticalement, typo de la charte | ✅ |
| C6 | Marge de sécurité en bas (24 px + `env(safe-area-inset-bottom)`, `viewport-fit=cover`) ; bouton plein écran (SVG) là où l'API existe (Android, bureau) | ✅ |
| C7 | Accueil : « CRÉER UNE PARTIE » (code tiré, entrée directe) et « REJOINDRE AVEC UN CODE » ; un lien `?partie=CODE` affiche « REJOINDRE LA PARTIE CODE » | ✅ |
| C8 | Partage : `navigator.share` (feuille native), sinon presse-papier + bandeau « Lien copié ! » | ✅ |

## 🪵 Mission scoreboard — le panneau de bois à rails *(arbitrage rendu)*

| # | Item | État |
|---|------|------|
| 1 | Plaque de bois gravée à rails 0-13 (valeurs de `maquette-scoreboard.html` : bois veiné, bordure #7a5a35, patine, chiffres gravés #4a2f16 + rehaut) ; le score est la position du jeton, pastille pleine à la couleur de l'équipe ; 3 rails à 3 équipes | ✅ |
| 2 | Plantée : deux poteaux derrière la plaque jusqu'au sable, ombre portée au sol (offsets de la maquette) | ✅ |
| 3 | Bandeau bas en miroir strict (flancs `flex: 1`) : pastille · boules · verre — « MÈNE N · cadran · secondes · NOM » — verre · boules · pastille ; tout gravé sauf pastilles, liquide des verres et le nom du joueur au tour, teinté à sa couleur (unique indicateur du tour) | ✅ |
| 4 | Chrono : cadran SVG, rouge garance + pulsation douce sous 5 s | ✅ |
| 5 | Le jeton glisse le long de son rail (transition CSS 0,6 s) ; cases de largeur égale pour que le jeton tombe exactement sur son chiffre | ✅ |
| 6 | Plaque de 90 px (84 + bordures), hors poteaux ; à 3 équipes : 3 rails, bandeau en 3 groupes, micro-ligne « MÈNE · chrono · NOM » sous la plaque | ✅ |
| 7 | Testé : classique et long, 390 px, partie à 3 équipes, changement de score vu en direct chez l'hôte (35 → 82 px) et chez l'invitée au premier plan (112 → 136 px) | ✅ |

| — | Au passage : les cris du Sud et les annonces de tournée ne s'effaçaient plus dès qu'une écriture survenait dans les 2,5 s (le nettoyage de l'effet annulait leur minuteur) — un cri d'une partie pouvait survivre jusque dans la suivante. Minuteur porté par un ref, cri effacé en quittant ; mesuré : 2,4 s de vie malgré 22 rafraîchissements | ✅ |

| 8 | Retouches : l'équipe ocre devient **sauge** (`#7f9f78`, nom gravé `#4b6a44`, charte mise à jour) ; la plaque est plantée sur le sable qui déborde au-dessus des lignes, sous le sol de la place — façades et platanes restent visibles au-dessus (bande de sable vue élargie à 64 unités, rendu seul : la planche des boules mortes ne bouge pas) | ✅ |

L'item « scoreboard » (B4 du sprint mobile, B3 polish, A1 affinage) est **fermé** par cette plaque.

## 🧽 Sprint finitions — retours + captures

| # | Item | État |
|---|------|------|
| A1 | Règle d'or du tir : portée asservie à la carte du pointé (forme fermée déduite des constantes + ajustement par terrain). `tests/tir.js` : écart pointé/tir ≤ 2 % aux forces 25/50/75 sur les deux terrains | ✅ |
| A2 | Atterrissage à vide : glisse puis roulé après la chute, 80-84 px classique / 189-219 px long (muTir adouci) ; dérapage post-impact agressif conservé et appliqué à toute boule tirée après un choc — carreau plein fer sec (frappante à 7-10 px). Déterminisme : tir réel joué à deux navigateurs, recalcul hors navigateur identique au bit près | ✅ |
| B3 | Plaque de 76 px remontée dans la bande de décor (elle mord sur les façades) ; le terrain ne bouge pas, ligne du haut visible, plaque au-dessus de la ligne du fond (87 px contre 124) — aucune boule dessous | ✅ |
| B4 | Poteaux raccourcis, à 28 % / 72 % de la plaque, pieds 6 px au-dessus de la ligne du fond — jamais dans l'aire de jeu | ✅ |
| B5 | Sauge officiel, cohérent partout ; liseré `#4a2f16` de 1,5 px sur toutes les pastilles et jetons ; DESIGN.md mis à jour | ✅ |
| B6 | Parité terrain long : même plaque plantée, mini-carte dessous ; letterbox résolu sur les deux terrains (fenêtre descendue à 340 sur téléphone étroit : canvas 352×640, 0 px de côté) — captures des deux terrains à 390 px | ✅ |
| C7 | POINTER / TIRER à 44 px, padding resserré, même rangée que l'engrenage ; bloc de commandes 46 px | ✅ |
| C8 | Accueil : « JUSQU'À 9 JOUEURS » | ✅ |
| C9 | Salon : « Cris du Sud » Avec/Sans, actifs par défaut ; Sans coupe les cris de prise de point | ✅ |
| C10 | Messages legacy sur fond noir translucide : aucun ne subsistait (vérifié) ; messages passagers en ardoise opaque de la charte | ✅ |

## 🔩 Sprint retouches II — tir, bande fixe, interface

| # | Item | État |
|---|------|------|
| A1 | Tir à vide (3e récidive) : **instrumenté avant correction**. La distance était bonne (74 px classique, 183 long) mais la glisse durait 0,33 s / 0,42 s contre 2,3 s pour un pointé — c'était la durée, pas la distance. Cause : `corpsLance` posait `mu: muTir` dès la création et `stepPhysics` faisait `b.mu \|\| muRoll`, sans transition — une boule tirée n'atteignait jamais le roulement du terrain ; et `muTir` valait 0,8, **exactement `skidMu`** : la constante du carreau freinait aussi les boules qui ne frappent rien | ✅ |
| A2 | Trois régimes distincts : `muChute` (morsure à l'atterrissage, valeur inchangée), `muRoll` (roulé sous `vRoule`), `skidMu` (dérapage posé par un choc, sans sortie en roulé — le carreau reste sec). `airTir` s'ajuste à la nouvelle glisse : la règle d'or tient. Mesuré : 89 px en 0,77 s (classique), 206 px en 0,67 s (long). Déterminisme vérifié à deux navigateurs, recalcul hors navigateur identique au bit près (115 images) | ✅ |
| B2 | Poteaux allongés (~32 px visibles), épaissis à 10 px, bois foncé contrasté | ✅ |
| B3 | Ombre de la plaque : dure et courte, plus de halo radial diffus | ✅ |
| C4 | Visée depuis le cercle : pendant toute la phase de visée la caméra s'ancre sur le cercle de lancer (`aim` couvre désormais la phase entière, pas seulement le glissé) ; dès le relâcher elle suit la boule. Mini-carte inchangée | ✅ |
| C5 | Bande fixe : la bande de décor passe de 84 à 112 unités et reçoit un tablier de sable hors-jeu où se plantent les poteaux — le sol ne défile plus jamais sous le panneau. Village descendu pour rester visible sous la plaque | ✅ |
| C5b | Alignement DOM/canvas : `echelleVue` ignorait le letterbox d'`object-fit`, les pieds pouvaient tomber dans le terrain selon la géométrie. Remplacé par la même échelle et le même décalage que le geste (`vueBoite`) | ✅ |
| D6 | POINTER / TIRER : 44 px dans une rangée de 52 px, police 15 px, gap 6, sans padding vertical (cotes de maquette-jeu.html) | ✅ |
| D7 | Barre d'icônes stable : « Revoir » toujours présent, grisé quand indisponible (#ddd6c1 / #8a8f96) ; boutons à 38 px | ✅ |
| D8 | Phase cochonnet : un unique bouton jaune « LANCER LE COCHONNET », engrenage conservé à droite ; retour à la paire dès la première boule | ✅ |
| D9 | Toast noir supprimé du code : `ardoiseFlottante` (posée à `top: 62`, donc **en plein sur la plaque**) et la pastille sombre arrondie `ardoise` remplacées par le bandeau de charte — bande opaque pleine largeur collée au bas du terrain | ✅ |

## 🪟 Sprint retouches II bis — maquettes remplacées, cotes au pixel

Maquettes `maquette-jeu.html` et `maquette-terrain-long.html` remplacées par Flavio (commit `e42b060`) : elles font foi, cote par cote.

| # | Item | État |
|---|------|------|
| A1 | Tir à vide (4e passage) : **ré-instrumenté avant toute correction**, par deux mesures indépendantes. Verdict : aucune ligne n'écrasait la vitesse, et le frottement du carreau n'était PAS appliqué à l'atterrissage — le code était déjà conforme à la lettre du point 1, et la cible en pixels déjà tenue. Le vrai défaut était la **durée** : 84 % de la glisse se faisait dans le premier quart de seconde, puis la boule se figeait | ✅ |
| A2 | Correction : le frottement d'atterrissage devient une **morsure unique** (`amorti`), appliquée à l'image où la boule touche terre ; ensuite elle roule comme un pointé (`muRoll`). `muChute` et `vRoule` disparaissent — un seul régime au sol, plus le dérapage `skidMu` posé par un choc, qui colle jusqu'à l'arrêt. `airTir` se règle sur la nouvelle glisse : la règle d'or tient (écart max 2,6 %). Mesuré : **75 px en 1,32 s dont 0,52 s visibles** (classique, contre 0,22 s) et **177 px en 1,22 s dont 0,82 s** (long, contre 0,32 s) | ✅ |
| A3 | Contrepartie assumée et chiffrée : la fenêtre de carreau se resserre (classique 30,5 → 21,5 unités de force, long 9,5 → 7,5) et la boule frappée part moins loin sur le grand terrain (332 → 94 px). Une seule constante par terrain la règle : `amorti` | ✅ |
| B2 | Bande fixe 118 px, plaque 68 px, rails 16 px à 5 et 25, pastilles 14 px, poteaux 10 × 34 px de bois foncé, centrés à 28 % et 72 % de la largeur — mesurés dans le DOM à 0,2 px près, à 390 et à 360 | ✅ |
| B3 | Les « deux longues barres claires » : c'étaient les ombres des pieds, larges de **84 px au lieu de 34**, posées sur un dégradé sombre qui les faisait lire en clair. Ramenées à 34 × 5 px sous chaque pied. Supprimés avec elles : le fondu sombre au bas de la bande et l'ombre portée des platanes en haut du terrain — sous les poteaux, plus rien d'autre n'est dessiné | ✅ |
| C4 | Le repère de direction **part du cercle de lancer** (dessiné en coordonnées monde, pointillé 6/6 sur 64 px) et reste visible pendant toute la visée, au doigt comme aux curseurs. Mini-carte aux cotes de la maquette (46 × 336), avec la zone du cochonnet et le cadre de vue | ✅ |
| C5 | **La bande fixe a son propre canvas**, en pixels CSS 1:1, hors du canvas du terrain. Plus de parallaxe, plus de calcul de letterbox, plus de DOM qui court après une ligne du canvas : les cotes des maquettes s'appliquent littéralement | ✅ |
| D6 | POINTER / TIRER / engrenage : 38 px visuels dans une rangée de 44 px, typo 14 px, ombre dure 2 px, zone de tap ramenée à 46 px par débord invisible (`::after`, `inset:-6px 0` — la bordure de 2 px mange 2 px du débord) | ✅ |
| D7 | Barre d'icônes : 46 px de haut, fond `#27607e`, icônes 34 px, tap 46 px. « Revoir » toujours présent, grisé (`#ddd6c1` / `#8a8f96`, opacité .75) | ✅ |
| D8 | Bouton unique « LANCER LE COCHONNET » — et il **fonctionne enfin au doigt** : il lançait dans le vide hors mode curseurs | ✅ |
| D9 | Le composant legacy était `styles.ardoise` : une bande quasi noire posée **dans le flux**, hors terrain. Supprimée, ses quatre usages passent en plaque émaillée (`motInfo`). Sur le terrain il ne reste qu'un seul bandeau ardoise, en surimpression, désormais collé **en haut** sous la bande fixe | ✅ |
| D10 | Budget vertical exact : 46 + 118 + terrain + 44 = 844 à 390 px, et 740 à 360 px. Padding et gouttières de la colonne supprimés, bordures bois du terrain retirées (10 px rendus) | ✅ |

### Restes signalés, non corrigés (hors autorisation de ce sprint)

- **La planche hors-jeu coupe la vitesse à zéro** (`stepPhysics`, butée des boules mortes) : un tir qui franchit la ligne du fond encore rapide s'arrête d'un coup, mesuré à 297 px/s sur le grand terrain à force 100. C'est un vrai « plantage net », mais il est hors du frottement d'atterrissage, seul point autorisé à bouger.
- **Un frôlement pose `skidMu`** comme un carreau plein fer : à 21 px du centre la glisse tombe de moitié, en falaise.
- **La boucle de rendu cadence la physique sur l'écran** : à 120 Hz la simulation va deux fois plus vite. Le déterminisme tient (même nombre de pas), mais pas la sensation.
- **Le grand terrain ne montre que ~53 % de sa largeur** : les lignes de côté sortent du cadre, alors que la maquette les montre.
- **Blocage au cochonnet** reproduit sur le build commité : `enCours` reste vrai et avale le lancer en silence pendant 8 s.

## 🧹 Lot 0 — avant le parcours figure *(mission-parcours-figure.md)*

| # | Item | État |
|---|------|------|
| 0.1 | **Toast noir, 2ᵉ chasse — le composant, pas la chaîne.** Le coupable était `styles.ardoiseBandeau` (fond `ARDOISE` `#2e2a24`, quasi noir), alimenté par `texteArdoise` et déclenché entre autres par l'étiquette « Replay du dernier coup… ». Supprimés : le style, la constante `ARDOISE`, et l'étiquette — qui servait aussi de drapeau « ce rejeu ne recreuse pas le terrain », remplacée par un booléen `revoir`. Les messages passent en plaque émaillée (`motTerrain`), en surimpression, sans prendre un pixel au terrain. Preuve : les deux greps rendent 0 sur `App.jsx` **et** sur `app.js` | ✅ |
| 0.2 | **Compteur à rails rétréci et descendu.** Mesuré à 390 px : la plaque passe de 74 à 60 px et descend de 8 à 40 px du haut de la bande ; le décor visible au-dessus passe de **8 à 40 px** (×5), le sol de la place se voit sur 30 px derrière elle. Bande 118 → 130 px, terrain 636 → 624 px (−12). Rails 16 → 15 px, jeton 14 → 13 px. **Les crans 1-13 ne bougent pas** : corps de 10 px et 24,57 px par cran, identiques avant et après — la lisibilité n'a pas été rognée. Le décor se cale désormais sur sa ligne de sol et non sur la hauteur de bande, donc le village tient entier au-dessus de la plaque | ✅ |
| 0.3 | Pause et reprise | ⏸ **en attente de validation** — proposition d'accrochage remise à Flavio avant toute ligne de code |

Vérifié à 390 × 844 et à 360 × 740, sur les deux terrains. Physique non touchée : six bancs au vert.

## 🧰 Lot 0 bis — réglages de partie et finitions *(mission révision 4)*

| # | Item | État |
|---|------|------|
| B.1 | **Points pour gagner** : 5, 9 ou 13, 13 par défaut. `TARGET` en dur remplacé par `cibleDe(st)`, la victoire s'y réfère, et **le rail ne va plus toujours à 13** : il compte de 0 au nombre choisi. Vérifié en partie : victoire déclenchée à 5 | ✅ |
| B.2 | **Défauts de l'écran de création** conformes au tableau de la mission : 3 boules, 13 points, bots Pointeur, sans tournée, sans cris, terrain classique. Mesuré au chargement | ✅ |
| B.3 | **Panneau de réglages repliable, fermé à l'arrivée.** En-tête de 44 px et résumé d'une ligne quand il est fermé, pour lancer une partie sans jamais l'ouvrir | ✅ |
| B.4 | **« Revoir le coup » à l'écran de fin** : il était actif et inerte. Cause trouvée : le canvas du terrain n'est pas monté sur l'écran de fin, donc `lancerAnimationReplay` sortait immédiatement. Grisé, même règle que la barre d'icônes (`#ddd6c1` / `#8a8f96`, opacité .75) | ✅ |
| B.5 | **Le rectangle blanc des terrains 10 m identifié** : c'est bien la mini-carte. Trois causes cumulées — un fond `#cdb98f` posé sur du sable `#d8c49a`, soit 11 unités d'écart par canal ; des pastilles de 2,5 px ; et en début de mène **un seul point à afficher**. Réparée plutôt que supprimée : plaquette de bois de la charte, liseré brun brûlé sur les boules, cochonnet en jaune pastis, cercle de lancer marqué, cadre de vue crème **borné à la plaquette** (il débordait dès que la caméra butait sur un bord) | ✅ |
| B.6 | **Compteur replié en jeu, plaque complète en surimpression.** Bandeau de 28 px à deux équipes, 44 px à trois, un seul composant pour les deux déclencheurs — fin de mène (2 s, le jeton grimpe) et clic sur le bandeau (reste ouvert). Bande fixe 130 → 104 px, **terrain 624 → 650 px (+26)**. La plaque ne pousse pas le terrain : cercle de lancer mesuré identique, écart 0,00 px. Zone de tap du bandeau mesurée à 44 px | ✅ |
| B.7 | Pause et reprise partagées | ⏸ **en attente de validation** |

Ordre d'affichage des équipes : **ciel, rouge, sauge**, fixé par `TEAMS` et filtré par `activeTeams`. Couleur de la sauge dans le jeu : **`#7f9f78`**, et non le `#6d9a4e` de la maquette.

Vérifié à 390 × 844 et 360 × 740, à deux et à trois équipes, sur les deux terrains. Physique non touchée : six bancs au vert.

## ⏱ Lot 0 préalable — l'horloge du tour s'ancre sur le tour

Défaut trouvé en concevant la pause : l'horloge du tour était ré-ancrée à **chaque changement de `rev`**, et `saveGame` incrémente `rev` à chaque écriture. Un joueur qui rejoignait, une tournée choisie ou un réglage modifié **rendaient vingt secondes pleines** au joueur en train de viser. La pause, deux écritures de plus, l'aurait rendu truquable à volonté.

Corrigé par une clé d'identité du tour, `cleDuTour(st, turnId)` : mène, joueur au tour, nombre de boules posées, cochonnet posé ou non. Elle ignore `rev`.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Une écriture qui ne joue rien ne rallonge pas le chrono | `tests/chrono.js`, clé comparée | `rev` seul modifié : clé inchangée ✅ |
| Un joueur qui rejoint en pleine partie | idem | clé inchangée ✅ |
| Une tournée proposée, des réglages changés | idem | clé inchangée ✅ |
| Le tour qui change fait bien repartir l'horloge | idem | boule jouée, mène suivante, cochonnet posé, partie finie : clé changée ✅ |
| Le joueur au tour entre dans la clé | idem, à nombre de boules identique | `p2` vs `p1` : clé changée ✅ |
| En vrai, à deux navigateurs | Panisse rejoint en pleine visée, chrono relevé toutes les 0,5 s | 7 6 6 5 5 **· arrivée ·** 4 4 3 3 2 2 1 1 — aucune remontée ✅ |

La seule remontée observée est à +7,5 s : le chronomètre est arrivé à zéro et la boule est partie toute seule, c'est-à-dire un vrai tour suivant.

## ⏸ Lot 0 bis — la pause partagée

Elle entre dans l'état de partie — geler sa propre horloge ne gèle que son écran — **mais sans horodatage** : chaque appareil la mesure à sa propre horloge, exactement comme il mesure le tour. Aucune comparaison d'horloges entre téléphones. À la reprise, chacun avance son origine de tour de la durée qu'il a lui-même vue passer.

Deux décisions de Flavio appliquées : expiration à **2 minutes**, décompte visible à **30 s** ; et polarité **inversée** — la pause est permise uniquement si `privee === true`, donc un marqueur oublié l'interdit.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Jamais de pause hors partie privée | `tests/pause.js` | `privee: false` refusée, **marqueur absent refusée**, marqueur mal typé refusé ✅ |
| Seul le joueur dont c'est le tour | idem, et l'écriture elle-même est gardée | refusée pour l'autre joueur, et `poserPause` n'écrit pas ✅ |
| Aucun horodatage dans l'état partagé | inspection de l'objet écrit | `{ par, tour }` seulement, aucune valeur d'horloge ✅ |
| Reprise réservée à celui qui a mis en pause | `tests/pause.js` | un autre joueur ne peut pas reprendre ✅ |
| Pause et reprise ne touchent ni score ni mène | idem | état identique avant/après ✅ |
| La pause ne s'affiche pas en version navigateur | relevé des boutons, sans le drapeau app | bouton absent ✅ |
| ... et s'affiche dans l'app | drapeau posé, relevé des boutons | bouton présent, pour le joueur au tour ✅ |
| Le chrono se fige | relevé à la seconde | avant 6 5 4 · **pause 3 3 3 3 3 3** ✅ |
| ... et repart où il s'était arrêté | relevé après reprise | reprise à 3, puis 1 — pas de retour à 20 ✅ |
| La pause expire et bascule sur un bot | pause réelle chronométrée, puis état Firebase relu | décompte à 95 s : 24 19 14 9 4, levée à 120 s ; `bot: true, remplace: true`, nom et 3 boules conservés ✅ |

Le joueur remplacé récupère sa place par le chemin déjà en place — « JE REPRENDS » s'affiche, et rejoindre par son prénom le dé-robotise.

## 🧑‍🌾 Lot 1 — les neuf figures et le numéro unique

Tracés repris de `docs/maquette-choix-figure.html`, qui fait foi. Seule la couleur du torse est rendue variable : c'est le polo. Nouveau fichier `figures.jsx`.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Neuf figures sélectionnables | `tests/figures.js` + capture de la galerie | 9 déclarées, 9 tracés tous différents ✅ |
| Chacune identifiable à sa silhouette | capture des neuf à **30 px de haut**, taille réelle en jeu | chignon, casquette d'uniforme, chapeau de paille, calot, bandeau : lisibles ✅ |
| Numéro unique dans la partie | 9 joueurs entrent | numéros 1 à 9, tous distincts ✅ |
| Un changement vers un numéro pris est refusé | `numeroDisponible` | refusé, et hors de 1-9 refusé aussi ✅ |
| Même équipe + même figure = couvre-chefs différents | 2ᵉ puis 3ᵉ joueur | béret → casquette → paille, trois chefs distincts, avec message au joueur ✅ |
| Aucune mémorisation navigateur de la figure | grep sur la source **et** le build | seuls `petanque.tuto` et `petanque.curseurs` existent ; aucun stockage ne touche à la figure ✅ |
| Les bots suivent la même règle | `tests/figures.js` | figure et numéro attribués, piochés dans les neuf mêmes ✅ |
| Le polo ne s'affiche pas sur le terrain | — | **au lot 1 le terrain ne dessine aucune figure** : la question se prouve au lot 2, où `Portrait` reçoit `polo={false}` |

**Écart assumé, signalé.** La mission fait du couvre-chef un axe de personnalisation *et* le signe distinctif de plusieurs figures. Poser le chef choisi sur les neuf portraits les rendait indistinguables, ce qui contredit le critère de reconnaissance à la silhouette. Arbitrage : dans la galerie, chaque figure garde **son** couvre-chef d'origine ; le chef choisi ne se pose que sur la figure retenue, sur la carte de profil et en jeu.

## 🎥 Lot 2 — le second rendu derrière un interrupteur

Deux nouveaux fichiers : `chartes.js` (les deux peaux) et `vuejoueur.js` (la projection et le rendu). Un seul point d'entrée pour la projection, `projeter(v, T, x, y)`, qui rend une position écran **et** une échelle ; boules, cochonnet, cercle, repère et figure y passent tous. Aucune coordonnée écran ne remonte dans le moteur.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Bascule en cours de partie, sans perte d'état | bascule au milieu d'une mène, relevé DOM avant/après | mène, scores et joueur au tour identiques — seul le chrono avance ✅ |
| ... et la bascule n'écrit rien dans l'état partagé | lecture du code des deux fonctions de réglage | zéro appel à `mutate` ou `saveGame` ✅ |
| Le rendu actuel est intact | comparaison du source avec le commit du lot 1 | `drawField` **identique au caractère près** (9 687 car.), `stepPhysics` et `corpsLance` aussi ✅ |
| Cibles tactiles ≥ 44 px | zone de tap mesurée par `elementFromPoint` | icônes 46, boutons de jeu 46, options 47 — **aucune sous le plancher** ✅ |
| Aucune fuite de charte ivoire | grep des 8 couleurs ivoire dans `App.jsx` | **0 occurrence** ✅ |
| Les deux réglages sont indépendants et conservés | `localStorage` `petanque.vue` / `petanque.charte` | vue et charte réglables séparément, relues au chargement ✅ |
| Pas de mini-carte en vue joueur | le nouveau rendu n'en dessine aucune | ✅ |

**Corrigé au passage** : les petits boutons des plaques d'information étaient à 36 px de tap, sous le plancher. Débord invisible ajouté, comme aux boutons de jeu.

**Écarts assumés, signalés.**
- Le tableau de structure de la mission donne barre 56 px, compteur 106 px, boutons 52 px. Ce sont les cotes de l'écran ivoire ; les adopter changerait la disposition par défaut, ce que la règle 4 interdit. La disposition actuelle (46 / 104 / 44) est conservée dans les deux vues.
- Le compteur reste le **bandeau replié** du lot 0 bis, pas la plaque de 106 px : un seul composant, comme ce même lot l'exige.
- **Non livré** : la jauge de force flottant au-dessus des boutons, et le panneau posé dans la scène (que la mission donne comme facultatif).

## 🎬 Lot 3 — la caméra suit le lanceur

La caméra se déduit entièrement de l'état déjà partagé : qui joue, ce qu'il lance, où la boule en est. Elle décroche du cercle quand une boule file, la suit, puis revient — le tout lissé pour qu'elle ne saute pas.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Animation identique pour tous les clients | deux clients côte à côte, même mène | les deux montrent **la même figure dans le cercle** (n° 1, foulard ciel), même caméra basse ✅ |
| ... et par construction | les deux boucles d'animation appellent le même rendu | le lanceur passait encore par l'ancien rendu : **corrigé**, les deux chemins appellent `dessinerVueJoueur` avec les mêmes paramètres ✅ |
| Aucun nouveau message de synchronisation | diff des sites d'écriture Firebase avec le commit du lot 2 | **identiques**, zéro écriture dans les trois fichiers de rendu ✅ |
| L'état ne dépend jamais d'une animation | lecture de la boucle | `commit` est appelé à la fin quoi qu'il arrive, et le `catch` relâche l'animation sans bloquer la partie ✅ |
| Un client en retard rattrape | lecture de `integrer` | un état entrant est ignoré pendant l'animation puis repris ; un rejeu manqué est rattrapé sur l'état final ✅ |

**Non mesuré** : le rattrapage sous latence simulée n'a pas été rejoué en conditions réelles, seulement établi par lecture du code. Et le « temps mort sur le résultat » après l'impact n'est pas implémenté : la caméra revient directement au cercle.

## 🎳 Lot 1 — le moteur du lancer à la donnée *(mission-lancer-donnee.md)*

Des fonctions pures, aucune interface. Le joueur ne règle plus de force : il pose l'endroit où la boule doit tomber, le jeu calcule la vitesse qui l'y envoie, puis la boule roule selon le coup. Le prototype raisonne en mètres sur un terrain réaliste, le jeu en pixels sur un terrain compressé aux boules très grossies — d'où **deux échelles** : les distances suivent le terrain (`metres: 14` en classique, `10` en long, soit 37,1 et 275 px/m), la précision suit `R_BOULE`.

Livré dans `App.jsx` : `pxParMetre`, `COUPS_DONNEE`, `volDonnee`, `concentration`, `dispersion`, `tirerChute`, `corpsDonnee`, plus **une seule retouche** de `stepPhysics` (un corps peut porter son propre multiplicateur d'atterrissage `atterrit`). Banc : `tests/donnee.js`.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Les corps existants n'ont pas bougé | les neuf bancs existants, plus une comparaison directe contre `App.jsx` au commit de départ | **1 170 lancers rejoués** (pointé, tir, cochonnet × 39 forces × 5 angles × 2 terrains, avec chocs et boules mortes) : empreintes **identiques au bit près** ; `portees-reference.json` intact, zéro ligne de diff ✅ |
| La boule tombe là où on l'a visée | `tests/donnee.js`, chaque coup × chaque distance de la table, sans dispersion | écart **0,000 px** pour la roulette, la demi-portée, la plombée et le cochonnet, sur les deux terrains ✅ |
| Le roulé suit le prototype | roulé mesuré contre la table convertie | dans la tolérance partout où le roulé s'arrête sur le terrain ✅ — voir l'écart assumé n° 2 |
| La durée de vol suit le prototype | nombre d'images en vol = durée × 60 | **exact, pas une image d'écart**, sur les 42 cases de la table × 2 terrains ✅ |
| Le tir au fer chasse | donnée posée sur une boule adverse, sans dispersion | balayage de tout le terrain × quatre angles d'arrivée : la frappée part d'**au moins 48 px** en classique, **59 px** en long ✅ — voir l'écart assumé n° 1 |
| Déterminisme | deux simulations du même corps | **identique au bit près**, sur les deux terrains ✅ |
| Dispersion | 10 000 tirages | **0 hors de l'ellipse** (rayon maximal 1,0000), moyenne au centre à **0,54 %** du demi-axe ✅ |

**Choix de mise en œuvre.** La mission proposait une table par coup (distance → durée, roulé) calculée au chargement. Les formules de référence sont en forme close, sans itération : `volDonnee` les calcule directement. C'est plus simple, strictement identique sur tous les appareils, et sans l'erreur d'une interpolation. La forme close reproduit la table de calibrage à **0,004 s** près sur le vol et **2,2 %** sur le roulé — soit exactement l'arrondi de la table elle-même.

**Écart assumé n° 1 — le tir mord le sable un sous-pas avant le point posé.** Appliqué à la lettre (`air` = distance au point de chute, vitesse `vTir`), le tir au fer ne chasse pas : `stepPhysics` ignore les chocs en vol, la boule tirée traverse donc la cible et atterrit **au-delà** de son centre, jusqu'à 18,7 px plus loin en classique. Le moteur ne voit alors plus personne s'approcher — la frappée ne bouge que de **7 px**, par simple décollement. Quantifier le vol pour tomber pile sur le centre ne suffit pas : le vecteur de séparation devient nul et c'est le **signe du résidu de virgule flottante** qui décide si l'impulsion part (mesuré : de 10 à 66 px selon la distance). Deux corrections, dans `corpsDonnee` seul :

- le nombre d'images est arrondi **au-dessus** (`ceil`), pour que la vitesse ne dépasse jamais `vTir` — un sous-pas plus long que le rayon passerait au travers d'une boule ;
- le compteur `air` s'épuise **un sous-pas avant** le point posé. La normale du choc est alors l'inverse exact de la vitesse : la frappe est plein fer, et reproductible.

Prix payé : la chute du tir est courte d'au plus **8,04 px en classique et 2,45 px en long** (un sous-pas). C'est le seul coup qui ne tombe pas à 1 px près. C'est aussi plus juste physiquement — la boule touche la **face** de la cible, pas son centre. Une correction propre demanderait une seconde retouche de `stepPhysics` (résoudre le choc avant la morsure du sable, ou arrêter le vol sur la première boule rencontrée) : hors du cadre « une seule retouche », donc non faite.

**Écart assumé n° 2 — la tolérance du roulé.** La mission écarte les roulés « de moins de 10 px, à cause du seuil d'arrêt ». La cause est la bonne, le chiffre trop optimiste : la boule s'arrête dès que sa vitesse passe sous `stopSeuil`, et la queue de la suite géométrique perdue vaut `stopSeuil / (1 − muRoll)`, soit **6,4 px en classique et 8,1 px en long**, quelle que soit la longueur du roulé. À ±5 % strict il faudrait donc un roulé d'au moins 128 px (classique) ou 163 px (long) — ce qui écarterait toute la plombée et la demi-portée courte. Le banc compare donc à **±5 % + la perte au seuil**, en affichant les deux nombres. Les roulés concernés sont tous courts par nature (plombée : 0 à 28 px en classique) ; l'écart absolu reste sous les 8 px.

**Portées qui sortent du terrain** (signalées, comme demandé). La roulette se pose court : au-delà de 2 m de chute en classique, et de 2 m en long, elle finit hors du terrain — c'est voulu. La demi-portée sort aussi en classique au-delà de 6 m de chute (304 px de roulé à 8 m) : avec 37,1 px/m, les 13,19 m utiles du classique se consomment vite. Le jeu reste jouable puisque le joueur pose la **chute**, pas l'arrêt : la demi-portée couvre la zone du cochonnet (170 à 421 px) avec des chutes de 3,1 à 6,0 m. Le cochonnet, lui, couvre toute sa zone légale : **174 à 484 px** en classique (légal : 170 à 255), **1 400 à 2 714 px** en long (légal : 1 400 à 2 100).

**Non mesuré.** La plombée n'a aucun roulé mesurable en classique (0 à 28 px, sous la perte au seuil d'arrêt) : on vérifie qu'elle tombe juste et ne roule presque pas, pas la valeur exacte du roulé. Les deux `metres` ne sont confirmés que par le calcul ; leur jouabilité réelle se jugera manette en main, au lot 2.

**Reste au lot 2** : l'exception de DESIGN.md §6 (la cible et le cercle s'affichent au lanceur seul, aucune jauge de force) n'est pas encore écrite — elle décrit un dessin qui n'existe pas avant le lot 2. Le retrait des curseurs aussi.

## 🎯 Lot 2 — le geste, dans les deux vues *(mission-lancer-donnee.md)*

Le joueur pose le doigt un peu sous l'endroit visé, la cible apparaît 84 px au-dessus, il glisse pour l'ajuster, garde le doigt immobile pour se concentrer, puis le lève pour lancer. Quatre coups à la place de POINTER/TIRER. Réglage local `petanque.lancer`, **Donnée par défaut** ; la fronde reste le temps de comparer. Les curseurs sont partis.

Livré : `fenetreDessus` / `terrainDepuisCanvas` et `gesteFronde` dans `App.jsx`, `deprojeter` et `dessinerVisee` dans `vuejoueur.js` (un seul dessin de la cible et du cercle, appelé par les **deux** rendus), les couleurs de la visée dans `chartes.js`. Bancs : `tests/visee.js` (hors navigateur) et `banc-visee.html` / `banc-deux-clients.html` (à l'écran, voir BUILD.md).

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Rien de la visée ne part | diff des sites d'écriture Firebase avec le commit de départ ; journal du banc pendant une visée | **7 sites, identiques** au caractère près (3c3233b) ; **0 écriture** pendant la visée, cible posée, cercle au plus serré, 1,3 s d'immobilité ; le corps annoncé ne porte que `x, y, r, mass, kind, air, atterrit, vx, vy, pid` — **ni cible, ni concentration** ✅ |
| Les autres ne voient rien | deux clients côte à côte sur la même base (`captures/deux-clients-visee.png`) | même mène, même cochonnet : A montre la cible et son cercle, **l'écran de B est nu** ✅ |
| Le geste suit la maquette | captures des quatre états du cercle, dans les deux vues, sur les deux terrains | **16 captures** dans `captures/` (`{dessus,joueur}-{classique,long}-{libre,serre,posee,tremble}.png`), chacune avec sa ligne d'aide : « Ajuste, puis ne bouge plus », « Ne bouge plus… », « Main posée : lève le doigt », « La main tremble » ✅ |
| Le doigt ne cache pas la cible | capture avec le point de contact marqué (`captures/dessus-*-doigt*.png`) | **81,7 px** mesurés sur les pixels rendus (classique), **96,6 px** (long) — au-dessus des 80 px demandés ; l'écart nominal est de 84 px CSS exactement, vérifié par `tests/visee.js` ✅ |
| Un tap ne lance pas | `tests/visee.js`, machine du geste | 0,12 s d'immobilité puis doigt levé → **cible posée, aucun lancer** ; 0,26 s → la boule part. Sur les deux terrains ✅ |
| L'inverse de la projection est exact | `deprojeter(projeter(p))` sur 1 000 points, deux terrains | écart maximal **0,0000 px** (seuil 0,5), aucun point sans sol ✅ |
| La fronde est intacte | 50 gestes rejoués contre la formule du commit de départ, recopiée dans le banc | **0 écart** sur (angle, force, validité), deux terrains ; corps lancé reproductible au bit près ; en partie réelle, le corps annoncé reprend sa forme d'avant, **sans `atterrit`** ✅ |
| Les curseurs sont partis | `grep -i curseur` | **0 occurrence** dans `App.jsx`, `vuejoueur.js`, `chartes.js`, `figures.jsx` **et `app.js`** ; la clé `petanque.curseurs` n'existe plus ✅ |
| Cibles tactiles | les quatre boutons mesurés dans le DOM, en 390 et en 360 px | 390 px : **79 × 38** visuels, zone de tap **50 px** ; 360 px : **71,5 × 38**, tap **50 px** ; aucun texte ne déborde, la rangée fait **44 px pile**, la page ne défile pas latéralement ✅ |
| Aucune fuite de charte | grep des huit couleurs ivoire dans `App.jsx` et `vuejoueur.js` | **0 occurrence** ; les couleurs de la cible et du cercle (quatre états) ne sont déclarées que dans `chartes.js`, pour les deux chartes ✅ |

**La cible sur la mini-carte** (demandée par Flavio après la première livraison). Le repère de direction disparaît en mode Donnée ; à sa place, la carte du grand terrain porte un point jaune pastis à la cible et le fil pointillé qui l'y relie depuis le cercle de lancer — sur un terrain où la caméra suit la cible, c'est le seul endroit qui la situe dans le terrain entier. Dessiné depuis la visée **locale**, comme le reste : l'état partagé garde exactement les mêmes champs qu'avant (vérifié après un lancer : `rev, phase, players, scores, drinks, terrain, boulesEach, cible, sansTournee, sansCris, privee, pause, mene, winner, lastResult, tourneePending, absents, enCours, lastTournee, streak, replay`), et un spectateur n'a pas d'objet de visée du tout. Capture : `captures/dessus-long-minicarte.png`.

**La caméra.** Vue joueur : pendant la concentration (doigt immobile depuis plus de 0,15 s) la caméra avance à mi-chemin de la cible, et revient dès que le doigt bouge — mesuré sur un repère fixe du terrain, le cochonnet descend de 173,4 à 182,7 px à l'écran puis remonte à 176 px dans les 0,14 s qui suivent un déplacement du doigt. L'ampleur suit la distance de la cible : sur une cible proche (131 px du cercle) l'avancée ne fait que 9 px à l'écran — **discret, peut-être trop**. Vue du dessus, terrain classique : aucun zoom (vérifié par `tests/visee.js`, la fenêtre ne dépend pas du point visé). Vue du dessus, terrain long : la caméra se cale sur la cible et **se fige pendant le geste** — le doigt déplacé de 120 px CSS déplace la cible de **105 px canvas, soit exactement 120/1,147** : elle suit le doigt au pixel, la caméra n'a pas bougé.

**Écart assumé n° 1 — la ligne d'aide est au bas du terrain, pas sous les boutons.** Le budget vertical de DESIGN.md §5 ter tombe pile (46 + 104 + terrain + 44) : une ligne de plus dans la rangée la ferait passer de 44 à ~62 px, au prix du terrain. La mission prévoyait ce cas — la ligne s'affiche en plaque émaillée discrète, en surimpression au bas du terrain, sans lui prendre un pixel.

**Arbitrage — les boutons de coup gardent la typo des boutons de jeu.** Première livraison : libellés complets, typo descendue à 11 px. Arbitré par Flavio dans l'autre sens — **ROULETTE · DEMI · PLOMBÉE · TIR**, texte en **14 px** comme les autres boutons de jeu. Mesuré dans le DOM : en **390 px**, quatre boutons de 79 × 38, typo 14 px, aucun débordement ; en **360 px**, 74,8 px pour ROULETTE (sa largeur minimale) et 70,2 à 70,7 px pour les trois autres, aucun débordement. Zone de tap **50 px**, rangée **44 px pile**, la page ne défile pas latéralement dans les deux largeurs.

**Écart assumé n° 3 — la caméra de visée du cochonnet, sur le grand terrain.** La mission dit « la caméra de visée se cale sur la cible, ou sur le cochonnet tant qu'aucune cible n'est posée ». En phase cochonnet il n'y a ni l'un ni l'autre. Rester au cercle de lancer rend le coup **impossible** : la fenêtre ne montre alors que les 550 px devant le cercle, quand le cochonnet doit tomber à 1 400 px au moins — mesuré, le lancer était systématiquement refusé pour « cochonnet trop court ». La caméra vise donc le milieu de la zone légale, celle que la mini-carte grave déjà en creux. Après correction, un premier geste pose le cochonnet à **1 876 px** du cercle, en pleine zone.

**Signalé, non corrigé.**

- ~~**Le didacticiel enseigne encore la fronde.**~~ Arbitré par Flavio : réécrit au lot 3, textes du prototype, celui de la fronde conservé pour le réglage Fronde.
- ~~**Le chronomètre lance encore au hasard**, par le chemin de la fronde.~~ Fait au lot 3.
- **Jouabilité de `metres` en classique** : avec 14 m sur 520 px (37,1 px/m), la demi-portée roule long. Une cible posée à 6 m envoie la boule — ou le cochonnet — jusqu'à la ligne de fond. C'est exactement ce qui est à juger en partie ; la valeur se règle en une ligne (voir ci-dessous).
- **Le cercle au plus serré, en vue joueur sur le grand terrain**, mesure environ 24 px à l'écran : juste au seuil de lisibilité proposé pour le lot 4. À regarder là-bas.

**Régler `metres`.** Les deux valeurs vivent dans un seul bloc en tête d'`App.jsx` (`export const METRES = { classique: 14, long: 10 }`), avec le sens de chaque variation. Après un changement, `tests/donnee.js` affiche les px/m, la profondeur utile et, coup par coup, ce qui sort du terrain — de quoi trancher sans relancer une partie. La valeur entre dans le calcul du corps lancé : elle doit rester la même sur tous les appareils, donc pas de réglage local.

## 🤖 Lot 3 — le chrono et les bots *(mission-lancer-donnee.md)*

Les bots jouent désormais à la donnée, quel que soit le réglage de l'appareil qui les héberge : ils cherchent un couple (coup, point de chute), puis leur main tremble à concentration fixe — Fanny 1,5, Pointeur 0,8, Fada 0,55. Le chronomètre, lui, respecte l'intention du joueur : une cible posée part avec la visée de cet instant. Le didacticiel a été réécrit pour la donnée (demandé par Flavio en plus de la mission).

Livré dans `App.jsx` : `coupDuBot` réécrit, `simulerDonnee`, `chutePour`, `etatVisee`, `lancerDuChrono`, `lancerDonnee` (le chemin unique du tirage), le `Didacticiel` à deux jeux d'écrans. Bancs : `tests/bots.js` et `tests/chrono.js`.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Les niveaux se distinguent | `tests/bots.js` : 200 mènes par niveau et par terrain | **Classique** — Fada **26 px**, Pointeur **36 px**, Fanny **113 px** ; **Long** — Fada **30 px**, Pointeur **35 px**, Fanny **62 px**. L'ordre tient sur les deux terrains ✅ |
| Le bot ne fige pas l'appareil | temps de réflexion par coup, mesuré contre le cerveau du commit de départ dans le même processus | **partout plus rapide** : classique −47 % (Fanny), −3 % (Pointeur), −33 % (Fada) ; long −35 %, −45 %, −49 %. Pire écart : **−3 %** ✅ |
| Le chrono lance la visée du moment | `tests/chrono.js`, puis le banc à l'écran | cible posée, doigt immobile depuis 0,4 / 1,3 / 2,0 / 3,5 s → corps lancé **vers la cible**, concentration **exactement** celle de l'instant ; doigt levé ou en mouvement → 1,7. 2 000 lancers par concentration : **tous dans l'ellipse** attendue. À l'écran, 21 s sautées avec la main posée : le corps annoncé porte `atterrit`, vitesse 4,39 px/image, chute à 246 px pour une cible visée à 253 px — dans la dispersion ✅ |
| Sans cible, rien ne change | `tests/chrono.js`, puis le banc à l'écran | sans cible, sans visée, ou réglage Fronde : `lancerDuChrono` rend `null`, l'appelant garde le hasard d'avant. À l'écran, 21 s sautées sans cible : le corps annoncé **n'a pas d'`atterrit`** — c'est le lancer au hasard d'avant, au champ près ✅ |

**Comment le bot cherche.** Il essaie des couples (coup, point de chute) : pour trois coups — roulette, demi-portée, plombée — il vise une distance d'ARRÊT autour du cochonnet (de 0,86 à 1,12 fois la distance au cochonnet), et `chutePour` inverse « chute + roulé » pour trouver où poser la boule. C'est de l'arithmétique, pas de la simulation : vingt dichotomies coûtent moins qu'un seul lancer rejoué, et le bot peut chercher là où ça compte au lieu de balayer les chutes à l'aveugle. Pour le tir, les points essayés sont les boules adverses elles-mêmes — la donnée posée sur une boule, c'est le tir au fer du lot 1. Fanny ne tire pas, comme avant.

**Pourquoi c'est plus rapide qu'avant.** L'ancien cerveau balayait une grille (angle × force) de 4×4 à 8×8, deux fois (pointé et tir), puis affinait. Le nouveau n'essaie que des points plausibles. Deux resserrements ont été nécessaires pour tenir l'enveloppe : sur le grand terrain, la largeur ne pèse presque rien devant la longueur — on n'y balaie que l'axe, l'affinage va chercher les côtés ; et Fanny ne balaie jamais large, ce qui est aussi dans son caractère de débutante. Sans ces deux retouches, Fanny coûtait +362 % en classique et le grand terrain +15 à +119 %.

**La mesure des niveaux.** « La distance au cochonnet » d'une équipe, à la pétanque, c'est celle de sa **meilleure boule** : c'est elle qui marque, et c'est elle que `noterTapis` optimise. La moyenne des trois boules est donnée en complément dans la sortie du banc, mais elle sépare mal : une fois la première boule placée, les deux suivantes n'ont presque plus de gradient à suivre, et les trois niveaux s'y rejoignent sur le grand terrain (118 / 93 / 95 px). Sur la meilleure boule, l'ordre est net et tient sur les deux terrains.

**Le didacticiel** (demandé par Flavio en plus de la mission). Trois écrans, textes repris du prototype (« La Donnée v2 ») : « POSE LE DOIGT SOUS L'ENDROIT VISÉ », « NE BOUGE PLUS », « LÈVE LE DOIGT POUR LANCER », avec leurs trois dessins — la cible qui se pose au-dessus du doigt, le cercle qui se resserre et devient jaune, la boule qui tombe dans le cercle. **Le didacticiel de la fronde reste intact** et réapparaît dès que la fronde est choisie en réglage ; l'écran d'aide (« Le geste ») suit la même bascule. Vérifié à l'écran dans les deux réglages.

**Signalé, non corrigé.**

- ~~Le message « Temps écoulé » n'a jamais le temps de s'afficher.~~ Corrigé : il a son propre état, que `throwBoule` ne balaie pas, et tient 3,5 s — il reste donc lisible pendant que la boule part. Avec la Donnée et une cible posée il devient « **Temps écoulé : la boule part avec ta visée** » ; sinon le message d'avant est conservé. Mesuré au banc : encore affiché 2,8 s après le départ de la boule.
- Le bot ne connaît pas encore la **pose courte volontaire** : il vise toujours une distance d'arrêt autour du cochonnet, jamais une boule à pousser ni un trou à boucher. C'était déjà vrai avant.
- `METRES` n'a pas bougé : à juger en partie, comme convenu.

## 🔭 Lot 4 — terrain long, vérification *(mission-lancer-donnee.md)*

Vérification seule : **rien n'a été corrigé**. Captures en 390 × 844, cochonnet à 9 m (2 475 px du cercle), deux boules posées à côté pour l'échelle. Montage de banc : `BANC.scene(9)` écrit la position du cochonnet et des boules, puis on vise normalement. Captures dans `captures/lot4-*.png`.

### Ce qui a été mesuré

| | Vue du dessus | Vue joueur |
|---|---|---|
| Cercle au plus serré, cochonnet à 9 m | **71,1 px** de large | **12,6 px** |
| Boule à la même distance | **24,1 px** de diamètre | **6,9 px** |
| Seuil de lisibilité proposé | 24 px | 24 px |
| Verdict | ✅ trois fois le seuil | ❌ **moitié du seuil** |

Mesures prises sur les pixels rendus, converties en pixels CSS (le canvas 340 × 556 s'affiche en 390 px de large, échelle 1,147). Deux méthodes concordantes : balayage dans le navigateur, et relecture des PNG archivés.

### Quatre choses qui ne vont pas

**1. La roulette ne se pose pas. C'est le point dur.** Sur le grand terrain, la roulette n'est utile qu'entre 1 et 2 m de chute — posée à 2 m elle s'arrête à 8,8 m, soit pile sur un cochonnet lointain. Or la caméra de visée se cale sur le cochonnet (ou sur la cible), et la fenêtre ne fait que 556 px de haut : avec le cochonnet à 9 m, **on ne peut poser qu'entre 8,0 et 9,8 m**. Toute la plage utile de la roulette est hors d'atteinte. Mesuré en jouant, cochonnet à 9 m, coup Roulette :

| gestes | chute obtenue | arrêt de la boule |
|---|---|---|
| 1 | 8,0 m | 10,0 m — **morte** |
| 2 | 6,4 m | 10,0 m — **morte** |
| 3 | 4,7 m | 10,0 m — **morte** |
| 4 | 3,1 m | 10,0 m — **morte** |
| 5 | 1,5 m | 4,9 m (vivante, mais 4 m trop court) |

Il faut **cinq gestes** pour descendre à une chute jouable, et les quatre premiers essais partent au fond. En partie, personne ne fera ça.

**2. Le cercle de précision est deux fois trop petit en vue joueur**, et il l'est à *toutes* les distances. L'avance de caméra pendant la concentration (à mi-chemin de la cible) compense presque exactement l'éloignement : le produit « taille du cercle × échelle de perspective » est quasi constant. Mesuré 12,6 px à 7 m comme à 9 m. Le joueur ne voit donc pas sa main se poser — il voit un point qui change un peu de couleur.

**3. Les boules sont des points en vue joueur** : 6,9 px à 9 m, soit moins qu'un caractère de texte. On distingue mal les équipes, et pas du tout qui est le plus près.

**4. Le cercle de lancer n'est jamais visible en vue du dessus** pendant la visée. La caméra se cale sur la cible ou le cochonnet, et le cercle est à 2 720 px : il faudrait `cam.y ≥ 2 442` pour l'apercevoir, alors que `cam.y` vaut au plus `cochonnet.y ≤ 2 720 − cochMin = 1 320`. Démontré par le calcul et vérifié sur les captures — y compris celle de la roulette posée à 1,5 m. Le joueur ne voit jamais d'où il lance.

### Deux détails

- **Sur la mini-carte, la cible et le cochonnet sont du même jaune pastis** (`#f6c324` pour les deux) : à 4 px de diamètre, on ne les distingue pas. C'est le seul endroit qui situe la cible dans le terrain entier, dommage qu'il soit ambigu.
- **En vue joueur, les deux tiers bas de l'écran sont du sable vide.** Toute l'action tient dans le tiers haut.

### Propositions (aucune appliquée)

1. **Pour la roulette** — trois pistes, de la plus légère à la plus lourde : *(a)* quand le coup choisi est la Roulette, caler la caméra de visée sur le **cercle de lancer** plutôt que sur le cochonnet : c'est là que ce coup se pose ; *(b)* dézoomer la vue de visée du grand terrain tant qu'aucune cible n'est posée, pour voir d'un coup toute la zone jouable ; *(c)* plus profond, poser la cible en **distance d'arrêt** et non en point de chute — le joueur dirait où il veut que la boule s'arrête, `chutePour` (déjà écrit pour les bots au lot 3) ferait la conversion. La piste (c) change le geste, donc c'est un arbitrage, pas une retouche.
2. **Pour le cercle en vue joueur** — avancer la caméra plus franchement pendant la concentration (0,8 au lieu de 0,5 du chemin), ou donner au cercle un plancher de taille à l'écran, comme les boules en ont déjà un (`Math.max(2.5, …)`). La seconde piste ment un peu sur la perspective mais garde l'information lisible.
3. **Pour la mini-carte** — donner au marqueur de cible sa propre couleur (le crème de l'anneau) ou sa propre forme (une croix), pour le séparer du cochonnet.
4. **Pour le cercle de lancer en vue du dessus** — une pastille fixe en bas d'écran rappelant où l'on se tient, ou un liseré sur le bord bas quand le cercle est hors champ.

### Non mesuré

- Le cochonnet à 10 m n'est pas atteignable : le terrain utile s'arrête à 9,89 m depuis le cercle. Les captures sont donc à **9 m**, comme la mission l'autorise.
- La capture `lot4-joueur-serre-5m5.png` a saisi le cercle à l'état « se resserre » et non « main posée » : sa mesure (2,3 px) n'est pas comparable aux deux autres. Le calcul donne le même ordre de grandeur qu'à 7 et 9 m (~13 px), conformément à la compensation décrite au point 2.

## 🛠 Lot 5 — corrections du terrain long *(mission-lancer-donnee.md, suite du lot 4)*

Les deux terrains sont gardés. Trois corrections, toutes bornées au grand terrain.

**1. La caméra de visée se cale sur la ZONE DE CHUTE du coup choisi**, plus sur le cochonnet. `zoneDeChute(T, mene, coup)` convertit : pour la roulette, la demi-portée et la plombée elle appelle `chutePour` — l'endroit où la boule doit tomber pour s'arrêter au cochonnet — et pour le tir elle vise la boule adverse la plus proche du cochonnet. Changer de coup recentre la caméra (la cible posée reste posée, mais elle cesse de tenir la caméra). Le reste est inchangé : recentrage sur la cible au lever du doigt, conversion figée pendant le geste.

**2. La cible a son marqueur sur la mini-carte** : un anneau crème cerclé de bleu nuit, avec son cœur sombre. Le jaune pastis est au cochonnet seul.

**3. La vue joueur se lit.** La caméra avance aux **0,8** du chemin vers la cible pendant la concentration (au lieu de 0,5). Boules, cochonnet et cercle de visée sont **grossis du même facteur** avec la distance — ×1 au pied, ×2,06 au fond, comme le prototype (×2,15) — pour que leurs tailles restent comparables. Et la focale du grand terrain passe de 0,14 × L à **0,22 × L** : le premier mètre devant le joueur mangeait un tiers de l'écran.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| La zone de chute est dans la fenêtre de visée, pour chaque coup, aux deux bouts de la zone légale | `tests/visee.js` : cochonnet à `cochMin` puis à 0,86 × terrain utile, les quatre coups, les deux terrains | **16 cas, tous dans la fenêtre** et atteignables d'un doigt posé à l'écran. Sur le grand terrain la chute tombe pile au centre (écran y = 278 sur 556), par construction ✅ |
| Chaque coup regarde ailleurs | `tests/visee.js`, cochonnet à 9 m | roulette **557 px** < demi **1 359 px** < plombée **2 312 px** < cochonnet 2 475 px ; la roulette regarde à 2,0 m du cercle, la plombée à 163 px devant le cochonnet ✅ |
| La roulette se pose en un seul geste | banc à l'écran, cochonnet à 9 m, un doigt posé au centre puis levé | **ROULETTE : chute 2,1 m → arrêt 9,2 m** · DEMI : chute 5,6 m → arrêt 9,0 m · PLOMBÉE : chute 9,0 m → arrêt 9,6 m. Les trois atteignent le cochonnet, aucune boule morte. Avant le lot 5 : cinq gestes, et encore 4 m trop court ✅ |
| Vue joueur, cochonnet à 9 m : cercle ≥ 24 px | mesuré comme au lot 4 | **25,2 px** (avant : 11,5 px) ✅ |
| Vue joueur, cochonnet à 9 m : boule ≥ 12 px | idem | **19,5 px** pendant la concentration, **14,9 px** au repos (avant : 6,9 px) ✅ |
| L'inverse de la projection reste exact | `deprojeter(projeter(p))`, 1 000 points, deux terrains | écart maximal **0,0000 px**, focale allongée comprise ✅ |
| Rien ne change sur le terrain classique | banc de garde dans `tests/visee.js` | focale du classique **72,80 px = 0,14 × L**, inchangée ; **aucun grossissement** (écart maximal 0 sur 200 points). Seule l'avance de caméra a été étendue au classique, sur arbitrage — voir ci-dessous ✅ |
| Rien ne change dans la physique | `portees`, `vitesse`, `tir`, `carreau`, `mortes`, `donnee` | tout passe, portées dans ±3 %, simulation déterministe ✅ |
| Les onze bancs passent | suite complète | ✅ |

**Le recadrage, mesuré.** Entre la ligne de fond et le pied du joueur, le sable vide passe de **434 px (68 % du canvas) à 305 px (48 %)** — mesuré sur `captures/lot4-joueur-serre.png` et `captures/lot5-joueur-serre.png`, mêmes conditions (cochonnet à 9 m, main posée).

**Captures.** Avant : `captures/lot4-joueur-serre.png`. Après : `captures/lot5-joueur-serre.png`, `lot5-joueur-cible-posee.png`, `lot5-joueur-tremble.png`. La caméra par coup : `lot5-dessus-camera-{roulette,demi,plombee,tir}.png`. La roulette en un geste : `lot5-dessus-roulette-un-geste.png` — on y voit aussi le nouveau marqueur de cible sur la mini-carte, distinct du cochonnet.

**Arbitré — l'avance de caméra vaut 0,8 sur les DEUX terrains.** Première livraison : 0,8 sur le grand terrain seul, pour honorer la preuve « rien ne change sur le terrain classique ». Arbitré par Flavio dans l'autre sens : c'est un réglage du GESTE, pas du terrain. `AVANCE_VISEE = 0.8` est désormais une constante unique, et le banc de garde fige les trois choses séparément — la focale et le grossissement restent propres au grand terrain, l'avance vaut partout.

Mesuré sur le **terrain classique, cochonnet au plus loin de sa zone légale** (421 px du cercle, soit 11,3 m), vue joueur, dans les mêmes conditions qu'au lot 4 :

| | avant (0,5) | après (0,8) | seuil |
|---|---|---|---|
| Cercle au plus serré | 27,5 px | **50,5 px** | 24 px |
| Boule, main posée | 9,2 px | **12,6 px** | 12 px |
| Boule, au repos | 8,0 px | 6,9 px | — |

La boule passe tout juste le seuil : au repos elle reste un point de 7 px, c'est l'avance de la caméra qui la rend lisible au moment où le joueur en a besoin. Captures : `captures/lot6-classique-joueur-avant.png` et `lot6-classique-joueur-apres.png`.

**Reste signalé.** Le cercle de lancer n'est toujours pas visible en vue du dessus pendant la visée, même avec la roulette : la caméra se cale sur la chute, à 2 m devant le cercle, et la demi-fenêtre fait 278 px. La proposition 4 du lot 4 (une pastille fixe en bas d'écran) n'a pas été retenue dans les arbitrages ; elle reste ouverte.

## 🎪 Lot 6 — le prototype, à l'identique *(mission-lancer-donnee.md)*

Le lancer avait été jugé injouable au téléphone : la visée sautait, le cercle était un grand ovale, le lien entre les pointillés et le drapeau ne se comprenait pas. Le prototype, lui, avait plu. Décision de Flavio : **le jeu reprend le prototype à l'identique**. Tout, de la visée à l'arrêt de la boule, suit `maquette-lancer-donnee.html#donnee2`.

**Un seul terrain, aux cotes du prototype.** La place fait 4 m de large, le cercle de lancer est à 1,2 m de la ligne arrière, la ligne de fond à 13,8 m devant lui, à 275 px par mètre — soit 1 100 × 4 125 px. Boule de 0,045 m de rayon, cochonnet de 0,02 m. Le cochonnet se lance entre 6 et 10 m. Plus de choix de terrain pour l'hôte ; une partie enregistrée sur un ancien est migrée, corps remis à l'échelle.

**Une vraie perspective.** `vuejoueur.js` est réécrit : caméra en (0,36 ; 3,8 ; −3,4) m regardant (0,01 ; 0 ; 8,3), focale = min(largeur × 1,65 ; hauteur × 1,0), centre optique à 46 % de la hauteur. Pendant la concentration la caméra garde sa place, se tourne vers la cible et la focale zoome ×1,45, lissé à 3 par seconde. Pendant le vol elle suit la boule — 2,9 m derrière, 0,3 m de côté, à 1,75 m + 0,55 × sa hauteur, jamais sous 1,4 m, en regardant 2,4 m devant — puis revient. Les lointains sont grossis de ×1 à ×2,15. Poussière à l'atterrissage, secousse sur une plombée. `AVANCE_VISEE` a disparu. La vue joueur devient la vue par défaut.

**Le geste, sans retouche**, sauf le fil pointillé entre la cible et le doigt, retiré sur décision de Flavio.

**Le chronomètre** passe à 30 s avec la Donnée, 20 s avec la fronde.

| Ce qui doit être prouvé | Preuve | Résultat |
|---|---|---|
| Le jeu ressemble au prototype | captures côte à côte, même situation (cochonnet à 7,5 m, demi-portée, une boule rouge devant), mesures sur les pixels rendus | **9 repères sur 10 à moins de 5 %** — voir le tableau ci-dessous ✅ |
| Le geste est celui du prototype | `tests/visee.js` : chaque valeur relue contre le source | caméra, cible visée, focale, zoom ×1,45, 84 px, 7 px, 0,15 s, 0,25 s, grossissement ×1 → ×2,15 ✅ |
| La conversion du doigt est exacte | `deprojeter(projeter(p))`, 1 000 points | écart maximal **0,0000 px**, aucun point perdu ✅ |
| Il n'y a plus qu'un terrain | `tests/visee.js` | un seul terrain, « La place » ; une partie classique ou longue est migrée, cochonnet et boules gardant leur place en proportion, le corps annoncé abandonné ✅ |
| La physique suit le prototype | `tests/donnee.js` recalé sur la place | chute à **0,000 px** de la visée, roulé dans la tolérance (±5 % + la perte au seuil d'arrêt), durée de vol exacte à l'image près ✅ |
| Les bots restent distincts | `tests/bots.js` sur la place, 200 mènes par niveau | Fada **33 px** < Pointeur **44 px** < Fanny **82 px** (12, 16 et 30 cm) ; 29 à 120 ms par coup ✅ |
| Rien d'autre n'a cassé | les onze bancs | tous passent ✅ — chaque recalage est expliqué ci-dessous |

### Le jeu contre le prototype, mesuré

Même situation, captures `captures/proto-*.png` et `captures/jeu-*.png`, **les deux à la densité 2**, mesures sur les pixels rendus et ramenées en pixels CSS. Le cercle est relevé à une immobilité de **1,575 s**, où le battement de la concentration est à son minimum, donc plat : quelques millisecondes d'écart entre les deux bancs n'y changent plus rien.

| Repère | prototype | jeu | écart |
|---|---|---|---|
| Hauteur de l'horizon | 94,7 px | 90,1 px | **4,9 %** |
| Cochonnet, x | 192,8 | 192,8 | **0,0 %** |
| Cochonnet, y | 316,2 | 311,2 | **1,6 %** |
| Cochonnet, largeur | 4,0 | 4,0 | **0,0 %** |
| Cochonnet, halo | 16,5 | 16,5 | **0,0 %** |
| Largeur du terrain à la hauteur du cochonnet | 223,5 | 223,0 | **0,2 %** |
| Cercle « main posée », x | 194,8 | 194,5 | **0,2 %** |
| Cercle « main posée », y | 303,5 | 300,0 | **1,2 %** |
| Cercle « main posée », largeur | 29,0 | 27,5 | **5,2 %** |
| Cercle « main posée », hauteur | 7,0 | 7,0 | **0,0 %** |

**Les dix repères passent sous 10 %.** La hauteur du cercle se mesure liseré compris, sur une colonne décalée où ni le piquet ni le fanion ne passent : mesurée sur le seul remplissage, elle donnait 40 % d'écart, mais elle comparait alors deux choses différentes — le liseré de 2,6 px rogne une ellipse haute de sept pixels, et la tache jaune n'est pas la même des deux côtés selon que le fanion s'y raccroche ou non.

« Boule en vol » est pris **au même instant de vol des deux côtés** : 0,45 s après le départ. Côté prototype, qui intègre en temps réel, c'est une attente de 450 ms ; côté jeu, dont la physique avance d'un pas par image, c'est **exactement 27 images** — le banc gèle la livraison des images et n'en laisse passer que 27.

**Deux corrections venues de ces mesures.**

1. Toutes les cotes en pixels sortaient 1,147 fois trop grandes : le canvas était dessiné en 340 × 556 puis agrandi à 390 × 650. La fenêtre de jeu épouse désormais la boîte **au pixel CSS près** (`reglerVue` remplace `reglerLargeurVue`).
2. Le canvas du terrain est maintenant dessiné **à la densité de l'écran**, comme le prototype : sa taille en pixels vaut la taille CSS × la densité (plafonnée à 2,5) et le contexte est mis à l'échelle d'autant, si bien que tout le code de dessin continue de raisonner en pixels CSS. La conversion du doigt, elle, reste en pixels CSS. L'image est du même coup aussi nette que celle du prototype.
3. Le piquet et son fanion sont devenus de **vrais objets du monde** — 0,45 m de haut, fanion à 0,38 m et 0,16 m sur le côté, comme le prototype — au lieu d'un repère de 26 pixels. La vue du dessus garde son repère en pixels : vue d'en haut, un piquet vertical ne se verrait pas.

**Une correction venue de cette mesure.** Au premier relevé, toutes les cotes en pixels sortaient 1,147 fois trop grandes (halo du cochonnet 19,5 px contre 16,5, rayon minimal des boules, épaisseurs de trait) : le canvas était dessiné en 340 × 556 puis agrandi à 390 × 650. La fenêtre de jeu épouse désormais la boîte du terrain **au pixel CSS près** (`reglerVue` remplace `reglerLargeurVue`), et les cotes du prototype valent ce qu'elles disent. C'est ce qui a fait passer le halo de 18 % d'écart à 3 %, et la largeur du cercle de 2,7 % à 0.

### Ce qu'il a fallu recalibrer, et pourquoi

- **`tests/portees-reference.json` regénéré.** Il figeait les portées des deux anciens terrains ; ils n'existent plus. Il fixe maintenant celles de la place. `tests/vitesse.js` le compare toujours à ±2 %.
- **La fronde recalibrée** pour couvrir la place : de ~5,5 m à ~14,5 m de portée, jusqu'à la ligne de fond pour qu'une boule puisse encore s'y perdre (`tests/mortes.js` en dépend). Pas de calibrage fin : elle n'est plus là que pour comparer.
- **Seize sous-pas** au lieu de douze : la boule la plus rapide avance de 11,7 px par sous-pas, sous le rayon d'une boule (12,4 px). `tests/vitesse.js` compare désormais au rayon, qui est le vrai critère, et non à un 11 px hérité.
- **La glisse du tir** passe de 150-220 px à 240-310 px : elle vaut vTir × amorti × mu/(1−mu), et vTir a grandi avec le terrain.
- **`tests/bots.js`, `mortes.js`, `chrono.js`, `carreau.js`, `portees.js`, `tir.js`, `donnee.js`** : les cotes en dur (`T.L − 30`, rayons 11 et 6, distances d'essai) passent par `departDe(T)` et les rayons du prototype.

### Signalé, non corrigé

- **Le décor du village n'est pas repris** : le jeu dessine le ciel, les collines et la place, pas les façades, les platanes ni les fanions du prototype. La mission du lot 6 énumère le décor DU TERRAIN (sable, cailloux, lignes, cercle de lancer, ombres, traces), et le lot 7 remplace sol et décor par le « Décor enrichi ». Le refaire ici serait jeté dans la foulée. **À arbitrer si l'écart gêne à l'essai.**
- **La hauteur de la boule en vol est reconstruite**, pas transportée : le moteur ne porte pas de hauteur et le lot 1 interdit d'ajouter un champ à l'état partagé. On la déduit de la distance déjà parcourue, de ce qu'il reste de vol et de la vitesse — une parabole, pas la trajectoire exacte du prototype.
- **La secousse de la plombée** se déclenche sur `atterrit < 0,6`, qui distingue nettement la plombée (0,25) de la demi-portée (2,5) et de la roulette (3,0) : le corps ne dit pas quel coup l'a lancé, et on ne lui ajoute pas de champ.

## 🩹 Lot 6 bis — corrections après l'essai au téléphone *(mission-lancer-donnee.md)*

Essai de Flavio sur iPhone, vidéo du 16 décembre. Cinq points, tous corrigés.

1. **Marius est dans l'image.** La ligne d'aide du geste était posée en bas du terrain, par-dessus lui. Elle passe **en haut, sous la plaque**, et ne s'affiche plus que pendant le didacticiel ; ensuite un réglage personnel « Ligne d'aide » (`petanque.aide`, éteint par défaut) la rallume à la demande. Position et taille de Marius vérifiées contre le prototype : **identiques au pixel** (voir le tableau).
2. **Le retour de caméra ne saute plus.** Le saut ne venait pas de la fin du vol mais de la **bascule du suivi** : tant qu'une boule dépasse 0,6 px par image, la caméra la suit ; sous ce seuil, elle voulait d'un coup revenir en visée, et le lissage exponentiel du prototype part alors à sa vitesse maximale — la caméra se retournait d'une image à l'autre (pas de 82 cm après un pas de 17 cm, rapport 4,7). Le retour est devenu un mouvement à part (`retourNeuf` / `majRetour`, courbe d'Hermite de 1,4 s) qui **part à la vitesse qu'avait la caméra** et s'arrête en douceur. Et il a enfin quelqu'un pour le dessiner : hors vol et hors geste, rien ne redessinait — la caméra n'avançait que d'un pas par rendu React. Elle a maintenant sa boucle (`boucleCamera`), qui sert aussi après une visée abandonnée.
3. **La fluidité.** Le compteur `?mesure` du lot 7 est posé dès maintenant : images par seconde, pire image, et le coût de **chaque part du dessin**. Il a désigné le coupable du premier coup — le **chiffre du dos** du joueur, dessiné à taille flottante : le navigateur regravait le glyphe à chaque image (5,4 ms en moyenne, 59 ms la première fois, processeur ralenti ×4). Taille arrondie au pixel, le glyphe est gravé une fois puis relu : la part « joueur » tombe de 2,8–3,4 ms à 0,2 ms. Au passage, le dessin n'alloue plus par image (projection sans objet jeté — neuf cents cailloux par image —, ardoises réutilisées pour les polygones).
4. **Le cochonnet, comme en vrai.** Il n'emprunte plus la trajectoire de la demi-portée. Sa cloche est à lui (`volCochonnet`, θ = 46°, main à 0,80 m) : plus haute et plus lente qu'une boule, et il **s'arrête à un dixième de la distance** au-delà de la cible, jamais plus de 1,20 m. Le `cochVif` ne s'applique plus à la donnée. Il ne fait plus trembler l'image non plus : la secousse est réservée à la plombée.
5. **Après une relance, la place est vide.** La relance republiait l'état tel qu'il avait été reçu — **avec la réplique du dernier lancer de la mène précédente**, et ses boules. Tous les appareils la rejouaient, puis figeaient ce tapis huit secondes. Une ligne : `encore.replay = null`.

### Preuves du lot 6 bis

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| Marius est à sa place | captures côte à côte à densité 2, même canvas 390 × 650 (780 × 1300 pixels). **Au repos : identique au pixel** — peau x 224–393, y 1034–1215, 5 802 pixels des deux côtés, sommet de la tête y = 995. **Main posée** : centre 273,0 / 274,5 (0,5 %), largeur 233 / 236 (1,3 %), haut 1163 / 1164 (0,1 %), hauteur 137 / 136 (0,7 %), sommet de la tête 1110 / 1110. `captures/lot6bis-{proto,jeu}-{repos,posee}.png` |
| La ligne d'aide ne cache plus personne | `lot6bis-jeu-page-repos.png` (partie normale : aucune ligne, Marius entier), `lot6bis-jeu-page-tuto.png` (didacticiel : ligne en haut, sous la plaque), `lot6bis-jeu-page-aide.png` (réglage « Affichée » : ligne en haut, Marius entier) |
| Le retour ne saute pas | caméra relevée image par image (`MESURE.cameras()`), 89 images de l'arrivée au retour. **À la bascule : 18,57 cm → 16,44 cm, rapport 0,89** (avant : 17 cm → 82 cm, rapport 4,68). Plus grand intervalle 20,0 ms, plus grand pas 25,3 cm. Un seul rapport au-dessus de 2 sur toute la fenêtre (0,90 → 2,04 cm, ×2,26) : c'est l'image où la caméra **change de sens** et où le pas passe par son minimum — l'inverse d'un saut ; la variation de vitesse y vaut 1,3 cm, moins qu'à la bascule (2,1 cm) |
| La fluidité tient | Chrome, processeur ralenti ×4, densité 2, six coups. **Jeu : vol 59,7 images/s, retour 59,8** ; pire image 18,7 à 32,9 ms sur dix des douze fenêtres, 51,5 et 51,3 ms sur les deux autres. **Le prototype, mesuré dans le même banc : 57,8 à 60,0 images/s, pire image 19,4 à 50,4 ms.** Les pointes sont celles de la machine du banc — elles frappent toutes les parts du dessin à la fois (le sol à 21 ms quand il en coûte 1). La mesure sur iPhone revient à Flavio, avec `?mesure` |
| Le cochonnet s'arrête comme en vrai | `tests/donnee.js`, cibles de 6 à 10 m sans dispersion : arrêt à un dixième de la distance, **3,0 cm d'écart au pire** (le seuil d'arrêt), roulé d'au plus 0,97 m. Vol de 1,30 s à 7,5 m contre 0,99 s pour une demi-portée |
| La place est vide après une relance | état partagé relevé avant / après : réplique `1797406262659` (le dernier lancer de la mène précédente, trois boules) **avant**, `null` **après**, zéro boule, aucune réplique huit secondes plus tard. Captures : `lot6bis-relance-{avant,apres,8s}.png` (la mène jouée, puis la place vide). Vérifié aussi **avec deux clients** : `lot6bis-relance-deux-{avant,apres}.png`. Le défaut est reproduit sans le correctif pour comparaison : `lot6bis-defaut-{avant,apres,8s}.png` — la réplique survit et se rejoue |
| Rien d'autre n'a cassé | les onze bancs passent |

### Deux décisions prises en route

- **La boucle de caméra sert aussi à la visée abandonnée.** La mission ne parle que du retour après le coup, mais le même défaut existait quand on levait le doigt sans lancer : la caméra restait zoomée sur la cible et ne rentrait que par à-coups, un pas par rendu React. Même boucle, même mouvement.
- **Le banc sait maintenant mesurer pour de vrai.** Le banc de visée remplace `requestAnimationFrame` (sans quoi un onglet masqué ne rend plus) : une mesure d'images par seconde n'y voulait rien dire. D'où `?reel`, qui laisse l'horloge et la boucle du navigateur tranquilles, et `banc-chrome.py`, qui pilote Chrome par le protocole DevTools — c'est le seul chemin vers le ralentisseur de processeur. Les deux sont documentés dans BUILD.md et resserviront au lot 7.

### Signalé, non corrigé

- **Les deux premiers coups d'une partie paient l'échauffement** : compilation, caches de glyphes et de dégradés. Au processeur ralenti ×4, cela coûte une image à 50 ms. Le prototype fait de même. À revoir au lot 7 si l'iPhone le montre.
- **Les traces du sable restent calculées dans les deux vues.** La vue joueur n'utilise pas le calque de la vue du dessus, mais l'y laisser coûte 0,1 ms par image et garde le terrain juste si l'on change de vue en pleine partie.

## ⏱ Lot 6 ter — le temps et le roulé du prototype *(mission-lancer-donnee.md)*

Deuxième essai au téléphone, vidéo du 16 décembre. Deux défauts, deux corrections de fond.

### 1. Le temps est réel

La boucle du lancer exécutait **un pas de physique par image affichée**. Sur un écran qui n'en sort que 30, la partie tournait à mi-vitesse — d'où le cochonnet de cinq secondes de la vidéo. Elle exécute maintenant autant de pas fixes de 1/60 s que le temps écoulé en contient (un accumulateur, quatre pas au plus par image, le reste passe à l'image suivante). La **suite** des pas ne change pas : la simulation reste la même sur tous les appareils, seul le nombre d'états dessinés change. Le geste du bras, qui se comptait en images, se compte en secondes. Caméra, poussière et retour lisaient déjà le temps réel.

### 2. La physique du prototype, reprise

Le lot 1 demandait de retrouver la **longueur** du roulé du prototype avec le frottement du jeu — une vitesse multipliée par 0,9582 à chaque image. Même longueur, mais pas la même course : une exponentielle part vite et traîne, un freinage constant part doucement et s'arrête net. Une roulette à 2 m repartait du sable à 17,7 m/s au lieu de 4,6 — la vitesse d'un tir. D'où la boule envoyée dans le coin du fond, dans la vidéo.

Ce ne sont plus des lois à nous : ce sont celles d'`integrate` et `collide`, converties en pixels et en pas de 1/60 s.

- **Au roulé** : freinage constant, 1,55 m/s² pour une boule, 2,4 pour le cochonnet ; arrêt sous 3 cm/s. `muRoll`, `atterrit`, `stopSeuil`, `amorti`, `skidMu`, `skidSeuil` et `tirAjust` ont disparu.
- **À la chute** : la vitesse horizontale garde 1 − 0,9 sin²β (1 − 0,6 sin²β pour le cochonnet), β étant l'angle d'arrivée. Le corps emporte sa vitesse verticale au contact ; le moteur applique la loi.
- **Le rebond** : si la chute laisse plus de 0,6 m/s à la verticale, la boule rebondit. Seule la plombée le fait — et c'est lui qui explique qu'elle s'arrête seize centimètres au-delà du point posé et roule deux fois moins qu'on ne le croirait. Le rebond est rasant (trois centimètres de haut, moins qu'un rayon) : la boule peut encore en toucher une autre pendant, comme dans le prototype où les chocs se jouent en trois dimensions.
- **Aux chocs** : coefficient 0,5, séparation au prorata des masses inverses, masses du prototype (boule 1, cochonnet 0,04 — c'était 0,35).
- **Le tir** est balistique comme les autres coups (26°), et non plus une ligne droite à vitesse fixe. Une donnée posée sur une boule reste un tir au fer : elle mord le sable un sous-pas avant le point posé.

### 3. La boule part de la MAIN

Trouvé en superposant les courbes, et non prévu par l'ordre de mission. Le jeu lançait depuis le centre du cercle ; le prototype lance depuis la main — en avant **et sur le côté**, l'épaule droite. Il en découle trois choses qu'on n'avait pas : le vol est plus court de la longueur du bras, la boule arrive **de biais** (elle dérive donc en roulant : 67 cm sur une roulette de 6,6 m), et surtout la balistique se calcule sur la vraie distance volée. Sans ce décalage, le vol partait 0,6 % trop vite et le roulé finissait vingt centimètres trop loin. L'orientation du lanceur dépend de la main, qui dépend de l'orientation : le prototype résout ce petit point fixe en trois tours, `mainDe` fait pareil, au même nombre de tours.

### 4. Ce qui ne change pas

Le cochonnet garde la cloche et l'arrêt du lot 6 bis (un dixième de la distance, 1,20 m au plus) : seule sa vitesse au sol est recalculée pour le nouveau freinage — à 1 mm près. La fronde garde ses portées. Les règles de jeu ne bougent pas.

### Preuves du lot 6 ter

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| Le temps est réel | le même lancer, dans Chrome, à **60, 30 et 20 images par seconde** (`?reel&images=30`), sans dispersion : demi-portée à 4 m **159 pas / 2,650 s** aux trois cadences, suite des pas identique au bit près ; roulette à 2 m 193 / 192 / 192 pas (3,217 / 3,200 / 3,200 s) ; cochonnet à 7,5 m 176 / 175 / 175 pas. **Positions finales identiques à 0,000000 px.** Le pas d'écart est le dernier, celui où plus rien ne bouge |
| Le roulé est celui du prototype | relevé image par image **dans le prototype en marche** (`banc-chrome.py releve`), pas une table. Vitesse juste après la chute : écart **0,0 à 0,9 %** sur cinq coups ; longueur du roulé **0,0 à 2,0 %** ; durée du roulé **0,0 à 4,5 %**. Ces valeurs sont inscrites dans `tests/donnee.js` : le banc les revérifie à chaque exécution |
| Le lancer a la durée du prototype | demi-portée à 4 m **2,633 s** contre 2,617 (0,6 %), roulette à 2 m **3,250** contre 3,233 (0,5 %), plombée à 6,5 m **2,133** contre 2,133 (0,0 %), plombée à 6 m **2,033** contre 2,033 (0,0 %). Le tir à 7,5 m fait 2,450 contre 2,367 (3,5 %) : il meurt sur la ligne de fond, et une boule morte s'arrête net |
| Les courbes se superposent | position et vitesse relevées à chaque image, recalées sur la chute (datée au millième des deux côtés) : **vitesse à 0,02 à 0,06 m/s près** (0,4 à 7,2 % — le pourcentage s'affole quand la boule ne roule plus qu'à 30 cm/s), **position à 2,0 à 9,2 cm** sur des lancers de 4 à 14 m. Les images de contact sont écartées : interpoler à travers une marche n'a pas de sens, et on le compte |
| Les chocs sont ceux du prototype | trois situations rejouées des deux côtés — **voir le tableau ci-dessous** : 4 à 15 cm sur la boule lancée et la boule touchée, mais 1,47 m sur le cochonnet poussé et 99 cm sur la boule tirée. Écart assumé, expliqué plus bas |
| Sur le téléphone | pour Flavio, avec `?mesure` |
| Rien d'autre n'a cassé | **les onze bancs passent**. Portées de la fronde : écart de 0,2 à 0,5 % avec celles d'avant le lot (tableau ancien/nouveau dans `tests/portees.js`). Bots : Fada 30 px < Pointeur 39 px < Fanny 64 px — ils sont même un peu plus précis qu'avant (33 / 44 / 82) |

### Les chocs, prototype contre jeu

| Situation | Corps | Prototype (x, z) | Jeu (x, z) | Écart |
| --- | --- | --- | --- | --- |
| Demi-portée qui touche une boule | boule touchée | −0,217 / 6,326 | −0,142 / 6,368 | 8,5 cm |
| | boule lancée | −0,048 / 5,610 | −0,087 / 5,596 | 4,1 cm |
| Roulette dans le groupe du cochonnet | cochonnet | −0,735 / 7,531 | −0,784 / 9,005 | **1,47 m** |
| | boule lancée | −0,832 / 8,513 | −0,711 / 8,431 | 14,7 cm |
| | boule de côté | −0,449 / 7,874 | −0,500 / 7,850 | 5,6 cm |
| Tir au fer | boule tirée | −0,175 / 13,756 (morte) | −0,155 / 12,770 | **99 cm** |
| | boule lancée | −0,001 / 7,519 | −0,016 / 8,031 | **51 cm** |

### Écarts assumés

1. **Les chocs restent dans le plan.** Le prototype les résout en trois dimensions : quand la boule tirée touche la cible, elle descend encore à 5,4 m/s et une part de l'impulsion part vers le sol — d'où le carreau sec du prototype (la lanceuse s'arrête net) là où le jeu lui laisse le quart de sa vitesse, soit cinquante centimètres de roulé. Le GENRE de résultat est le bon (carreau, cible envoyée jusqu'à la ligne de fond), le centimètre ne l'est pas. Le reprendre voudrait dire porter une hauteur dans l'état partagé et refaire `collide` en trois dimensions : c'est un lot à soi.
2. **Un choc amplifie les quelques centimètres d'écart de trajectoire.** Le cochonnet fait quatre centimètres de large : cinq centimètres d'écart sur la ligne d'approche, et c'est un plein fer qui devient une frôlée. Les 1,47 m du tableau sont ce grossissement, pas une loi différente — la boule lancée, elle, s'arrête à 15 cm près.
3. **Les courbes se superposent à 2–9 cm, pas à 5.** L'écart maximal tombe toujours autour de la chute, où une fraction d'image sépare les deux moteurs : à 7,7 m/s, une demi-image vaut six centimètres. Hors de ces images-là, la vitesse colle à 2 à 6 cm/s près.
4. **Trouvé en passant, corrigé : deux joueurs pouvaient recevoir le même identifiant.** Il était fait de la milliseconde et d'un tirage sur mille ; à neuf joueurs, une table sur trente voyait deux identités se confondre — même identifiant, donc même numéro de maillot, et le jeu ne les distinguait plus. C'est ce qui faisait échouer `tests/figures.js` une fois sur quinze. Trente bits de hasard : trente exécutions d'affilée sans un échec.
5. **La durée du vol se mesure mal côté prototype.** Son premier état relevé est déjà une image après le lâcher : les « chute (s) » du tableau en héritent d'un biais systématique de 2 à 5 %. Les durées de roulé et les durées totales, elles, sont datées des deux côtés et tombent à 0,0 %.


## 🏹 Lot 6 quater — le départ immédiat et le rebond *(mission-lancer-donnee.md)*

Troisième essai au téléphone, vidéo du 16 décembre. Deux défauts, deux corrections — aucune n'a demandé de passer à la 3D.

### 1. La boule part tout de suite

Entre le doigt levé et le départ de la boule, l'écran restait figé 1,2 s. Mesuré avec les jalons du compteur `?mesure` (ajoutés pour ça) : la moitié était le `startAt` de 600 ms, l'autre moitié la relecture de l'état partagé — un aller-retour Firebase — pendant laquelle **plus rien n'était dessiné**, le rendu principal se taisant dès que `animating` passe à vrai.

Trois corrections :

- **L'élan du bras du prototype**, 0,22 s, commence à l'instant du lâcher et tient l'écran : le bras part de sa position de concentration (−0,9 rad) vers l'angle du coup, en `lerp(a0, a1, k²)` comme `elancer`. La caméra, elle, ne bouge pas pendant l'élan : elle garde sa visée et ne repart qu'avec la boule.
- **`startAt` = lâcher + 0,22 s.** L'élan sert de délai de propagation : ce n'est plus une attente en plus, c'est le geste.
- **La relecture de l'état court PENDANT l'élan**, au lieu de le précéder. Elle reste (c'est elle qui empêche deux joueurs de lancer en même temps), mais elle ne retient plus l'image.

Et le premier pas de physique appartient désormais au top départ, pas à l'image d'après — sans quoi la boule attendait encore une image dans la main.

### 2. Le rebond de la plombée

Le lot 6 ter a donné à la plombée le rebond du prototype. Mais la hauteur DESSINÉE était reconstruite comme si la boule faisait toujours son grand vol depuis le cercle : vitesse faible, distance grande, la formule rendait **4,38 m de haut pour un rebond de 3 cm**. Et la caméra de vol, qui monte avec la boule (1,75 m + 0,55 × hauteur), bondissait de 2,34 m en une image.

La hauteur se calcule maintenant **à l'envers, depuis la chute** : le corps emporte déjà `vz`, sa vitesse verticale au moment où il touchera le sable, et `air`, ce qu'il lui reste à parcourir. À `u` images de la chute, la hauteur vaut `r + vz·u − g·u²/2`. Exact, et la même formule pour le grand vol que pour le rebond — qui n'est qu'un petit vol de trois centimètres. Les corps sans vitesse verticale (la fronde) gardent l'ancienne reconstruction.

### Preuves du lot 6 quater

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| La boule part tout de suite | `?mesure`, Chrome, processeur ralenti ×4, six lancers : **le bras part 7 à 12 ms après le doigt levé**, la boule quitte la main à **221–231 ms** (le top), la première image du vol est calculée à **221 à 251 ms** (médiane 225). **Avant : 611 à 644 ms** (médiane 638), écran figé du début à la fin |
| Ce qui coûte au lâcher | avant / après, au ×4 : état relu **1–12 ms** (lecture locale du banc ; sur le téléphone, c'est l'aller-retour réseau, qui court maintenant pendant l'élan), annonce envoyée **1–12 ms**, premier pas de physique **≈1 ms**. Le reste est l'élan, 220 ms, voulu |
| Les appareils restent ensemble | deux clients : B apprend le lancer **3,87 s** après A (le banc n'a pas de flux temps réel, il sonde toutes les 4 s ; le vrai jeu pousse en ~200 ms), part aussitôt, **reprend 2,68 s sur le temps réel** (quatre pas par image) et s'arrête **au même endroit au bit près** — 214 pas contre 215, écart 0,000000 px. Même résultat avec 500 ms de retard ajouté sur ses lectures |
| Le rebond reste au sol | plombée à 6,5 m, image par image contre le prototype : **2,6 cm d'écart** sur la hauteur dessinée en fonction du chemin parcouru (11,1 cm en fonction du temps — c'est la demi-image qui sépare les deux échantillonnages, et la boule descend alors à 7,5 m/s). Sommet du rebond **3,0 cm contre 2,9**, durée 0,167 s contre 0,150 (une image d'échantillonnage) |
| La caméra ne saute plus | pendant le rebond elle reste entre **1,775 et 1,791 m** ; son plus grand pas sur tout le vol vaut **6,8 cm par image**. **Avant : 1,77 à 4,16 m, un pas de 2,34 m** |
| Rien d'autre n'a cassé | les onze bancs passent |
| Sur le téléphone | pour Flavio, avec `?mesure` |

### Ce qui reste

- **La relecture de l'état partagé peut encore retarder le vol sur le téléphone.** Elle court pendant l'élan, donc l'écran vit ; mais si l'aller-retour Firebase dépasse 220 ms, le vol attend d'autant. Le supprimer voudrait dire lancer sur l'état local et ne vérifier qu'après — au risque que deux joueurs lancent en même temps. À arbitrer si l'essai au téléphone le montre encore.


## 🌐 Lot 6 quinquies — ne jamais attendre le réseau, et la caméra du prototype au lâcher *(mission-lancer-donnee.md)*

Quatrième essai au téléphone, 19 h 24, iPhone en 4G avec un VPN. Deux défauts, et un ajout de Flavio en cours de route : la fin du lancer attendait le réseau elle aussi.

### 1. Un lancer ne demande plus rien au réseau — ni avant, ni après

**Avant.** Au lâcher, le jeu relisait la partie sur Firebase avant de construire la boule ; à l'arrêt, il la relisait encore avant de publier et de rendre la main. En 4G avec un VPN, chaque aller-retour dure une demi-seconde : le vol partait en retard, puis rattrapait le temps perdu en accéléré — d'où le cochonnet qui apparaissait déjà haut en l'air.

**Maintenant.** Le lancer part de l'état local, que le flux temps réel tient à jour. L'annonce est envoyée sans qu'on l'attende. À l'arrêt, l'état est posé à l'écran, la main rendue, et la publication part dans la foulée. La relecture se fait **après**, et sert à deux choses :

- **les joueurs arrivés pendant le vol** : on vient d'écrire par-dessus leur arrivée, on les remet et on republie — personne ne perd sa place pour un vol de trois secondes ;
- **deux appareils qui ont lancé la même boule** : chacun a écrit l'état ENTIER, construit sur le même tapis de départ, avec une boule de plus et un décompte de moins. Rien ne s'additionne : la dernière écriture l'emporte, et il reste à adopter ce que Firebase détient pour que les deux écrans finissent pareil. `integrer` rejoue au passage le lancer qu'on n'a pas vu.

**Et le rattrapage accéléré disparaît.** Un appareil qui apprend le coup en retard le joue à sa vitesse, en retard. La boule part de la main ; elle n'apparaît jamais déjà en l'air.

### 2. La caméra du prototype au lâcher

Elle restait figée sur la visée pendant l'élan, puis sautait d'un coup à la caméra de vol. Maintenant, dès que la boule est construite — quelques millisecondes après le doigt levé — la caméra glisse de la visée vers **la caméra de vol**, et le zoom revient à 1 avec la loi du prototype (`lerp(zoom, 1, 1 − e^(−3·dt))`), de part et d'autre de la transition.

Trois détails ont fait la différence entre « ça glisse » et « ça glisse sans à-coup » :

- la courbe **arrive en mouvement**, à la vitesse de la boule, et non à l'arrêt ;
- elle arrive **là où le suivi se tient vraiment** : un lissage de position traîne derrière sa cible d'une longueur fixe, `v·dt/(1 − e^(−k·dt))`. Viser la position idéale faisait ralentir la caméra presque à l'arrêt au moment du départ, le temps que le lissage reprenne son retard ;
- ce qui **reste de l'image** quand la courbe se termine en son milieu est donné au lissage ordinaire, sinon cette image-là n'avance qu'à moitié.

### Preuves du lot 6 quinquies

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| Le lanceur n'attend pas le réseau | six lancers dont un cochonnet, **800 ms de latence ajoutée à chaque lecture ET chaque écriture**. Processeur à vitesse normale : la boule quitte la main à **221 à 223 ms** (médiane 222) — c'est l'élan du prototype, 220 ms, et rien d'autre : **le réseau ne coûte plus une milliseconde**. Processeur ralenti ×4 : 222 à 344 ms (médiane 283), l'écart étant l'ordonnancement des images d'un navigateur au quart de sa vitesse |
| Ce que le jeu ajoute, lui | du doigt levé à la boule construite : **0 à 38 ms**. De la boule arrêtée à la main rendue : **0,1 à 12,3 ms** — la publication et la relecture sont parties derrière |
| Le vol n'est jamais rattrapé en accéléré | sur ces lancers, l'avance de la simulation sur le temps réel reste de **+17 à +78 ms**, soit un à quatre pas — le plafond d'une image, jamais un rattrapage. Chez un second client qui reçoit l'annonce en retard : **217 pas en 3,583 s** pour 3,617 s de simulation, et la même arrivée que le lanceur **au bit près** (écart 0,000000 px) |
| La caméra ne saute plus | pas et vitesse relevés image par image, du lâcher à l'arrêt, sur six lancers : **aucun saut**. Le seul rapport supérieur à 2 tombe à chaque fois sur l'image où la caméra **change de sens** (fin du roulé, début du retour) et où le pas passe par son minimum — l'inverse d'un saut |
| Le zoom suit le prototype | taux de décroissance mesuré **3,005 à 3,041 par seconde** contre 3,000 pour le prototype ; courbes superposées, écart maximal **0,002 à 0,013** sur une course de 1,45 à 1 (0,5 à 2,9 %) |
| Un conflit se règle proprement | A lance ; 50 ms plus tard B écrit son annonce par-dessus. Après coup : **une seule boule de plus sur le terrain** (2 → 3), **un seul décompte** (3 → 2), une seule réplique, `enCours` retombé, et **les deux écrans sur le même état** |
| Rien d'autre n'a cassé | les onze bancs passent |
| Sur le téléphone | pour Flavio, en 4G, avec et sans VPN, avec `?mesure` |

### Ce qui reste

- **Le banc n'a pas de flux temps réel** : son second client découvre les lancers par le sondage, toutes les quatre secondes. Le conflit à 50 ms se prouve donc au niveau de ce que les deux appareils se disputent vraiment — l'état partagé —, pas en laissant deux boucles de jeu tomber au même instant.
- **Les mesures au processeur ralenti ×4 sont bruitées** par la machine du banc : d'une série à l'autre, la même mesure va de 222 à 344 ms. Le chiffre qui ne bouge pas, lui, c'est celui du jeu : 0 à 38 ms au lâcher, 0,1 à 12,3 ms à l'arrêt.

## 🧷 Lot 6 sexies — c'est Firebase qui dit qui a lancé le premier *(mission-lancer-donnee.md)*

Trou trouvé à la vérification du lot 6 quinquies. Quand deux appareils lançaient la même boule, chacun écrivait son résultat, et le perdant n'adoptait celui de Firebase que si sa propre version — **l'heure de son téléphone** — était plus petite. Or Firebase garde la dernière écriture **arrivée**, et l'ordre d'arrivée n'est ni l'ordre de départ ni celui des horloges. Avec deux latences différentes, ou deux horloges décalées, le perdant gardait sa boule et les écrans divergeaient. Cas réels : le lancer automatique d'un absent contre l'absent qui lance au dernier moment ; un bot lancé par l'hôte et par un autre appareil.

### 1. La réservation

Au lâcher, en même temps que l'annonce et sans l'attendre, l'appareil **réserve la boule** : une écriture qui ne passe que si la place est vide (`if-match: null_etag`), à `petanque/lancers-<code>/<version du tapis de départ>` — à côté du nœud de la partie, que `saveGame` réécrit en entier, pas dedans. Le premier arrivé l'obtient. Les autres reçoivent un refus (412) qui contient la fiche du gagnant, donc **son lancer** : le perdant n'a rien à attendre du flux, où sa propre annonce a pu recouvrir celle du gagnant.

- **Réservation obtenue** : rien ne change.
- **Réservation refusée** : l'appareil n'écrit plus rien pour ce lancer. Il arrête son vol et joue celui du gagnant depuis le début, à vitesse normale, comme un second client, avec un mot sur l'ardoise : « Fanny a lancé en même temps : c'est son lancer qui compte. »
- **Réponse pas encore arrivée à l'arrêt** : l'état s'affiche et la main est rendue comme avant ; la publication part quand la réponse arrive. Si c'est un refus, le résultat affiché est effacé et le lancer du gagnant rejoué.
- **Pas d'arbitre** (règles de la base, réseau coupé, fiche illisible) : le lancer vaut comme avant ce lot. Seul un refus explicite, avec la fiche d'un autre lancer du même tour, fait un perdant : **on ne bloque jamais une partie faute d'arbitre.**
- Les réservations d'une partie sont effacées à la nouvelle partie (au lancement, et au retour au salon).

### 2. Les versions

- **L'annonce d'un lancer ne doit plus rien à l'horloge** : elle porte la version du tapis de départ, plus un. Deux annonces parties du même tapis ont donc la même version : un appareil qui a reçu l'une ignore l'autre.
- **Le résultat se numérote au moins deux crans au-dessus du tapis de départ**, et au-dessus de tout ce que l'appareil a vu passer pendant le vol, même ignoré. Aucun appareil ne peut ignorer le résultat du gagnant, quelle que soit l'heure que croit avoir chaque téléphone.
- La comparaison `frais.rev > st.rev` a disparu. La fusion des joueurs arrivés pendant le lancer reste.

### 3. La base ne reste pas sur une vieille annonce

Trouvé par le banc, pas prévu par la mission : quand le réseau du perdant est plus lent que le vol du gagnant, **son annonce arrive à la base après le résultat** et le recouvre. Les appareils l'ignorent (version plus basse), mais la base restait sur « lancer en cours » jusqu'au coup suivant — trente secondes sur le banc, le temps que le chronomètre relance. Maintenant, l'appareil qui tient la boule remet son résultat dès qu'il voit passer un état plus ancien que le sien : 100 ms sur le banc.

### Preuves du lot 6 sexies

Le banc est neuf : `banc-concurrents.html`. Trois clients (A, B, et C qui regarde), une **base de banc qui sert les écritures dans l'ordre où elles arrivent**, refuse une écriture conditionnelle et pousse chaque changement par un flux ; une latence et une horloge **par client**. Les deux lâchers partent du lancer automatique du chronomètre, avec un hasard fixé.

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| Le banc voit le trou | les quatre cas de la mission joués sur **ab3a477** (plus le seul crochet du banc) : **quatre échecs**. La base finit sur la boule de A, les écrans de A et B sur celle de B ; C suit l'un ou l'autre selon le cas |
| Deux lancers concurrents finissent pareil partout | A à 800 ms, B à 50 ms ; A puis B à 50 ms, B puis A à 50 ms ; les mêmes avec l'horloge de B avancée de 2 s. **Quatre cas sur quatre** : B obtient la boule (réponse en 50 ms), A est refusé (800 ms, en plein vol), et A, B, C et la base finissent sur le même état — une seule boule de plus, un seul décompte de moins, plus rien en cours |
| Et dans les coins | cinq cas de plus, tous réussis : **le refus arrive après l'arrêt** (A à 3,5 s : son résultat était déjà à l'écran, il est effacé ; son annonce recouvre le résultat de B, que B remet) ; **latences égales** (le premier à lancer gagne) ; **l'annonce du perdant arrive la première** (C regarde le mauvais lancer, puis le bon) ; **cochonnet** mis en jeu par le gagnant ; **cochonnet raté par le gagnant** alors que le perdant l'avait réussi (on relance, partout) |
| Sur la vraie base | en ligne (f132c6a), Chrome, vrai flux temps réel, 17 décembre. **Vérification préalable** : l'écriture `if-match` passe (200 sur place vide), la seconde est refusée (412) et **la fiche en place se lit dans le refus**. **Les neuf cas : neuf réussis.** Dans les quatre de la mission, B obtient la boule en 740 à 830 ms (c'est l'aller-retour réel jusqu'à la base), A est refusé à 1,5 s, en plein vol ; A, B, C et la base finissent pareil. Refus après l'arrêt : A est refusé à 4,3 s, son résultat déjà à l'écran est effacé. **Reste Safari sur iPhone** : ouvrir la page et toucher « Vérifier la réservation » |
| Le lanceur n'attend toujours pas le réseau | six lancers dont un cochonnet, 800 ms de latence ajoutée. La boule quitte la main à **220,4 à 221,0 ms** (ab3a477, même banc : 220,4 à 220,7). Processeur ralenti ×4 : 223,9 à 233,1 ms (ab3a477 : 221,9 à 234,0). La réponse de Firebase arrive à 801 ms, en plein vol. De la boule arrêtée à la main rendue : 0,2 à 1,9 ms |
| La réservation, pièce par pièce | `tests/concurrents.js`, douzième banc : chaque réponse possible de la base (place vide, place prise, réponse perdue puis refus par sa propre fiche, refus illisible, fiche d'un autre tour, refus des règles, réseau coupé, erreur du serveur), le premier ARRIVÉ qui gagne dans les deux sens, les versions avec un téléphone en retard d'une heure |
| Rien d'autre n'a cassé | les onze bancs passent, et le douzième |

### Décisions prises en route

- **La place porte la version du tapis** (`rev`), comme la mission le proposait. Elle ne peut pas resservir : une réservation oubliée ne bloquera jamais un lancer d'une autre partie.
- **La place est sous `petanque/`, pas à la racine.** La première version la mettait à `petanque-lancers/…` : la vérification en ligne a répondu 401, les règles de la base n'ouvrent que la branche `petanque/`. Le jeu s'est alors comporté comme prévu sans arbitre — comme avant le lot. La place est maintenant `petanque/lancers-<code>/…` : préfixe en minuscules, alors qu'un code de partie est toujours en majuscules, donc aucune partie ne peut porter ce nom.
- **Six secondes par essai pour la réponse**, deux essais, puis une simple lecture de la place. Quatre secondes ne suffisaient pas : sur la vraie base, un refus par un réseau à 3,5 s revient en 4,3 s. Sans réponse au bout du compte, le lancer vaut comme avant le lot.
- **À la relance du cochonnet, l'état est posé sur l'appareil tout de suite**, comme pour un résultat. Avant, l'appareil attendait le retour de sa propre écriture pour savoir que la table était libre.
- **Deux lancers de suite du même appareil, le premier sans verdict** (réseau plus lent qu'un vol) : le second part quand même — on ne retient pas le joueur — mais rien de lui n'est écrit tant que le premier n'est pas réglé. Si le premier est effacé, le second l'est aussi.
- **Un lancer rejoué depuis un état qui est déjà un résultat ne fige plus l'écran huit secondes** à attendre un résultat qui est déjà là. Cela arrivait à tout appareil qui manquait une annonce ; avec ce lot, cela arrive aussi à celui qui a regardé le lancer d'un perdant.
- **Un crochet pour le banc** : `window.BANC.lancerAuto()` déclenche le lancer automatique du tour en cours, par l'appel même du chronomètre. Il n'existe que si la page définit `window.BANC` — le jeu en ligne ne l'a pas.

### Signalé, non corrigé

- **Un troisième appareil peut regarder d'abord le lancer du perdant**, si l'annonce du perdant arrive avant celle du gagnant. Il voit alors les deux lancers l'un après l'autre et finit sur le bon état. Lui dire lequel compte demanderait une lecture de plus à chaque annonce.
- **Deux appareils qui ne sont pas sur la même version du même tapis ne sont pas départagés** : si une écriture qui ne joue rien (un joueur qui rejoint, une tournée) est en route au moment exact où les deux lancent, ils visent deux places différentes. Il faudrait une clé faite du tour et non de la version, avec un compteur de relances dans l'état partagé.
- **Le lanceur disparu qui revient** : passé 8 s sans résultat, un autre appareil relance la boule depuis l'annonce — donc depuis une autre version. Si le premier lanceur reparaît et publie, les deux résultats se disputent comme avant ce lot.
- **Les autres écritures** (`mutate` : tournée, pause, équipe) relisent la base puis réécrivent tout : elles peuvent encore recouvrir un résultat arrivé entre-temps.
- **Les réservations d'une partie abandonnée restent dans la base**, comme la partie elle-même. Quelques centaines d'octets par lancer.

## 🪃 Lot 7 — livraison 1 : la fronde et la vue du dessus s'en vont *(mission-lancer-donnee.md)*

Première des cinq livraisons du lot 7. Le lancer à la Donnée devient le seul lancer, la vue du joueur la seule vue. **Rien du ressenti du lancer ne bouge** : caméra, geste, physique, règles, figures et interface sont inchangés, et les résultats de lancer sont identiques au bit près (voir l'empreinte, ci-dessous).

### Ce qui est parti

| Ce qui est retiré | Où |
| --- | --- |
| **La fronde** : `corpsLance`, `gesteFronde`, `simulerCoup`, les constantes `FRONDE_MU`/`FRONDE_GLISSE`/`porteeFronde`/`volFronde`, les cotes de terrain qui ne servaient qu'à elle (`vPoint`, `volPoint`, `volCoch`, `cochVif`, `airMin`, `airTir`, `angleMax`), les états `angle`/`power`/`mode`/`geste` et le tirage au hasard avant chaque coup | `App.jsx` |
| **La vue du dessus** : `drawField` (248 lignes), `fenetreDessus`, `terrainDepuisCanvas`, la mini-carte, le sable en tuiles (`tuileSable`, `motifDuSable`, `nuancesDuSable`), le calque de traces 2D (`calqueTraces`, `marquerTraces`, `marquerImpact`, `marquerPose`, `fusionnerTraces`, `estomperTraces`), les boules 2D (`paletteBoule`, `dessinerBoule`, `spriteOmbreBoule`), le voile de lumière et l'ombre de platane 2D | `App.jsx` |
| **Les réglages** « LANCER : Donnée / Fronde » et « VUE DU TERRAIN : De dessus / Joueur » ; `petanque.lancer` et `petanque.vue` ne sont plus lus | options de la partie |
| **Le didacticiel de la fronde** (trois étapes et leurs trois dessins) et sa section « Le geste » dans l'écran d'aide | `Didacticiel`, `PanneauAide` |
| **Quatre bancs qui ne mesuraient qu'elle** : `tests/portees.js`, `tests/tir.js`, `tests/vitesse.js`, `tests/carreau.js`, et la référence `tests/portees-reference.json` | `tests/` |

Au passage : la section « Les terrains » de l'écran d'aide parlait encore de *Classique* et de *Long 10 m* avec sa mini-carte — deux choses parties au lot 6 et à cette livraison. Elle est retirée.

### Ce qui a dû changer, faute de fronde

- **Le lancer automatique du chronomètre.** Il partait jusqu'ici d'un couple (angle, force) tiré au hasard — la fronde. `lancerDuChrono` rend maintenant *toujours* un lancer à la donnée : avec une cible posée, celle de l'instant et sa concentration, inchangé ; **sans cible posée, la zone de chute du coup en cours** (là où la caméra regardait déjà), **main libre — s = 1,7, la plus grosse dispersion du jeu**. Même chose pour le lancer d'un absent par un autre appareil, et pour `window.BANC.lancerAuto()`.
- **Le temps de lancer** est 30 s pour tout le monde (les 20 s de la fronde sont parties avec elle).
- **Le bouton « LANCER LE COCHONNET »** n'existait qu'à la fronde ; il ne reste que la plaque « Pose le cochonnet ».
- `tests/mortes.js` pose maintenant son corps de départ à la main (position, vitesse) au lieu de passer par `corpsLance` : les règles qu'il vérifie — une boule qui franchit une ligne garde sa vitesse, s'arrête contre la planche, ne compte ni au score ni pour le tour — n'ont rien à voir avec la fronde.
- Le contrôle « aucun sous-pas plus long que le rayon d'une boule » (pas de tunnel) quittait le jeu avec `tests/vitesse.js` : il est repris dans `tests/donnee.js`.
- `tests/visee.js` passait par la fenêtre de la vue du dessus pour convertir doigt ↔ terrain. Il passe maintenant par `deprojeter`/`projeter` de la vue joueur — ce que fait le jeu. Une assertion a changé de forme : « la cible suit le doigt au pixel » se vérifie **à l'écran** et non plus en coordonnées terrain, la perspective faisant que dix pixels de doigt ne sont pas dix pixels de terrain.

### Preuves de la livraison 1

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| La fronde et la vue du dessus sont parties | `grep -i fronde` et `grep dessus` sur `App.jsx` et `vuejoueur.js` : plus une référence au code ni aux réglages, seulement les mots français « au-dessus ». `App.jsx` passe de **5 621 à 4 626 lignes** |
| Une partie ancienne qui les avait choisies se charge et se joue | `petanque.lancer = "fronde"` et `petanque.vue = "dessus"` posés dans le `localStorage`, puis rechargement : le jeu s'ouvre en vue joueur, à la donnée, et joue (cochonnet posé, relance d'un cochonnet trop loin, boule jouée). Les deux réglages restent dans le `localStorage`, simplement ignorés — rien dans l'état partagé ne les a jamais portés |
| Mêmes résultats de lancer, au bit près | banc neuf `tests/empreinte.js` : **72 lancers** (quatre coups × six distances × trois écarts latéraux) rejoués pas à pas sur un tapis de trois corps, plus les tirages de dispersion ; toutes les positions finales imprimées en hexadécimal. **Fichier identique avant et après** (`d079684cb955f7c89b351641320b0b05`) |
| Les bancs passent | **neuf bancs Node** (chrono, pause, figures, mortes, donnée, visée, concurrents, empreinte, bots) : tout passe. `banc-concurrents.html` : voir la correction ci-dessous |

> **Correction (livraison 2).** J'avais écrit ici « `banc-concurrents.html` : huit cas sur huit réussis ». **C'était faux : le banc a neuf cas**, et le neuvième — « Cochonnet : le gagnant le rate, on relance » — **échouait**. Je l'avais lancé depuis le panneau du navigateur, qui se masque entre deux appels et gèle `requestAnimationFrame` : la page n'avait affiché que huit verdicts, et j'ai pris ce compte pour un total. La cause réelle est dans la livraison 1 : le lancer automatique visait la zone de chute du coup, donc le cochonnet automatique tombait TOUJOURS dans la zone légale, et le cas ne pouvait plus se produire. Vérifié depuis, à l'identique : **6135f9f fait 9 sur 9**, la livraison 1 fait **8 sur 9**. Corrigé à la livraison 2 (nouveau levier du banc), qui refait **9 sur 9**. Le banc se pilote maintenant par `banc-chrome.py concurrents`, dans un onglet visible — plus de faux échecs.
| Le poids | `app.js` passe de **157 320 à 136 575 octets** (−13,2 %) |
| La fluidité n'a pas bougé | `banc-chrome.py mesure 4 6` (processeur ralenti ×4, densité 2, six coups), avant et après dans la même session. **Après** : vol 60,3 à 61,6 i/s, pire image 18,7 à 40,4 ms ; retour 59,8 à 60,2 i/s, pire 19,9 à 29,8 ms. **Avant (6135f9f)** : vol 59,4 à 61,8 i/s, pire 18,6 à 37,8 ms ; retour 59,1 à 60,1 i/s, pire 18,2 à 33,8 ms. Les parts `traces` (0,05 ms/image) et `fusion` ont disparu du relevé : le calque de traces 2D était peint à chaque image **même en vue joueur**, qui ne le lisait pas |

**Piège du banc de fluidité, à retenir pour les livraisons suivantes.** La **première** exécution de `banc-chrome.py` dans une session de travail est inutilisable : elle paie le démarrage à froid de Chrome et montre des pires images de 90 à 180 ms qui ne se reproduisent pas. Deux paires de mesures l'ont fait croire à une régression ; en inversant l'ordre (avant d'abord, après ensuite), le build du lot 7 est ressorti propre. **Mesurer toujours les deux builds en seconde position**, ou jeter la première exécution.

### À trancher avec Flavio

- **Le « lancer tout seul » du chronomètre est devenu bien meilleur qu'avant.** Un angle et une force tirés au hasard envoyaient la boule n'importe où ; la zone de chute du coup, même à main libre, la pose à quelques dizaines de centimètres du cochonnet. Un joueur qui laisse filer le temps est donc moins puni. Si ce n'est pas voulu, deux pistes : un `s` bien plus grand (la dispersion est linéaire en `s`), ou un point de chute tiré au hasard dans la zone légale.
- **Le relevé des parts du dessin (`?mesure`) compare le dernier coup des six**, et ce coup est tiré au hasard : les moyennes `sol`, `boules`, `dessin` d'une exécution à l'autre ne sont pas strictement comparables. Pour le coût par couche demandé par la mission (livraisons 3 et 4), il faudra fixer le coup mesuré.
- **`node_modules/`, `package.json` et `package-lock.json`** (créés par le `npm install` de BUILD.md) sont ajoutés au `.gitignore`. Le dépôt n'avait pas de manifeste et BUILD.md donne la commande d'installation à la main : rien n'est perdu, mais c'est un choix, à dire si tu préfères versionner le manifeste.

## 🎞 Lot 7 — livraison 2 : le dessin entre deux pas *(mission-lancer-donnee.md)*

Deuxième des cinq livraisons, dans le rendu 2D actuel : la boucle fournit désormais les positions **interpolées**, pour que la couche 3D (livraison 4) les reprenne telles quelles. Avec, en préalable, la correction de l'écart n° 1 de la livraison 1.

### 0. Écart 1 corrigé : le point de chute tiré au hasard

Sans cible posée, le chronomètre ne vise plus la zone de chute du coup : il **tire au hasard l'endroit où la boule doit S'ARRÊTER** (`cibleAuHasard`), **main qui tremble** (s = 1,95, le haut de la plage de `concentration`). `chutePour` donne ensuite le point de chute qui mène à cet arrêt, **sur la même direction**.

- **Boule** : l'arrêt est uniforme sur **toute l'aire de jeu** — de **2 m** du cercle à la ligne de fond, sur toute la largeur — **sans tenir compte du cochonnet**.
- **Cochonnet** : l'arrêt est tiré dans la zone **valable** (6 à 10 m), pour ne pas enchaîner les relances. Premier jet corrigé : convertir la seule composante en profondeur puis décaler latéralement allongeait le lancer de 17 cm au bord du terrain, et 1,9 % des cochonnets sortaient de la zone.
- Vaut aussi pour le lancer d'un absent par un autre appareil et pour `window.BANC.lancerAuto()`.

**Deux rédactions, deux lots de mesures.** La première version de l'ordre de mission faisait tirer le point de **CHUTE**. Livré ainsi d'abord (commit `1d38db3`), mesuré, montré à Flavio, puis changé sur sa décision : c'est l'**ARRÊT** qui est tiré. La cause de l'écart est que la boule ne s'arrête pas là où elle tombe — un « demi » posé à 10 m roule encore une dizaine de mètres et finit hors du terrain.

**La preuve demandée : 200 lancers du chrono sans cible posée**, par coup, cochonnet à 7,5 m (`tests/chrono.js`). L'étalon est la fronde, rejouée à part sur les sources de 6135f9f avec son propre tirage.

| Règle | Distance moyenne au cochonnet | Médiane | Boules mortes |
| --- | --- | --- | --- |
| **La fronde**, avant le lot 7 (étalon) | 3,19 m | 2,95 m | **10,0 %** |
| Livraison 1 : zone de chute du coup, s = 1,7 | 0,49 m | 0,49 m | 0,0 % |
| Écarté : CHUTE au hasard, s = 1,95 | 5,45 m | 6,87 m | 79,0 % |
| **Livré : ARRÊT au hasard · roulette** | **3,33 m** | 3,11 m | **17,0 %** |
| **Livré : ARRÊT au hasard · demi** | **3,38 m** | 3,37 m | **9,0 %** |
| **Livré : ARRÊT au hasard · plombée** | **3,30 m** | 2,95 m | **7,5 %** |
| **Livré : ARRÊT au hasard · tir** | **3,16 m** | 2,98 m | **5,0 %** |

Le cochonnet automatique, lui, est à relancer **7,5 %** du temps (la seule dispersion de la main qui tremble).

La boule s'arrête à **une quinzaine de centimètres** de l'endroit tiré : c'est la précision de `chutePour`, qui cherche la chute par dichotomie sur un modèle du roulé. Sur 3 000 lancers sans dispersion, aucune ne finit à plus de 1 cm hors de l'aire, et 3,6 % franchissent une ligne — celles visées au ras du bord.

### 1. Le dessin entre deux pas

La physique avance par pas fixes de 1/60 s ; l'écran, lui, ne tombe jamais juste. Tant que chaque image dessinait le **dernier pas joué**, une image qui n'en jouait aucun laissait la boule sur place, et la suivante, qui en jouait deux, la faisait sauter.

- Chaque image dessine les corps **entre le pas précédent et le pas courant**, au prorata de `accu / PAS_PHYS` (`corpsDessines`). Le pas N−1 est relevé juste avant chaque `stepPhysics` (`releverCorps`).
- **Le compte tombe juste** : après les pas d'une image, le temps de physique vaut N·P et l'accumulateur t − N·P ; dessiner entre N−1 et N à ce prorata revient à dessiner l'instant (N−1)·P + (t − N·P) = **t − P**. Le dessin accuse donc un pas de retard (16,7 ms), *toujours le même* — et c'est ce retard constant qui le rend lisse.
- **La caméra suit cette position dessinée**, pas celle du dernier pas : `avancerCamera` reçoit les mêmes corps que le dessin.
- Vaut pour **le lanceur et pour la réplique** (les deux boucles de physique), et pour les ombres, qui se dessinent à partir des mêmes corps.
- **La physique n'a rien vu** : mêmes pas, même suite, même résultat au bit près. `corpsDessines` ne rend que des copies, jamais rendues au moteur.
- **Deux bouts assumés** : avant 1/60 s de vol, l'instant t − P est antérieur au lancer — la boule est dessinée à la main, comme avant ; à l'arrêt, on montre le **tapis exact** et non l'instant t − P, pour que ce qui est à l'écran soit ce qui sera publié.
- `MESURE.dessine` relève, image par image, la position dessinée — le pendant de `MESURE.corps`, qui relève la physique pas par pas.

### Preuves de la livraison 2

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| **La boule ne tressaute plus**, vraie boucle d'images | banc neuf `banc-chrome.py tressaut`. Un seul lancer donne les deux séries : le dessin d'aujourd'hui, et celui d'avant reconstitué exactement (à l'image qui a joué N pas, l'ancien montrait le pas N). Sur 7 lancers de ~200 images : **AVANT, 9 à 51 images restent sur place** (4 à 23 %, le plus souvent une sur cinq), rapport brut jusqu'à ×4, rapport des vitesses jusqu'à ×11,3. **APRÈS : 0 image sur place, toujours**, rapport des vitesses **×1,02 à ×1,18** |
| … et hors navigateur, à plusieurs cadences | `tests/entredeuxpas.js` rejoue la boucle du jeu à 60,00 Hz, 60,10 Hz, 120 Hz et 30 images/s, gigue 1 à 2 ms. **0 image sur place, pire rapport ×1,03 à ×1,12** dans les cinq cas. Sans interpolation : 2 images sur place à 60,10 Hz, et **170 sur 341 à 120 Hz** — une sur deux |
| Le dessin est bien le temps réel retardé d'un pas | même banc, contre la table dense des pas : **1,2 × 10⁻¹² px** d'écart, aux cinq cadences |
| La physique ne change pas | même banc : même nombre de pas et même point d'arrêt **au bit près** avec et sans interpolation, aux cinq cadences. Et `tests/empreinte.js` : fichier identique (`d079684cb955f7c89b351641320b0b05`) |
| Le tampon ne change pas le dessin | le chemin du jeu (qui n'alloue rien) et le chemin simple donnent **le même dessin au bit près**, aux cinq cadences |
| Le tirage au hasard du chronomètre | `tests/chrono.js` : 3 000 lancers sans dispersion, tous arrêtés dans l'aire de jeu et uniformément répartis (moyenne à 3 % du centre, couverture 98 %) ; 2 000 cochonnets tous arrêtés entre 6 et 10 m à 2 cm près, couvrant les 4 m. Et les **200 lancers par coup** du tableau ci-dessus |
| Le coût | `entre-deux-pas` est une part du compteur `?mesure` : **0,03 ms par image en moyenne, 1,7 ms au pire** (processeur ralenti ×4) |
| Rien d'autre n'a cassé | **dix bancs Node** (chrono, pause, figures, mortes, donnée, visée, concurrents, empreinte, entre-deux-pas, bots) : tout passe. `banc-chrome.py concurrents` : **neuf cas sur neuf** |
| Et le cas que la livraison 1 avait cassé | voir la correction plus haut. Le neuvième cas de `banc-concurrents.html` — le gagnant rate le cochonnet, on relance — ne pouvait plus se produire depuis la livraison 1. **6135f9f : 9/9 · livraison 1 : 8/9 · livraison 2 : 9/9**, mesuré à l'identique avec `banc-chrome.py concurrents app-xxx.js` |

### Décisions prises en route

- **Le banc des concurrents se pilote maintenant** (`banc-chrome.py concurrents`, et `concurrents app-xxx.js` pour un autre jeu compilé). Lancé depuis le panneau du navigateur, il se masque entre deux appels, `requestAnimationFrame` gèle, les rejeux n'aboutissent pas — et il rend des échecs qui n'en sont pas (« les écrans ne se sont pas accordés »). C'est ce qui m'avait fait rapporter un faux « huit sur huit » à la livraison 1.
- **Le levier du banc des concurrents devient une SUITE de tirages.** Il fixait `Math.random` à une constante ; depuis le lot 7, le lancer automatique tire d'abord son point de chute dans la zone légale, puis sa dispersion — quatre tirages, et un hasard constant donne toujours un cochonnet valable (entre 6,1 et 9,8 m selon la valeur). Le cas « le gagnant rate le cochonnet » demande donc `[0,5 · 1 · 1 · 0,25]` : viser les 10 m et pousser la dispersion droit devant, pour un arrêt à 10,7 m.
- **Rien ne s'alloue en régime.** Le premier jet allouait un objet par corps et par pas : 0,05 ms par image en moyenne, mais **jusqu'à 3 ms quand le ramasse-miettes passait** — sur un budget de 16,7 ms, et avant même que la couche 3D soit là. `releverCorps` et `corpsDessines` prennent maintenant un tampon que la boucle garde d'une image à l'autre, et un corps qui n'a pas bougé entre les deux pas est rendu tel quel, sans copie. Coût retombé à 0,03 / 1,7 ms.
- **Le rapport des vitesses, pas le rapport brut.** L'ordre de mission demande « aucune image qui avance de plus de 1,5 fois l'image d'avant ». Avec la vraie boucle d'images, Chrome livre régulièrement une image de 3 ms à côté d'une de 17 ms : la boule avance alors 5 fois plus, et c'est JUSTE — une image plus longue doit avancer plus. Le banc donne donc les deux rapports, et c'est celui des **vitesses** (px par milliseconde) qui juge la régularité. Sur un écran régulier, les deux coïncident.
- **À 60,00 Hz pile, le défaut ne se montre pas** dans le banc hors navigateur : l'accumulateur reste collé à zéro et chaque image joue son pas. Il se montre dès que l'écran n'est PAS à 1/60 s — et aucun ne l'est. C'est pourquoi la mesure qui compte est celle de la vraie boucle d'images (`banc-chrome.py tressaut`), où Chrome tourne à 59,2–60,3 i/s et où **une image sur cinq** restait sur place.
- **Les marques au sol restent posées à la position de la physique** (`apresPas` : trous, sillons, départ de la poussière). Ce sont des traces fixes sur le sable, pas des corps en mouvement : les poser à l'instant t − P les décalerait de 16,7 ms de vol par rapport au point réel de l'impact. Seuls les corps dessinés et la caméra sont interpolés — et les ombres, qui se calculent à partir des corps dessinés.

### À trancher avec Flavio

- **Le retard d'un pas (16,7 ms) est assumé** : c'est lui qui rend le mouvement lisse, et c'est la contrepartie d'une physique à pas fixe qu'on ne veut pas changer. L'autre voie serait d'extrapoler (dessiner t, pas t − P), ce qui supprime le retard mais invente une position qui peut se révéler fausse au pas suivant — un sursaut au moindre choc. Non retenu sans ton avis.
- **Un cochonnet automatique est maintenant valable neuf fois sur dix** (8,3 % de relances, dues à la seule dispersion de la main qui tremble) — et c'est voulu : l'ordre de mission demande de le tirer dans la zone valable « pour ne pas enchaîner les relances ».
- **La comparaison « courbes superposées à celles du prototype »** de l'ordre de mission n'est pas faite : le prototype n'a pas de pas fixe (il avance du temps réel exact), donc sa courbe EST le temps réel. Ce qui est prouvé ici est plus fort et plus direct : notre dessin vaut l'instant **t − 1/60 s** à 10⁻¹² px près, c'est-à-dire la même courbe que le prototype, décalée d'un pas. Dis-moi si tu veux quand même le relevé côte à côte.

## 🖼 Lot 7 — livraison 3 : les trois canvas et le décor enrichi *(mission-lancer-donnee.md)*

Troisième des cinq livraisons. Le terrain n'est plus un canvas mais **trois, superposés, qui reçoivent la même caméra** ; derrière, le décor enrichi de `maquette-sols.html` remplace le ciel et les collines d'avant. Le sol et les boules restent en 2D au milieu — c'est la couche que la livraison 4 passera en 3D.

### Les trois couches

| Couche | Ce qu'elle porte | Qui la dessine |
| --- | --- | --- |
| **Derrière** (`data-couche="decor"`) | ciel dégradé, soleil, nuages, trois rangs de collines, prairie, lavande en rangs, herbe brin par brin, oliviers, cyprès ombrés, muret de pierres sèches | `decor.js` (neuf) |
| **Au milieu** (`"sol"`) | le sable, ses traces, les lignes, le cercle, la visée, les boules et leurs ombres | `vuejoueur.js` |
| **Devant** (`"devant"`) | la poussière, puis Marius | `vuejoueur.js` |

- **Une seule caméra, un seul `vueDe` par image** (`vuePartagee`). Première version : chaque couche appelait `vueDe` de son côté. `vueDe` tire la SECOUSSE au hasard (une plombée qui tombe fait trembler l'image) : les trois couches auraient tremblé chacune de son côté et se seraient décollées à chaque image de secousse.
- **Seule celle du milieu reçoit le doigt** ; les deux autres sont en `pointer-events: none`.
- **Le décor est en cache tant que la caméra ne bouge pas** (`cleDecor` : position, cible, zoom, cotes du canvas). Pendant toute la visée, il ne coûte rien. Pendant le vol et le retour, il se repeint à chaque image. Rien n'est mis en cache pendant une secousse.
- **Les couleurs du décor ne vivent que dans `decor.js`**, comme les couleurs ivoire ne vivent que dans `chartes.js`. Les chartes gardent le sable et les lignes.
- Les bancs ont appris les trois couches : `TERRAIN()` (celle du milieu, qui porte le doigt) et `APLAT()` (les trois aplaties, pour une capture). `banc-visee.html` retombe sur l'ancien canvas unique si le jeu chargé est d'avant le lot 7 — c'est ce qui permet de comparer deux versions.

### Preuves de la livraison 3

| Ce qui devait être prouvé | Résultat |
| --- | --- |
| Les trois couches tombent l'une sur l'autre | par construction : un seul `vueDe` par image, passé aux trois. Vérifié à l'écran, capture `captures/l3-decor.png` — le muret de la couche de derrière, le sable de celle du milieu et Marius devant se raccordent sans décalage |
| Le décor est celui de la maquette | `decor.js` reprend `DECOR_F`, `collinesF`, `DECOR_R`, `dessinerDecorRiche` et `muretRiche` de `maquette-sols.html` : mêmes graines, mêmes cotes, mêmes couleurs. Seul le dessin de l'herbe a changé de FORME (voir plus bas), pas de contenu |
| `?mesure` donne le coût par couche | oui : `décor` (toutes les images, cache compris), `décor peint` (celles qui la repeignent), `sol`, `visée`, `boules`, `poussière`, `joueur` — plus le détail du décor : `d.ciel`, `d.nuages`, `d.collines`, `d.prairie`, `d.lavande`, `d.herbe`, `d.arbres`, `d.muret` |
| Le lancer n'a pas bougé | `tests/empreinte.js` : fichier identique (`d079684cb955f7c89b351641320b0b05`). **Dix bancs Node** verts, `banc-chrome.py concurrents` **neuf cas sur neuf** |
| **La fluidité, et ce qu'elle coûte** | voir le tableau ci-dessous |

### La fluidité : ce que coûte le décor enrichi

`banc-chrome.py mesure 4` (processeur ralenti ×4, densité 2), les deux versions dans la même session.

| | images par seconde (vol) | pire image |
| --- | --- | --- |
| **Avant** (livraison 2) | 60,0 à 60,7 | 22,5 à 52,6 ms |
| **Après** (décor enrichi) | 53 à 60 | 34,7 à 95 ms |

Coût par part, au ralenti ×4, moyenne par image : **décor 2,98 ms** (3,55 quand il se repeint), dont muret 1,34, herbe 0,98, arbres 0,60 ; sol 1,19 ; boules 0,32 ; joueur 0,32 ; poussière 0,03. Le dessin entier fait 5,13 ms.

**Ce n'est pas une surprise, et c'est signalé** : la mesure de Flavio sur iPhone 16e avec la maquette en décor enrichi donnait déjà 49 images par seconde pendant le vol. Le décor enrichi repeint à chaque image est cher en canvas 2D, et c'est maintenant la part la plus lourde du dessin. **Aucune qualité n'a été baissée** — ni le nombre de brins d'herbe, ni les pierres, ni les arbres.

### Ce qui a été trouvé en mesurant

- **Les trois canvas ne coûtent rien.** Vérifié en figeant le décor (peint une seule fois) : 60 images par seconde, pire image 18 ms — exactement comme avant. Le coût est tout entier dans le REPEINT du décor.
- **Les 2 600 brins d'herbe, un `stroke()` chacun, font tomber le jeu de 60 à 20 images par seconde.** Et le compteur de JavaScript ne le voyait pas : il annonçait 0,78 ms. Le coût est dans la rasterisation de 2 600 traits antialiasés, que les horloges de script ne mesurent pas. **Rassemblés** — un seul chemin par teinte et par palier d'épaisseur, dix `stroke()` au lieu de 2 600, plus un rejet de ceux qui sortent de l'écran — le jeu remonte à 53-60. Les 2 600 brins sont tous là.
- **Le même regroupement appliqué au muret est PIRE**, deux fois : une passe par couleur (0,41 → 1,05 ms : cinq projections par pierre, et c'est la projection qui coûte ici), puis une seule passe avec quatre `Path2D` (1,37 → 3,84 ms : remplir un chemin de 270 sous-contours coûte plus que 270 petits remplissages). Les deux essais sont consignés dans `decor.js`, pour qu'on ne les refasse pas. **La pierre reste à la pierre.**

### À trancher avec Flavio

- **La fluidité.** Le décor enrichi coûte 2,98 ms par image au ralenti ×4 et fait perdre 5 à 7 images par seconde pendant le vol. La livraison 5 est faite pour ça, et j'ai des leviers qui ne touchent pas à la qualité ; mais si l'essai au téléphone est mauvais, dis-le avant la livraison 4 — il vaudra mieux traiter le décor d'abord.
- **La bande du village est toujours là, au-dessus du décor.** On a donc deux horizons : les façades du village dans la bande fixe de 104 px, et les collines du décor juste en dessous. Les planches M2 et N3, elles, n'ont pas de bande — le décor monte jusqu'en haut. C'est l'interface, et l'ordre de mission dit qu'elle ne bouge pas à ce lot ; la refonte F de l'écran de jeu est hors lot. À regarder au téléphone : si ça te gêne, c'est un sujet pour la refonte F.
- **La charte Ivoire ne change plus le ciel ni les collines.** Le décor enrichi est un paysage unique, avec sa propre palette ; les deux chartes gardent le sable, les lignes et toute l'interface. Si tu veux un décor par charte, c'est à dire.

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
