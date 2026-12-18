// Empreinte d'une PARTIE : la même partie que le journal des écritures,
// rejouée par script, dont on imprime en hexadécimal le tapis après chaque
// lancer et les scores après chaque mène (bit pour bit).
//
// `tests/empreinte.js` prouve que le LANCER ne bouge pas. Celui-ci prouve que
// le TOUR DE JEU ne bouge pas : `normalize`, `makeBodies`, `newMene`,
// `nextToPlay`, `scoreMene` et la fin de mène. C'est la chaîne que la découpe
// rebranche aux livraisons 3 à 5, et qu'aucun autre banc ne tient au bit près.
//
// CE QU'IL NE COUVRE PAS : `commit`, les écritures et leur ordre. Cela vit
// dans le composant, et c'est le journal des écritures de `banc-visee.html`
// qui s'en charge — les deux preuves sont complémentaires.
//
// LE HASARD. Aucun : la graine est celle d'`empreinte.js`, les identifiants
// des joueurs sont posés à la main (le jeu les tire au hasard dans
// `ajouterJoueur`, que `tests/figures.js` couvre déjà), et chaque lancer passe
// son tirage en paramètre à `lancerDonnee`, comme le prévoit déjà le jeu.
//   npx esbuild tests/empreinte-partie.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/emp-partie.cjs && node /tmp/emp-partie.cjs
import { TERRAINS, TERRAIN_UNIQUE, departDe, pxParMetre, normalize, newMene,
         makeBodies, lancerDonnee, stepPhysics, nextToPlay, scoreMene,
         meneurDe, cleDuTour, zoneDeChute } from "../App.jsx";

const T = TERRAINS[TERRAIN_UNIQUE];
const DEP = departDe(T);
const pm = pxParMetre(T);
const hex = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0).toString(16).padStart(16, "0"); };

// La graine d'`empreinte.js`, à l'identique : le tirage du point de chute
// doit rester la même suite de nombres d'une livraison à l'autre.
let graine = 1;
const rnd = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };

const lignes = [];
const tapis = (st, quoi) => {
  const m = st.mene;
  const c = m.cochonnet ? `${hex(m.cochonnet.x)},${hex(m.cochonnet.y)}` : "sans";
  lignes.push(`${quoi} coch=${c} boules=` +
    m.boules.map(b => `${b.team}:${hex(b.x)},${hex(b.y)}${b.dead ? ":mort" : ""}`).join(" "));
};

// ---- Créer et rejoindre -------------------------------------------
// Deux joueurs, un par équipe, identifiants fixes. `normalize` fait le
// reste : les figures d'office, les numéros, la cible, la migration.
const st = normalize({
  code: "PASTIS42", rev: 1, phase: "playing", terrain: TERRAIN_UNIQUE,
  boulesEach: 3, cible: 13, privee: true,
  players: [{ id: "p-un", name: "Marius", team: "A" },
            { id: "p-deux", name: "Fanny", team: "B" }],
});
lignes.push(`depart meneur=${meneurDe(st).id} cible=${st.cible} figures=` +
  st.players.map(p => `${p.id}:${p.fig.nom}/${p.fig.chef}/${p.fig.polo}/${p.fig.num}`).join(" "));

// ---- La mène ------------------------------------------------------
newMene(st, "A", 1);
lignes.push(`mene 1 first=A left=` + Object.entries(st.mene.left).map(([k, v]) => `${k}:${v}`).join(" "));

// Un lancer : on refait ce que fait le jeu — les corps du tapis, le corps
// lancé par-dessus, puis on roule jusqu'à l'arrêt.
//
// LA VISÉE PASSE PAR `zoneDeChute`. Ce que le joueur pose n'est pas l'endroit
// où la boule s'arrête mais son POINT DE CHUTE, et le roulé qui suit est long
// — un « demi » visé à 7 m du cercle finit au fond du terrain. Viser à la main
// en mètres donnait donc une partie de boules mortes, qui ne prouvait rien.
// `zoneDeChute` est l'inversion qu'emploie déjà le bot : elle rend le point de
// chute qui fait s'arrêter la boule près du cochonnet. On s'en écarte ensuite
// d'un décalage fixe, en mètres, pour que les six boules ne tombent pas toutes
// au même endroit.
const lancer = (coup, decalX, decalY, s) => {
  const pid = nextToPlay(st);
  const joueur = st.players.find(p => p.id === pid);
  const genre = st.mene.cochonnet ? coup : "coch";
  const base = zoneDeChute(T, st.mene, genre);
  const cible = { x: base.x + decalX * pm, y: base.y + decalY * pm };
  const sup = genre === "coch" ? { pid } : { team: joueur.team, pid };
  const jete = lancerDonnee(T, genre, cible, s, sup, rnd);
  const corps = makeBodies(st);
  corps.push({ ...jete });
  let pas = 0, bouge = true;
  while (bouge && pas < 2000) { bouge = stepPhysics(corps, T); pas++; }
  // Ce que le jeu réécrit dans la partie : les positions, sans les champs
  // de simulation (r, mass, vx, vy, kind, air).
  const garder = o => {
    const g = { x: o.x, y: o.y };
    if (o.team) g.team = o.team;
    if (o.pid) g.pid = o.pid;
    if (o.dead) g.dead = true;
    return g;
  };
  const sortis = corps.filter(o => o.kind === "coch");
  st.mene.cochonnet = sortis.length ? garder(sortis[0]) : null;
  st.mene.boules = corps.filter(o => o.kind !== "coch").map(garder);
  if (genre !== "coch") st.mene.left[pid] = Math.max(0, (st.mene.left[pid] || 0) - 1);
  st.rev++;
  lignes.push(`tour=${cleDuTour(st, pid)} pas=${pas}`);
  tapis(st, `${genre} par=${pid}`);
  return pid;
};

// Le cochonnet, puis les trois lancers du journal.
lancer("coch", 0, 0, 0.6);
lancer("demi", 0.15, 0.10, 0.5);
lancer("roulette", -0.20, -0.08, 0.9);
lancer("plombee", 0.05, 0.12, 0.4);

// ---- La fin de la mène --------------------------------------------
// On joue ce qui reste, en suivant `nextToPlay`, jusqu'à ce que personne
// n'ait plus de boule — c'est ce que fait le jeu.
const coups = ["demi", "roulette", "tir", "plombee"];
let garde = 0;
while (nextToPlay(st) !== null && garde < 12) {
  lancer(coups[garde % coups.length], ((garde % 5) - 2) * 0.09, ((garde % 3) - 1) * 0.11, 0.45 + (garde % 4) * 0.12);
  garde++;
}
const pts = scoreMene(st);
st.scores[pts.team] = (st.scores[pts.team] || 0) + pts.pts;
lignes.push(`fin de mene equipe=${pts.team} points=${pts.pts} scores=` +
  ["A", "B", "C"].map(t => `${t}:${st.scores[t] || 0}`).join(" "));

// La mène suivante : c'est l'équipe qui a marqué qui ouvre — comme le jeu,
// qui appelle `newMene(st, res.team, …)` (App.jsx 3655).
newMene(st, pts.team, 2);
lignes.push(`mene 2 first=${pts.team} left=` + Object.entries(st.mene.left).map(([k, v]) => `${k}:${v}`).join(" "));

process.stdout.write(lignes.join("\n") + "\n");
