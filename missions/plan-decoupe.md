# Plan court de la découpe

Écrit le 18 décembre 2026, avant tout code, comme le demande `mission-decoupe.md`
(« D'abord, un plan court »). Mesuré sur le commit `627ec0a` (lot 7 à la
livraison 3). Rien n'a été modifié dans le dépôt en dehors de ce fichier.

Six questions étaient posées. Voici les six réponses, dans l'ordre.

## Tranché par Flavio, 18 décembre

- **Feu vert pour les livraisons 0 et 1.** La livraison 2 attend son accord.
- Pendant la livraison 1, ce fichier part dans `missions/`.
- « Réglages chiffrés » veut dire **réglages en chiffres** : les valeurs
  réglables du jeu. Aucun chiffrement. Les deux documents sont corrigés.
- **Le lot 8 et le lot 9 attendent la fin de la découpe.**
- Acceptés tels que proposés : `corpsDonnee` dans `lancer` et les nombres
  partagés dans `contrats` ; la projection et les primitives de tracé dans
  `camera` ; l'horloge de la boucle en paramètre ; l'empreinte de partie à la
  livraison 0 ; la source GitHub Actions.
- Quatre ajouts demandés, portés aux points 2, 4 et 5 ci-dessous.

---

## 1. Où va chaque morceau

### `App.jsx`, lignes 1 à 2080 (hors du composant)

| Lignes | Ce que c'est | Module |
| --- | --- | --- |
| 1–8 | Les imports | disparaissent |
| 19–43, 165–185 | `VIEW_W`, `VIEW_H`, `DENSITE`, `HORS_*`, `reglerVue`, `dimensionsVue`, `densiteVue`, `DENSITE_MAX` | `camera` |
| 45–163 | Le compteur `?mesure` (`MESURE`) | `outils` |
| 173–177 | `BANDE_H`, `BANDEAU_BAS`, `decorLargeur` | `decor` |
| 187–257, 330–333 | `PX_METRE`, `TER`, `TERRAINS`, `TERRAIN_UNIQUE`, `ANCIENS_TERRAINS`, `terrainDe`, `departDe`, `pxParMetre` (463) | `terrain` |
| 194–198 | `COTES_DU_GESTE` | `lancer` |
| 201–219 | `TEAMS`, `TEAM_NAMES`, `CIBLES`, `TARGET`, `cibleDe` | `contrats` |
| 202 | `TEAM_COLORS` | `socle/couleurs.js` |
| 204 | `CRIS` | `son` |
| 208–214 | `POLL_MS`, `TEMPS_LANCER_DONNEE`, `TEMPS_TOURNEE`, `TEMPS_PAUSE`, `PAUSE_ALERTE` | `contrats` (réglages en chiffres) |
| 219 | `estApp` | `outils` |
| 259–295 | `cleDuTour`, `peutPauser`, `poserPause`, `leverPause`, `expirerPause` | `regles` |
| 297–328 | `numeroLibre`, `numeroDisponible`, `chefImpose`, `figureParDefaut` | `regles` |
| 335–448 | `dist`, `activeTeams`, `nextToPlay`, `scoreMene`, `idAleatoire`, `ajouterJoueur`, `placeLibre`, `newMene` | `regles` |
| 465–482, 545–557 | Les lois du prototype (`G_PROTO`…`MASSE_COCH`), `PAS_PHYS`, `PAS_MAX`, `loisDe` | `contrats` (les nombres) + `physique` (`loisDe`) |
| 484–543 | `CHAMPS_DESSIN`, `tamponDessin`, `releverCorps`, `corpsDessines` | `physique` |
| 558–623, 626–660, 662–710, 769–840 | `DEG`, `POSES_DONNEE`, `mainDe`, `COUPS_DONNEE`, `ORDRE_COUPS`, le vol du cochonnet, `volDeLaMain`, `volDonnee`, `concentration`, `dispersion`, `tirerChute`, `etatVisee`, `S_TREMBLE`, `lancerDuChrono`, `corpsDonnee`, `lancerDonnee` | `lancer` |
| 711–767 | `RECUL_HASARD`, `cibleAuHasard` | `lancer` |
| 842–989 | `makeBodies`, `toucheLeSable`, `stepPhysics` | `physique` |
| 991–1037, 1039–1221 | `NIVEAUX_BOT`, `ORDRE_BOTS`, `PRENOMS_BOT`, `doitJouerPourLeBot`, `simulerDonnee`, `chutePour`, `noterTapis`, `noterCochonnet`, `zoneDeChute`, `coupDuBot`, `GRACE_BOT_MS` | `bot` |
| 999–1008 | `PRENOMS_PROVENCE`, `MOTS_CODE`, `prenomAleatoire`, `codeAleatoire`, `lienPartie` | `partie` |
| 1016–1024 | `meneurDe` | `regles` |
| 1223–1367 | Tout le son (`audioCtx`, cigales, ambiance, ivresse) | `son` |
| 1369–1568 | `DB_URL`, `normalize`, `loadGame`, `revSuivante`, `ecrireGame`, `saveGame`, `PREFIXE_LANCERS`, `urlLancers`, `jetonNeuf`, `requeteBornee`, `reserverLancer`, `effacerReservations` | `partie` |
| 1570–1735 | L'ancien décor en bande (photo, stylisé, `bandeDecor`) | `decor` + **`A-RETIRER.md`** |
| 1737–1930 | `CREME`/`NUIT`/`PASTIS`, `CSS_BASE`, `ICONES`, `Ico`, `Verre`, `Boule`, `Trophee`, `CSS_FETE`, `Confettis`, `CSS_IVRESSE`, `ivresseStyle` | `socle` |
| 1932–2000 | `Didacticiel` | `ecrans/didacticiel` |
| 2001–2026 | `Compteur` (la surimpression) | `socle` |
| 2027–2079 | `PanneauAide` | `ecrans/aide` |
| 4526–fin | `styles` | `socle` |

