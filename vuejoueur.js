// LA VUE DE VISÉE — la caméra du prototype, reprise à l'identique.
//
// Le jeu raisonne en PIXELS de terrain, origine en haut à gauche. Le
// prototype raisonne en MÈTRES, origine au cercle de lancer, z vers le
// fond. La conversion se fait ici, et ici seulement : aucune coordonnée
// écran ne redescend dans le moteur, aucune coordonnée mètre n'en remonte.
//
// Ce fichier porte aussi `dessinerVisee`, la cible et le cercle du lancer à
// la donnée : les DEUX rendus l'appellent, avec leur propre conversion
// terrain → écran. Un seul dessin, donc un seul endroit à corriger.
import { charteDe } from "./chartes.js";

// ---------- Les valeurs du prototype -------------------------------
// `CAM_VISEE`, `VUE`, `NEAR`, `grossi` : relus un à un dans le source de
// maquette-lancer-donnee.html, section « caméra et projection ».
export const CAM_VISEE = { p: [0.36, 3.8, -3.4], t: [0.01, 0, 8.3] };
export const VUE = { w: 1.65, h: 1.0, cy: 0.46 };
export const ZOOM_VISEE = 1.45;      // la focale pendant la concentration
const NEAR = 0.12;
const G_PX = 9.81;             // la pesanteur du prototype (m/s²)
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// Les lointains sont grossis pour rester lisibles. `z` est la profondeur
// caméra, en mètres.
export const grossi = z => 1 + 1.15 * clamp((z - 2.5) / 8, 0, 1);

// Le squelette du joueur, en mètres, repère du cercle de lancer.
const POSES = {
  accroupi: { footL: [-.17, 0, -.02], footR: [.16, 0, .07], kneeL: [-.21, .42, .2], kneeR: [.2, .4, .28],
    hipL: [-.13, .5, -.1], hipR: [.13, .5, -.08], shL: [-.2, .98, .1], shR: [.2, .98, .13],
    head: [0, 1.13, .2], elbL: [-.27, .7, .14], handL: [-.22, .5, .28], arm: .6 },
  debout: { footL: [-.17, 0, -.05], footR: [.16, 0, .12], kneeL: [-.15, .48, .02], kneeR: [.15, .48, .12],
    hipL: [-.13, .9, 0], hipR: [.13, .9, .02], shL: [-.21, 1.4, .06], shR: [.21, 1.4, .08],
    head: [0, 1.6, .1], elbL: [-.31, 1.16, .06], handL: [-.33, .95, .16], arm: .68 },
};
const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];

// ---------- La caméra ----------------------------------------------
function basisDe(p, t) {
  let f = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
  const n = Math.hypot(f[0], f[1], f[2]) || 1;
  f = f.map(v => v / n);
  let r = [f[2], 0, -f[0]];
  const nr = Math.hypot(r[0], r[1], r[2]) || 1;
  r = r.map(v => v / nr);
  const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  return { p: p.slice(), f, r, u };
}

// La caméra au repos : celle du prototype, sans rien.
export const cameraRepos = () => ({ p: CAM_VISEE.p.slice(), t: CAM_VISEE.t.slice(), zoom: 1, secousse: 0 });

// Où la caméra VEUT être, selon ce qui se passe. Trois cas, comme dans le
// prototype : une boule vole (on la suit), le joueur se concentre (on
// garde sa place, on se tourne vers la cible et la focale zoome), ou rien
// (la vue de visée au repos).
export function cameraVoulue(T, corps, cible) {
  const v = vueMetres(T);
  let vol = null, vmax = 0.6;
  for (const b of corps || []) {
    if (b.dead) continue;
    const sp = Math.hypot(b.vx || 0, b.vy || 0);
    if (sp > vmax) { vmax = sp; vol = b; }
  }
  if (vol) {
    // 2,9 m derrière la boule et 0,3 m sur le côté, à 1,75 m + 0,55 × sa
    // hauteur, jamais sous 1,4 m, en regardant 2,4 m devant elle.
    const b = enMetres(v, T, vol.x, vol.y);
    const h = hauteurDeVol(vol, v, T);
    return { p: [b[0] + 0.3, Math.max(1.4, 1.75 + h * 0.55), b[2] - 2.9],
             t: [b[0], h * 0.4, b[2] + 2.4], zoom: 1, k: 3.4, suit: true };
  }
  if (cible) {
    const c = enMetres(v, T, cible.x, cible.y);
    return { p: CAM_VISEE.p.slice(), t: [c[0], 0, c[2]], zoom: ZOOM_VISEE, k: 3 };
  }
  return { p: CAM_VISEE.p.slice(), t: CAM_VISEE.t.slice(), zoom: 1, k: 4 };
}

