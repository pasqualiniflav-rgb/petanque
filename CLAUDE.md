# Pétanque en ligne — à lire en premier

Une page. Lis-la, puis lis **ta mission** et **la notice de ton module**, et
rien d'autre. C'est la règle qui fait que Claude Code ne rame plus.

## Les commandes

```bash
npm install          # une fois
npm run build        # bâtit dist/ : la page, le code, les polices, les sons
npm test             # les onze bancs, comparés à la référence d'avant
npm test -- empreinte   # seulement les bancs dont le nom contient le mot
```

`dist/` n'est pas dans le dépôt : un robot le bâtit à chaque envoi. Les pages
de banc (`banc-visee.html`, `banc-deux-clients.html`, `banc-concurrents.html`)
chargent `dist/app.js` : **fais `npm run build` avant de t'en servir.**

Pour les bancs qui pilotent Chrome, un serveur doit tourner à côté :

```bash
python3 banc-serveur.py 8765
python3 banc-chrome.py mesure 4 6     # ?mesure, processeur ralenti ×4
python3 banc-chrome.py journal        # le journal des écritures
python3 banc-chrome.py captures       # les douze écrans de référence
```

## Où est quoi

| Dossier | Ce qu'il contient | Qui le lit |
| --- | --- | --- |
| La racine | `package.json`, `CLAUDE.md`, `ARCHITECTURE.md`, `A-RETIRER.md`, `BACKLOG.md` | Toutes les sessions |
| `src/` | Le code, un dossier par module, chacun avec ses tests et sa notice | La session du module |
| `missions/` | Un fichier par mission ouverte | La session de cette mission |
| `reference/` | Les maquettes et les modèles, un dossier par sujet | La session dont la mission ou la notice nomme le dossier |
| `tests/` | Les bancs (ils rejoindront leur module à la livraison 2) | La session du module |
| `captures/` | Les preuves en image | **Personne**, sauf demande de Flavio |
| `archives/` | Les missions closes, l'ancien backlog | **Personne**, sauf demande de Flavio |

**`archives/`, `captures/`, et les dossiers de `reference/` que ta mission ou
ta notice ne nomme pas, ne se lisent pas.** Ils sont là pour l'historique.

Le code du jeu est encore à la racine (`App.jsx`, `vuejoueur.js`, `decor.js`,
`figures.jsx`, `chartes.js`) : il part sous `src/` à la livraison 2 de la
découpe. D'ici là, lis `missions/mission-decoupe.md`.

## Travailler à plusieurs en même temps

Les règles complètes sont dans `ARCHITECTURE.md`. Les cinq qui comptent au
quotidien :

1. **Une session, un module, une branche**, nommée `module/sujet` (par
   exemple `decor/lavande`). Une mission qui traverse plusieurs modules les
   déclare tous au départ.
2. **Tu n'écris que dans le dossier de ton module.** S'il te faut un
   changement ailleurs, tu t'arrêtes et tu le dis à Flavio. Tu ne le fais pas.
3. **Un module n'en utilise un autre que par sa porte d'entrée** (`index.js`),
   jamais par ses fichiers internes.
4. **Le tronc commun** (`contrats`, `camera`, `boucle`, `socle`, `outils`) **ne
   se modifie que sur `main`**, par une seule session, quand rien d'autre
   n'est en cours.
5. **Les noms sont en français**, comme le reste du code.

## Ton essai en ligne

Le robot publie à chaque envoi :

- `main` → https://pasqualiniflav-rgb.github.io/petanque/
- ta branche → https://pasqualiniflav-rgb.github.io/petanque/b/`<branche>`/

La racine est toujours bâtie depuis `main` : un envoi sur ta branche ne peut
pas abîmer l'adresse du jeu. Si ta branche ne compile pas, elle est sautée et
les autres passent quand même ; l'ouvrage le signale dans l'onglet Actions.

Avec `?mesure` dans l'adresse, le compteur affiche **la branche et le commit
du jeu chargé** : c'est ainsi qu'on vérifie, sur l'iPhone, qu'on essaie bien
la bonne. Sans `?mesure`, rien ne change à l'écran.

## Avant de fusionner

- `npm test` passe, et les deux empreintes sont identiques à la référence.
- Tu n'as touché que le dossier de ton module.
- Un défaut trouvé en chemin est **noté dans la notice du module, pas
  corrigé**.
- Rien n'est supprimé : ce qui semble mort va dans `A-RETIRER.md`, avec la
  preuve que rien ne s'en sert. Flavio décide.