Les quatre petites fonctions de calcul déjà en double entre `App.jsx` et
`vuejoueur.js` — `lerp` (665 et 23), `smooth` (666), `clamp` (23), `dist` (337)
— rejoignent `rotY` (38) dans **`outils/maths.js`**, pur, **une seule copie
pour tout le dépôt** (tranché par Flavio). J'y ai ajouté `smooth` et `dist`,
qui n'étaient pas nommés mais sont de la même nature ; dites-le si vous
préférez les laisser où ils sont.

`figures.jsx` se coupe en deux : les listes et `figureValide` → `contrats` ;
`Portrait` et les dessins → `personnages`. `chartes.js` part entier dans
**`socle/couleurs.js`** (données pures, aucun React), avec `TEAM_COLORS` et les
couleurs nommées `CREME`/`NUIT`/`PASTIS`. `decor.js` → `decor`.

**Le partage `contrats` / `socle`** (tranché par Flavio) : `contrats` ne garde
que ce dont le moteur et le futur serveur du classé ont besoin — `TEAMS`,
`TEAM_NAMES`, les cibles, les nombres partagés, le catalogue des figures.
Toutes les couleurs vont dans `socle`. Un serveur qui compte des points n'a
rien à faire d'une teinte ; et le jour où une charte change, rien du moteur
n'est touché.

### `vuejoueur.js` (723 lignes)

| Lignes | Ce que c'est | Module |
| --- | --- | --- |
| 16–53, 59–138 | `CAM_VISEE`, `VUE`, `ZOOM_VISEE`, `NEAR`, `basisDe`, `cameraRepos`, `cameraVoulue`, `cameraVisee`, `retourNeuf`, `majRetour` | `camera` |
| 168–226 | `vueMetres`, `enMetres`, `vueDe`, `projDans`, `projMonde`, `projeter`, `deprojeter`, `horizonDe`, `grossi` | `camera` |
| 252–266, 298–324 | `tracePoly`, `decoupe`, `cercleSol`, `ligneMonde` (les primitives de dessin au sol) | `camera` |
| 140–166 | `hauteurDeVol` | `physique` |
| 228–250 | `effetsNeufs`, `semerPoussiere`, `majEffets` | `sol` |
| 325–432 | `lesCailloux`, `dessinerTerrain`, `ombreBoule`, `dessinerBoule` | `sol` |
| 30–36, 434–526 | `POSES`, `membre`, `dessinerJoueur` | `personnages` |
| 528–628 | `vuePartagee` → `boucle` ; `ouvrirCouche` → le `monter` de **chaque couche** (voir point 3) ; `mesureur` → `outils` ; `dessinerCoucheDecor`/`Sol`/`Devant` → le `dessiner` de `decor`/`sol`/`sol` | `boucle` ne garde que l'enveloppe |
| 630–723 | `RAYON_CIBLE`, `polygoneTerrain`, `dessinerVisee` | `lancer` |
| 22–23, 38 | `clamp`, `lerp`, `rotY` | **`outils/maths.js`**, une seule copie |

### Le composant `Petanque` (lignes 2081 à 4522)

