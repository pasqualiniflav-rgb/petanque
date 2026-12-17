// Pétanque — couche 3D de l'écran de jeu (référence pour le lot 7 : sol peint de la planche M2, boules de la planche N3).
//
// L'écran se compose de trois couches, vues par la MÊME caméra que le prototype (cam.p, cam.t, F0, CY, zoom) :
//   1. derrière : le décor enrichi de F, en canvas 2D (ciel, collines, lavande, cyprès, oliviers, muret) ;
//   2. au milieu : CE fichier, en WebGL (Three.js) : le sol peint, l'aire de jeu et ses lignes en pointillé crème,
//      les boules (couleur de l'équipe dans un acier qui reflète le ciel et le sable), le cochonnet et son anneau, les ombres sous les boules, l'ombre du
//      platane hors champ, la cible (fanion, anneau crème, cercle de précision), les trous et les sillons ;
//   3. devant : Marius en F, en canvas 2D (et le médaillon, les plaques, les boutons en HTML).
// Le sol 3D s'arrête au pied du muret (z = 16,72 m) : le muret reste celui du décor F.
//
// Repère : celui du prototype (x à droite, y en haut, z vers le cochonnet, mètres). Attention : une caméra Three.js
// qui regarde vers +z montre +x à GAUCHE. L'image WebGL doit donc être retournée horizontalement (par exemple
// `transform: scaleX(-1)` sur son canvas) pour tomber pile sur les couches 2D. C'est ainsi que la planche M2 a été faite.
//
// Projection : la règle du prototype, F0 = focale en pixels, centre optique en (VW/2, CY) ; voir cadrer().
// Le rendu des planches : window.rendre(etat) avec un état tiré du prototype (voir etats-m2.json).
import * as THREE from 'three';
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const rand = (a, b) => a + Math.random() * (b - a);
let graine = 11;
const prng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const prand = (a, b) => a + prng() * (b - a);
const rotY = (p, h) => [p[0] * Math.cos(h) + p[2] * Math.sin(h), p[1], -p[0] * Math.sin(h) + p[2] * Math.cos(h)];

const NUIT = '#1d3a4f', PASTIS = '#f6c324', CIEL = '#4db6e8', ROUGE = '#e2573a';


const TER = { x: 2, z0: -1.2, z1: 13.8 };
const PH = { R: { b: 0.045, c: 0.02 } };

// ============================================================ rendu
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
const DPR = 2;
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1500);
const camVisee = new THREE.PerspectiveCamera(40, 1, 0.05, 1500); // la vue de visée au repos : la cible s'y calcule toujours

