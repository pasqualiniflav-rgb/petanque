// Le geste du lancer à la donnée, hors navigateur : l'inverse exact de la
// projection de la vue joueur, la fenêtre de la vue du dessus, la machine
// du geste (un tap ne lance pas, l'ajustement est relatif, l'immobilité se
// remet à zéro au-delà de 7 px) et l'intégrité de la fronde.
//   npx esbuild tests/visee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/visee.cjs && node /tmp/visee.cjs
import { TERRAINS, fenetreDessus, terrainDepuisCanvas, concentration, dispersion, pxParMetre,
         gesteFronde, corpsLance, zoneDeChute, chutePour, dimensionsVue, departDe,
         AVANCE_VISEE } from "../App.jsx";
import { vueDe, projeter, deprojeter, grossi } from "../vuejoueur.js";
import { CHARTES, ORDRE_CHARTES } from "../chartes.js";
let echecs = 0;
const verif = (ok, msg) => { console.log((ok ? "  ✓ " : "  ✗ ") + msg); if (!ok) echecs++; };

// --- L'inverse de la projection, vue joueur -------------------------
console.log("\n=== deprojeter(projeter(p)) = p ===");
for (const [cle, T] of Object.entries(TERRAINS)) {
  const v = vueDe(T, 390, 556, T.L - 30);
  let pire = 0, dehors = 0, n = 0;
  // 1 000 points répartis sur tout le terrain visible depuis le cercle
  for (let i = 0; i < 1000; i++) {
    const x = (i * 37) % T.W;
    const y = (T.L - 30) - ((i * 101) % (T.L - 40));
    const p = projeter(v, T, x, y);
    const q = deprojeter(v, T, p.x, p.y);
    n++;
    if (!q) { dehors++; continue; }
    pire = Math.max(pire, Math.hypot(q.x - x, q.y - y));
  }
  verif(dehors === 0, `${T.nom} : ${n} points, ${dehors} sans sol sous l'écran`);
  verif(pire <= 0.5, `${T.nom} : écart maximal aller-retour ${pire.toFixed(4)} px (seuil 0,5)`);
}

// --- La fenêtre de la vue du dessus ----------------------------------
console.log("\n=== La fenêtre de la vue du dessus ===");
for (const [cle, T] of Object.entries(TERRAINS)) {
  let pire = 0;
  for (let i = 0; i < 1000; i++) {
    const foc = T.camera ? { x: (i * 53) % T.W, y: (i * 149) % T.L } : null;
    const fen = fenetreDessus(T, foc);
    const ecran = { x: (i * 17) % 390, y: (i * 29) % 556 };
    const q = terrainDepuisCanvas(T, foc, ecran);
    // retour à l'écran : la transformation est une simple translation
    pire = Math.max(pire, Math.hypot((q.x - fen.x) - ecran.x, (q.y - fen.y) - ecran.y));
  }
  verif(pire < 1e-9, `${T.nom} : aller-retour écran ↔ terrain exact (${pire.toExponential(1)} px)`);
  // le terrain classique ne zoome pas : la fenêtre ne dépend pas du point visé
  if (!T.camera) {
    const a = fenetreDessus(T, { x: 10, y: 10 }), b = fenetreDessus(T, { x: 300, y: 500 });
    verif(a.x === b.x && a.y === b.y, `${T.nom} : pas de zoom à la visée (fenêtre identique)`);
  }
}