| Module | Ce qui y part |
| --- | --- |
| `camera` | `camRef`, `lastRef`, `dtCamera`, `RETOUR_CAMERA`, `suiviRef`, `retourRef`, `boucleCamRef`, `camPrecRef`, `vitCamRef`, `noterVitesseCamera`, `avancerCamera`, `cameraPosee`, `camToursRef`, `boucleCamera`, `animerCamera`, `lancerRetourCamera` |
| `boucle` | `ELAN`, `elanRef`, `boucleElanRef`, `lancerElan`, `armerCameraElan`, `arreterElan`, `pasElan`, `gesteRenduRef`, `peindre`, `optsCouches`, `dessinerRef`, `lancerAnimationReplay`, et la boucle d'images contenue dans `throwBoule` |
| `sol` | `effetsRef`, `tracesRef`, `avantPas`, `apresPas` (les trous, les sillons, la poussière, la secousse demandée) |
| `partie` (ce qui **décide**) | `gel`, `gelRef`, et les déclencheurs `autoLancerRef`, `botRef`, `tourneeBotRef`, `tourneeExpRef`, avec les compteurs de temps qui les alimentent : `tourVuRef`, `tourDepuisRef`, `pauseDepuisRef`, `tourneeVueRef`, `tourneeDepuisRef`, `enCoursVuRef`, `enCoursDepuisRef`, `ecouleMs` |
| `partie` | `gameRef`, `replayedRef`, `revVueRef`, `etrangersRef`, `dernierVolRef`, `meIdRef`, `seenTourneeRef`, `animatingRef`, `refreshRef`, `poserAnimating`, `verifierGel`, `figer`, `rattraper`, `integrer`, `refresh`, `join`, `mutate`, `pickTeam`, `ajouterBot`, `retirerBot`, `entrerEnJeu`, `remplacerParBot`, `laisserJoueur`, `mettreEnPause`, `reprendre`, `pauseExpireeRef`, `reprendreMain`, `setBoules`, `setSansTournee`, `setSansCris`, `setCible`, `changerFigure`, `changerNumero`, `start`, `resetGame`, `offrirTournee`, `perdreLancer`, `publierLancer`, `commit`, `codeDuLien`, `saisirCode`, `creerPartie`, `partager`, `quitter`, le flux et le sondage |
| `lancer` | `coup`, `viseeRef`, `viseeRev`, `majVisee`, `coupDuTour`, `focDeVisee`, `terrainDuDoigt`, `ecranDeCible`, `viser`, `etatDeVisee`, `aideDuGeste`, `boucleRef`, `boucleVisee`, `demarrerBoucle`, `posCanvas`, `donneeDown`, `donneeMove`, `donneeUp`, `surPointerDown/Move/Up/Cancel` |
| `son` | `cigales`, `ambiance`, `basculerCigales`, `basculerAmbiance`, `criCompteurRef`, `tenantRef` |
| `ecrans/jeu` (ce qui **affiche**) | `plaque`, `scoresAvant`, `scoresVusRef`, `cri`, `criTimerRef`, `crier`, `messageChrono`, `chronoTimerRef`, `direChrono`, `retour`, `retourTimerRef`, `direRetour`, `cadreRef`, `bandeRef`, `largeurVue`, `largeurBande`, les trois `canvas*Ref`, `decorVuRef`, `rail`, `verreGrave`, `flanc`, `ligneCentre`, `capacite`, `enPastilles`, `restantes`, `nomCourt`, `nomLong`, `NOMS_GRAVES`, `trois`, `crans`, `railH`, `railPas`, `railTop`, `scoreDe`, `nomTour`, `turnPlayer`, `absentAProposer`, `pointLive`, `equipes`, `chrono`, et les seuls décomptes affichés : `resteTemps`, `tourneeReste`, `pauseReste` |
| `ecrans/accueil` | lignes 3972–4014, `name`, `code`, `saisirCode` (l'écran) |
| `ecrans/salon` | lignes 4016–4182, `galerie`, `reglagesOuverts` |
| `ecrans/fin` | la branche `finished` du rendu |
| `ecrans/tournee`, `ecrans/didacticiel`, `ecrans/aide` | `offrirTournee` (l'écran), `tuto`, `fermerTuto`, `aide` |
| `ecrans/reglages` | `charte`, `choisirCharte`, `options`, `CH`, `ligneAide`, `choisirLigneAide`, `niveauBot`, `basculerPleinEcran`, `pleinEcranPossible`, `outils` |
| `socle` | `S`, `notice`, `busy`, `styles` |
| reste dans `App.jsx` | `screen`, `game`, `meId`, `animating`, `me`, `meneur`, `isHost`, `turnId`, `myTurn`, `cleTour`, `enPause`, `peutLancer`, `cochToThrow`, `ivresseNiveau`, `T` — l'état dérivé et le choix de l'écran, rien d'autre |

**Ce qui décide va dans `partie`, ce qui affiche reste dans `ecrans/jeu`**
(tranché par Flavio). Le lancer automatique du chrono, le coup d'un bot,
la tournée d'un bot et l'expiration d'une tournée ne sont pas de l'affichage :
ce sont des décisions, qui écrivent dans la partie. Elles partent donc dans
`partie` avec les compteurs qui les déclenchent, et `ecrans/jeu` ne garde que
les trois décomptes qu'il peint. Deux raisons, et la seconde est la plus
importante : **la refonte de l'écran de jeu (mission des écrans de la v1) ne
doit pas pouvoir casser le lancer automatique ni les bots** — après la
livraison 5, une session `ecrans/` ne pourra littéralement plus les atteindre ;
et **le serveur du classé en aura besoin** (étape C), puisque c'est lui qui
fera jouer les bots et expirer les tours, sans aucun écran.

**`throwBoule` (3273–3513, 240 lignes) est la seule fonction coupée en
trois** : la décision et le tirage du point de chute → `lancer` ; la boucle
d'images → `boucle` ; l'annonce, le verdict et l'écriture → `partie`. C'est le
seul endroit où la règle « on déplace, on ne réécrit pas » ne suffit pas ; il
se fait à la livraison 4, et c'est lui que l'empreinte et le journal des
écritures surveillent de près.

---

## 2. Ce que contient chaque contrat

**Un contrat n'est pas une copie.** C'est la règle qui tient tout ce point :
l'état d'une partie et un coup n'existent **qu'à un seul endroit du code**.
`contrats` *déclare* les noms de champs et les valeurs par défaut, une fois ;
aucun module ne les redéclare, et aucun ne se fabrique sa propre version de la
forme. Deux conséquences, à vérifier par le script de la livraison 6 :

- **`contrats` n'importe aucun module.** Ni `terrain`, ni `regles`, ni rien.
  C'est de la donnée et des noms, pas du code qui calcule. Le script
  `npm run frontieres` échoue si un import apparaît dans `src/contrats/`.
- **Un seul constructeur par forme.** Un coup se fabrique dans `corpsDonnee`
  (`lancer`) et nulle part ailleurs. Un état de partie se fabrique ou se
  répare dans `normalize` et nulle part ailleurs.

**Où vit `normalize`.** Dans **`partie/normaliser.js`**. Pas dans `contrats`,
parce que `normalize` *calcule* : il migre les anciens terrains (il lui faut
`TERRAINS`, `ANCIENS_TERRAINS`, `TERRAIN_UNIQUE` → `terrain`), il répare les
figures en double (il lui faut `figureParDefaut` et `numeroLibre` → `regles`)
et il borne la cible (`CIBLES`, `TARGET` → `contrats`). Trois dépendances, donc
il ne peut pas être dans le tronc commun sans le faire dépendre de deux
modules. Et il vit dans `partie` parce que `partie` est, par définition
d'`ARCHITECTURE.md`, « tout ce qui lit et écrit une partie » : c'est la seule
porte par laquelle un état entre dans le jeu, donc le seul endroit qui ait
besoin de le réparer.

Deux précisions qui en découlent :

- **`partie/normaliser.js` ne contient aucun `fetch`.** Le reste de `partie`
  en contient ; ce fichier-là, non. L'étape C (le serveur du classé) pourra
  donc le charger tel quel pour vérifier un état, sans embarquer Firebase.
- **Le moteur ne normalise jamais.** `physique`, `regles` et `bot` reçoivent un
  état déjà normalisé. Un banc qui a besoin d'un état part de `partie`.

Enfin, un cas qui ressemble à une copie et n'en est pas : `makeBodies`
(`physique`, 842) fabrique des corps au repos à partir de l'état, pendant que
`corpsDonnee` (`lancer`) fabrique un corps au lâcher. Ce sont deux
constructeurs pour deux choses différentes — mais ils lisent tous les deux
`R_BOULE`, `R_COCH`, `MASSE_BOULE` et `MASSE_COCH` **dans `contrats`**, jamais
chacun les siens.

**`contrats/partie.js` — l'état d'une partie.** C'est ce que `normalize` (1373)
garantit, et c'est exactement ce qui circule dans Firebase :

```
code, rev, phase ("lobby" | "playing" | "finished"), terrain, cible (5|9|13),
privee, boulesEach, sansTournee, sansCris, enCours,
players[] : { id, name, team ("A"|"B"|"C"), bot, fig { nom, chef, polo, num } }
scores { A, B, C }, drinks { A, B, C }, absents { id: n },
mene { num, firstTeam, boules[], cochonnet, left { id: n } },
replay { id, startAt, before { boules[], cochonnet }, thrown },
pause { par, tour }, tourneePending, lastTournee, streak
```

Un corps posé : `{ x, y, r, mass, kind, team, pid }`. Pas d'horodatage nulle
part : `rev` est la version, et chaque appareil mesure les durées à sa propre
horloge.

**`contrats/coup.js` — un coup.** Ce que `lancer` sort et ce que `physique`
reçoit : le corps au lâcher, tel que `corpsDonnee` (780) le rend.

```
{ x, y, r, mass, kind ("boule"|"coch"), air, vx, vy, vz, chute?, tir?,
  team?, pid? }
```

Plus l'intention qui l'a produit, qui ne voyage pas : `{ coup, cible, s }`.

**`contrats/reglages.js` — les réglages en chiffres.** Un seul fichier pour tout ce qui est
réglé à la main et lu par plusieurs modules : les lois du prototype (469–482),
les rayons et les masses, les durées (`TEMPS_LANCER_DONNEE`, `TEMPS_TOURNEE`,
`TEMPS_PAUSE`, `PAUSE_ALERTE`, `POLL_MS`, `ELAN`, `GRACE_BOT_MS`), les équipes
et leurs couleurs, les cibles. **C'est ce fichier qui dénoue le nœud du point
3** : `physique` et `lancer` ont tous les deux besoin de `R_BOULE` et de
`MASSE_COCH`, et aucun des deux ne peut les posséder sans dépendre de l'autre.

---

## 3. Les imports qui tourneraient en rond

Quatre, dont trois existent déjà aujourd'hui.

**a) `physique` ⇄ `lancer`.** `corpsDonnee` (780) appelle `mainDe` et
`volDeLaMain` (le geste → `lancer`) *et* `loisDe`, `departDe`, `R_BOULE`,
`MASSE_BOULE` (→ `physique`). Mettre `corpsDonnee` dans `physique` ferme la
boucle.
*Évité ainsi* : `corpsDonnee` et `lancerDonnee` vont dans **`lancer`** — un
corps au lâcher *est* un coup, c'est la sortie du module. Les nombres partagés
vont dans `contrats`. Sens unique : `lancer → physique`, `lancer → terrain`.
`physique` n'importe jamais `lancer`.

**b) `decor` → `vuejoueur` (existe : `decor.js` ligne 17).** `decor.js` importe
`tracePoly`, `projMonde` et `horizonDe`. Si ces primitives allaient dans `sol`,
`decor` dépendrait de `sol` — contraire à `ARCHITECTURE.md`, où `decor` ne
reçoit que la caméra.
*Évité ainsi* : la projection et les primitives de tracé vont dans **`camera`**
(elles ne sont que la caméra appliquée à un point). `decor → camera`,
`sol → camera`, `personnages → camera`, et ces trois-là ne se connaissent pas.

