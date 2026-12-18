# La référence d'avant la découpe

Livraison 0 de `mission-decoupe.md`. Enregistré le 18 décembre 2026, sur le
commit qui précède tout déplacement de code. **C'est l'état auquel chaque
livraison de la découpe se compare.** Rien du jeu n'a été modifié pour la
produire : voir « Ce qui a été touché » en bas.

## Ce qu'il y a dans ce dossier

| Fichier | Ce que c'est |
| --- | --- |
| `bancs/*.txt` | La sortie des onze bancs |
| `bancs/bots.masque.txt` | La même, durées d'horloge masquées (voir plus bas) |
| `journal-avant.json` | La partie jouée par script : les 27 écritures, avec leur contenu, et l'état final |
| `journal-avant.masque.json` | La même, heures et identifiants masqués : **c'est celle qu'on compare** |
| `captures/*.png` | Les douze écrans, 390 × 844, horloge figée |
| `mesure-avant.txt` | `?mesure` dans Chrome, processeur ralenti ×4, six lancers |

## Comment on la refait

Le serveur de banc doit tourner dans un autre terminal :

```bash
python3 banc-serveur.py 8765
```

Puis, depuis la racine du dépôt :

```bash
python3 banc-chrome.py journal reference/decoupe/journal-avant.json
python3 banc-chrome.py captures reference/decoupe/captures
python3 banc-chrome.py mesure 4 6 > reference/decoupe/mesure-avant.txt
```

Un banc se relance comme les autres, par exemple :

```bash
npx esbuild tests/empreinte-partie.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/ep.cjs && node /tmp/ep.cjs
```

## Ce qui se compare au bit près, et ce qui ne le peut pas

C'est le point le plus important de ce dossier. Trois choses seulement
échappent à la comparaison octet par octet, et chacune a sa raison, mesurée
et non supposée.

**1. Les durées d'horloge de `bots.js`.** Le banc imprime le temps qu'il a mis
(« 12,2 s », « 38 ms par coup »). Ces colonnes changent à chaque passage, sur
n'importe quelle machine. Tous les chiffres du JEU — meilleure boule, moyenne
des trois, boules mortes, mènes sans cochonnet — sont, eux, identiques au bit
près. Le masque est : `· N.N s` → `· DUREE s` et `N ms` → `DUREE ms`
(`bancs/bots.masque.txt`). Le banc garde par ailleurs sa propre vérification,
un plafond de 200 ms par coup, qu'il valide lui-même.

**2. Les heures et les identifiants du journal.** Trois champs sont bâtis sur
l'horloge du téléphone : `rev` (`revSuivante`, App.jsx 1447), `startAt` et
l'`id` d'un lancer, et l'identifiant d'un joueur (`ajouterJoueur`, App.jsx
418). Ils deviennent `HEURE` et `JOUEUR1`, `JOUEUR2`… dans l'ordre d'arrivée.
C'est exactement ce que la mission autorise à écarter.

**3. Les coordonnées du journal.** Mesuré, deux passages : elles varient d'un
cheveu (0,03 %) d'un passage à l'autre. **La cause n'est ni le réseau ni le
hasard** — ressemer le tirage avant chaque lancer n'y change rien — **mais
l'horloge du banc** : `BANC.avancer(ms)` avance par images entières et dépasse
sa cible d'un montant variable, donc la durée d'immobilité change d'une
poignée de millisecondes, donc la concentration, donc le rayon du tirage du
point de chute. Les coordonnées deviennent `TIRAGE`.

Ce que le journal masqué compare donc encore, et c'est l'essentiel : **le
nombre d'écritures (27), leur ordre, leur clé, le drapeau `visee`** — aucune
écriture ne part pendant une visée — **et toute la comptabilité** : phase,
joueurs, noms, équipes, figures, couvre-chefs, polos, numéros, scores,
tournées, ivresse, absents, boules restantes par joueur, `enCours`, pause,
cible, terrain, numéro de mène, et jusqu'au nombre de boules sur le tapis
avec, pour chacune, son équipe, son lanceur et son drapeau `dead`.

**Les coordonnées, elles, sont tenues au bit près ailleurs**, et sans
navigateur : `tests/empreinte.js` pour le lancer, `tests/empreinte-partie.js`
pour le tour de jeu. C'est la raison d'être de ce second banc.

## Les captures : ce qu'elles prouvent, et ce qu'elles ne prouvent pas