// La caméra d'aujourd'hui, lissée vers celle qu'on veut. Même loi que le
// prototype : 1 − exp(−dt × k), avec le k propre à chaque cas.
export function cameraVisee(T, corps, cible, precedent, dt) {
  const w = cameraVoulue(T, corps, cible);
  if (!precedent) return { p: w.p.slice(), t: w.t.slice(), zoom: w.zoom, secousse: 0 };
  const pas = 1 - Math.exp(-(dt || 1 / 60) * w.k);
  const c = { p: precedent.p.slice(), t: precedent.t.slice(),
              zoom: lerp(precedent.zoom || 1, w.zoom, 1 - Math.exp(-(dt || 1 / 60) * 3)),
              secousse: (precedent.secousse || 0) * Math.exp(-(dt || 1 / 60) * 7) };
  for (let i = 0; i < 3; i++) { c.p[i] = lerp(c.p[i], w.p[i], pas); c.t[i] = lerp(c.t[i], w.t[i], pas); }
  return c;
}

// LE RETOUR EN VISÉE, après l'arrivée de la boule. Le lissage exponentiel
// du prototype convient tant que la caméra SUIT quelque chose : la cible
// bouge peu d'une image à l'autre. À l'arrivée, elle saute d'un coup de
// derrière la boule à la vue de visée, et l'exponentielle part alors à sa
// vitesse maximale : c'est la coupure qu'on voit. On fait donc du retour
// un mouvement à part — une courbe d'Hermite qui PART à la vitesse qu'avait
// la caméra (aucune cassure) et arrive à l'arrêt sur la vue de visée.
// `vitesse` : la vitesse qu'a la caméra au départ (m/s) ; `vitesseFin` :
// celle qu'elle doit avoir en arrivant. L'une évite la cassure au début, et
// l'autre à la fin — sans quoi la caméra s'arrête net avant de repartir.
export function retourNeuf(depart, vitesse, arrivee, duree, vitesseFin) {
  return { d: depart, v: vitesse, a: arrivee, D: duree || 1, t: 0,
           vf: vitesseFin || { p: [0, 0, 0], t: [0, 0, 0] },
           zoom: depart.zoom || 1 };
}
export function majRetour(r, dt) {
  const pas = dt || 1 / 60;
  r.t = Math.min(r.D, r.t + pas);
  const u = r.D > 0 ? r.t / r.D : 1, u2 = u * u, u3 = u2 * u;
  // h00 + h01 = 1 : la position est une interpolation, plus les deux tangentes
  const h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const p = [], t = [];
  for (let i = 0; i < 3; i++) {
    p.push(lerp(r.d.p[i], r.a.p[i], h01) + (h10 * r.v.p[i] + h11 * r.vf.p[i]) * r.D);
    t.push(lerp(r.d.t[i], r.a.t[i], h01) + (h10 * r.v.t[i] + h11 * r.vf.t[i]) * r.D);
  }
  // LA FOCALE, elle, ne suit pas la courbe : elle garde la loi du
  // prototype — lerp(zoom, cible, 1 − e^(−3·dt)) — et la garde AUSSI à la
  // sortie, puisque le lissage ordinaire applique la même. Le zoom traverse
  // donc la transition sans s'en apercevoir.
  r.zoom = lerp(r.zoom, r.a.zoom || 1, 1 - Math.exp(-pas * 3));
  return { cam: { p, t, zoom: r.zoom,
                  secousse: (r.d.secousse || 0) * Math.exp(-r.t * 7) },
           fini: r.t >= r.D };
}

// La hauteur d'une boule en vol, en mètres. Le moteur ne porte pas de
// hauteur : on la reconstruit de ce qu'on a.
//
// DEUX VOLS, DEUX FORMULES. Le grand vol, du cercle au point de chute, se
// déduit de la distance déjà parcourue, de ce qu'il reste et de la vitesse
// — une cloche de plusieurs mètres. Le REBOND, lui, part du sol avec sa
// propre vitesse verticale : trois ou quatre centimètres. Les confondre
// faisait dessiner, pendant le rebond d'une plombée, une cloche de quatre
// mètres — et la caméra de vol, qui monte avec la boule, sautait avec elle.
export function hauteurDeVol(b, v, T) {
  const rm = b.r / v.pm;
  if (!(b.air > 0)) return rm;
  const vit = Math.hypot(b.vx || 0, b.vy || 0);
  if (vit <= 0) return rm;
  // LA PARABOLE EXACTE, remontée de la fin. Le corps emporte `vz`, sa
  // vitesse verticale au moment où il touchera le sable (lot 6 ter), et
  // `air`, ce qu'il lui reste à parcourir. À `u` images de la chute, la
  // hauteur vaut donc r + vz·u − g·u²/2 — rien à deviner, et la même
  // formule pour le grand vol comme pour le rebond, qui n'est qu'un petit
  // vol de trois centimètres.
  if (b.vz > 0) {
    const g = (G_PX * v.pm) / 3600;              // pixels par image²
    const u = b.air / vit;                       // images avant la chute
    return Math.max(rm, (b.r + b.vz * u - (g * u * u) / 2) / v.pm);
  }
  // Sans vitesse verticale (la fronde, les corps d'avant le lot 6 ter) :
  // vol total = parcouru + restant ; durée = vol / vitesse, à 60 images/s ;
  // sommet d'une parabole = g·(durée/2)²/2.
  const fait = Math.hypot(b.x - v.x0, b.y - v.y0);
  const total = fait + b.air;
  if (total <= 0) return rm;
  const duree = total / vit / 60;
  const sommet = (G_PX / 8) * duree * duree;     // g/2 × (durée/2)²
  const t = fait / total;                        // 0 au départ, 1 à la chute
  return Math.max(rm, sommet * 4 * t * (1 - t));
}

