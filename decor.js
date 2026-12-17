// LE DÉCOR ENRICHI — la couche DE DERRIÈRE du lot 7.
//
// Repris de `maquette-sols.html`, réglage « Décor enrichi » (`DECOR_F`,
// `collinesF`, `DECOR_R`, `dessinerDecorRiche`, `muretRiche`), choisi par
// Flavio le 15 décembre après l'essai au téléphone des quatre sols. Ciel
// dégradé et nuages, trois rangs de collines lavande, prairie, champs de
// lavande en rangs, herbe, oliviers, cyprès ombrés, et le muret de pierres
// sèches au bout de la place.
//
// Il ne bouge QUE si la caméra bouge : l'appelant le garde en cache (voir
// `cleDecor`). Il ne connaît ni les boules, ni le joueur, ni la visée — il
// n'a que la caméra, la même que les deux autres couches.
//
// LES COULEURS DU DÉCOR NE VIVENT QUE DANS CE FICHIER. Celles du sol et
// des lignes restent aux chartes (`chartes.js`) : ce sont deux choses
// différentes — le décor est un paysage, le terrain est une peinture.
import { tracePoly, projMonde, horizonDe } from "./vuejoueur.js";

const TAU = Math.PI * 2;

// Le pied du muret, en mètres : c'est là que la place s'arrête et que la
// prairie commence. Le sol du terrain (couche du milieu) ne va pas plus
// loin — et la couche 3D du lot 7 s'arrêtera au même endroit.
export const MURET_Z = 16.9;

export const COULEURS = {
  ciel: ["#b9dae5", "#e6f1ee"],   // haut, bas (jusqu'à l'horizon)
  soleil: "#f6d58a",
  halo: "rgba(246,213,138,.35)",
  nuage: "rgba(255,255,255,.72)",
  collines: ["#cfc4e8", "#b7a6db", "#9b86c9"],   // du plus loin au plus près
  terre: "#e9d3a3",               // le sol, sous l'horizon
  prairie: ["#b3c27a", "#a6b86c"],
  lavande: ["#9b86c9", "rgba(190,176,230,.55)"],
  cypres: { corps: "#56743a", clair: "#6e8f47", trait: "#3f5a2a", stries: "rgba(40,62,30,.35)" },
  olivier: { tronc: "#7a6a55", feuilles: ["#8a9e70", "#a3b489"], trait: "rgba(47,62,78,.25)" },
  ombreArbre: "rgba(70,90,40,.22)",
  muret: { face: "#e2cea5", chaperon: "#cdb68c", trait: "rgba(47,62,78,.35)",
           ombre: "rgba(84,62,34,.14)", pierreTrait: "rgba(47,62,78,.30)",
           pierres: ["#e9d8b4", "#dcc69b", "#f1e4c8", "#d3bc92"] },
};

// Le même générateur que la maquette : le décor est tiré une fois, et il
// est le même sur tous les appareils.
function prng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deux rangs de collines et les cyprès (décor F).
const DECOR_F = (() => {
  const c1 = [], c2 = [], cy = [];
  for (let i = -14; i <= 14; i++) c1.push([i * 13, 8 + Math.sin(i * 1.3) * 3.2 + Math.cos(i * 0.7) * 2.2]);
  for (let i = -14; i <= 14; i++) c2.push([i * 9 + 4, 3.4 + Math.sin(i * 1.9 + 1) * 1.4 + Math.cos(i * 0.5) * 1.1]);
  for (const [x, z, h] of [[-9.5, 27, 5.2], [-6.4, 34, 5.9], [-12.5, 40, 6.4], [5.2, 31, 5.6],
                           [8.2, 25, 5.0], [12.4, 38, 6.2], [-1.8, 52, 6.0], [2.6, 58, 6.4]]) {
    cy.push({ x, z, h, w: h * 0.17 });
  }
  return { c1, c2, cy };
})();

