// Empreinte des résultats de lancer : un jeu fixe de lancers rejoués pas à
// pas, dont on imprime les positions finales en hexadécimal (bit pour bit).
// Sert à prouver qu'une livraison du lot 7 ne change RIEN au lancer.
import { TERRAINS, TERRAIN_UNIQUE, stepPhysics, corpsDonnee, departDe, pxParMetre,
         ORDRE_COUPS, dispersion, tirerChute, concentration } from "../App.jsx";

const T = TERRAINS[TERRAIN_UNIQUE];
const DEP = departDe(T);
const pm = pxParMetre(T);
const hex = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0).toString(16).padStart(16, "0"); };

const lignes = [];
// Un lancer par coup et par distance, plus un lancer sur des boules déjà posées.
for (const coup of ORDRE_COUPS) {
  for (const d of [2, 3.5, 5, 6.5, 8, 9.5]) {
    for (const dx of [-1.2, 0, 0.8]) {
      const cible = { x: DEP.x + dx * pm, y: DEP.y - d * pm };
      const b = corpsDonnee(T, coup, cible);
      if (!b) { lignes.push(`${coup} ${d} ${dx} : rien`); continue; }
      const bodies = [
        { x: DEP.x - 0.4 * pm, y: DEP.y - 6.2 * pm, r: 0.045 * 275, mass: 1, vx: 0, vy: 0, kind: "boule", team: "A" },
        { x: DEP.x + 0.5 * pm, y: DEP.y - 7.1 * pm, r: 0.045 * 275, mass: 1, vx: 0, vy: 0, kind: "boule", team: "B" },
        { x: DEP.x, y: DEP.y - 6.8 * pm, r: 0.02 * 275, mass: 0.04, vx: 0, vy: 0, kind: "coch" },
        { ...b, team: "A" },
      ];
      let pas = 0, bouge = true;
      while (bouge && pas < 2000) { bouge = stepPhysics(bodies, T); pas++; }
      lignes.push(`${coup} ${d} ${dx} pas=${pas} ` +
        bodies.map(o => `${hex(o.x)},${hex(o.y)}${o.dead ? ",mort" : ""}`).join(" "));
    }
  }
}
// La dispersion et la chute tirée : la suite des nombres doit rester la même.
let graine = 1;
const rnd = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
for (const coup of ORDRE_COUPS) {
  for (const s of [0, 0.4, 1]) {
    const cible = { x: DEP.x, y: DEP.y - 7 * pm };
    const c = tirerChute(T, cible, coup, s, rnd);
    const dsp = dispersion(T, 7 * pm, coup, s);
    lignes.push(`disp ${coup} ${s} ${hex(c.x)},${hex(c.y)} lat=${hex(dsp.lat)} prof=${hex(dsp.prof)} conc=${hex(concentration(s))}`);
  }
}
const txt = lignes.join("\n") + "\n";
process.stdout.write(txt);
