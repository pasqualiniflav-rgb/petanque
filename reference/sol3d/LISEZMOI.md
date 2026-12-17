# Couche 3D de l'écran de jeu : sol peint et boules (référence du lot 7)

Décisions de Flavio du 16 décembre 2026 : **le sol peint de la planche M2** et **les boules de la planche N3**, dans la v1. Le décor enrichi et Marius restent dessinés en F ; le sol, les boules, la cible et les ombres passent en 3D (Three.js), vus par la même caméra que le prototype.

## Ce qu'il y a ici

- `sol3d.js` : le code de la couche 3D, lisible et commenté. C'est lui qui a produit les écrans de `planche/`.
- `etats-m2.json` : les cinq moments de référence (repos, main posée, vol, arrivée, plombée loin), tirés du prototype : caméra (`cam.p`, `cam.t`, `zoom`, `F0`, `CY`, `VW`, `VH`), boules, traces, cible et cercle de précision.
- `couche-3d/` : la couche 3D seule, déjà retournée, à 780 × 1688 (densité 2).
- `planche/` : les cinq écrans, les trois couches assemblées (sol peint de M2, boules de N3). C'est la référence visuelle.
- `rendu.html` : rejoue un état dans le navigateur (`rendu.html#2_posee`), après construction (commande dans le fichier).

## Ce qu'il faut savoir

- **Trois couches, une caméra.** Derrière, le décor enrichi en canvas 2D ; au milieu, la couche 3D (fond transparent) ; devant, Marius en canvas 2D, puis l'interface en HTML. Toutes trois avec la caméra du prototype : la superposition tombe au pixel.
- **Retourner l'image 3D.** Une caméra Three.js qui regarde vers +z montre +x à gauche ; le prototype le montre à droite. Le canvas WebGL est donc retourné (`transform: scaleX(-1)`).
- **Le sol 3D s'arrête au pied du muret** (z = 16,72 m) : le muret est celui du décor F.
- **Les ombres portées sont calculées une fois** (`renderer.shadowMap.autoUpdate = false`) : seul le platane, hors champ, en porte une. Les boules ont une ombre de contact (une tache sous chacune), pas d'ombre portée.
- **Les boules** (planche N3) : une matière peinte (`MeshMatcapMaterial`), moitié couleur de l'équipe, moitié acier qui reflète le ciel en haut et le sable en bas, avec un horizon très doux entre les deux ; reflet blanc net, deux paires de stries, trait bleu nuit d'environ 1 px. Le reflet ne tourne pas avec la boule, les stries si. Grossies au loin comme dans le prototype (`grossi`).
- **Les lignes du terrain** : pointillé crème, avec un léger liseré d'ombre pour rester lisibles sur le sable clair.
