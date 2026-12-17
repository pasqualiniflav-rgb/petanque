# Compiler le jeu (source → app.js)

Le jeu est développé dans `App.jsx` (source lisible), accompagné de quatre
modules : `figures.jsx` (les neuf figures, les couvre-chefs, les polos),
`chartes.js` (les deux chartes — les couleurs ivoire ne vivent QUE là),
`vuejoueur.js` (la projection et le rendu à la 3ᵉ personne) et, depuis le
lot 7, `decor.js` (le décor enrichi — ses couleurs ne vivent QUE là).
Le fichier `app.js`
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

## Les trois couches de l'écran de jeu (lot 7)

Le terrain n'est plus un canvas mais TROIS, superposés, de même taille, et
qui reçoivent LA MÊME CAMÉRA à chaque image (`vuePartagee` : un seul appel
à `vueDe`, sans quoi la secousse d'une plombée — tirée au hasard —
décollerait les couches l'une de l'autre).

| Couche | `data-couche` | Ce qu'elle porte | Qui la dessine |
| --- | --- | --- | --- |
| Derrière | `decor` | ciel, soleil, nuages, trois rangs de collines, prairie, lavande, herbe, oliviers, cyprès, muret | `decor.js` |
| Au milieu | `sol` | le sable, ses traces, les lignes, le cercle, la visée, les boules et leurs ombres | `vuejoueur.js` |
| Devant | `devant` | la poussière, puis Marius | `vuejoueur.js` |

Seule celle du milieu reçoit le doigt ; les deux autres sont en
`pointer-events: none`. Les bancs s'en servent par `TERRAIN()` (celle du
milieu) et `APLAT()` (les trois aplaties, pour une capture) —
`banc-visee.html` les expose, et retombe sur l'ancien canvas unique si le
jeu chargé est d'avant le lot 7.

**Le décor est en cache tant que la caméra ne bouge pas** (`cleDecor` :
position, cible, zoom, cotes du canvas ; rien n'est mis en cache pendant
une secousse). Au repos — c'est-à-dire pendant toute la visée — il ne
coûte rien. Pendant le vol et le retour, il se repeint à chaque image.

Le compteur `?mesure` donne le coût de chaque couche : `décor` (toutes les
images, cache compris — le coût réel de la couche), `décor peint` (les
images qui la repeignent), `sol`, `visée`, `boules`, `poussière`,
`joueur`, et le détail du décor : `d.ciel`, `d.nuages`, `d.collines`,
`d.prairie`, `d.lavande`, `d.herbe`, `d.arbres`, `d.muret`.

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

**Le premier `banc-chrome.py` d'une session est à jeter.** Il paie le
démarrage à froid de Chrome et montre des pires images de 90 à 180 ms qui
ne se reproduisent pas. Pour comparer deux versions, les mesurer toutes
les deux EN SECONDE POSITION, ou jeter la première exécution — sans quoi
on lit une régression qui n'existe pas (lot 7, livraison 1).

## Le tressaut : le dessin image par image (`banc-chrome.py tressaut`)

Depuis le lot 7, chaque image dessine les corps ENTRE le pas de physique
précédent et le pas courant (`corpsDessines`). Ce mode-ci le prouve avec
la vraie boucle d'images : il rejoue des lancers et relève, image par
image, la position DESSINÉE de la boule. Un seul lancer donne les deux
séries — le dessin d'aujourd'hui (`MESURE.dessinReleve`) et celui d'avant,
reconstitué exactement (à l'image qui a joué N pas, l'ancien dessin
montrait le pas N, que donne `MESURE.corpsReleve`).

```bash
python3 banc-chrome.py tressaut 1 3
```

Il donne, pour chaque série, le nombre d'images où la boule reste SUR
PLACE et deux rapports d'une image à la précédente : le **brut** (celui de
l'ordre de mission) et celui des **vitesses**, en pixels par milliseconde.
C'est le second qui juge vraiment : une image deux fois plus longue doit
avancer deux fois plus, ce n'est pas un tressaut. Quand Chrome livre une
image de 3 ms à côté d'une de 17 ms, le rapport brut monte à 5 alors que
la vitesse, elle, ne bouge pas de 6 %.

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

**Le lancer par script, c'est celui-ci** — les trois cadres ont besoin
d'une vraie boucle d'images, et un onglet masqué la gèle :

```bash
python3 banc-chrome.py concurrents
```