**C'est le constat le plus important de cette référence, et il contredit une
hypothèse de la mission.** Celle-ci attendait « les captures, horloge figée :
identiques au pixel ». Mesuré le 18 décembre, en relançant deux fois les
captures **sur exactement le même code** : cinq écrans sur douze sont
identiques à l'octet, les sept autres non — jusqu'à **18,6 % des pixels** qui
diffèrent d'un passage à l'autre. Le détail chiffré est dans
`captures-bruit.txt`, et se refait par
`node src/outils/comparer-captures.mjs <dossierA> <dossierB>`.

| Écran | Écart entre deux passages du même code | Ce qu'on peut en tirer |
| --- | --- | --- |
| `accueil`, `didacticiel`, `salon-2equipes`, `salon-3equipes`, `jeu-repos` | **0 %**, identiques à l'octet | Preuve au pixel près, à comparer strictement |
| `tournee`, `jeu-plombee-loin`, `aide`, `fin` | 0,02 % à 0,4 % | Utilisables avec une tolérance ; au-delà de 1 %, c'est un vrai changement |
| `jeu-main-posee`, `jeu-vol`, `jeu-arrivee` | 8 % à 19 % | **Ne prouvent rien au pixel.** Ce sont des repères pour l'œil |

**La cause, cherchée et non supposée.** Ce n'est pas le réseau. Ce n'est pas
le bot : le lui retirer fait tomber `fin` de 4,5 % à 0,4 %, mais laisse
`jeu-arrivee` à 15 %. Ce n'est pas non plus le tirage du point de chute :
ressemer le hasard avant le lâcher n'y change rien. C'est **l'amorti de la
caméra**, qui s'intègre image par image : le nombre d'images livrées avant la
capture varie d'une ou deux, la caméra n'est donc pas tout à fait au même
endroit, et tout le terrain glisse de quelques pixels.

**Ce qui le réglera.** La livraison 4 de la découpe donne à la boucle son
horloge en paramètre (déjà tranché). Un banc pourra alors lui servir une
suite de `dt` fixée et capturer à l'image exacte : ces trois écrans
deviendront reproductibles. **D'ici là, la preuve « les écrans n'ont pas
bougé » repose sur les cinq écrans stables, les quatre à tolérance, et l'œil
pour les trois autres** — et les positions, elles, sont tenues au bit près
par les deux empreintes.

## Comment les captures sont prises

Douze écrans en 390 × 844 (densité 1, pour que la capture fasse exactement
cette taille). L'horloge de la page est pilotée par le banc : chaque image
avance le temps d'exactement 1/60 s (`banc-visee.html` 99), donc les deux
moments du vol se reprennent à l'image près — 420 ms après le lâcher pour
`jeu-vol`, 700 ms de plus pour `jeu-arrivee`.

`accueil`, `salon-2equipes`, `salon-3equipes`, `didacticiel`, `jeu-repos`,
`jeu-main-posee`, `jeu-vol`, `jeu-arrivee`, `jeu-plombee-loin`, `tournee`,
`fin`, `aide`.

Le hasard de la page est semé avant tout, pour que les figures tirées
d'office et le code de partie soient les mêmes d'une fois sur l'autre, et le
bot est neutralisé le temps des captures — il garde sa place et ses boules,
mais ne joue plus, sans quoi il posait ses boules ailleurs à chaque passage.

Les cinq moments de la planche demandés par la mission y sont tous : repos,
main posée, vol, arrivée, plombée loin.

## Ce qui a été touché pour produire cette référence

La livraison 0 dit « avant de toucher à quoi que ce soit ». Quatre choses
l'ont été, toutes en dehors du jeu sauf la première, qui est prouvée neutre.

1. **`App.jsx` : deux mots-clés `export`** devant `makeBodies` (842) et
   `newMene` (432), pour que le onzième banc puisse les appeler au lieu d'en
   recopier la logique. La règle 2 de la mission permet explicitement « les
   imports et les exports ». **Prouvé sans effet** : `app.js` recompilé avant
   et après est identique octet pour octet (145 254 octets, même empreinte
   SHA-256 `6c11818ea6a1611e…`) — et c'est aussi celle du `app.js` du dépôt.
2. **`banc-visee.html` : le journal enregistre le contenu** des écritures
   (champ `corps`), en plus de leur taille. La preuve demandée par la mission
   est « même contenu » : le nombre d'octets ne suffisait pas. Rien n'est
   retiré, un champ est ajouté.
3. **`banc-chrome.py` : deux modes neufs**, `journal` et `captures`. Aucun
   mode existant n'est modifié.
4. **`tests/empreinte-partie.js` : le onzième banc.** Il n'existait pas.