// ---------- La projection ------------------------------------------
// Les cotes en mètres du terrain, déduites de T une fois pour toutes.
function vueMetres(T) {
  const pm = T.L / T.metres;
  return { pm, y0: T.L - (T.recul || 30), x0: T.W / 2 };
}
const enMetres = (v, T, x, y) => [(x - v.x0) / v.pm, 0, (v.y0 - y) / v.pm];

export function vueDe(T, largeur, hauteur, cam) {
  const C = cam || cameraRepos();
  const m = vueMetres(T);
  const s = C.secousse || 0;
  const p = s > 0 ? [C.p[0] + (Math.random() - 0.5) * s, C.p[1] + (Math.random() - 0.5) * s, C.p[2]] : C.p;
  const F0 = Math.min(largeur * VUE.w, hauteur * VUE.h);
  return {
    B: basisDe(p, C.t), F: F0 * (C.zoom || 1), F0,
    CX: largeur / 2, CY: hauteur * VUE.cy,
    largeur, hauteur, pm: m.pm, y0: m.y0, x0: m.x0, cam: C,
  };
}

// Un point du MONDE (mètres) → l'écran, SANS rien allouer : le résultat est
// écrit dans `_pr`, qu'on lit tout de suite. Le sol en projette neuf cents
// par image ; autant d'objets jetés aussitôt finissent par appeler le
// ramasse-miettes au plus mauvais moment — au milieu d'un vol.
const _pr = { x: 0, y: 0, z: 0, k: 0 };
function projDans(v, X, Y, Z) {
  const B = v.B, dx = X - B.p[0], dy = Y - B.p[1], dz = Z - B.p[2];
  const zc = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
  if (zc < NEAR) return null;
  _pr.x = v.CX + (v.F * (dx * B.r[0] + dy * B.r[1] + dz * B.r[2])) / zc;
  _pr.y = v.CY - (v.F * (dx * B.u[0] + dy * B.u[1] + dz * B.u[2])) / zc;
  _pr.z = zc; _pr.k = v.F / zc / v.pm;   // k : pixels d'écran par pixel de terrain
  return _pr;
}
// La même, qui rend un point à garder.
export function projMonde(v, X, Y, Z) {
  const p = projDans(v, X, Y, Z);
  return p ? { x: p.x, y: p.y, z: p.z, k: p.k } : null;
}
// Un point du TERRAIN (pixels) → l'écran. `h` est une hauteur en mètres.
export function projeter(v, T, x, y, h) {
  return projMonde(v, (x - v.x0) / v.pm, h || 0, (v.y0 - y) / v.pm);
}
// L'INVERSE EXACT : un point de l'écran → le sol du terrain, en pixels.
// C'est par lui que le doigt devient une cible, et par lui seul.
export function deprojeter(v, T, sx, sy) {
  const B = v.B, a = (sx - v.CX) / v.F, b = -(sy - v.CY) / v.F;
  const d = [B.f[0] + B.r[0] * a + B.u[0] * b,
             B.f[1] + B.r[1] * a + B.u[1] * b,
             B.f[2] + B.r[2] * a + B.u[2] * b];
  if (d[1] >= -1e-4) return null;              // au-dessus de l'horizon
  const t = -B.p[1] / d[1];
  return { x: v.x0 + (B.p[0] + d[0] * t) * v.pm, y: v.y0 - (B.p[2] + d[2] * t) * v.pm };
}

// LA LIGNE D'HORIZON, en pixels écran. Le décor s'y accroche : le ciel
// au-dessus, la terre en dessous.
export const horizonDe = v => v.CY + v.F * (v.B.f[1] / Math.hypot(v.B.f[0], v.B.f[2]));

// ---------- Les effets : poussière et secousse ----------------------
// Portés par l'appelant, comme la caméra : rien ici n'est global.
export const effetsNeufs = () => ({ grains: [], secousse: 0 });
export function semerPoussiere(effets, v, T, b, force) {
  if (!effets) return;
  const m = enMetres(v, T, b.x, b.y), f = Math.min(1.6, force);
  const n = Math.round(6 + force * 2.5);
  for (let i = 0; i < n; i++) {
    effets.grains.push({ x: m[0], y: 0.01, z: m[2],
      vx: (Math.random() - 0.5) * 1.2, vy: (0.4 + Math.random()) * f,
      vz: (Math.random() - 0.5) * 1.2, l: 0, L: 0.35 + Math.random() * 0.35,
      s: 0.008 + Math.random() * 0.012 });
  }
}
export function majEffets(effets, dt) {
  if (!effets) return;
  for (const p of effets.grains) {
    p.l += dt; p.vy -= 3 * dt;
    p.x += p.vx * dt; p.y = Math.max(0, p.y + p.vy * dt); p.z += p.vz * dt;
  }
  effets.grains = effets.grains.filter(p => p.l < p.L);
  effets.secousse *= Math.exp(-dt * 7);
}

