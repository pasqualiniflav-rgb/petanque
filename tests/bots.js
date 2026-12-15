// Qui joue pour un bot ? La règle doit couvrir les bots du salon, ceux qui
// arrivent en cours de partie, et un joueur remplacé — hôte compris.
// Depuis le lancer à la donnée, ce banc vérifie aussi que les trois niveaux
// se distinguent à la mesure, et que le bot ne fige pas l'appareil.
//   npx esbuild tests/bots.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/bots.cjs && node /tmp/bots.cjs
// Il tourne en ~1 à 2 minutes : les 200 mènes par niveau et par terrain
// rejouent toute la physique.
import { doitJouerPourLeBot, meneurDe, coupDuBot, simulerDonnee, tirerChute,
         TERRAINS, COUPS_DONNEE } from "../App.jsx";

let echecs = 0;
const verif = (ok, msg) => { console.log((ok ? "  ✓ " : "  ✗ ") + msg); if (!ok) echecs++; };

const partie = (players, left) => ({
  phase: "playing", players, scores: {}, drinks: {}, terrain: "classique",
  mene: { num: 1, firstTeam: "A", cochonnet: { x: 170, y: 200 }, boules: [], left },
});
const H = { id: "h", name: "Hôte", team: "A" }, I = { id: "i", name: "Invité", team: "B" };
const BOT = { id: "b", name: "Marius", team: "C", bot: true, niveau: "pointeur" };

console.log("Bot du salon, hôte présent");
let st = partie([H, I, BOT], { h: 0, i: 0, b: 1 });
verif(doitJouerPourLeBot(st, "h", 0), "l'hôte joue tout de suite");
verif(!doitJouerPourLeBot(st, "i", 0), "l'invité attend");
verif(doitJouerPourLeBot(st, "i", 3000), "l'invité joue après 3 s de grâce (hôte disparu)");

console.log("Bot arrivé en cours de partie (sans boule cette mène, puis avec)");
const TARD = { id: "t", name: "Tardif", team: "B", bot: true, niveau: "fada" };
st = partie([H, I, TARD], { h: 0, i: 0, t: 0 });
verif(!doitJouerPourLeBot(st, "h", 0), "sans boule, personne n'a rien à jouer pour lui");
st = partie([H, I, TARD], { h: 0, i: 0, t: 2 });
verif(doitJouerPourLeBot(st, "h", 0), "avec ses boules, l'hôte joue pour lui");

console.log("Joueur remplacé par un bot");
const IR = { ...I, bot: true, remplace: true, niveau: "fanny" };
st = partie([H, IR, BOT], { h: 0, i: 1, b: 0 });
verif(meneurDe(st).id === "h", "l'hôte reste l'hôte");
verif(doitJouerPourLeBot(st, "h", 0), "l'hôte joue pour l'invité remplacé");

console.log("Hôte remplacé, seul humain (solo)");
const HR = { ...H, bot: true, remplace: true, niveau: "pointeur" };
st = partie([HR, BOT], { h: 1, b: 0 });
verif(meneurDe(st).id === "h", "son appareil reste le meneur");
verif(doitJouerPourLeBot(st, "h", 0), "il joue pour son propre bot");

console.log("Lancer déjà annoncé");
st = { ...partie([H, I, BOT], { h: 0, i: 0, b: 1 }), enCours: true };
verif(!doitJouerPourLeBot(st, "h", 0) && !doitJouerPourLeBot(st, "i", 9000), "personne ne double un lancer en cours");

console.log("Le cerveau accepte un joueur remplacé, et rend un coup à la donnée");
{
  const c = coupDuBot(partie([H, IR, BOT], { h: 0, i: 1, b: 0 }), TERRAINS.classique, IR);
  verif(!!COUPS_DONNEE[c.coup] && Number.isFinite(c.cible.x) && Number.isFinite(c.cible.y) && c.s === 1.5,
    `coup valide : ${COUPS_DONNEE[c.coup].nom} vers (${c.cible.x.toFixed(0)}, ${c.cible.y.toFixed(0)}), concentration ${c.s}`);
}

