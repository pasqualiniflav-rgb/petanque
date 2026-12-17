// L'horloge du tour ne doit repartir QUE quand le tour change. Avant, elle
// s'ancrait sur `rev`, qui bouge à chaque écriture : un joueur qui rejoignait
// en pleine partie rendait vingt secondes au joueur en train de viser.
// Depuis le lancer à la donnée, ce banc vérifie aussi ce que le chronomètre
// lance quand le temps est écoulé : la visée de l'instant si une cible est
// posée ; sinon — depuis le retrait de la fronde au lot 7 — la zone de
// chute du coup, main libre.
import { cleDuTour, nextToPlay, lancerDuChrono, etatVisee, concentration,
         lancerDonnee, dispersion, pxParMetre, TERRAINS, departDe, cibleAuHasard,
         corpsDonnee, stepPhysics, RECUL_HASARD, S_TREMBLE } from "../App.jsx";

let ko = 0;
const ok = (b, m) => { console.log((b ? "  ✓ " : "  ✗ ") + m); if (!b) ko++; };

const base = () => ({
  rev: 1000, phase: "playing", terrain: "classique",
  players: [
    { id: "p1", name: "Fernand", team: "A" },
    { id: "p2", name: "Marius", team: "B" },
  ],
  scores: { A: 0, B: 0 }, drinks: { A: 0, B: 0 }, absents: {},
  mene: { num: 3, cochonnet: { x: 170, y: 120 }, boules: [], left: { p1: 3, p2: 3 } },
});
const cle = st => cleDuTour(st, nextToPlay(st));

console.log("=== L'horloge du tour ===");

// 1. une écriture qui ne joue rien
{
  const a = base(), b = base();
  b.rev = 999999;                       // saveGame incrémente rev à chaque écriture
  ok(cle(a) === cle(b), `rev seul modifié : clé inchangée (${cle(a)})`);
}
// 2. un joueur qui rejoint en pleine partie
{
  const a = base(), b = base();
  b.rev = 999999;
  b.players.push({ id: "p3", name: "Panisse", team: "A" });
  b.mene.left.p3 = 0;
  ok(cle(a) === cle(b), "un joueur rejoint : clé inchangée");
}
// 3. une tournée proposée, un réglage changé
{
  const a = base(), b = base();
  b.rev = 999999; b.tourneePending = "A"; b.sansCris = true; b.cible = 9;
  ok(cle(a) === cle(b), "tournée proposée et réglages changés : clé inchangée");
}
// 4. ce qui DOIT faire repartir l'horloge
{
  const a = base();
  const boule = { x: 170, y: 150, team: "A", pid: "p1" };
  const joue = base(); joue.mene.boules.push(boule); joue.mene.left.p1 = 2;
  ok(cle(a) !== cle(joue), "une boule jouée : clé changée");

  const menes = base(); menes.mene.num = 4;
  ok(cle(a) !== cle(menes), "mène suivante : clé changée");

  const sansCoch = base(); sansCoch.mene.cochonnet = null;
  ok(cle(a) !== cle(sansCoch), "cochonnet posé : clé changée");

  const fini = base(); fini.phase = "finished";
  ok(cle(a) !== cle(fini), "partie finie : clé changée");
}
// 5. le joueur au tour entre bien dans la clé — même mène, même nombre de
//    boules posées, mais c'est l'autre équipe qui est loin du cochonnet
{
  const pose = (dA, dB) => {
    const st = base();
    st.mene.boules = [
      { x: 170, y: 120 - dA, team: "A", pid: "p1" },
      { x: 170, y: 120 - dB, team: "B", pid: "p2" },
    ];
    st.mene.left = { p1: 2, p2: 2 };
    return st;
  };
  const aProche = pose(10, 60);   // A est proche : c'est à B de jouer
  const bProche = pose(60, 10);   // B est proche : c'est à A de jouer
  ok(nextToPlay(aProche) !== nextToPlay(bProche),
     `le joueur au tour diffère bien (${nextToPlay(aProche)} vs ${nextToPlay(bProche)})`);
  ok(cle(aProche) !== cle(bProche), "joueur au tour différent : clé changée");
  ok(cle(aProche).split("|")[2] === cle(bProche).split("|")[2],
     "... alors que le nombre de boules posées est identique");
}

