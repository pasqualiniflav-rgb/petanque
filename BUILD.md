# Compiler le jeu (source → app.js)

Le jeu est développé dans `App.jsx` (source lisible), accompagné depuis la
mission « parcours figure » de trois modules : `figures.jsx` (les neuf
figures, les couvre-chefs, les polos), `chartes.js` (les deux chartes — les
couleurs ivoire ne vivent QUE là) et `vuejoueur.js` (la projection et le
rendu à la 3ᵉ personne). Le fichier `app.js`
servi par la page est sa version compilée. Après toute modification de
`App.jsx`, recompiler :

```bash
npm install esbuild react@18 react-dom@18
npx esbuild entry.jsx --bundle --minify --jsx=transform \
  --alias:react=./react-shim.js \
  --alias:react-dom/client=./react-dom-client-shim.js \
  --outfile=app.js
```

Puis committer `app.js` (et `App.jsx`). GitHub Pages redéploie tout seul.

- `entry.jsx` : point d'entrée (monte le composant React)
- `react-shim.js` / `react-dom-client-shim.js` : branchent le code sur le
  React global chargé par CDN dans `index.html`
- Vérification rapide : `node --check app.js`

## Comparer le jeu au prototype (lot 6)

Le lot 6 reprend le prototype à l'identique. Pour le vérifier, on capture
la même situation des deux côtés et on mesure les mêmes repères.

```bash
python3 banc-serveur.py 8765
```

Puis, dans le navigateur : `maquette-lancer-donnee.html#donnee2` pour le
prototype, `banc-visee.html` pour le jeu. Les deux pages savent déposer
leur canvas dans `captures/` (`BANC.capturer` côté jeu ; côté prototype,
un `fetch` en PUT sur `/captures/<nom>.png`). Un onglet masqué gèle
`requestAnimationFrame` : il faut poser le même ordonnanceur à
MessageChannel dans la page du prototype avant de la piloter — voir la
section « Le banc de visée » plus bas pour le détail de cette bascule.

Les captures du lot 6 sont dans `captures/proto-*.png` et `captures/jeu-*.png`.

## Le banc de visée (captures et preuves d'interface)