// --- La machine du geste ---------------------------------------------
// On rejoue le gestionnaire sans navigateur : même logique, mêmes seuils.
console.log("\n=== La machine du geste ===");
const CIBLE_AU_DESSUS = 84, IMMOBILE = 7, TENIR_MIN = 0.25;
function machine(T) {
  const DEP = { x: T.W / 2, y: T.L - 30 }, pm = pxParMetre(T);
  const V = { cible: null, drag: false, ancre: null, off: null, ht: 0 };
  const versTerrain = p => terrainDepuisCanvas(T, null, p);
  const versEcran = c => { const f = fenetreDessus(T, null); return { x: c.x - f.x, y: c.y - f.y }; };
  const viser = p => {
    const q = versTerrain({ x: p.x + V.off.x, y: p.y + V.off.y });
    V.cible = { x: Math.max(15, Math.min(T.W - 15, q.x)), y: Math.max(15, Math.min(DEP.y - pm, q.y)) };
  };
  return {
    V,
    down(p) {
      V.drag = true; V.ancre = p; V.ht = 0;
      if (!V.cible) V.off = { x: 0, y: -CIBLE_AU_DESSUS };
      else { const t = versEcran(V.cible); V.off = { x: t.x - p.x, y: t.y - p.y }; }
      viser(p);
    },
    move(p) { if (!V.drag) return; viser(p); if (Math.hypot(p.x - V.ancre.x, p.y - V.ancre.y) > IMMOBILE) { V.ancre = p; V.ht = 0; } },
    tenir(dt) { if (V.drag) V.ht += dt; },
    up() { const lance = !!V.cible && V.ht >= TENIR_MIN; V.drag = false; if (!lance) V.ht = 0; return lance; },
  };
}
for (const [cle, T] of Object.entries(TERRAINS)) {
  // un tap : immobile moins de 0,25 s, puis levé
  let m = machine(T);
  m.down({ x: 180, y: 400 }); m.tenir(0.12);
  const tap = m.up();
  verif(!tap && !!m.V.cible, `${T.nom} : un tap (0,12 s) pose la cible et ne lance pas`);
  // juste au-dessus du seuil : ça part
  m = machine(T);
  m.down({ x: 180, y: 400 }); m.tenir(0.26);
  verif(m.up(), `${T.nom} : 0,26 s d'immobilité, la boule part`);
  // la cible se pose 84 px au-dessus du doigt
  m = machine(T);
  m.down({ x: 180, y: 400 });
  const e = (() => { const f = fenetreDessus(T, null); return { x: m.V.cible.x - f.x, y: m.V.cible.y - f.y }; })();
  verif(Math.abs((400 - e.y) - CIBLE_AU_DESSUS) < 1e-9, `${T.nom} : la cible se pose ${(400 - e.y).toFixed(0)} px au-dessus du doigt`);
  // un nouveau toucher ailleurs ajuste en RELATIF : la cible ne saute pas
  const avant = { ...m.V.cible };
  m.up();
  m.down({ x: 120, y: 300 });
  verif(Math.hypot(m.V.cible.x - avant.x, m.V.cible.y - avant.y) < 1e-9,
    `${T.nom} : un nouveau toucher ajuste en relatif, la cible ne saute pas sous le doigt`);
  m.move({ x: 130, y: 300 });
  verif(Math.abs(m.V.cible.x - (avant.x + 10)) < 1e-9, `${T.nom} : puis elle suit le doigt au pixel`);
  // au-delà de 7 px, la concentration repart de zéro
  m = machine(T);
  m.down({ x: 180, y: 400 }); m.tenir(1.0);
  m.move({ x: 184, y: 400 });
  verif(m.V.ht === 1.0, `${T.nom} : un glissé de 4 px ne casse pas la concentration`);
  m.move({ x: 193, y: 400 });
  verif(m.V.ht === 0, `${T.nom} : un glissé de 9 px la remet à zéro`);
}

// --- La fronde est intacte --------------------------------------------
// La formule ci-dessous est RECOPIÉE TELLE QUELLE du gestionnaire tel qu'il
// était au commit de départ du lot 2 (3c3233b, App.jsx, surPointerMove). Le
// lot 2 l'a sortie du gestionnaire sans toucher une opération : ce banc le
// prouve sur 50 gestes rejoués, et `corpsLance` fait le reste (lot 1 :
// identique au bit près).
function gesteAuCommitDeDepart(T, x0, y0, x, y) {
  const dx = x - x0, dy = y - y0;
  const len = Math.hypot(dx, dy);
  const A = T.angleMax;
  const brut = (Math.atan2(-dx, dy) * 180) / Math.PI;
  const angle = Math.round(Math.max(-A, Math.min(A, brut * (A / 40))));
  const power = Math.round(Math.max(25, Math.min(100, 25 + ((len - 24) / 190) * 75)));
  return { angle, power, valide: dy > 24 && len > 24 };
}
console.log("\n=== La fronde est intacte ===");
for (const [cle, T] of Object.entries(TERRAINS)) {
  let diff = 0, n = 0;
  // 50 gestes : toutes les directions, toutes les longueurs, les cas limites
  for (let i = 0; i < 50; i++) {
    const x0 = 100 + (i * 7) % 200, y0 = 300 + (i * 13) % 200;
    const x = x0 + Math.round(Math.cos(i * 0.73) * 120), y = y0 + Math.round(Math.sin(i * 0.41) * 150);
    const a = gesteFronde(T, x0, y0, x, y), b = gesteAuCommitDeDepart(T, x0, y0, x, y);
    n++;
    if (a.angle !== b.angle || a.power !== b.power || a.valide !== b.valide) diff++;
  }
  verif(diff === 0, `${T.nom} : ${n} gestes rejoués, ${diff} écart avec le commit de départ`);
  // et le corps qui en sort, au bit près, pour les gestes valides
  let dc = 0, nc = 0;
  for (let i = 0; i < 50; i++) {
    const g = gesteFronde(T, 170, 380, 170 + ((i * 11) % 90) - 45, 380 + 30 + (i * 3) % 170);
    if (!g.valide) continue;
    nc++;
    for (const genre of ["point", "tir", "coch"]) {
      const rad = (g.angle * Math.PI) / 180;
      const c1 = corpsLance(T, genre, g.power, rad, {}), c2 = corpsLance(T, genre, g.power, rad, {});
      if (JSON.stringify(c1) !== JSON.stringify(c2)) dc++;
    }
  }
  verif(dc === 0, `${T.nom} : ${nc} gestes valides, corps lancé reproductible au bit près`);
}