// ---------- textures peintes une fois
function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texDe(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// L'aire de jeu : un peu plus lisse, avec ses lignes en pointillé crème et le cercle de lancer.
function aireDeJeu() {
  const PX = 128, W = 4 * PX + 64, H = 15 * PX + 64, M = 32;
  const [c, g] = toile(W, H);
  graine = 9;
  const fond = g.createLinearGradient(0, 0, W, 0);
  g.fillStyle = 'rgba(246,234,208,.22)'; g.fillRect(M - 10, M - 10, W - 2 * M + 20, H - 2 * M + 20);
  for (let i = 0; i < 1600; i++) { // ratissé : de longs traits très pâles dans l'axe du jeu
    const x = M + prng() * (W - 2 * M), y = M + prng() * (H - 2 * M), L = prand(20, 90);
    g.strokeStyle = prng() < 0.5 ? 'rgba(255,246,226,.16)' : 'rgba(140,112,78,.08)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + prand(-2, 2), y + L); g.stroke();
  }
  g.lineCap = 'round'; g.setLineDash([0.1, 14]);
  g.strokeStyle = 'rgba(140,108,66,.30)'; g.lineWidth = 12; g.strokeRect(M, M + 1.5, W - 2 * M, H - 2 * M); // un liseré d'ombre sous les points
  g.strokeStyle = 'rgba(253,249,238,1)'; g.lineWidth = 9; g.strokeRect(M, M, W - 2 * M, H - 2 * M);
  const yC = M + (0 - TER.z0) * PX; // le cercle, à z = 0
  g.setLineDash([0.1, 12]);
  g.strokeStyle = 'rgba(140,108,66,.30)'; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, yC + 1.5, 0.25 * PX, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(253,249,238,1)'; g.lineWidth = 7.5; g.beginPath(); g.arc(W / 2, yC, 0.25 * PX, 0, TAU); g.stroke();
  const t = texDe(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { tex: t, w: W / PX, h: H / PX };
}

function cielDome() {
  const geo = new THREE.SphereGeometry(900, 48, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { haut: { value: new THREE.Color('#5fb4e3') }, milieu: { value: new THREE.Color('#a9d8ee') }, bas: { value: new THREE.Color('#f3ead8') } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 haut; uniform vec3 milieu; uniform vec3 bas; varying vec3 vp;
      void main(){ float h = vp.y; vec3 c = h < 0.0 ? bas : (h < 0.12 ? mix(bas, milieu, h/0.12) : mix(milieu, haut, clamp((h-0.12)/0.55,0.0,1.0)));
      gl_FragColor = vec4(c,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
  });
  return new THREE.Mesh(geo, mat);
}

function tacheTex(r0 = 'rgba(70,48,24,.5)') {
  const [c, g] = toile(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, r0); gr.addColorStop(0.55, r0.replace(/[\d.]+\)$/, '0.22)')); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function striesTex() {
  const [c, g] = toile(256, 256);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#3a3a3a';
  for (const v of [0.3, 0.36, 0.64, 0.7]) g.fillRect(0, v * 256 - 1.5, 256, 3); // deux paires de stries
  const t = new THREE.CanvasTexture(c); return t;
}


const soleilDir = new THREE.Vector3(-7, 9, -2).normalize();

const hemi = new THREE.HemisphereLight('#e9eef0', '#d9c39a', 1.15); scene.add(hemi);
const soleil = new THREE.DirectionalLight('#fff0d4', 2.1);
soleil.position.copy(soleilDir).multiplyScalar(40).add(new THREE.Vector3(0, 0, 6));
soleil.target.position.set(0, 0, 6); scene.add(soleil.target);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.02; soleil.shadow.radius = 14; soleil.shadow.blurSamples = 12;
scene.add(soleil);

// le reflet des boules : un ciel et un sol flous, calculés une fois
function environnement() {
  const env = new THREE.Scene();
  const dome = cielDome(); dome.scale.setScalar(0.05); env.add(dome);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: '#cdb790' }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -2; env.add(sol);
  const astre = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.8) }));
  astre.position.copy(soleilDir).multiplyScalar(30); env.add(astre);
  const pm = new THREE.PMREMGenerator(renderer);
  return pm.fromScene(env, 0.02).texture;
}
scene.environment = environnement();
scene.environmentIntensity = 0.55;