**c) `regles` → `figures.jsx` → React (existe).** `figureParDefaut`,
`chefImpose` et `normalize` lisent `ORDRE_FIGURES`, `ORDRE_CHEFS`,
`ORDRE_POLOS`, `figureValide`, qui vivent dans un fichier qui importe React.
Le script `npm run frontieres` de la livraison 6 refuserait ce module du
moteur.
*Évité ainsi* : le catalogue des figures (les listes et `figureValide`) va dans
**`contrats`** — c'est l'état de partie qui porte `fig`, donc c'est un contrat.
`personnages` ne garde que les images, les poses et `Portrait`.

**d) `vuejoueur` → `chartes.js` (existe, ligne 11).** Les trois couches
résolvent `charteDe(charte)` elles-mêmes.
*Évité ainsi* : `chartes.js` est de la donnée pure, sans React. Il part entier
dans **`socle/couleurs.js`**, et aucune signature ne change.

**Ce que la décision sur les couleurs demande au script des frontières.**
`socle` contient aussi des composants React (`Ico`, `Verre`, `styles`…). Si le
script interdisait tout import de `socle` depuis le moteur, `dessinerVisee`
(dans `lancer`) ne pourrait plus lire sa charte. La règle exacte est donc :
**un module du moteur peut importer un fichier du tronc commun à condition que
ce fichier soit lui-même sans React, sans navigateur et sans réseau** — ce que
le script vérifie de proche en proche, et non sur le seul nom du dossier.
`socle/couleurs.js` passe, `socle/index.js` non. C'est aussi ce qui autorise
`outils/maths.js` partout.