// Le troisième rang, l'herbe, les nuages, les oliviers, les pierres du
// muret (décor enrichi).
const DECOR_R = (() => {
  const r = prng(77), c3 = [], herbe = [], nuages = [];
  for (let i = -16; i <= 16; i++) c3.push([i * 17 + 6, 15 + Math.sin(i * 0.9 + 2) * 4 + Math.cos(i * 0.4) * 3]);
  for (let i = 0; i < 2600; i++) {
    const z = 17.4 + Math.pow(r(), 1.6) * 30;
    herbe.push({ x: -34 + r() * 68, z, h: 0.18 + r() * 0.32, l: (r() - 0.5) * 0.12,
                 t: r() < 0.55 ? 0 : 1 });   // la teinte : foncée ou claire
  }
  for (const [x, y, z] of [[-70, 38, 230], [25, 46, 240], [95, 34, 220]]) {
    const b = [];
    for (let k = 0; k < 6; k++) b.push([x + (r() - 0.5) * 26, y + (r() - 0.3) * 6, 6 + r() * 7]);
    nuages.push({ z, b });
  }
  const olives = [[-11, 29], [9.5, 26], [14.5, 35], [-17, 37]].map(([x, z]) => ({
    x, z, f: Array.from({ length: 6 }, () => [(r() - 0.5) * 1.9, 1.9 + r() * 1.1, 0.8 + r() * 0.5]),
  }));
  const pierres = [];
  let x = -30;
  while (x < 30) {
    const w = 0.32 + r() * 0.3;
    for (let rang = 0; rang < 3; rang++) {
      pierres.push({ x0: x + (rang % 2) * 0.17, w: w - 0.03, y0: rang * 0.2 + 0.01, h: 0.17,
                     t: Math.floor(r() * 4) });
    }
    x += w;
  }
  return { c3, herbe, nuages, olives, pierres };
})();

// Les polygones se remplissent sur place : `projMonde` rend un objet
// PARTAGÉ, qu'il faut lire tout de suite — d'où les tableaux réutilisés
// plutôt que des `map`. Rien ne s'alloue par image.
const _quad = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
const quad = (ctx, v, x0, x1, y, z0, z1, fill, stroke, lw) => {
  _quad[0][0] = x0; _quad[0][1] = y; _quad[0][2] = z0;
  _quad[1][0] = x1; _quad[1][1] = y; _quad[1][2] = z0;
  _quad[2][0] = x1; _quad[2][1] = y; _quad[2][2] = z1;
  _quad[3][0] = x0; _quad[3][1] = y; _quad[3][2] = z1;
  tracePoly(ctx, v, _quad, fill, stroke, lw);
};
// Un pan vertical (le muret) : même quadrilatère, mais dans le plan xy.
const pan = (ctx, v, x0, x1, y0, y1, z, fill, stroke, lw) => {
  _quad[0][0] = x0; _quad[0][1] = y0; _quad[0][2] = z;
  _quad[1][0] = x1; _quad[1][1] = y0; _quad[1][2] = z;
  _quad[2][0] = x1; _quad[2][1] = y1; _quad[2][2] = z;
  _quad[3][0] = x0; _quad[3][1] = y1; _quad[3][2] = z;
  tracePoly(ctx, v, _quad, fill, stroke, lw);
};
const _ell = [];
for (let i = 0; i < 24; i++) _ell.push([0, 0.002, 0]);
function ombreAuSol(ctx, v, x, z, rx, rz, ang, couleur) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, u = Math.cos(a) * rx, w = Math.sin(a) * rz;
    _ell[i][0] = x + u * ca - w * sa;
    _ell[i][2] = z + u * sa + w * ca;
  }
  tracePoly(ctx, v, _ell, couleur);
}

// Un rang de collines : une ligne brisée adoucie, fermée sur l'horizon.
const _sx = new Float64Array(64), _sy = new Float64Array(64);
function collines(ctx, v, pts, z, couleur, hz, W) {
  let n = 0;
  for (const [x, h] of pts) {
    const s = projMonde(v, x, h, z);
    if (!s) continue;
    _sx[n] = s.x; _sy[n] = s.y; n++;
    if (n >= 64) break;
  }
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(-60, hz + 2);
  ctx.lineTo(_sx[0], _sy[0]);
  for (let i = 1; i < n; i++) {
    ctx.quadraticCurveTo(_sx[i - 1], _sy[i - 1], (_sx[i - 1] + _sx[i]) / 2, (_sy[i - 1] + _sy[i]) / 2);
  }
  ctx.lineTo(_sx[n - 1], _sy[n - 1]);
  ctx.lineTo(W + 60, hz + 2);
  ctx.closePath();
  ctx.fillStyle = couleur; ctx.fill();
}