// ============================================================ couche 3D de la planche M : le sol, les boules, la cible
// Mêmes coordonnées que le prototype (x à droite, z vers le cochonnet). Three.js montre +x à gauche : l'image est
// retournée horizontalement à l'assemblage.
function solPeint(N, M) { // sol peint : grandes taches douces, peu de cailloux, quelques traits fins comme dans F
  const [c, g] = toile(N, N), [cb, gb] = toile(N, N); graine = 505; const px = N / M;
  g.fillStyle = '#ECD6A8'; g.fillRect(0, 0, N, N); gb.fillStyle = '#808080'; gb.fillRect(0, 0, N, N);
  const partout = fn => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) fn(dx, dy); };
  g.filter = 'blur(22px)';
  const taches = ['rgba(222,192,140,.30)', 'rgba(249,236,208,.36)', 'rgba(214,182,128,.22)'];
  for (let i = 0; i < 150; i++) { const x = prng() * N, y = prng() * N, rx = prand(0.25, 0.7) * px, ry = rx * prand(0.45, 0.9), a = prng() * Math.PI, t = taches[(prng() * 3) | 0];
    partout((dx, dy) => { g.fillStyle = t; g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, TAU); g.fill(); }); }
  g.filter = 'none';
  for (let i = 0; i < 9000; i++) { const x = prng() * N, y = prng() * N; g.globalAlpha = prand(0.35, 0.7); g.fillStyle = prng() < 0.5 ? '#E3CA9A' : '#F3E4C3'; g.fillRect(x, y, 2, 2); }
  g.globalAlpha = 1;
  const cail = ['#DCC394', '#F4E7C9', '#CFB487', '#E8D6B0'];
  for (let i = 0; i < 1500; i++) {
    const x = prng() * N, y = prng() * N, r = prand(0.009, 0.026) * px, a = prng() * Math.PI, e = prand(0.55, 0.9), col = cail[(prng() * 4) | 0], trait = prng() < 0.05;
    partout((dx, dy) => { const X = x + dx, Y = y + dy; if (X < -10 || Y < -10 || X > N + 10 || Y > N + 10) return;
      g.fillStyle = 'rgba(120,88,52,.13)'; g.beginPath(); g.ellipse(X + r * 0.3, Y + r * 0.4, r, r * e, a, 0, TAU); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(X, Y, r, r * e, a, 0, TAU); g.fill();
      if (trait) { g.strokeStyle = 'rgba(47,62,78,.30)'; g.lineWidth = 1.2; g.stroke(); }
      gb.fillStyle = '#b8b8b8'; gb.beginPath(); gb.ellipse(X, Y, r, r * e, a, 0, TAU); gb.fill(); });
  }
  return { map: texDe(c), bump: texDe(cb, false), M, bumpScale: 0.5 };
}
function grandesTaches() { // une seule image pour toute la place : la répétition du carreau ne se voit plus
  const [c, g] = toile(1024, 512); graine = 77;
  g.filter = 'blur(30px)';
  for (let i = 0; i < 70; i++) { const x = prng() * 1024, y = prng() * 512, r = prand(30, 110);
    g.fillStyle = prng() < 0.5 ? 'rgba(196,158,104,.20)' : 'rgba(255,244,218,.24)'; g.beginPath(); g.ellipse(x, y, r, r * prand(0.4, 0.8), prng() * 3, 0, TAU); g.fill(); }
  g.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const placeL = 16.72 + 20; // du z = -20 au pied du muret (face avant à 16,72 m)
function placeDe(S) {
  S.map.repeat.set(220 / S.M, placeL / S.M); S.bump.repeat.copy(S.map.repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(220, placeL), new THREE.MeshStandardMaterial({ map: S.map, bumpMap: S.bump, bumpScale: S.bumpScale, roughness: 1, metalness: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -20 + placeL / 2); m.receiveShadow = true; scene.add(m); return m;
}
const sol = placeDe(solPeint(1024, 6));
scene.fog = new THREE.Fog('#f1e4c6', 9, 46); // brume légère vers le muret
const taches = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({ map: grandesTaches(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
taches.rotation.x = -Math.PI / 2; taches.position.set(0, 0.0005, 0); taches.receiveShadow = true; taches.renderOrder = 1; scene.add(taches);
const AJ = aireDeJeu();
const aire = new THREE.Mesh(new THREE.PlaneGeometry(AJ.w, AJ.h),
  new THREE.MeshStandardMaterial({ map: AJ.tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
aire.rotation.x = -Math.PI / 2; aire.position.set(0, 0.001, (TER.z0 + TER.z1) / 2); aire.receiveShadow = true; scene.add(aire);

// le platane hors champ, à gauche : seule son ombre compte (calque 1, vu par l'ombre, pas par la caméra)
const platane = new THREE.Group();
const fm = new THREE.MeshStandardMaterial({ color: '#5d7a45', roughness: 1 });
const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 5, 8), fm); fut.position.y = 2.5; platane.add(fut);
graine = 55;
for (let j = 0; j < 16; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(prand(0.45, 0.85), 1), fm); m.position.set(prand(-2.2, 2.2), prand(4.8, 6.4), prand(-2.4, 2.4)); platane.add(m); }
platane.traverse(o => { o.castShadow = true; o.layers.set(1); });
platane.position.set(-8.4, 0, 7.2); scene.add(platane);
soleil.shadow.camera.layers.enable(1);
renderer.shadowMap.type = THREE.VSMShadowMap;
hemi.intensity = 1.0; hemi.color.set('#fbf1dc'); hemi.groundColor.set('#e8c896'); soleil.intensity = 2.0; soleil.color.set('#ffe8c2');
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.18; scene.environmentIntensity = 0.35;
soleil.shadow.radius = 14; soleil.shadow.blurSamples = 12; soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.02;

// boules
const striage = striesTex();
const matBoule = new THREE.MeshStandardMaterial({ color: '#c3c7cd', metalness: 1, roughness: 0.26, bumpMap: striage, bumpScale: 0.6, envMapIntensity: 1.4 });
// l'équipe se lit à la teinte du métal (acier bleui, acier cuivré) et au liseré
const matEq = { ciel: new THREE.MeshStandardMaterial({ color: '#8fc0e2', metalness: 0.9, roughness: 0.24, bumpMap: striage, bumpScale: 0.6, envMapIntensity: 1.3 }),
  rouge: new THREE.MeshStandardMaterial({ color: '#e7a089', metalness: 0.9, roughness: 0.24, bumpMap: striage, bumpScale: 0.6, envMapIntensity: 1.3 }) };
const matLis = { ciel: new THREE.MeshStandardMaterial({ color: CIEL, roughness: 0.4 }), rouge: new THREE.MeshStandardMaterial({ color: ROUGE, roughness: 0.4 }) };
const matCoch = new THREE.MeshStandardMaterial({ color: '#f3b62a', roughness: 0.55 });
const matMorte = new THREE.MeshStandardMaterial({ color: '#8d8f93', metalness: 0.6, roughness: 0.6 });

// ---------- les boules « réalistes dans la direction F » : acier dessiné (matcap peint), trait bleu nuit, stries
// Retenu (16 décembre, planche N3) : 'M55', le mélange de A (acier chromé) et C (couleur F), horizon adouci.
// Les autres matières (A, B, C, M35, M75) restent possibles pour comparer.
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SUN = (() => { const v = [-0.45, 0.62, 0.64], n = Math.hypot(...v); return v.map(x => x / n); })();
function envAcier(ry) { // ce que reflète l'acier : le ciel en haut, le sable en bas, et entre les deux un horizon très doux
  const ciel = mixc(hex('#eef4f1'), hex('#7fbde2'), sst(0.0, 0.85, Math.max(0, ry)));
  const sable = mixc(hex('#ead1a4'), hex('#a48660'), sst(0.0, -0.9, Math.min(0, ry)));
  const col = mixc(sable, ciel, sst(-0.09, 0.09, ry));
  const q = ry / 0.06, h = 0.10 * Math.exp(-q * q); // à peine plus sombre sur l'horizon
  return mixc(col, hex('#8d989d'), h);
}
function matcapTex(kind, team) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  const teinte = kind === 'B' ? (team === 'rouge' ? [1.10, 0.90, 0.84] : [0.86, 0.96, 1.10]) : [1, 1, 1];
  const base = (kind === 'C' || kind[0] === 'M') ? hex(team === 'rouge' ? '#E2573A' : team === 'coch' ? '#F6C324' : '#4DB6E8') : null;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (x + 0.5) / (N / 2) - 1, ny = 1 - (y + 0.5) / (N / 2), d2 = nx * nx + ny * ny, k = 4 * (y * N + x);
    const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, d2)));
    const r = [2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1];
    const rs = Math.max(0, r[0] * SUN[0] + r[1] * SUN[1] + r[2] * SUN[2]);
    let col;
    if (kind[0] === 'M' && team !== 'coch') { // mélange de A et C : la couleur de l'équipe dans un acier qui reflète le ciel et le sable
      const m = +kind.slice(1) / 100, b0 = hex(team === 'rouge' ? '#E2573A' : '#4DB6E8');
      const lam = 0.5 + 0.5 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
      const couleur = b0.map(v => v * lam);
      const acier = envAcier(r[1]).map(v => v * (0.78 + 0.22 * nz));
      const teinte = acier.map((v, i) => v * (b0[i] / 255) * 1.35); // les reflets prennent la couleur de l'équipe
      col = mixc(couleur, mixc(teinte, acier, 0.25), m);
      const sp = Math.pow(rs, 90) * 1.3 + Math.pow(rs, 10) * 0.14;
      col = col.map(v => v + 255 * sp);
    } else if (base) { // boule de couleur : ombrée, avec un peu du reflet de l'acier et un reflet blanc net
      const lam = 0.5 + 0.5 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
      col = mixc(base.map(v => v * lam), envAcier(r[1]), team === 'coch' ? 0.06 : 0.16);
      const sp = team === 'coch' ? Math.pow(rs, 30) * 0.55 : Math.pow(rs, 70) * 1.1 + Math.pow(rs, 8) * 0.12;
      col = col.map(v => v + 255 * sp);
    } else {
      col = envAcier(r[1]).map((v, i) => v * teinte[i]);
      col = col.map(v => v * (0.78 + 0.22 * nz));
      const sp = Math.pow(rs, 90) * 1.3 + Math.pow(rs, 10) * 0.14;
      col = col.map(v => v + 255 * sp);
    }
    im.data[k] = clamp(col[0], 0, 255); im.data[k + 1] = clamp(col[1], 0, 255); im.data[k + 2] = clamp(col[2], 0, 255); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function striesMap(team, liseré) { // stries (deux paires) et, pour A et B, le liseré de l'équipe sur l'équateur
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  if (team !== 'coch') { g.fillStyle = '#7f8890'; for (const v of [0.30, 0.355, 0.645, 0.70]) g.fillRect(0, v * 128 - 0.8, 256, 1.6); }
  if (liseré && team !== 'coch') { g.fillStyle = team === 'rouge' ? '#D9462B' : '#1F7FB8'; g.fillRect(0, 0.435 * 128, 256, 0.13 * 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
const MATN = {};
function matN(kind, team) {
  const cle = kind + team;
  if (!MATN[cle]) MATN[cle] = new THREE.MeshMatcapMaterial({ matcap: matcapTex(team === 'coch' ? 'C' : kind, team), map: striesMap(team, kind === 'A' || kind === 'B'), toneMapped: false });
  return MATN[cle];
}
const matTrait = new THREE.MeshBasicMaterial({ color: '#1d3a4f', side: THREE.BackSide, toneMapped: false, transparent: true, opacity: 0.8 });
const geoBoule = new THREE.SphereGeometry(1, 48, 32), geoLis = new THREE.TorusGeometry(1.006, 0.12, 8, 64);
const ombreTex = tacheTex(), trouTex = tacheTex('rgba(96,70,40,.55)');
const geoPlat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const dyn = new THREE.Group(); scene.add(dyn);

const fwd = new THREE.Vector3();
const grossi = d => 1 + 1.15 * clamp((d - 2.5) / 8, 0, 1);
const prof = (x, y, z) => (x - camera.position.x) * fwd.x + (y - camera.position.y) * fwd.y + (z - camera.position.z) * fwd.z;

function bande(pts, larg, color, opacity, y = 0.006, tirets = false) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
    const w = larg / 2; pos.push(pts[i][0] - tz * w, y, pts[i][1] + tx * w, pts[i][0] + tz * w, y, pts[i][1] - tx * w);
    if (i < pts.length - 1 && !(tirets && i % 2)) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.renderOrder = 3; return m;
}
function ellipsePts(x, z, lat, dep, ux, uz, n = 48) {
  const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([x + ux * Math.sin(a) * dep + uz * Math.cos(a) * lat, z + uz * Math.sin(a) * dep - ux * Math.cos(a) * lat]); } return p;
}
function cadrer(W, H, F0, CY) {
  renderer.setSize(W, H, false);
  const y0 = Math.max(0, H - 2 * CY), Hf = 2 * (CY + y0);
  camera.fov = 2 * Math.atan(Hf / 2 / F0) / DEG; camera.aspect = W / Hf;
  camera.setViewOffset(W, Hf, 0, y0, W, H); camera.updateProjectionMatrix();
}

window.rendre = (e) => {
  cadrer(e.VW, e.VH, e.F0, e.CY);
  camera.position.set(...e.cam.p); camera.lookAt(...e.cam.t); camera.zoom = e.zoom || 1; camera.updateProjectionMatrix();
  camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
  dyn.clear();
  for (const t of e.traces || []) {
    if (t.k === 'trou') { const m = new THREE.Mesh(geoPlat, new THREE.MeshBasicMaterial({ map: trouTex, transparent: true, depthWrite: false, opacity: 0.85 })); m.position.set(t.x, 0.0025, t.z); m.scale.set(t.r * 2.6, 1, t.r * 2.6); dyn.add(m); }
    else if (t.k === 'sillon' && t.pts.length > 1) dyn.add(bande(t.pts, 0.02, '#8a6c45', 0.12, 0.003));
  }
  for (const b of e.bodies) {
    if (b.track && b.track.length > 1) dyn.add(bande(b.track, 0.02, '#8a6c45', 0.12, 0.003));
    const g = grossi(prof(b.x, b.y, b.z)), r = b.r * g;
    const grp = new THREE.Group();
    { // la boule retenue (planche N3) : moitié couleur de l'équipe, moitié acier qui reflète le ciel et le sable,
      // horizon très doux, deux paires de stries, reflet blanc, trait bleu nuit d'environ 1 px
      const K = e.boules || 'M55', t = b.k === 'c' ? 'coch' : (b.team || 'ciel');
      const s = new THREE.Mesh(geoBoule, matN(K, t)); s.rotation.set(1.15 + b.x * 2, 0.6 + b.z * 0.7, 0.2); grp.add(s);
      const rpx = r * e.F0 * camera.zoom / Math.max(0.2, prof(b.x, b.y, b.z));
      const h = new THREE.Mesh(geoBoule, matTrait); h.scale.setScalar(1 + Math.min(0.12, 1.0 / Math.max(1, rpx))); grp.add(h);
    }
    grp.scale.setScalar(r); grp.position.set(b.x, b.y > b.r + 0.002 ? b.y + (g - 1) * b.r : r, b.z); dyn.add(grp);
    if (b.k === 'c' && b.y <= b.r + 0.002) dyn.add(bande(ellipsePts(b.x, b.z, r * 2.1, r * 2.1, 0, 1, 32), 1.6 * prof(b.x, 0, b.z) / (e.F0 * camera.zoom), '#fbf5e6', 0.9, 0.0045));
    const haut = Math.max(0, b.y - b.r);
    const o = new THREE.Mesh(geoPlat, new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false, opacity: clamp(0.95 - haut * 0.7, 0.15, 0.95) }));
    const so = r * 2.5 * (1 + haut * 0.8); o.position.set(b.x + 0.02 * g, 0.003, b.z + 0.015 * g); o.scale.set(so, 1, so); dyn.add(o);
  }
  if (e.cible) {
    const { x, z, lat, dep, etat } = e.cible, g = grossi(prof(x, 0, z)), D = Math.hypot(x, z), ux = x / D, uz = z / D;
    const px = prof(x, 0, z) / (e.F0 * camera.zoom); // mètres par pixel à cet endroit
    dyn.add(bande(ellipsePts(x, z, 0.09 * g, 0.09 * g, 0, 1, 24), 2 * px, '#f7f1e3', 0.95, 0.007, true));
    if (etat) {
      const st = { libre: ['#1d3a4f', 0.55, 1.5, true, '#1d3a4f', 0.08], serre: ['#1d3a4f', 1, 2, true, '#1d3a4f', 0.14],
        posee: ['#1d3a4f', 1, 2.6, false, '#f6c324', 0.45], tremble: ['#bd4f3a', 1, 2.4, true, '#bd4f3a', 0.18] }[etat];
      const pts = ellipsePts(x, z, lat * g, dep * g, ux, uz, 48);
      const fond = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
      const gf = new THREE.ShapeGeometry(fond); gf.rotateX(-Math.PI / 2); gf.translate(0, 0.005, 0);
      const mf = new THREE.Mesh(gf, new THREE.MeshBasicMaterial({ color: st[4], transparent: true, opacity: st[5], depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      mf.renderOrder = 2; dyn.add(mf);
      dyn.add(bande(pts, st[2] * px, st[0], st[1], 0.006, st[3]));
    }
    // le piquet et le fanion
    const pq = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 8), new THREE.MeshBasicMaterial({ color: '#1d3a4f', toneMapped: false }));
    pq.position.set(x, 0.225, z); dyn.add(pq);
    const fg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(-0.16, 0.39, 0), new THREE.Vector3(0, 0.33, 0)]);
    const fl = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#f6c324', side: THREE.DoubleSide, toneMapped: false }));
    fl.position.set(x, 0, z); fl.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z); dyn.add(fl);
  }
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  return canvas.toDataURL('image/png');
};
window.pret = true;
