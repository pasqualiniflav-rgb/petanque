// Le lancer à la donnée : le joueur pose l'endroit où la boule doit tomber,
// le jeu calcule la vitesse qui l'y envoie. Ce banc vérifie que la boule
// tombe bien là, que le roulé et la durée de vol suivent le prototype
// (table de calibrage de l'ordre de mission), que le tir au fer chasse,
// que la simulation reste déterministe et que la dispersion tire
// uniformément dans son ellipse.
//   npx esbuild tests/donnee.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/donnee.cjs && node /tmp/donnee.cjs
import { TERRAINS, stepPhysics, corpsDonnee, volDonnee, dispersion,
         concentration, tirerChute, pxParMetre, departDe } from "../App.jsx";
const R = 0.045 * 275;   // le rayon du prototype
let echecs = 0;
const verif = (ok, msg) => { console.log((ok ? "  ✓ " : "  ✗ ") + msg); if (!ok) echecs++; };

// La table de calibrage du prototype, en mètres : distance de chute →
// durée de vol (s) et roulé (m), par coup.
const CALIB = {
  roulette: { 1: [0.29, 0.81], 2: [0.33, 6.77], 3: [0.36, 16.1], 4: [0.39, 27.1], 6: [0.44, 51.6], 8: [0.49, 78.0], 10: [0.53, 105] },
  demi:     { 1: [0.40, 0.04], 2: [0.53, 0.62], 3: [0.64, 1.65], 4: [0.73, 2.85], 6: [0.89, 5.46], 8: [1.02, 8.18], 10: [1.14, 10.9] },
  plombee:  { 1: [0.50, 0.00], 2: [0.78, 0.04], 3: [0.98, 0.11], 4: [1.15, 0.19], 6: [1.42, 0.37], 8: [1.65, 0.55], 10: [1.85, 0.74] },
};

// Rejoue un corps seul et rapporte sa chute, son nombre d'images de vol et
// son point d'arrêt.
function rejouer(T, corps, max = 4000) {
  const b = [corps];
  let n = 0, chute = null;
  while (n < max) {
    const avant = corps.air;
    const bouge = stepPhysics(b, T);
    n++;
    if (avant > 0 && corps.air <= 0 && !chute) chute = { x: corps.x, y: corps.y, images: n };
    if (!bouge) break;
  }
  return { chute, arret: { x: corps.x, y: corps.y }, images: n, dead: !!corps.dead };
}

// --- La formule close reproduit la table de calibrage ---------------
console.log("\n=== Le vol, contre la table de calibrage du prototype ===");
{
  let pireT = 0, pireR = 0;
  for (const [coup, lignes] of Object.entries(CALIB))
    for (const [D, [duree, roule]] of Object.entries(lignes)) {
      const v = volDonnee(coup, +D);
      pireT = Math.max(pireT, Math.abs(v.duree - duree));
      if (roule > 0.05) pireR = Math.max(pireR, Math.abs(v.roule - roule) / roule);
    }
  verif(pireT <= 0.005, `durée de vol : écart maximal ${pireT.toFixed(4)} s (arrondi de la table : 0,005 s)`);
  verif(pireR <= 0.025, `roulé : écart maximal ${(pireR * 100).toFixed(1)} % (arrondi de la table)`);
}