// LE DÉCOR, du plus loin au plus près. `W` et `H` sont les cotes du canvas
// en pixels CSS. Rend la ligne d'horizon, dont l'appelant n'a pas besoin
// mais que les bancs mesurent.
export function dessinerDecor(ctx, v, W, H, M) {
  const C = COULEURS;
  const hz = horizonDe(v);
  const top = () => (M && M.actif ? M.debutPart() : 0);
  const part = (nom, t) => { if (M && M.actif) M.part(nom, t); };
  let tp = top();

  // le ciel, jusqu'à l'horizon
  const ciel = ctx.createLinearGradient(0, Math.min(0, hz - 420), 0, hz);
  ciel.addColorStop(0, C.ciel[0]); ciel.addColorStop(1, C.ciel[1]);
  ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, Math.max(0, hz + 2));

  // le soleil, bas sur la gauche, et son halo
  {
    const s = projMonde(v, 45, 14, 160);
    if (s) {
      const x = s.x, y = s.y;
      ctx.fillStyle = C.halo; ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = C.soleil; ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.fill();
    }
  }
  part("d.ciel", tp); tp = top();
  // les nuages
  ctx.fillStyle = C.nuage;
  for (const n of DECOR_R.nuages) {
    for (const [x, y, rr] of n.b) {
      const s = projMonde(v, x, y, n.z);
      if (!s) continue;
      ctx.beginPath(); ctx.arc(s.x, s.y, (v.F * rr) / s.z, 0, TAU); ctx.fill();
    }
  }
  part("d.nuages", tp); tp = top();
  // trois rangs de collines
  collines(ctx, v, DECOR_R.c3, 260, C.collines[0], hz, W);
  collines(ctx, v, DECOR_F.c1, 160, C.collines[1], hz, W);
  collines(ctx, v, DECOR_F.c2, 95, C.collines[2], hz, W);

  part("d.collines", tp); tp = top();
  // la terre sous l'horizon, puis la prairie au-delà du muret
  ctx.fillStyle = C.terre; ctx.fillRect(0, hz, W, H - hz);
  quad(ctx, v, -80, 80, 0, 17, 200, C.prairie[0]);
  quad(ctx, v, -80, 80, 0, 40, 200, C.prairie[1]);

  part("d.prairie", tp); tp = top();
  // les champs de lavande, en rangs
  for (const [xa, xb, za, zb] of [[-27, -6, 24, 38], [7, 25, 29, 44]]) {
    for (let x = xa; x < xb; x += 1.15) {
      quad(ctx, v, x, x + 0.6, 0.01, za, zb, C.lavande[0]);
      quad(ctx, v, x + 0.08, x + 0.32, 0.02, za, zb, C.lavande[1]);
    }
  }
  part("d.lavande", tp); tp = top();
  // l'herbe, brin par brin — mais RASSEMBLÉE (voir `dessinerHerbe`)
  dessinerHerbe(ctx, v, W);
  part("d.herbe", tp); tp = top();
  // les arbres, du plus loin au plus près
  dessinerArbres(ctx, v);
  part("d.arbres", tp); tp = top();
  // et le muret, au pied de la prairie
  muret(ctx, v);
  part("d.muret", tp);
  return hz;
}

