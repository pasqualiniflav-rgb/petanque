# Référence des écrans de la v1

À poser dans le dépôt sous `reference/ecrans/`.

- `mission-ecrans-v1.md` : l'ordre de mission. Le lire en premier.
- `maquettes/` : les 64 écrans du canevas « Pétanque — maquettes de la V1 » (https://claude.ai/artifact/J4AnG7jcTe3BfyWr5fceA5), copiés le 17 décembre 2026. Un fichier `.dc.html` par écran, en 390 × 844. Tous les styles sont écrits en ligne dans le HTML : couleurs, tailles, rayons, ombres, textes.
- `maquettes/canvas.json` : le titre de chaque écran et sa place sur le canevas (une rangée par parcours).
- `textes-ecrans.md` : les textes de chaque écran, dans l'ordre du canevas.

À savoir :

- Ces fichiers sont des maquettes fixes, pas du code à reprendre tel quel. Ils ne s'ouvrent pas seuls dans un navigateur (ils dépendent de l'outil de dessin) ; ils se lisent.
- Les images dont l'adresse commence par `/_blob/` ne sont pas dans l'archive. Ce sont des vues du terrain : dans le jeu, c'est le vrai terrain qui s'affiche à cet endroit.
- Les liens entre écrans (`href="….dc.html"`) montrent où mène chaque bouton.
- Polices : Fraunces (textes, boutons, chiffres) et Caveat (titres écrits à la main).