// ---------- Le dessin ------------------------------------------------
// Deux ardoises réutilisées d'un polygone à l'autre : ici non plus on
// n'alloue rien par image. Elles sont assez larges pour tous les tracés
// du jeu (le plus gros fait 40 sommets).
const _cs = new Float64Array(3 * 256), _out = new Float64Array(3 * 520);
export function tracePoly(ctx, v, pts, fill, stroke, lw, dash, n) {
  ctx.beginPath();
  if (!decoupe(ctx, v, pts, n)) return;
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.setLineDash(dash || []); ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); ctx.setLineDash([]); }
}
// Projette le polygone, le coupe au plan proche et pose le SOUS-CHEMIN
// (sans `beginPath` ni `closePath`). Rend faux s'il ne reste rien.
function decoupe(ctx, v, pts, n) {
  const N = Math.min(n === undefined ? pts.length : n, 256);
  const B = v.B;
  for (let i = 0; i < N; i++) {
    const q = pts[i], dx = q[0] - B.p[0], dy = q[1] - B.p[1], dz = q[2] - B.p[2];
    _cs[i * 3] = dx * B.r[0] + dy * B.r[1] + dz * B.r[2];
    _cs[i * 3 + 1] = dx * B.u[0] + dy * B.u[1] + dz * B.u[2];
    _cs[i * 3 + 2] = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
  }
  let m = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const ax = _cs[i * 3], ay = _cs[i * 3 + 1], az = _cs[i * 3 + 2];
    const bz = _cs[j * 3 + 2], ia = az >= NEAR, ib = bz >= NEAR;
    if (ia) { _out[m * 3] = ax; _out[m * 3 + 1] = ay; _out[m * 3 + 2] = az; m++; }
    if (ia !== ib) {
      const t = (NEAR - az) / (bz - az);
      _out[m * 3] = ax + (_cs[j * 3] - ax) * t;
      _out[m * 3 + 1] = ay + (_cs[j * 3 + 1] - ay) * t;
      _out[m * 3 + 2] = NEAR; m++;
    }
  }
  if (m < 3) return false;
  for (let i = 0; i < m; i++) {
    const x = v.CX + (v.F * _out[i * 3]) / _out[i * 3 + 2];
    const y = v.CY - (v.F * _out[i * 3 + 1]) / _out[i * 3 + 2];
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  return true;
}
// Le cercle au sol : ses trente-six sommets sont les mêmes à chaque appel,
// à un rayon et un centre près — on les garde, et on les remplit sur place.
const _COS36 = new Float64Array(36), _SIN36 = new Float64Array(36);
for (let i = 0; i < 36; i++) { _COS36[i] = Math.cos((i / 36) * TAU); _SIN36[i] = Math.sin((i / 36) * TAU); }
const _ptsCercle = [];
for (let i = 0; i < 36; i++) _ptsCercle.push([0, 0.002, 0]);
function cercleSol(ctx, v, X, Z, r, fill, stroke, lw, dash) {
  for (let i = 0; i < 36; i++) {
    const p = _ptsCercle[i];
    p[0] = X + _COS36[i] * r; p[2] = Z + _SIN36[i] * r;
  }
  tracePoly(ctx, v, _ptsCercle, fill, stroke, lw, dash);
}
function ligneMonde(ctx, v, a, b, w, col, n) {
  ctx.strokeStyle = col; ctx.lineCap = "butt";
  const p0 = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < (n || 14); i++) {
    const t0 = i / (n || 14), t1 = (i + 1) / (n || 14);
    const q0 = projDans(v, lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), lerp(a[2], b[2], t0));
    if (!q0) continue;
    p0.x = q0.x; p0.y = q0.y; p0.z = q0.z;
    const p1 = projDans(v, lerp(a[0], b[0], t1), lerp(a[1], b[1], t1), lerp(a[2], b[2], t1));
    if (!p1) continue;
    ctx.lineWidth = Math.max(0.8, (v.F * w) / ((p0.z + p1.z) / 2));
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
}

// Les cailloux du sol : tirés une fois, à graine fixe, comme le prototype.
let cailloux = null;
function lesCailloux(T) {
  if (cailloux) return cailloux;
  let g = 11;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const demi = T.W / (2 * (T.L / T.metres)), fond = T.metres - (T.recul || 30) / (T.L / T.metres);
  cailloux = [];
  for (let i = 0; i < 900; i++) {
    cailloux.push({ x: (r() * 2 - 1) * (demi - 0.03), z: -1.1 + r() * (fond + 1.0),
      s: 0.006 + r() * 0.014, c: ["#c4ae82", "#e8d9b4", "#b8a276", "#cdb98f"][i % 4] });
  }
  return cailloux;
}