// L'HERBE : 2 600 brins. Un `ctx.stroke()` par brin a fait tomber le jeu
// de 60 à 20 images par seconde — et le coût n'était PAS dans le calcul
// (0,8 ms par image), mais dans la rasterisation de 2 600 traits
// antialiasés, que les compteurs de JavaScript ne voient pas.
//
// On garde les 2 600 brins — aucune qualité en moins — mais on les
// RASSEMBLE : un seul chemin par teinte et par palier d'épaisseur, soit
// dix `stroke()` au lieu de 2 600. Et on jette d'abord ceux qui tombent
// hors de l'écran : à cette caméra, la prairie fait 68 m de large pour une
// vingtaine de visibles.
const PALIERS = [0.8, 1.1, 1.6, 2.4, 4];     // épaisseurs, en pixels CSS
const _hx0 = [], _hy0 = [], _hx1 = [], _hy1 = [], _hn = [];
for (let i = 0; i < 2 * PALIERS.length; i++) {
  _hx0.push(new Float32Array(2600)); _hy0.push(new Float32Array(2600));
  _hx1.push(new Float32Array(2600)); _hy1.push(new Float32Array(2600));
  _hn.push(0);
}
const TEINTES = ["rgba(120,146,62,.75)", "rgba(206,216,148,.8)"];
function dessinerHerbe(ctx, v, W) {
  for (let i = 0; i < _hn.length; i++) _hn[i] = 0;
  const marge = 40;
  for (const b of DECOR_R.herbe) {
    const a = projMonde(v, b.x, 0, b.z);
    if (!a) continue;
    const ax = a.x, ay = a.y, az = a.z;
    if (ax < -marge || ax > W + marge) continue;   // hors de l'écran
    const t = projMonde(v, b.x + b.l, b.h, b.z);
    if (!t) continue;
    const w = Math.max(0.6, (v.F * 0.022) / az);
    let p = 0; while (p < PALIERS.length - 1 && w > PALIERS[p]) p++;
    const k = b.t * PALIERS.length + p, n = _hn[k];
    if (n >= 2600) continue;
    _hx0[k][n] = ax; _hy0[k][n] = ay; _hx1[k][n] = t.x; _hy1[k][n] = t.y;
    _hn[k] = n + 1;
  }
  ctx.lineCap = "round";
  for (let k = 0; k < _hn.length; k++) {
    const n = _hn[k];
    if (!n) continue;
    ctx.strokeStyle = TEINTES[(k / PALIERS.length) | 0];
    ctx.lineWidth = PALIERS[k % PALIERS.length];
    ctx.beginPath();
    const x0 = _hx0[k], y0 = _hy0[k], x1 = _hx1[k], y1 = _hy1[k];
    for (let i = 0; i < n; i++) { ctx.moveTo(x0[i], y0[i]); ctx.lineTo(x1[i], y1[i]); }
    ctx.stroke();
  }
}

const _arbres = [...DECOR_F.cy.map(a => ({ k: "c", ...a })),
                 ...DECOR_R.olives.map(o => ({ k: "o", ...o }))].sort((p, q) => q.z - p.z);

function dessinerArbres(ctx, v) {
  const C = COULEURS;
  for (const a of _arbres) {
    if (a.k === "o") {
      ombreAuSol(ctx, v, a.x - 1.2, a.z + 0.4, 1.6, 0.8, 0, C.ombreArbre);
      const b = projMonde(v, a.x, 0, a.z);
      if (!b) continue;
      const bx = b.x, by = b.y, bz = b.z;
      const t = projMonde(v, a.x, 1.6, a.z);
      if (!t) continue;
      ctx.strokeStyle = C.olivier.tronc;
      ctx.lineWidth = Math.max(1, (v.F * 0.22) / bz);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(t.x, t.y); ctx.stroke();
      for (let i = 0; i < a.f.length; i++) {
        const [dx, dy, rr] = a.f[i];
        const p = projMonde(v, a.x + dx, dy, a.z);
        if (!p) continue;
        ctx.beginPath(); ctx.arc(p.x, p.y, (v.F * rr) / p.z, 0, TAU);
        ctx.fillStyle = C.olivier.feuilles[i < 3 ? 0 : 1]; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = C.olivier.trait; ctx.stroke();
      }
      continue;
    }
    // un cyprès : une flamme, son côté clair, ses stries et son trait
    ombreAuSol(ctx, v, a.x - a.w * 2.2, a.z + 0.5, a.w * 3, a.w * 1.1, 0.2, C.ombreArbre);
    const b = projMonde(v, a.x, 0, a.z);
    if (!b) continue;
    const bx = b.x, by = b.y, bz = b.z;
    const t = projMonde(v, a.x, a.h, a.z);
    if (!t) continue;
    const tx = t.x, ty = t.y;
    const hw = (v.F * a.w) / bz, L = by - ty;
    const forme = () => {
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.bezierCurveTo(tx + hw, ty + L * 0.32, tx + hw, ty + L * 0.74, bx, by);
      ctx.bezierCurveTo(bx - hw, ty + L * 0.74, bx - hw, ty + L * 0.32, tx, ty);
    };
    forme(); ctx.fillStyle = C.cypres.corps; ctx.fill();
    ctx.save();
    forme(); ctx.clip();
    ctx.fillStyle = C.cypres.clair; ctx.fillRect(tx + hw * 0.05, ty, hw * 1.2, L);
    ctx.strokeStyle = C.cypres.stries; ctx.lineWidth = 1;
    for (let k = 1; k < 7; k++) {
      const y = ty + (L * k) / 7;
      ctx.beginPath(); ctx.moveTo(tx - hw * 0.6, y + 3);
      ctx.quadraticCurveTo(tx, y - 2, tx + hw * 0.6, y + 3); ctx.stroke();
    }
    ctx.restore();
    forme(); ctx.lineWidth = 1; ctx.strokeStyle = C.cypres.trait; ctx.stroke();
  }
}