for (const [cle, T] of Object.entries(TERRAINS)) {
  const pm = pxParMetre(T), utile = departDe(T).y;
  // Ce que le seuil d'arrêt retranche au roulé : la boule s'arrête dès que
  // sa vitesse passe sous stopSeuil, et la queue de la suite géométrique
  // est perdue. C'est une perte en PIXELS, pas en pourcentage — d'où la
  // tolérance « ±5 % + perte » ci-dessous.
  const perte = T.stopSeuil / (1 - T.muRoll);
  console.log(`\n=== ${T.nom} : ${pm.toFixed(1)} px/m, ${(utile / pm).toFixed(2)} m utiles depuis le cercle ===`);
  console.log(`    seuil d'arrêt : ${perte.toFixed(1)} px retranchés au roulé`);
  console.log(`  coup        D     chute   images (att.)      roulé   attendu    écart`);

  const horsTerrain = [];
  for (const coup of ["roulette", "demi", "plombee"]) for (const D of [1, 2, 3, 4, 6, 8, 10]) {
    const airAttendu = D * pm;
    if (airAttendu > utile) { horsTerrain.push(`${coup} à ${D} m (chute à ${airAttendu.toFixed(0)} px)`); continue; }
    const dep = departDe(T);
    const cible = { x: dep.x, y: dep.y - airAttendu };      // droit devant, sans dispersion
    const corps = corpsDonnee(T, coup, cible, { team: "A" });
    const r = rejouer(T, corps);
    const ecartChute = Math.hypot(r.chute.x - cible.x, r.chute.y - cible.y);
    const attImages = Math.round(volDonnee(coup, D).duree * 60);
    const rouleAttendu = CALIB[coup][D][1] * pm;
    const roule = Math.hypot(r.arret.x - r.chute.x, r.arret.y - r.chute.y);
    const sorti = r.dead || r.arret.y < 15;
    console.log(`  ${coup.padEnd(9)} ${String(D).padStart(2)}m  ${ecartChute.toFixed(3).padStart(7)}  ${String(r.chute.images).padStart(4)} (${String(attImages).padStart(4)})  ${roule.toFixed(0).padStart(8)}  ${rouleAttendu.toFixed(0).padStart(8)}  ${sorti ? "   (sort du terrain)" : ((roule - rouleAttendu) / Math.max(1, rouleAttendu) * 100).toFixed(1).padStart(7) + " %"}`);
    verif(ecartChute <= 1, `${coup} à ${D} m : chute à ${ecartChute.toFixed(3)} px de la visée`);
    verif(Math.abs(r.chute.images - attImages) <= 1, `${coup} à ${D} m : ${r.chute.images} images de vol (attendu ${attImages})`);
    if (sorti) { horsTerrain.push(`${coup} à ${D} m (roulé de ${rouleAttendu.toFixed(0)} px, arrêt hors terrain)`); continue; }
    const tol = 0.05 * rouleAttendu + perte;
    verif(Math.abs(roule - rouleAttendu) <= tol, `${coup} à ${D} m : roulé ${roule.toFixed(0)} px contre ${rouleAttendu.toFixed(0)} px attendus (tolérance ±${tol.toFixed(0)} px)`);
  }
  if (horsTerrain.length) console.log(`  → hors terrain, non mesuré : ${horsTerrain.join(", ")}`);

  // --- Le tir : chute, et le tir au fer -------------------------------
  // Le tir mord le sable un sous-pas AVANT le point posé — sans ce recul,
  // la boule tirée atterrit pile sur le centre de la cible, le vecteur de
  // séparation est nul et le moteur ne pousse que par décollement. Le prix
  // est une chute courte d'un sous-pas ; le gain, une frappe plein fer.
  const dist = 7.5 * 275;   // 7,5 m, la situation de référence du lot 6
  {
    let pireChute = 0, moindreChasse = 1e9, oùChasse = 0, unPas = 0;
    const pasBalayage = 25;
    for (let D = 300; D <= departDe(T).y - 300; D += pasBalayage) {
      const cible = { x: T.W / 2, y: departDe(T).y - D };
      const seul = corpsDonnee(T, "tir", cible, {});
      pireChute = Math.max(pireChute, Math.hypot(rejouer(T, seul).chute.x - cible.x, rejouer(T, corpsDonnee(T, "tir", cible, {})).chute.y - cible.y));
      unPas = Math.max(unPas, (D / Math.ceil(D / T.vTir)) / T.subSteps);
      for (const dx of [0, 1.7, 9, -11]) {   // plein centre, de biais, en pleine face
        const c0 = { x: T.W / 2 + dx, y: departDe(T).y - D };
        const bl = { ...c0, r: R, mass: 1, vx: 0, vy: 0, kind: "boule", team: "B" };
        const t = corpsDonnee(T, "tir", c0, { team: "A" });
        const bs = [bl, t]; let k = 0;
        while (stepPhysics(bs, T) && k++ < 2000) {}
        const part = Math.hypot(bl.x - c0.x, bl.y - c0.y);
        if (part < moindreChasse) { moindreChasse = part; oùChasse = D; }
      }
    }
    verif(moindreChasse > 25, `tir au fer : la boule frappée part d'au moins ${moindreChasse.toFixed(0)} px, sur tout le terrain (pire cas à ${oùChasse} px, quatre angles d'arrivée)`);
    verif(pireChute <= unPas + 0.01, `tir : chute courte d'au plus ${pireChute.toFixed(2)} px — un sous-pas (${unPas.toFixed(2)} px), le recul assumé du tir au fer`);
  }

  // --- Le cochonnet : cloche douce, et il s'arrête un peu après --------
  // Lot 6 bis. Il ne suit plus la demi-portée : son vol est plus lent, et
  // il roule un dixième de la distance (jamais plus de 1,20 m) au lieu des
  // cinq ou six mètres qu'il parcourait.
  {
    const c0 = corpsDonnee(T, "coch", { x: T.W / 2, y: utile - 6 * pm }, {});
    verif(Math.abs(c0.r - 0.02 * 275) < 1e-9 && c0.mass === 0.35 && c0.kind === "coch", `cochonnet : rayon ${c0.r}, masse ${c0.mass}, genre ${c0.kind}`);
    let pireEcart = 0, pireRoule = 0, oùEcart = 0;
    for (let D = 6; D <= 10.001; D += 0.5) {
      const air = D * pm, cible = { x: T.W / 2, y: utile - air };
      const c = corpsDonnee(T, "coch", cible, {});
      const r = rejouer(T, c);
      const roule = Math.hypot(r.arret.x - r.chute.x, r.arret.y - r.chute.y) / pm;
      const vise = Math.min(1.2, 0.10 * D);
      const ecart = Math.abs(roule - vise);
      if (ecart > pireEcart) { pireEcart = ecart; oùEcart = D; }
      pireRoule = Math.max(pireRoule, roule);
      if (Math.hypot(r.chute.x - cible.x, r.chute.y - cible.y) > 1) {
        verif(false, `cochonnet à ${D} m : chute à ${Math.hypot(r.chute.x - cible.x, r.chute.y - cible.y).toFixed(3)} px de la visée`);
      }
      // la cloche du cochonnet est plus lente que celle d'une boule
      if (!(volDonnee("coch", D).duree > volDonnee("demi", D).duree * 1.1)) {
        verif(false, `cochonnet à ${D} m : vol de ${volDonnee("coch", D).duree.toFixed(3)} s contre ${volDonnee("demi", D).duree.toFixed(3)} s pour la demi-portée`);
      }
    }
    verif(true, `cochonnet, 6 à 10 m : chute à 1 px de la visée, vol plus lent qu'une demi-portée (${volDonnee("coch", 7.5).duree.toFixed(3)} s contre ${volDonnee("demi", 7.5).duree.toFixed(3)} s à 7,5 m)`);
    verif(pireEcart <= 0.05, `cochonnet : arrêt à un dixième de la distance, au pire ${(pireEcart * 100).toFixed(1)} cm d'écart (à ${oùEcart} m)`);
    verif(pireRoule <= 1.2, `cochonnet : roulé d'au plus ${pireRoule.toFixed(2)} m, jamais plus de 1,20 m`);
    // La donnée doit couvrir toute la zone légale du cochonnet : sinon le
    // lancer serait nul à tous les coups, ou le fond du terrain inatteignable.
    let court = null, loin = null;
    for (let a2 = 20; a2 <= utile; a2 += 2) {
      const cc = corpsDonnee(T, "coch", { x: T.W / 2, y: utile - a2 }, {});
      const rr = rejouer(T, cc);
      if (rr.dead) continue;
      const d2 = Math.hypot(rr.arret.x - T.W / 2, rr.arret.y - utile);
      if (d2 >= T.cochMin) { court = court === null ? d2 : Math.min(court, d2); loin = loin === null ? d2 : Math.max(loin, d2); }
    }
    const haut = T.cochMax;
    verif(court !== null && court <= T.cochMin + 40 && loin >= haut,
      `cochonnet : la donnée couvre ${court === null ? "rien" : court.toFixed(0) + " à " + loin.toFixed(0)} px du cercle, soit la zone légale [${T.cochMin}, ${haut.toFixed(0)}]`);
  }

  // --- Déterminisme : deux simulations du même corps, au bit près -----
  const faire = () => {
    const c = corpsDonnee(T, "demi", { x: T.W / 2 + 40, y: departDe(T).y - dist }, { team: "A" });
    const autre = { x: T.W / 2, y: departDe(T).y - dist * 0.8, r: R, mass: 1, vx: 0, vy: 0, kind: "boule", team: "B" };
    const bs = [autre, c]; let k = 0;
    while (stepPhysics(bs, T) && k++ < 2000) {}
    return bs.map(b => [b.x, b.y, b.vx, b.vy, b.air, b.mu, b.dead].join(":")).join("|");
  };
  verif(faire() === faire(), "déterminisme : deux simulations identiques au bit près");

  // --- La dispersion --------------------------------------------------
  // Tirage reproductible (générateur à graine) : l'uniformité tient à la
  // loi en √u, pas au générateur, et un banc qui vacille ne prouve rien.
  let graine = 7;
  const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const cibleD = { x: T.W / 2, y: departDe(T).y - dist };
  const Ddisp = dist, s = 0.55;
  const { lat, prof } = dispersion(T, Ddisp, "demi", s);
  let dehors = 0, sx = 0, sy = 0, pireRayon = 0;
  const N = 10000;
  for (let i = 0; i < N; i++) {
    const p = tirerChute(T, cibleD, "demi", s, rnd);
    const dx = p.x - cibleD.x, dy = p.y - cibleD.y;
    // grand axe le long du lancer : ici le lancer va droit vers −y
    const dProf = -dy, dLat = dx;
    const rayon = Math.hypot(dProf / prof, dLat / lat);
    pireRayon = Math.max(pireRayon, rayon);
    if (rayon > 1 + 1e-9) dehors++;
    sx += dLat; sy += dProf;
  }
  verif(dehors === 0, `dispersion : ${N} tirages, ${dehors} hors de l'ellipse (rayon maximal ${pireRayon.toFixed(4)})`);
  const biaisLat = Math.abs(sx / N) / lat, biaisProf = Math.abs(sy / N) / prof;
  verif(biaisLat <= 0.02 && biaisProf <= 0.02,
    `dispersion : moyenne au centre à ${(Math.max(biaisLat, biaisProf) * 100).toFixed(2)} % du demi-axe (ellipse ${lat.toFixed(1)} × ${prof.toFixed(1)} px)`);
}

