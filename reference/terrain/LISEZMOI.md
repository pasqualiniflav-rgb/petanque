# Le terrain à lire : référence du lot 9

Archive refaite le 18 décembre 2026 à partir de la maquette publiée (https://claude.ai/artifact/TKYYxGB6cvrvP6p8RBboa2). Les deux fichiers de la maquette sont ceux de l'artefact, sans retouche.

Ce dossier se pose dans le dépôt sous `reference/terrain/`. Il ne sert qu'au lot 9 de `mission-lancer-donnee.md`, qui commence après la découpe et après les lots 7 et 8.

## Ce qu'il y a ici

- `maquette-terrain-sol-peint.html` : la maquette jouable validée, « Pétanque : le terrain à lire sur le sol peint ». Elle s'ouvre dans un navigateur, sans construction. Elle fait foi pour la carte, pour ce que fait le sol et pour ce qu'on voit. Sa physique est celle du prototype, plus le terrain : `tirerCarte`, `solEn`, `heurter`, `caillouSous`, `poserCochonnet`, `bruit`, et les lignes de `integrate` qui lisent `SOL`.
- `couche3d.js` : la couche 3D de cette maquette, lisible. Le dessin du terrain est dans `poserCarte` et `voir`.
- `lot-9-le-terrain-a-lire.md` : le texte du lot 9, copié de `mission-lancer-donnee.md` du dépôt (commit 1208d57). En cas d'écart, c'est le fichier de mission du dépôt qui fait foi.

## Ce qu'il faut savoir

- **Le rendu retenu est « Teinte seule »** (choix de Flavio, 17 décembre 2026) : le troisième du bouton œil. La maquette s'ouvre dessus. Les trois autres rendus (« Relief et teinte », « Relief seul », « Terrain caché ») sont écartés : n'en rien reprendre, en particulier pas le calque de relief.
- **Les valeurs du sol sont des valeurs de départ.** Flavio fixe l'ampleur des effets à l'essai, une fois la 3D en place, avec `?terrain=1`, puis `0.5` et `1.5` (décision du 18 décembre 2026). D'où le coefficient unique `SOL.force` demandé par la mission.
- **La maquette tire sa carte avec `Math.cos` et `Math.sin`.** Le jeu ne doit pas le faire dans la simulation : voir « Le même résultat sur tous les appareils » dans le lot 9.
- Les trous laissés par les boules restent dessinés et n'agissent pas : second temps, hors du lot 9.