// --- La zone de chute tombe dans la fenêtre de visée -----------------
// La caméra de visée du grand terrain se cale sur la ZONE DE CHUTE du coup
// choisi — l'endroit où la boule doit tomber pour s'arrêter au cochonnet —
// et non sur le cochonnet. Il faut donc vérifier, pour chaque coup et aux
// deux bouts de la zone légale du cochonnet, que cet endroit est bien dans
// la fenêtre, ET qu'un doigt posé à l'écran peut l'y amener (la cible
// apparaît 84 px CSS au-dessus du doigt).
console.log("\n=== La zone de chute est dans la fenêtre de visée ===");
{
  const CIBLE_AU_DESSUS = 84;
  for (const [cle, T] of Object.entries(TERRAINS)) {
    const utile = T.L - 30, pm = pxParMetre(T), DEP = departDe(T);
    const { w: VW, h: VH } = dimensionsVue();
    // l'échelle d'affichage sur un écran de 390 px : le canvas est rendu en
    // « contain », c'est elle qui convertit les 84 px CSS
    const kAff = Math.min(390 / VW, 844 / VH);
    const haut = CIBLE_AU_DESSUS / kAff;
    console.log(`\n  ${T.nom} — zone légale du cochonnet : ${T.cochMin} à ${Math.round(utile * 0.86)} px`);
    for (const coch of [T.cochMin, Math.round(utile * 0.86)]) {
      const mene = { cochonnet: { x: DEP.x, y: DEP.y - coch }, boules: [] };
      for (const coup of ["roulette", "demi", "plombee"]) {
        const chute = chutePour(T, coup, coch);
        const point = { x: DEP.x, y: DEP.y - chute };
        const foc = zoneDeChute(T, mene, coup);
        const fen = fenetreDessus(T, foc);
        const cx = point.x - fen.x, cy = point.y - fen.y;
        const dansLaFenetre = cx >= 0 && cx <= VW && cy >= 0 && cy <= VH;
        // un doigt pose la cible 84 px au-dessus de lui : il doit rester
        // sur le canvas
        const doigtY = cy + haut;
        const atteignable = doigtY >= 0 && doigtY <= VH;
        console.log(`    cochonnet à ${(coch/pm).toFixed(1)} m · ${coup.padEnd(9)} chute à ${(chute/pm).toFixed(1)} m` +
          ` → écran y = ${cy.toFixed(0)} (fenêtre 0–${VH}), doigt à y = ${doigtY.toFixed(0)}`);
        verif(dansLaFenetre && atteignable,
          `${T.nom} · cochonnet ${(coch/pm).toFixed(1)} m · ${coup} : la chute se pose en un geste`);
      }
      // le tir se cale sur la boule adverse la plus proche du cochonnet
      const avecBoules = { cochonnet: mene.cochonnet, boules: [
        { x: DEP.x + 40, y: DEP.y - coch + 25, team: "B" },
        { x: DEP.x - 90, y: DEP.y - coch - 200, team: "B" }] };
      const focTir = zoneDeChute(T, avecBoules, "tir");
      const fenTir = fenetreDessus(T, focTir);
      const cyTir = avecBoules.boules[0].y - fenTir.y;
      verif(Math.abs(focTir.x - avecBoules.boules[0].x) < 1e-9 && cyTir >= 0 && cyTir <= VH,
        `${T.nom} · cochonnet ${(coch/pm).toFixed(1)} m · tir : la caméra se cale sur la boule adverse la plus proche`);
    }
  }
}

