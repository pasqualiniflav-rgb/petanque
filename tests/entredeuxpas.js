// LE DESSIN ENTRE DEUX PAS (lot 7, livraison 2).
//
// La physique avance par pas fixes de 1/60 s ; l'écran, lui, ne tombe
// jamais juste. Tant que chaque image dessinait le DERNIER PAS joué, une
// image qui n'en jouait aucun laissait la boule sur place, et la suivante,
// qui en jouait deux, la faisait sauter. Ce banc rejoue la boucle du jeu —
// la vraie, à l'opération près — à plusieurs cadences d'écran avec une
// gigue d'une milliseconde, et mesure le déplacement DESSINÉ image par
// image, avec et sans interpolation.
//   npx esbuild tests/entredeuxpas.js --bundle --platform=node --alias:react=./tests/react-vide.js --outfile=/tmp/edp.cjs && node /tmp/edp.cjs
import { TERRAINS, TERRAIN_UNIQUE, stepPhysics, corpsDonnee, departDe, pxParMetre,
         PAS_PHYS, PAS_MAX, releverCorps, corpsDessines, tamponDessin, dimensionsVue } from "../App.jsx";
import { vueDe, projeter, cameraRepos } from "../vuejoueur.js";

let ko = 0;
const ok = (b, m) => { console.log((b ? "  ✓ " : "  ✗ ") + m); if (!b) ko++; };
const T = TERRAINS[TERRAIN_UNIQUE];
const DEP = departDe(T), pm = pxParMetre(T);
// La vue de visée au repos : on mesure le déplacement À L'ÉCRAN avec une
// caméra FIXE. La caméra du jeu suit la boule et lisse ses propres
// à-coups — elle masquerait justement ce qu'on cherche à voir.
const v = vueDe(T, 390, dimensionsVue().h, cameraRepos());

// LA BOUCLE DU JEU, recopiée : accumulateur, quatre pas au plus, le pas
// N−1 relevé avant chaque pas, le dessin au prorata de l'accumulateur.
// `interpole` à faux : le comportement d'avant cette livraison.
function rejouer(corps, dts, interpole, avecTampon) {
  const bodies = [{ ...corps }];
  // `avecTampon` : le chemin du jeu, qui n'alloue rien en régime. Sans
  // lui, le chemin simple, qui alloue. Les deux doivent donner le MÊME
  // dessin — c'est vérifié plus bas.
  const tampon = avecTampon ? tamponDessin() : null;
  let accu = 0, pas = 0, prec = null, moving = true, t = 0;
  const images = [];
  for (const dt of dts) {
    const dtc = Math.min(dt, PAS_PHYS * PAS_MAX);
    accu += dtc; t += dtc;
    let ceTour = 0;
    while (accu >= PAS_PHYS && ceTour < PAS_MAX) {
      prec = releverCorps(bodies, tampon ? tampon.prec : null);
      moving = stepPhysics(bodies, T);
      accu -= PAS_PHYS; pas++; ceTour++;
      if (!moving) { accu = 0; break; }
    }
    const vus = interpole ? corpsDessines(bodies, prec, moving ? accu / PAS_PHYS : 1, tampon) : bodies;
    const b = vus[0], reel = bodies[0];
    const e = projeter(v, T, b.x, b.y);
    images.push({ pas, ceTour, t, x: b.x, y: b.y,
                  // LES DEUX BOUTS DU RETARD, écartés du jugement :
                  //  - `chauffe` : avant 1/60 s de vol, l'instant dessiné
                  //    (t − P) est antérieur au lancer ; la boule est donc
                  //    dessinée à la main, comme avant cette livraison ;
                  //  - `fin` : à l'arrêt, on montre le tapis EXACT et non
                  //    l'instant t − P, pour que le résultat affiché soit
                  //    celui qui sera publié.
                  chauffe: t < PAS_PHYS || images.length === 0, fin: !moving,
                  // ce que FAIT la physique à cet instant : c'est elle qui
                  // dit si l'image est à juger, jamais le dessin
                  vit: Math.hypot(reel.vx || 0, reel.vy || 0), air: reel.air || 0, pose: reel.pose || 0,
                  sx: e ? e.x : null, sy: e ? e.y : null });
    if (!moving) break;
  }
  return { images, pas, arret: { x: bodies[0].x, y: bodies[0].y } };
}

