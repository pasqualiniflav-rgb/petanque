# À retirer — la liste, Flavio décide

Règle 4 de `missions/mission-decoupe.md` : **rien n'est supprimé.** Ce qui
semble mort est listé ici, avec la preuve que rien ne s'en sert. Flavio dit
ce qui part. Tant que ce n'est pas tranché, tout reste en place.

Ouvert le 18 décembre 2026, livraison 1 de la découpe.

---

## 1. Prêts à partir, plus rien ne s'en sert

### `react-shim.js` et `react-dom-client-shim.js`

Deux lignes chacun. Ils branchaient le code sur le React chargé depuis un
autre site. **React est maintenant embarqué dans `dist/app.js`** : plus
personne ne les appelle, sauf l'ancienne commande de `BUILD.md`, réécrite.

*Reste une raison de les garder un moment* : c'est l'ancienne commande qui
bâtit `app.js` à la racine, et `app.js` sert encore le jeu en ligne jusqu'à ce
que Flavio bascule la source de GitHub Pages (voir §2). **Après ce clic, ils
partent avec `app.js`.**

### `app.js` à la racine

Le jeu compilé, rangé dans le dépôt à la main. La livraison 1 le remplace par
`dist/`, bâti par le robot.

**Il ne peut pas partir tout de suite** : GitHub Pages sert encore la racine
de `main`, donc le retirer maintenant casserait le jeu en ligne entre mon
envoi et le réglage de Flavio. Je l'ai donc recompilé une dernière fois, pour
qu'il reste juste. **Dès que Flavio a basculé Settings → Pages → Source →
GitHub Actions et vérifié que le jeu répond, `app.js`, `react-shim.js` et
`react-dom-client-shim.js` partent en un commit.**

### Les doublons de `docs/`

`docs/` n'existe plus ; son contenu est réparti. Deux fichiers étaient des
copies **identiques octet pour octet** (vérifié par `cmp`) de maquettes de la
racine :

| Copie, maintenant dans `reference/maquettes/` | Identique à |
| --- | --- |
| `maquette-choix-figure-doublon-docs.html` | `maquette-choix-figure.html` |
| `maquette-jeu-3e-personne-doublon-docs.html` | `maquette-jeu-3e-personne.html` |

`figures.jsx` citait `docs/maquette-choix-figure.html` dans un commentaire :
le chemin pointe maintenant sur `reference/maquettes/`.

Également sortis de `docs/`, et gardés parce qu'ils ne sont pas des doublons :
`maquette-compteur.html` (unique, dans `reference/maquettes/`),
`mission-parcours-figure-version-docs.md` (**diffère** de celle de la racine,
dans `archives/`), et `docs-test` (un fichier d'un seul octet, vide de sens,
dans `archives/`).

### Les captures des lots clos

72 fichiers, 12 Mo, dans `captures/`. **Aucune n'est citée par le code, les
tests ou les bancs** (vérifié). Ce sont les preuves des lots 2 à 6, tous clos.

Exception : `l3-decor.png` est du lot 7, qui n'est pas clos — elle reste.

Elles resteront de toute façon dans l'historique de Git si Flavio les retire.

---

## 2. À retirer plus tard, pas encore

### Les captures de `reference/decoupe/`

Les douze écrans de la référence d'avant. Ils servent à chaque livraison de la
découpe. **Ils rejoindront cette liste à la livraison 6**, quand ils auront
fini de servir — c'est écrit dans la mission.

---

## 3. Repéré, mais c'est du code vivant : à trancher

Ces quatre-là sont appelés par le jeu d'aujourd'hui. Les retirer n'est pas un
rangement, c'est une décision de produit. La découpe les déplace sans y
toucher et les signale ici, comme le demande « À trancher plus tard »
d'`ARCHITECTURE.md`.

| Quoi | Où | Ce qui l'appelle encore | La question posée à Flavio |
| --- | --- | --- | --- |
| La migration des anciens terrains | `App.jsx` 257 et 1390 (`ANCIENS_TERRAINS`) | `normalize`, à chaque chargement de partie | Reste-t-il des parties enregistrées sur l'ancien classique ou l'ancien long ? Sinon, ce code ne sert plus à rien |
| La seconde charte (« ivoire ») | `chartes.js` 64, `App.jsx` 4419 | L'écran des réglages la propose | Garde-t-on deux chartes, ou une seule ? |
| L'ancien décor en bande | `App.jsx` 1603 et 1721 (`dessinerDecorStylise`, `bandeDecor`) | `App.jsx` 2465, à chaque image | Le lot 7 a posé un décor enrichi. Celui-ci fait-il encore quelque chose à l'écran ? |
| L'ancien didacticiel | `App.jsx` 1932 (`Didacticiel`) | S'ouvre à la première partie | La refonte des écrans de la v1 le remplace-t-elle ? |

**Je n'ai rien retiré de ce tableau et je ne le ferai pas sans un mot de
Flavio.** Le premier, en particulier, est le seul dont je puisse dire qu'il
est probablement mort : il n'y a plus qu'un terrain depuis le lot 6.
