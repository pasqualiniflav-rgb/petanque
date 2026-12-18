// Pétanque — couche 3D de la maquette « le terrain à lire sur le sol peint ».
// Reprend reference/sol3d/sol3d.js du dépôt (sol peint de la planche M2, boules de la planche N3), rendu ici en continu,
// et y ajoute le terrain à lire : zones molles, zones dures, cailloux.
//
// Trois couches, une caméra (celle du prototype) : décor F en canvas 2D derrière, CETTE couche au milieu (fond
// transparent, canvas retourné par `transform: scaleX(-1)`), Marius en canvas 2D devant.
// Repère du prototype : x à droite, y en haut, z vers le cochonnet, en mètres.
import * as THREE from 'three';
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let graine = 11;
const prng = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const prand = (a, b) => a + prng() * (b - a);
const CIEL = '#4db6e8', ROUGE = '#e2573a';
const TER = { x: 2, z0: -1.2, z1: 13.8 };

const C3D = window.C3D = { ok: false };
try {
// ============================================================ rendu
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.shadowMap.autoUpdate = false; // seul le platane porte une ombre : calculée une fois
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const ANISO = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1500);

function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texDe(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function texPosee(c) { const t = texDe(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }

// L'aire de jeu : un peu plus lisse, avec ses lignes en pointillé crème et le cercle de lancer.
function aireDeJeu() {
  const PX = 128, W = 4 * PX + 64, H = 15 * PX + 64, M = 32;
  const [c, g] = toile(W, H);
  graine = 9;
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
  return { tex: texPosee(c), w: W / PX, h: H / PX };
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

// ---------- lumière (valeurs finales de la référence)
const soleilDir = new THREE.Vector3(-7, 9, -2).normalize();
const hemi = new THREE.HemisphereLight('#fbf1dc', '#e8c896', 1.0); scene.add(hemi);
const soleil = new THREE.DirectionalLight('#ffe8c2', 2.0);
soleil.position.copy(soleilDir).multiplyScalar(40).add(new THREE.Vector3(0, 0, 6));
soleil.target.position.set(0, 0, 6); scene.add(soleil.target);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.02; soleil.shadow.radius = 14; soleil.shadow.blurSamples = 12;
scene.add(soleil);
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
scene.environmentIntensity = 0.35;

// ============================================================ le sol peint (planche M2)
function solPeint(N, M) { // grandes taches douces, peu de cailloux, quelques traits fins comme dans F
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
{
  const S = solPeint(1024, 6);
  S.map.repeat.set(220 / S.M, placeL / S.M); S.bump.repeat.copy(S.map.repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(220, placeL), new THREE.MeshStandardMaterial({ map: S.map, bumpMap: S.bump, bumpScale: S.bumpScale, roughness: 1, metalness: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -20 + placeL / 2); m.receiveShadow = true; scene.add(m);
}
scene.fog = new THREE.Fog('#f1e4c6', 9, 46); // brume légère vers le muret
const taches = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({ map: grandesTaches(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
taches.rotation.x = -Math.PI / 2; taches.position.set(0, 0.0005, 0); taches.receiveShadow = true; taches.renderOrder = 1; scene.add(taches);
const AJ = aireDeJeu();
const aire = new THREE.Mesh(new THREE.PlaneGeometry(AJ.w, AJ.h),
  new THREE.MeshStandardMaterial({ map: AJ.tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
aire.rotation.x = -Math.PI / 2; aire.position.set(0, 0.001, (TER.z0 + TER.z1) / 2); aire.receiveShadow = true; scene.add(aire);

// le platane hors champ, à gauche : seule son ombre compte (calque 1, vu par l'ombre, pas par la caméra)
{
  const platane = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ color: '#5d7a45', roughness: 1 });
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 5, 8), fm); fut.position.y = 2.5; platane.add(fut);
  graine = 55;
  for (let j = 0; j < 16; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(prand(0.45, 0.85), 1), fm); m.position.set(prand(-2.2, 2.2), prand(4.8, 6.4), prand(-2.4, 2.4)); platane.add(m); }
  platane.traverse(o => { o.castShadow = true; o.layers.set(1); });
  platane.position.set(-8.4, 0, 7.2); scene.add(platane);
  soleil.shadow.camera.layers.enable(1);
}

// ============================================================ les boules (planche N3)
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
      col = envAcier(r[1]).map(v => v * (0.78 + 0.22 * nz));
      const sp = Math.pow(rs, 90) * 1.3 + Math.pow(rs, 10) * 0.14;
      col = col.map(v => v + 255 * sp);
    }
    im.data[k] = clamp(col[0], 0, 255); im.data[k + 1] = clamp(col[1], 0, 255); im.data[k + 2] = clamp(col[2], 0, 255); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function striesMap(team) { // deux paires de stries
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  if (team !== 'coch') { g.fillStyle = '#7f8890'; for (const v of [0.30, 0.355, 0.645, 0.70]) g.fillRect(0, v * 128 - 0.8, 256, 1.6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
const MATN = {};
function matN(team) { // 'M55' : la boule retenue (planche N3)
  if (!MATN[team]) MATN[team] = team === 'morte'
    ? new THREE.MeshMatcapMaterial({ matcap: matcapTex('A', 'ciel'), map: striesMap('ciel'), color: '#b9b9b9', toneMapped: false, transparent: true, opacity: 0.5 })
    : team === 'cochmort' ? new THREE.MeshMatcapMaterial({ matcap: matcapTex('C', 'coch'), map: striesMap('coch'), toneMapped: false, transparent: true, opacity: 0.45 })
    : new THREE.MeshMatcapMaterial({ matcap: matcapTex(team === 'coch' ? 'C' : 'M55', team), map: striesMap(team), toneMapped: false });
  return MATN[team];
}
const matTrait = new THREE.MeshBasicMaterial({ color: '#1d3a4f', side: THREE.BackSide, toneMapped: false, transparent: true, opacity: 0.8 });
const matTraitMort = new THREE.MeshBasicMaterial({ color: '#1d3a4f', side: THREE.BackSide, toneMapped: false, transparent: true, opacity: 0.3 });
const geoBoule = new THREE.SphereGeometry(1, 48, 32);
const ombreTex = tacheTex(), trouTex = tacheTex('rgba(96,70,40,.55)');
const geoPlat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const dyn = new THREE.Group(); scene.add(dyn);          // les boules et leurs ombres : gardées d'une image à l'autre
const fugace = new THREE.Group(); scene.add(fugace);    // refait à chaque image : cible, anneau du cochonnet, sillons en cours
const marques = new THREE.Group(); scene.add(marques);  // trous et sillons finis : refaits quand la liste change

const fwd = new THREE.Vector3();
const grossi = d => 1 + 1.15 * clamp((d - 2.5) / 8, 0, 1);
const prof = (x, y, z) => (x - camera.position.x) * fwd.x + (y - camera.position.y) * fwd.y + (z - camera.position.z) * fwd.z;

const MATB = {};
const matBande = (color, opacity) => MATB[color + opacity] || (MATB[color + opacity] = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
const MATP = {};
const matPlein = color => MATP[color] || (MATP[color] = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }));
function bande(pts, larg, color, opacity, y = 0.006, tirets = false) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
    const w = larg / 2; pos.push(pts[i][0] - tz * w, y, pts[i][1] + tx * w, pts[i][0] + tz * w, y, pts[i][1] - tx * w);
    if (i < pts.length - 1 && !(tirets && i % 2)) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, matBande(color, opacity));
  m.renderOrder = 3; return m;
}
function ellipsePts(x, z, lat, dep, ux, uz, n = 48) {
  const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([x + ux * Math.sin(a) * dep + uz * Math.cos(a) * lat, z + uz * Math.sin(a) * dep - ux * Math.cos(a) * lat]); } return p;
}
function vider(grp) { for (const o of grp.children) if (o.geometry && o.geometry !== geoPlat && !o.userData.partage) o.geometry.dispose(); grp.clear(); }

// ============================================================ le terrain à lire, dans la couche 3D
// Trois calques posés sur l'aire de jeu, plus les cailloux en volume :
//   - la teinte : le rendu « discret, bien plus discret » validé le 16 décembre, repris à l'identique (mêmes couleurs,
//     mêmes six couches emboîtées, mêmes grains clairs dans le sol mou) ;
//   - le relief : le sol mou bombe un peu (gravier épais), le sol dur se creuse un peu (terre tassée). La hauteur ne
//     change pas la physique ; elle ne sert qu'à la lumière. Le soleil est fixe : l'éclairage des pentes est calculé
//     une fois et posé en clair et en sombre (flanc tourné vers le soleil plus clair, flanc opposé plus sombre) ;
//   - les cailloux : de vrais petits volumes plats et anguleux, éclairés, avec leur ombre de contact.
const ZONE = { K: 160, Kr: 48, x0: -2.2, z0: -1.4, w: 4.4, h: 15.4 };
const RELIEF = { mou: 0.045, dur: -0.03, force: 3.2, max: 0.17, clair: 1.5, flou: 3 }; // hauteurs en mètres (pour la lumière seulement), puis gain de l'éclairage
const TEINTE = { mou: 0.035, dur: 0.03, grain: 0.36, part: 0.5 };  // valeurs du rendu « Terrain discret » validé
const TONS_CAILLOU = ['#B9A07A', '#A89478', '#C4AE8C', '#B3A089'];
const terrain = new THREE.Group(); scene.add(terrain);
const cailloux = new THREE.Group(); scene.add(cailloux);
let calques = null, mode = 0;
function calque(c, y, ordre, eclaire) {
  const mat = eclaire
    ? new THREE.MeshStandardMaterial({ map: texPosee(c), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    : new THREE.MeshBasicMaterial({ map: texPosee(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ZONE.w, ZONE.h), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(ZONE.x0 + ZONE.w / 2, y, ZONE.z0 + ZONE.h / 2); m.receiveShadow = !!eclaire; m.renderOrder = ordre;
  terrain.add(m); return m;
}
function poserCarte(C) {
  for (const o of [...terrain.children, ...cailloux.children]) { if (o.geometry !== geoPlat) o.geometry.dispose(); if (o.material.map && o.material.map !== ombreTex) o.material.map.dispose(); o.material.dispose(); }
  terrain.clear(); cailloux.clear();
  const { K, Kr, x0, z0, w, h } = ZONE;
  // --- la teinte et les grains
  const [ct, gt] = toile(Math.round(w * K), Math.round(h * K)), [cg, gg] = toile(ct.width, ct.height);
  const X = x => (x - x0) * K, Y = z => (z - z0) * K;
  for (const zn of C.zones) {
    const mou = zn.t === 'mou';
    gt.fillStyle = mou ? `rgba(253,247,230,${TEINTE.mou})` : `rgba(176,140,92,${TEINTE.dur})`;
    for (const k of [1, 0.92, 0.84, 0.76, 0.68, 0.6]) { // six couches emboîtées : le bord est doux, le cœur un peu plus franc
      gt.beginPath();
      for (const e of zn.el) { gt.moveTo(X(e.x) + Math.cos(e.ang) * e.rx * k * K, Y(e.z) + Math.sin(e.ang) * e.rx * k * K); gt.ellipse(X(e.x), Y(e.z), e.rx * k * K, e.rz * k * K, e.ang, 0, TAU); }
      gt.fill('nonzero');
    }
    if (!mou) continue;
    const n = Math.round(zn.pts.length * TEINTE.part); // gravier épais : des grains un peu plus gros, clairs
    for (let i = 0; i < n; i++) {
      const p = zn.pts[i], r = Math.max(1, p[2] * K);
      gg.fillStyle = p[3] ? `rgba(255,252,240,${TEINTE.grain})` : `rgba(168,132,86,${TEINTE.grain * 0.6})`;
      gg.beginPath(); gg.ellipse(X(p[0]), Y(p[1]), r, r * 0.8, 0, 0, TAU); gg.fill();
    }
  }
  // --- le relief : hauteur par zone, puis éclairage des pentes par le soleil
  const Wr = Math.round(w * Kr), Hr = Math.round(h * Kr), Hh = new Float32Array(Wr * Hr);
  const lisse = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  for (let j = 0; j < Hr; j++) for (let i = 0; i < Wr; i++) {
    const x = x0 + (i + 0.5) / Kr, z = z0 + (j + 0.5) / Kr; let v = 0;
    for (const zn of C.zones) {
      let f = -1;
      for (const e of zn.el) { const dx = x - e.x, dz = z - e.z, c = Math.cos(e.ang), s = Math.sin(e.ang), u = dx * c + dz * s, q = -dx * s + dz * c; f = Math.max(f, 1 - u * u / (e.rx * e.rx) - q * q / (e.rz * e.rz)); }
      if (f > 0) { const a = lisse(f) * RELIEF[zn.t]; if (Math.abs(a) > Math.abs(v)) v = a; }
    }
    Hh[j * Wr + i] = v;
  }
  { // on adoucit la hauteur (environ 9 cm) : pas d'arête là où deux taches d'une même zone se rejoignent
    const R = RELIEF.flou, tmp = new Float32Array(Wr * Hr);
    for (let passe = 0; passe < 3; passe++) {
      for (let j = 0; j < Hr; j++) for (let i = 0; i < Wr; i++) { let a = 0; for (let k = -R; k <= R; k++) a += Hh[j * Wr + clamp(i + k, 0, Wr - 1)]; tmp[j * Wr + i] = a / (2 * R + 1); }
      for (let j = 0; j < Hr; j++) for (let i = 0; i < Wr; i++) { let a = 0; for (let k = -R; k <= R; k++) a += tmp[clamp(j + k, 0, Hr - 1) * Wr + i]; Hh[j * Wr + i] = a / (2 * R + 1); }
    }
  }
  const [cr, gr] = toile(Wr, Hr), im = gr.createImageData(Wr, Hr);
  for (let j = 0; j < Hr; j++) for (let i = 0; i < Wr; i++) {
    const g = (a, b) => Hh[clamp(b, 0, Hr - 1) * Wr + clamp(a, 0, Wr - 1)];
    const dHx = (g(i + 1, j) - g(i - 1, j)) * Kr / 2, dHz = (g(i, j + 1) - g(i, j - 1)) * Kr / 2;
    const d = -(dHx * soleilDir.x + dHz * soleilDir.z) * RELIEF.force, k = 4 * (j * Wr + i);
    // le sable est déjà clair : le flanc éclairé a besoin d'un peu plus de blanc que le flanc à l'ombre n'a besoin de brun
    const a = d > 0 ? clamp(d * RELIEF.clair, 0, RELIEF.max * RELIEF.clair) : clamp(-d, 0, RELIEF.max);
    if (d > 0) { im.data[k] = 255; im.data[k + 1] = 253; im.data[k + 2] = 244; } else { im.data[k] = 112; im.data[k + 1] = 82; im.data[k + 2] = 46; }
    im.data[k + 3] = Math.round(a * 255);
  }
  gr.putImageData(im, 0, 0);
  calques = { teinte: calque(ct, 0.0013, 1.2, true), relief: calque(cr, 0.0015, 1.3, false), grains: calque(cg, 0.0017, 1.4, true) };
  // --- les cailloux : plats, anguleux, de la couleur du gravier en un peu plus soutenu
  for (const c of C.cailloux) {
    const geo = new THREE.IcosahedronGeometry(1, 0), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), f = c.f[((Math.round((a + Math.PI) / TAU * c.f.length) % c.f.length) + c.f.length) % c.f.length];
      p.setXYZ(i, p.getX(i) * f, Math.max(0, p.getY(i)) * 0.55 * (0.7 + 0.6 * c.e), p.getZ(i) * f * (0.75 + c.e * 0.5));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: TONS_CAILLOU[c.c], roughness: 1, flatShading: true }));
    m.rotation.y = c.a; m.position.set(c.x, 0, c.z); m.userData.c = c;
    const o = new THREE.Mesh(geoPlat, new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false, opacity: 0.45 }));
    o.renderOrder = 2; m.userData.ombre = o; cailloux.add(m); cailloux.add(o);
  }
  voir(mode);
}
function voir(i) {
  mode = i; if (!calques) return;
  // 0 : relief et teinte ; 1 : relief seul ; 2 : teinte seule ; 3 : terrain caché
  calques.teinte.visible = i === 0 || i === 2; calques.teinte.material.opacity = i === 0 ? 0.5 : 1; // avec le relief, la moitié de la teinte suffit
  calques.relief.visible = i === 0 || i === 1;
  calques.grains.visible = i !== 3;
  cailloux.visible = i !== 3;
}

// ============================================================ cadrage et image
let F0 = 400, CYv = 300;
function cadrer(W, H, f0, cy) {
  F0 = f0; CYv = cy;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W, H, false);
  const y0 = Math.max(0, H - 2 * cy), Hf = 2 * (cy + y0);
  camera.fov = 2 * Math.atan(Hf / 2 / f0) / DEG; camera.aspect = W / Hf;
  camera.setViewOffset(W, Hf, 0, y0, W, H); camera.updateProjectionMatrix();
}

const corps = new Map();
let nMarques = -1, premiereMarque = null;
function image(e) {
  camera.position.set(e.cam.p[0], e.cam.p[1], e.cam.p[2]); camera.lookAt(e.cam.t[0], e.cam.t[1], e.cam.t[2]);
  camera.zoom = e.zoom || 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
  const Fz = F0 * camera.zoom;
  vider(fugace);
  // trous et sillons finis
  if (e.traces.length !== nMarques || e.traces[0] !== premiereMarque) {
    nMarques = e.traces.length; premiereMarque = e.traces[0];
    for (const o of marques.children) { if (o.geometry !== geoPlat) o.geometry.dispose(); else o.material.dispose(); }
    marques.clear();
    for (const t of e.traces) {
      if (t.k === 'trou') { const m = new THREE.Mesh(geoPlat, new THREE.MeshBasicMaterial({ map: trouTex, transparent: true, depthWrite: false, opacity: 0.85 })); m.position.set(t.x, 0.0025, t.z); m.scale.set(t.r * 2.6, 1, t.r * 2.6); m.renderOrder = 1.6; marques.add(m); }
      else if (t.k === 'sillon' && t.pts.length > 1) marques.add(bande(t.pts, 0.02, '#8a6c45', 0.12, 0.003));
    }
  }
  // cailloux : grossis au loin, comme les boules
  if (cailloux.visible) for (const m of cailloux.children) {
    const c = m.userData.c; if (!c) continue;
    const r = c.r * grossi(prof(c.x, 0, c.z));
    m.scale.setScalar(r);
    const o = m.userData.ombre; o.position.set(c.x + r * 0.35, 0.0022, c.z + r * 0.2); o.scale.set(r * 3.1, 1, r * 2.6);
  }
  // boules et cochonnet
  const vus = new Set();
  for (const b of e.bodies) {
    vus.add(b);
    let o = corps.get(b);
    if (!o) {
      const grp = new THREE.Group(), s = new THREE.Mesh(geoBoule, matN('ciel')), tr = new THREE.Mesh(geoBoule, matTrait);
      grp.add(s); grp.add(tr);
      const om = new THREE.Mesh(geoPlat, new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false }));
      om.renderOrder = 2; dyn.add(grp); dyn.add(om);
      o = { grp, s, tr, om }; corps.set(b, o);
    }
    if (b.track && b.track.length > 1) fugace.add(bande(b.track, 0.02, '#8a6c45', 0.12, 0.003));
    const d = prof(b.x, b.y, b.z), g = grossi(d), r = b.r * g;
    o.grp.visible = o.om.visible = d > 0.12;
    o.s.material = matN(b.k === 'c' ? (b.dead ? 'cochmort' : 'coch') : b.dead ? 'morte' : (b.team || 'ciel'));
    o.tr.material = b.dead ? matTraitMort : matTrait;
    o.s.rotation.set(1.15 + b.x * 2, 0.6 + b.z * 0.7, 0.2); // les stries tournent avec la boule, pas le reflet
    const rpx = r * Fz / Math.max(0.2, d);
    o.tr.scale.setScalar(1 + Math.min(0.12, 1.0 / Math.max(1, rpx)));
    o.grp.scale.setScalar(r); o.grp.position.set(b.x, b.y > b.r + 0.002 ? b.y + (g - 1) * b.r : r, b.z);
    if (b.k === 'c' && b.y <= b.r + 0.002 && !b.dead) fugace.add(bande(ellipsePts(b.x, b.z, r * 2.1, r * 2.1, 0, 1, 32), 1.6 * prof(b.x, 0, b.z) / Fz, '#fbf5e6', 0.9, 0.0045));
    const haut = Math.max(0, b.y - b.r), so = r * 2.5 * (1 + haut * 0.8);
    o.om.material.opacity = clamp(0.95 - haut * 0.7, 0.15, 0.95) * (b.dead ? 0.5 : 1);
    o.om.position.set(b.x + 0.02 * g, 0.003, b.z + 0.015 * g); o.om.scale.set(so, 1, so);
  }
  for (const [b, o] of corps) if (!vus.has(b)) { dyn.remove(o.grp); dyn.remove(o.om); o.om.material.dispose(); corps.delete(b); }
  // la cible : anneau crème, cercle de précision, piquet et fanion
  if (e.cible) {
    const { x, z, lat, dep, etat } = e.cible, g = grossi(prof(x, 0, z)), D = Math.hypot(x, z) || 1, ux = x / D, uz = z / D;
    const px = prof(x, 0, z) / Fz; // mètres par pixel à cet endroit
    fugace.add(bande(ellipsePts(x, z, 0.09 * g, 0.09 * g, 0, 1, 24), 2 * px, '#f7f1e3', 0.95, 0.007, true));
    if (etat) {
      const st = { libre: ['#1d3a4f', 0.55, 1.5, true, '#1d3a4f', 0.08], serre: ['#1d3a4f', 1, 2, true, '#1d3a4f', 0.14],
        posee: ['#1d3a4f', 1, 2.6, false, '#f6c324', 0.45], tremble: ['#bd4f3a', 1, 2.4, true, '#bd4f3a', 0.18] }[etat];
      const pts = ellipsePts(x, z, lat * g, dep * g, ux, uz, 48);
      const gf = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])))); gf.rotateX(-Math.PI / 2); gf.translate(0, 0.005, 0);
      const mf = new THREE.Mesh(gf, matBande(st[4], st[5])); mf.renderOrder = 2.5; fugace.add(mf);
      fugace.add(bande(pts, st[2] * px, st[0], st[1], 0.006, st[3]));
    }
    const pq = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 8), matPlein('#1d3a4f')); pq.position.set(x, 0.225, z); fugace.add(pq);
    const fg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(-0.16, 0.39, 0), new THREE.Vector3(0, 0.33, 0)]);
    const fl = new THREE.Mesh(fg, matPlein('#f6c324')); fl.position.set(x, 0, z); fl.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z); fugace.add(fl);
  }
  if (e.mesure) { // le fil de mesure, en pointillé, de la boule au cochonnet
    const [a, b] = e.mesure, L = Math.hypot(b[0] - a[0], b[1] - a[1]), px = prof((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2) / Fz;
    const n = Math.max(2, Math.round(L / (4 * px))), pts = [];
    for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    fugace.add(bande(pts, 2 * px, '#1d3a4f', 1, 0.0047, true));
  }
  renderer.render(scene, camera);
}

Object.assign(C3D, { ok: true, taille: cadrer, carte: poserCarte, rendu: voir, image, RELIEF, TEINTE,
  ombres() { renderer.shadowMap.needsUpdate = true; } });
C3D.ombres();
} catch (err) { C3D.erreur = String(err && err.message || err); }
