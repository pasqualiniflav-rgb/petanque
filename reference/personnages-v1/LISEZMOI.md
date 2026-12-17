# Personnages de la v1 : images découpées

Cinq personnages (marius, patronne, minot, pape, maurice), quatorze images chacun.

## Les images de base (5 par personnage)

| Fichier | Ce que c'est | Où ça sert |
| --- | --- | --- |
| `dos-repos.png` | de dos, debout, la boule en main | tenue d'origine, en réserve |
| `dos-elan.png` | de dos, penché, le bras droit en arrière avec la boule | tenue d'origine, en réserve |
| `dos-lacher.png` | de dos, redressé, le bras droit levé, sans boule | tenue d'origine, en réserve |
| `face.png` | de face, debout | rond du Papé dans les leçons (recadrer sur la tête) |
| `trois-quarts.png` | de trois quarts dos | en réserve |

## Les images par équipe (9 par personnage)

`dos-repos-<equipe>.png`, `dos-elan-<equipe>.png`, `dos-lacher-<equipe>.png`, avec `<equipe>` = `ciel`, `rouge` ou `sauge`.

Le haut du personnage (polo, chemise ou maillot) est à la couleur de l'équipe ; tout le reste est inchangé. Ce sont ces images qui servent en partie : sur l'écran de jeu (repos, puis élan, puis lâcher) et sur la carte de figure (buste de `dos-repos-<equipe>.png`, le nom et le numéro posés par le code).

Couleurs utilisées, celles des maquettes : Ciel `#4DB6E8`, Rouge `#E2573A`, Sauge `#8FBF4F`. Si le code a d'autres valeurs, le script `equipes.py` (non joint) refait les 45 images.

## Repères communs à toutes les images

- PNG à fond transparent, 800 × 1040 px, en couleurs indexées pour rester légères (2,6 Mo les 70).
- Le milieu des deux pieds est à x = 400. Le dessous des pieds est à y = 1020.
- Toutes les images d'un personnage sont à la même échelle : on passe de l'une à l'autre sans recaler ni redimensionner.
- Les cinq personnages sont à la même échelle entre eux (hauteur debout : 946 à 993 px, chignon et béret compris).

## Ce qui a été retouché par rapport aux planches de ChatGPT

- Les poses étaient dessinées 1 à 10 % plus petites que les planches : elles sont ramenées à la hauteur du personnage debout.
- Les couleurs des poses sont recalées sur celles de la planche du même personnage (surtout le polo et le pantalon du Maurice).
- Le haut est recoloré pour chaque équipe.
- Rien d'autre : ni le trait, ni les formes.