Ce qui se voit à l'écran ne se prouve pas en Node. `banc-visee.html` charge
le jeu avec Firebase remplacé par une base locale : il journalise chaque
écriture (avec l'état de la visée au moment où elle part), pilote un doigt
sur le terrain, et sait figer l'horloge de la concentration pour capturer
exactement l'état voulu. `banc-deux-clients.html` ouvre deux clients côte à
côte sur la même base — c'est la preuve que la visée de l'un n'atteint pas
l'écran de l'autre.

```bash
python3 banc-serveur.py 8765
```

Puis `http://localhost:8765/banc-visee.html` (ou `banc-deux-clients.html`).
Le serveur accepte les PUT sur `/captures/<nom>.png` : `BANC.capturer(nom)`
y dépose le terrain, `capturerDeux(nom)` les deux clients. Les captures du
lot 2 sont dans `captures/`.

Depuis la console :

- `BANC.partie()` / `BANC.partie('long')` — une partie prête à jouer
- `BANC.finDeMene()` / `BANC.meneNeuve()` — la mène se termine au coup
  suivant ; puis une mène neuve avec la réplique du dernier lancer encore
  dans l'état partagé (la situation de la relance du cochonnet)
- `BANC.releve()` — ce que contient l'état PARTAGÉ : mène, boules,
  cochonnet, réplique
- `BANC.pose(x, y, ht)` — doigt posé, concentration avancée à `ht` secondes
- `BANC.annuler()` / `BANC.lancer(x, y)` — relâcher sans lancer, ou en lançant
- `BANC.capturer(nom)` / `BANC.capturerDoigt(nom, x, y)` — archiver
- `BANC.journal` — les écritures, avec leur instant

Le banc remplace `requestAnimationFrame`, `performance.now` et `Date.now` :
un onglet masqué gèle les animations, et une horloge qui court toute seule
rend les captures irreproductibles. **Le jeu, lui, n'est pas touché** — ces
remplacements vivent dans la page du banc.

## Mesurer la fluidité (`?mesure`, `?reel`, `banc-chrome.py`)

Le jeu porte un compteur discret, allumé seulement si l'adresse contient
`?mesure` : images par seconde et pire image sur les deux dernières
secondes, plus le coût du dessin. Il expose aussi `window.MESURE` —
`bilan()` (par moment : visée, vol, retour), `parts()` (ce que coûte
chaque part du dessin : décor, sol, boules, joueur…), `cameras()` (la
caméra image par image) et `remise()`.

Le banc de visée remplace `requestAnimationFrame` pour que les captures
tiennent dans un onglet masqué ; une mesure d'images par seconde n'y
voudrait rien dire. D'où `?reel` : le banc laisse alors l'horloge et la
boucle d'images du navigateur tranquilles, et ne remplace plus que
Firebase. C'est le seul réglage où le compteur dit vrai.

Le ralentisseur de processeur n'existe que dans le protocole DevTools.
`banc-chrome.py` pilote Chrome par ce protocole — vraie boucle d'images,
onglet visible, densité 2, processeur ralenti ×4 :

```bash
python3 banc-serveur.py 8765
python3 banc-chrome.py mesure 4 6       # le jeu
python3 banc-chrome.py prototype 4 6    # la maquette, même protocole
```

Mesurer les deux dans la même session est ce qui donne un sens aux
chiffres : la machine du banc a ses propres à-coups, le prototype les
montre aussi.

`?images=30` (avec `?reel`) ne livre qu'une image sur deux, comme un écran
à 30 images par seconde. Depuis le lot 6 ter la physique avance du temps
écoulé, pas d'une image : c'est l'épreuve qui le prouve.

## Relever le prototype image par image (lot 6 ter)

Depuis le lot 6 ter, la physique du roulé et des chocs n'est plus calibrée
sur une table : c'est celle du prototype, reprise. La référence est donc le
prototype EN MARCHE, relevé image par image :

```bash
python3 banc-chrome.py releve proto-releve.json
```

Chaque lancer est rejoué sans dispersion (`Math.random` rendu nul le temps
du lâcher) et vérifié : si une image a dépassé 40 ms, on recommence — le
prototype plafonne son pas à 50 ms, et au-delà il PERD du temps, ce qui
rend le relevé inutilisable. Les valeurs qui en sortent (vitesse après la
chute, longueur et durée du roulé) sont inscrites dans `tests/donnee.js` :
le banc les vérifie à chaque exécution.

`window.MESURE.corpsReleve()` donne la même chose côté jeu — le corps
lancé, pas de physique par pas.

`window.MESURE.jalons()` date le lâcher : `lâcher`, `état relu`, `annonce
envoyée`, `élan` (la première image du bras qui part), `top` (la boule
quitte la main) et `vol` (le premier pas de physique). Le compteur en
affiche le total, « départ N ms ». C'est ce relevé qui a fait tomber les
1,2 s de l'essai du 16 décembre à 225.

`banc-deux-clients.html` passe ses propres réglages aux deux cadres :
`banc-deux-clients.html?reel&mesure` allume le mode réel et le compteur
des deux côtés.

`?latence=800` ajoute 800 ms à CHAQUE lecture et à chaque écriture de la
base : c'est la 4G avec un VPN, et c'est ce qui retenait le vol avant le
lot 6 quinquies. `BANC.annoncerConcurrent()` écrit une annonce rivale pour
le tour en cours — ce que fait un second appareil qui lance la même boule
au même moment.

## Deux appareils lancent la même boule (`banc-concurrents.html`, lot 6 sexies)

Le banc de visée partage une mémoire locale entre deux cadres : il ne sait
ni dans quel ORDRE deux écritures arrivent, ni refuser une écriture. Pour
départager deux lancers concurrents, il faut les deux. `banc-concurrents.html`
est une page à part, qui pilote toute seule :

```bash
python3 banc-serveur.py 8765
```

Puis `http://localhost:8765/banc-concurrents.html`, bouton « Lancer sur la
base du banc » — ou `?auto=banc` dans l'adresse, et la page se lance seule
(`?cas=1,3` n'en joue que certains). Trois clients : A, B, et C qui
regarde. A et B lancent la même boule à 50 ms d'écart ; à la fin, les trois
écrans et la base doivent détenir le même état. Le tableau donne le verdict
de chaque cas, le journal donne **l'ordre d'arrivée à la base**.
`window.RESULTATS` contient tout, pour un pilote.

- La base du banc vit dans la page du pilote. Elle sert les requêtes dans
  l'ordre où elles arrivent, refuse une écriture conditionnelle sur une
  place prise (412, avec la fiche en place) et pousse chaque changement
  aux clients par un flux, comme Firebase.
- Chaque client a sa latence (ajoutée à chaque lecture, à chaque écriture
  et à chaque message du flux) et son horloge (`Date.now` décalé).
- Les deux lâchers passent par `BANC.lancerAuto()` : le lancer automatique
  du chronomètre, déclenché à l'instant voulu, avec un hasard fixé.
- **Le témoin.** `?app=app-temoin.js` charge un autre jeu compilé. Pour
  prouver que le banc voit bien un défaut, compiler le commit d'avant avec
  le seul crochet `BANC.lancerAuto` (le bloc `useEffect` qui le définit
  dans `App.jsx`) et le jouer : sur ab3a477, les quatre cas de la mission
  échouent.
- **La vraie base.** Le bouton « Lancer sur la vraie base » joue les mêmes
  cas sur Firebase, avec le vrai flux temps réel, dans une partie d'essai
  (`BANC…`) effacée à la fin. Le bouton « Vérifier la réservation » fait
  la vérification préalable : une écriture `if-match` passe-t-elle depuis
  CE navigateur ? À ouvrir en ligne, dans Chrome et dans Safari sur iPhone :
  `https://pasqualiniflav-rgb.github.io/petanque/banc-concurrents.html`.

`tests/concurrents.js` vérifie hors navigateur ce qui ne dépend pas de
l'écran : ce que `reserverLancer` conclut de chaque réponse de la base, et
la numérotation des versions.

```bash
npx esbuild tests/concurrents.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/concurrents.cjs && node /tmp/concurrents.cjs
```

Le banc de visée, lui, range les réservations à part (`bancres.…` dans
`localStorage`) : `BANC.base` ne contient toujours que des parties.

## Tests numériques de la physique

`tests/portees.js` rejoue des lancers hors navigateur sur les deux
terrains : il compare la portée d'un pointé (vol puis roulé) à celle du
simple roulé d'origine, fait de même pour le cochonnet, et vérifie que
deux simulations identiques donnent le même résultat au bit près. À
lancer après tout changement dans `stepPhysics`, `corpsLance` ou les
constantes `TERRAINS` :

```bash
npx esbuild tests/portees.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/portees.cjs && node /tmp/portees.cjs
```

Tolérance : ±3 % sur les portées. Le script sort en erreur au premier écart.

`tests/chrono.js` vérifie que l'horloge du tour s'ancre sur l'identité du
tour et non sur `rev` : une écriture qui ne joue rien (joueur qui rejoint,
tournée proposée, réglage changé) ne remet pas le chronomètre à zéro. Il
vérifie aussi ce que le chronomètre lance à l'échéance : la visée de
l'instant quand une cible est posée (cible et concentration du moment), le
hasard d'avant sinon — et que le corps qui part tombe bien dans l'ellipse
de cette concentration.

```bash
npx esbuild tests/chrono.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/chrono.cjs && node /tmp/chrono.cjs
```

`tests/pause.js` vérifie la pause partagée : polarité (privée seulement,
marqueur oublié = refus), droit du seul joueur au tour, absence de tout
horodatage dans l'état écrit, reprise réservée au demandeur, et bascule
sur un bot à l'expiration.

```bash
npx esbuild tests/pause.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/pause.cjs && node /tmp/pause.cjs
```

`tests/figures.js` vérifie les neuf figures, l'unicité du numéro dans la
partie et le forçage des couvre-chefs entre coéquipiers.

```bash
npx esbuild tests/figures.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/fig.cjs && node /tmp/fig.cjs
```

`tests/bots.js` vérifie la règle « qui joue pour un bot » (hôte présent,
hôte disparu, bot arrivé en cours de partie, joueur remplacé, hôte remplacé,
lancer déjà annoncé), que le cerveau rend un coup à la donnée, que les trois
niveaux se distinguent à la mesure (200 mènes par niveau et par terrain,
distance de la meilleure boule au cochonnet) et que le temps de réflexion
par coup reste imperceptible. Il tourne en **deux minutes environ** : les
1 200 mènes rejouent toute la physique.

```bash
npx esbuild tests/bots.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/bots.cjs && node /tmp/bots.cjs
```

`tests/tir.js` vérifie la règle d'or du tir : à force égale il porte à la même
distance que le pointé (±5 % aux forces 25/50/75/100) et, s'il ne frappe rien,
glisse puis roule après la chute (60-90 px en classique, 150-220 en long).

`tests/vitesse.js` compare les portées aux valeurs de référence figées avant
l'accélération (`tests/portees-reference.json`, ±2 %), mesure la durée d'un
pointé (~2 s), vérifie le déplacement par sous-pas (< 11 px) et que le
carreau reste possible.

`tests/mortes.js` vérifie qu'une boule sortie garde sa vitesse, roule sans
toucher personne jusqu'à la planche hors-jeu, reste enregistrée avec
`dead:true`, ne compte ni au score ni pour le tour — au bit près.

`tests/donnee.js` vérifie le moteur du lancer à la donnée : que la forme
close du vol reproduit la table de calibrage du prototype, que la boule
tombe là où on l'a visée (≤ 1 px), que le nombre d'images de vol et le
roulé suivent le prototype converti à l'échelle du terrain, que le
cochonnet emprunte la trajectoire de la demi-portée et couvre la zone
légale, que le tir au fer chasse la boule frappée sur tout le terrain, que
deux simulations du même corps donnent le même résultat au bit près, et
que la dispersion tire uniformément dans son ellipse.

```bash
npx esbuild tests/donnee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/donnee.cjs && node /tmp/donnee.cjs
```

`tests/visee.js` relit aussi, une par une, les valeurs du prototype
reprises au lot 6 — caméra de visée, focale, zoom de concentration, cotes
du geste, grossissement des lointains — et vérifie qu'il n'y a plus qu'un
terrain et qu'une partie enregistrée sur un ancien est migrée. Il vérifie
par ailleurs le geste du lancer à la donnée hors navigateur :
que `deprojeter` est l'inverse exact de `projeter` (1 000 points, deux
terrains), que la fenêtre de la vue du dessus fait un aller-retour exact,
que la machine du geste respecte ses seuils (un tap de moins de 0,25 s pose
la cible sans lancer, la cible se pose 84 px au-dessus du doigt, un nouveau
toucher l'ajuste en relatif, un glissé de plus de 7 px remet la
concentration à zéro), que la fronde donne le même couple (angle, force)
qu'au commit de départ sur 50 gestes, et que les couleurs de la visée sont
déclarées dans les deux chartes.

```bash
npx esbuild tests/visee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/visee.cjs && node /tmp/visee.cjs
```

`tests/carreau.js` mesure, pour une boule cible posée à différentes
distances, la plage de force (donc de longueur de geste) qui la déloge :
c'est la tolérance du carreau. Même commande, en remplaçant `portees` par
`carreau`.