**Le reste est à sens unique et le reste** : `partie → regles, terrain,
contrats` ; `bot → regles, lancer, physique, terrain` ; `boucle → camera,
physique` et **rien d'autre** — les couches lui sont *données* par
`ecrans/jeu` sous forme d'une liste de couches, ce qui est la seule façon de
garder dans `sol` les traces et la poussière que la boucle appelle après chaque
pas, sans que la boucle les connaisse. **Une couche monte elle-même son
canvas** (tranché par Flavio) :

```
{ monter(canvas),   // la couche prend le canvas et ouvre SON contexte
  dessiner(v, …),   // une image
  parPas?(corps, T) // après chaque pas de physique, si la couche en a besoin
}
```

C'est `monter` qui porte la décision : `ouvrirCouche` (`vuejoueur.js` 547), qui
fait aujourd'hui le `getContext("2d")` et la mise à l'échelle de la densité,
n'entre donc **pas** dans `boucle` — il se recopie dans le `monter` de chaque
couche. **`sol` pourra ainsi passer du 2D à WebGL (suite du lot 7) sans
toucher une ligne de `boucle` ni d'`ecrans/jeu`** : `ecrans/jeu` crée les trois
balises `<canvas>` et les donne, `boucle` les fait suivre, et seule la couche
sait ce qu'elle en fait. `son` est appelé de
la même façon, par rappel.