// Le déplacement dessiné d'une image à l'autre, HORS CHUTE ET CHOCS (on
// écarte l'image où le corps touche le sable et ses deux voisines) et hors
// fin de course (sous 2 px par pas, la boule finit de s'arrêter et tout
// rapport perd son sens).
function juger(images) {
  const d = [];
  for (let i = 1; i < images.length; i++) {
    const a = images[i - 1], b = images[i];
    d.push({ i,
      px: Math.hypot(b.x - a.x, b.y - a.y),
      ecran: a.sx != null && b.sx != null ? Math.hypot(b.sx - a.sx, b.sy - a.sy) : 0,
      saut: b.pose !== a.pose || (a.air > 0) !== (b.air > 0) || a.chauffe || b.chauffe || a.fin || b.fin,
      vif: Math.min(a.vit, b.vit) > 2 });
  }
  // on écarte aussi les deux voisines d'un saut — en marquant à part,
  // sans quoi la marque se propagerait de proche en proche jusqu'au bout
  const voisines = d.map((x, i) => x.saut || (d[i - 1] && d[i - 1].saut) || (d[i + 1] && d[i + 1].saut));
  d.forEach((x, i) => { x.saut = !!voisines[i]; });
  const u = d.filter(x => !x.saut && x.vif);
  let surPlace = 0, pireRatio = 0, pireEcran = 0;
  for (let i = 0; i < u.length; i++) {
    if (u[i].px === 0) surPlace++;
    pireEcran = Math.max(pireEcran, u[i].ecran);
    if (i && u[i - 1].px > 0) pireRatio = Math.max(pireRatio, u[i].px / u[i - 1].px);
  }
  return { juges: u.length, surPlace, pireRatio, pireEcran };
}

// Une gigue déterministe autour d'une cadence d'écran.
let graine = 20261217;
const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const suite = (hz, gigue, n) => { graine = 20261217; return Array.from({ length: n }, () => 1 / hz + (alea() - 0.5) * gigue); };

const corps = corpsDonnee(T, "demi", { x: DEP.x + 0.4 * pm, y: DEP.y - 7.5 * pm }, { team: "A" });

// --- Le même lancer, à plusieurs cadences ---------------------------
// 60,00 Hz est le cas théorique : l'accumulateur reste collé à zéro et le
// défaut ne se montre presque pas. Il se montre dès que l'écran n'est PAS
// à exactement 1/60 s — et aucun écran ne l'est : 60,1 Hz, les 120 Hz d'un
// iPhone Pro, les 30 images par seconde de `?images=30`.
console.log("\n=== Le même lancer, image par image ===");
console.log("  cadence              images   sans interpolation        avec interpolation");
const cas = [
  ["60,00 Hz · gigue 1 ms", 60, 0.001, 900],
  ["60,00 Hz · gigue 2 ms", 60, 0.002, 900],
  ["60,10 Hz · gigue 1 ms", 60.1, 0.001, 900],
  ["120,0 Hz · gigue 1 ms", 120, 0.001, 1800],
  ["30,00 Hz · gigue 1 ms", 30, 0.001, 600],
];
const defautVu = [];
for (const [nom, hz, gigue, n] of cas) {
  const dts = suite(hz, gigue, n);
  const avant = rejouer(corps, dts, false);
  const apres = rejouer(corps, dts, true);
  const a = juger(avant.images), b = juger(apres.images);
  console.log(`  ${nom}  ${String(a.juges).padStart(5)}   ` +
    `${String(a.surPlace).padStart(3)} sur place, ×${a.pireRatio.toFixed(2).padStart(5)}   ` +
    `${String(b.surPlace).padStart(3)} sur place, ×${b.pireRatio.toFixed(2).padStart(5)}` +
    `   (au plus ${b.pireEcran.toFixed(1)} px d'écran par image)`);
  // La physique ne bouge pas d'un bit : mêmes pas, même point d'arrêt.
  ok(avant.pas === apres.pas && avant.arret.x === apres.arret.x && avant.arret.y === apres.arret.y,
     `${nom} : même physique avec et sans interpolation — ${apres.pas} pas, arrêt identique au bit près`);
  ok(b.surPlace === 0, `${nom} : aucune image où la boule reste sur place`);
  ok(b.pireRatio <= 1.5, `${nom} : aucune image qui avance de plus de 1,5 fois la précédente (pire ×${b.pireRatio.toFixed(3)})`);
  if (a.surPlace > 0 || a.pireRatio > 1.5) defautVu.push(nom.split(" ·")[0]);
}
// À EXACTEMENT 60,00 Hz, l'accumulateur reste collé à zéro et le défaut ne
// se montre pas : chaque image joue son pas. Il se montre dès que l'écran
// n'est pas à 1/60 s pile — et aucun ne l'est. À 120 Hz (un iPhone Pro),
// c'est UNE IMAGE SUR DEUX qui reste sur place.
ok(defautVu.length >= 2,
   `le banc voit le défaut qu'il corrige : ${defautVu.join(", ")} tressautent sans interpolation`);