Il ouvre la page dans l'onglet VISIBLE du pilote, attend la fin et imprime
les neuf verdicts ; il sort en erreur si l'un manque. `banc-chrome.py
concurrents app-xxx.js` fait tourner le même banc sur un autre jeu
compilé — c'est ainsi qu'on compare deux versions sur les mêmes cas. Ne
pas le piloter depuis un panneau de navigateur qui se masque : on y lit
des échecs qui n'en sont pas (« les écrans ne se sont pas accordés »).

Le hasard des lancers automatiques est fixé par `BANC.lancer(hasard)` :
un NOMBRE fixe tous les tirages à la même valeur, une SUITE les sert dans
l'ordre. Depuis le lot 7, le lancer automatique tire son point de chute
dans la zone légale puis sa dispersion — quatre tirages —, et un hasard
constant donne toujours un cochonnet valable : c'est la suite qui permet
d'en construire un hors zone.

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

Depuis le lot 7, la fronde n'existe plus : quatre bancs qui ne mesuraient
qu'elle sont partis avec elle — `portees.js` (sa portée d'avant le lot
6 ter), `tir.js` (la règle d'or « à force égale »), `vitesse.js` (ses
portées figées, `portees-reference.json`) et `carreau.js` (sa plage de
force). Ce qu'ils gardaient d'utile a été repris : le déplacement maximal
par sous-pas est passé dans `tests/donnee.js`, le carreau et le tir au fer
y étaient déjà, et `tests/mortes.js` pose maintenant son corps de départ à
la main au lieu de passer par la fronde.

`tests/empreinte.js` est l'empreinte des RÉSULTATS DE LANCER : 72 lancers
fixes (quatre coups × six distances × trois écarts latéraux) rejoués pas à
pas sur un tapis de trois corps, plus les tirages de dispersion, et toutes
les positions finales imprimées en hexadécimal — le bit, pas l'arrondi.
Deux exécutions qui donnent le même fichier prouvent qu'un changement n'a
pas touché au lancer. C'est la preuve « mêmes résultats de lancer » du
lot 7 : on garde la sortie avant la livraison, on la compare après.

```bash
npx esbuild tests/empreinte.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/emp.cjs && node /tmp/emp.cjs
```

`tests/chrono.js` vérifie que l'horloge du tour s'ancre sur l'identité du
tour et non sur `rev` : une écriture qui ne joue rien (joueur qui rejoint,
tournée proposée, réglage changé) ne remet pas le chronomètre à zéro. Il
vérifie aussi ce que le chronomètre lance à l'échéance : la visée de
l'instant quand une cible est posée (cible et concentration du moment) —
et que le corps qui part tombe bien dans l'ellipse de cette concentration.
Sans cible posée, depuis le lot 7, le point de chute est TIRÉ AU HASARD
dans la zone légale (`cibleAuHasard`) : le banc vérifie les bornes,
l'uniformité sur 20 000 tirages, et que le cochonnet s'arrête bien entre
6 et 10 m — la zone légale porte sur son point d'ARRÊT, pas sur sa chute.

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

`tests/entredeuxpas.js` rejoue la boucle du jeu hors navigateur —
accumulateur, quatre pas au plus, relevé du pas N−1, dessin au prorata —
à plusieurs cadences d'écran (60,00 Hz, 60,10 Hz, 120 Hz, 30 images/s)
avec une gigue d'une milliseconde. Il vérifie que la physique ne bouge pas
d'un bit avec ou sans interpolation, qu'aucune image ne laisse la boule
sur place, qu'aucune n'avance de plus de 1,5 fois la précédente, que le
tampon (qui évite d'allouer) rend le même dessin que le chemin simple, et
que la position dessinée est celle de l'instant **t − 1/60 s** — le retard
d'un pas, constant, qui rend le mouvement lisse.

```bash
npx esbuild tests/entredeuxpas.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/edp.cjs && node /tmp/edp.cjs
```

À 60,00 Hz pile, l'accumulateur reste collé à zéro et le défaut ne se
montre pas : c'est dès que l'écran n'est PAS à 1/60 s qu'il apparaît —
60,10 Hz, et surtout les 120 Hz d'un iPhone Pro, où une image sur deux
restait sur place.

`tests/mortes.js` vérifie qu'une boule sortie garde sa vitesse, roule sans
toucher personne jusqu'à la planche hors-jeu, reste enregistrée avec
`dead:true`, ne compte ni au score ni pour le tour — au bit près.

`tests/donnee.js` vérifie le moteur du lancer à la donnée : que la forme
close du vol reproduit la table de calibrage du prototype, que la boule
tombe là où on l'a visée (≤ 1 px), que le nombre d'images de vol et le
roulé suivent le prototype converti à l'échelle du terrain, que le
cochonnet emprunte la trajectoire de la demi-portée et couvre la zone
légale, que le tir au fer chasse la boule frappée sur tout le terrain, que
deux simulations du même corps donnent le même résultat au bit près, que
la dispersion tire uniformément dans son ellipse, et qu'aucun sous-pas ne
dépasse le rayon d'une boule (pas de tunnel — repris de `vitesse.js`).

```bash
npx esbuild tests/donnee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/donnee.cjs && node /tmp/donnee.cjs
```

`tests/visee.js` relit aussi, une par une, les valeurs du prototype
reprises au lot 6 — caméra de visée, focale, zoom de concentration, cotes
du geste, grossissement des lointains — et vérifie qu'il n'y a plus qu'un
terrain et qu'une partie enregistrée sur un ancien est migrée. Il vérifie
par ailleurs le geste du lancer à la donnée hors navigateur :
que `deprojeter` est l'inverse exact de `projeter` (1 000 points), que la
machine du geste respecte ses seuils (un tap de moins de 0,25 s pose la
cible sans lancer, la cible se pose 84 px au-dessus du doigt, un nouveau
toucher l'ajuste en relatif — la cible garde son écart avec le doigt À
L'ÉCRAN, la perspective faisant que dix pixels de doigt ne sont pas dix
pixels de terrain —, un glissé de plus de 7 px remet la concentration à
zéro), et que les couleurs de la visée sont déclarées dans les deux
chartes.

```bash
npx esbuild tests/visee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/visee.cjs && node /tmp/visee.cjs
```