---

## 4. Une adresse d'essai par branche

**La contrainte, vérifiée et non supposée.** Un dépôt n'a **qu'une seule
source de publication** à la fois, et quand c'est une branche, le dossier ne
peut être que la racine ou `/docs`
([configurer la source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)).
On ne peut donc pas « publier chaque branche » : il faut **un seul site** qui
contienne tout.

**Ce que je propose.** Source = **GitHub Actions**. Un seul ouvrage
(`.github/workflows/pages.yml`), déclenché par un envoi sur n'importe quelle
branche, qui construit `main` à la racine et chaque autre branche sous
`b/<branche>/`, et publie le tout en un seul dépôt d'artefact.

- `https://pasqualiniflav-rgb.github.io/petanque/` — le jeu, inchangé.
- `https://pasqualiniflav-rgb.github.io/petanque/b/decor-lavande/` — l'essai.

Une branche effacée disparaît d'elle-même à l'envoi suivant : il n'y a rien à
nettoyer. Les liens de partie existants continuent de marcher — `lienPartie`
(1008) se fabrique à partir de `location.pathname`, donc une branche produit
des liens à sa propre adresse, et le même code de partie reste jouable entre
une branche et `main` (même base Firebase).

**Les trois règles de l'ouvrage** (demandées par Flavio) :

1. **La racine du site est TOUJOURS construite depuis `main`**, quelle que soit
   la branche qui déclenche. Un envoi sur `decor/lavande` ne peut donc pas
   abîmer l'adresse du jeu : l'ouvrage prend `main` pour la racine et le commit
   poussé pour `b/<branche>/`. L'adresse du jeu ne dépend que de `main`.
2. **Une branche qui ne compile pas est sautée**, sans bloquer les autres.
   Chaque branche se construit dans son propre pas, en « continue-on-error » :
   si `decor/lavande` casse, son dossier garde la version précédente ou reste
   absent, et `main` plus les autres branches sont publiés quand même.
   L'ouvrage se termine en échec visible (pour que Flavio le voie dans
   l'onglet Actions) mais **après** avoir publié ce qui compile.
3. **Une seule publication à la fois.** `concurrency: { group: "pages",
   cancel-in-progress: false }` : deux sessions qui poussent en même temps font
   la queue au lieu de se recouvrir, et aucune publication n'est annulée en
   cours de route.

**Le compteur `?mesure` dit quel jeu est chargé.** L'ouvrage écrit le commit
(sept caractères) et le nom de la branche dans le jeu à la compilation, et le
compteur les affiche en tête de son bandeau. C'est ce qui permet de dire, en
regardant l'iPhone, si l'on essaie bien la bonne branche. **Rien d'autre ne
change à l'écran** : le compteur ne s'allume toujours qu'avec `?mesure` dans
l'adresse (ligne 2013 : `if (!MESURE.actif) return null`), et sans lui aucun
pixel ne bouge. Hors `?mesure`, les deux valeurs restent lisibles dans la
console (`window.MESURE`, posé ligne 162).