// LE MURET DE PIERRES SÈCHES, au bout de la place : son ombre portée sur
// le sable, sa face, ses pierres, son chaperon.
function muret(ctx, v) {
  const M = COULEURS.muret, z = MURET_Z;
  quad(ctx, v, -40, 40, 0.003, z - 0.55, z, M.ombre);
  pan(ctx, v, -40, 40, 0, 0.62, z, M.face);
  // LES PIERRES — deux cent soixante-dix, une par une, comme la maquette.
  // DEUX regroupements essayés et mesurés, tous deux PIRES :
  //   - une passe par couleur (quatre passes plus une de contour) :
  //     0,41 → 1,05 ms, parce que c'est la PROJECTION qui coûte ici, et
  //     qu'on la refait cinq fois par pierre ;
  //   - une seule passe, les pierres rangées dans quatre `Path2D` plus un
  //     pour les contours : 1,37 → 3,84 ms (mesuré au processeur ralenti
  //     ×4), le remplissage d'un chemin de deux cent soixante-dix
  //     sous-contours coûtant bien plus que deux cent soixante-dix petits.
  // L'herbe, elle, gagnait : une seule passe, et des TRAITS, pas des
  // remplissages. On garde donc la pierre à la pierre.
  for (const p of DECOR_R.pierres) {
    pan(ctx, v, p.x0, p.x0 + p.w, p.y0, p.y0 + p.h, z - 0.01, M.pierres[p.t], M.pierreTrait, 0.8);
  }
  // le chaperon : un pan très incliné, qui déborde des deux côtés
  _quad[0][0] = -40; _quad[0][1] = 0.62; _quad[0][2] = z - 0.06;
  _quad[1][0] = 40;  _quad[1][1] = 0.62; _quad[1][2] = z - 0.06;
  _quad[2][0] = 40;  _quad[2][1] = 0.66; _quad[2][2] = z + 0.06;
  _quad[3][0] = -40; _quad[3][1] = 0.66; _quad[3][2] = z + 0.06;
  tracePoly(ctx, v, _quad, M.chaperon, M.trait, 0.8);
}

// LA CLÉ DU CACHE. Le décor ne dépend que de la caméra et des cotes du
// canvas : tant qu'elles ne bougent pas, l'image d'avant fait l'affaire.
// La secousse (une plombée qui tombe) déplace la caméra au hasard à chaque
// image : on ne met alors rien en cache.
export function cleDecor(cam, largeur, hauteur, densite) {
  if (!cam || (cam.secousse || 0) > 1e-3) return null;
  const p = cam.p, t = cam.t;
  return `${p[0].toFixed(4)},${p[1].toFixed(4)},${p[2].toFixed(4)}|` +
         `${t[0].toFixed(4)},${t[1].toFixed(4)},${t[2].toFixed(4)}|` +
         `${(cam.zoom || 1).toFixed(5)}|${largeur}x${hauteur}@${densite}`;
}