// --- Changer de coup déplace la zone de chute -------------------------
console.log("\n=== Chaque coup regarde ailleurs ===");
{
  const T = TERRAINS.long, DEP = departDe(T);
  const mene = { cochonnet: { x: DEP.x, y: DEP.y - 2475 }, boules: [] };
  const z = {};
  for (const coup of ["roulette", "demi", "plombee"]) z[coup] = zoneDeChute(T, mene, coup);
  const d = c => Math.round(DEP.y - z[c].y);
  console.log(`    roulette ${d("roulette")} px · demi ${d("demi")} px · plombée ${d("plombee")} px · cochonnet 2475 px`);
  verif(d("roulette") < d("demi") && d("demi") < d("plombee") && d("plombee") < 2475,
    `cochonnet à 9 m : roulette ${d("roulette")} px < demi ${d("demi")} px < plombée ${d("plombee")} px < cochonnet 2475 px`);
  verif(d("roulette") < 700, `la roulette regarde près du cercle de lancer (${d("roulette")} px)`);
  verif(2475 - d("plombee") < 300, `la plombée regarde juste devant le cochonnet (${2475 - d("plombee")} px avant)`);
}

// --- Ce qui reste propre au grand terrain, et ce qui ne l'est pas -----
// Le lot 5 allonge la focale et grossit les lointains SUR LE GRAND TERRAIN
// SEUL : ce banc fige les deux valeurs du classique, pour que personne ne
// les étende par mégarde. L'avance de caméra, elle, est un réglage du
// GESTE et vaut pour les deux terrains — on le fige aussi.
console.log("\n=== Terrain classique : ce qui ne bouge pas ===");
{
  const T = TERRAINS.classique;
  const v = vueDe(T, 340, 556, T.L - 30);
  verif(Math.abs(v.f - 0.14 * T.L) < 1e-12, `focale du classique : ${v.f.toFixed(2)} px (0,14 × L, comme avant)`);
  let pire = 0;
  for (let i = 0; i < 200; i++) pire = Math.max(pire, Math.abs(grossi(v, T, (i * 13) % T.L) - 1));
  verif(pire === 0, `aucun grossissement des lointains sur le classique (écart maximal ${pire})`);
  const L = TERRAINS.long, vl = vueDe(L, 340, 556, L.L - 30);
  verif(Math.abs(vl.f - 0.22 * L.L) < 1e-12, `focale du grand terrain : ${vl.f.toFixed(0)} px (0,22 × L)`);
  const gFond = grossi(vl, L, 0);            // le fond du grand terrain
  const gPied = grossi(vl, L, L.L - 30);     // au pied du joueur
  verif(Math.abs(gPied - 1) < 1e-12 && gFond > 2 && gFond < 2.2,
    `grand terrain : ×${gPied.toFixed(2)} au pied, ×${gFond.toFixed(2)} au fond (le prototype : ×2,15)`);
  // L'avance de caméra : UNE seule valeur, pour les deux terrains.
  verif(AVANCE_VISEE === 0.8, `avance de caméra pendant la concentration : ${AVANCE_VISEE} du chemin vers la cible`);
  for (const [cle, Tt] of Object.entries(TERRAINS)) {
    const DEP = departDe(Tt);
    const cible = { x: DEP.x, y: DEP.y - (Tt.L - 30) * 0.86 };
    const camY = DEP.y - (DEP.y - cible.y) * AVANCE_VISEE;
    const reste = (DEP.y - camY) / (DEP.y - cible.y);
    verif(Math.abs(reste - 0.8) < 1e-12,
      `${Tt.nom} : la caméra avance de ${(reste * 100).toFixed(0)} % du chemin (camY ${camY.toFixed(0)}, cible ${cible.y.toFixed(0)})`);
  }
}

// --- Les couleurs de la visée vivent dans les chartes ----------------
console.log("\n=== Les couleurs passent par les chartes ===");
for (const c of ORDRE_CHARTES) {
  const d = CHARTES[c].donnee;
  const ok = !!d && ["anneau", "piquet", "fanion", "fil"].every(k => typeof d[k] === "string")
    && ["libre", "serre", "posee", "tremble"].every(k => d[k] && typeof d[k].trait === "string"
        && typeof d[k].fond === "string" && typeof d[k].ep === "number" && Array.isArray(d[k].tirets));
  verif(ok, `charte ${CHARTES[c].nom} : cible et quatre états de cercle déclarés`);
}

// --- Le cercle reste lisible ------------------------------------------
console.log("\n=== Le cercle au plus serré ===");
for (const [cle, T] of Object.entries(TERRAINS)) {
  const d = cle === "classique" ? 300 : 1800;
  const { lat, prof } = dispersion(T, d, "demi", 0.55);
  console.log(`  ${T.nom}, cible à ${d} px : ${(2 * lat).toFixed(0)} × ${(2 * prof).toFixed(0)} px (boule : 22 px)`);
  verif(2 * lat >= 24, `${T.nom} : largeur du cercle ${(2 * lat).toFixed(0)} px, au-dessus du seuil de lisibilité (24 px)`);
}

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout passe.");
process.exit(echecs ? 1 : 0);