**Pourquoi pas une branche `gh-pages`** (l'autre solution, qui marche aussi) :
avec une branche pour source, GitHub reconstruit le site à chaque envoi, et il
y a **une limite souple de 10 constructions par heure** — « *this limit does
not apply if you build and publish your site with a custom GitHub Actions
workflow* »
([les limites](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).
Avec la règle 7 (« des commits petits, un par déplacement ») et plusieurs
sessions en parallèle ensuite, on taperait dedans. Je garde la branche
`gh-pages` en solution de repli si l'ouvrage pose problème.

**Ce que Flavio clique.** Une seule fois, après que j'aie poussé l'ouvrage :

1. `github.com/pasqualiniflav-rgb/petanque` → **Settings** → **Pages**
2. Sous **Build and deployment**, **Source** → choisir **GitHub Actions**
3. Rien d'autre. (Ni secret, ni jeton : l'ouvrage demande ses droits lui-même
   dans son fichier, et « *anyone with write access to a repository can modify
   the permissions granted to the `GITHUB_TOKEN` […] by editing the
   `permissions` key in the workflow file* »
   ([les droits de l'ouvrage](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)).)

**Un clic de plus, peut-être.** Il se peut que l'environnement `github-pages`
n'accepte au départ que la branche par défaut — la documentation le présente
comme une recommandation, sans dire ce qui est posé d'office. Si l'essai d'une
branche est refusé, le clic est : **Settings** → **Environments** →
**github-pages** → **Deployment branches** → **No restriction**. Je le
vérifierai par un vrai essai à la livraison 1 plutôt que de l'affirmer ici.

**La preuve que c'est gratuit**, sur les pages de GitHub, le 18 décembre 2026 :

| Ce qu'il faut | Ce que disent les pages de GitHub |
| --- | --- |
| Pages | « *Each Account comes with access to the GitHub Pages static hosting service* » ([conditions](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features)) |
| Les constructions | « *The use of standard GitHub-hosted runners is free: In public repositories* » ([facturation d'Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)) — le dépôt est public et le reste (règle 8) |
| La taille | « *Published GitHub Pages sites may be no larger than 1 GB* » ; bande passante 100 Go par mois, souple ([les limites](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) |

**Chaque branche publie un `dist/` complet, les sons compris.** Pas de
mutualisation des `.mp3` depuis la racine, même si c'était tentant pour le
poids : une branche du module `son` ne pourrait alors pas s'essayer à son
adresse, et surtout le jeu d'une branche ne serait plus le même que celui de
`main` — ce qui retirerait tout son sens à l'essai. Le compte tient largement :
2,6 Mo de sons par branche, et quelques centaines de Ko pour le reste, contre
1 Go de plafond. Même à dix branches ouvertes on est à 3 % du plafond.

**Un point à retenir pour plus tard, pas pour maintenant.** Les conditions de
GitHub disent aussi que Pages « *is not intended for or allowed to be used as a
free web hosting service to run your online business, e-commerce site* ». La
boutique et les achats du cadrage ne pourront donc pas vivre sur GitHub Pages :
cela confirme le déménagement vers l'hébergement de Firebase déjà prévu dans
« À trancher plus tard » d'`ARCHITECTURE.md`. Rien à faire dans cette mission.

---

## 5. Ce qu'aucune mesure ne peut prouver

Les preuves du tableau de la mission couvrent le résultat d'un lancer (bit pour
bit), les écritures d'une partie jouée par script, et les écrans à l'arrêt.
Elles **ne couvrent pas** ceci :

| Ce qui échappe à la mesure | Pourquoi | Comment je le vérifie |
| --- | --- | --- |
| **Le mouvement** : l'élan, le vol, le retour de caméra, le dessin entre deux pas | Ce que l'écran montre à un instant dépend de l'heure réelle ; deux exécutions ne tombent jamais sur les mêmes images | **Une horloge donnée en paramètre.** La boucle de la livraison 4 reçoit son `dt` au lieu de le lire (`dtCamera`, 2153) — permis par la règle 2. Un banc lui sert alors une suite de `dt` fixée, et imprime caméra et positions dessinées à chaque image : comparable bit pour bit, avant et après. C'est la seule façon de prouver que fondre les deux boucles en une ne change rien |
| **Les courses entre deux téléphones** sous vraie latence | Le journal prouve l'ordre d'une partie scriptée, pas d'un conflit réel | `banc-concurrents.html` et `banc-deux-clients.html` tels quels, plus la partie à deux appareils de Flavio après chaque livraison |
| **Le chronomètre** et les expirations (pause, tournée, bot) | Comptés sur l'horloge du téléphone | Les décisions sont déjà pures (`lancerDuChrono`, `expirerPause`, `doitJouerPourLeBot`) et `tests/chrono.js` et `tests/pause.js` les couvrent ; seul le déclencheur bouge, et il est relu à la main, ligne à ligne |
| **Le son** | Aucun banc | Relu ligne à ligne ; Flavio écoute. Noté comme trou dans la notice de `son` |
| **Le flux Firebase** (temps réel, sondage de secours, reprise après veille) | Dépend du réseau | Même code déplacé sans retouche ; le journal des écritures couvre le reste ; essai réel par Flavio |
| **iPhone** : plein écran, déverrouillage du son au premier geste, retour d'arrière-plan | Pas reproductible hors appareil | Flavio, après chaque livraison (déjà dans la mission) |
| **« Rien ne s'alloue en régime »** (505–508) | Le ramasse-miettes ne se mesure pas au bit | `?mesure` : la pire image sur six lancers, comparée à la référence de la livraison 0 |
| **Les écrans** au pixel près | Polices, densité, animations CSS en cours : deux captures du même écran peuvent différer légèrement | Horloge figée *et* animations coupées à la capture ; tout écart restant est montré et expliqué, comme le dit la mission |

**Et une limite du jeu de preuves lui-même** : `tests/empreinte.js` prouve que
le *lancer* ne bouge pas, pas que le *jeu* ne bouge pas. Entre les deux il y a
`makeBodies`, `noterTapis`, `scoreMene` et la fin de mène. D'où l'**empreinte
de partie** de la livraison 0 (acceptée) : la même partie scriptée que celle du
journal, dont on imprime en hexadécimal le tapis après chaque lancer et les
scores après chaque mène. Elle ne change aucun test existant (règle 5), elle en
ajoute un — le onzième.

**Le hasard lui est donné en paramètre.** Une partie ne se rejoue à l'identique
que si l'on maîtrise ses tirages. La logique du jeu contient **sept**
`Math.random`, et deux prennent déjà une source en paramètre — c'est la façon
de faire de la maison, je ne fais que l'étendre aux cinq autres :

| Ligne | Fonction | État |
| --- | --- | --- |
| 689 | `tirerChute` | déjà `rnd || Math.random` |
| 741 | `cibleAuHasard` | déjà `rnd || Math.random` |
| 405 | `idAleatoire` (l'identifiant d'un joueur) | à paramétrer |
| 1005 | `prenomAleatoire` (le prénom d'un bot) | à paramétrer |
| 1006–1007 | `codeAleatoire` (le code de partie) | à paramétrer, deux tirages |
| 1489 | `jetonNeuf` (le jeton d'une réservation) | à paramétrer |

**Le tirage par défaut ne change pas d'un iota** : la source vaut
`Math.random` quand on ne la donne pas, exactement comme aux lignes 689 et 741.
Hors banc, le jeu tire donc ce qu'il tirait, avec les mêmes bits de hasard dans
le même ordre — l'empreinte de lancer le prouvera. Seul le banc passe une
source réglée sur une graine fixe.

Les neuf autres `Math.random` du dépôt ne sont pas touchés : trois dans le son
(1295, 1297, 1306), trois dans les confettis (1881–1883), un dans la tournée
offerte par un bot (2994), et ceux de la poussière et de la secousse dans
`vuejoueur.js` — ils ne décident de rien dans la partie, et l'empreinte ne les
lit pas.

---

## 6. Le lot 8 peut-il démarrer à la fin de la livraison 2 ?

**Tranché par Flavio le 18 décembre : non. Le lot 8 et le lot 9 attendent
la fin de la découpe.** Les trois raisons, pour mémoire, la première étant
rédhibitoire.

1. **Le lot 8 modifie le tronc commun.** Son ordre de mission dit : « *chaque
   corps en mouvement a une position et une vitesse verticales* » et
   « *l'état partagé : y porter ce qu'il faut pour que tous les appareils
   rejouent le même lancer* ». C'est donc `contrats/coup.js` et
   `contrats/partie.js` qui changent. Or la règle 4 d'`ARCHITECTURE.md` est
   explicite : « *le tronc commun ne se modifie que sur `main`, par une seule
   session, quand rien d'autre n'est en cours* ». Le lot 8 est précisément le
   cas que cette règle interdit.
2. **Il casse l'instrument de preuve de la découpe.** Le lot 8 change exprès le
   résultat des chocs, donc l'empreinte. Tant que la découpe s'appuie sur
   « même sortie, bit pour bit » comme preuve principale, deux branches qui
   font bouger cette même référence en même temps rendent toute comparaison
   illisible.
3. **Il déborde de `physique`.** Un choc creuse, fait de la poussière et fait
   du bruit : il touche `sol` (`semerPoussiere`, `apresPas`) et `son`, et il
   passe par la boucle — qui n'est unifiée qu'à la livraison 4. Du travail
   écrit contre la structure à deux boucles serait à refaire.

**Ce qui pourrait démarrer en parallèle dès la livraison 1, sans risque** :
l'app (`app/`, déjà prévu par la mission), et — si Flavio veut remplir la file
— le lot 7 livraisons 4 et 5 dès la fin de la livraison 4, puisque la couche
3D vit entièrement dans `sol` et que la boucle sera alors en place.

La règle 1 d'`ARCHITECTURE.md` a été réécrite en conséquence : une mission qui
traverse plusieurs modules les déclare tous au départ, personne d'autre n'y
travaille pendant ce temps, et si elle change un contrat elle commence par là,
seule, sur `main`. Les lots 7, 8 et 9 en sont l'exemple : ils se suivent, et
ils se partagent `contrats`, `physique`, `sol` et `terrain`.

---

## Reste à faire, dans l'ordre

1. **Livraison 0 — la référence d'avant.** Feu vert donné.
2. **Livraison 1 — l'outillage.** Feu vert donné. Un seul clic attendu de
   Flavio en cours de route : Settings → Pages → Source → GitHub Actions. Ce
   fichier part dans `missions/` à ce moment-là.
3. **Livraison 2 — le déménagement.** **Attend l'accord de Flavio.**

Un détail mesuré en passant : il existe déjà un `package.json` sur le Mac, mais
il est dans `.gitignore` (avec `package-lock.json`). La livraison 1 les sortira
de `.gitignore` pour les mettre dans le dépôt avec les versions fixées. Je le
signale parce que la mission dit « pas de `package.json` » : c'est vrai du
dépôt, pas du Mac.