// --- Le chronomètre, à la donnée ------------------------------------
console.log("\nTemps écoulé : ce que le chronomètre lance");
{
  const T = TERRAINS.place;
  const cible = { x: TERRAINS.place.W / 2 + 60, y: departDe(TERRAINS.place).y - 7.5 * 275 };

  // 1. Sans cible posée, la boule part quand même : sur un point de chute
  //    tiré au hasard, et avec la MAIN QUI TREMBLE (s = 1,95, le haut de
  //    la plage de `concentration`). C'est ce qui remplace, au lot 7, le
  //    couple (angle, force) tiré au hasard de la fronde.
  const mene = { cochonnet: { x: T.W / 2, y: departDe(T).y - 7 * 275 }, boules: [] };
  const defaut = { x: T.W / 2, y: departDe(T).y - 7 * 275 };
  for (const V of [{ cible: null, drag: false, ht: 0 }, null]) {
    const c = lancerDuChrono(V, "demi", defaut);
    ok(c && c.cible.x === defaut.x && c.cible.y === defaut.y && c.s === S_TREMBLE && c.coup === "demi",
       `sans cible posée (${V ? "doigt levé" : "aucune visée"}) : la boule part sur le point tiré au hasard, main qui tremble (s = ${S_TREMBLE})`);
  }
  ok(lancerDuChrono(null, "demi", null) === null,
     "sans cible ET sans cible par défaut : rien ne part");

  // 2. Cible posée, doigt posé et immobile : la boule part vers la cible,
  //    avec la concentration DE CET INSTANT.
  for (const ht of [0.4, 1.3, 2.0, 3.5]) {
    const V = { cible, drag: true, ht };
    const c = lancerDuChrono(V, "plombee");
    const attendu = concentration(ht);
    ok(c && c.cible.x === cible.x && c.cible.y === cible.y && c.coup === "plombee"
       && Math.abs(c.s - attendu) < 1e-12,
       `doigt immobile depuis ${ht} s : vers la cible, concentration ${c.s.toFixed(3)} (attendu ${attendu.toFixed(3)})`);
  }

  // 3. Doigt levé, ou en mouvement : s = 1,7.
  ok(lancerDuChrono({ cible, drag: false, ht: 3 }, "demi").s === 1.7,
     "doigt levé : concentration 1,7");
  ok(lancerDuChrono({ cible, drag: true, ht: 0.1 }, "demi").s === 1.7,
     "doigt en mouvement (l'immobilité vient d'être remise à zéro) : concentration 1,7");
  ok(etatVisee({ cible, drag: true, ht: 0.1 }).etat === "libre",
     "... et le cercle est au plus large");

  // 4. Le corps qui part va bien vers la cible, dispersé à la valeur de s
  //    attendue : 2 000 tirages, tous dans l'ellipse de cette concentration.
  for (const ht of [1.3, 3.5]) {
    const c = lancerDuChrono({ cible, drag: true, ht }, "demi");
    const { lat, prof } = dispersion(T, Math.hypot(cible.x - departDe(T).x, cible.y - departDe(T).y), "demi", c.s);
    const DEP = departDe(T);
    const dx = cible.x - DEP.x, dy = cible.y - DEP.y, D = Math.hypot(dx, dy);
    const ux = dx / D, uy = dy / D;
    let graine = 7, dehors = 0, pireEcart = 0;
    const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2000; i++) {
      const corps = lancerDonnee(T, "demi", c.cible, c.s, {}, rnd);
      // le corps part de la MAIN (lot 6 ter) vers son point de chute : on
      // le retrouve par son origine, sa direction et son compteur de vol
      const v = Math.hypot(corps.vx, corps.vy);
      const chute = { x: corps.x + (corps.vx / v) * corps.air, y: corps.y + (corps.vy / v) * corps.air };
      const dp = (chute.x - cible.x) * ux + (chute.y - cible.y) * uy;
      const dl = (chute.x - cible.x) * uy - (chute.y - cible.y) * ux;
      const r = Math.hypot(dp / prof, dl / lat);
      pireEcart = Math.max(pireEcart, r);
      if (r > 1.001) dehors++;
    }
    ok(dehors === 0, `concentration ${c.s.toFixed(2)} : 2 000 lancers, tous dans l'ellipse ` +
       `${(2 * lat).toFixed(0)} × ${(2 * prof).toFixed(0)} px (rayon maximal ${pireEcart.toFixed(3)})`);
  }

  // 5. Une main posée vise plus serré qu'une main qui tremble.
  const serre = lancerDuChrono({ cible, drag: true, ht: 1.3 }, "demi").s;
  const tremble = lancerDuChrono({ cible, drag: true, ht: 4.6 }, "demi").s;
  ok(serre < tremble, `main posée ${serre.toFixed(2)} contre main qui tremble ${tremble.toFixed(2)}`);
}

