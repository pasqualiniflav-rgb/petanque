// Boules mortes : une boule qui franchit une ligne garde sa vitesse, roule
// encore sans toucher personne et s'arrête dans la bande hors-jeu ; elle
// est conservée avec dead:true, exclue du score et des tours. Et tout ça
// au bit près, deux fois de suite.
//   npx esbuild tests/mortes.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/mortes.cjs && node /tmp/mortes.cjs
import { TERRAINS, stepPhysics, scoreMene, nextToPlay, departDe } from "../App.jsx";
const R = 11;
let echecs = 0;
const verif = (ok, msg) => { console.log((ok ? "  ✓ " : "  ✗ ") + msg); if (!ok) echecs++; };
const rouler = bodies => { let n = 0; while (stepPhysics(bodies, T) && n++ < 1200) {} return n; };
// Depuis le lot 7 la fronde n'existe plus : le corps de départ se pose
// ici à la main, au ras du sol et à pleine vitesse. Ce banc ne mesure pas
// une portée — il vérifie ce que devient une boule qui franchit une ligne.
const lancee = (angleDeg, v) => {
  const rad = (angleDeg * Math.PI) / 180, DEP = departDe(T);
  return { x: DEP.x, y: DEP.y, r: R, mass: 1, kind: "boule", team: "A", air: 0,
           vx: Math.sin(rad) * v, vy: -Math.cos(rad) * v };
};
let T;
for (const cle of ["place"]) {
  T = TERRAINS[cle];
  console.log(`\n=== ${T.nom} ===`);
  // sortie par le côté : angle plein, forte puissance
  const partie = () => {
    const temoin = { x: T.W / 2 + 20, y: T.L * 0.4, r: R, mass: 1, vx: 0, vy: 0, kind: "boule", team: "B" };
    const b = lancee(10, 60);
    const bodies = [temoin, b];
    rouler(bodies);
    return { b, temoin };
  };
  const p1 = partie(), p2 = partie();
  verif(p1.b.dead, `sortie par le côté : morte (x = ${p1.b.x.toFixed(1)}, y = ${p1.b.y.toFixed(1)})`);
  // toucher la ligne de côté suffit : une boule qui frôle la ligne (tracée à 4 px) est morte
  const frole = { x: T.W - 4 - R + 0.5, y: T.L * 0.5, r: R, mass: 1, vx: 0.2, vy: -3, kind: "boule", team: "A" };
  const bf0 = [frole]; stepPhysics(bf0, T);
  verif(frole.dead, "toucher la ligne de côté = morte");
  const dedans = { x: T.W - 4 - R - 2, y: T.L * 0.5, r: R, mass: 1, vx: 0, vy: -3, kind: "boule", team: "A" };
  const bd0 = [dedans]; stepPhysics(bd0, T);
  verif(!dedans.dead, "à 2 px de la ligne, encore vivante");
  verif(p1.b.x > T.W || p1.b.y < 0, "elle s'est arrêtée hors des lignes");
  verif(p1.b.x <= T.W + 28 - R + 1e-9 && p1.b.y >= -28 + R - 1e-9, "dans la bande hors-jeu, contre la planche");
  verif(Math.hypot(p1.b.vx, p1.b.vy) === 0, "et immobile");
  verif(p1.b.x === p2.b.x && p1.b.y === p2.b.y && p1.temoin.x === p2.temoin.x, "au bit près sur deux simulations");
  // sortie par le fond : tout droit, pleine force
  const fond = lancee(0, 70);
  const bf = [fond]; rouler(bf);
  verif(fond.dead && fond.y < 4, `sortie par le fond : morte, y = ${fond.y.toFixed(1)}`);
  // une morte ne touche plus personne
  const cible = { x: T.W / 2, y: 2, r: R, mass: 1, vx: 0, vy: 0, kind: "boule", team: "B", dead: true };
  const vivante = { x: T.W / 2, y: 40, r: R, mass: 1, vx: 0, vy: -3, kind: "boule", team: "A" };
  const bc = [cible, vivante]; rouler(bc);
  verif(cible.x === T.W / 2 && cible.y === 2, "une morte posée n'est pas bousculée par une vivante");
  // règles : les mortes ne comptent ni au score ni pour le tour
  const st = { phase: "playing", players: [{ id: "a", team: "A" }, { id: "b", team: "B" }], scores: {},
    mene: { num: 1, firstTeam: "A", cochonnet: { x: 170, y: 200 },
            boules: [{ x: 172, y: 202, team: "A", dead: true }, { x: 170, y: 260, team: "B" }], left: { a: 1, b: 0 } } };
  verif(scoreMene(st).team === "B", "score : la boule A morte, pourtant plus proche, ne compte pas");
  verif(nextToPlay(st) === "a", "tour : A n'a rien de valable, c'est à A de rejouer");
}
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout passe.");
process.exit(echecs ? 1 : 0);
