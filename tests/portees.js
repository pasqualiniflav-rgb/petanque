// Banc numérique des portées de la FRONDE : compare la portée d'aujourd'hui
// (lot 6 ter : vol, puis roulé à freinage constant) à celle d'avant (vol,
// puis roulé exponentiel de coefficient 0,9582 par image), et vérifie que
// la simulation est déterministe. La fronde n'a plus qu'un devoir : porter
// aussi loin qu'avant, à 3 % près.
//   npx esbuild tests/portees.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/portees.cjs && node /tmp/portees.cjs
import { TERRAINS, stepPhysics, corpsLance , departDe as depart } from "../App.jsx";

// rayons du prototype, à 275 px/m
const R_BOULE = 0.045 * 275, R_COCH = 0.02 * 275;


function simuler(T, corps) {
  const bodies = [corps];
  let n = 0;
  while (stepPhysics(bodies, T) && n++ < 1200) {}
  const d = depart(T);
  return { dist: Math.hypot(corps.x - d.x, corps.y - d.y), frames: n, dead: !!corps.dead };
}
// LA PORTÉE D'AVANT LE LOT 6 TER, rejouée ici : la boule volait une part
// de sa portée, puis roulait sous un frottement exponentiel (v × 0,9582 à
// chaque image) jusqu'à passer sous 0,34 px par image. Ce modèle n'existe
// plus dans le jeu ; il reste ici comme étalon.
const ANCIEN_MU = 0.9582, ANCIEN_SEUIL = 0.34;
function porteeAncienne(T, genre, p) {
  const vol = genre === "coch" ? T.volCoch : T.volPoint;
  const v0 = T.vPoint(p) * (genre === "coch" ? T.cochVif : 1);
  let d = (vol * v0) / (1 - ANCIEN_MU);     // la part en l'air
  let v = (1 - vol) * v0;                   // la vitesse à la retombée
  let n = 0;
  while (v >= ANCIEN_SEUIL && n++ < 5000) { v *= ANCIEN_MU; d += v; }
  return d;
}

let echecs = 0;
const verif = (ok, msg) => { if (!ok) { echecs++; console.log("  ✗ " + msg); } };

for (const [cle, T] of Object.entries(TERRAINS)) {
  console.log(`\n=== ${T.nom} (${T.W} x ${T.L}, cochonnet min ${T.cochMin}) ===`);
  for (const genre of ["point", "coch"]) {
    const vol = genre === "coch" ? T.volCoch : T.volPoint;
    console.log(`-- ${genre === "coch" ? "cochonnet" : "pointé"} : ${Math.round(vol * 100)} % de la portée en vol`);
    console.log("  force   avant   lot 6 ter   en vol   images   écart");
    const fond = T.L - (T.recul || 30) - 8;   // au-delà, la boule sort : on ne mesure plus
    for (const p of [25, 40, 55, 70, 85, 100]) {
      const avant = porteeAncienne(T, genre, p);
      const c = corpsLance(T, genre, p, 0, {});
      const enVol = c.air;
      const b = simuler(T, c);
      const ecart = (b.dist - avant) / avant;
      const borne = avant > fond || b.dist > fond || b.dead;   // la planche du fond fausse la mesure
      console.log(`  ${String(p).padStart(4)}   ${avant.toFixed(0).padStart(5)}   ${b.dist.toFixed(0).padStart(9)}   ${enVol.toFixed(0).padStart(6)}   ${String(b.frames).padStart(6)}   ${(ecart * 100).toFixed(1).padStart(5)} %${borne ? "  (au fond)" : ""}`);
      verif(borne || Math.abs(ecart) < 0.03, `${cle} ${genre} p=${p} : portée ${b.dist.toFixed(0)} contre ${avant.toFixed(0)} avant (écart ${(ecart*100).toFixed(1)} %)`);
      // déterminisme : deux simulations identiques donnent le même résultat au bit près
      const c2 = corpsLance(T, genre, p, 0.1, {}), c3 = corpsLance(T, genre, p, 0.1, {});
      simuler(T, c2); simuler(T, c3);
      verif(c2.x === c3.x && c2.y === c3.y, `${cle} ${genre} p=${p} : non déterministe`);
    }
    if (genre === "coch") {
      const min = simuler(T, corpsLance(T, "coch", 25, 0, {})).dist;
      console.log(`  cochonnet à la force minimale : ${min.toFixed(0)} px (minimum réglementaire ${T.cochMin})`);
    }
  }
}
console.log(echecs ? `\n${echecs} écart(s) hors tolérance` : "\nTout est dans la tolérance (±3 %), simulation déterministe.");
process.exit(echecs ? 1 : 0);