// --- Le point de chute tiré au hasard (lot 7) ------------------------
// Sans cible posée, le chronomètre tire un point de chute au hasard dans
// la ZONE LÉGALE. On vérifie les bornes, l'uniformité, et — pour le
// cochonnet — que le tirage porte sur la distance d'ARRÊT réglementaire
// (6 à 10 m), pas sur le point de chute brut.
console.log("\nLe point de chute tiré au hasard");
{
  const T = TERRAINS.place, DEP = departDe(T), pm = pxParMetre(T);
  const R = 0.045 * 275;
  let graine = 12345;
  const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

  // --- Boule : uniforme sur TOUTE L'AIRE DE JEU, de deux mètres du
  //     cercle à la ligne de fond, sans tenir compte du cochonnet.
  const mene = { cochonnet: { x: T.W / 2, y: DEP.y - 7 * pm }, boules: [] };
  const xmin = R + 4, xmax = T.W - R - 4, ymin = R + 4, ymax = DEP.y - RECUL_HASARD * pm;
  let dehors = 0, sx = 0, sy = 0, minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const c = cibleAuHasard(T, mene, "demi", rnd);
    if (c.x < xmin - 1e-9 || c.x > xmax + 1e-9 || c.y < ymin - 1e-9 || c.y > ymax + 1e-9) dehors++;
    sx += c.x; sy += c.y;
    minx = Math.min(minx, c.x); maxx = Math.max(maxx, c.x);
    miny = Math.min(miny, c.y); maxy = Math.max(maxy, c.y);
  }
  ok(dehors === 0, `boule : ${N} tirages, tous dans l'aire de jeu (x ${xmin.toFixed(0)}–${xmax.toFixed(0)}, y ${ymin.toFixed(0)}–${ymax.toFixed(0)}, soit ${RECUL_HASARD} m du cercle à la ligne de fond)`);
  ok(Math.abs(sx / N - (xmin + xmax) / 2) < (xmax - xmin) * 0.01 &&
     Math.abs(sy / N - (ymin + ymax) / 2) < (ymax - ymin) * 0.01,
     `boule : uniforme — moyenne (${(sx / N).toFixed(0)}, ${(sy / N).toFixed(0)}) pour un centre (${((xmin + xmax) / 2).toFixed(0)}, ${((ymin + ymax) / 2).toFixed(0)})`);
  ok(maxx - minx > (xmax - xmin) * 0.99 && maxy - miny > (ymax - ymin) * 0.99,
     `boule : le tirage couvre toute la zone (${(maxx - minx).toFixed(0)} × ${(maxy - miny).toFixed(0)} px pour ${(xmax - xmin).toFixed(0)} × ${(ymax - ymin).toFixed(0)})`);

  // --- LA PREUVE DEMANDÉE PAR L'ORDRE DE MISSION : 200 lancers du chrono
  //     sans cible posée, distance moyenne au cochonnet et part de boules
  //     mortes. L'étalon est la FRONDE, mesurée à part sur 6135f9f avec
  //     son propre tirage (angle et force au hasard, puis bruit angulaire) :
  //     moyenne 3,19 m · médiane 2,95 · 10,0 % de mortes · 0,17 à 6,65 m.
  const coch = mene.cochonnet;
  {
    const M = 200;
    let somme = 0, morts = 0; const ds = [];
    for (let i = 0; i < M; i++) {
      const c = lancerDuChrono(null, "demi", cibleAuHasard(T, mene, "demi", rnd));
      const b = lancerDonnee(T, "demi", c.cible, c.s, { team: "A" }, rnd);
      const bs = [{ ...coch, r: 0.02 * 275, mass: 0.04, vx: 0, vy: 0, kind: "coch" }, b];
      let n = 0; while (stepPhysics(bs, T) && n++ < 2000) {}
      const d = Math.hypot(b.x - coch.x, b.y - coch.y) / pm;
      ds.push(d); somme += d; if (b.dead) morts++;
    }
    ds.sort((a, b) => a - b);
    const moy = somme / M, med = ds[M >> 1], pcMortes = (100 * morts) / M;
    console.log(`    ${M} lancers du chrono sans cible : moyenne ${moy.toFixed(2)} m · médiane ${med.toFixed(2)} · ${pcMortes.toFixed(1)} % de mortes · ${ds[0].toFixed(2)} à ${ds[M-1].toFixed(2)} m`);
    console.log(`    (fronde, 6135f9f : moyenne 3,19 m · médiane 2,95 · 10,0 % de mortes · 0,17 à 6,65 m)`);
    ok(moy > 2, `boule : distance moyenne au cochonnet ${moy.toFixed(2)} m — au moins celle de la fronde (3,19 m)`);
    ok(pcMortes > 5, `boule : ${pcMortes.toFixed(1)} % de mortes — le chrono punit au moins autant que la fronde (10 %)`);
  }

  // --- Cochonnet : c'est la distance d'ARRÊT qui est réglementaire (6 à
  //     10 m). On vise donc le point d'ARRÊT et on le simule. Tolérance
  //     2 cm : ce qui reste de la dichotomie de `chutePour`.
  const vide = { cochonnet: null, boules: [] };
  const MARGE = 0.02 * pm;
  let horsZone = 0, dmin = 1e9, dmax = -1e9;
  for (let i = 0; i < 2000; i++) {
    const cible = cibleAuHasard(T, vide, "coch", rnd);
    const b = corpsDonnee(T, "coch", cible, {});
    if (!b) { horsZone++; continue; }
    const bs = [b]; let n = 0;
    while (stepPhysics(bs, T) && n++ < 2000) {}
    const d = Math.hypot(b.x - DEP.x, b.y - DEP.y);
    dmin = Math.min(dmin, d); dmax = Math.max(dmax, d);
    if (d < T.cochMin - MARGE || d > T.cochMax + MARGE) horsZone++;
  }
  ok(horsZone === 0, `cochonnet : 2 000 tirages, tous entre ${(T.cochMin / pm).toFixed(1)} et ${(T.cochMax / pm).toFixed(1)} m à 2 cm près (mesuré ${(dmin / pm).toFixed(2)} à ${(dmax / pm).toFixed(2)} m)`);
  ok(dmax - dmin > (T.cochMax - T.cochMin) * 0.9,
     `cochonnet : le tirage couvre la zone légale (${((dmax - dmin) / pm).toFixed(2)} m sur ${((T.cochMax - T.cochMin) / pm).toFixed(1)})`);
  // ... et la main qui tremble le fait sortir de temps en temps : le jeu
  //     demande alors de relancer, comme pour un joueur.
  let relances = 0;
  for (let i = 0; i < 2000; i++) {
    const c = lancerDuChrono(null, "coch", cibleAuHasard(T, vide, "coch", rnd));
    const b = lancerDonnee(T, "coch", c.cible, c.s, {}, rnd);
    const bs = [b]; let n = 0;
    while (stepPhysics(bs, T) && n++ < 2000) {}
    const d = Math.hypot(b.x - DEP.x, b.y - DEP.y);
    if (d < T.cochMin || d > T.cochMax) relances++;
  }
  console.log(`    main qui tremble (s = ${S_TREMBLE}) : ${(100 * relances / 2000).toFixed(1)} % de cochonnets à relancer`);
  ok(relances > 0 && relances < 2000 * 0.5,
     `cochonnet : la main qui tremble en fait rater ${(100 * relances / 2000).toFixed(1)} % — on relance, comme pour un joueur`);
}

console.log(ko ? `\n${ko} échec(s).` : "\nTout passe.");
process.exit(ko ? 1 : 0);