const _terrain = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
const _ombreJ = [];
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * TAU;
  _ombreJ.push([Math.cos(a) * 0.38, 0.003, Math.sin(a) * 0.3 + 0.08]);
}
function dessinerTerrain(ctx, v, T, C, traces) {
  const demi = T.W / (2 * v.pm), z0 = -(T.recul || 30) / v.pm, z1 = T.metres - (T.recul || 30) / v.pm;
  _terrain[0][0] = -demi; _terrain[0][2] = z0; _terrain[1][0] = demi; _terrain[1][2] = z0;
  _terrain[2][0] = demi; _terrain[2][2] = z1; _terrain[3][0] = -demi; _terrain[3][2] = z1;
  tracePoly(ctx, v, _terrain, C.sable);
  for (const c of lesCailloux(T)) {
    const s = projDans(v, c.x, 0, c.z);
    if (!s) continue;
    const r = (v.F * c.s) / s.z;
    if (r < 0.35) continue;
    ctx.fillStyle = c.c; ctx.fillRect(s.x - r, s.y - r * 0.5, r * 2, r);
  }
  const a = { x: 0, y: 0, z: 0 };
  for (const t of traces || []) {
    if (t.k === "trou") {
      cercleSol(ctx, v, t.x, t.z, t.r * 1.5, "rgba(232,219,186,.55)");
      cercleSol(ctx, v, t.x, t.z, t.r, "rgba(150,124,84,.42)");
    } else if (t.pts && t.pts.length > 1) {
      ctx.lineCap = "round";
      for (let i = 1; i < t.pts.length; i++) {
        const a0 = projDans(v, t.pts[i - 1][0], 0, t.pts[i - 1][1]);
        if (!a0) continue;
        a.x = a0.x; a.y = a0.y; a.z = a0.z;
        const b = projDans(v, t.pts[i][0], 0, t.pts[i][1]);
        if (!b) continue;
        ctx.lineWidth = Math.max(0.6, (v.F * 0.03) / a.z);
        ctx.strokeStyle = "rgba(158,132,92,.32)";
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  const L = C.lignes;
  ligneMonde(ctx, v, [-demi, 0.002, z0], [-demi, 0.002, z1], 0.03, L, 30);
  ligneMonde(ctx, v, [demi, 0.002, z0], [demi, 0.002, z1], 0.03, L, 30);
  ligneMonde(ctx, v, [-demi, 0.002, z1], [demi, 0.002, z1], 0.03, L, 8);
  cercleSol(ctx, v, 0, 0, 0.27, "rgba(206,182,140,.5)", L, 2.5);
}

function ombreBoule(ctx, v, T, b, rm) {
  const m = enMetres(v, T, b.x, b.y);
  const h = hauteurDeVol(b, v, T);
  const s = projMonde(v, m[0], 0, m[2]);
  if (!s) return;
  const g = grossi(s.z), r = rm * g * (1 + Math.max(0, h - rm) * 0.5);
  const a = projMonde(v, m[0] - r, 0, m[2]), c = projMonde(v, m[0] + r, 0, m[2]);
  const d = projMonde(v, m[0], 0, m[2] - r), e = projMonde(v, m[0], 0, m[2] + r);
  if (!a || !c || !d || !e) return;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, Math.max(1, (Math.abs(c.x - a.x) / 2) * 1.15),
              Math.max(0.6, (Math.abs(e.y - d.y) / 2) * 1.15), 0, 0, TAU);
  ctx.fillStyle = `rgba(92,70,40,${clamp(0.38 - Math.max(0, h - rm) * 0.12, 0.1, 0.38).toFixed(3)})`;
  ctx.fill();
}

function dessinerBoule(ctx, v, T, b, couleurs) {
  const m = enMetres(v, T, b.x, b.y);
  const coch = b.kind === "coch";
  const rm = b.r / v.pm;                       // rayon en mètres
  const h = hauteurDeVol(b, v, T);
  const s = projMonde(v, m[0], h, m[2]);
  if (!s) return;
  const rr = Math.max(coch ? 2.6 : 3.2, (v.F * rm) / s.z * grossi(s.z));
  ctx.save();
  if (b.dead) ctx.globalAlpha = 0.45;
  if (coch) {
    // de loin, un halo crème : sans lui on perd le cochonnet au fond
    if (rr < 7) {
      ctx.beginPath(); ctx.arc(s.x, s.y, rr + 5, 0, TAU);
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(247,241,227,.8)"; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, TAU);
    ctx.fillStyle = "#f6c324"; ctx.fill();
    ctx.lineWidth = Math.max(1, rr * 0.18); ctx.strokeStyle = "#8a6b2a"; ctx.stroke();
  } else {
    const gr = ctx.createRadialGradient(s.x - rr * 0.35, s.y - rr * 0.4, rr * 0.08, s.x, s.y, rr);
    gr.addColorStop(0, "#f4f7f9"); gr.addColorStop(0.45, "#a7b1ba"); gr.addColorStop(1, "#58626c");
    ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, TAU);
    ctx.fillStyle = b.dead ? "#9a9a9a" : gr; ctx.fill();
    ctx.lineWidth = Math.max(1, rr * 0.1); ctx.strokeStyle = "#3a434c"; ctx.stroke();
    const t = couleurs && couleurs[b.team];
    if (t) {
      ctx.beginPath(); ctx.arc(s.x, s.y - rr * 0.1, rr * 0.38, 0, TAU);
      ctx.fillStyle = t; ctx.fill();
      ctx.lineWidth = Math.max(0.7, rr * 0.08); ctx.strokeStyle = "#4a2f16"; ctx.stroke();
    }
  }
  ctx.restore();
}

function membre(ctx, v, a, b, w, col, trait) {
  if (!a || !b) return;
  const lw = (v.F * w) / ((a.z + b.z) / 2);
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.lineWidth = lw + 3.4; ctx.strokeStyle = trait; ctx.stroke();
  ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke();
}

// Le villageois du jeu, placé dans la caméra du prototype : de dos, dans
// le cercle. Il garde ce qui l'identifie — couvre-chef, foulard d'équipe,
// numéro dans le dos.
function dessinerJoueur(ctx, v, fig, couleurs, C, pose) {
  const P = POSES[pose.stance] || POSES.accroupi;
  const h = pose.heading || 0;
  const J = k => { const q = rotY(P[k], h); return projMonde(v, q[0], q[1], q[2]); };
  const W = q => { const r = rotY(q, h); return projMonde(v, r[0], r[1], r[2]); };
  // le joueur s'efface quand la caméra lui passe dessus (pendant le vol)
  const tete = projMonde(v, 0, 0.6, 0);
  const fondu = tete ? clamp((tete.z - 1.5) / 1.2, 0, 1) : 0;
  if (fondu < 0.03) return;
  ctx.save(); ctx.globalAlpha = fondu;
  const NUIT = C.trait;
  tracePoly(ctx, v, _ombreJ, "rgba(92,70,40,.22)");
  const PANT = "#5d7186", PEAU = "#e5b58f";
  const teinte = (couleurs && couleurs[fig && fig.team]) || "#1a6e9c";
  const f = {};
  for (const k of ["footL", "footR", "kneeL", "kneeR", "hipL", "hipR", "shL", "shR", "head", "elbL", "handL"]) f[k] = J(k);
  for (const s of ["L", "R"]) {
    membre(ctx, v, f["hip" + s], f["knee" + s], 0.14, PANT, NUIT);
    membre(ctx, v, f["knee" + s], f["foot" + s], 0.12, PANT, NUIT);
    const ft = f["foot" + s];
    if (ft) {
      ctx.beginPath(); ctx.ellipse(ft.x, ft.y, (v.F * 0.07) / ft.z, (v.F * 0.04) / ft.z, 0, 0, TAU);
      ctx.fillStyle = "#3d3129"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = NUIT; ctx.stroke();
    }
  }
  membre(ctx, v, f.shL, f.elbL, 0.085, PEAU, NUIT);
  membre(ctx, v, f.elbL, f.handL, 0.08, PEAU, NUIT);
  if (f.shL && f.shR && f.hipR && f.hipL) {
    ctx.beginPath();
    ctx.moveTo(f.shL.x, f.shL.y); ctx.lineTo(f.shR.x, f.shR.y);
    ctx.lineTo(f.hipR.x, f.hipR.y); ctx.lineTo(f.hipL.x, f.hipL.y); ctx.closePath();
    ctx.lineJoin = "round"; ctx.fillStyle = teinte; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = NUIT; ctx.stroke();
    // le numéro dans le dos, sur sa plaque crème
    const c = [0, lerp(P.shL[1], P.hipL[1], 0.42), lerp(P.shL[2], P.hipL[2], 0.42) - 0.03];
    const q = [[-0.07, 0.08], [0.07, 0.08], [0.07, -0.07], [-0.07, -0.07]].map(([dx, dy]) => W([c[0] + dx, c[1] + dy, c[2]]));
    if (q.every(Boolean)) {
      ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = C.emailFond; ctx.fill(); ctx.lineWidth = 1.4; ctx.stroke();
      // Le chiffre du dos est le POSTE LE PLUS CHER de toute l'image : à
      // taille flottante, le navigateur regrave le glyphe à chaque image
      // (5 ms en moyenne, 59 ms la première fois, processeur ralenti ×4).
      // Arrondi au pixel, il est gravé une fois puis relu dans le cache —
      // et personne ne voit le demi-pixel de différence.
      const m = W(c), fs = Math.round(Math.abs(q[0].y - q[3].y) * 0.95);
      if (m && fs > 5) {
        ctx.fillStyle = NUIT; ctx.font = `${fs}px ${C.titre}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String((fig && fig.num) ?? ""), m.x, m.y + fs * 0.06);
      }
    }
  }
  if (f.head) {
    const r = (v.F * 0.105) / f.head.z;
    ctx.beginPath(); ctx.arc(f.head.x, f.head.y, r, 0, TAU); ctx.fillStyle = PEAU; ctx.fill();
    // le couvre-chef, à plat sur la tête vue de dos
    ctx.save(); ctx.clip();
    ctx.fillStyle = fig && fig.chef === "paille" ? "#ecd9a0" : fig && fig.chef === "casquette" ? "#2d4a68" : NUIT;
    ctx.beginPath(); ctx.ellipse(f.head.x, f.head.y - r * 0.35, r * (fig && fig.chef === "paille" ? 1.25 : 1.05), r * 0.95, 0, 0, TAU);
    ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(f.head.x, f.head.y, r, 0, TAU);
    ctx.lineWidth = 2.4; ctx.strokeStyle = NUIT; ctx.stroke();
  }
  // le bras qui lance
  const sh = P.shR, a = pose.alpha || 0, L = P.arm;
  const el = [sh[0] + 0.03, sh[1] - L * 0.5 * Math.cos(a) - 0.03 * Math.sin(a), sh[2] + L * 0.5 * Math.sin(a) - 0.03 * Math.cos(a)];
  const hd = [sh[0], sh[1] - L * Math.cos(a), sh[2] + L * Math.sin(a)];
  membre(ctx, v, f.shR, W(el), 0.09, PEAU, NUIT);
  membre(ctx, v, W(el), W(hd), 0.085, PEAU, NUIT);
  if (pose.tientLaBoule) {
    const q = rotY(hd, h), s = projMonde(v, q[0], q[1], q[2]);
    if (s) {
      const rr = Math.max(3.2, (v.F * 0.045) / s.z * grossi(s.z));
      const gr = ctx.createRadialGradient(s.x - rr * 0.35, s.y - rr * 0.4, rr * 0.08, s.x, s.y, rr);
      gr.addColorStop(0, "#f4f7f9"); gr.addColorStop(0.45, "#a7b1ba"); gr.addColorStop(1, "#58626c");
      ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, TAU); ctx.fillStyle = gr; ctx.fill();
      ctx.lineWidth = Math.max(1, rr * 0.1); ctx.strokeStyle = "#3a434c"; ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- LES TROIS COUCHES (lot 7) ------------------------------
// Une seule caméra, trois canvas superposés :
//   1. DERRIÈRE — le décor enrichi (`decor.js`), en cache tant que la
//      caméra ne bouge pas ;
//   2. AU MILIEU — le sol, ses traces, les lignes, la visée, les boules et
//      leurs ombres. C'est cette couche que la couche 3D remplacera ;
//   3. DEVANT — la poussière, puis Marius.
// Chacune prend le même `opts.cam` et en tire la même `vueDe` : la
// superposition tombe au pixel.

// LA VUE SE CALCULE UNE SEULE FOIS PAR IMAGE, et les trois couches la
// reçoivent. Ce n'est pas une économie : `vueDe` tire la SECOUSSE au
// hasard (une plombée qui tombe fait trembler l'image). Trois appels
// donneraient trois tremblements différents, et les trois couches se
// décolleraient l'une de l'autre à chaque image de secousse.
export const vuePartagee = (T, opts) => vueDe(T, opts.largeur, opts.hauteur, opts.cam);

// Ce que les trois couches font en commun : poser le contexte à la densité
// de l'écran, et effacer.
function ouvrirCouche(ctx, opts) {
  const d = opts.densite || 1;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, opts.largeur, opts.hauteur);
}
const mesureur = opts => {
  const M = opts.mesure && opts.mesure.actif ? opts.mesure : null;
  return [() => (M ? M.debutPart() : 0), (nom, t) => { if (M) M.part(nom, t); }];
};

// COUCHE 1 — le décor. `dessiner` vient de `decor.js` : vuejoueur.js ne
// connaît pas le paysage, il ne lui prête que la caméra.
export function dessinerCoucheDecor(ctx, v, opts, dessiner) {
  const [top, part] = mesureur(opts);
  const tp = top();
  ouvrirCouche(ctx, opts);
  dessiner(ctx, v, opts.largeur, opts.hauteur, opts.mesure);
  part("décor peint", tp);
}

// COUCHE 2 — le sol et les boules. (Remplacée par la couche 3D au lot 7,
// livraison 4 : d'ici là, c'est le dessin 2D d'avant.)
export function dessinerCoucheSol(ctx, v, st, corps, aim, T, opts) {
  const { charte, couleurs } = opts;
  const [top, part] = mesureur(opts);
  let tp = top();
  const C = charteDe(charte);
  ouvrirCouche(ctx, opts);

  dessinerTerrain(ctx, v, T, C, opts.traces);
  part("sol", tp); tp = top();

  // la visée se pose sur le sable, sous les boules
  if (aim && aim.donnee && aim.donnee.cible) {
    const s = projeter(v, T, aim.donnee.cible.x, aim.donnee.cible.y);
    dessinerVisee(ctx, aim.donnee, charte, (x, y) => projeter(v, T, x, y),
      s ? grossi(s.z) : 1, v.pm,
      (x, y, h, cote) => projeter(v, T, x + (cote || 0) * v.pm, y, h));
  }
  part("visée", tp); tp = top();

  // les corps, du plus loin au plus près
  const tries = (corps || []).slice().sort((a, b) => a.y - b.y);
  for (const b of tries) {
    if (b.dead && b.y > T.L) continue;
    ombreBoule(ctx, v, T, b, b.r / v.pm);
    dessinerBoule(ctx, v, T, b, couleurs);
  }
  part("boules", tp);
}

// COUCHE 3 — la poussière, puis Marius. Devant tout, sous l'interface.
export function dessinerCoucheDevant(ctx, v, opts) {
  const { charte, figures, couleurs } = opts;
  const [top, part] = mesureur(opts);
  let tp = top();
  const C = charteDe(charte);
  ouvrirCouche(ctx, opts);

  if (opts.effets) {
    for (const p of opts.effets.grains) {
      const s = projMonde(v, p.x, p.y, p.z);
      if (!s) continue;
      const r = Math.max(0.6, (v.F * p.s) / s.z);
      ctx.globalAlpha = Math.max(0, 1 - p.l / p.L) * 0.55;
      ctx.fillStyle = "#cbb68c";
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  part("poussière", tp); tp = top();

  if (figures && figures.lanceur) {
    dessinerJoueur(ctx, v, figures.lanceur, couleurs, C, {
      stance: opts.mode === "tir" ? "debout" : "accroupi",
      heading: opts.heading || 0,
      alpha: opts.alpha || 0,
      tientLaBoule: !!opts.tientLaBoule,
    });
  }
  part("joueur", tp);
}

// ---------- La visée à la donnée ------------------------------------
// `d` décrit la visée EN COORDONNÉES TERRAIN : la cible, les deux demi-axes
// du cercle de précision, la direction du lancer et l'état du cercle.
// `versEcran(x, y)` rend { x, y, k } : la conversion propre à chaque rendu.
const RAYON_CIBLE = 0.09;    // mètres, comme le prototype

function polygoneTerrain(ctx, versEcran, pts) {
  ctx.beginPath();
  let premier = true;
  for (const q of pts) {
    const p = versEcran(q[0], q[1]);
    if (!p) continue;
    premier ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    premier = false;
  }
  if (premier) return false;
  ctx.closePath();
  return true;
}

// `enHauteur(x, y, h)` : la même conversion, mais pour un point élevé de
// `h` mètres. La vue joueur la fournit — le piquet et son fanion y sont
// alors de vrais objets du monde, hauts de 0,45 m, comme dans le
// prototype.
export function dessinerVisee(ctx, d, charte, versEcran, grossir, pm, enHauteur) {
  if (!d || !d.cible) return;
  const C = charteDe(charte), D = C.donnee, cib = d.cible;
  const c = versEcran(cib.x, cib.y);
  if (!c) return;
  const k = c.k == null ? 1 : c.k;
  const G = grossir || 1;
  const rayon = RAYON_CIBLE * (pm || d.pm || 275) * G;
  ctx.save();

  // LE CERCLE DE PRÉCISION, grand axe le long du lancer. Il n'existe que le
  // doigt posé : c'est la main du joueur qu'il montre, pas la cible.
  if (d.drag && d.lat > 0) {
    const e = D[d.etat] || D.libre;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const sp = Math.sin(a) * d.prof * G, sl = Math.cos(a) * d.lat * G;
      pts.push([cib.x + d.ux * sp + d.uy * sl, cib.y + d.uy * sp - d.ux * sl]);
    }
    if (polygoneTerrain(ctx, versEcran, pts)) {
      ctx.fillStyle = e.fond; ctx.fill();
      ctx.setLineDash(e.tirets); ctx.lineWidth = e.ep; ctx.strokeStyle = e.trait; ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // L'ANNEAU POINTILLÉ de la cible
  const anneau = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU;
    anneau.push([cib.x + Math.cos(a) * rayon, cib.y + Math.sin(a) * rayon]);
  }
  if (polygoneTerrain(ctx, versEcran, anneau)) {
    ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = D.anneau; ctx.stroke();
    ctx.setLineDash([]);
  }

  // LE PIQUET ET SON FANION, dessinés en dernier : ils doivent se voir
  // au-dessus du doigt, c'est tout l'intérêt de poser la cible plus haut.
  // (Pas de fil vers le doigt : écart décidé par Flavio le 15 décembre.)
  ctx.lineWidth = 2; ctx.strokeStyle = D.piquet;
  if (enHauteur) {
    // de vrais objets du monde : 0,45 m de haut, fanion à 0,38 m et
    // 0,16 m sur le côté, comme le prototype
    const haut = enHauteur(cib.x, cib.y, 0.45);
    const bout = enHauteur(cib.x, cib.y, 0.38, 0.16);
    if (haut && bout) {
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(haut.x, haut.y); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(haut.x, haut.y);
      ctx.lineTo(bout.x, bout.y);
      ctx.lineTo(haut.x, haut.y + (bout.x - haut.x) * 0.8 + 2);
      ctx.closePath();
      ctx.fillStyle = D.fanion; ctx.fill();
      ctx.lineWidth = 1.5; ctx.stroke();
    }
  } else {
    const h = 26 * k * G, l = 9 * k * G;
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - h); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - h);
    ctx.lineTo(c.x + l, c.y - h + l * 0.55);
    ctx.lineTo(c.x, c.y - h + l * 0.9);
    ctx.closePath();
    ctx.fillStyle = D.fanion; ctx.fill();
    ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}