// --- Une mène jouée en entier, par un seul niveau --------------------
// Le bot ouvre la mène puis pose ses trois boules ; on mesure la distance
// moyenne de ses boules au cochonnet. Pas d'adversaire : c'est l'adresse
// qu'on mesure, pas la tactique.
const NIVEAUX = ["fanny", "pointeur", "fada"];
function jouerUnCoup(st, T, joueur, rnd) {
  const c = coupDuBot(st, T, joueur);
  const genre = !st.mene.cochonnet ? "coch" : c.coup;
  const chute = tirerChute(T, c.cible, genre, c.s, rnd);   // sa main tremble
  const bodies = simulerDonnee(st, T, joueur.team, c.coup, chute);
  const coch = bodies.find(b => b.kind === "coch");
  st.mene.cochonnet = coch ? { x: coch.x, y: coch.y } : null;
  st.mene.boules = bodies.filter(b => b.kind === "boule")
    .map(b => ({ x: b.x, y: b.y, team: b.team, dead: !!b.dead }));
  return genre;
}
function uneMene(T, niveau, rnd) {
  const joueur = { id: "b", name: "Bot", team: "A", bot: true, niveau };
  const st = {
    phase: "playing", players: [joueur], scores: {}, drinks: {},
    terrain: T.camera ? "long" : "classique",
    mene: { num: 1, firstTeam: "A", cochonnet: null, boules: [], left: { b: 3 } },
  };
  const DEP = { x: T.W / 2, y: T.L - 30 };
  // l'ouverture : comme en partie, un cochonnet trop court se relance
  for (let essai = 0; essai < 4; essai++) {
    jouerUnCoup(st, T, joueur, rnd);
    const c = st.mene.cochonnet;
    if (c && Math.hypot(c.x - DEP.x, c.y - DEP.y) >= T.cochMin) break;
    st.mene.cochonnet = null;
  }
  if (!st.mene.cochonnet) return null;
  for (let i = 0; i < 3; i++) jouerUnCoup(st, T, joueur, rnd);
  const coch = st.mene.cochonnet;
  const vivantes = st.mene.boules.filter(b => !b.dead);
  if (!vivantes.length) return { meilleure: 1e4, moy: 1e4, mortes: 3 };
  const ds = vivantes.map(b => Math.hypot(b.x - coch.x, b.y - coch.y));
  // DEUX mesures. « La distance au cochonnet » d'une équipe, à la pétanque,
  // c'est celle de sa MEILLEURE boule : c'est elle qui marque, et c'est elle
  // que le cerveau du bot optimise (noterTapis ne regarde que la plus
  // proche). La moyenne des trois est donnée pour l'œil, mais elle est
  // bruitée : une fois la première boule placée, les deux suivantes n'ont
  // presque plus de gradient à suivre.
  return { meilleure: Math.min(...ds), moy: ds.reduce((a, b) => a + b, 0) / ds.length,
           mortes: 3 - vivantes.length };
}

const MENES = 200;
for (const [cle, T] of Object.entries(TERRAINS)) {
  console.log(`\n=== ${T.nom} : ${MENES} mènes par niveau ===`);
  const ech = T.L / 520;   // un grand terrain, de grandes distances
  const res = {};
  for (const niveau of NIVEAUX) {
    let graine = 12345;
    const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    const t0 = Date.now();
    let sMeilleure = 0, sMoy = 0, n = 0, mortes = 0, nulles = 0;
    for (let i = 0; i < MENES; i++) {
      const m = uneMene(T, niveau, rnd);
      if (!m) { nulles++; continue; }
      sMeilleure += m.meilleure; sMoy += m.moy; n++; mortes += m.mortes;
    }
    res[niveau] = sMeilleure / Math.max(1, n);
    console.log(`  ${niveau.padEnd(9)} meilleure boule ${(res[niveau]).toFixed(0).padStart(5)} px` +
      ` (${(res[niveau] / ech).toFixed(0).padStart(4)} px ramenés au classique)` +
      ` · moyenne des trois ${(sMoy / Math.max(1, n)).toFixed(0).padStart(4)} px` +
      ` · ${mortes} boules mortes · ${nulles} mènes sans cochonnet · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  verif(res.fada < res.pointeur, `Fada (${res.fada.toFixed(0)} px) plus près que Pointeur (${res.pointeur.toFixed(0)} px)`);
  verif(res.pointeur < res.fanny, `Pointeur (${res.pointeur.toFixed(0)} px) plus près que Fanny (${res.fanny.toFixed(0)} px)`);
}

// --- Le bot ne fige pas l'appareil -----------------------------------
console.log("\n=== Temps de réflexion par coup ===");
for (const [cle, T] of Object.entries(TERRAINS)) {
  const coch = { x: T.W / 2 + 20, y: T.L - 30 - (T.camera ? 1800 : 300) };
  for (const niveau of NIVEAUX) {
    const joueur = { id: "b", name: "Bot", team: "A", bot: true, niveau };
    const st = {
      phase: "playing", players: [joueur, { id: "x", team: "B" }], scores: {}, drinks: {},
      terrain: cle,
      mene: { num: 1, firstTeam: "A", cochonnet: coch, left: { b: 2, x: 2 },
              boules: [{ x: coch.x + 30, y: coch.y + 10, team: "B" }, { x: coch.x - 40, y: coch.y - 20, team: "B" }] },
    };
    const t0 = Date.now();
    const N = 10;
    for (let i = 0; i < N; i++) coupDuBot(st, T, joueur);
    const ms = (Date.now() - t0) / N;
    console.log(`  ${T.nom.padEnd(10)} ${niveau.padEnd(9)} ${ms.toFixed(0).padStart(4)} ms`);
    // Plafond : un coup doit rester imperceptible devant la seconde deux
    // dixièmes d'attente que le jeu s'impose déjà avant de lancer.
    verif(ms <= 200, `${T.nom} / ${niveau} : ${ms.toFixed(0)} ms par coup (plafond 200 ms)`);
  }
}

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout passe.");
process.exit(echecs ? 1 : 0);