// --- La concentration -------------------------------------------------
console.log("\n=== La concentration (hors battement) ===");
{
  const nu = t => concentration(t) / (1 + 0.2 * Math.sin((2 * Math.PI * t) / 0.9));
  verif(Math.abs(nu(0) - 1.7) < 1e-9, `à 0 s : ${nu(0).toFixed(3)} (main qui bouge, 1,7)`);
  verif(Math.abs(nu(1.3) - 0.55) < 1e-9, `à 1,3 s : ${nu(1.3).toFixed(3)} (palier, 0,55)`);
  verif(Math.abs(nu(2.4) - 0.55) < 1e-9, `à 2,4 s : ${nu(2.4).toFixed(3)} (fin du palier, 0,55)`);
  verif(Math.abs(nu(4.6) - 1.95) < 1e-9, `à 4,6 s : ${nu(4.6).toFixed(3)} (la main tremble, 1,95)`);
  verif(Math.abs(nu(6) - 1.95) < 1e-9, `au-delà de 4,6 s : ${nu(6).toFixed(3)} (le tremblement plafonne à 1,95)`);
  let pire = 0;
  for (let t = 0; t <= 1.3; t += 0.01) pire = Math.max(pire, nu(t));
  verif(pire <= 1.7 + 1e-9, `la main ne se dégrade jamais en se posant (maximum ${pire.toFixed(3)})`);
}

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout passe.");
process.exit(echecs ? 1 : 0);