// --- Le tampon ne change pas le dessin -------------------------------
// Le jeu réutilise ses objets d'une image à l'autre pour ne rien allouer
// en régime. Ce chemin-là doit rendre exactement le même dessin que le
// chemin simple, au bit près.
console.log("\n=== Le tampon ne change pas le dessin ===");
for (const [nom, hz, gigue, n] of cas) {
  const dts = suite(hz, gigue, n);
  const a = rejouer(corps, dts, true, false).images;
  const b = rejouer(corps, dts, true, true).images;
  let pire = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i].x !== b[i].x || a[i].y !== b[i].y) pire = Math.max(pire, Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y) || 1e-18);
  }
  ok(a.length === b.length && pire === 0,
     `${nom} : avec tampon et sans, le même dessin au bit près (${b.length} images)`);
}

// --- Le dessin EST le temps réel, retardé d'un pas -------------------
// C'est la propriété qui rend le mouvement lisse, et elle se démontre :
// après les pas d'une image, le temps de physique vaut N·P et
// l'accumulateur t − N·P ; dessiner entre N−1 et N à ce prorata donne
// l'instant t − P. On le vérifie contre la table des pas.
console.log("\n=== Le dessin est le temps réel, retardé d'un pas ===");
for (const [nom, hz, gigue, n] of cas) {
  const dts = suite(hz, gigue, n);
  const table = [];
  {
    const bs = [{ ...corps }];
    table.push({ x: bs[0].x, y: bs[0].y });
    let k = 0, bouge = true;
    while (bouge && k < 2000) { bouge = stepPhysics(bs, T); table.push({ x: bs[0].x, y: bs[0].y }); k++; }
  }
  const { images } = rejouer(corps, dts, true);
  let t = 0, pire = 0;
  for (let i = 0; i < images.length; i++) {
    t += Math.min(dts[i], PAS_PHYS * PAS_MAX);
    if (images[i].fin) continue;      // à l'arrêt, c'est le tapis exact
    const u = (t - PAS_PHYS) / PAS_PHYS;
    if (u < 0 || u >= table.length - 1) continue;
    const k = Math.floor(u), r = u - k;
    pire = Math.max(pire, Math.hypot(
      images[i].x - (table[k].x + (table[k + 1].x - table[k].x) * r),
      images[i].y - (table[k].y + (table[k + 1].y - table[k].y) * r)));
  }
  // 1/100 de pixel : ce qui reste de deux additions flottantes conduites
  // dans un ordre différent (l'accumulateur du jeu, le temps du banc).
  ok(pire < 0.01, `${nom} : la position dessinée est celle de l'instant t − 1/60 s, à ${pire.toExponential(1)} px près`);
}

console.log(ko ? `\n${ko} échec(s).` : "\nTout passe.");
process.exit(ko ? 1 : 0);
