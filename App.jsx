import React, { useState, useEffect, useRef, useCallback } from "react";
import { FIGURES, ORDRE_FIGURES, COUVRE_CHEFS, ORDRE_CHEFS, POLOS, ORDRE_POLOS, Portrait, figureValide } from "./figures.jsx";
import { CHARTES, ORDRE_CHARTES, charteDe } from "./chartes.js";
import { dessinerVueJoueur, cameraVisee, cameraVoulue, cameraRepos, deprojeter, projeter, vueDe,
         dessinerVisee, effetsNeufs, majEffets, semerPoussiere,
         retourNeuf, majRetour } from "./vuejoueur.js";

// ------------------------------------------------------------------
// Pétanque en ligne — jusqu'à 9 joueurs (3 équipes), temps réel.
// Deux terrains au choix de l'hôte : Classique (vue entière) et
// Long 10 m (caméra qui suit l'action + mini-carte).
// ------------------------------------------------------------------

// Bandes hors-jeu visibles autour du terrain (côtés, fond, arrière) : le
// sable couvre toute la fenêtre, les lignes ne bougent pas, et les boules
// sorties viennent s'y arrêter.
const HORS_G = 28, HORS_H = 28, HORS_B = 8;
// Bande de sable vue au-dessus de la ligne du fond (les pieds des poteaux
// du score s'y posent). Rendu seulement.
const HAUT_VUE = 28;
// La largeur de la fenêtre s'adapte au ratio de l'appareil (voir
// reglerLargeurVue) : le sable couvre tout, pas un pixel de fond de page
// sur les côtés. Les coordonnées physiques, elles, ne bougent jamais.
let VIEW_W = 340 + 2 * HORS_G;              // fenêtre de jeu : le terrain classique et ses bandes, au minimum
// La fenêtre de jeu épouse la boîte du terrain, EN PIXELS CSS : le canvas
// est dessiné à sa taille d'affichage, sans mise à l'échelle. C'est ce qui
// fait que les cotes en pixels du prototype — rayon minimal d'une boule,
// halo du cochonnet, épaisseurs de trait — sortent à l'écran exactement
// comme chez lui.
let VIEW_H = 650;
// LA DENSITÉ DE L'ÉCRAN. Le canvas du terrain est dessiné à cette densité,
// comme le prototype : sa taille en pixels vaut la taille CSS × la densité,
// et le contexte est mis à l'échelle d'autant. Tout le code de dessin
// continue donc de raisonner en pixels CSS — seules les cotes de l'image
// changent. Plafonnée à 2,5 : au-delà, on paie des pixels qu'aucun œil ne
// voit. La conversion du doigt, elle, reste en pixels CSS.
export const DENSITE_MAX = 2.5;
let DENSITE = 1;
export const densiteVue = () => DENSITE;

// ---------- Le compteur `?mesure` ----------------------------------
// Il ne s'allume que si l'adresse porte `?mesure`, et il ne coûte alors
// qu'un `performance.now()` par image. Il retient les deux dernières
// secondes — images par seconde, pire image — et tient un bilan par
// moment du jeu (visée, vol, retour), que le banc relit pour ses
// tableaux. La caméra de chaque image y passe aussi : c'est elle qui
// prouve qu'un retour ne saute pas.
export const MESURE = (() => {
  let actif = false;
  try { actif = /(^|[?&])mesure(=|$|&)/.test(globalThis.location?.search || ""); } catch {}
  const recentes = [];           // { t, ecart, cout } des 2 dernières secondes
  const bilan = new Map();       // moment → { n, somme, pire, cout, coutPire }
  const parts = new Map();       // part du travail → { n, somme, pire }
  const cameras = [];            // les 900 dernières images de caméra
  const corpss = [];             // le corps lancé, pas de physique par pas
  const jalons = [];             // du doigt levé à la première image du vol
  let tLache = 0;
  let tPrec = 0, t0 = 0, reprises = 0;
  const m = {
    get actif() { return actif; },
    allumer() { actif = true; },
    debut() { if (actif) t0 = performance.now(); },
    // Appelée juste APRÈS le dessin d'une image.
    image(moment) {
      if (!actif) return;
      const t = performance.now();
      // Plus de 200 ms sans image, ce n'est pas une image en retard : c'est
      // une reprise — la page était à l'arrêt (onglet désordonnancé, banc
      // qui pilote entre deux coups). On les compte à part.
      const brut = tPrec ? t - tPrec : 0;
      const ecart = brut > 200 ? 0 : brut;
      tPrec = t;
      if (brut > 200) reprises++;
      const cout = t - t0;
      recentes.push({ t, ecart: ecart || 16.7, cout });
      while (recentes.length && t - recentes[0].t > 2000) recentes.shift();
      if (!ecart) return;
      const b = bilan.get(moment) || { n: 0, somme: 0, pire: 0, pireA: 0, cout: 0, coutPire: 0 };
      b.n++; b.somme += ecart;
      if (ecart > b.pire) { b.pire = ecart; b.pireA = b.n; }   // à quelle image
      b.cout += cout; b.coutPire = Math.max(b.coutPire, cout);
      bilan.set(moment, b);
    },
    // Ce que coûte une part du travail d'une image. `MESURE.part("traces",
    // t0)` juste après elle : c'est ainsi qu'on trouve ce qui pèse.
    debutPart() { return actif ? performance.now() : 0; },
    part(nom, t0) {
      if (!actif || !t0) return;
      const d = performance.now() - t0;
      const p = parts.get(nom) || { n: 0, somme: 0, pire: 0 };
      p.n++; p.somme += d; p.pire = Math.max(p.pire, d);
      parts.set(nom, p);
    },
    parts: () => Array.from(parts, ([nom, p]) => ({ nom, n: p.n, moyenne: p.somme / p.n, pire: p.pire, total: p.somme })),
    // LE DÉPART. Entre le doigt levé et la boule qui quitte la main, il se
    // passe beaucoup de choses : on relit l'état partagé, on construit le
    // corps, on annonce le lancer, React redessine. Chaque étape pose son
    // jalon, et le compteur affiche le total — c'est ce qu'on a mesuré
    // pour faire tomber les 1,2 s de l'essai du 16 décembre.
    jalon(nom) {
      if (!actif) return;
      const t = performance.now();
      if (nom === "lâcher") { jalons.length = 0; tLache = t; }
      jalons.push({ nom, ms: +(tLache ? t - tLache : 0).toFixed(1), abs: Date.now() });
    },
    jalons: () => jalons.slice(),
    depart() {
      const v = jalons.find(j => j.nom === "vol");
      return v ? v.ms : null;
    },
    // LE CORPS LANCÉ, pas par pas. Depuis le lot 6 ter, une preuve ne se
    // contente plus de l'arrivée : on superpose les courbes du jeu et du
    // prototype dans le temps. C'est ce relevé-là qu'on superpose.
    corps(b, pas) {
      if (!actif || !b) return;
      corpss.push({ pas, t: performance.now(), x: +b.x.toFixed(4), y: +b.y.toFixed(4),
                    vx: +b.vx.toFixed(6), vy: +b.vy.toFixed(6),
                    air: b.air > 0, reste: b.air || 0, vz: b.vz || 0,
                    pose: b.pose || 0, dead: !!b.dead });
      if (corpss.length > 4000) corpss.shift();
    },
    corpsReleve: () => corpss.slice(),
    camera(cam, moment) {
      if (!actif || !cam) return;
      cameras.push({ t: performance.now(), moment,
                     p: cam.p.slice(), c: cam.t.slice(), zoom: cam.zoom || 1 });
      if (cameras.length > 900) cameras.shift();
    },
    // Ce que l'affichage montre : les 2 dernières secondes.
    resume() {
      const n = recentes.filter(r => r.ecart).length;
      if (!n) return null;
      const span = (recentes[recentes.length - 1].t - recentes[0].t) / 1000;
      const pire = Math.max(...recentes.map(r => r.ecart));
      const cout = Math.max(...recentes.map(r => r.cout));
      return { ips: span > 0 ? n / span : 0, pire, cout };
    },
    reprises: () => reprises,
    bilan: () => Array.from(bilan, ([moment, b]) => ({
      moment, images: b.n, ips: b.somme > 0 ? (b.n * 1000) / b.somme : 0,
      pire: b.pire, pireA: b.pireA, cout: b.cout / b.n, coutPire: b.coutPire })),
    cameras: () => cameras.slice(),
    remise() { recentes.length = 0; cameras.length = 0; corpss.length = 0; jalons.length = 0; bilan.clear(); parts.clear(); tPrec = 0; reprises = 0; },
  };
  try { if (globalThis.window) globalThis.window.MESURE = m; } catch {}
  return m;
})();
// Bande de décor FIXE au-dessus du terrain : village, sol de la place, et la
// bande de sable hors-jeu où se plantent les poteaux du panneau. Elle a son
// PROPRE canvas, en pixels CSS 1:1, hors du canvas du terrain : le sol ne
// défile donc jamais sous les pieds du panneau, et les cotes des maquettes
// s'appliquent au pixel près. Le compteur n'y met plus qu'un BANDEAU REPLIÉ
// (28 px à deux équipes, 44 px à trois) : la plaque complète s'ouvre en
// surimpression sur le terrain, jamais en le poussant. La bande peut donc
// redescendre à 104 px, et le village reste visible au-dessus du bandeau.
const BANDE_H = 104;
// Le bandeau est calé par le BAS, pour que les poteaux gardent la même
// longueur qu'on soit à deux ou à trois équipes.
const BANDEAU_BAS = 70;
const decorLargeur = () => VIEW_W + 120; // décor plus large : parallaxe sur le grand terrain
export function reglerVue(w, h, densite) {
  const vw = Math.max(280, Math.min(900, Math.round(w)));
  const vh = Math.max(320, Math.min(1400, Math.round(h)));
  const d = Math.min(DENSITE_MAX, Math.max(1, densite || 1));
  if (vw === VIEW_W && vh === VIEW_H && d === DENSITE) return false;
  VIEW_W = vw; VIEW_H = vh; DENSITE = d;
  decorCache = null; voileCache = null; // pré-rendus à la taille de la fenêtre
  return true;
}
// Le terrain du prototype, à l'échelle du prototype : 275 pixels par mètre,
// boule de 0,045 m de rayon, cochonnet de 0,02 m (`PH.R` du prototype).
export const PX_METRE = 275;

// LES COTES DU GESTE, telles qu'elles se lisent dans le source du
// prototype (maquette-lancer-donnee.html, mode « donnee2 »). Elles sont
// exportées pour que `tests/visee.js` les relise une à une.
export const COTES_DU_GESTE = {
  CIBLE_AU_DESSUS: 84,   // px CSS entre le doigt et la cible
  IMMOBILE: 7,           // px CSS : au-delà, la concentration repart
  TENIR_MIN: 0.25,       // s d'immobilité sans quoi rien ne part
  CONCENTRE_MIN: 0.15,   // s au-delà desquelles la caméra se concentre
};
const R_BOULE = 0.045 * PX_METRE, R_COCH = 0.02 * PX_METRE;
const TEAMS = ["A", "B", "C"];
const TEAM_COLORS = { A: "#2ba3d4", B: "#bd4f3a", C: "#7f9f78" }; // sauge
const TEAM_NAMES = { A: "Équipe ciel", B: "Équipe rouge", C: "Équipe sauge" };
const CRIS = ["Oh peuchère !", "Tè, vé !", "Oh fan de chichourle !", "Boudiou !", "Adieu vat !"];
const CIBLES = [5, 9, 13];       // points pour gagner, au choix de l'hôte
const TARGET = 13;               // valeur par défaut
const cibleDe = st => (CIBLES.includes(st?.cible) ? st.cible : TARGET);
const POLL_MS = 4000; // simple roue de secours : le flux temps réel fait le travail
// Le prototype n'a pas de chronomètre ; le jeu en garde un. À la donnée il
// faut poser la cible et tenir la main : 30 s. À la fronde, 20 s comme avant.
const TEMPS_LANCER = 20;        // fronde
const TEMPS_LANCER_DONNEE = 30; // donnée
const TEMPS_TOURNEE = 20; // secondes pour choisir à qui offrir la tournée
const TEMPS_PAUSE = 120;  // au-delà, le joueur absent est remplacé par un bot
const PAUSE_ALERTE = 30;  // décompte visible à partir de là
// La pause n'existe QUE dans l'app : la version navigateur est une version
// invité simplifiée. L'enveloppe applicative pose ce drapeau avant de
// charger le jeu ; sans lui, pas de bouton — mais une pause déclenchée par
// un joueur de l'app est honorée par tout le monde, invités compris.
const estApp = () => typeof window !== "undefined" && window.PETANQUE_APP === true;

// ╔═══════════════════════════════════════════════════════════════╗
// ║  LA PLACE — un seul terrain, aux cotes du prototype            ║
// ╚═══════════════════════════════════════════════════════════════╝
// 4 m de large, le cercle de lancer à 1,2 m de la ligne arrière, la ligne
// de fond à 13,8 m devant le cercle (`TER` du prototype). À 275 px par
// mètre, cela fait 1 100 × 4 125 px, le cercle à 330 px du bas.
//
// Le repère du jeu reste en pixels, origine en haut à gauche ; le repère du
// prototype est en mètres, origine AU CERCLE DE LANCER, z vers le fond.
// `vuejoueur.js` fait la conversion, elle seule, à l'affichage.
const TER = { largeur: 4, recul: 1.2, fond: 13.8 };   // mètres

export const TERRAINS = {
  place: {
    nom: "La place",
    W: TER.largeur * PX_METRE,                  // 1 100
    L: (TER.recul + TER.fond) * PX_METRE,       // 4 125
    metres: TER.recul + TER.fond,               // 15 → L/metres = 275 px/m
    recul: TER.recul * PX_METRE,                // 330 : le cercle de lancer
    camera: true,
    // Seize sous-pas : la boule la plus rapide (un cochonnet à pleine
    // force) avance alors de 11,7 px par sous-pas, sous le rayon d'une
    // boule — aucune ne traverse une autre.
    subSteps: 16, angleMax: 10,
    // LA FRONDE sur cette place : elle doit seulement couvrir le terrain,
    // de ~5,5 m à ~14,5 m de portée — jusqu'à la ligne de fond, pour qu'une
    // boule puisse encore se perdre au-delà. Pas de calibrage fin : elle
    // n'est plus là que pour comparer.
    vPoint: p => (12 + (p / 100) * 58) * 2.43,
    vTir: 56, airMin: 150,
    // Le cochonnet se lance entre 6 et 10 m du cercle.
    cochMin: 6 * PX_METRE, cochMax: 10 * PX_METRE,
    volPoint: 0.5,
    volCoch: 0.4, cochVif: 1.1,
  },
};
// Il n'y a plus qu'un terrain : toute partie, même enregistrée sur un
// ancien, se joue sur celui-ci.
export const TERRAIN_UNIQUE = "place";
// Les cotes des anciens terrains ne servent plus qu'à migrer une partie
// enregistrée avant le lot 6.
const ANCIENS_TERRAINS = { classique: { W: 340, L: 520 }, long: { W: 640, L: 2750 } };

// LA FRONDE garde les portées qu'elle avait avant le lot 6 ter — c'est tout
// ce qu'on lui demande encore. Elles venaient d'un frottement exponentiel
// de coefficient 0,9582 par image ; ce frottement n'existe plus, on garde
// le NOMBRE, qui ne décrit désormais qu'une longueur.
const FRONDE_MU = 0.9582;
const FRONDE_GLISSE = (0.215 * FRONDE_MU) / (1 - FRONDE_MU);   // × vTir : la glisse du tir
const porteeFronde = (v0, vol) => (v0 * (vol + (1 - vol) * FRONDE_MU)) / (1 - FRONDE_MU);
const volFronde = (v0, vol) => (v0 * vol) / (1 - FRONDE_MU);

// Règle d'or du tir : à force égale, il porte à la même distance que le
// pointé. Le tir vole donc jusqu'à cette portée moins sa glisse.
for (const T of Object.values(TERRAINS)) {
  T.airTir = p => Math.max(T.airMin, porteeFronde(T.vPoint(p), T.volPoint) - FRONDE_GLISSE * T.vTir);
}
// Identité d'un tour de jeu. Elle change quand — et seulement quand — le tour
// change : nouvelle mène, joueur différent, cochonnet posé, boule jouée.
// Elle ignore `rev`, donc une écriture qui ne joue rien ne remet pas le
// chronomètre à zéro.
export function cleDuTour(st, turnId) {
  if (!st || st.phase !== "playing" || !st.mene) return "";
  return [st.mene.num, turnId || "-", st.mene.boules.length, st.mene.cochonnet ? 1 : 0].join("|");
}

// --- La pause, décisions pures -----------------------------------
// La pause n'est permise que si la partie est EXPLICITEMENT privée et que
// c'est au demandeur de jouer. Marqueur `privee` absent = refus.
export function peutPauser(st, id) {
  return !!st && st.privee === true && st.phase === "playing" && !st.pause
    && !!id && nextToPlay(st) === id;
}
export function poserPause(st, id) {
  if (!peutPauser(st, id)) return false;
  st.pause = { par: id, tour: cleDuTour(st, id) };
  return true;
}
export function leverPause(st, id) {
  if (!st || !st.pause || st.pause.par !== id) return false;
  st.pause = null;
  return true;
}
// Expiration : le joueur absent passe la main à un bot. Il garde son nom et
// ses boules, et `remplace` lui rendra sa place quand il rejoindra.
export function expirerPause(st, niveau) {
  if (!st || !st.pause) return false;
  const id = st.pause.par;
  const p = st.players.find(x => x.id === id);
  if (p && !p.bot) { p.bot = true; p.niveau = niveau || "pointeur"; p.remplace = true; }
  st.absents = st.absents || {}; st.absents[id] = 0;
  st.pause = null;
  return true;
}

// --- Les figures du village (lot 1) ------------------------------
// Le numéro est un IDENTIFIANT, pas une décoration : c'est lui qui
// distingue deux joueurs qui ont pris la même figure. Unique dans la partie.
export function numeroLibre(st, sauf) {
  const pris = new Set(st.players.filter(p => p.id !== sauf).map(p => p.fig?.num).filter(Boolean));
  for (let n = 1; n <= 9; n++) if (!pris.has(n)) return n;
  return null;
}
export function numeroDisponible(st, n, sauf) {
  if (!Number.isInteger(n) || n < 1 || n > 9) return false;
  return !st.players.some(p => p.id !== sauf && p.fig?.num === n);
}
// Deux joueurs de la MÊME équipe avec la MÊME figure doivent porter des
// couvre-chefs différents : sinon rien ne les distingue de dos sur le
// terrain. On renvoie le chef imposé, ou null si le choix passe tel quel.
export function chefImpose(st, joueurId, team, nomFig, chefVoulu) {
  const memes = st.players.filter(p => p.id !== joueurId && p.team === team && p.fig?.nom === nomFig);
  if (!memes.length) return null;
  const pris = new Set(memes.map(p => p.fig.chef));
  if (!pris.has(chefVoulu)) return null;
  return ORDRE_CHEFS.find(c => !pris.has(c)) || null;
}
// Figure par défaut à l'entrée : une figure et un chef qui ne recopient pas
// ceux d'un coéquipier, et le premier numéro libre.
export function figureParDefaut(st, joueurId, team) {
  const dejaEquipe = st.players.filter(p => p.id !== joueurId && p.team === team).map(p => p.fig?.nom);
  const nom = ORDRE_FIGURES.find(f => !dejaEquipe.includes(f)) || ORDRE_FIGURES[st.players.length % 9];
  const chef = ORDRE_CHEFS[st.players.length % ORDRE_CHEFS.length];
  const polo = ORDRE_POLOS[st.players.length % ORDRE_POLOS.length];
  const impose = chefImpose(st, joueurId, team, nom, chef);
  return { nom, chef: impose || chef, polo, num: numeroLibre(st, joueurId) || 1 };
}

const terrainDe = () => TERRAINS[TERRAIN_UNIQUE];
// Le cercle de lancer : au milieu de la largeur, à `recul` de la ligne
// arrière (1,2 m sur la place du prototype).
export const departDe = T => ({ x: T.W / 2, y: T.L - (T.recul || 30) });

// ---------- Règles ------------------------------------------------

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function activeTeams(st) {
  return TEAMS.filter(t => st.players.some(p => p.team === t));
}

// Équipe qui doit jouer : celle dont la meilleure boule est la plus
// éloignée du cochonnet (ou qui n'a encore rien lancé), parmi celles
// qui ont encore des boules. Retourne l'id du joueur, ou null.
export function nextToPlay(st) {
  const m = st.mene;
  const teams = activeTeams(st);
  const leftOf = t =>
    st.players.filter(p => p.team === t).reduce((s, p) => s + (m.left[p.id] || 0), 0);
  const canPlay = teams.filter(t => leftOf(t) > 0);
  if (canPlay.length === 0) return null;
  // Cochonnet pas encore lancé : premier joueur de l'équipe qui ouvre la mène
  if (!m.cochonnet) {
    const cands = st.players.filter(p => p.team === m.firstTeam && (m.left[p.id] || 0) > 0);
    cands.sort((a, b) => (m.left[b.id] || 0) - (m.left[a.id] || 0));
    return cands[0]?.id ?? null;
  }
  const bestOf = t => {
    const bs = m.boules.filter(b => b.team === t && !b.dead);
    return bs.length ? Math.min(...bs.map(b => dist(b, m.cochonnet))) : Infinity;
  };
  const order = t => {
    const i = teams.indexOf(t), f = teams.indexOf(m.firstTeam);
    return (i - f + teams.length) % teams.length;
  };
  let target = null, worst = -1, worstOrder = Infinity;
  for (const t of canPlay) {
    const d = bestOf(t);
    if (d > worst || (d === worst && order(t) < worstOrder)) {
      worst = d; worstOrder = order(t); target = t;
    }
  }
  const cands = st.players.filter(p => p.team === target && (m.left[p.id] || 0) > 0);
  cands.sort((a, b) => (m.left[b.id] || 0) - (m.left[a.id] || 0));
  return cands[0]?.id ?? null;
}

// Points de la mène : l'équipe la plus proche marque autant de points
// que de boules mieux placées que la meilleure boule adverse.
export function scoreMene(st) {
  const m = st.mene;
  const teams = activeTeams(st);
  const bestOf = t => {
    const bs = m.boules.filter(b => b.team === t && !b.dead); // les mortes ne comptent pas
    return bs.length ? Math.min(...bs.map(b => dist(b, m.cochonnet))) : Infinity;
  };
  const ranked = teams.map(t => ({ t, d: bestOf(t) })).sort((a, b) => a.d - b.d);
  if (!isFinite(ranked[0].d)) return null;
  const winner = ranked[0].t;
  const rival = ranked.length > 1 ? ranked[1].d : Infinity;
  const pts = m.boules.filter(b => b.team === winner && !b.dead && dist(b, m.cochonnet) < rival).length;
  return { team: winner, pts: Math.max(1, pts) };
}

// Place un joueur à table. En pleine partie il rejoint une équipe déjà
// engagée et attend la mène suivante pour recevoir ses boules — sinon il
// entrerait au milieu d'une mène avec un compte de boules bancal.
// Renvoie null si toutes les équipes ouvertes sont au complet.
// Un identifiant de joueur. Deux arrivées dans la même milliseconde
// tiraient autrefois leur suffixe dans mille valeurs : à neuf joueurs,
// une table sur trente voyait deux identités se confondre — même
// identifiant, donc même numéro de maillot, et plus moyen de les
// distinguer. Trente bits de hasard, et le cas n'existe plus.
const idAleatoire = () => Math.random().toString(36).slice(2, 8);

export function ajouterJoueur(st, nom) {
  const enCours = st.phase !== "lobby";
  const engagees = enCours && activeTeams(st).length ? activeTeams(st) : TEAMS;
  const compte = t => st.players.filter(p => p.team === t).length;
  const libres = engagees.filter(t => compte(t) < 3);
  if (!libres.length || st.players.length >= 9) return null;
  const team = libres.reduce((a, b) => (compte(a) <= compte(b) ? a : b));
  const pris = new Set(st.players.map(p => p.name.toLowerCase()));
  let name = nom;
  for (let i = 2; pris.has(name.toLowerCase()); i++) name = `${nom} ${i}`;
  const p = { id: "p" + Date.now().toString(36) + idAleatoire(), name, team };
  st.players.push(p);
  p.fig = figureParDefaut(st, p.id, team); // figure, chef et numéro libres
  if (st.mene) st.mene.left[p.id] = 0; // ses boules arrivent à la mène suivante
  return p;
}

// Reste-t-il une place à table ? En pleine partie, seules les équipes
// déjà engagées comptent : on n'ouvre pas une équipe en plein milieu.
function placeLibre(st) {
  if (!st || st.players.length >= 9) return false;
  const engagees = st.phase !== "lobby" && activeTeams(st).length ? activeTeams(st) : TEAMS;
  return engagees.some(t => st.players.filter(p => p.team === t).length < 3);
}

function newMene(st, firstTeam, num) {
  // Équipes de tailles différentes : même total de boules par équipe.
  // Ex. à 2 contre 3 avec 2 boules/joueur : le duo reçoit 3 boules chacun.
  // Plafond de 4 boules par joueur pour éviter les cas absurdes (1 contre 3).
  const teams = activeTeams(st);
  const maxTaille = Math.max(...teams.map(t => st.players.filter(p => p.team === t).length));
  const left = {};
  for (const t of teams) {
    const joueurs = st.players.filter(p => p.team === t);
    const total = st.boulesEach * maxTaille;
    joueurs.forEach((p, i) => {
      const part = Math.floor(total / joueurs.length) + (i < total % joueurs.length ? 1 : 0);
      left[p.id] = Math.min(4, part);
    });
  }
  st.mene = { num, firstTeam, cochonnet: null, boules: [], left };
}

// ---------- Physique ----------------------------------------------

// Le corps qui part du rond, tel que le jeu ET le bot le construisent.
// Pointé : la boule vole une part (volPoint) de sa portée puis retombe et
// roule ; la portée totale reste celle d'avant le lot 6 ter, pour ne pas
// dérégler la comparaison. En vol elle ne touche rien : on peut passer
// par-dessus une boule. Tir : elle vole jusqu'au point de chute et frappe
// sec. Cochonnet : même modèle, avec sa propre part en vol et sa vivacité.
export function corpsLance(T, genre, puissance, rad, sup) {
  const DEP = departDe(T);
  const dx = Math.sin(rad), dy = -Math.cos(rad);
  const L = loisDe(T);
  if (genre === "tir") {
    // La fronde garde la glisse qu'elle avait : c'est sa portée qu'on
    // conserve, pas sa balistique. Le roulé, lui, est bien le nouveau —
    // freinage constant — et on remonte la vitesse qu'il faut pour glisser
    // d'autant.
    const glisse = FRONDE_GLISSE * T.vTir;
    const airT = T.airTir(puissance);
    return { x: DEP.x, y: DEP.y, r: R_BOULE, mass: MASSE_BOULE, kind: "boule", tir: true,
             air: airT,
             chute: Math.min(1, Math.sqrt(2 * L.decBoule * glisse) / T.vTir),
             vz: (L.g * (airT / T.vTir)) / 2,
             vx: dx * T.vTir, vy: dy * T.vTir, ...sup };
  }
  // LA FRONDE sous les lois du lot 6 ter. Sa portée reste celle d'avant —
  // c'est tout ce qu'on lui demande —, et son vol aussi : on calcule
  // seulement ce que la boule doit garder au sol pour rouler ce qui reste,
  // à freinage constant.
  const coch = genre === "coch";
  const v0 = T.vPoint(puissance) * (coch ? T.cochVif : 1);
  const vol = coch ? T.volCoch : T.volPoint;
  const air = volFronde(v0, vol);
  const v = (1 - vol) * v0;
  const roule = Math.max(0, porteeFronde(v0, vol) - air);
  const dec = coch ? L.decCoch : L.decBoule;
  return { x: DEP.x, y: DEP.y, r: coch ? R_COCH : R_BOULE,
           mass: coch ? MASSE_COCH : MASSE_BOULE,
           kind: coch ? "coch" : "boule", air,
           chute: Math.min(1, Math.sqrt(2 * dec * roule) / v),
           // la fronde ne suit pas de balistique : on lui donne la cloche
           // symétrique de son temps de vol, juste pour le dessin
           vz: (L.g * (air / Math.max(1e-6, v))) / 2,
           vx: dx * v, vy: dy * v, ...sup };
}

// LE GESTE DE LA FRONDE, en fonction pure : du point de départ du glissé au
// couple (angle, force). Sortie du gestionnaire sans changer une opération,
// pour que `tests/visee.js` puisse prouver qu'elle n'a pas bougé.
export function gesteFronde(T, x0, y0, x, y) {
  const dx = x - x0, dy = y - y0;
  const len = Math.hypot(dx, dy);
  const A = T.angleMax;
  // un glissé à 40° de la verticale donne l'angle maximal du terrain :
  // la même amplitude de geste sert les deux terrains
  const brut = (Math.atan2(-dx, dy) * 180) / Math.PI;
  const angle = Math.round(Math.max(-A, Math.min(A, brut * (A / 40))));
  const power = Math.round(Math.max(25, Math.min(100, 25 + ((len - 24) / 190) * 75)));
  return { angle, power, valide: dy > 24 && len > 24 };
}

// ---------- Le lancer à la donnée ---------------------------------
// Le joueur ne règle plus de force : il pose l'endroit où la boule doit
// tomber et choisit la hauteur du coup. On calcule la vitesse qui l'y
// envoie, puis la boule roule selon le coup — beaucoup en roulette,
// presque pas en plombée.
//
// DEUX ÉCHELLES. Le prototype raisonne en mètres sur un terrain réaliste ;
// le jeu raisonne en pixels sur un terrain compressé, aux boules très
// grossies. Les DISTANCES suivent donc le terrain (un mètre du prototype
// vaut T.L/T.metres pixels) et la PRÉCISION suit la taille des boules
// (la dispersion s'exprime en rayons de boule) : ainsi le rapport entre
// le cercle de précision et la boule reste celui du prototype, quel que
// soit le terrain.
export const pxParMetre = T => T.L / T.metres;

// LES LOIS DU PROTOTYPE, reprises telles quelles (lot 6 ter). Jusqu'ici sa
// physique servait de référence de calibrage ; depuis le lot 6 ter, c'est
// elle qui tourne. Tout est en unités du prototype — mètres, secondes — et
// se convertit en pixels par image au dernier moment (`loisDe`).
const G_PROTO = 9.81;          // pesanteur (m/s²)
const R_PROTO = 0.045;         // rayon de la boule (m)
const DEC_PROTO = 1.55;        // freinage au roulé d'une boule (m/s²)
const DEC_COCH = 2.4;          // freinage au roulé du cochonnet (m/s²)
const LAND_PROTO = 0.9;        // part de vitesse horizontale perdue à la chute, × sin² de l'angle d'arrivée
const LAND_COCH = 0.6;         //   idem pour le cochonnet
const ARRET_PROTO = 0.03;      // sous cette vitesse, le corps s'arrête (m/s)
const CHOC_PROTO = 0.5;        // chocs mats
const REBOND_PROTO = 0.1;      // part de vitesse verticale rendue au rebond
const REBOND_COCH = 0.3;
const REBOND_MIN = 0.6;        // sous cette vitesse verticale, plus de rebond (m/s)
const MASSE_BOULE = 1, MASSE_COCH = 0.04;
const PAS_PHYS = 1 / 60;       // le pas de physique, fixe
export const PAS_MAX = 4;      // au plus quatre pas joués par image
// Les mêmes lois, dans les unités du moteur : pixels, et par image de
// 1/60 s. `dec` est un freinage par image² ; `arret`, une vitesse par image.
export function loisDe(T) {
  const pm = T.L / T.metres;
  return {
    pm,
    decBoule: (DEC_PROTO * pm) / 3600,
    decCoch: (DEC_COCH * pm) / 3600,
    arret: (ARRET_PROTO * pm) / 60,
    g: (G_PROTO * pm) / 3600,
    rebondMin: (REBOND_MIN * pm) / 60,
  };
}
const DEG = Math.PI / 180;

// Les deux postures du prototype : hauteur d'épaule, avancée de l'épaule,
// longueur de bras. La main se place à partir de l'angle de départ.
// `cote` : l'écart latéral de l'épaule droite. La boule ne part pas du
// centre du cercle mais de la MAIN — un peu en avant, un peu sur le côté,
// comme dans le prototype. C'est ce décalage qui fait qu'une boule lancée
// droit devant dérive un peu en roulant : elle arrive de biais.
const POSES_DONNEE = {
  accroupi: { epaule: 0.98, avance: 0.13, bras: 0.60, cote: 0.20 },
  debout:   { epaule: 1.40, avance: 0.08, bras: 0.68, cote: 0.21 },
};
// OÙ SE TROUVE LA MAIN AU LÂCHER, dans le repère du prototype : x à
// droite, z vers le fond, origine au centre du cercle. Le lanceur pivote
// pour que sa main pointe la cible — et comme la main n'est pas au centre,
// l'orientation dépend d'elle : le prototype résout ce petit point fixe en
// trois tours, on fait pareil, au même nombre de tours.
export function mainDe(coup, Lx, Lz) {
  const c = COUPS_DONNEE[coup], P = POSES_DONNEE[c.pose];
  const avance = P.avance + P.bras * Math.sin(c.theta), cote = P.cote;
  let psi = Math.atan2(Lx, Lz), x = cote, z = avance;
  for (let i = 0; i < 3; i++) {
    const co = Math.cos(psi), si = Math.sin(psi);
    x = cote * co + avance * si;
    z = -cote * si + avance * co;
    psi = Math.atan2(Lx - x, Lz - z);
  }
  return { x, z, psi, Dh: Math.hypot(Lx - x, Lz - z) };
}
// Les quatre coups, plus le cochonnet, qui a sa propre cloche (voir
// `volCochonnet`). `disp` est le facteur de dispersion en profondeur.
// `court` : le libellé du bouton. « Demi-portée » ne tient pas en 14 px sur
// un quart de rangée en 360 px — et les boutons de jeu gardent leur typo.
export const COUPS_DONNEE = {
  roulette: { nom: "Roulette",    court: "Roulette", theta: 6 * DEG,  pose: "accroupi", disp: 1.4 },
  demi:     { nom: "Demi-portée", court: "Demi",     theta: 32 * DEG, pose: "accroupi", disp: 1.7 },
  plombee:  { nom: "Plombée",     court: "Plombée",  theta: 60 * DEG, pose: "accroupi", disp: 2.1 },
  tir:      { nom: "Tir",         court: "Tir",      theta: 26 * DEG, pose: "debout",   disp: 1.4 },
  coch:     { nom: "Cochonnet",   court: "Cochonnet", theta: 46 * DEG, pose: "accroupi", disp: 1.7 },
};

// LE COCHONNET ne suit pas la balistique d'une boule : on le jette à la
// main, en cloche douce et plus lente, et il s'arrête un peu après l'endroit
// visé — pas tout de suite, mais pas loin, comme en vrai. Un dixième de la
// distance (60 cm pour une cible à 6 m, 1 m à 10 m), jamais plus de 1,20 m.
const COCH_ROULE = 0.10;        // part de la distance
const COCH_ROULE_MAX = 1.2;     // mètres, quoi qu'il arrive
const R_COCH_M = 0.02;          // rayon du cochonnet (m)
function volCochonnetDh(Dh0) {
  const c = COUPS_DONNEE.coch, P = POSES_DONNEE[c.pose], th = c.theta;
  const co = Math.cos(th), si = Math.sin(th);
  const haut = P.epaule - P.bras * co;
  const Dh = Math.max(0.2, Dh0), chute = haut - R_COCH_M;
  const v = Math.sqrt(G_PROTO * Dh * Dh / Math.max(0.05, 2 * co * co * (Dh * Math.tan(th) + chute)));
  // Le roulé du cochonnet est VOULU (lot 6 bis), pas déduit de sa chute :
  // `corpsDonnee` remonte la vitesse qu'il doit garder au sol pour
  // s'arrêter là après un freinage constant — v = √(2·a·d). On le compte
  // sur la distance au cercle, comme l'annonce le lot 6 bis.
  const D = Dh + P.avance + P.bras * si;
  const duree = Dh / (v * co);
  // `vz` ne sert pas au moteur (le cochonnet porte son `chute` tout fait)
  // mais au DESSIN : c'est lui qui donne la hauteur de la cloche.
  return { duree, roule: Math.min(COCH_ROULE_MAX, COCH_ROULE * D), chute: null,
           vz: Math.abs(v * si - G_PROTO * duree) };
}
export const volCochonnet = D => volDonnee("coch", D);
export const ORDRE_COUPS = ["roulette", "demi", "plombee", "tir"];

// Le vol du prototype, en forme close : pour une distance de chute D en
// mètres, la durée de vol et le roulé qui suit. Pas de table : la formule
// est directe, donc identique au bit près sur tous les appareils, sans
// l'erreur d'une interpolation. Elle reproduit la table de calibrage de
// l'ordre de mission au chiffre près.
// Le vol d'un coup pour une distance HORIZONTALE main → point de chute.
// C'est la grandeur du prototype (`vitesseVers` prend la distance de la
// main au point visé, décalage latéral de l'épaule compris) : s'en tenir à
// la distance au cercle fait voler la boule 0,6 % trop vite, et le roulé
// qui suit se trompe alors de vingt centimètres.
export function volDeLaMain(coup, Dh) {
  if (coup === "coch") return volCochonnetDh(Dh);
  const c = COUPS_DONNEE[coup], P = POSES_DONNEE[c.pose], th = c.theta;
  const co = Math.cos(th), si = Math.sin(th);
  const hauteur = P.epaule - P.bras * co;
  const chute = hauteur - R_PROTO;
  const v = Math.sqrt(G_PROTO * Dh * Dh / Math.max(0.05, 2 * co * co * (Dh * Math.tan(th) + chute)));
  const duree = Dh / (v * co);
  // angle d'arrivée : la chute mange une part de la vitesse horizontale
  const vy = Math.abs(v * si - G_PROTO * duree), vh = v * co;
  const beta = Math.atan2(vy, vh);
  // Ce que la chute laisse de la vitesse horizontale, puis le roulé qui
  // suit sous un freinage constant : les deux lois du prototype.
  const garde = 1 - LAND_PROTO * Math.sin(beta) ** 2;
  const apres = vh * garde;
  // `vz` : la vitesse verticale au contact, en m/s. C'est elle que le corps
  // emporte ; le moteur en tire l'angle d'arrivée, la perte et le rebond.
  return { duree, roule: (apres * apres) / (2 * DEC_PROTO), chute: garde, beta, vz: vy };
}
// La même, pour une distance mesurée depuis le CERCLE : c'est la forme
// qu'attendent le bot (`chutePour`) et les bancs.
export function volDonnee(coup, D) {
  const c = COUPS_DONNEE[coup], P = POSES_DONNEE[c.pose];
  return volDeLaMain(coup, D - (P.avance + P.bras * Math.sin(c.theta)));
}

// LA CONCENTRATION. Elle dépend du seul temps d'immobilité t : la main se
// pose (1,7 → 0,55 en 1,3 s), tient son palier jusqu'à 2,4 s, puis tremble
// (0,55 → 1,95 jusqu'à 4,6 s). Le battement la fait respirer.
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export function concentration(t) {
  const s = t < 1.3 ? lerp(1.7, 0.55, smooth(t / 1.3))
          : t < 2.4 ? 0.55
          : lerp(0.55, 1.95, smooth((t - 2.4) / 2.2));
  return s * (1 + 0.2 * Math.sin((2 * Math.PI * t) / 0.9));
}

// LA DISPERSION. La formule du prototype, en mètres, convertie à la fin :
// latéral = (0,06 + 0,018 · D) · s, profondeur = latéral × le facteur du
// coup. Une plombée tombe droit mais se juge mal en distance.
export function dispersion(T, distancePx, coup, s) {
  const pm = pxParMetre(T);
  const Dm = distancePx / pm;
  const lat = (0.06 + 0.018 * Dm) * s * pm;
  return { lat, prof: lat * COUPS_DONNEE[coup].disp };
}

// LE TIRAGE DU POINT DE CHUTE. Uniforme dans l'ellipse (rayon √u), grand
// axe le long de la direction du lancer. Il se fait UNE SEULE FOIS, sur
// l'appareil du lanceur, au moment du lancer — comme le bruit angulaire de
// la fronde. Jamais dans la simulation : les autres appareils rejouent le
// corps reçu.
export function tirerChute(T, cible, coup, s, rnd) {
  const r0 = rnd || Math.random;
  const DEP = departDe(T);
  const dx = cible.x - DEP.x, dy = cible.y - DEP.y;
  const D = Math.hypot(dx, dy);
  if (D < 1e-6) return { x: cible.x, y: cible.y };
  const { lat, prof } = dispersion(T, D, coup, s);
  const ux = dx / D, uy = dy / D;          // le long du lancer
  const r = Math.sqrt(r0()), a = r0() * 2 * Math.PI;
  const dp = Math.sin(a) * r * prof, dl = Math.cos(a) * r * lat;
  return { x: cible.x + ux * dp + uy * dl, y: cible.y + uy * dp - ux * dl };
}

// L'ÉTAT DU CERCLE et la concentration qui va avec, déduits de la seule
// visée. Doigt qui bouge — ou moins de 0,15 s d'immobilité — : grand
// cercle, s = 1,7. Ensuite la concentration commande, et sous 0,75 la main
// est posée. Pure, pour que le chronomètre et le banc lisent la même chose.
export function etatVisee(V) {
  if (!(V && V.drag && V.cible && V.ht > COTES_DU_GESTE.CONCENTRE_MIN)) return { etat: "libre", s: 1.7 };
  const s = concentration(V.ht);
  return { etat: V.ht < 2.4 ? (s < 0.75 ? "posee" : "serre") : (s < 0.75 ? "posee" : "tremble"), s };
}

// CE QUE LE CHRONOMÈTRE LANCE quand le temps est écoulé, pour le joueur
// dont c'est le tour SUR CET APPAREIL. Une cible posée est une intention :
// la boule part avec la visée de cet instant — la cible du moment, et la
// concentration du moment. Sans cible posée, ou à la fronde, on rend null :
// l'appelant lance au hasard, exactement comme avant.
export function lancerDuChrono(lancer, V, coup) {
  if (lancer !== "donnee" || !V || !V.cible) return null;
  return { coup, cible: { ...V.cible }, s: etatVisee(V).s };
}

// LE CORPS LANCÉ À LA DONNÉE. Même format que corpsLance : il part de
// departDe(T), vole jusqu'au point de chute (déjà tiré, en coordonnées
// terrain), puis roule. `point` ne descend jamais de l'écran : la
// conversion se fait à la frontière de l'interface.
export function corpsDonnee(T, coup, point, sup) {
  const DEP = departDe(T), pm = pxParMetre(T);
  const dx = point.x - DEP.x, dy = point.y - DEP.y;
  // D : la distance VISÉE, depuis le cercle — c'est elle que la balistique
  // du coup demande. Le vol, lui, part de la main.
  const D = Math.max(1, Math.hypot(dx, dy));
  const ux0 = dx / D, uy0 = dy / D;
  const coch = coup === "coch";
  const tir = coup === "tir";
  const L = loisDe(T);
  // LA MAIN, dans le repère du prototype, puis ramenée en pixels. Le vol
  // va de là jusqu'au point posé — d'où une arrivée légèrement de biais,
  // et un roulé qui dérive un peu, comme dans le prototype.
  const m = mainDe(coup, (point.x - DEP.x) / pm, (DEP.y - point.y) / pm);
  const mx = DEP.x + m.x * pm, my = DEP.y - m.z * pm;
  const air = Math.max(1, Math.hypot(point.x - mx, point.y - my));
  const ux = (point.x - mx) / air, uy = (point.y - my) / air;
  // la balistique se calcule sur la distance RÉELLEMENT volée, de la main
  // au point posé — décalage latéral compris, comme dans le prototype
  const { duree, chute, vz, roule } = volDeLaMain(coup, m.Dh);
  // En vol : la vitesse horizontale du prototype, sans arrondi — la
  // distance à parcourir divisée par la durée exacte du vol, en pixels par
  // image. Le compteur `air` s'épuise donc à l'endroit visé, à un
  // seizième d'image près (un demi-pixel). Arrondir la durée à l'image
  // entière coûtait huit millisecondes, soit dix centimètres d'écart avec
  // le prototype au milieu d'un tir. Le tir, lui, vole comme les autres
  // coups depuis le lot 6 ter — balistique à 26°, et non plus en ligne
  // droite à vitesse fixe.
  const v = air / Math.max(1 / 60, duree * 60);
  // LE TIR AU FER mord le sable un sous-pas AVANT le point posé. Sans ce
  // recul, une donnée posée sur une boule fait atterrir la boule tirée
  // pile sur le centre de la cible : le vecteur de séparation est alors
  // nul, le moteur ne voit plus personne s'approcher et ne pousse que par
  // décollement — la frappée bouge de 10 px au lieu de partir. Avec le
  // recul, la frappe est plein fer (la normale est l'inverse exact de la
  // vitesse) et la frappée part d'au moins 48 px. C'est aussi plus juste :
  // la boule touche la FACE de la cible, pas son centre.
  const vol = tir ? (air - v / T.subSteps) * (1 - 1e-9) : air - air * 1e-9;
  const corps = { x: mx, y: my, r: coch ? R_COCH : R_BOULE,
                  mass: coch ? MASSE_COCH : MASSE_BOULE,
                  kind: coch ? "coch" : "boule", air: vol,
                  vx: ux * v, vy: uy * v };
  if (tir) corps.tir = true;
  // Le cochonnet porte un facteur de chute tout fait (son roulé est voulu,
  // lot 6 bis) ; les boules portent leur vitesse verticale d'arrivée, et
  // c'est le moteur qui applique la loi — rebond compris.
  // Le cochonnet s'arrête où on le veut : on calcule au pixel près ce
  // qu'il doit garder de sa vitesse pour rouler juste ce qu'il faut. Sa
  // vitesse verticale, elle, ne sert qu'à dessiner sa cloche.
  corps.vz = (vz * pm) / 60;
  if (coch) corps.chute = Math.min(1, Math.sqrt(2 * L.decCoch * roule * pm) / v);
  return { ...corps, ...sup };
}

// LE LANCER À LA DONNÉE, de bout en bout : le point de chute est tiré ICI,
// une seule fois, sur l'appareil du lanceur, puis le corps en découle. Le
// jeu, les bots et les bancs passent tous par là — un seul chemin.
export function lancerDonnee(T, genre, cible, s, sup, rnd) {
  return corpsDonnee(T, genre, tirerChute(T, cible, genre, s, rnd), sup);
}


function makeBodies(st) {
  const m = st.mene;
  const bodies = m.boules.map(b => ({ ...b, r: R_BOULE, mass: 1, vx: 0, vy: 0, kind: "boule" }));
  if (m.cochonnet) bodies.push({ ...m.cochonnet, r: R_COCH, mass: MASSE_COCH, vx: 0, vy: 0, kind: "coch" });
  return bodies;
}

// LE PAS DE PHYSIQUE — un soixantième de seconde, toujours. Ce n'est plus
// « une image » : depuis le lot 6 ter, la boucle du lancer en exécute
// autant que le temps écoulé en contient. La suite des pas est donc la
// même sur tous les appareils, qu'ils affichent 60 images par seconde ou
// 30 ; seul le nombre d'états dessinés change.
//
// Les lois sont celles du prototype : en vol rien ne freine ; à la chute
// la vitesse horizontale perd sa part (`chute`, calculée du vrai angle
// d'arrivée) ; au sol le freinage est CONSTANT — 1,55 m/s² pour une boule,
// 2,4 pour le cochonnet — et tout s'arrête sous 3 cm/s. Les chocs sont
// mats (0,5), aux masses du prototype.
// LA CHUTE, comme dans `integrate`. La boule arrive sous un angle β : sa
// vitesse horizontale perd 0,9 sin²β (0,6 pour le cochonnet). Si ce qui
// reste de vitesse verticale dépasse 0,6 m/s après l'amorti du sable, elle
// REBONDIT — un second vol, plus court, qui se chute à son tour. C'est ce
// rebond qui fait qu'une plombée du prototype s'arrête seize centimètres
// au-delà du point posé, et qu'elle roule deux fois moins qu'on ne le
// croirait de sa seule chute.
//
// Le moteur ne connaît que le plan du terrain : la vitesse verticale au
// contact (`vz`, en pixels par image) voyage avec le corps, calculée au
// départ là où la balistique du coup est connue. Un corps qui porte un
// `chute` tout fait (le cochonnet, dont le roulé est voulu) suit ce
// facteur-là, une fois, sans rebondir.
function toucheLeSable(b, T, L) {
  const premier = !b.pose;
  b.pose = (b.pose || 0) + 1;      // le nombre de fois qu'elle a touché le sable
  if (b.chute !== undefined) {
    if (premier) { b.vx *= b.chute; b.vy *= b.chute; }
    return;
  }
  if (!(b.vz > 0)) return;
  const coch = b.kind === "coch";
  const vh = Math.hypot(b.vx, b.vy);
  const beta = Math.atan2(b.vz, vh);
  const garde = 1 - (coch ? LAND_COCH : LAND_PROTO) * Math.sin(beta) ** 2;
  b.vx *= garde; b.vy *= garde;
  const nb = b.vz * (coch ? REBOND_COCH : REBOND_PROTO);
  if (nb > L.rebondMin) {
    // UN REBOND : la boule repart pour 2·vz/g images de vol. Il est
    // toujours RASANT — son sommet vaut vz²/2g, soit trois centimètres au
    // plus, moins que le rayon d'une boule. Elle n'est donc pas « en
    // l'air » pour autant : elle peut encore en toucher une autre, comme
    // dans le prototype, où les chocs se jouent en trois dimensions.
    b.vz = nb;
    b.air = Math.hypot(b.vx, b.vy) * ((2 * nb) / L.g);
    b.rase = 1;
  } else { b.vz = 0; b.rase = 0; }
}

export function stepPhysics(bodies, T) {
  let moving = false;
  const n = T.subSteps; // sous-pas : pas de tunnel à haute vitesse
  const L = loisDe(T);
  for (let s = 0; s < n; s++) {
    for (const b of bodies) {
      if (b.air > 0) {
        // EN VOL : rien ne freine. Le dernier sous-pas s'arrête PILE au
        // point de chute — la boule tombe là où on l'a posée, au pixel
        // près, quelle que soit la vitesse.
        const pas = Math.hypot(b.vx, b.vy) / n;
        if (pas >= b.air) {
          const k = pas > 0 ? b.air / pas : 0;
          b.x += (b.vx / n) * k; b.y += (b.vy / n) * k;
          b.air = 0;
          toucheLeSable(b, T, L);
        } else {
          b.x += b.vx / n; b.y += b.vy / n;
          b.air -= pas;
        }
      } else {
        // AU SOL : freinage constant, puis on avance. L'ordre est celui du
        // prototype (`integrate`), sans quoi le dernier pas serait trop long.
        const v = Math.hypot(b.vx, b.vy);
        if (v < L.arret) { b.vx = 0; b.vy = 0; }
        else {
          const dec = (b.kind === "coch" ? L.decCoch : L.decBoule) / n;
          const f = Math.max(0, v - dec) / v;
          b.vx *= f; b.vy *= f;
          b.x += b.vx / n; b.y += b.vy / n;
        }
      }
      if (b.kind === "coch") { // le cochonnet rebondit sur les bords
        if (b.x < b.r) { b.x = b.r; b.vx *= -0.5; }
        if (b.x > T.W - b.r) { b.x = T.W - b.r; b.vx *= -0.5; }
        if (b.y < b.r) { b.y = b.r; b.vy *= -0.5; }
        if (b.y > T.L - b.r) { b.y = T.L - b.r; b.vy *= -0.5; }
      } else {
        // Une boule qui touche une ligne — fond ou côtés, tracées à 4 px du
        // bord — est morte. Elle garde sa vitesse et roule encore, sans
        // plus toucher personne, jusqu'à buter sur la planche hors-jeu.
        if (!b.dead && (b.y < b.r + 4 || b.x < b.r + 4 || b.x > T.W - b.r - 4 || b.y > T.L + b.r)) b.dead = true;
        if (b.dead) {
          const xmin = -HORS_G + b.r, xmax = T.W + HORS_G - b.r;
          const ymin = -HORS_H + b.r, ymax = T.L + HORS_B - b.r;
          if (b.x < xmin) { b.x = xmin; b.vx = 0; } else if (b.x > xmax) { b.x = xmax; b.vx = 0; }
          if (b.y < ymin) { b.y = ymin; b.vy = 0; } else if (b.y > ymax) { b.y = ymax; b.vy = 0; }
        }
      }
    }
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], c = bodies[j];
        if (a.dead || c.dead) continue;
        if ((a.air > 0 && !a.rase) || (c.air > 0 && !c.rase)) continue;
        const dx = c.x - a.x, dy = c.y - a.y;
        const d = Math.hypot(dx, dy), min = a.r + c.r;
        if (d > 0 && d < min) {
          // LE CHOC DU PROTOTYPE (`collide`) : on sépare au prorata des
          // masses inverses, puis on échange l'impulsion d'un choc mat.
          const nx = dx / d, ny = dy / d;
          const ia = 1 / a.mass, ic = 1 / c.mass, pen = min - d;
          a.x -= (nx * pen * ia) / (ia + ic); a.y -= (ny * pen * ia) / (ia + ic);
          c.x += (nx * pen * ic) / (ia + ic); c.y += (ny * pen * ic) / (ia + ic);
          const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rel < 0) {
            const imp = (-(1 + CHOC_PROTO) * rel) / (ia + ic);
            a.vx -= imp * ia * nx; a.vy -= imp * ia * ny;
            c.vx += imp * ic * nx; c.vy += imp * ic * ny;
            moving = true;
          }
        }
      }
    }
  }
  for (const b of bodies) {
    if (b.air > 0 || Math.hypot(b.vx, b.vy) >= L.arret) moving = true;
  }
  return moving;
}

// ---------- Le bot ------------------------------------------------
// Il joue comme un joueur : il essaie des lancers dans sa tête avec la
// vraie physique, garde le meilleur, puis tremble selon son niveau. Tout
// se passe sur l'appareil qui l'héberge ; le lancer part ensuite par le
// chemin normal, si bien que les autres appareils le rejouent sans rien
// savoir de sa réflexion.

// `s` : la concentration FIXE de la main du bot — c'est tout son tremblement,
// puisqu'il joue à la donnée. 0,55 est le palier d'un joueur qui tient sa
// main ; 1,7 est une main qui bouge encore. `grille` et `affine` règlent la
// largeur de sa recherche.
const NIVEAUX_BOT = {
  fanny:    { nom: "Fanny",   sous: "débutante",  grille: 4, affine: 0, s: 1.5,  tire: false },
  pointeur: { nom: "Pointeur", sous: "correct",   grille: 6, affine: 1, s: 0.8,  tire: true },
  fada:     { nom: "Fada",    sous: "chirurgical", grille: 8, affine: 2, s: 0.55, tire: true },
};
const ORDRE_BOTS = ["fanny", "pointeur", "fada"];
// Pour le dé de l'accueil : de quoi se trouver un prénom d'ici en un geste.
// Tout cet aléa reste hors de la simulation.
const PRENOMS_PROVENCE = ["Marius", "Fanny", "César", "Panisse", "Honorine", "Escartefigue",
  "Titin", "Félicie", "Ugolin", "Manon", "Angèle", "Galinette", "Baptistin", "Mireille",
  "Fernand", "Toinou", "Zézé", "Rosette", "Jeannot", "Aurore", "Lisette", "Paulin", "Amédée",
  "Clémence", "Tonin", "Norine", "Estelle", "Frédéri"];
const MOTS_CODE = ["APERO", "PASTIS", "CIGALE", "PLATANE", "BOULE", "CARREAU", "MISTRAL",
  "SOLEIL", "FANNY", "PETANQUE", "CALANQUE", "GARRIGUE"];
const prenomAleatoire = () => PRENOMS_PROVENCE[Math.floor(Math.random() * PRENOMS_PROVENCE.length)];
const codeAleatoire = () => MOTS_CODE[Math.floor(Math.random() * MOTS_CODE.length)]
  + String(10 + Math.floor(Math.random() * 90));
const lienPartie = code => `${location.origin}${location.pathname}?partie=${encodeURIComponent(code)}`;
// De quoi baptiser les bots sans jamais tomber deux fois sur le même
const PRENOMS_BOT = ["Marius", "Panisse", "César", "Escartefigue", "Honorine",
                     "Titin", "Félicie", "Gervais", "Ugolin"];

// Qui mène la partie (salon, propositions, coups des bots) : le premier
// joueur humain ; si la table n'a plus que des bots, le premier joueur
// qui s'est fait remplacer — son appareil est encore là.
export function meneurDe(st) {
  if (!st) return null;
  return st.players.filter(p => !p.bot)[0] || st.players.filter(p => p.remplace)[0] || null;
}

// Un bot n'a pas d'appareil : quel client exécute son tour ? L'hôte s'il
// est là, sinon n'importe quel client passé un délai de grâce — le
// premier qui écrit gagne, comme pour le chronomètre. Vaut pour tous les
// bots : ajoutés au salon, arrivés en cours de partie, ou remplaçant un
// joueur parti (même un hôte remplacé joue alors pour son propre bot).
const GRACE_BOT_MS = 3000;
export function doitJouerPourLeBot(st, meId, depuisMs) {
  if (!st || st.phase !== "playing") return false;
  const id = nextToPlay(st);
  const lui = id && st.players.find(p => p.id === id);
  if (!lui || !lui.bot) return false;
  if (st.enCours) return false; // un lancer est déjà annoncé, on n'en fait pas un second
  const hote = meneurDe(st);
  return hote && hote.id === meId ? true : depuisMs >= GRACE_BOT_MS;
}

// Rejoue un lancer dans le vide : mêmes corps, même physique, mais rien
// n'est affiché ni enregistré.
export function simulerCoup(st, T, team, angle, power, mode) {
  const bodies = makeBodies(st);
  const rad = (angle * Math.PI) / 180;
  const genre = !st.mene.cochonnet ? "coch" : mode === "tir" ? "tir" : "point";
  bodies.push(corpsLance(T, genre, power, rad, genre === "coch" ? {} : { team }));
  let n = 0;
  while (stepPhysics(bodies, T) && n++ < 900) {}
  return bodies;
}
// Le même, à la donnée : le bot pose un point de chute, sans dispersion.
// Sa main tremblera après, au lancer.
export function simulerDonnee(st, T, team, coup, cible) {
  const bodies = makeBodies(st);
  const genre = !st.mene.cochonnet ? "coch" : coup;
  bodies.push(corpsDonnee(T, genre, cible, genre === "coch" ? {} : { team }));
  let n = 0;
  while (stepPhysics(bodies, T) && n++ < 900) {}
  return bodies;
}

// À quelle distance du cercle faut-il POSER la boule pour qu'elle s'arrête
// à `d` ? On inverse « chute + roulé », qui croît avec la chute. C'est de
// l'arithmétique, pas de la simulation : vingt dichotomies coûtent moins
// qu'un seul lancer rejoué, et le bot peut ensuite chercher là où ça compte.
export function chutePour(T, coup, d) {
  const pm = pxParMetre(T);
  const arret = air => air + volDonnee(coup, air / pm).roule * pm;
  let lo = pm, hi = Math.max(lo + 1, Math.min(d, departDe(T).y));
  if (arret(lo) >= d) return lo;
  if (arret(hi) <= d) return hi;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (arret(m) < d) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// Ce que vaut un tapis de boules pour l'équipe qui vient de jouer
function noterTapis(bodies, T, team) {
  const coch = bodies.find(b => b.kind === "coch");
  if (!coch) return -1e9;
  const ech = T.L / 520; // un grand terrain, de grandes distances
  const d = b => dist(b, coch) / ech;
  const vivantes = bodies.filter(b => b.kind === "boule" && !b.dead);
  const nous = vivantes.filter(b => b.team === team);
  const eux = vivantes.filter(b => b.team !== team);
  const dNous = nous.length ? Math.min(...nous.map(d)) : 1e4;
  const dEux = eux.length ? Math.min(...eux.map(d)) : 1e4;
  const pour = nous.filter(b => d(b) < dEux).length;   // boules qui marquent
  const contre = eux.filter(b => d(b) < dNous).length; // boules encaissées
  return (pour - contre) * 60 - Math.min(dNous, 300) * 0.9 + Math.min(dEux, 300) * 0.35;
}

// Ouvrir la mène : ni trop court (à refaire), ni au fond, ni sur le bord
function noterCochonnet(bodies, T) {
  const coch = bodies.find(b => b.kind === "coch");
  const DEP = departDe(T);
  const d = Math.hypot(coch.x - DEP.x, coch.y - DEP.y);
  const ech = T.L / 520;
  if (d < T.cochMin * 1.03) return -1e4 + d; // lancer nul, on recommence
  const cible = (T.cochMin + (T.cochMax || T.cochMin * 1.5)) / 2;
  return -Math.abs(d - cible) / ech - (Math.abs(coch.x - T.W / 2) / ech) * 0.4;
}

// LA ZONE DE CHUTE d'un coup : l'endroit où la boule doit TOMBER pour
// s'arrêter au cochonnet. C'est là que la caméra de visée du grand terrain
// doit regarder — pas sur le cochonnet, qui n'est l'endroit où l'on pose
// que pour la plombée. La roulette se pose près du cercle de lancer, la
// demi-portée vers le milieu, la plombée juste devant le cochonnet, et le
// tir sur la boule adverse qu'on veut déloger.
//
// Sans cette conversion, la roulette était INJOUABLE sur le grand terrain :
// sa plage utile (1 à 2 m de chute) tombait hors de la fenêtre de visée,
// qui ne montrait que les deux mètres autour du cochonnet (lot 4).
export function zoneDeChute(T, mene, coup) {
  const DEP = departDe(T);
  const coch = mene && mene.cochonnet;
  if (!coch) {
    // Phase cochonnet : ni cible ni cochonnet à regarder. On vise le milieu
    // de la zone légale, celle-là même que la mini-carte grave en creux.
    const vise = (T.cochMin + (T.cochMax || T.cochMin * 1.5)) / 2;
    return { x: DEP.x, y: DEP.y - chutePour(T, "coch", vise) };
  }
  if (coup === "tir") {
    // le tir se pose SUR une boule : celle qui gêne le plus, la plus proche
    const adverses = (mene.boules || []).filter(b => !b.dead);
    if (adverses.length) {
      let best = adverses[0], d = Infinity;
      for (const b of adverses) {
        const e = Math.hypot(b.x - coch.x, b.y - coch.y);
        if (e < d) { d = e; best = b; }
      }
      return { x: best.x, y: best.y };
    }
    return { x: coch.x, y: coch.y };
  }
  const dx = coch.x - DEP.x, dy = coch.y - DEP.y;
  const d0 = Math.max(1, Math.hypot(dx, dy));
  const chute = chutePour(T, coup === "coch" ? "demi" : coup, d0);
  return { x: DEP.x + (dx / d0) * chute, y: DEP.y + (dy / d0) * chute };
}

// LE COUP DU BOT, à la donnée. Il joue toujours ainsi, quel que soit le
// réglage de l'appareil qui l'héberge : c'est le coup du jeu, pas celui de
// l'hôte. Il cherche comme avant — des essais rejoués dans sa tête, la
// meilleure note l'emporte — mais sur un couple (coup, point de chute).
//
// Les points essayés : le long de la ligne qui va du cercle au cochonnet,
// à plusieurs distances d'ARRÊT, avec des décalages latéraux. Pour chaque
// distance d'arrêt voulue, `chutePour` donne la chute correspondante au
// coup choisi — inutile de balayer les chutes à l'aveugle. Pour le tir,
// les points visés sont les boules adverses elles-mêmes.
export function coupDuBot(st, T, joueur) {
  const niv = NIVEAUX_BOT[joueur.niveau] || NIVEAUX_BOT.pointeur;
  const ouvre = !st.mene.cochonnet;
  const DEP = departDe(T);
  const noter = ouvre
    ? bodies => noterCochonnet(bodies, T)
    : bodies => noterTapis(bodies, T, joueur.team);
  // Le grand terrain simule douze sous-pas par image : on y cherche moins
  // large, sinon le bot fige l'appareil le temps de réfléchir.
  const g = T.camera ? Math.max(3, niv.grille - 3) : niv.grille;
  const affine = T.camera ? Math.min(1, niv.affine) : niv.affine;
  const borne = p => ({
    x: Math.max(R_BOULE + 4, Math.min(T.W - R_BOULE - 4, p.x)),
    y: Math.max(R_BOULE + 4, Math.min(DEP.y - pxParMetre(T), p.y)),
  });
  let best = null;
  const essayer = (coup, p) => {
    const cible = borne(p);
    const note = noter(simulerDonnee(st, T, joueur.team, coup, cible));
    if (!best || note > best.note) best = { coup, cible, note };
  };

  if (ouvre) {
    // Ouvrir la mène : une seule trajectoire, on cherche la distance.
    const vise = (T.cochMin + (T.cochMax || T.cochMin * 1.5)) / 2;
    const n = Math.max(4, g + 2);
    const lats = (T.camera || niv.grille < 6) ? [0] : [0, -1, 1];
    for (let i = 0; i < n; i++) {
      const d = vise * (0.8 + (0.45 * i) / (n - 1));
      const chute = chutePour(T, "coch", d);
      for (const lat of lats) essayer("coch", { x: DEP.x + lat * T.W * 0.12, y: DEP.y - chute });
    }
  } else {
    const coch = st.mene.cochonnet;
    const dx = coch.x - DEP.x, dy = coch.y - DEP.y;
    const d0 = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / d0, uy = dy / d0;          // vers le cochonnet
    const px = uy, py = -ux;                   // et sa perpendiculaire
    const latMax = Math.min(T.W * 0.18, 5 * R_BOULE);
    // Les décalages latéraux essayés. Sur le grand terrain, la largeur ne
    // pèse presque rien devant la longueur : on n'y balaie que l'axe, et
    // c'est l'affinage qui va chercher les côtés. Fanny, elle, ne balaie
    // jamais large — c'est une débutante, et c'est aussi ce qui garde le
    // coût de sa réflexion sous celui de l'ancien cerveau.
    const lats = (T.camera || niv.grille < 6) ? [0] : [0, -1, 1];
    // Pointer : on vise une distance d'ARRÊT autour du cochonnet, et on
    // laisse chutePour trouver où poser la boule pour chaque coup.
    for (const coup of ["roulette", "demi", "plombee"]) {
      for (let i = 0; i < g; i++) {
        const d = d0 * (0.86 + (0.26 * i) / Math.max(1, g - 1));
        const chute = chutePour(T, coup, d);
        for (const k of lats) {
          essayer(coup, { x: DEP.x + ux * chute + px * k * latMax,
                          y: DEP.y + uy * chute + py * k * latMax });
        }
      }
    }
    // Tirer : la donnée se pose SUR la boule adverse — c'est le tir au fer.
    const adverses = st.mene.boules.filter(b => b.team !== joueur.team && !b.dead);
    if (niv.tire && adverses.length) {
      const proches = adverses
        .map(b => ({ b, d: Math.hypot(b.x - coch.x, b.y - coch.y) }))
        .sort((a, c) => a.d - c.d).slice(0, T.camera ? 2 : 3);
      const kts = T.camera ? [0] : [0, -0.5, 0.5];
      for (const { b } of proches) {
        for (const k of kts) essayer("tir", { x: b.x + px * k * R_BOULE, y: b.y + py * k * R_BOULE });
      }
    }
  }

  // puis on resserre autour du meilleur essai
  let pas = ouvre ? T.L * 0.05 : Math.min(T.L * 0.04, 4 * R_BOULE);
  for (let k = 0; k < affine; k++) {
    pas /= 2;
    const b = best;
    for (const ddx of [-1, 0, 1]) for (const ddy of [-1, 0, 1]) {
      if (ddx || ddy) essayer(b.coup, { x: b.cible.x + ddx * pas, y: b.cible.y + ddy * pas });
    }
  }
  // Sa main tremble ensuite, à concentration fixe : c'est tout son niveau.
  // Le tirage du point de chute, lui, se fait au lancer — une seule fois.
  return { coup: best.coup, cible: best.cible, s: niv.s };
}

// ---------- Ambiance sonore ---------------------------------------

let audioCtx = null;
let cigaleNodes = null;
let ambianceNodes = null;
let ivresseAudio = 0;

// Chez l'équipe arrosée, tout l'univers sonore ralentit et ondule :
// cigales comme musique d'ambiance
function appliquerIvresseAuxSources() {
  if (!audioCtx) return;
  for (const ens of [cigaleNodes, ambianceNodes]) {
    if (!ens) continue;
    for (const s of ens.srcs) {
      if (!s.playbackRate) continue;
      const base = s._base || (s._base = s.playbackRate.value);
      s.playbackRate.value = base * (1 - 0.045 * ivresseAudio);
      if (!s._wob) {
        const w = audioCtx.createOscillator();
        w.frequency.value = 0.35;
        const wg = audioCtx.createGain(); wg.gain.value = 0;
        w.connect(wg); wg.connect(s.playbackRate); w.start();
        s._wob = wg;
        ens.wobs.push(w);
      }
      s._wob.gain.value = 0.022 * ivresseAudio;
    }
  }
}
function reglerIvresseCigales(niveau) {
  ivresseAudio = niveau;
  appliquerIvresseAuxSources();
}

async function demarrerCigales() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioCtx = audioCtx || new AC();
  audioCtx.resume();
  arreterCigales(); // pas de doublon si déjà en cours
  const master = audioCtx.createGain();
  master.gain.value = 0.35;
  master.connect(audioCtx.destination);
  cigaleNodes = { master, srcs: [], wobs: [] };
  // 1) Un vrai enregistrement si un fichier cigales.mp3 est posé à côté de la page
  try {
    const r = await fetch("cigales.mp3");
    if (r.ok) {
      const buf = await audioCtx.decodeAudioData(await r.arrayBuffer());
      if (!cigaleNodes) return true; // coupé entre-temps
      const src = audioCtx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const g = audioCtx.createGain(); g.gain.value = 0.8;
      src.connect(g); g.connect(master);
      src.start();
      cigaleNodes.srcs.push(src);
      appliquerIvresseAuxSources();
      return true;
    }
  } catch {}
  if (!cigaleNodes) return true;
  // 2) Sinon, synthèse : crécelle de clics résonnants dans les aigus
  const sr = audioCtx.sampleRate;
  const dur = 3;
  const buf = audioCtx.createBuffer(1, sr * dur, sr);
  const d = buf.getChannelData(0);
  const clicRate = 105;          // ~105 clics/s : la stridulation
  const groupHz = 13 / dur;      // 13 cycles exacts -> boucle sans couture
  let t = 0;
  while (t < dur) {
    const i0 = Math.floor(t * sr);
    const amp = 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * groupHz * t));
    const decay = sr * 0.0012;
    for (let n = 0; n < sr * 0.004 && i0 + n < d.length; n++) {
      d[i0 + n] += (Math.random() * 2 - 1) * Math.exp(-n / decay) * amp;
    }
    t += (1 / clicRate) * (0.92 + Math.random() * 0.16); // léger tremblé naturel
  }
  const uneCigale = (vitesse) => {
    const src = audioCtx.createBufferSource();
    src.buffer = buf; src.loop = true; src.playbackRate.value = vitesse;
    const hp = audioCtx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 4200;
    const bp = audioCtx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 8200; bp.Q.value = 2.2;
    const g = audioCtx.createGain(); g.gain.value = 0.4;
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master);
    src.start(audioCtx.currentTime + Math.random() * 0.7);
    cigaleNodes.srcs.push(src);
  };
  uneCigale(1); uneCigale(1.06); // deux cigales légèrement décalées
  appliquerIvresseAuxSources();
  return true;
}

function arreterCigales() {
  if (!cigaleNodes) return;
  const n = cigaleNodes;
  cigaleNodes = null;
  try {
    n.master.gain.value = 0;
    for (const s of n.srcs) s.stop();
    for (const s of n.wobs || []) s.stop();
  } catch {}
}

// Piste musicale superposée : joue en boucle musique.mp3 (ou ambiance.mp3)
async function demarrerAmbiance() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioCtx = audioCtx || new AC();
  audioCtx.resume();
  arreterAmbiance(); // pas de doublon si déjà en cours
  const master = audioCtx.createGain();
  master.gain.value = 0.4;
  master.connect(audioCtx.destination);
  ambianceNodes = { master, srcs: [], wobs: [] };
  try {
    let r = await fetch("musique.mp3");
    if (!r.ok) r = await fetch("ambiance.mp3");
    if (!r.ok) throw 0;
    const buf = await audioCtx.decodeAudioData(await r.arrayBuffer());
    if (!ambianceNodes) return true; // coupée entre-temps
    const src = audioCtx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = audioCtx.createGain(); g.gain.value = 0.8;
    src.connect(g); g.connect(master);
    src.start();
    ambianceNodes.srcs.push(src);
    appliquerIvresseAuxSources();
    return true;
  } catch {
    arreterAmbiance();
    return false; // pas de fichier sur le dépôt
  }
}

function arreterAmbiance() {
  if (!ambianceNodes) return;
  const n = ambianceNodes;
  ambianceNodes = null;
  try {
    n.master.gain.value = 0;
    for (const s of n.srcs) s.stop();
    for (const s of n.wobs || []) s.stop();
  } catch {}
}

// ---------- Synchronisation via Firebase Realtime Database --------

const DB_URL = "https://petanque-a12e0-default-rtdb.europe-west1.firebasedatabase.app";

// Firebase ne stocke pas les tableaux vides ni les valeurs null :
// on remet les champs attendus en place après lecture.
export function normalize(st) {
  if (!st) return null;
  st.players = st.players || [];
  st.scores = st.scores || { A: 0, B: 0, C: 0 };
  st.drinks = st.drinks || { A: 0, B: 0, C: 0 };
  st.tourneePending = st.tourneePending || null;
  st.absents = st.absents || {}; // lancers manqués d'affilée, par joueur
  st.sansTournee = !!st.sansTournee; // option de l'hôte : ni tournées ni ivresse
  st.enCours = !!st.enCours; // un lancer est annoncé mais pas encore joué jusqu'au bout
  st.sansCris = !!st.sansCris; // option de l'hôte : plus de cris du Sud
  st.lastTournee = st.lastTournee || null;
  st.streak = st.streak || null;
  // MIGRATION. Il n'y a plus qu'un terrain. Une partie enregistrée sur
  // l'ancien classique (340 × 520) ou l'ancien long (640 × 2750) passe sur
  // la place : on remet la clé, et on remet les corps à l'échelle du
  // nouveau terrain pour qu'ils restent là où ils étaient, en proportion.
  if (st.terrain !== TERRAIN_UNIQUE) {
    const avant = ANCIENS_TERRAINS[st.terrain] || ANCIENS_TERRAINS.classique;
    const T = TERRAINS[TERRAIN_UNIQUE];
    const kx = T.W / avant.W, ky = T.L / avant.L;
    const remettre = b => { if (b) { b.x *= kx; b.y *= ky; } return b; };
    if (st.mene) {
      (st.mene.boules || []).forEach(remettre);
      remettre(st.mene.cochonnet);
    }
    if (st.replay && st.replay.before) {
      (st.replay.before.boules || []).forEach(remettre);
      remettre(st.replay.before.cochonnet);
    }
    st.replay = null;   // le corps annoncé n'a plus de sens à cette échelle
    st.terrain = TERRAIN_UNIQUE;
  }
  st.cible = CIBLES.includes(st.cible) ? st.cible : TARGET; // points pour gagner
  // La pause n'est permise que si la partie est EXPLICITEMENT privée.
  // Marqueur absent = pas de pause : un oubli ne peut pas ouvrir la porte.
  st.privee = st.privee === true;
  // { par: id du joueur, tour: clé du tour } — jamais d'horodatage : chaque
  // appareil mesure la pause à sa propre horloge, comme il mesure le tour.
  st.pause = st.pause && st.pause.par ? { par: st.pause.par, tour: st.pause.tour || "" } : null;
  // Chaque joueur porte sa figure DANS L'ÉTAT DE PARTIE — jamais dans le
  // navigateur : l'invité la rechoisit à chaque partie, c'est délibéré.
  for (const p of st.players) {
    if (!figureValide(p.fig) || !Number.isInteger(p.fig.num)) p.fig = figureParDefaut(st, p.id, p.team);
  }
  // Un numéro en double ne doit jamais survivre à une reprise d'état
  const vus = new Set();
  for (const p of st.players) {
    if (vus.has(p.fig.num)) p.fig.num = numeroLibre(st, p.id) || p.fig.num;
    vus.add(p.fig.num);
  }
  if (st.mene) {
    st.mene.boules = st.mene.boules || [];
    st.mene.left = st.mene.left || {};
    st.mene.cochonnet = st.mene.cochonnet || null;
  }
  if (st.replay && st.replay.before) {
    st.replay.before.boules = st.replay.before.boules || [];
    st.replay.before.cochonnet = st.replay.before.cochonnet || null;
  }
  return st;
}

async function loadGame(code) {
  try {
    const r = await fetch(`${DB_URL}/petanque/${encodeURIComponent(code)}.json`);
    if (!r.ok) return null;
    return normalize(await r.json());
  } catch { return null; }
}
// Numéro de version : l'horodatage, mais jamais en dessous de la version
// de départ + 1 — deux téléphones aux horloges décalées ne doivent pas
// se faire ignorer mutuellement leurs états comme « périmés ». `plancher`
// monte encore la barre : le résultat d'un lancer s'en sert pour passer
// au-dessus de tout ce que l'appareil a vu passer (voir `commit`).
export function revSuivante(rev, plancher = 0) {
  return Math.max(Date.now(), (rev || 0) + 1, plancher || 0);
}
// Écrire l'état tel quel, version comprise.
async function ecrireGame(code, st) {
  try {
    const r = await fetch(`${DB_URL}/petanque/${encodeURIComponent(code)}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(st),
    });
    return r.ok;
  } catch { return false; }
}
async function saveGame(code, st) {
  st.rev = revSuivante(st.rev);
  return ecrireGame(code, st);
}

// ---------- La réservation d'un lancer (lot 6 sexies) ----------------
// Deux appareils peuvent lancer LA MÊME boule au même moment : le lancer
// automatique d'un absent contre l'absent qui lance au dernier moment, un
// bot lancé par l'hôte et par un autre appareil. Il faut un arbitre, et
// ce ne peut pas être l'horloge des téléphones : elles sont décalées, et
// l'ordre dans lequel deux écritures PARTENT n'est pas celui dans lequel
// elles ARRIVENT. L'arbitre, c'est Firebase : au lâcher, chaque appareil
// tente d'écrire sa fiche à une place qui n'accepte qu'UNE écriture
// (`if-match: null_etag` : la requête ne passe que si la place est vide).
// Le premier arrivé l'obtient ; les autres reçoivent un refus (412) qui
// contient la fiche du gagnant — donc son lancer, à rejouer.
//
// La place porte la version de l'état d'où part le lancer : deux
// appareils qui lancent depuis le même tapis visent la même place. Elle
// vit HORS du nœud de la partie, que `saveGame` réécrit en entier — mais
// SOUS `petanque/`, à côté de lui : les règles de la base n'ouvrent que
// cette branche (vérifié le 17 décembre 2026 : une place à la racine est
// refusée, 401). Le préfixe est en minuscules, et un code de partie est
// toujours mis en majuscules : aucune partie ne peut porter ce nom.
const PREFIXE_LANCERS = "lancers-";
const urlLancers = (code, cle) =>
  `${DB_URL}/petanque/${encodeURIComponent(PREFIXE_LANCERS + code)}` +
  (cle === undefined ? "" : `/${encodeURIComponent(cle)}`) + ".json";
export const jetonNeuf = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

// Une requête qui ne répond pas ne doit pas retenir le verdict sans fin.
async function requeteBornee(url, opts, ms) {
  if (typeof AbortController === "undefined") return fetch(url, opts);
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ac.signal }); }
  finally { clearTimeout(t); }
}

// Le verdict :
//   { verdict: "gagne" }                 — la place est à nous ;
//   { verdict: "perdu", gagnant: fiche } — un autre l'avait déjà : sa fiche ;
//   { verdict: "sans-arbitre", raison }  — Firebase n'a pas pu trancher
//     (règles de la base, réseau coupé, fiche illisible). Le lancer vaut
//     alors comme avant ce lot : on ne bloque jamais une partie faute
//     d'arbitre.
// Seul un refus EXPLICITE, avec la fiche d'un autre lancer du même tour,
// fait un perdant.
// Chaque essai a six secondes pour répondre : une réponse lente reste une
// réponse, et celle-ci vaut d'être attendue — sur la vraie base, un refus
// met déjà une seconde et demie à revenir par un réseau à 800 ms.
export async function reserverLancer(code, cle, fiche, { essais = 2, delai = 6000, pause = 500 } = {}) {
  const url = urlLancers(code, cle);
  let raison = "réseau";
  for (let i = 0; i < essais; i++) {
    if (i) await new Promise(r => setTimeout(r, pause));
    try {
      const r = await requeteBornee(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "if-match": "null_etag" },
        body: JSON.stringify(fiche),
      }, delai);
      if (r.ok) return { verdict: "gagne" };
      if (r.status === 412) {
        // Le refus contient la valeur en place. Si elle ne se lit pas, on
        // va la chercher : c'est elle qui dit QUI a gagné.
        let tenue = null;
        try { tenue = await r.json(); } catch {}
        if (!tenue || typeof tenue !== "object") {
          try { const l = await requeteBornee(url, {}, delai); if (l.ok) tenue = await l.json(); } catch {}
        }
        // Notre propre fiche : un premier essai était bien arrivé, c'est
        // sa réponse qui s'était perdue.
        if (tenue && tenue.jeton === fiche.jeton) return { verdict: "gagne" };
        if (tenue && tenue.thrown && tenue.tour === fiche.tour) return { verdict: "perdu", gagnant: tenue };
        return { verdict: "sans-arbitre", raison: "fiche illisible ou d'un autre tour" };
      }
      // Les règles de la base refusent la place, ou la requête est mal
      // formée : insister n'y changera rien.
      if (r.status >= 400 && r.status < 500) return { verdict: "sans-arbitre", raison: "refus " + r.status };
      raison = "erreur " + r.status;
    } catch { raison = "réseau"; }
  }
  // DERNIER RECOURS : lire la place. Une lecture simple passe là où
  // l'écriture conditionnelle n'a pas rendu de réponse lisible (un
  // navigateur peut refuser de montrer un refus) — et la place, elle, dit
  // toujours qui la tient.
  try {
    const l = await requeteBornee(url, {}, delai);
    if (l.ok) {
      const tenue = await l.json();
      if (tenue && tenue.jeton === fiche.jeton) return { verdict: "gagne" };
      if (tenue && tenue.thrown && tenue.tour === fiche.tour) return { verdict: "perdu", gagnant: tenue };
    }
  } catch {}
  return { verdict: "sans-arbitre", raison };
}

// Nouvelle partie : les réservations de la précédente s'en vont.
export async function effacerReservations(code) {
  try { return (await requeteBornee(urlLancers(code), { method: "DELETE" }, 3000)).ok; }
  catch { return false; }
}

// ---------- Décor (bande au-dessus du terrain) --------------------
// Tout ce bloc est purement visuel et local : il ne touche ni à la
// physique ni à l'état partagé. Si une photo est posée à la racine du
// dépôt, elle remplace le décor dessiné dès qu'elle est chargée.

const PHOTOS_DECOR = ["decor.jpg", "decor.jpeg", "decor.png", "decor.webp"];
let photoDecor = null;      // image trouvée, sinon null
let photoCherchee = false;  // une seule tentative par session
let decorCache = null;      // bande pré-rendue (redessinée à chaque image sinon)

function chargerPhotoDecor(auChargement) {
  if (photoCherchee || typeof Image === "undefined") return;
  photoCherchee = true;
  let i = 0;
  const essayer = () => {
    if (i >= PHOTOS_DECOR.length) return; // pas de photo : décor dessiné
    const img = new Image();
    img.onload = () => { photoDecor = img; decorCache = null; auChargement && auChargement(); };
    img.onerror = () => { i++; essayer(); };
    img.src = PHOTOS_DECOR[i];
  };
  essayer();
}

// Photo recadrée en « cover », légèrement réchauffée pour coller au soir
function dessinerPhotoDecor(cx, W, H) {
  const img = photoDecor;
  const k = Math.max(W / img.width, H / img.height);
  const w = img.width * k, h = img.height * k;
  cx.drawImage(img, (W - w) / 2, (H - h) * 0.6, w, h);
  const chaud = cx.createLinearGradient(0, 0, 0, H);
  chaud.addColorStop(0, "rgba(255,206,130,0.10)");
  chaud.addColorStop(1, "rgba(255,180,90,0.20)");
  cx.fillStyle = chaud; cx.fillRect(0, 0, W, H);
}

// Place de village : ciel de fin d'après-midi, collines, façades ocre,
// voûte de platanes. Aléa entièrement reproductible (générateur ensemencé).
function dessinerDecorStylise(cx, W, H) {
  let seed = 20260917;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Ligne de sol du village : tout le décor — collines, façades, platanes,
  // soleil — se cale dessus et non sur la hauteur totale de la bande. Le
  // village reste donc entièrement VISIBLE au-dessus de la plaque, qui est
  // posée plus bas, et le sol de la place passe derrière elle.
  const G = Math.round(H * 0.30);
  const ech = G / 66; // les platanes rapetissent avec la place qu'on leur laisse

  const ciel = cx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, "#3f95cd");
  ciel.addColorStop(0.45, "#8ec8e6");
  ciel.addColorStop(0.8, "#e7d2a6");
  ciel.addColorStop(1, "#dcc191");
  cx.fillStyle = ciel; cx.fillRect(0, 0, W, H);

  // soleil bas et son halo
  const sx = W * 0.8, sy = G * 0.6;
  const halo = cx.createRadialGradient(sx, sy, 1, sx, sy, H * 1.1);
  halo.addColorStop(0, "rgba(255,247,209,0.95)");
  halo.addColorStop(0.16, "rgba(255,227,152,0.45)");
  halo.addColorStop(0.5, "rgba(255,207,131,0.16)");
  halo.addColorStop(1, "rgba(255,196,120,0)");
  cx.fillStyle = halo; cx.fillRect(0, 0, W, H);

  // collines de l'arrière-pays
  const colline = (base, phase, couleur) => {
    cx.fillStyle = couleur;
    cx.beginPath();
    cx.moveTo(0, H);
    cx.lineTo(0, base);
    for (let x = 0; x <= W; x += 8) {
      cx.lineTo(x, base - Math.sin(x / 95 + phase) * 6 - Math.sin(x / 31 + phase * 2) * 2.5);
    }
    cx.lineTo(W, H); cx.closePath(); cx.fill();
  };
  colline(G * 0.89, 0.6, "#8fa9b2");
  colline(G * 1.02, 2.1, "#6b8a7e");

  // rangée de façades et toits de tuiles. Le sol de la place laisse voir
  // 30 px sous la plaque, comme dans maquette-jeu.html.
  const solVillage = G;
  const facades = ["#e6cfa4", "#d9b98b", "#cfa878", "#e9d9b6", "#c99a6c"];
  let x = -16, k = 0;
  while (x < W + 12) {
    const w = 24 + Math.floor(rnd() * 24);
    const h = 10 + Math.floor(rnd() * 12);
    const y = solVillage - h;
    cx.fillStyle = facades[k++ % facades.length];
    cx.fillRect(x, y, w, h);
    cx.fillStyle = "rgba(90,70,45,0.16)"; // façade à l'ombre, côté opposé au soleil
    cx.fillRect(x, y, w * 0.35, h);
    cx.fillStyle = "#a8552f";
    cx.beginPath();
    cx.moveTo(x - 3, y); cx.lineTo(x + w + 3, y);
    cx.lineTo(x + w + 1, y - 4); cx.lineTo(x - 1, y - 4);
    cx.closePath(); cx.fill();
    cx.fillStyle = "rgba(58,46,30,0.5)";
    for (let fx = x + 5; fx < x + w - 6; fx += 10) {
      for (let fy = y + 5; fy < y + h - 6; fy += 10) cx.fillRect(fx, fy, 3.5, 5);
    }
    x += w + 2;
  }

  // sol de la place, puis la bande de sable hors-jeu où se plantent les
  // poteaux du panneau de score
  // Cotes de maquette-jeu.html : sol de la place #ead9bb à liseré #c07a52,
  // puis jupe de sable #d8c49a à liseré #c9b183 sur les 22 derniers pixels.
  const basPlace = H - 22;
  cx.fillStyle = "#ead9bb"; cx.fillRect(0, solVillage, W, basPlace - solVillage);
  cx.fillStyle = "#c07a52"; cx.fillRect(0, solVillage, W, 4);
  cx.fillStyle = "#d8c49a"; cx.fillRect(0, basPlace, W, H - basPlace);
  cx.fillStyle = "#c9b183"; cx.fillRect(0, basPlace, W, 4);

  // platanes : ombre au sol, tronc tacheté, puis couronne de feuillage
  const troncs = [W * 0.04, W * 0.24, W * 0.46, W * 0.68, W * 0.9];
  const hautTronc = G * 0.5;
  for (const tx of troncs) {
    cx.fillStyle = "rgba(60,48,26,0.25)";
    cx.beginPath(); cx.ellipse(tx - 10, solVillage + 4, 16, 3.4, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = "#c2ac82";
    cx.beginPath();
    cx.moveTo(tx - 5, solVillage + 5); cx.lineTo(tx - 3, hautTronc);
    cx.lineTo(tx + 3, hautTronc); cx.lineTo(tx + 5, solVillage + 5);
    cx.closePath(); cx.fill();
    cx.fillStyle = "rgba(96,82,52,0.55)"; // écorce tachetée du platane
    for (let i = 0; i < 9; i++) {
      const ty = hautTronc + rnd() * (solVillage - hautTronc);
      cx.beginPath();
      cx.ellipse(tx - 2.4 + rnd() * 4.6, ty, 1.5, 2.4, 0, 0, Math.PI * 2);
      cx.fill();
    }
    cx.fillStyle = "rgba(70,58,34,0.3)"; // côté ombre du tronc
    cx.fillRect(tx - 5, hautTronc, 2.2, solVillage - hautTronc + 5);
  }
  // couronnes : elles se rejoignent en voûte mais laissent passer le ciel
  const couronne = (tx, cy, rayon, couleur, n) => {
    cx.fillStyle = couleur;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = rnd();
      const fx = tx + Math.cos(a) * d * rayon * 1.5;
      const fy = cy + Math.sin(a) * d * rayon * 0.75;
      cx.beginPath();
      cx.ellipse(fx, fy, rayon * (0.3 + rnd() * 0.3), rayon * (0.24 + rnd() * 0.22), rnd() * 3, 0, Math.PI * 2);
      cx.fill();
    }
  };
  for (const tx of troncs) {
    couronne(tx, G * 0.34, 17 * ech, "#39592b", 14);
    couronne(tx - 3, G * 0.26, 14 * ech, "#4f7433", 12);
    couronne(tx + 4, G * 0.18, 11 * ech, "#77a044", 9); // touches de soleil sur le dessus
  }
}

// Ombre de platane projetée sur le terrain : une couronne de folioles
// percée de taches de lumière, pré-rendue une fois puis posée le long du
// terrain. Même générateur ensemencé : identique sur tous les appareils.
const OMBRE_R = 120;
let ombreCache = null;

function textureOmbrePlatane() {
  if (ombreCache) return ombreCache;
  const R = OMBRE_R;
  const cv = document.createElement("canvas");
  cv.width = cv.height = R * 2;
  const cx = cv.getContext("2d");
  let seed = 991733;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flou = f => { if ("filter" in cx) cx.filter = f; }; // bords doux si le navigateur sait

  // 1. l'ombre du tronc arrive du bord du terrain
  flou("blur(4px)");
  cx.fillStyle = "rgba(62,52,30,0.28)";
  cx.beginPath();
  cx.moveTo(0, R - 15); cx.lineTo(R * 0.7, R - 6);
  cx.lineTo(R * 0.7, R + 6); cx.lineTo(0, R + 15);
  cx.closePath(); cx.fill();

  // 2. masse générale de la couronne, fondue sur les bords
  flou("blur(9px)");
  const masse = cx.createRadialGradient(R, R, R * 0.1, R, R, R);
  masse.addColorStop(0, "rgba(62,52,30,0.20)");
  masse.addColorStop(0.65, "rgba(62,52,30,0.15)");
  masse.addColorStop(1, "rgba(62,52,30,0)");
  cx.fillStyle = masse;
  cx.beginPath(); cx.arc(R, R, R, 0, Math.PI * 2); cx.fill();

  // 3. folioles : le grain du feuillage
  flou("blur(1.6px)");
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.pow(rnd(), 0.55) * R;
    const rx = 3 + rnd() * 7;
    cx.fillStyle = `rgba(58,48,26,${(0.07 + rnd() * 0.09).toFixed(3)})`;
    cx.beginPath();
    cx.ellipse(R + Math.cos(a) * d, R + Math.sin(a) * d, rx, rx * (0.45 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2);
    cx.fill();
  }

  // 4. taches de soleil entre les feuilles, plus larges vers le bord
  cx.globalCompositeOperation = "destination-out";
  flou("blur(1.4px)");
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R * 1.02;
    const bord = d / R;
    const rx = 1.8 + rnd() * (2.5 + bord * 7);
    cx.fillStyle = `rgba(0,0,0,${(0.34 + bord * 0.6).toFixed(3)})`;
    cx.beginPath();
    cx.ellipse(R + Math.cos(a) * d, R + Math.sin(a) * d, rx, rx * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
    cx.fill();
  }
  cx.globalCompositeOperation = "source-over";
  flou("none");
  ombreCache = cv;
  return cv;
}

// Bande pré-rendue une fois : dessinée à chaque image, elle doit être bon marché
function bandeDecor() {
  if (decorCache) return decorCache;
  const cv = document.createElement("canvas");
  cv.width = decorLargeur(); cv.height = BANDE_H;
  const cx = cv.getContext("2d");
  if (photoDecor) dessinerPhotoDecor(cx, decorLargeur(), BANDE_H);
  else dessinerDecorStylise(cx, decorLargeur(), BANDE_H);
  decorCache = cv;
  return cv;
}

// ---------- Sable -------------------------------------------------
// Le sol est peint en deux calques pré-rendus : une tuile de gravier
// répétable (le grain, vu de près) et une carte de nuances étirée sur
// tout le terrain (zones claires, terre tassée, traces de râteau).
// Générateurs ensemencés : même terrain partout, aucun scintillement.

const TUILE_SABLE = 256;
let tuileCache = null, motifSable = null, motifCtx = null, nuancesCache = null;

function tuileSable() {
  if (tuileCache) return tuileCache;
  const N = TUILE_SABLE;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const cx = cv.getContext("2d");
  let seed = 314159;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  cx.fillStyle = "#d7c397";
  cx.fillRect(0, 0, N, N);
  // poussière : le grain fin de la terre battue
  const teintes = ["rgba(178,152,107,0.40)", "rgba(236,224,192,0.38)",
                   "rgba(150,124,84,0.30)", "rgba(208,190,148,0.45)"];
  for (let i = 0; i < 34000; i++) {
    cx.fillStyle = teintes[Math.floor(rnd() * teintes.length)];
    cx.fillRect(Math.floor(rnd() * N), Math.floor(rnd() * N), 1, 1);
  }
  // graviers : petits, nombreux et peu contrastés ; chacun reposé de
  // l'autre côté des bords pour que la tuile se répète sans couture
  for (let i = 0; i < 520; i++) {
    const x = rnd() * N, y = rnd() * N;
    const r = 0.8 + rnd() * 1.7, ang = rnd() * Math.PI;
    const clair = `rgba(233,221,189,${(0.3 + rnd() * 0.28).toFixed(2)})`;
    const eclat = `rgba(252,246,226,${(0.18 + rnd() * 0.2).toFixed(2)})`;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      if (x + dx < -4 || x + dx > N + 4 || y + dy < -4 || y + dy > N + 4) continue;
      cx.fillStyle = "rgba(122,94,52,0.2)"; // le caillou pose sa petite ombre
      cx.beginPath();
      cx.ellipse(x + dx + 0.8, y + dy + 0.9, r, r * 0.74, ang, 0, Math.PI * 2);
      cx.fill();
      cx.fillStyle = clair;
      cx.beginPath();
      cx.ellipse(x + dx, y + dy, r, r * 0.72, ang, 0, Math.PI * 2);
      cx.fill();
      cx.fillStyle = eclat; // le soleil accroche la face tournée vers lui
      cx.beginPath();
      cx.ellipse(x + dx - r * 0.28, y + dy - r * 0.26, r * 0.45, r * 0.32, ang, 0, Math.PI * 2);
      cx.fill();
    }
  }
  // quelques cailloux plus gros, posés çà et là : ils donnent l'échelle
  for (let i = 0; i < 26; i++) {
    const x = rnd() * N, y = rnd() * N;
    const r = 2.2 + rnd() * 1.7, ang = rnd() * Math.PI;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      if (x + dx < -8 || x + dx > N + 8 || y + dy < -8 || y + dy > N + 8) continue;
      cx.fillStyle = "rgba(112,86,48,0.26)";
      cx.beginPath();
      cx.ellipse(x + dx + 1.3, y + dy + 1.4, r, r * 0.7, ang, 0, Math.PI * 2);
      cx.fill();
      const g = cx.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.3, r * 0.1, x + dx, y + dy, r);
      g.addColorStop(0, "rgba(250,244,224,0.75)");
      g.addColorStop(1, "rgba(196,176,134,0.6)");
      cx.fillStyle = g;
      cx.beginPath();
      cx.ellipse(x + dx, y + dy, r, r * 0.72, ang, 0, Math.PI * 2);
      cx.fill();
    }
  }
  tuileCache = cv;
  return cv;
}

function motifDuSable(ctx) {
  if (motifSable && motifCtx === ctx) return motifSable;
  motifCtx = ctx;
  motifSable = ctx.createPattern(tuileSable(), "repeat");
  return motifSable;
}

// Nuances du terrain, rendues en basse définition puis étirées : elles
// cassent la répétition de la tuile sans coûter cher.
function nuancesDuSable(T) {
  const cle = T.W + "x" + T.L;
  if (nuancesCache && nuancesCache.cle === cle) return nuancesCache.cv;
  const w = Math.max(48, Math.round(T.W / 8)), h = Math.max(48, Math.round(T.L / 8));
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const cx = cv.getContext("2d");
  let seed = 4242 + T.L;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const taches = (rgb, a, n, rmin, rmax) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin);
      const g = cx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      cx.fillStyle = g;
      cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    }
  };
  const n = Math.max(6, Math.round((w * h) / 1400));
  taches("255,246,220", 0.2, n, w * 0.12, w * 0.45); // zones sèches, poussiéreuses
  taches("108,88,54", 0.15, n, w * 0.1, w * 0.4);     // terre tassée par les passages
  taches("150,126,86", 0.1, n * 2, w * 0.04, w * 0.14);

  // traces de râteau : le terrain a été préparé avant la partie
  cx.lineWidth = 1;
  for (let i = 0; i < Math.round(h / 9); i++) {
    const y = rnd() * h;
    cx.strokeStyle = rnd() > 0.5 ? "rgba(255,248,226,0.07)" : "rgba(104,84,52,0.06)";
    cx.beginPath();
    cx.moveTo(0, y);
    cx.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 5, w * 0.7, y + (rnd() - 0.5) * 5, w, y + (rnd() - 0.5) * 4);
    cx.stroke();
  }
  nuancesCache = { cle, cv };
  return cv;
}

// ---------- Traces dans le sable ----------------------------------
// Calque local, jamais synchronisé : chaque appareil rejoue les mêmes
// lancers, donc tout le monde voit naturellement les mêmes traces sans
// qu'on ait besoin de les échanger.

// Deux calques : celui des coups passés (cv) et celui du coup en cours
// (tmp), redessiné d'un trait à chaque image puis fusionné à l'arrivée.
// Sans cela le sillon se repeindrait des centaines de fois sur lui-même.
let traces = null;

function calqueTraces(T) {
  const cle = T.W + "x" + T.L;
  if (traces && traces.cle === cle) return traces;
  const ech = T.camera ? 0.5 : 1; // le grand terrain se contente d'un demi-calque
  const w = Math.round(T.W * ech), h = Math.round(T.L * ech);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tmp = document.createElement("canvas");
  tmp.width = w; tmp.height = h;
  traces = { cv, cx: cv.getContext("2d"), tmp, tcx: tmp.getContext("2d"), cle, ech };
  return traces;
}

function reinitialiserTraces() {
  if (!traces) return;
  traces.cx.clearRect(0, 0, traces.cv.width, traces.cv.height);
  traces.tcx.clearRect(0, 0, traces.tmp.width, traces.tmp.height);
}

// Entre deux mènes le terrain est ratissé : il n'en reste qu'un souvenir
function estomperTraces(garde) {
  if (!traces) return;
  const { cx, cv } = traces;
  cx.save();
  cx.globalCompositeOperation = "destination-out";
  cx.fillStyle = `rgba(0,0,0,${1 - garde})`;
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.restore();
}

// Le coup est joué : son sillon rejoint les anciens
export function fusionnerTraces() {
  if (!traces) return;
  traces.cx.drawImage(traces.tmp, 0, 0);
  traces.tcx.clearRect(0, 0, traces.tmp.width, traces.tmp.height);
}

// Point de chute d'un tir : cratère, bourrelet et sable projeté devant
function marquerImpact(cx, b, ech) {
  const x = b.x * ech, y = b.y * ech, r = b.r * ech;
  cx.fillStyle = "rgba(96,74,42,0.14)";
  cx.beginPath(); cx.ellipse(x, y, r * 1.15, r * 0.95, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = "rgba(252,246,228,0.12)";
  cx.lineWidth = Math.max(1, r * 0.4);
  cx.beginPath(); cx.ellipse(x, y, r * 1.32, r * 1.1, 0, 0, Math.PI * 2); cx.stroke();
  const ang = Math.atan2(b.vy, b.vx);
  cx.strokeStyle = "rgba(240,230,200,0.1)";
  cx.lineWidth = Math.max(1, r * 0.18);
  for (let i = -2; i <= 2; i++) {
    const a = ang + i * 0.3, d = r * 1.15, l = r * (2.3 - Math.abs(i) * 0.5);
    cx.beginPath();
    cx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    cx.lineTo(x + Math.cos(a) * (d + l), y + Math.sin(a) * (d + l));
    cx.stroke();
  }
}

// Appelée à chaque image de la simulation : ce qui roule creuse son
// sillon, ce qui retombe marque son impact. Elle ne fait que lire la
// position des corps — la physique l'ignore complètement.
// Atterrissage d'un pointé : la boule se pose, elle ne creuse presque rien
function marquerPose(cx, b, ech) {
  const x = b.x * ech, y = b.y * ech, r = b.r * ech;
  cx.fillStyle = "rgba(96,74,42,0.09)";
  cx.beginPath(); cx.ellipse(x, y, r * 0.95, r * 0.78, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = "rgba(250,244,226,0.08)";
  cx.lineWidth = Math.max(1, r * 0.26);
  cx.beginPath(); cx.ellipse(x, y, r * 1.12, r * 0.92, 0, 0, Math.PI * 2); cx.stroke();
}

// Appelée à chaque image de la simulation : ce qui roule écarte un peu de
// sable, ce qui retombe marque son point de chute. Elle ne fait que lire
// la position des corps — la physique l'ignore complètement.
// `inscrire` à faux pendant un « Revoir » : on suit le vol sans creuser.
export function marquerTraces(bodies, T, inscrire = true) {
  const t = calqueTraces(T);
  const { tcx, ech } = t;
  if (inscrire) {
    tcx.clearRect(0, 0, t.tmp.width, t.tmp.height);
    tcx.lineCap = "round";
    tcx.lineJoin = "round";
  }
  for (const b of bodies) {
    const enVol = b.air > 0;
    const avance = b._tx === undefined ? 0 : Math.hypot(b.x - b._tx, b.y - b._ty);
    b._tx = b.x; b._ty = b.y;

    // Le vol est dans la simulation : on n'en déduit que la hauteur
    // apparente (une cloche) et le moment de la retombée.
    if (b._air0 === undefined) b._air0 = b.air || 0;
    if (enVol) {
      b._lob = b._air0 > 0 ? Math.sin((1 - b.air / b._air0) * Math.PI) : 0;
      b._saut = true; // rien au sol tant qu'elle vole
      if (b.tir) { // sillage de la boule tirée : purement visuel
        const sil = b._sillage || (b._sillage = []);
        sil.push({ x: b.x, y: b.y, h: b._lob * 16 });
        if (sil.length > 10) sil.shift();
      }
      continue;
    }
    if (b._sillage && b._sillage.length) b._sillage = b._sillage.slice(-Math.max(0, b._sillage.length - 2));
    if (b._tAir > 0 && !b.dead) {
      b._lob = 0;
      if (inscrire) (b.tir ? marquerImpact : marquerPose)(t.cx, b, ech);
    }
    b._tAir = b.air || 0;
    if (!b.dead) {
      if (enVol) b._saut = true; // le vol coupe le sillon en deux tronçons
      else {
        const segs = b._sillon || (b._sillon = []);
        if (b._saut || !segs.length) { segs.push([]); b._saut = false; }
        const seg = segs[segs.length - 1];
        const der = seg[seg.length - 1];
        if (!der || Math.hypot(b.x - der.x, b.y - der.y) > 1.5) seg.push({ x: b.x, y: b.y });
      }
    }
    const segs = b._sillon;
    if (!segs || !inscrire) continue;
    const w = b.r * (b.kind === "coch" ? 0.75 : 0.95) * ech;
    const tracer = (couleur, largeur, depuis) => {
      tcx.strokeStyle = couleur;
      tcx.lineWidth = largeur;
      tcx.beginPath();
      for (const seg of segs) {
        const d = depuis ? Math.max(0, seg.length - 14) : 0;
        if (seg.length - d < 2) continue;
        tcx.moveTo(seg[d].x * ech, seg[d].y * ech);
        for (let i = d + 1; i < seg.length; i++) tcx.lineTo(seg[i].x * ech, seg[i].y * ech);
      }
      tcx.stroke();
    };
    tracer("rgba(250,243,223,0.055)", w * 1.4);   // sable écarté sur les bords
    tracer("rgba(100,76,42,0.06)", w);            // passage de la boule
    tracer("rgba(100,76,42,0.05)", w * 0.8, true); // elle s'appuie un peu en finissant
  }
}

// ---------- Boules ------------------------------------------------
// Chaque boule est pré-rendue en sprite, trois fois plus finement qu'à
// l'écran : on peut y soigner les reflets sans les recalculer soixante
// fois par seconde. Une sprite par couleur d'équipe, plus le cochonnet.

// Les dégradés sont définis une fois dans un cercle unité, puis mis à
// l'échelle au moment du tracé : on garde le contour vectoriel — donc
// parfaitement net — sans reconstruire un dégradé par boule et par image.

const palettes = new Map();
let palettesCtx = null, spriteOmbre = null;

function teinte(hex, vers, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return `rgb(${c.map((v, i) => Math.round(v + (vers[i] - v) * f)).join(",")})`;
}

const BLANC = [255, 255, 255], NOIR = [0, 0, 0];

function paletteBoule(ctx, cle) {
  if (palettesCtx !== ctx) { palettes.clear(); palettesCtx = ctx; }
  if (palettes.has(cle)) return palettes.get(cle);
  const bois = cle === "coch";
  // Un dégradé décentré doit porter au-delà du rayon 1, sinon tout le
  // quart opposé à la lumière tombe d'un coup dans la teinte de fin.
  const unite = (x, y, r0, r1, couleurs) => {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    for (const [p, c] of couleurs) g.addColorStop(p, c);
    return g;
  };
  const p = {
    // acier teinté : éclairé au haut-gauche, presque noir au bas-droite
    corps: unite(-0.4, -0.45, 0.02, 1.62, bois
      ? [[0, "#fff8e6"], [0.22, "#f7c264"], [0.5, "#d9922e"], [0.78, "#9c5e17"], [1, "#6d400f"]]
      : [[0, teinte(cle, BLANC, 0.82)], [0.18, teinte(cle, BLANC, 0.36)],
         [0.38, teinte(cle, BLANC, 0.1)], [0.6, cle],
         [0.8, teinte(cle, NOIR, 0.46)], [1, teinte(cle, NOIR, 0.8)]]),
    // le ciel se pose sur la calotte, le sable chaud renvoie par en bas
    ciel: unite(0, 0, 0, 1, [[0, bois ? "rgba(255,242,214,0.3)" : "rgba(190,228,248,0.36)"],
                          [0.6, bois ? "rgba(255,242,214,0.11)" : "rgba(190,228,248,0.13)"],
                          [1, "rgba(190,228,248,0)"]]),
    sol: unite(0, 0, 0, 1, [[0, "rgba(236,206,146,0.42)"], [0.6, "rgba(236,206,146,0.16)"],
                         [1, "rgba(236,206,146,0)"]]),
    // éclat du soleil : petit, franc, légèrement fondu sur les bords
    eclat: unite(0, 0, 0, 1, [[0, "rgba(255,255,255,0.98)"], [0.45, "rgba(255,255,255,0.9)"],
                           [0.75, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]),
    // le contour bas reste dans l'ombre : la boule est posée, pas collée
    creux: unite(-0.2, -0.24, 0.36, 1.32, [[0, "rgba(0,0,0,0)"], [0.78, "rgba(18,12,4,0.12)"],
                                           [1, "rgba(18,12,4,0.46)"]]),
  };
  palettes.set(cle, p);
  return p;
}

// Une boule d'acier teintée, vue du dessus, soleil bas au haut-gauche
function dessinerBoule(ctx, x, y, r, cle) {
  const p = paletteBoule(ctx, cle);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip(); // tous les reflets restent dans la sphère
  const pose = (grad, dx, dy, rx, ry) => {
    ctx.save();
    ctx.translate(dx * r, dy * r);
    ctx.scale(rx * r, ry * r);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  pose(p.corps, 0, 0, 1, 1);
  pose(p.ciel, -0.08, -0.52, 0.78, 0.4);
  pose(p.sol, 0.12, 0.64, 0.66, 0.3);
  // liseré d'acier sur le bord opposé à la lumière
  ctx.strokeStyle = "rgba(255,248,230,0.17)";
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0.35, 2.5);
  ctx.stroke();
  if (cle !== "coch") { // stries de la boule de pétanque, à peine marquées
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = Math.max(0.5, r * 0.07);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * (0.52 + i * 0.17), -0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  pose(p.creux, 0, 0, 1, 1);
  pose(p.eclat, -0.37, -0.43, 0.3, 0.2);
  ctx.restore();
}

// Ombre portée : une tache douce, étirée et pâlie quand la boule s'élève
function spriteOmbreBoule() {
  if (spriteOmbre) return spriteOmbre;
  const S = 96;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const cx = cv.getContext("2d");
  const g = cx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(58,44,22,0.5)");
  g.addColorStop(0.42, "rgba(58,44,22,0.3)");
  g.addColorStop(0.75, "rgba(58,44,22,0.09)");
  g.addColorStop(1, "rgba(58,44,22,0)");
  cx.fillStyle = g;
  cx.fillRect(0, 0, S, S);
  spriteOmbre = cv;
  return cv;
}

// ---------- Lumière de fin d'après-midi ---------------------------
// Voile chaud et vignettage, pré-rendus une fois pour tout le canvas :
// ils relient la bande de décor et le terrain sous une même lumière.

let voileCache = null;

function voileLumiere() {
  if (voileCache) return voileCache;
  const cv = document.createElement("canvas");
  cv.width = VIEW_W; cv.height = VIEW_H;
  const cx = cv.getContext("2d");
  // le soleil est bas à droite : la lumière traverse la scène en biais
  const chaud = cx.createLinearGradient(VIEW_W, 0, 0, VIEW_H);
  chaud.addColorStop(0, "rgba(255,206,124,0.16)");
  chaud.addColorStop(0.4, "rgba(255,196,118,0.07)");
  chaud.addColorStop(1, "rgba(86,74,128,0.08)"); // à l'opposé, l'ombre bleuit
  cx.fillStyle = chaud;
  cx.fillRect(0, 0, VIEW_W, VIEW_H);
  // vignettage : les bords s'éteignent doucement
  const vig = cx.createRadialGradient(
    VIEW_W * 0.5, VIEW_H * 0.46, VIEW_W * 0.3,
    VIEW_W * 0.5, VIEW_H * 0.46, VIEW_H * 0.7);
  vig.addColorStop(0, "rgba(38,28,12,0)");
  vig.addColorStop(0.65, "rgba(38,28,12,0.08)");
  vig.addColorStop(1, "rgba(38,28,12,0.3)");
  cx.fillStyle = vig;
  cx.fillRect(0, 0, VIEW_W, VIEW_H);
  voileCache = cv;
  return cv;
}

// ---------- Dessin ------------------------------------------------

// LA FENÊTRE DE LA VUE DU DESSUS, en coordonnées terrain. Un seul endroit
// pour la caméra du grand terrain et le coin haut-gauche qui en découle :
// le dessin et la conversion doigt → terrain doivent partager exactement la
// même transformation, sinon la cible glisse sous le doigt.
// Les cotes de la fenêtre de jeu, pour les bancs : elles épousent la
// boîte du terrain, en pixels CSS.
export const dimensionsVue = () => ({ w: VIEW_W, h: VIEW_H });

export function fenetreDessus(T, foc) {
  if (!T.camera || !foc) return { x: -(VIEW_W - T.W) / 2, y: -HAUT_VUE, cam: null };
  const cam = { // la fenêtre peut montrer les bandes hors-jeu
    x: Math.max(VIEW_W / 2 - HORS_G, Math.min(T.W + HORS_G - VIEW_W / 2, foc.x)),
    y: Math.max(VIEW_H / 2 - HAUT_VUE, Math.min(T.L + HORS_B - VIEW_H / 2, foc.y)),
  };
  return { x: cam.x - VIEW_W / 2, y: cam.y - VIEW_H / 2, cam };
}
// L'inverse : un point de l'écran (repère du canvas de jeu) → le terrain.
export const terrainDepuisCanvas = (T, foc, p) => {
  const fen = fenetreDessus(T, foc);
  return { x: p.x + fen.x, y: p.y + fen.y };
};

export function drawField(ctx, st, bodiesOverride, aim, ivresse, T) {
  const list = bodiesOverride || makeBodies(st);
  const START = departDe(T);
  const D = DENSITE;   // le canvas est à la densité de l'écran, le dessin en CSS
  ctx.setTransform(D, 0, 0, D, 0, 0);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Caméra du grand terrain : elle suit ce qui bouge, sinon le cochonnet
  let cam = null;
  if (T.camera) {
    let cible = null, vmax = 0.5;
    for (const b of list) {
      if (b.dead) continue;
      const sp = Math.hypot(b.vx || 0, b.vy || 0);
      if (sp > vmax) { vmax = sp; cible = b; }
    }
    const coch = list.find(b => b.kind === "coch" && !b.dead);
    // Pendant la visée, on regarde d'où l'on joue : le cercle de lancer, comme
    // au vrai boulodrome. Dès que la boule part, la caméra la suit.
    // `aim.foc` : le point que la visée impose à la caméra. Le lancer à la
    // donnée s'en sert pour se caler sur la cible — et pour la FIGER pendant
    // le geste, sans quoi la cible glisserait sous le doigt. Absent, la
    // caméra regarde le cercle de lancer, comme à la fronde.
    const foc = cible || (aim && aim.foc) || (aim ? departDe(T) : null) || coch || { x: T.W / 2, y: T.L * 0.45 };
    cam = fenetreDessus(T, foc).cam;
  }
  // coin haut-gauche de la fenêtre, en coordonnées terrain
  const fen = cam ? { x: cam.x - VIEW_W / 2, y: cam.y - VIEW_H / 2 } : { x: -(VIEW_W - T.W) / 2, y: -HAUT_VUE };

  // La bande de décor a son propre canvas, au-dessus : ce canvas-ci ne
  // contient QUE le terrain, du premier au dernier pixel.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  ctx.setTransform(D, 0, 0, D, -fen.x * D, -fen.y * D);

  // sable : le grain couvre toute la fenêtre, bandes hors-jeu comprises ;
  // nuances et traces ne concernent que le terrain lui-même. On ne peint
  // que la portion visible : le grand terrain fait 640 x 2750.
  ctx.fillStyle = motifDuSable(ctx);
  ctx.fillRect(fen.x, fen.y, VIEW_W, VIEW_H);
  ctx.fillStyle = "rgba(60,45,20,0.07)"; // hors des lignes, le sable est un peu plus terne
  ctx.fillRect(fen.x, fen.y, VIEW_W, VIEW_H);
  const vue = { x: Math.max(0, fen.x), y: Math.max(0, fen.y) };
  vue.w = Math.min(T.W, fen.x + VIEW_W) - vue.x;
  vue.h = Math.min(T.L, fen.y + VIEW_H) - vue.y;
  ctx.fillStyle = motifDuSable(ctx); // le terrain lui-même, net
  ctx.fillRect(vue.x, vue.y, vue.w, vue.h);
  const nu = nuancesDuSable(T);
  ctx.drawImage(nu,
    (vue.x / T.W) * nu.width, (vue.y / T.L) * nu.height,
    (vue.w / T.W) * nu.width, (vue.h / T.L) * nu.height,
    vue.x, vue.y, vue.w, vue.h);

  // traces laissées par les boules depuis le début de la partie
  const tr = calqueTraces(T);
  for (const calque of [tr.cv, tr.tmp]) {
    ctx.drawImage(calque,
      (vue.x / T.W) * calque.width, (vue.y / T.L) * calque.height,
      (vue.w / T.W) * calque.width, (vue.h / T.L) * calque.height,
      vue.x, vue.y, vue.w, vue.h);
  }
  // ombres de platanes le long du terrain : le soleil est bas, elles
  // s'étirent vers l'intérieur depuis les arbres plantés sur les côtés
  const texOmbre = textureOmbrePlatane();
  for (let y = 80; y < T.L; y += 430) {
    const gauche = (Math.floor(y / 430) % 2) === 0;
    ctx.save();
    ctx.translate(gauche ? 58 : T.W - 58, y);
    ctx.scale(gauche ? 1 : -1, 1);
    ctx.rotate(0.16);
    ctx.scale(1.08, 0.62);
    ctx.drawImage(texOmbre, -OMBRE_R, -OMBRE_R);
    ctx.restore();
  }
  // bordure et rond de lancer : tracés à la ficelle, pas à la peinture
  ctx.strokeStyle = "rgba(66,50,26,0.3)";
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, T.W - 8, T.L - 8);
  ctx.beginPath();
  ctx.arc(START.x + 1, START.y + 1, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(242,236,220,0.8)"; // crème de la maquette
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, T.W - 8, T.L - 8);
  ctx.beginPath();
  ctx.arc(START.x, START.y, 23, 0, Math.PI * 2);
  ctx.stroke();
  for (const b of list) {
    if (b.dead) { // hors-jeu : grisée, translucide, posée dans la bande
      ctx.save();
      ctx.globalAlpha = 0.55;
      const eo = b.r * 2.5;
      ctx.drawImage(spriteOmbreBoule(), b.x + 1.6 - eo / 2, b.y + 3.2 - eo * 0.33, eo, eo * 0.66);
      dessinerBoule(ctx, b.x, b.y, b.r, b.kind === "coch" ? "coch" : "#8f8c86");
      ctx.restore();
      continue;
    }
    // ombre portée : elle s'élargit, s'écarte et pâlit quand la boule
    // quitte le sol ; en tir, on doit voir qu'elle vole
    const lob = b._lob || 0;
    const lift = lob * (b.tir ? 16 : 7); // hauteur apparente en vol
    const eo = b.r * (2.5 + lift * 0.08);
    ctx.globalAlpha = lift ? Math.max(0.3, 1 - lob * 0.6) : 1;
    ctx.drawImage(spriteOmbreBoule(),
      b.x + 1.6 + lift * 0.45 - eo / 2, b.y + 3.2 + lift * 0.7 - eo * 0.33, eo, eo * 0.66);
    ctx.globalAlpha = 1;
    // fine traînée derrière la boule tirée
    if (b.tir && b._sillage && b._sillage.length > 1) {
      ctx.save();
      ctx.lineCap = "round"; ctx.lineWidth = 1.5;
      for (let i = 1; i < b._sillage.length; i++) {
        const p0 = b._sillage[i - 1], p1 = b._sillage[i];
        ctx.strokeStyle = `rgba(255,255,255,${(0.35 * i) / b._sillage.length})`;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y - p0.h); ctx.lineTo(p1.x, p1.y - p1.h); ctx.stroke();
      }
      ctx.restore();
    }
    // corps : la boule tirée grossit nettement en l'air
    const by = b.y - lift;
    dessinerBoule(ctx, b.x, by, b.r * (1 + lob * (b.tir ? 0.55 : 0.12)),
      b.kind === "coch" ? "coch" : TEAM_COLORS[b.team]);
    if (ivresse > 0) { // vision double : un fantôme décalé de chaque boule
      ctx.globalAlpha = Math.min(0.35, 0.1 + ivresse * 0.045);
      ctx.beginPath();
      ctx.fillStyle = b.kind === "coch" ? "#e8b45a" : TEAM_COLORS[b.team];
      ctx.arc(b.x + 3 + ivresse * 1.2, by - 1 - ivresse * 0.5, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
  ctx.setTransform(D, 0, 0, D, 0, 0);

  // lumière de fin d'après-midi sur l'ensemble de la scène
  ctx.drawImage(voileLumiere(), 0, 0);

  // Repère de visée : il PART DU CERCLE DE LANCER, comme au vrai boulodrome
  // (maquette-terrain-long.html : 2 px de large, 64 px, pointillé 6/6). Court
  // et discret, il s'estompe à mesure que le geste s'allonge : la direction
  // se devine, jamais la distance.
  if (aim && aim.trace && !aim.donnee) {   // en mode Donnée, le repère disparaît
    const ax = START.x - fen.x, ay = START.y - fen.y;
    const rad = (aim.angle * Math.PI) / 180;
    const d0 = 26, len = 64; // il démarre au bord du cercle, pas en son centre
    const alpha = 0.55 - 0.33 * Math.min(1, aim.progression || 0);
    ctx.save();
    ctx.strokeStyle = `rgba(107,87,58,${alpha.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ax + Math.sin(rad) * d0, ay - Math.cos(rad) * d0);
    ctx.lineTo(ax + Math.sin(rad) * (d0 + len), ay - Math.cos(rad) * (d0 + len));
    ctx.stroke();
    ctx.restore();
  }

  // LA VISÉE À LA DONNÉE : la cible, son cercle de précision, et le fil qui
  // la relie au doigt pendant le réglage. Vue du lanceur SEUL — rien de tout
  // ceci n'existe dans l'état partagé, les autres ne voient que le lancer.
  if (aim && aim.donnee) {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    dessinerVisee(ctx, aim.donnee, aim.charte, (x, y) => ({ x: x - fen.x, y: y - fen.y, k: 1 }), 1, T.L / T.metres);
  }

  // Mini-carte du grand terrain (maquette-terrain-long.html : 46 x 336, en
  // haut à droite). Elle montre TOUT le terrain et la zone du cochonnet,
  // y compris pendant la visée où la caméra, elle, reste sur le cercle.
  if (T.camera && cam) {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    // cotes rapportées à la fenêtre : la carte tombe sur les 46 x 336 px de
    // la maquette quelle que soit l'échelle d'affichage du canvas
    const mw = Math.round(VIEW_W * (46 / 390)), mh = Math.round(VIEW_H * (336 / 636));
    const mx = VIEW_W - mw - Math.round(VIEW_W * (8 / 390)), my = Math.round(VIEW_H * (14 / 636));
    const sx = mw / T.W, sy = mh / T.L;
    ctx.save();
    // Plaquette de bois de la charte : sur le sable, le sable clair de la
    // maquette ne se voyait pas — d'où le « rectangle blanc ». Le bois
    // contraste, et les pastilles d'équipe s'y lisent comme sur le fronton.
    ctx.fillStyle = "#a87d4b";
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = "#7a5a35"; ctx.lineWidth = 2;
    ctx.strokeRect(mx - 1, my - 1, mw + 2, mh + 2);
    // la zone où le cochonnet est valable, gravée en creux
    const DEPy = departDe(T).y;
    const zy0 = my + (DEPy - (T.cochMax || T.cochMin * 1.5)) * sy;
    const zy1 = my + (DEPy - T.cochMin) * sy;
    ctx.fillStyle = "rgba(74,47,22,0.22)";
    ctx.fillRect(mx + 3, zy0, mw - 6, zy1 - zy0);
    if (aim && !aim.donnee) { // direction du lancer (jamais la distance)
      ctx.strokeStyle = "rgba(74,47,22,0.75)"; ctx.lineWidth = 2;
      const rad = (aim.angle * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(mx + START.x * sx, my + START.y * sy);
      ctx.lineTo(mx + (START.x + Math.sin(rad) * T.L * 0.08) * sx,
                 my + (START.y - Math.cos(rad) * T.L * 0.08) * sy);
      ctx.stroke();
    }
    // LA CIBLE DE LA DONNÉE, sur la carte : sur un terrain où la caméra suit
    // la cible, c'est le seul endroit qui montre où elle est dans le terrain
    // entier. Dessinée depuis la visée LOCALE, comme le reste — rien n'en
    // part, et un spectateur n'a pas d'objet de visée du tout.
    if (aim && aim.donnee && aim.donnee.cible) {
      const D = charteDe(aim.charte).donnee;
      const tx = mx + aim.donnee.cible.x * sx, ty = my + aim.donnee.cible.y * sy;
      // La cible a SA forme et SA couleur : un anneau crème cerclé de bleu
      // nuit. Le jaune pastis est au cochonnet seul — à quatre pixels de
      // diamètre, deux pastilles jaunes ne se distinguaient pas (lot 4).
      ctx.beginPath(); ctx.arc(tx, ty, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = D.anneau; ctx.fill();
      ctx.strokeStyle = D.piquet; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, ty, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = D.piquet; ctx.fill();
      // la ligne du cercle à la cible : la donnée se lit d'un coup d'œil
      ctx.save();
      ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = D.piquet;
      ctx.beginPath();
      ctx.moveTo(mx + START.x * sx, my + START.y * sy); ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }
    // le cercle de lancer, pour savoir où l'on se tient
    ctx.strokeStyle = "rgba(255,240,214,0.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mx + START.x * sx, my + START.y * sy, 3, 0, Math.PI * 2); ctx.stroke();
    // boules et cochonnet : liseré brun brûlé, lisibles sur le bois
    for (const b of list) {
      if (b.dead) continue;
      const coch = b.kind === "coch";
      ctx.beginPath();
      ctx.arc(mx + b.x * sx, my + b.y * sy, coch ? 3.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = coch ? "#f6c324" : TEAM_COLORS[b.team];
      ctx.fill();
      ctx.strokeStyle = "#4a2f16"; ctx.lineWidth = 1.2; ctx.stroke();
    }
    // Le cadre de vue : où regarde la caméra. Borné à la plaquette — il
    // débordait dès que la caméra butait sur un bord.
    const vx0 = Math.max(mx + 1, mx + (cam.x - VIEW_W / 2) * sx);
    const vy0 = Math.max(my + 1, my + (cam.y - VIEW_H / 2) * sy);
    const vx1 = Math.min(mx + mw - 1, mx + (cam.x + VIEW_W / 2) * sx);
    const vy1 = Math.min(my + mh - 1, my + (cam.y + VIEW_H / 2) * sy);
    ctx.strokeStyle = "#f2ecdc"; ctx.lineWidth = 2;
    ctx.strokeRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    ctx.restore();
  }
  ctx.setTransform(D, 0, 0, D, 0, 0);
}

// ---------- Direction artistique (DESIGN.md) ----------------------
// « Le boulodrome de 1962 » : plaques émaillées crème à liseré bleu nuit,
// boutons imprimés à ombre dure, chiffres Oswald, titres Alfa Slab One.
// Les valeurs viennent des maquettes validées, reprises telles quelles.

const CREME = "#f2ecdc", NUIT = "#1d3a4f", PASTIS = "#f6c324";

const CSS_BASE = `
.bp,.bs,.bi{font-family:'Oswald',sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;box-sizing:border-box}
.bp{background:${PASTIS};border:2px solid ${NUIT};border-radius:4px;box-shadow:0 3px 0 ${NUIT};padding:13px 10px;font-size:17px;font-weight:700;letter-spacing:1.5px;color:${NUIT};min-height:48px}
.bs{background:${CREME};border:2px solid ${NUIT};border-radius:4px;box-shadow:0 3px 0 rgba(29,58,79,.6);padding:11px 10px;font-size:15px;font-weight:600;letter-spacing:1.5px;color:${NUIT};display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px}
.bs.petit{padding:6px 10px;font-size:12px;letter-spacing:1px;min-height:36px;gap:6px;white-space:nowrap;position:relative}
.bs.petit::after{content:'';position:absolute;inset:-6px 0}/* 36 + 2x4 = 44 px de tap */
.bs.creux{background:transparent}
.bi{width:40px;height:40px;background:${CREME};border:2px solid ${NUIT};border-radius:4px;box-shadow:0 3px 0 rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0;color:${NUIT};font-size:18px;font-weight:700}
.bi.g{width:46px;height:46px;font-size:20px}
.bi.p{width:34px;height:34px;font-size:17px;box-shadow:0 2px 0 rgba(0,0,0,.35);position:relative}
.bi.p::after{content:'';position:absolute;inset:-8px}/* 34 + 2x6 = 46 px de tap */
.bi.p:active{transform:translateY(2px)}
.bi.off svg{opacity:.35}
.bi.eteint{background:#ddd6c1;border-color:#8a8f96;box-shadow:0 2px 0 rgba(0,0,0,.18);opacity:.75;cursor:default}
.bi.eteint:active{transform:none;box-shadow:0 2px 0 rgba(0,0,0,.18)}
.bj{min-height:38px;height:38px;padding:0 8px;font-size:14px;letter-spacing:1.5px;position:relative}
.bp.bj{box-shadow:0 2px 0 ${NUIT}}
.bs.bj{box-shadow:0 2px 0 rgba(29,58,79,.6)}
.bj::after{content:'';position:absolute;inset:-6px 0}/* 38 + 2x4 = 46 px de tap */
.fig{background:#faf6ea;border:2px solid ${NUIT};border-radius:6px;box-shadow:0 2px 0 rgba(29,58,79,.5);display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px 5px;cursor:pointer;min-height:92px;font-family:'Oswald',sans-serif}
.fig.prise{background:${PASTIS};box-shadow:0 2px 0 ${NUIT}}
.fig:active{transform:translateY(2px);box-shadow:none}
.cpt{position:relative}
.cpt::after{content:'';position:absolute;inset:-11px 0}/* 28 + 2x8 = 44 px de tap */
@keyframes ouvrirPlaque{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.bj:active{transform:translateY(2px);box-shadow:none}
.bp.bj:disabled:active{transform:none;box-shadow:0 2px 0 ${NUIT}}
.bs.bj:disabled:active{transform:none;box-shadow:0 2px 0 rgba(29,58,79,.6)}
.bp:active,.bs:active,.bi:active{transform:translateY(3px);box-shadow:none}
.bp:disabled,.bs:disabled{opacity:.45;cursor:default}
.bp:disabled:active,.bs:disabled:active{transform:none;box-shadow:0 3px 0 ${NUIT}}
input[type=range]:disabled{opacity:.45}
.chronoRouge{color:#bd4f3a;animation:pouls 1s ease-in-out infinite}
@keyframes pouls{0%,100%{opacity:1}50%{opacity:.5}}
.champ{background:#faf6ea;border:2px solid ${NUIT};border-radius:4px;padding:10px 12px;font-family:'Oswald',sans-serif;font-size:17px;color:${NUIT};outline:none;box-sizing:border-box;width:100%;min-width:0}
.champ:focus{box-shadow:inset 0 0 0 1px ${NUIT}}
.puce{display:inline-flex;align-items:center;gap:5px;background:${NUIT};color:${CREME};border-radius:4px;padding:5px 9px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;letter-spacing:.5px}
.puce .x{border:none;background:transparent;color:${CREME};padding:0 0 0 4px;cursor:pointer;display:flex;align-items:center;min-height:24px}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:30px;background:transparent;margin:0;flex:1;min-width:0}
input[type=range]::-webkit-slider-runnable-track{height:6px;background:${NUIT};border-radius:3px}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:${PASTIS};border:2px solid ${NUIT};box-shadow:0 2px 0 ${NUIT};margin-top:-11px}
input[type=range]::-moz-range-track{height:6px;background:${NUIT};border-radius:3px}
input[type=range]::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:${PASTIS};border:2px solid ${NUIT};box-shadow:0 2px 0 ${NUIT}}
`;

// Le set d'icônes, trait 2 px, même graisse partout. Chemins repris des
// maquettes ; aucun émoji dans l'interface.
const ICONES = {
  rejouer: ["M3 12a9 9 0 1 0 2.6-6.4", "M3 4v5h5"],
  tourner: ["M21 12a9 9 0 1 1-2.6-6.4", "M21 3v6h-6"],
  son: ["M11 5 6 9H3v6h3l5 4z", "M15.5 8.5a5 5 0 0 1 0 7", "M18.5 5.5a9.5 9.5 0 0 1 0 13"],
  muet: ["M11 5 6 9H3v6h3l5 4z", "M16 9l5 6", "M21 9l-5 6"],
  note: ["M10 18V5l10-2v13", { c: [7, 18, 3] }, { c: [17, 16, 3] }],
  maison: ["M3 11 12 4l9 7", "M5 10v9h14v-9", "M10 19v-5h4v5"],
  de: [{ r: [3, 3, 18, 18, 3] }, { p: [8.5, 8.5] }, { p: [15.5, 15.5] }, { p: [15.5, 8.5] }, { p: [8.5, 15.5] }],
  partage: ["M12 15V4", "M8 8l4-4 4 4", "M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"],
  engrenage: [{ c: [12, 12, 3] }, "M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"],
  croix: ["M6 6l12 12", "M18 6 6 18"],
  pause: [{ r: [7, 5, 3.4, 14, 1] }, { r: [13.6, 5, 3.4, 14, 1] }],
  reprendre: ["M8 5v14l11-7z"],
  horloge: [{ c: [12, 13, 8] }, "M12 9v4l3 2", "M9 2h6"],
  robot: [{ r: [5, 8, 14, 11, 2] }, "M12 8V5", { c: [12, 4, 1] }, { p: [9.5, 13] }, { p: [14.5, 13] }, "M9 16.5h6", "M5 12H3", "M19 12h2"],
  oeil: [{ c: [12, 12, 3] }, "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"],
  pleinEcran: ["M4 9V4h5", "M20 9V4h-5", "M4 15v5h5", "M20 15v5h-5"],
  quitterPleinEcran: ["M9 4v5H4", "M15 4v5h5", "M9 20v-5H4", "M15 20v-5h5"],
};

function Ico({ nom, taille = 20, couleur = NUIT, epaisseur = 2 }) {
  const el = ICONES[nom] || [];
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur}
         strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {el.map((e, i) => typeof e === "string" ? <path key={i} d={e} />
        : e.c ? <circle key={i} cx={e.c[0]} cy={e.c[1]} r={e.c[2]} />
        : e.r ? <rect key={i} x={e.r[0]} y={e.r[1]} width={e.r[2]} height={e.r[3]} rx={e.r[4]} />
        : <circle key={i} cx={e.p[0]} cy={e.p[1]} r={1.4} fill={couleur} stroke="none" />)}
    </svg>
  );
}

// Le verre de pastis dessiné (anisette et glaçon) : petit sur le fronton,
// grand sur la pop-in de tournée. Chemins de la maquette.
function Verre({ grand, couleur = CREME }) {
  if (grand) return (
    <svg width="54" height="70" viewBox="0 0 54 70" fill="none" stroke={NUIT} strokeWidth="2.5" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4h36l-6 40a12 12 0 0 1-24 0z" fill="#faf6ea" />
      <path d="M13.5 14h27l-3.6 27a9.5 9.5 0 0 1-19.8 0z" fill={PASTIS} stroke="none" />
      <rect x="20" y="17" width="10" height="10" rx="2" fill="#dff0f6" stroke={NUIT} strokeWidth="1.6" transform="rotate(12 25 22)" />
      <path d="M27 46v14" /><path d="M15 66h24" />
    </svg>
  );
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="none" stroke={couleur} strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 1h8l-1.2 7a2.8 2.8 0 0 1-5.6 0z" /><path d="M6 9v3" /><path d="M3.5 13h5" />
      <rect x="4" y="2.4" width="4" height="4.4" fill={PASTIS} stroke="none" />
    </svg>
  );
}
const Boule = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="#d9d9d9" stroke="#8f8f8f" strokeWidth="1" /></svg>
);

// Le trophée : cochonnet d'or sur son socle
const Trophee = () => (
  <svg width="86" height="92" viewBox="0 0 86 92" aria-hidden="true" style={{ animation: "dore 1s cubic-bezier(.2,1.4,.4,1) both" }}>
    <defs>
      <radialGradient id="or" cx="35%" cy="30%" r="70%">
        <stop offset="0" stopColor="#fff6c8" /><stop offset=".3" stopColor="#ffd23f" />
        <stop offset=".75" stopColor="#c98a12" /><stop offset="1" stopColor="#6b4a08" />
      </radialGradient>
    </defs>
    <rect x="18" y="72" width="50" height="10" rx="2" fill={NUIT} />
    <rect x="10" y="80" width="66" height="10" rx="2" fill={NUIT} />
    <rect x="36" y="58" width="14" height="16" fill="#c98a12" stroke={NUIT} strokeWidth="2" />
    <circle cx="43" cy="34" r="26" fill="url(#or)" stroke={NUIT} strokeWidth="2.5" />
    <path d="M30 26a17 17 0 0 1 12-8" stroke="#fff6c8" strokeWidth="3" strokeLinecap="round" fill="none" />
  </svg>
);

// Fin de partie : confettis, cochonnet doré, tampon Fanny
const CSS_FETE = `
@keyframes confetti {
  0% { transform: translateY(-12vh) rotate(0deg); opacity: 1; }
  100% { transform: translateY(105vh) rotate(720deg); opacity: 0.85; }
}
@keyframes dore {
  0% { transform: scale(0.2) rotate(-30deg); opacity: 0; }
  60% { transform: scale(1.15) rotate(8deg); opacity: 1; }
  100% { transform: scale(1) rotate(0); opacity: 1; }
}
@keyframes tampon {
  0% { transform: scale(2.4) rotate(-18deg); opacity: 0; }
  70% { transform: scale(0.95) rotate(-12deg); opacity: 1; }
  100% { transform: scale(1) rotate(-12deg); opacity: 1; }
}`;

function Confettis({ graine }) {
  // Un jet de confettis aux couleurs des équipes et du pastis ; l'aléa
  // ne sert qu'à la fête, jamais au jeu.
  const pieces = React.useMemo(() => {
    const couleurs = [PASTIS, "#2ba3d4", "#bd4f3a", "#7f9f78", "#8fd4f0", CREME];
    return Array.from({ length: 48 }, (_, i) => ({
      left: Math.random() * 100, delai: Math.random() * 2.5, duree: 3 + Math.random() * 2.5,
      taille: 6 + Math.random() * 8, couleur: couleurs[i % couleurs.length],
      rond: Math.random() > 0.5,
    }));
  }, [graine]);
  return (
    <div style={styles.confettis} aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} style={{
          position: "absolute", top: 0, left: `${p.left}%`, width: p.taille, height: p.taille * (p.rond ? 1 : 0.5),
          background: p.couleur, borderRadius: p.rond ? "50%" : 2,
          animation: `confetti ${p.duree}s ${p.delai}s linear infinite`,
        }} />
      ))}
    </div>
  );
}

// L'ivresse par paliers : le flou et le tangage oscillent entre net et
// trouble. Les fenêtres de netteté raccourcissent et s'espacent à chaque
// tournée — niveau 1 souvent net, niveau 6 presque jamais. CSS seulement.
const CSS_IVRESSE = `
@keyframes tanguer {
  0% { transform: rotate(-0.7deg) translateX(-3px); }
  50% { transform: rotate(0.7deg) translateX(3px); }
  100% { transform: rotate(-0.7deg) translateX(-3px); }
}
@keyframes trinquer {
  0% { transform: scale(0.3); opacity: 0; }
  45% { transform: scale(1.12); opacity: 1; }
  65% { transform: scale(0.96); }
  100% { transform: scale(1); opacity: 1; }
}
` + [1, 2, 3, 4, 5, 6].map(n => {
  const net = Math.max(3, 66 - n * 12);                  // part du cycle passée net (%)
  const flou = Math.min(2.2, n * 0.35).toFixed(2), sepia = Math.min(0.5, n * 0.08).toFixed(2), sat = (1 + n * 0.06).toFixed(2);
  const trouble = `filter: blur(${flou}px) sepia(${sepia}) saturate(${sat});`;
  return `@keyframes clarte${n} {
  0% { filter: none; } ${net}% { filter: none; } ${Math.min(99, net + 8)}% { ${trouble} } 96% { ${trouble} } 100% { filter: none; }
}`;
}).join("\n");
const ivresseStyle = n => n ? {
  animation: `tanguer ${Math.max(2.2, 5.5 - n * 0.6)}s ease-in-out infinite, clarte${Math.min(6, n)} ${6 + n * 1.5}s ease-in-out infinite`,
} : {};

// ---------- Mini-didacticiel du lancer ----------------------------
// À la première partie sur l'appareil : trois étapes, un tap pour passer.
// Revoyable depuis l'aide.

// Le didacticiel suit le LANCER CHOISI : à la donnée on apprend à poser une
// cible et à tenir sa main, à la fronde on apprend à tirer en arrière. Les
// textes de la donnée sont ceux du prototype (maquette-lancer-donnee.html,
// « La Donnée v2 »).
function Didacticiel({ fermer, lancer }) {
  const S = styles;
  const [etape, setEtape] = React.useState(0);
  const terrain = <rect x="20" y="10" width="80" height="120" rx="3" fill="#d8c49a" stroke={NUIT} strokeWidth="2" />;
  const doigt = (x, y) => (
    <g stroke={NUIT} strokeWidth="2" fill="#faf6ea" strokeLinejoin="round">
      <path d={`M${x} ${y}v-14a4 4 0 0 1 8 0v20l6-3a4 4 0 0 1 6 3v10a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10v-16a4 4 0 0 1 6 0z`} />
    </g>
  );
  // le piquet et son fanion, comme sur le terrain
  const piquet = (x, y) => (
    <g>
      <path d={`M${x} ${y}v-22`} stroke={NUIT} strokeWidth="2" strokeLinecap="round" />
      <path d={`M${x} ${y - 22}l9 5-9 5z`} fill={PASTIS} stroke={NUIT} strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  );
  const dessinFronde = i => {
    if (i === 0) return <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}<circle cx="60" cy="96" r="16" fill="none" stroke={NUIT} strokeWidth="2" strokeDasharray="4 4" />{doigt(56, 90)}</svg>;
    if (i === 1) return <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}<path d="M60 40v46" stroke="#6b573a" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" /><path d="M60 62v52" stroke={NUIT} strokeWidth="3" strokeLinecap="round" /><path d="M52 106l8 10 8-10" fill="none" stroke={NUIT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{doigt(56, 114)}</svg>;
    return <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}<circle cx="60" cy="44" r="9" fill="#2ba3d4" stroke={NUIT} strokeWidth="2" /><path d="M60 100V62M48 84l-4-8M72 84l4-8" stroke={NUIT} strokeWidth="2" strokeLinecap="round" opacity=".6" />{doigt(80, 118)}</svg>;
  };
  const dessinDonnee = i => {
    // 1 — le doigt se pose, la cible apparaît juste au-dessus
    if (i === 0) return (
      <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}
        <ellipse cx="60" cy="62" rx="13" ry="13" fill="none" stroke="#faf6ea" strokeWidth="2" strokeDasharray="5 4" />
        {piquet(60, 62)}
        <path d="M60 70v26" stroke={NUIT} strokeWidth="1.5" strokeDasharray="4 4" opacity=".7" />
        {doigt(56, 100)}
      </svg>
    );
    // 2 — la main se pose, le cercle se resserre et devient jaune
    if (i === 1) return (
      <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}
        <ellipse cx="60" cy="62" rx="26" ry="34" fill="none" stroke={NUIT} strokeWidth="1.5" strokeDasharray="5 4" opacity=".45" />
        <ellipse cx="60" cy="62" rx="14" ry="19" fill={PASTIS} fillOpacity=".45" stroke={NUIT} strokeWidth="2.4" />
        {piquet(60, 62)}
        {doigt(56, 100)}
      </svg>
    );
    // 3 — le doigt se lève, la boule tombe dans le cercle puis roule
    return (
      <svg width="120" height="140" viewBox="0 0 120 140" aria-hidden="true">{terrain}
        <ellipse cx="60" cy="62" rx="14" ry="19" fill={PASTIS} fillOpacity=".45" stroke={NUIT} strokeWidth="2.4" />
        <path d="M44 104q10 -46 16 -42" fill="none" stroke={NUIT} strokeWidth="1.5" strokeDasharray="3 4" opacity=".7" />
        <circle cx="60" cy="62" r="7" fill="#2ba3d4" stroke={NUIT} strokeWidth="2" />
        <path d="M67 48h12" stroke={NUIT} strokeWidth="2" strokeLinecap="round" opacity=".6" />
        {doigt(76, 112)}
      </svg>
    );
  };
  const ETAPES = {
    donnee: [
      ["POSE LE DOIGT SOUS L'ENDROIT VISÉ", "La cible apparaît juste au-dessus. Glisse pour l'ajuster."],
      ["NE BOUGE PLUS", "Le cercle se resserre : c'est ta précision. Il devient jaune quand ta main est posée. Si tu bouges, il repart grand."],
      ["LÈVE LE DOIGT POUR LANCER", "Pas de force à régler : la boule tombe dans le cercle, puis roule selon la hauteur choisie."],
    ],
    fronde: [
      ["TOUCHE LE TERRAIN", "Pose le doigt sur le sable, là où tu veux."],
      ["TIRE VERS L'ARRIÈRE", "La direction du geste donne la direction, sa longueur la force."],
      ["RELÂCHE", "La boule part. C'est tout — à toi de jouer."],
    ],
  };
  const donnee = lancer !== "fronde";
  const etapes = donnee ? ETAPES.donnee : ETAPES.fronde;
  const dessin = donnee ? dessinDonnee : dessinFronde;
  const suivant = () => { if (etape < 2) setEtape(etape + 1); else fermer(); };
  return (
    <div style={S.voile} onClick={suivant}>
      <div style={S.plaquePopin}>
        {dessin(etape)}
        <div style={S.popinTitre}>{etapes[etape][0]}</div>
        <div style={S.popinSous}>{etapes[etape][1]}</div>
        <div style={S.pastilles}>{[0, 1, 2].map(i => <span key={i} style={{ ...S.pastilleTuto, background: i === etape ? NUIT : "transparent" }} />)}</div>
        <button className="bp" style={{ width: "100%" }} onClick={e => { e.stopPropagation(); suivant(); }}>{etape < 2 ? "SUIVANT" : "ALLEZ, ON JOUE"}</button>
      </div>
    </div>
  );
}

// Le compteur de fluidité : une plaque minuscule en haut à droite, qui
// n'apparaît QUE si l'adresse porte `?mesure`. Images par seconde et pire
// image sur les deux dernières secondes, plus le coût du dessin.
function Compteur() {
  const S = styles;
  const [v, setV] = React.useState(null);
  React.useEffect(() => {
    if (!MESURE.actif) return;
    const id = setInterval(() => {
      const r = MESURE.resume();
      if (r) r.depart = MESURE.depart();
      setV(r);
    }, 250);
    return () => clearInterval(id);
  }, []);
  if (!MESURE.actif) return null;
  return (
    <div style={S.compteur}>
      {v ? `${v.ips.toFixed(0)} i/s · pire ${v.pire.toFixed(0)} ms · dessin ${v.cout.toFixed(1)} ms`
            + (v.depart !== null && v.depart !== undefined ? ` · départ ${v.depart.toFixed(0)} ms` : "")
         : "mesure…"}
    </div>
  );
}

// ---------- Écran d'aide ------------------------------------------
// Les nouveaux arrivent par un lien, sans rien connaître : tout ce qu'il
// faut savoir tient sur une plaque, accessible de partout par le « ? ».

function PanneauAide({ fermer, revoirGeste, lancer }) {
  const S = styles;
  const section = (titre, texte) => (
    <div key={titre}>
      <h3 style={S.aideTitre2}>{titre}</h3>
      <p style={S.aideTexte}>{texte}</p>
    </div>
  );
  return (
    <div style={S.voile} onClick={fermer}>
      <div style={{ ...S.plaque, maxWidth: 400, gap: 10 }} onClick={e => e.stopPropagation()}>
        <h2 style={S.plaqueTitre}>PÉTANQUE ! — LES RÈGLES EN DEUX MINUTES</h2>
        {section("Le but",
          `Le premier au nombre de points choisi gagne (5, 9 ou 13). À chaque mène, l'équipe qui a la boule
           la plus proche du cochonnet marque un point par boule mieux placée que la
           meilleure boule adverse.`)}
        {section("Une mène",
          `Le premier joueur lance le cochonnet — assez loin, sinon il faut recommencer.
           Ensuite joue toujours l'équipe qui n'a pas le point. Quand il n'y a plus de
           boules, on compte.`)}
        {section("Pointer ou tirer",
          `Pointer : la boule part en cloche, retombe à mi-chemin et roule jusqu'au
           cochonnet — en l'air, elle passe par-dessus les autres. Tirer : elle vole
           jusqu'à son point de chute et frappe sec — c'est comme ça qu'on fait un
           carreau.`)}
        {lancer !== "fronde"
          ? section("Le geste",
            `Pose le doigt un peu sous l'endroit où tu veux que la boule tombe : la cible
             se pose juste au-dessus. Glisse pour l'ajuster, puis ne bouge plus — le cercle
             se resserre, c'est ta précision. Lève le doigt : la boule part. Pas de force à
             régler, c'est la hauteur du coup qui décide du roulé.`)
          : section("Le geste",
            `Touche le terrain et tire vers l'arrière : la flèche donne la direction,
             la longueur du geste donne la force — elle ne s'affiche pas, ça se juge à
             l'œil.`)}
        {section("Boule morte",
          `Une boule qui touche une ligne — au fond comme sur les côtés — est morte :
           elle finit sa course hors du terrain et ne compte plus.`)}
        {section("Les terrains",
          `Classique : tout le terrain tient à l'écran. Long 10 m : la caméra suit
           l'action et la mini-carte montre l'ensemble.`)}
        {section("Les bots",
          `L'hôte peut ajouter des joueurs artificiels — Fanny la débutante, le Pointeur
           correct, le Fada chirurgical — dans n'importe quelle équipe : on peut jouer
           seul. Un joueur qui laisse filer trois lancers peut être remplacé par un bot,
           et reprendre sa place dès qu'il revient.`)}
        {section("La tournée",
          `L'équipe qui gagne une mène offre une tournée de pastis à qui elle veut. Trois
           mènes d'affilée et les vainqueurs trinquent aussi. Chaque verre trouble un peu
           plus la vue — et l'ouïe. L'équipe qui finit à zéro est Fanny.`)}
        {section("À plusieurs",
          `Jusqu'à 9 joueurs et 3 équipes. Tout le monde entre le même code de partie,
           chacun sur son appareil, et chaque lancer se rejoue en direct chez les autres.`)}
        {revoirGeste && <button className="bs" onClick={revoirGeste}>REVOIR LE GESTE</button>}
        <button className="bp" onClick={fermer}>ALLEZ, ON JOUE</button>
      </div>
    </div>
  );
}

// ---------- Composant principal -----------------------------------

export default function Petanque() {
  const [screen, setScreen] = useState("entry"); // entry | in
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [game, setGame] = useState(null);
  const [meId, setMeId] = useState(null);
  const [angle, setAngle] = useState(0);
  const [power, setPower] = useState(55);
  const [mode, setMode] = useState("point"); // point | tir
  const [cigales, setCigales] = useState(false);
  const [ambiance, setAmbiance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [animating, setAnimating] = useState(false);
  const [, setTic] = useState(0); // horloge du compte à rebours
  const [decorPret, setDecorPret] = useState(0); // photo de décor arrivée
  const [niveauBot, setNiveauBot] = useState("pointeur");
  // Le panneau de réglages s'ouvre et se ferme, et il est fermé en arrivant :
  // les valeurs par défaut suffisent à lancer une partie sans jamais l'ouvrir.
  const [reglagesOuverts, setReglagesOuverts] = useState(false);
  const [galerie, setGalerie] = useState(false); // choix de la figure
  const vueRef = useRef("dessus");
  const charteRef = useRef("actuelle");
  // La caméra de la vue joueur et l'avancement du geste. Purement locaux :
  // ils se déduisent de l'état déjà partagé et ne le touchent jamais.
  const camRef = useRef(null);
  const effetsRef = useRef(effetsNeufs());
  const tracesRef = useRef([]);
  const lastRef = useRef(0);          // horloge du lissage de caméra
  // LES TRACES ET LA POUSSIÈRE de la vue joueur. Rien n'en part : c'est du
  // décor, reconstruit sur chaque appareil à partir des corps qu'il rejoue.
  // Appelé à chaque image, AVANT puis APRÈS stepPhysics.
  const avantPasRef = useRef(null);
  const avantPas = bodies => { avantPasRef.current = bodies.map(b => (b.pose || 0)); };
  const apresPas = (bodies, T) => {
    const av = avantPasRef.current;
    const pm = T.L / T.metres, DEP = departDe(T);
    const tr = tracesRef.current;
    bodies.forEach((b, i) => {
      const enMetres = p => [(p.x - DEP.x) / pm, (DEP.y - p.y) / pm];
      // la chute : un trou dans le sable, de la poussière, et pour une
      // plombée (qui tombe droit, donc ne roule pas) une secousse. Une
      // plombée touche DEUX fois : elle rebondit (lot 6 ter), et chaque
      // contact creuse son trou.
      if (av && (b.pose || 0) > av[i]) {
        const [X, Z] = enMetres(b);
        tr.push({ k: "trou", x: X, z: Z, r: (b.r / pm) * 1.4 });
        const v = Math.hypot(b.vx || 0, b.vy || 0);
        semerPoussiere(effetsRef.current, { pm, x0: DEP.x, y0: DEP.y }, T, b, Math.min(1.6, v / 14));
        // une plombée fait trembler l'image ; le cochonnet, lui, ne pèse rien
        // Une plombée tombe droit : elle ne garde presque rien de sa
        // vitesse horizontale (`chute`), et c'est elle qui fait trembler
        // l'image. Le cochonnet, lui, ne pèse rien.
        if (b.kind !== "coch" && b.chute !== undefined && b.chute < 0.25) {
          camRef.current = camRef.current || cameraRepos();
          camRef.current.secousse = 0.05;
        }
      }
      // le sillon : la trace d'une boule qui roule
      const bouge = Math.hypot(b.vx || 0, b.vy || 0) > 0.6;
      if (bouge && !(b.air > 0)) {
        b.sillon = b.sillon || [];
        const [X, Z] = enMetres(b);
        const d = b.sillon[b.sillon.length - 1];
        if (!d || Math.hypot(d[0] - X, d[1] - Z) > 0.05) b.sillon.push([X, Z]);
      } else if (b.sillon && b.sillon.length > 1) {
        tr.push({ k: "sillon", pts: b.sillon }); b.sillon = null;
      }
    });
    if (tr.length > 60) tr.splice(0, tr.length - 60);
  };

  // LE TEMPS ÉCOULÉ depuis la dernière image. Un seul relevé par image, et
  // tout le monde s'en sert : la physique (qui en tire son nombre de pas),
  // la caméra, la poussière. Plafonné à quatre pas : un téléphone qui
  // revient de l'arrière-plan ne doit pas faire bondir la partie.
  const dtCamera = () => {
    const t = performance.now();
    const dt = lastRef.current ? Math.min(PAS_PHYS * PAS_MAX, (t - lastRef.current) / 1000) : PAS_PHYS;
    lastRef.current = t;
    return dt;
  };
  // LE RETOUR EN VISÉE après le coup. Hors vol et hors geste, rien ne
  // redessine : la caméra ne bougeait donc que par à-coups, une image par
  // rendu React — le saut qu'on voyait à l'arrivée. Elle a maintenant sa
  // propre boucle, et un mouvement à elle (`majRetour`) qui part à la
  // vitesse qu'elle avait et s'arrête en douceur sur la vue de visée.
  const RETOUR_CAMERA = 1.4;          // secondes
  const suiviRef = useRef(false);     // la caméra suivait-elle une boule ?
  const retourRef = useRef(null);
  const boucleCamRef = useRef(0);
  const camPrecRef = useRef(null);
  const vitCamRef = useRef({ p: [0, 0, 0], t: [0, 0, 0] });
  // La vitesse de la caméra, relevée d'une image à l'autre : c'est elle
  // qu'on recolle au départ du retour.
  const noterVitesseCamera = dt => {
    const c = camRef.current, pr = camPrecRef.current, v = vitCamRef.current;
    if (c && pr && dt > 0) {
      for (let i = 0; i < 3; i++) {
        v.p[i] = (c.p[i] - pr.p[i]) / dt;
        v.t[i] = (c.t[i] - pr.t[i]) / dt;
      }
    }
    camPrecRef.current = c ? { p: c.p.slice(), t: c.t.slice() } : null;
  };
  // Une image de caméra : soit le retour la mène, soit le lissage habituel.
  const avancerCamera = (T, corps, cible, dt) => {
    // LE MOMENT DU SAUT. Tant qu'une boule roule vite, la caméra la suit ;
    // sous le seuil, elle voulait d'un coup revenir en visée, et
    // l'exponentielle partait à sa vitesse maximale — la caméra se
    // retournait d'une image à l'autre. C'est ici qu'on prend la main :
    // à la bascule, on lance le retour, qui repart de la vitesse de suivi.
    const suit = !!cameraVoulue(T, corps, cible).suit;
    if (suiviRef.current && !suit && !cible && !retourRef.current) lancerRetourCamera();
    suiviRef.current = suit;
    if (retourRef.current && !cible) {
      const r = retourRef.current;
      // Ce qui reste de l'image quand la courbe se termine en son milieu :
      // on le donne au lissage ordinaire, sinon cette image-là n'avance
      // qu'à moitié et la caméra a l'air d'hésiter.
      const restant = Math.max(0, r.t + dt - r.D);
      const { cam, fini } = majRetour(r, dt);
      camRef.current = cam;
      if (fini) {
        retourRef.current = null;
        if (restant > 1e-6) camRef.current = cameraVisee(T, corps, cible, camRef.current, restant);
      }
    } else {
      retourRef.current = null;
      camRef.current = cameraVisee(T, corps, cible, camRef.current, dt);
    }
    noterVitesseCamera(dt);
    return camRef.current;
  };
  // La caméra est-elle revenue à sa place ? Le lissage exponentiel ne
  // l'atteint jamais tout à fait : 4 mm, c'est moins d'un pixel à l'écran.
  const cameraPosee = () => {
    const c = camRef.current;
    if (!c) return true;
    const r = cameraRepos();
    let e = Math.abs((c.zoom || 1) - 1);
    for (let i = 0; i < 3; i++) e = Math.max(e, Math.abs(c.p[i] - r.p[i]), Math.abs(c.t[i] - r.t[i]));
    return e < 0.004 && (c.secousse || 0) < 0.002;
  };
  // La boucle de la caméra : elle tourne tant que la caméra n'est pas
  // rentrée. Sans elle, hors vol et hors geste, la caméra n'avançait que
  // d'un pas par rendu React — d'où les sauts, après un coup comme après
  // une visée abandonnée.
  const camToursRef = useRef(0);
  const boucleCamera = () => {
    boucleCamRef.current = 0;
    if (vueRef.current !== "joueur" || viseeRef.current.drag || camToursRef.current++ > 400) {
      retourRef.current = null; camToursRef.current = 0; return;
    }
    const enRetour = !!retourRef.current;
    dessinerRef.current && dessinerRef.current();
    if (!animatingRef.current) MESURE.image(enRetour ? "retour" : "caméra");
    if (retourRef.current || !cameraPosee()) boucleCamRef.current = requestAnimationFrame(boucleCamera);
    else camToursRef.current = 0;
  };
  const animerCamera = () => {
    if (!boucleCamRef.current && vueRef.current === "joueur" && !cameraPosee()) {
      camToursRef.current = 0;
      boucleCamRef.current = requestAnimationFrame(boucleCamera);
    }
  };
  const lancerRetourCamera = () => {
    if (vueRef.current !== "joueur" || !camRef.current) return;
    const c = camRef.current, v = vitCamRef.current;
    retourRef.current = retourNeuf(
      { p: c.p.slice(), t: c.t.slice(), zoom: c.zoom || 1, secousse: c.secousse || 0 },
      { p: v.p.slice(), t: v.t.slice() }, cameraRepos(), RETOUR_CAMERA);
    if (!boucleCamRef.current) boucleCamRef.current = requestAnimationFrame(boucleCamera);
  };
  // L'ÉLAN DU BRAS, comme dans le prototype (`elancer`, 0,22 s). Il
  // commence À L'INSTANT où le doigt se lève, pendant qu'on relit l'état
  // partagé et qu'on annonce le lancer. C'est lui qui remplace l'écran
  // figé : le joueur voit son bras partir, pas une image arrêtée.
  const ELAN = 0.22;                     // secondes
  const elanRef = useRef(null);
  const boucleElanRef = useRef(0);
  // LE BRAS PART TOUT DE SUITE, avant même qu'on sache quelle boule part :
  // c'est la première chose faite au lâcher, et elle ne coûte rien.
  const lancerElan = (coup, mode) => {
    if (vueRef.current !== "joueur") return;
    elanRef.current = {
      t0: performance.now(),
      a0: -0.9,                          // le bras est en arrière, concentré
      a1: COUPS_DONNEE[coup] ? COUPS_DONNEE[coup].theta : 0.45,
      mode: mode === "tir" ? "tir" : "point",
      corps: null,
    };
    if (!boucleElanRef.current) boucleElanRef.current = requestAnimationFrame(pasElan);
  };
  // LA CAMÉRA SUIT, dès que le corps est construit — quelques
  // millisecondes plus tard. Elle glisse alors de la visée vers la caméra
  // de vol, et le zoom revient à 1 avec la loi du prototype, de façon à
  // être arrivée pile au moment où la boule part. Le passage se fait par
  // la même courbe que le retour (lot 6 bis) : elle part à la vitesse
  // qu'a la caméra — nulle ici, la visée était posée.
  const armerCameraElan = (corps, T) => {
    const e = elanRef.current;
    if (!e || !corps || !T) return;
    e.corps = corps;
    if (camRef.current) {
      const c = camRef.current, v = vitCamRef.current;
      const w = cameraVoulue(T, [corps], null);
      const reste = Math.max(0.05, ELAN - (performance.now() - e.t0) / 1000);
      // ELLE ARRIVE EN MOUVEMENT, et à la bonne place. Le suivi de vol est
      // un lissage de position : il traîne derrière la boule d'une longueur
      // fixe, v·dt/(1 − e^(−k·dt)), et avance alors à la vitesse de la
      // boule. C'est CETTE place et CETTE vitesse que l'élan vise. Viser la
      // position idéale faisait ralentir la caméra presque à l'arrêt au
      // moment du départ, le temps que le lissage reprenne son retard.
      const pm = T.L / T.metres, k = 60 / pm;
      const vw = [corps.vx * k, 0, -corps.vy * k];        // m/s, repère du monde
      const n = Math.hypot(vw[0], vw[2]) || 1;
      const dt = 1 / 60, traine = (n * dt) / (1 - Math.exp(-3.4 * dt));
      const dec = [(vw[0] / n) * traine, 0, (vw[2] / n) * traine];
      const vf = { p: vw.slice(), t: vw.slice() };
      retourRef.current = retourNeuf(
        { p: c.p.slice(), t: c.t.slice(), zoom: c.zoom || 1, secousse: c.secousse || 0 },
        { p: v.p.slice(), t: v.t.slice() },
        { p: [w.p[0] - dec[0], w.p[1], w.p[2] - dec[2]],
          t: [w.t[0] - dec[0], w.t[1], w.t[2] - dec[2]], zoom: 1 }, reste, vf);
    }
  };
  const arreterElan = () => {
    cancelAnimationFrame(boucleElanRef.current);
    boucleElanRef.current = 0; elanRef.current = null;
  };
  const pasElan = () => {
    boucleElanRef.current = 0;
    const e = elanRef.current, cv = canvasRef.current, g = gameRef.current;
    if (!e || !cv || !g || vueRef.current !== "joueur") return;
    if (!e.vu) { e.vu = 1; MESURE.jalon("élan"); }
    const k = Math.min(1, (performance.now() - e.t0) / (ELAN * 1000));
    const dt = dtCamera();
    majEffets(effetsRef.current, dt);
    const T = terrainDe(g);
    avancerCamera(T, e.corps ? [e.corps] : [], null, dt);
    MESURE.camera(camRef.current, "élan");
    const lui = g.players.find(p => p.id === nextToPlay(g));
    dessinerVueJoueur(cv.getContext("2d"), g, makeBodies(g), null, T, {
      largeur: largeurVue, hauteur: VIEW_H, densite: densiteVue(), charte: charteRef.current,
      couleurs: TEAM_COLORS, cam: camRef.current,
      traces: tracesRef.current, effets: effetsRef.current, mesure: MESURE,
      mode: e.mode,
      // la loi du prototype : lerp(a0, a1, k²) — le bras accélère
      alpha: e.a0 + (e.a1 - e.a0) * k * k,
      tientLaBoule: true,
      figures: { lanceur: lui && lui.fig ? { ...lui.fig, team: lui.team } : null },
    });
    MESURE.image("élan");
    // Le vol prend la main SUR UNE IMAGE DE L'ÉLAN, dès que le top départ
    // est atteint : passer par un minuteur puis par une nouvelle demande
    // d'image coûtait deux ou trois images de plus.
    if (e.demarrer && Date.now() >= e.quand) {
      const f = e.demarrer; e.demarrer = null; f(); return;
    }
    if (k < 1 || e.demarrer) boucleElanRef.current = requestAnimationFrame(pasElan);
  };
  const gesteRenduRef = useRef({ debut: 0, mode: "point" });
  // Les deux réglages du lot 2. Personnels, conservés entre les parties, et
  // changeables EN COURS DE PARTIE : c'est tout l'intérêt de la comparaison.
  // Ils ne touchent pas à l'état partagé — ce sont deux façons de dessiner
  // le même état, pas deux états.
  const [vue, setVue] = useState(() => {
    // La vue de visée du prototype est la vue par défaut ; la vue du
    // dessus reste disponible en réglage.
    try { return localStorage.getItem("petanque.vue") === "dessus" ? "dessus" : "joueur"; } catch { return "joueur"; }
  });
  const [charte, setCharte] = useState(() => {
    try { return localStorage.getItem("petanque.charte") === "ivoire" ? "ivoire" : "actuelle"; } catch { return "actuelle"; }
  });
  const choisirVue = v => { setVue(v); try { localStorage.setItem("petanque.vue", v); } catch {} };
  const choisirCharte = c => { setCharte(c); try { localStorage.setItem("petanque.charte", c); } catch {} };
  const [options, setOptions] = useState(false);
  const CH = charteDe(charte);
  vueRef.current = vue; charteRef.current = charte;
  // Le compteur : bandeau replié en jeu, plaque complète en surimpression.
  // `plaque` vaut null, "score" (ouverture automatique 2 s en fin de mène)
  // ou "clic" (le joueur l'a ouverte, elle reste jusqu'à ce qu'il la ferme).
  const [plaque, setPlaque] = useState(null);
  const [scoresAvant, setScoresAvant] = useState(null); // pour faire grimper le jeton
  const scoresVusRef = useRef(null);
  const [aide, setAide] = useState(false);
  const [cri, setCri] = useState(null); // cris du Sud et annonces de tournée, même bandeau
  // Le cri s'efface tout seul : minuteur porté par un ref, jamais annulé
  // par un simple rendu (un nettoyage d'effet le faisait, et le cri restait)
  const criTimerRef = useRef(null);
  const crier = useCallback((texte, ms) => {
    clearTimeout(criTimerRef.current);
    setCri(texte);
    criTimerRef.current = setTimeout(() => setCri(null), ms);
  }, []);
  // Mini-didacticiel : à la première partie sur cet appareil
  const [tuto, setTuto] = useState(false);
  useEffect(() => {
    if (screen !== "in" || game?.phase !== "playing") return;
    try { if (!localStorage.getItem("petanque.tuto")) setTuto(true); } catch {}
  }, [screen, game?.phase]);
  const fermerTuto = () => { setTuto(false); try { localStorage.setItem("petanque.tuto", "1"); } catch {} };
  // LE LANCER : à la donnée par défaut. La fronde reste disponible le temps
  // de comparer en vraie partie. Réglage personnel, retenu sur l'appareil,
  // qui n'écrit RIEN dans l'état partagé — rangé avec la vue et la charte.
  const [lancer, setLancer] = useState(() => {
    try { return localStorage.getItem("petanque.lancer") === "fronde" ? "fronde" : "donnee"; } catch { return "donnee"; }
  });
  const choisirLancer = v => { setLancer(v); try { localStorage.setItem("petanque.lancer", v); } catch {} };
  // LA LIGNE D'AIDE DU GESTE. Elle accompagne le didacticiel, et c'est
  // tout : posée en permanence, elle cache le joueur. Ensuite, à qui la
  // veut — réglage personnel, éteint par défaut.
  const [ligneAide, setLigneAide] = useState(() => {
    try { return localStorage.getItem("petanque.aide") === "1"; } catch { return false; }
  });
  const choisirLigneAide = v => {
    setLigneAide(v);
    try { localStorage.setItem("petanque.aide", v ? "1" : "0"); } catch {}
  };
  // Le coup choisi, à la donnée : roulette, demi-portée, plombée ou tir.
  const [coup, setCoup] = useState("demi");
  // La visée, entièrement locale : la cible, le cercle, l'immobilité du
  // doigt. Rien n'en sort de l'appareil — ni vers Firebase, ni vers les
  // autres joueurs. Le ref porte la vérité image par image, l'état React
  // ne sert qu'à réveiller le rendu quand la phase change.
  const viseeRef = useRef({ cible: null, drag: false, ancre: null, off: null, doigt: null, ht: 0, foc: null, t: 0 });
  const [viseeRev, setViseeRev] = useState(0);
  const majVisee = () => setViseeRev(n => n + 1);
  // LE MESSAGE DU CHRONOMÈTRE a son propre état : `notice` est remis à vide
  // par throwBoule dès qu'il démarre, et le joueur n'aurait jamais le temps
  // de lire pourquoi sa boule est partie. Celui-ci survit au lancer.
  const [messageChrono, setMessageChrono] = useState("");
  const chronoTimerRef = useRef(null);
  const direChrono = texte => {
    clearTimeout(chronoTimerRef.current);
    setMessageChrono(texte);
    chronoTimerRef.current = setTimeout(() => setMessageChrono(""), 3500);
  };

  // Le retour au lanceur après le coup : « Main posée », « Trop pressé » ou
  // « La main tremblait », 1,5 s, pour lui seul.
  const [retour, setRetour] = useState("");
  const retourTimerRef = useRef(null);
  const direRetour = texte => {
    clearTimeout(retourTimerRef.current);
    setRetour(texte);
    retourTimerRef.current = setTimeout(() => setRetour(""), 1500);
  };
  const [geste, setGeste] = useState(null); // { angle, power, valide } pendant le glissé
  const gesteRef = useRef(null);
  // Le cri du Sud : quand l'équipe qui tient le point change (premier
  // point de la mène compris), on le crie — pas sur le lancer qui termine
  // la mène, la pop-in prend le relais. Cri choisi par rotation.
  // Largeur interne du canvas épousant le cadre : mesurée au chargement
  // et à chaque changement de taille
  const cadreRef = useRef(null);
  const bandeRef = useRef(null);
  // Un compteur : la fenêtre vit dans VIEW_W / VIEW_H, cet état ne sert
  // qu'à redemander un rendu quand elle change.
  const [, setVueRev] = useState(0);
  const largeurVue = VIEW_W;
  // Largeur de la bande fixe, en pixels CSS : son canvas est dessiné 1:1, sans
  // object-fit ni mise à l'échelle. Les cotes des maquettes s'y appliquent donc
  // au pixel près, et rien n'a plus à « rattraper » le letterbox du terrain.
  const [largeurBande, setLargeurBande] = useState(390);
  useEffect(() => {
    const el = cadreRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const mesurer = () => {
      const bw = el.clientWidth, bh = el.clientHeight; // la boîte intérieure, bordures exclues
      if (bw < 10 || bh < 10) return;
      // la fenêtre interne est la boîte, au pixel CSS près : aucune mise à
      // l'échelle, donc les cotes en pixels valent ce qu'elles disent.
      const d = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
      if (reglerVue(bw, bh, d)) setVueRev(n => n + 1);
      setLargeurBande(l => (l === bw ? l : bw));
    };
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, [screen, game?.phase]);
  // La bande fixe se redessine seulement quand sa largeur change : c'est un
  // décor, il ne bouge jamais d'une image à l'autre.
  useEffect(() => {
    const cv = bandeRef.current;
    if (!cv) return;
    const dpr = Math.min(3, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    cv.width = Math.round(largeurBande * dpr);
    cv.height = Math.round(BANDE_H * dpr);
    const cx = cv.getContext("2d");
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bande = bandeDecor();
    // le décor est centré et couvre toujours toute la largeur, sans parallaxe :
    // une bande FIXE ne glisse pas quand la caméra se déplace
    const w = Math.max(bande.width, largeurBande);
    cx.drawImage(bande, Math.round((largeurBande - w) / 2), 0, w, BANDE_H);
  }, [largeurBande, largeurVue, screen, game?.phase]);
  const tenantRef = useRef({ mene: null, team: null });
  const criCompteurRef = useRef(0);
  useEffect(() => {
    if (!game || game.phase !== "playing" || !game.mene) { tenantRef.current = { mene: null, team: null }; return; }
    const m = game.mene;
    const tenant = m.cochonnet && m.boules.some(b => !b.dead) ? (scoreMene(game)?.team ?? null) : null;
    const ref = tenantRef.current;
    if (ref.mene !== m.num) { ref.mene = m.num; ref.team = tenant; return; } // nouvelle mène : on repart sans crier
    if (tenant && tenant !== ref.team && m.boules.length >= 3 && !game.sansCris) { // avant, prendre le point est trivial
      const n = criCompteurRef.current++;
      crier(`${CRIS[n % CRIS.length]} ${TEAM_NAMES[tenant].replace("Équipe ", "").toUpperCase()} PREND LE POINT`, 2500);
      ref.team = tenant;
      return;
    }
    ref.team = tenant ?? ref.team; // on suit le tenant même sans crier
  }, [game?.rev]);
  // Tapis figé à l'écran entre un lancer et la suite (voir « figer »)
  const [gel, setGel] = useState(null);
  const gelRef = useRef(null);
  gelRef.current = gel;
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const replayedRef = useRef(null); // id du dernier lancer déjà animé sur cet appareil
  // La plus haute version que cet appareil a vue passer, MÊME IGNORÉE
  // (une annonce reçue pendant un vol, par exemple). Le résultat d'un
  // lancer se numérote au-dessus : personne ne doit pouvoir l'ignorer.
  const revVueRef = useRef(0);
  // Combien d'états venus d'ailleurs cet appareil a adoptés. Un lancer
  // qui attend encore son verdict s'en sert pour savoir si la partie a
  // continué sans lui.
  const etrangersRef = useRef(0);
  // Le dernier lancer parti de cet appareil (voir `throwBoule`).
  const dernierVolRef = useRef(null);
  const meIdRef = useRef(null);
  const seenTourneeRef = useRef(0);
  const autoLancerRef = useRef(""); // évite de déclencher deux fois le lancer du timer
  const botRef = useRef("");        // idem pour le coup d'un bot
  const tourneeBotRef = useRef("");   // ... et pour sa tournée
  const tourneeExpRef = useRef("");   // expiration de la tournée déjà appliquée
  gameRef.current = game;

  // Le chronomètre part du moment où CET appareil voit le tour commencer,
  // jamais de l'horloge de celui qui a enregistré l'état (deux téléphones
  // décalés déclenchaient des lancers automatiques avant l'heure). L'ancre
  // elle-même est posée plus bas, une fois `turnId` connu.
  const tourVuRef = useRef(null);
  const tourDepuisRef = useRef(Date.now());
  const pauseDepuisRef = useRef(null);
  // Une tournée en attente bloque la mène suivante : personne ne lance
  // tant que l'équipe gagnante n'a pas choisi (ou laissé passer 20 s).
  const tourneeEnAttente = !!game && game.phase === "playing" && !!game.tourneePending;
  const tourneeVueRef = useRef(null);
  const tourneeDepuisRef = useRef(Date.now());
  if ((game?.tourneePending || null) !== tourneeVueRef.current) {
    tourneeVueRef.current = game?.tourneePending || null;
    tourneeDepuisRef.current = Date.now();
  }
  const tourneeReste = Math.max(0, TEMPS_TOURNEE - Math.floor((Date.now() - tourneeDepuisRef.current) / 1000));
  // Depuis quand ce client voit un lancer annoncé (enCours) : passé 8 s sans
  // résultat, le lanceur a disparu et quelqu'un d'autre peut jouer
  const enCoursVuRef = useRef(false);
  const enCoursDepuisRef = useRef(0);
  if (!!game?.enCours !== enCoursVuRef.current) {
    enCoursVuRef.current = !!game?.enCours;
    enCoursDepuisRef.current = Date.now();
  }

  const me = game?.players.find(p => p.id === meId) || null;
  // Qui mène la partie (salon, propositions, coups des bots) : le premier
  // joueur humain ; si la table n'a plus que des bots, l'appareil du
  // premier joueur qui s'est fait remplacer — sinon personne ne les ferait
  // jouer.
  const meneur = meneurDe(game);
  const isHost = !!meneur && meneur.id === meId;
  const turnId = game && game.phase === "playing" ? nextToPlay(game) : null;
  const myTurn = turnId !== null && turnId === meId && !me?.bot;
  // L'horloge du tour s'ancre sur l'IDENTITÉ DU TOUR, plus sur `rev`.
  // `rev` change à chaque écriture : un joueur qui rejoignait, une tournée
  // choisie ou un réglage modifié rendaient vingt secondes pleines au joueur
  // en train de viser. La clé ne bouge que quand le tour change vraiment.
  const cleTour = cleDuTour(game, turnId);
  if (cleTour !== tourVuRef.current) {
    tourVuRef.current = cleTour;
    tourDepuisRef.current = Date.now();
    pauseDepuisRef.current = null;
  }
  // LA PAUSE. Elle vit dans l'état partagé, mais sans horodatage : chaque
  // appareil la mesure à SA propre horloge, exactement comme il mesure le
  // tour. Aucune comparaison d'horloges entre téléphones.
  const enPause = !!(game && game.phase === "playing" && game.pause);
  if (enPause && pauseDepuisRef.current === null) pauseDepuisRef.current = Date.now();
  if (!enPause && pauseDepuisRef.current !== null) {
    // Reprise : l'origine du tour avance de la durée que CET appareil a vue
    // passer. Le décompte repart là où son écran l'avait laissé.
    tourDepuisRef.current += Date.now() - pauseDepuisRef.current;
    pauseDepuisRef.current = null;
  }
  const pauseEcoulee = enPause && pauseDepuisRef.current !== null
    ? Math.floor((Date.now() - pauseDepuisRef.current) / 1000) : 0;
  const pauseReste = Math.max(0, TEMPS_PAUSE - pauseEcoulee);
  const pauseurId = enPause ? game.pause.par : null;
  const pauseur = pauseurId ? game.players.find(p => p.id === pauseurId) : null;
  // Le bouton n'existe que dans l'app, en partie privée, et pour le joueur
  // dont c'est le tour. Tout le monde SUBIT la pause, y compris les invités.
  const peutMettreEnPause = estApp() && !!game?.privee && myTurn && !enPause
    && game?.phase === "playing" && !animating && !gel && !tourneeEnAttente;
  // Phase de visée : c'est mon tour et rien ne bouge. Déclaré ici, avant le
  // rendu du canvas qui s'en sert pour ancrer la caméra sur le cercle.
  const peutLancer = myTurn && !animating && !gel && !tourneeEnAttente && !enPause;
  const cochToThrow = !!(game && game.phase === "playing" && game.mene && !game.mene.cochonnet);
  const ivresseNiveau = Math.min(6, (game && me && game.drinks && game.drinks[me.team]) || 0);
  const T = terrainDe(game);

  // Réglages remis au hasard avant chaque coup : pas de repère d'un lancer à l'autre
  const randomizeAim = useCallback(() => {
    const amax = terrainDe(gameRef.current).angleMax;
    setAngle(Math.round((Math.random() - 0.5) * 1.6 * amax));
    setPower(25 + Math.round(Math.random() * 75));
  }, []);

  useEffect(() => { if (myTurn) randomizeAim(); }, [myTurn, randomizeAim]);

  useEffect(() => { meIdRef.current = meId; }, [meId]);

  // Photo de décor optionnelle : cherchée une fois, elle remplace le dessin
  useEffect(() => { chargerPhotoDecor(() => setDecorPret(x => x + 1)); }, []);

  // Arrivée par un lien ?partie=CODE : le code est déjà rempli. Sinon on en
  // propose un, pour que créer une partie ne demande qu'un prénom.
  // Arrivée par un lien ?partie=CODE : le code est déjà là, on ne propose
  // que de rejoindre. Sinon : créer une partie (code tiré), ou rejoindre
  // avec un code.
  const [codeDuLien, setCodeDuLien] = useState(null);
  const [saisirCode, setSaisirCode] = useState(false);
  useEffect(() => {
    let dansLien = null;
    try { dansLien = new URLSearchParams(location.search).get("partie"); } catch {}
    if (dansLien) { setCodeDuLien(dansLien.toUpperCase()); setCode(dansLien.toUpperCase()); }
  }, []);
  const creerPartie = () => { const c = codeAleatoire(); setCode(c); join(c); };

  // Traces dans le sable : terrain neuf au début de la partie, ratissé
  // entre deux mènes (il en reste un souvenir).
  const meneTracesRef = useRef(-1);
  useEffect(() => {
    if (!game || game.phase !== "playing" || !game.mene) { meneTracesRef.current = -1; return; }
    if (gel) return; // on ratisse quand le tapis final a été vu
    if (meneTracesRef.current === -1) reinitialiserTraces();
    else if (meneTracesRef.current !== game.mene.num) estomperTraces(0.3);
    meneTracesRef.current = game.mene.num;
  }, [game?.phase, game?.mene?.num, gel]);

  useEffect(() => { reglerIvresseCigales(ivresseNiveau); }, [ivresseNiveau]);

  // Le son ne part que sur demande : les boutons cigales et musique sont les seuls déclencheurs
  // (décision des joueurs de la partie test).

  // Une tournée vient d'être offerte : le même bandeau que les cris du Sud
  useEffect(() => {
    const lt = game?.lastTournee;
    if (!lt || lt.id === seenTourneeRef.current) return;
    seenTourneeRef.current = lt.id;
    const cible = TEAM_NAMES[lt.to].replace("Équipe ", "").toUpperCase();
    crier(me && lt.to === me.team
      ? (lt.surprise ? "SURPRISE ! Trois mènes d'affilée… vous trinquez aussi !" : `Santé ! ${TEAM_NAMES[lt.from].replace("Équipe ", "").toUpperCase()} vous offre la tournée`)
      : (lt.surprise ? `${cible} enchaîne trois mènes — tournée surprise !` : `Tournée de pastis : ${cible} régale`), 3200);
  }, [game, me]);

  // --- synchronisation -------------------------------------------
  const animatingRef = useRef(false);
  animatingRef.current = animating;
  const refreshRef = useRef(null);

  // Le drapeau doit suivre tout de suite : `refresh` le consulte dans la
  // foulée d'un setAnimating, avant tout nouveau rendu. Sans cela, le
  // rafraîchissement de fin de rejeu se croyait encore en animation et ne
  // faisait rien — le spectateur restait sur l'état d'avant le lancer
  // jusqu'au sondage suivant, puis tout sautait d'un coup.
  const poserAnimating = useCallback(v => { animatingRef.current = v; setAnimating(v); }, []);

  // Après un lancer, on garde à l'écran les boules telles que la simulation
  // les a laissées : jusqu'à l'arrivée du résultat officiel (au plus 8 s),
  // et au moins 3 s quand la mène vient de se terminer, pour que chacun
  // voie où ça s'est joué avant que le terrain ne soit ratissé.
  const verifierGel = useCallback(() => {
    const g = gelRef.current;
    if (!g) return;
    const now = Date.now();
    if (now >= g.max || (g.commit && now >= g.min)) { gelRef.current = null; setGel(null); }
  }, []);
  const figer = useCallback((bodies, rev, finMene, commitConnu) => {
    const now = Date.now();
    const g = { bodies, rev, finMene, commit: commitConnu,
                min: finMene ? now + 3200 : 0, max: now + (commitConnu ? 3200 : 8000) };
    gelRef.current = g; setGel(g);
    setTimeout(verifierGel, g.min - now + 20);
    setTimeout(verifierGel, g.max - now + 20);
  }, [verifierGel]);
  // Le résultat officiel tarde (flux temps réel muet, lanceur plus lent) :
  // on va le chercher à intervalles courts au lieu d'attendre le sondage.
  const rattraper = useCallback((rev) => {
    let n = 0;
    const essai = async () => {
      const g = gelRef.current;
      if (!g || g.rev !== rev || g.commit) return;
      if (refreshRef.current) await refreshRef.current();
      if (++n < 6) setTimeout(essai, 500 * n);
    };
    setTimeout(essai, 400);
  }, []);

  // Rejoue un lancer sur cet appareil (flux entrant, ou bouton « Revoir »)
  // `sansAttendre` : le lancer a déjà commencé pour de bon ailleurs (c'est
  // celui qui a gagné la réservation) — on ne se cale pas sur son top
  // départ, donné par une horloge qui n'est pas la nôtre.
  const lancerAnimationReplay = useCallback((g, revoir, sansAttendre) => {
    const cv = canvasRef.current;
    if (!cv || !g.replay || g.phase === "lobby") return;
    const Tg = terrainDe(g);
    const bodies = g.replay.before.boules.map(b => ({ ...b, r: R_BOULE, mass: 1, vx: 0, vy: 0, kind: "boule" }));
    if (g.replay.before.cochonnet) {
      bodies.push({ ...g.replay.before.cochonnet, r: R_COCH, mass: MASSE_COCH, vx: 0, vy: 0, kind: "coch" });
    }
    bodies.push({ ...g.replay.thrown });
    const moi = g.players.find(p => p.id === meIdRef.current);
    const ivresse = Math.min(6, (g.drinks && moi && g.drinks[moi.team]) || 0);
    const who = g.players.find(p => p.id === g.replay.thrown.pid);
    poserAnimating(true);
    gesteRenduRef.current = { debut: 0, mode: g.replay.thrown?.tir ? "tir" : "point" };
    const ctx = cv.getContext("2d");
    const marquer = !revoir; // un « Revoir » ne recreuse pas le terrain
    let pas = 0, temps = 0, accu = 0, rendu = false, retourImages = 0, premiereImage = 0;
    const finir = () => {
      if (marquer) fusionnerTraces();
      poserAnimating(false); setNotice("");
      if (marquer) {
        // Même physique, mêmes boules : le résultat se devine déjà. On le
        // garde à l'écran, et on va chercher la version officielle.
        const coch = bodies.find(b => b.kind === "coch");
        const prov = structuredClone(g);
        prov.mene.cochonnet = coch ? { x: coch.x, y: coch.y } : null;
        prov.mene.boules = bodies.filter(b => b.kind === "boule")
          .map(b => ({ x: b.x, y: b.y, team: b.team, pid: b.pid, dead: b.dead || undefined }));
        const pid = g.replay.thrown.pid;
        if (g.replay.thrown.kind !== "coch" && pid) {
          prov.mene.left[pid] = Math.max(0, (prov.mene.left[pid] || 0) - 1);
        }
        // Rejoué depuis une ANNONCE, le résultat officiel reste à venir : on
        // l'attend. Rejoué depuis un état qui est déjà un résultat (cet
        // appareil n'avait pas vu l'annonce, ou regardait le lancer d'un
        // appareil qui a perdu la boule), il n'y a plus rien à attendre.
        figer(bodies, g.rev, nextToPlay(prov) === null, !g.enCours);
        if (g.enCours) rattraper(g.rev);
      }
      refreshRef.current && refreshRef.current();
    };
    const loop = () => {
      try {
        MESURE.debut();
        // Même horloge que le lancer : autant de pas de 1/60 s que le
        // temps écoulé en contient, quatre au plus.
        const dtR = dtCamera();
        temps += dtR;
        accu += Math.min(dtR, PAS_PHYS * PAS_MAX);
        let moving = true, ceTour = 0;
        while (accu >= PAS_PHYS && ceTour < PAS_MAX) {
          avantPas(bodies);
          moving = stepPhysics(bodies, Tg);
          apresPas(bodies, Tg);
          accu -= PAS_PHYS;
          pas++; ceTour++;
          MESURE.corps(bodies[bodies.length - 1], pas);
          if (!moving) { accu = 0; break; }
        }
        if (pas && !premiereImage) { premiereImage = 1; MESURE.jalon("vol"); }
        marquerTraces(bodies, Tg, marquer);
        if (vueRef.current === "joueur") {
          const lanceurId = g.replay?.thrown?.pid;
          const lui = g.players.find(p => p.id === lanceurId) || g.players.find(p => p.id === nextToPlay(g));
          majEffets(effetsRef.current, dtR);
          avancerCamera(Tg, bodies, null, dtR);
          MESURE.camera(camRef.current, retourRef.current ? "retour" : "vol");
          // le geste dure deux dixièmes de seconde, au départ du lancer
          const gr = gesteRenduRef.current;
          const av = Math.max(0, Math.min(1, temps / 0.2));
          dessinerVueJoueur(ctx, g, bodies, null, Tg, {
            largeur: largeurVue, hauteur: VIEW_H, densite: densiteVue(), charte: charteRef.current,
            couleurs: TEAM_COLORS, cam: camRef.current,
            traces: tracesRef.current, effets: effetsRef.current, mesure: MESURE,
            mode: gr.mode, alpha: -0.9 * (av < 1 ? 1 - av : 0),
            figures: { lanceur: lui && lui.fig ? { ...lui.fig, team: lui.team } : null },
          });
        } else {
          drawField(ctx, g, bodies, null, ivresse, Tg);
        }
        MESURE.image(retourRef.current ? "retour" : "vol");
        if (moving && pas < 1200) { requestAnimationFrame(loop); return; }
        if (!rendu) {
          rendu = true; retourImages = 0;
          if (!retourRef.current && !cameraPosee()) lancerRetourCamera();
          finir();
        }
        if (retourRef.current && retourImages++ < 150) {
          if (animatingRef.current) requestAnimationFrame(loop); else animerCamera();
        }
      } catch (e) { finir(); }
    };
    // Le top départ vient de l'horloge du lanceur : on le borne, une horloge
    // décalée ne doit ni retarder le rejeu de dix secondes ni le faire
    // partir avant que l'annonce soit complète.
    // Même règle que chez le lanceur : on part au top annoncé, ou tout de
    // suite s'il est passé, et on rattrape alors le retard — l'annonce peut
    // avoir traîné sur le réseau. Une horloge décalée ne doit pas pour
    // autant faire attendre dix secondes.
    const retard = revoir || sansAttendre ? 0 : Date.now() - (g.replay.startAt || 0);
    // Comme chez le lanceur : on joue à vitesse normale depuis le début.
    // Un appareil qui reçoit l'annonce tard a du retard sur le lanceur, et
    // le garde ; son résultat n'en est pas moins le même, au bit près.
    accu = PAS_PHYS;
    if (retard >= 0) requestAnimationFrame(loop);
    else setTimeout(() => requestAnimationFrame(loop), Math.min(1500, -retard));
  }, [poserAnimating, figer, rattraper]);

  // Intégrer un état reçu (par le flux temps réel ou par le sondage de secours)
  const integrer = useCallback((g) => {
    if (!g) return;
    // On retient la version AVANT de décider si on l'adopte : même ignoré
    // (un vol est en cours), cet état a existé, et d'autres l'ont adopté.
    if ((g.rev || 0) > revVueRef.current) revVueRef.current = g.rev;
    if (animatingRef.current) return;
    if (gameRef.current && g.rev <= (gameRef.current.rev || 0)) {
      // LA BASE EST EN RETARD SUR NOUS. Ce qu'elle vient de nous envoyer est
      // PLUS ANCIEN que le résultat que cet appareil a publié et tient
      // toujours pour vrai : une écriture partie avant lui est arrivée
      // après, et l'a recouvert — l'annonce d'un appareil qui a perdu la
      // boule, restée longtemps sur le réseau. Tous les appareils
      // l'ignorent, mais la base, elle, resterait dessus, « lancer en
      // cours », jusqu'au coup suivant. Celui qui tient la boule remet son
      // résultat en place.
      const v = dernierVolRef.current;
      if (v && v.publie && v.publie === gameRef.current && (g.rev || 0) < (v.publie.rev || 0)) ecrireGame(code, v.publie);
      return;
    }
    etrangersRef.current++;
    setGame(g);
    const gelEnCours = gelRef.current;
    if (gelEnCours && g.rev > gelEnCours.rev) { gelEnCours.commit = true; verifierGel(); }
    if (g.replay && g.replay.id !== replayedRef.current) {
      replayedRef.current = g.replay.id;
      lancerAnimationReplay(g);
    }
  }, [lancerAnimationReplay, verifierGel, code]);

  const refresh = useCallback(async () => {
    if (!code || animatingRef.current) return;
    integrer(await loadGame(code));
  }, [code, integrer]);
  refreshRef.current = refresh;

  // Flux temps réel Firebase (Server-Sent Events) : la base pousse chaque
  // mise à jour dès qu'elle arrive, sans attendre le prochain sondage
  useEffect(() => {
    if (screen === "entry" || !code) return;
    const es = new EventSource(`${DB_URL}/petanque/${encodeURIComponent(code)}.json`);
    const onPut = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg && msg.path === "/") integrer(normalize(msg.data));
        else refreshRef.current && refreshRef.current();
      } catch {}
    };
    es.addEventListener("put", onPut);
    es.addEventListener("patch", () => { refreshRef.current && refreshRef.current(); });
    return () => es.close();
  }, [screen, code, integrer]);

  useEffect(() => {
    if (screen === "entry") return;
    const t = setInterval(refresh, POLL_MS);
    return () => clearInterval(t);
  }, [screen, refresh]);

  // Resynchroniser dès que l'app redevient visible (retour d'un autre onglet/app)
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [refresh]);

  // --- horloge du timer de lancer --------------------------------
  useEffect(() => {
    if (!game || game.phase !== "playing" || animating) return;
    const t = setInterval(() => setTic(x => x + 1), 1000);
    return () => clearInterval(t);
  }, [game?.phase, animating]);

  // Pendant la pause, le temps écoulé est figé à l'instant où elle a commencé.
  const ecouleMs = game && game.phase === "playing"
    ? (enPause && pauseDepuisRef.current !== null
        ? pauseDepuisRef.current - tourDepuisRef.current
        : Date.now() - tourDepuisRef.current)
    : 0;
  const tempsLancer = lancer === "donnee" ? TEMPS_LANCER_DONNEE : TEMPS_LANCER;
  const resteTemps = Math.max(0, tempsLancer - Math.floor(ecouleMs / 1000));

  // Timer dépassé : le joueur lance au hasard tout seul ; si son appareil
  // est absent, un autre appareil exécute le lancer pour lui (4 s de grâce)
  useEffect(() => {
    if (!game || game.phase !== "playing" || animating || gel || tourneeEnAttente || enPause || !turnId) return;
    const marque = turnId + ":" + (game.rev || 0);
    if (autoLancerRef.current === marque) return;
    const amax = terrainDe(game).angleMax;
    const hasardA = Math.round((Math.random() - 0.5) * 1.9 * amax);
    const hasardP = 25 + Math.round(Math.random() * 75);
    const lui = game.players.find(p => p.id === turnId);
    if (lui?.bot) return; // un bot ne se fait pas doubler par le chronomètre
    if (myTurn && ecouleMs > tempsLancer * 1000) {
      autoLancerRef.current = marque;
      // À la donnée, une cible posée est une intention : la boule part
      // AVEC LA VISÉE DE CET INSTANT — la cible du moment, et la
      // concentration du moment (doigt posé et immobile : la valeur de s
      // à cet instant ; doigt levé ou en mouvement : 1,7). Sans cible
      // posée, rien ne change : on lance au hasard, comme avant.
      const donnee = lancerDuChrono(lancer, viseeRef.current, coupDuTour());
      if (donnee) {
        // une cible posée est une intention : on le dit autrement
        direChrono("Temps écoulé : la boule part avec ta visée");
        throwBoule(meId, angle, power, mode, true, donnee);
      } else {
        direChrono("Temps écoulé — la boule part toute seule !");
        throwBoule(meId, hasardA, hasardP, "point", true);
      }
    } else if (!myTurn && ecouleMs > (tempsLancer + 4) * 1000) {
      autoLancerRef.current = marque;
      direChrono(`Temps écoulé pour ${lui?.name ?? "…"} — lancer automatique !`);
      // Cet appareil-ci ne connaît pas la visée de l'absent — elle n'a
      // jamais quitté le sien. Il lance au hasard, comme avant.
      throwBoule(turnId, hasardA, hasardP, "point", true);
    }
  });

  // --- les bots ---------------------------------------------------
  // Voir doitJouerPourLeBot : l'hôte tout de suite, les autres après la
  // grâce ; throwBoule revérifie l'état et s'efface si un lancer est déjà
  // annoncé, donc deux clients ne jouent jamais le même coup.
  useEffect(() => {
    if (!game || animating || gel || tourneeEnAttente || enPause || !turnId) return;
    if (!doitJouerPourLeBot(game, meId, ecouleMs)) return;
    const lui = game.players.find(p => p.id === turnId);
    const marque = turnId + ":" + (game.rev || 0);
    if (botRef.current === marque) return;
    botRef.current = marque;
    setTimeout(() => {
      const g = gameRef.current;
      if (!g || g.phase !== "playing" || animatingRef.current || nextToPlay(g) !== turnId || g.enCours) {
        botRef.current = ""; // rien joué : on retentera au prochain battement d'horloge
        return;
      }
      // Il essaie ses lancers dans sa tête, puis lance à la donnée — quel
      // que soit le réglage de l'appareil qui l'héberge.
      const coup = coupDuBot(g, terrainDe(g), lui);
      throwBoule(turnId, angle, power, mode, false, coup);
    }, 1200);
  });

  // LE BANC peut déclencher, à l'instant qu'il choisit, le lancer
  // automatique du tour en cours — exactement l'appel que fait le
  // chronomètre ci-dessus quand le temps est écoulé. C'est ce qui permet
  // de faire lancer la même boule par deux appareils à 50 ms d'écart
  // (lot 6 sexies). `window.BANC` n'existe que dans les pages de banc.
  useEffect(() => {
    if (typeof window === "undefined" || !window.BANC) return;
    window.BANC.lancerAuto = () => {
      const g = gameRef.current;
      const id = g && g.phase === "playing" ? nextToPlay(g) : null;
      if (!id) return "personne ne doit jouer";
      const amax = terrainDe(g).angleMax;
      const hasardA = Math.round((Math.random() - 0.5) * 1.9 * amax);
      const hasardP = 25 + Math.round(Math.random() * 75);
      throwBoule(id, hasardA, hasardP, "point", true);
      return id;
    };
    // ce que CET appareil tient pour vrai : le banc compare les écrans
    window.BANC.etat = () => gameRef.current;
    window.BANC.occupe = () => animatingRef.current || !!gelRef.current;
  });

  // Passé le délai, l'hôte passe la tournée pour l'équipe qui n'a pas
  // choisi : une tournée ne bloque jamais une partie.
  // (l'hôte à l'échéance, n'importe quel client 3 s plus tard : l'hôte
  // peut être parti)
  useEffect(() => {
    if (!tourneeEnAttente || tourneeReste > 0) return;
    if (!isHost && Date.now() - tourneeDepuisRef.current < (TEMPS_TOURNEE + 3) * 1000) return;
    const marque = game.tourneePending + ":" + (game.mene?.num ?? 0);
    if (tourneeExpRef.current === marque) return;
    tourneeExpRef.current = marque;
    offrirTournee(null, game.tourneePending);
  });

  // Une équipe qui n'a que des bots offre sa tournée toute seule, sinon
  // personne ne boirait jamais dans une partie en solo.
  useEffect(() => {
    if (!game || game.phase !== "playing" || !game.tourneePending) return;
    if (!isHost && Date.now() - tourneeDepuisRef.current < GRACE_BOT_MS) return; // l'hôte d'abord
    const t = game.tourneePending;
    if (game.players.some(p => p.team === t && !p.bot)) return; // un humain décide
    const marque = "t" + t + ":" + (game.mene?.num ?? 0);
    if (tourneeBotRef.current === marque) return;
    tourneeBotRef.current = marque;
    const autres = activeTeams(game).filter(x => x !== t);
    setTimeout(() => {
      if (!autres.length || gameRef.current?.tourneePending !== t) { tourneeBotRef.current = ""; return; }
      offrirTournee(autres[Math.floor(Math.random() * autres.length)], t);
    }, 700);
  });

  // --- dessin -----------------------------------------------------
  // Un seul dessin du terrain, appelé par l'effet ci-dessous (à chaque
  // changement d'état) ET par la boucle du geste (à chaque image, le temps
  // que le doigt reste posé : le cercle de précision se resserre en continu).
  const dessinerRef = useRef(null);
  dessinerRef.current = () => {
    const cv = canvasRef.current;
    if (!cv || !game || game.phase === "lobby" || animatingRef.current) return;
    MESURE.debut();
    // `aim` couvre toute la phase de visée : c'est lui qui ancre la caméra sur
    // le cercle de lancer, et le repère de direction part de ce cercle pendant
    // toute la visée, aux deux modes de lancer (maquette-terrain-long.html).
    const base = geste ? { angle: geste.angle, progression: (geste.power - 25) / 75, trace: true }
      : peutLancer ? { angle, progression: 0, trace: true }
      : null;
    // La visée à la donnée vient s'y ajouter : cible, cercle, doigt. Tout est
    // calculé ici, à l'affichage, et n'existe que sur cet appareil.
    let visee = base;
    if (lancer === "donnee" && peutLancer) {
      const V = viseeRef.current;
      const DEP = departDe(T);
      let d = null;
      if (V.cible) {
        const dx = V.cible.x - DEP.x, dy = V.cible.y - DEP.y;
        const D = Math.hypot(dx, dy) || 1;
        const { etat, s } = etatDeVisee();
        const { lat, prof } = dispersion(T, D, coupDuTour(), s);
        d = { cible: V.cible, lat, prof, ux: dx / D, uy: dy / D, etat, drag: V.drag, doigt: V.doigt };
      } else {
        d = { cible: null };
      }
      // la caméra du grand terrain : figée pendant le geste, recentrée dès
      // que le doigt se lève
      visee = { ...(base || { angle: 0, progression: 0 }), trace: false, donnee: d,
                foc: V.drag ? V.foc : focDeVisee() };
    }
    const ctx2 = cv.getContext("2d");
    if (vue === "joueur") {
      const lanceur = turnPlayer && turnPlayer.fig
        ? { ...turnPlayer.fig, team: turnPlayer.team } : null;
      const corpsVus = gel ? gel.bodies : makeBodies(game);
      // Pendant la concentration (doigt immobile depuis plus de 0,15 s), la
      // caméra garde sa place, se tourne vers la cible et la focale zoome —
      // exactement comme le prototype.
      const V = viseeRef.current;
      const concentre = lancer === "donnee" && V.drag && V.cible && V.ht > CONCENTRE_MIN;
      const dt = dtCamera();
      majEffets(effetsRef.current, dt);
      avancerCamera(T, corpsVus, concentre ? V.cible : null, dt);
      MESURE.camera(camRef.current, retourRef.current ? "retour" : "visée");
      const coupVu = lancer === "donnee" ? coupDuTour() : mode;
      dessinerVueJoueur(ctx2, game, corpsVus, visee, T, {
        largeur: largeurVue, hauteur: VIEW_H, densite: densiteVue(), charte,
        couleurs: TEAM_COLORS, figures: { lanceur }, cam: camRef.current,
        traces: tracesRef.current, effets: effetsRef.current, mesure: MESURE,
        mode: coupVu === "tir" ? "tir" : "point",
        heading: V.cible ? Math.atan2((V.cible.x - departDe(T).x), (departDe(T).y - V.cible.y)) : 0,
        tientLaBoule: true,
      });
    } else {
      drawField(ctx2, game, gel ? gel.bodies : null, visee && { ...visee, charte }, ivresseNiveau, T);
    }
  };
  useEffect(() => { dessinerRef.current(); },
    [game, angle, myTurn, animating, screen, ivresseNiveau, T, decorPret, gel, geste,
     largeurVue, peutLancer, vue, charte, lancer, coup, viseeRev]);

  // Fin de mène : la plaque complète s'ouvre deux secondes, le jeton grimpe
  // jusqu'à son nouveau cran, puis elle se referme. Même composant que le
  // clic sur le bandeau — un seul panneau à maintenir.
  const cleScores = game ? TEAMS.map(t => game.scores?.[t] || 0).join("-") : "";
  useEffect(() => {
    if (!game || game.phase !== "playing") { scoresVusRef.current = cleScores; return; }
    if (scoresVusRef.current === null || scoresVusRef.current === undefined) {
      scoresVusRef.current = cleScores; return; // première vue : rien à annoncer
    }
    if (scoresVusRef.current === cleScores) return;
    const avant = scoresVusRef.current.split("-").map(Number);
    scoresVusRef.current = cleScores;
    setScoresAvant(Object.fromEntries(TEAMS.map((t, i) => [t, avant[i] || 0])));
    setPlaque("score");
    const monte = setTimeout(() => setScoresAvant(null), 90); // le jeton grimpe
    const ferme = setTimeout(() => setPlaque(p => (p === "score" ? null : p)), 2200);
    return () => { clearTimeout(monte); clearTimeout(ferme); };
  }, [cleScores, game?.phase]);

  // --- entrée -----------------------------------------------------
  async function join(codeForce) {
    const n = name.trim(), c = (typeof codeForce === "string" ? codeForce : code).trim().toUpperCase();
    if (!n || !c) { setNotice("Entre ton prénom et un code de partie."); return; }
    setBusy(true); setNotice(""); setCode(c);
    let g = await loadGame(c);
    if (!g) {
      g = normalize({
        rev: 0, phase: "lobby", players: [], scores: { A: 0, B: 0, C: 0 },
        drinks: { A: 0, B: 0, C: 0 }, terrain: TERRAIN_UNIQUE,
        boulesEach: 3, cible: TARGET, sansTournee: true, sansCris: true,
        privee: true, pause: null, // partie créée par partage de lien = privée
        mene: null, winner: null, lastResult: null,
      });
    }
    const existing = g.players.find(p => p.name.toLowerCase() === n.toLowerCase());
    if (existing) {
      setMeId(existing.id);
      if (existing.bot && existing.remplace) { // il était remplacé : il reprend sa place
        delete existing.bot; delete existing.niveau; delete existing.remplace;
        if (g.absents) g.absents[existing.id] = 0;
        await saveGame(c, g);
      }
    } else {
      const p = ajouterJoueur(g, n);
      if (!p) {
        setNotice("Toutes les places sont prises — tu peux regarder la partie.");
        setMeId(null);
      } else {
        setMeId(p.id);
        if (g.phase !== "lobby") {
          setNotice(`Tu entres chez ${TEAM_NAMES[p.team]} — tes boules arrivent à la mène suivante.`);
        }
        if (!(await saveGame(c, g))) { setNotice("Impossible d'enregistrer, réessaie."); setBusy(false); return; }
      }
    }
    replayedRef.current = g?.replay?.id ?? null;
    seenTourneeRef.current = g?.lastTournee?.id ?? 0;
    setGame(g);
    setScreen("in");
    setBusy(false);
  }

  // Toute modification part de la dernière version stockée, pour ne pas
  // écraser ce que les autres joueurs viennent de faire.
  async function mutate(fn) {
    const base = (await loadGame(code)) || game;
    const g = structuredClone(base);
    fn(g);
    setGame(g);
    if (!(await saveGame(code, g))) setNotice("Échec de synchronisation — réessaie.");
  }

  const pickTeam = t => mutate(g => {
    const p = g.players.find(p => p.id === meId);
    if (p) p.team = t;
  });

  const ajouterBot = t => mutate(g => {
    if (g.players.length >= 9 || g.players.filter(p => p.team === t).length >= 3) return;
    const pris = new Set(g.players.map(p => p.name));
    const prenom = PRENOMS_BOT.find(n => !pris.has(n)) || "Bot " + (g.players.length + 1);
    // Les bots piochent dans les mêmes figures et reçoivent un numéro par la
    // même règle : rien ne doit trahir un bot.
    const b = {
      id: "b" + Date.now().toString(36) + idAleatoire(),
      name: prenom, team: t, bot: true, niveau: niveauBot,
    };
    g.players.push(b);
    b.fig = figureParDefaut(g, b.id, t);
  });

  const retirerBot = id => mutate(g => { g.players = g.players.filter(p => p.id !== id); });

  // Un spectateur peut entrer dans la partie dès qu'une place est libre
  const entrerEnJeu = () => mutate(g => {
    const p = ajouterJoueur(g, name.trim() || "Invité");
    if (!p) { setNotice("Toutes les équipes sont au complet."); return; }
    setMeId(p.id);
    setNotice(`Tu entres chez ${TEAM_NAMES[p.team]} — tes boules arrivent à la mène suivante.`);
  });

  // Un joueur parti sans prévenir : un bot prend sa place sans arrêter la
  // partie. Il garde son nom, ses boules et sa place dans l'ordre.
  const remplacerParBot = id => mutate(g => {
    const p = g.players.find(x => x.id === id);
    if (!p || p.bot) return;
    p.bot = true; p.niveau = niveauBot; p.remplace = true;
    g.absents = g.absents || {}; g.absents[id] = 0;
  });

  const laisserJoueur = id => mutate(g => { g.absents = g.absents || {}; g.absents[id] = 0; });

  // --- la pause ---------------------------------------------------
  // Le garde-fou est dans l'ÉCRITURE, pas seulement sur le bouton : mutate
  // relit le dernier état avant d'écrire, donc deux appareils ne peuvent ni
  // se doubler ni contourner la règle en fabriquant un clic.
  const mettreEnPause = () => mutate(g => { poserPause(g, meId); });
  const reprendre = () => mutate(g => { leverPause(g, meId); });
  // Expiration : au bout de deux minutes, le joueur absent passe la main à
  // un bot. Il garde son nom et ses boules, et reprendra sa place en
  // rejoignant — c'est exactement le chemin d'un joueur déconnecté.
  const pauseExpireeRef = useRef("");
  useEffect(() => {
    if (!enPause || pauseReste > 0) return;
    // l'appareil meneur d'abord ; n'importe quel autre 5 s plus tard, au cas
    // où le meneur serait justement celui qui est parti
    if (!isHost && pauseEcoulee < TEMPS_PAUSE + 5) return;
    const marque = pauseurId + ":" + (game.pause.tour || "");
    if (pauseExpireeRef.current === marque) return;
    pauseExpireeRef.current = marque;
    mutate(g => {
      if (!g.pause || g.pause.par !== pauseurId) return;
      expirerPause(g, niveauBot);
    });
  });

  // ... et s'il revient, il récupère ses boules
  const reprendreMain = () => mutate(g => {
    const p = g.players.find(x => x.id === meId);
    if (!p) return;
    delete p.bot; delete p.niveau; delete p.remplace;
    g.absents = g.absents || {}; g.absents[meId] = 0;
    setNotice("");
  });

  const setBoules = n => mutate(g => { g.boulesEach = n; });
  const setSansTournee = v => mutate(g => { g.sansTournee = !!v; });
  const setSansCris = v => mutate(g => { g.sansCris = !!v; });
  const setCible = n => mutate(g => { g.cible = n; });

  // --- la figure ---------------------------------------------------
  const changerFigure = (champ, valeur) => mutate(g => {
    const p = g.players.find(x => x.id === meId);
    if (!p) return;
    const fig = { ...p.fig, [champ]: valeur };
    if (champ === "nom" || champ === "chef") {
      const impose = chefImpose(g, p.id, p.team, fig.nom, fig.chef);
      if (impose) {
        fig.chef = impose;
        setNotice(`Un coéquipier a déjà ce ${FIGURES[fig.nom].nom} : tu prends le ${COUVRE_CHEFS[impose].nom.toLowerCase()}.`);
        setTimeout(() => setNotice(""), 5000);
      }
    }
    p.fig = fig;
  });
  const changerNumero = n => mutate(g => {
    const p = g.players.find(x => x.id === meId);
    if (!p) return;
    if (!numeroDisponible(g, n, p.id)) {
      setNotice(`Le numéro ${n} est déjà pris dans cette partie.`);
      setTimeout(() => setNotice(""), 4000);
      return;
    }
    p.fig = { ...p.fig, num: n };
  });

  async function start() {
    const base = (await loadGame(code)) || game;
    if (!activeTeams(base).length) { setNotice("Il faut au moins un joueur."); return; }
    // NOUVELLE PARTIE : les réservations de la précédente s'en vont. On
    // attend la réponse (trois secondes au plus) AVANT d'ouvrir la partie :
    // un effacement qui arriverait après le premier lancer emporterait sa
    // réservation avec lui.
    await effacerReservations(code);
    await mutate(g => {
      if (activeTeams(g).length < 2) { // une seule équipe : un bot complète une équipe vide, pas d'impasse
        const vide = TEAMS.find(t => !g.players.some(p => p.team === t));
        const pris = new Set(g.players.map(p => p.name));
        const prenom = PRENOMS_BOT.find(n => !pris.has(n)) || "Marius";
        g.players.push({ id: "b" + Date.now().toString(36) + idAleatoire(), name: prenom, team: vide, bot: true, niveau: "pointeur" });
        setNotice(`${prenom} complète ${TEAM_NAMES[vide]}`);
        setTimeout(() => setNotice(""), 5000);
      }
      g.phase = "playing";
      newMene(g, activeTeams(g)[0], 1);
    });
  }

  const resetGame = () => mutate(g => {
    effacerReservations(code); // la partie est finie : ses réservations aussi
    g.phase = "lobby"; g.scores = { A: 0, B: 0, C: 0 };
    g.drinks = { A: 0, B: 0, C: 0 }; g.tourneePending = null; g.lastTournee = null; g.streak = null;
    g.mene = null; g.winner = null; g.lastResult = null;
  });

  // Après une mène gagnée, n'importe quel joueur de l'équipe gagnante
  // peut offrir la tournée : le premier qui clique décide
  const offrirTournee = (cible, deLaPart) => mutate(g => {
    const from = deLaPart || me?.team;
    if (!from || g.tourneePending !== from) return; // déjà réglée par un coéquipier
    g.tourneePending = null;
    if (cible) {
      g.drinks = g.drinks || { A: 0, B: 0, C: 0 };
      g.drinks[cible] = (g.drinks[cible] || 0) + 1;
      g.lastTournee = { from, to: cible, id: Date.now() };
    }
  });

  // --- lancer -----------------------------------------------------
  // pid : le joueur qui lance (soi-même, ou le retardataire du timer)
  // `donnee` : { coup, cible, s } quand le lancer vient du geste à la donnée.
  // Absent, tout le chemin de la fronde est strictement celui d'avant.
  async function throwBoule(pid = meId, angleV = angle, powerV = power, modeV = mode, auto = false, donnee = null) {
    if (animating) return;
    if (pid === meId && !myTurn && !me?.bot) return;
    // L'INSTANT DU LÂCHER. Tout se date à partir de là : l'élan du bras,
    // le top départ annoncé aux autres appareils, et le compteur `?mesure`.
    const lache = Date.now();
    MESURE.jalon("lâcher");
    poserAnimating(true);
    // L'ÉTAT LOCAL SUFFIT POUR PARTIR. Le flux temps réel le tient à jour ;
    // on ne demande plus rien au réseau avant de lancer. En 4G avec un VPN,
    // cette lecture-là prenait une demi-seconde, et le vol partait en retard
    // avant de rattraper en accéléré — la boule apparaissait déjà en l'air.
    // La vérification n'est pas abandonnée : elle est reportée au commit,
    // où elle départage proprement deux lancers concurrents (voir `commit`).
    const latest = gameRef.current || game;
    if (latest.phase !== "playing" || nextToPlay(latest) !== pid) {
      arreterElan(); poserAnimating(false);
      botRef.current = "";
      if (pid === meId && !me?.bot) setNotice("Le jeu a évolué entre-temps — vérifie que c'est bien ton tour.");
      return;
    }
    // Un autre client a déjà annoncé ce lancer et n'a pas fini de le jouer :
    // on s'efface, sauf si ça dure trop (lanceur disparu)
    const annonceRecente = latest.enCours && !(enCoursVuRef.current && Date.now() - enCoursDepuisRef.current > 8000);
    if (annonceRecente) { arreterElan(); poserAnimating(false); botRef.current = ""; return; }
    const lanceur = latest.players.find(p => p.id === pid);
    if (!lanceur) { arreterElan(); poserAnimating(false); return; }
    setNotice("");
    // LE BRAS D'ABORD : il part avant tout le reste, et ne dépend de rien.
    lancerElan(donnee ? donnee.coup : modeV === "tir" ? "tir" : "demi",
               modeV === "tir" || (donnee && donnee.coup === "tir") ? "tir" : "point");
    MESURE.jalon("élan lancé");
    const Ts = terrainDe(latest);
    // L'ivresse ne touche plus au geste (décision des joueurs : le flou
    // suffit) ; seule l'imprécision naturelle du lancer demeure, et elle
    // grandit avec la force.
    const ivresse = Math.min(6, (latest.drinks && latest.drinks[lanceur.team]) || 0);
    let genre, thrown;
    if (donnee) {
      // LE POINT DE CHUTE est tiré ICI, une seule fois, sur l'appareil du
      // lanceur — exactement comme le bruit angulaire de la fronde. Ensuite
      // tout est déterministe : les autres appareils rejouent le corps reçu,
      // sans rien savoir ni de la cible ni de la concentration.
      genre = !latest.mene.cochonnet ? "coch" : donnee.coup;
      thrown = lancerDonnee(Ts, genre, donnee.cible, donnee.s,
                            genre === "coch" ? { pid } : { team: lanceur.team, pid });
    } else {
      const echelle = Ts.angleMax / 25; // le bruit angulaire suit l'ouverture du terrain
      const noise = (Math.random() - 0.5) * 3 * (powerV / 100) * echelle;
      const puissance = Math.min(100, Math.max(25, powerV));
      const rad = ((angleV + noise) * Math.PI) / 180;
      genre = !latest.mene.cochonnet ? "coch" : modeV === "tir" ? "tir" : "point";
      thrown = corpsLance(Ts, genre, puissance, rad, genre === "coch" ? { pid } : { team: lanceur.team, pid });
    }
    // LA CAMÉRA PREND LE RELAIS : elle sait maintenant quelle boule part,
    // donc où elle doit se trouver quand celle-ci quittera la main.
    armerCameraElan(thrown, Ts);
    MESURE.jalon("corps prêt");
    const st = structuredClone(latest);
    const bodies = makeBodies(st);
    bodies.push({ ...thrown });
    // Annonce immédiate du lancer : les autres appareils le rejouent en direct,
    // au même top départ — la physique déterministe garantit le même résultat
    const replayMeta = {
      id: lache,
      // LE TOP DÉPART : le lâcher plus l'élan du bras. C'est l'élan qui
      // sert de délai de propagation — 0,22 s, le temps du prototype.
      // Un appareil qui reçoit l'annonce plus tard part quand même tout de
      // suite et rattrape ce qu'il doit (voir `accu` dans la boucle).
      startAt: lache + Math.round(ELAN * 1000),
      before: {
        boules: st.mene.boules.map(b => ({ ...b })),
        cochonnet: st.mene.cochonnet ? { ...st.mene.cochonnet } : null,
      },
    };
    replayedRef.current = replayMeta.id;
    const annonce = structuredClone(latest);
    annonce.replay = { id: replayMeta.id, startAt: replayMeta.startAt, before: replayMeta.before, thrown };
    annonce.enCours = true; // levé par le commit
    // LA VERSION D'UNE ANNONCE NE DOIT RIEN À L'HORLOGE : c'est celle du
    // tapis de départ, plus un. Deux appareils qui annoncent depuis le même
    // tapis portent donc la même version — celui qui a reçu l'une ignore
    // l'autre — et le résultat, numéroté au moins deux crans plus haut
    // (voir `commit`), passe au-dessus des deux, quelle que soit l'heure
    // que croit avoir chaque téléphone.
    annonce.rev = (latest.rev || 0) + 1;
    // CE VOL, et ce qu'il devient. `annule` : il ne compte plus (un autre
    // appareil a obtenu la boule) — sa boucle s'arrête, il n'écrit plus
    // rien. `regle` se résout quand son sort est connu : vrai si son
    // résultat tient, faux s'il est effacé.
    const precedent = dernierVolRef.current;
    const vol = { id: replayMeta.id, jeton: (meId || "") + "-" + jetonNeuf(), depart: latest, avant: replayMeta.before,
                  annule: false, arrete: false, fini: false, suivant: null, vus: 0 };
    vol.regle = new Promise(r => { vol.regler = ok => { vol.fini = true; r(ok); }; });
    const fiche = { jeton: vol.jeton, id: replayMeta.id, startAt: replayMeta.startAt, thrown,
                    pid, par: meId || "", tour: cleDuTour(latest, pid) };
    // L'ANNONCE ET LA RÉSERVATION PARTENT ENSEMBLE, et rien ne les attend :
    // le vol est déjà parti sur l'état local. La réservation, c'est la
    // question posée à Firebase — « suis-je le premier à lancer cette
    // boule ? ». La réponse arrive pendant le vol.
    const partir = () => {
      ecrireGame(code, annonce);   // sans attendre : rien ne retient le vol
      MESURE.jalon("annonce envoyée");
      return reserverLancer(code, String(latest.rev || 0), fiche);
    };
    // Cas rare : le lancer précédent de CET appareil attend encore son
    // verdict (le réseau a traîné plus longtemps que son vol), et celui-ci
    // part du résultat qu'il a laissé à l'écran. On ne retient pas le
    // joueur pour autant — la boule part — mais on n'écrit rien de ce
    // lancer tant que le précédent n'est pas réglé : s'il est effacé,
    // celui-ci l'est aussi.
    const enchaine = precedent && !precedent.fini && precedent.arrete && !precedent.annule
      && etrangersRef.current === precedent.vus;
    if (enchaine) precedent.suivant = vol;
    dernierVolRef.current = vol;
    vol.verdict = (enchaine
      ? precedent.regle.then(tient => (tient && !vol.annule ? partir() : { verdict: "caduc" }))
      : partir()
    ).catch(() => ({ verdict: "sans-arbitre", raison: "erreur" }));
    vol.verdict.then(v => {
      MESURE.jalon("verdict " + v.verdict);
      if (v.verdict === "perdu") perdreLancer(vol, v.gagnant);
      else if (v.verdict === "caduc") { vol.annule = true; if (!vol.fini) vol.regler(false); }
    });
    // Le canvas peut manquer (écran d'accueil, partie terminée) : le lancer
    // doit aboutir quand même, sinon la partie reste figée sur ce coup.
    const ctx = canvasRef.current ? canvasRef.current.getContext("2d") : null;
    let pas = 0;
    // Le lanceur voit EXACTEMENT la même séquence que les autres : même
    // caméra, même geste. Seule la source des corps diffère — ici on simule,
    // là-bas on rejoue l'annonce — et la physique étant déterministe, le
    // résultat est le même image par image.
    gesteRenduRef.current = { debut: 0, mode: genre === "tir" ? "tir" : "point" };
    // la cible a fait son office : on l'efface, le joueur en posera une neuve
    viseeRef.current = { cible: null, drag: false, ancre: null, off: null, doigt: null, ht: 0, foc: null, t: 0 };
    let rendu = false, retourImages = 0, accu = 0, temps = 0, premiereImage = 0;
    const loop = () => {
      // Un autre appareil a obtenu cette boule : ce vol n'existe plus.
      // `perdreLancer` a déjà pris l'écran pour jouer le sien.
      if (vol.annule) return;
      try {
        MESURE.debut();
        // LE TEMPS RÉEL. La physique n'avance plus d'un pas par image mais
        // d'autant de pas de 1/60 s que le temps écoulé en contient ; le
        // reste attend l'image suivante. Un écran à 30 images par seconde
        // joue donc le même lancer, à la même vitesse, en le dessinant une
        // fois sur deux. La SUITE des pas, elle, ne change pas : la
        // simulation reste identique sur tous les appareils.
        const dtL = dtCamera();
        temps += dtL;
        // Le temps d'une image s'ajoute, plafonné à quatre pas : un onglet
        // qui revient de l'arrière-plan ne doit pas faire bondir la partie.
        // Mais le RETARD DE DÉPART, lui, reste dû : un appareil qui reçoit
        // l'annonce en retard le rattrape, quatre pas par image, jusqu'à
        // retomber en phase. La suite des pas ne change pas.
        accu += Math.min(dtL, PAS_PHYS * PAS_MAX);
        let tp = MESURE.debutPart();
        let moving = true, ceTour = 0;
        while (accu >= PAS_PHYS && ceTour < PAS_MAX) {
          avantPas(bodies);
          moving = stepPhysics(bodies, Ts);
          apresPas(bodies, Ts);
          accu -= PAS_PHYS;
          pas++; ceTour++;
          MESURE.corps(bodies[bodies.length - 1], pas);
          if (!moving) { accu = 0; break; }
        }
        if (pas && !premiereImage) { premiereImage = 1; MESURE.jalon("vol"); }
        MESURE.part("physique", tp);
        tp = MESURE.debutPart();
        marquerTraces(bodies, Ts);
        MESURE.part("traces", tp);
        tp = MESURE.debutPart();
        if (ctx && vueRef.current === "joueur") {
          majEffets(effetsRef.current, dtL);
          avancerCamera(Ts, bodies, null, dtL);
          MESURE.camera(camRef.current, retourRef.current ? "retour" : "vol");
          const av = Math.max(0, Math.min(1, temps / 0.2));
          dessinerVueJoueur(ctx, st, bodies, null, Ts, {
            largeur: largeurVue, hauteur: VIEW_H, densite: densiteVue(), charte: charteRef.current,
            couleurs: TEAM_COLORS, cam: camRef.current,
            traces: tracesRef.current, effets: effetsRef.current, mesure: MESURE,
            mode: gesteRenduRef.current.mode, alpha: -0.9 * (av < 1 ? 1 - av : 0),
            figures: { lanceur: lanceur.fig ? { ...lanceur.fig, team: lanceur.team } : null },
          });
        } else if (ctx) {
          drawField(ctx, st, bodies, null, ivresse, Ts);
        }
        MESURE.part("dessin", tp);
        MESURE.image(retourRef.current ? "retour" : "vol");
        if (moving && pas < 1200) { requestAnimationFrame(loop); return; }
        // La boule est arrivée. La boucle ne s'arrête pas là : elle tient
        // l'image pendant que la caméra rentre, sinon le retour n'aurait
        // personne pour le dessiner — c'était le saut. Le résultat, lui,
        // part tout de suite : on ne retarde pas la partie d'une seconde.
        if (!rendu) {
          rendu = true; retourImages = 0;
          let tf = MESURE.debutPart();
          fusionnerTraces();
          MESURE.part("fusion", tf);
          if (!retourRef.current && !cameraPosee()) lancerRetourCamera();
          tf = MESURE.debutPart();
          commit(st, bodies, thrown, replayMeta, pid, auto, vol);
          MESURE.part("commit", tf);
        }
        // Dès que le résultat est posé, c'est la boucle de caméra qui
        // dessine : elle, elle montre l'état frais. Le mouvement, lui, ne
        // se coupe pas — il vit dans `retourRef`, que les deux partagent.
        if (retourRef.current && retourImages++ < 150) {
          if (animatingRef.current) requestAnimationFrame(loop); else animerCamera();
        }
      } catch (e) {
        poserAnimating(false); // jamais bloquer la partie sur un souci d'affichage
        setNotice("Souci d'affichage pendant le lancer — le jeu se resynchronise.");
      }
    };
    // Le départ : au top annoncé, ou TOUT DE SUITE s'il est déjà passé —
    // et dans ce cas la boucle rattrape le retard, elle ne l'efface pas.
    const retard = Date.now() - replayMeta.startAt;
    // Le premier pas appartient au TOP DÉPART : on le met d'avance dans
    // l'accumulateur, sans quoi la boule attend encore une image avant de
    // quitter la main. Et RIEN DE PLUS : un vol ne se rejoue jamais en
    // accéléré. S'il part en retard, il reste en retard — la boule part de
    // la main, elle n'apparaît pas déjà en l'air.
    accu = PAS_PHYS;
    // L'élan tient l'écran JUSQUE-LÀ : on ne l'arrête qu'au moment où le
    // vol prend la main. L'arrêter plus tôt — à la fin des vérifications,
    // deux millisecondes après le lâcher — rendait l'écran figé qu'on
    // voulait supprimer.
    const demarrer = () => { if (vol.annule) return; MESURE.jalon("top"); arreterElan(); loop(); };
    if (retard >= 0) demarrer();
    else if (elanRef.current) {
      // l'élan tient l'écran et déclenchera le vol à l'heure dite ; le
      // minuteur n'est qu'un filet, si la boucle s'était arrêtée
      elanRef.current.demarrer = demarrer;
      elanRef.current.quand = replayMeta.startAt;
      // Deux chemins vers le top départ : l'image d'élan qui le franchit,
      // et ce minuteur, réglé dessus. Le premier qui y arrive gagne — sur
      // un téléphone chargé, les images peuvent être espacées de cent
      // millisecondes, et le minuteur, lui, tombe juste.
      const attendu = demarrer;
      setTimeout(() => {
        const e = elanRef.current;
        if (e && e.demarrer === attendu) { e.demarrer = null; attendu(); }
      }, -retard);
    } else setTimeout(demarrer, -retard);
  }

  // UN AUTRE APPAREIL A OBTENU CETTE BOULE. Le nôtre n'écrit plus rien pour
  // ce lancer ; il arrête son vol — ou efface son résultat, si la réponse
  // est arrivée après l'arrêt — et joue celui du gagnant depuis le début, à
  // vitesse normale, comme n'importe quel autre appareil. La fiche de
  // réservation contient le lancer du gagnant : on n'a rien à attendre du
  // flux, où notre propre annonce a pu recouvrir la sienne.
  const perdreLancer = (vol, gagnant) => {
    // Ce vol ne compte plus, ni ceux que cet appareil a construits dessus.
    for (let x = vol; x; x = x.suivant) x.annule = true;
    if (!vol.fini) vol.regler(false);
    arreterElan();
    botRef.current = "";
    const depart = vol.depart;
    const g = structuredClone(depart);
    g.replay = { id: gagnant.id, startAt: gagnant.startAt, before: vol.avant, thrown: gagnant.thrown };
    g.enCours = true;
    // Cet appareil en est au même point que s'il avait reçu l'annonce du
    // gagnant : la version du tapis de départ, plus un. Les deux annonces
    // (la sienne, la nôtre) s'ignorent alors d'elles-mêmes ; le résultat,
    // numéroté plus haut, sera adopté.
    g.rev = (depart.rev || 0) + 1;
    replayedRef.current = gagnant.id;
    gelRef.current = null; setGel(null);   // notre tapis final n'a jamais existé
    setGame(g);
    const lui = depart.players.find(p => p.id === gagnant.par);
    direChrono(`${lui ? lui.name : "Un autre joueur"} a lancé en même temps : c'est son lancer qui compte.`);
    lancerAnimationReplay(g, false, true);
  };

  // LA PUBLICATION ATTEND LE VERDICT, pas l'écran. Le plus souvent la
  // réponse est là bien avant l'arrêt de la boule, et l'état part aussitôt.
  // Si elle tarde, l'écran et la main sont déjà rendus ; l'écriture part
  // quand elle arrive. Un perdant n'écrit rien : `perdreLancer` s'en charge.
  const publierLancer = (vol, etat) => {
    vol.verdict.then(async (v) => {
      if (vol.annule || v.verdict === "perdu" || v.verdict === "caduc") return;
      // Entre l'arrêt et la réponse, cet appareil a adopté un état venu
      // d'ailleurs : la partie a continué sans ce lancer. On n'écrit pas
      // par-dessus.
      if (etrangersRef.current !== vol.vus) {
        for (let x = vol; x; x = x.suivant) x.annule = true;
        vol.regler(false);
        return;
      }
      const ok = await ecrireGame(code, etat);
      vol.regler(true);
      if (!ok) { setNotice("Échec de synchronisation — le jeu réessaiera."); return; }
      vol.publie = etat;   // ce que cet appareil a publié (voir `integrer`)
      for (let tour = 0; tour < 3; tour++) {
        const frais = await loadGame(code);
        if (!frais) return;
        // Les joueurs arrivés PENDANT le lancer : notre état ne les connaît
        // pas, et on vient de l'écrire par-dessus le leur. On les remet, et
        // on republie — personne ne perd sa place pour un vol de trois
        // secondes.
        const neufs = frais.players.filter(p => !etat.players.some(q => q.id === p.id));
        if (neufs.length) {
          const avec = structuredClone(gameRef.current || etat);
          for (const p of neufs) {
            if (!avec.players.some(q => q.id === p.id)) {
              avec.players.push(p);
              if (avec.mene && avec.mene.left[p.id] === undefined) avec.mene.left[p.id] = 0;
            }
          }
          setGame(avec);
          saveGame(code, avec);
          return;
        }
        // Firebase détient notre résultat, ou déjà la suite : `integrer`
        // fait le tri (il ignore ce qu'on a déjà).
        if ((frais.rev || 0) >= (etat.rev || 0)) { integrer(frais); return; }
        // FIREBASE EST EN RETARD SUR NOUS : une écriture plus ancienne est
        // arrivée APRÈS notre résultat et l'a recouvert — l'annonce d'un
        // appareil qui a perdu la boule, partie avant qu'il le sache et
        // restée longtemps sur le réseau. Les autres appareils l'ignorent
        // (sa version est plus basse), mais la base, elle, ne doit pas
        // rester dessus : c'est nous qui tenons la boule, on remet notre
        // résultat. Sauf si la partie a continué entre-temps.
        if (etrangersRef.current !== vol.vus) return;
        await ecrireGame(code, etat);
      }
    });
  };

  async function commit(st, bodies, thrown, replayMeta, pid, auto, vol) {
    // Un autre appareil a obtenu cette boule pendant le vol : `perdreLancer`
    // a déjà pris l'écran, il n'y a rien à poser ni à écrire.
    if (vol.annule) return;
    vol.arrete = true;
    MESURE.jalon("arrêt");
    const Ts = terrainDe(st);
    const DEP = departDe(Ts);
    const wasCochThrow = !st.mene.cochonnet;
    const coch = bodies.find(b => b.kind === "coch");
    const dCoch = wasCochThrow ? Math.hypot(coch.x - DEP.x, coch.y - DEP.y) : 0;
    if (wasCochThrow && (dCoch < Ts.cochMin || (Ts.cochMax && dCoch > Ts.cochMax))) {
      poserAnimating(false);
      randomizeAim();
      MESURE.jalon("main rendue");
      botRef.current = ""; // un bot doit pouvoir le relancer
      const encore = structuredClone(st); encore.enCours = false;
      // Même numérotation que le résultat d'un lancer : au-dessus de
      // l'annonce, et de tout ce que l'appareil a vu passer.
      encore.rev = revSuivante((st.rev || 0) + 1, revVueRef.current + 1);
      // LA RÉPLIQUE DU COUP PRÉCÉDENT MEURT ICI. `st` est une copie de
      // l'état reçu : il porte encore la réplique du dernier lancer de la
      // mène d'avant, avec ses boules. Laissée là, elle se rejoue sur tous
      // les appareils — l'écran revoit le coup précédent, puis fige ses
      // boules huit secondes, alors que la place doit être vide. On la
      // coupe : après une relance, il n'y a rien à revoir.
      encore.replay = null;
      // Posé ici aussi, tout de suite : cet appareil n'a plus à attendre
      // le retour de sa propre écriture pour savoir que la table est libre.
      setGame(encore);
      vol.vus = etrangersRef.current;
      publierLancer(vol, encore); // le lancer annoncé est abandonné : la table est libre
      setNotice(dCoch < Ts.cochMin ? "Cochonnet trop court — relance-le !" : "Cochonnet trop loin — relance-le !");
      return;
    }
    setNotice("");
    st.replay = { id: replayMeta.id, startAt: replayMeta.startAt, before: replayMeta.before, thrown };
    st.enCours = false;
    replayedRef.current = st.replay.id;
    st.mene.cochonnet = { x: coch.x, y: coch.y };
    st.mene.boules = bodies // les mortes restent, grisées, jusqu'à la fin de la mène
      .filter(b => b.kind === "boule")
      .map(b => ({ x: b.x, y: b.y, team: b.team, pid: b.pid, tir: b.tir || undefined, dead: b.dead || undefined }));
    if (!wasCochThrow) {
      st.mene.left[pid] = Math.max(0, (st.mene.left[pid] || 0) - 1);
    }
    // Un joueur qui laisse filer le chronomètre plusieurs fois de suite
    // finit par se voir proposer un remplaçant.
    st.absents = st.absents || {};
    const quiLance = st.players.find(p => p.id === pid);
    if (quiLance && !quiLance.bot) st.absents[pid] = auto ? (st.absents[pid] || 0) + 1 : 0;
    let finMene = false;
    if (nextToPlay(st) === null) {
      finMene = true;
      const res = scoreMene(st);
      if (res) {
        st.scores[res.team] += res.pts;
        st.lastResult = { ...res, mene: st.mene.num };
        st.streak = st.streak && st.streak.team === res.team
          ? { team: res.team, count: st.streak.count + 1 }
          : { team: res.team, count: 1 };
        if (st.scores[res.team] >= cibleDe(st)) {
          st.phase = "finished"; st.winner = res.team;
        } else {
          newMene(st, res.team, st.mene.num + 1);
          if (!st.sansTournee) {
            st.tourneePending = res.team; // la mène gagnée ouvre droit à une tournée
            if (st.streak.count % 3 === 0) { // 3 d'affilée : les vainqueurs trinquent aussi
              st.drinks[res.team] = (st.drinks[res.team] || 0) + 1;
              st.lastTournee = { to: res.team, surprise: true, id: Date.now() };
            }
          }
        }
      } else {
        st.streak = null; // mène blanche : la série retombe
        newMene(st, st.mene.firstTeam, st.mene.num + 1);
      }
    }
    // RIEN N'ATTEND LE RÉSEAU, NI AU DÉBUT NI À LA FIN DU LANCER. L'état
    // est posé à l'écran et la main rendue tout de suite ; la publication
    // part dans la foulée — dès que Firebase a dit que la boule était bien
    // à nous, ce qui est presque toujours déjà fait (voir `publierLancer`).
    // La relecture — celle qui récupère les joueurs arrivés pendant le
    // vol — se fait APRÈS, et ne retient plus une seule image.
    //
    // LA VERSION DU RÉSULTAT se fixe ici, sur l'appareil, même si
    // l'écriture attend : au moins deux crans au-dessus du tapis de départ
    // (donc au-dessus de TOUTE annonce partie de ce tapis, la nôtre comme
    // celle d'un appareil qui a perdu la boule), et au-dessus de tout ce
    // que l'appareil a vu passer pendant le vol. Aucun appareil ne peut
    // ignorer le résultat du gagnant.
    st.rev = revSuivante((st.rev || 0) + 1, revVueRef.current + 1);
    if (finMene) figer(bodies, st.rev, true, true); // on laisse voir le tapis final
    setGame(st);
    poserAnimating(false);
    randomizeAim();
    MESURE.jalon("main rendue");
    vol.vus = etrangersRef.current;
    publierLancer(vol, st);
  }

  // Partager le lien de la partie : la feuille de partage du téléphone si
  // elle existe, sinon le presse-papiers, et à défaut le lien affiché.
  const partager = async () => {
    const c = code.trim().toUpperCase();
    if (!c) { setNotice("Crée d'abord la partie, ou entre un code."); return; }
    const url = lienPartie(c);
    try {
      if (navigator.share) { await navigator.share({ title: "Pétanque en ligne", text: `Rejoins la partie ${c} !`, url }); return; }
      await navigator.clipboard.writeText(url);
      setNotice("Lien copié !");
    } catch (e) {
      if (e && e.name === "AbortError") return; // partage annulé
      setNotice(url);
    }
    setTimeout(() => setNotice(""), 5000);
  };

  // Retour à l'accueil sans recharger : on coupe tout ce qui tourne (le
  // flux temps réel se ferme tout seul au changement d'écran) et on garde
  // prénom et code pré-remplis pour revenir en un geste.
  const quitter = () => {
    poserAnimating(false);
    clearTimeout(criTimerRef.current); setCri(null); // rien ne suit d'une partie à l'autre
    tenantRef.current = { mene: null, team: null };
    gelRef.current = null; setGel(null);
    replayedRef.current = null; meneTracesRef.current = -1;
    dernierVolRef.current = null; revVueRef.current = 0; // rien ne suit non plus côté lancers
    setNotice(""); setGame(null); setMeId(null);
    setScreen("entry");
  };

  // --- le geste sur le terrain --------------------------------------
  // Fronde : on touche le terrain, on tire vers l'arrière, on relâche.
  // L'angle du glissé donne la direction, sa longueur la force. Le geste
  // ne produit qu'un couple (angle, force) remis à throwBoule — la chaîne
  // déterministe qui suit n'a pas bougé.
  const posCanvas = e => {
    // L'image est ajustée et centrée dans la boîte (object-fit: contain) :
    // on retrouve son échelle et ses décalages
    const r = e.currentTarget.getBoundingClientRect();
    const k = Math.min(r.width / VIEW_W, r.height / VIEW_H);
    const dx = (r.width - VIEW_W * k) / 2, dy = r.height - VIEW_H * k; // calée en bas
    // `k` remonte avec le point : les cotes du geste sont données en pixels
    // CSS (84 px au-dessus du doigt, 7 px d'immobilité), il faut les
    // convertir dans le repère du canvas.
    return { x: (e.clientX - r.left - dx) / k, y: (e.clientY - r.top - dy) / k, k };
  };

  // --- lancer à la donnée -------------------------------------------
  // Le joueur pose le doigt un peu sous l'endroit visé, glisse pour ajuster,
  // garde le doigt immobile pour se concentrer, puis le lève pour lancer.
  // TOUT ce qui suit reste sur l'appareil : la cible, le cercle, l'horloge
  // d'immobilité. Seul le corps lancé part, dans l'annonce qui existe déjà.

  const { CIBLE_AU_DESSUS, IMMOBILE, TENIR_MIN, CONCENTRE_MIN } = COTES_DU_GESTE;

  const coupDuTour = () => (cochToThrow ? "coch" : coup);

  // La caméra de visée du grand terrain : elle se cale sur la cible, ou sur
  // le cochonnet tant qu'aucune cible n'est posée. Le terrain classique ne
  // zoome pas (fenetreDessus rend la fenêtre fixe quand T.camera est faux).
  const focDeVisee = () => {
    if (!T.camera) return null;
    const V = viseeRef.current;
    // Une cible posée tient la caméra — SAUF si le joueur a changé de coup
    // depuis : il demande alors à voir où ce coup-là se pose, et la caméra
    // se recale sur sa zone de chute. La cible, elle, reste posée.
    if (V.cible && V.coup === coupDuTour()) return V.cible;
    return zoneDeChute(T, game?.mene, coupDuTour());
  };

  // Doigt → terrain. Toujours dans la vue de visée AU REPOS, même quand la
  // caméra zoome : sinon la cible se déplacerait sous le doigt dès que la
  // caméra avance. En vue du dessus, `foc` est la caméra FIGÉE au moment où
  // le doigt s'est posé — même raison.
  const terrainDuDoigt = (p, foc) => {
    if (vueRef.current === "joueur") {
      // la vue de visée AU REPOS : la caméra peut zoomer, la cible ne doit
      // pas glisser sous le doigt pour autant
      const v = vueDe(T, largeurVue, VIEW_H, cameraRepos());
      return deprojeter(v, T, p.x, p.y);
    }
    return terrainDepuisCanvas(T, foc, p);
  };
  // L'inverse, pour retrouver où la cible s'affiche et garder son écart avec
  // le doigt quand un nouveau toucher vient l'ajuster.
  const ecranDeCible = (cible, foc) => {
    if (vueRef.current === "joueur") {
      const v = vueDe(T, largeurVue, VIEW_H, cameraRepos());
      return projeter(v, T, cible.x, cible.y);
    }
    const fen = fenetreDessus(T, foc);
    return { x: cible.x - fen.x, y: cible.y - fen.y };
  };

  const viser = p => {
    const V = viseeRef.current;
    const q = terrainDuDoigt({ x: p.x + V.off.x, y: p.y + V.off.y }, V.foc);
    if (!q) return;
    const DEP = departDe(T);
    const pm = pxParMetre(T);
    V.cible = {
      x: Math.max(R_BOULE + 4, Math.min(T.W - R_BOULE - 4, q.x)),
      // au moins un mètre devant le cercle : en deçà, la balistique du
      // prototype n'a plus de solution (la main est déjà au-delà)
      y: Math.max(R_BOULE + 4, Math.min(DEP.y - pm, q.y)),
    };
    V.coup = coupDuTour();   // la cible appartient au coup avec lequel on l'a posée
  };

  const etatDeVisee = () => etatVisee(viseeRef.current);

  // La ligne d'aide, qui suit l'état du geste.
  const aideDuGeste = () => {
    const V = viseeRef.current;
    if (!V.cible) return "Pose le doigt sous l'endroit visé";
    if (!V.drag) return "Touche, ne bouge plus, puis lève le doigt";
    return { libre: "Ajuste, puis ne bouge plus", serre: "Ne bouge plus…",
             posee: "Main posée : lève le doigt", tremble: "La main tremble" }[etatDeVisee().etat];
  };

  // La boucle du geste : elle fait avancer l'horloge d'immobilité et
  // redessine, le temps que le doigt reste posé. Le cercle se resserre en
  // continu, il ne peut pas attendre un changement d'état React.
  const boucleRef = useRef(0);
  const boucleVisee = () => {
    const V = viseeRef.current;
    // Le doigt s'est levé : la caméra, elle, a encore du chemin à faire.
    if (!V.drag) { boucleRef.current = 0; animerCamera(); return; }
    const now = performance.now();
    V.ht += Math.min(0.1, (now - (V.t || now)) / 1000);
    V.t = now;
    dessinerRef.current && dessinerRef.current();
    MESURE.image("visée");
    // La ligne d'aide vit dans le DOM, pas sur le canvas : elle a besoin d'un
    // rendu React. On n'en demande un que quand le TEXTE change — quatre fois
    // par geste au plus, pas soixante fois par seconde.
    const aide = aideDuGeste();
    if (aide !== V.aide) { V.aide = aide; majVisee(); }
    boucleRef.current = requestAnimationFrame(boucleVisee);
  };
  const demarrerBoucle = () => {
    if (boucleRef.current) return;
    viseeRef.current.t = performance.now();
    boucleRef.current = requestAnimationFrame(boucleVisee);
  };
  useEffect(() => () => {
    cancelAnimationFrame(boucleRef.current);
    cancelAnimationFrame(boucleCamRef.current);
    cancelAnimationFrame(boucleElanRef.current);
    clearTimeout(chronoTimerRef.current);
    clearTimeout(retourTimerRef.current);
  }, []);
  // Changer de vue, de terrain ou de tour remet la visée à zéro : la cible
  // d'un rendu n'a pas de sens dans l'autre, et surtout pas d'un tour à l'autre.
  useEffect(() => {
    viseeRef.current = { cible: null, drag: false, ancre: null, off: null, doigt: null, ht: 0, foc: null, t: 0 };
    majVisee();
  }, [vue, T, turnId, game?.mene?.num]);
  // Le sable se ratisse entre deux mènes.
  useEffect(() => { tracesRef.current = []; effetsRef.current = effetsNeufs(); }, [game?.mene?.num]);

  const donneeDown = (e, p) => {
    const V = viseeRef.current;
    V.drag = true; V.doigt = p; V.ancre = p; V.ht = 0; V.t = performance.now();
    V.foc = focDeVisee();                       // la caméra se fige ici
    const haut = CIBLE_AU_DESSUS / (p.k || 1);
    const t = V.cible ? ecranDeCible(V.cible, V.foc) : null;
    // Une cible déjà posée s'ajuste en RELATIF : elle garde son écart avec le
    // doigt au lieu de sauter dessous. Mais si elle est sortie de l'écran —
    // après un changement de coup, qui recale la caméra ailleurs — on repart
    // de l'écart par défaut, sinon la nouvelle cible partirait hors champ.
    const visible = t && t.x >= 0 && t.x <= largeurVue && t.y >= 0 && t.y <= VIEW_H;
    V.off = visible ? { x: t.x - p.x, y: t.y - p.y } : { x: 0, y: -haut };
    viser(p);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
    majVisee();
    demarrerBoucle();
  };

  const donneeMove = p => {
    const V = viseeRef.current;
    if (!V.drag) return;
    V.doigt = p;
    viser(p);
    if (Math.hypot(p.x - V.ancre.x, p.y - V.ancre.y) > IMMOBILE / (p.k || 1)) { V.ancre = p; V.ht = 0; }
  };

  const donneeUp = () => {
    const V = viseeRef.current;
    if (!V.drag) return;
    const lance = !!V.cible && V.ht >= TENIR_MIN;
    const { s } = etatDeVisee();
    const ht = V.ht;
    V.drag = false; V.doigt = null;
    cancelAnimationFrame(boucleRef.current); boucleRef.current = 0;
    if (lance) {
      // le retour est calculé AVANT le lancer : après, la visée est effacée
      direRetour(s < 0.75 ? "Main posée" : ht < 1.3 ? "Trop pressé" : "La main tremblait");
      const cible = { ...V.cible };
      V.ht = 0;
      throwBoule(meId, angle, power, mode, false, { coup: coupDuTour(), cible, s });
    } else {
      V.ht = 0;   // un simple tap pose la cible, et rien ne part
      animerCamera();   // la caméra, elle, a encore du chemin à faire
    }
    majVisee();
  };

  const surPointerDown = e => {
    if (!peutLancer) return;
    const p = posCanvas(e);
    if (lancer === "donnee") return donneeDown(e, p);
    gesteRef.current = { x0: p.x, y0: p.y, dernier: null };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    setGeste({ angle: 0, power: 25, valide: false });
    e.preventDefault();
  };

  const surPointerMove = e => {
    if (lancer === "donnee") return donneeMove(posCanvas(e));
    const g0 = gesteRef.current;
    if (!g0) return;
    const p = posCanvas(e);
    const g = gesteFronde(T, g0.x0, g0.y0, p.x, p.y);
    g0.dernier = g;
    setGeste(g);
  };

  const surPointerUp = () => {
    if (lancer === "donnee") return donneeUp();
    const g0 = gesteRef.current;
    if (!g0) return;
    gesteRef.current = null;
    setGeste(null);
    const g = g0.dernier;
    if (g && g.valide) throwBoule(meId, g.angle, g.power, mode);
  };

  const surPointerCancel = () => {
    if (lancer === "donnee") {
      const V = viseeRef.current;
      V.drag = false; V.doigt = null; V.ht = 0;
      cancelAnimationFrame(boucleRef.current); boucleRef.current = 0;
      animerCamera();
      majVisee();
      return;
    }
    gesteRef.current = null; setGeste(null);
  };

  // --- rendu ------------------------------------------------------
  const S = styles;

  function basculerCigales() {
    if (cigales) { arreterCigales(); setCigales(false); }
    else { setCigales(true); demarrerCigales(); }
  }

  async function basculerAmbiance() {
    if (ambiance) { arreterAmbiance(); setAmbiance(false); return; }
    setAmbiance(true);
    if (!(await demarrerAmbiance())) {
      setAmbiance(false);
      setNotice("Dépose un fichier musique.mp3 (ou ambiance.mp3) à la racine du dépôt pour activer la musique.");
      setTimeout(() => setNotice(""), 4500);
    }
  }

  // Les outils : sons et aide partout ; en partie s'y ajoutent ↺ (revoir le
  // dernier coup, quand il y en a un et que rien ne bouge) et ⌂.
  // Les outils : rejouer (en partie, quand il y a un coup à revoir et que
  // rien ne bouge), cigales, musique, aide, maison (en partie).
  // Plein écran : Android et bureau savent, iOS Safari non — le bouton
  // n'apparaît que là où ça marche
  const pleinEcranPossible = typeof document !== "undefined" && !!document.fullscreenEnabled;
  const basculerPleinEcran = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch {}
  };
  const outils = (enPartie, grand) => {
    const cl = "bi" + (grand ? " g" : enPartie ? " p" : "");
    const t = grand ? 22 : enPartie ? 18 : 20;
    return (
      <div style={enPartie ? { ...S.outilsPartie, background: CH.barre } : S.outils}>
        {/* Toujours présent, grisé quand il n'y a rien à revoir : la barre ne
            bouge pas d'un pixel d'un coup à l'autre */}
        {enPartie && (() => {
          const peutRevoir = !!game?.replay && !animating && !gel
            && game?.phase === "playing" && !!canvasRef.current;
          return (
            <button className={cl + (peutRevoir ? "" : " eteint")} aria-label="Revoir le coup" title="Revoir le coup"
                    disabled={!peutRevoir}
                    onClick={() => peutRevoir && lancerAnimationReplay(game, true)}>
              <Ico nom="rejouer" taille={t} couleur={peutRevoir ? NUIT : "#8a8f96"} />
            </button>
          );
        })()}
        {enPartie && peutMettreEnPause && (
          <button className={cl} aria-label="Mettre en pause" title="Mettre en pause" onClick={mettreEnPause}>
            <Ico nom="pause" taille={t} />
          </button>
        )}
        <button className={cl} aria-label="Cigales" title="Cigales" onClick={basculerCigales}><Ico nom={cigales ? "son" : "muet"} taille={t} /></button>
        <button className={cl + (ambiance ? "" : " off")} aria-label="Musique" title="Musique" onClick={basculerAmbiance}><Ico nom="note" taille={t} /></button>
        <button className={cl} aria-label="Aide" title="Aide" onClick={() => setAide(true)}>?</button>
        {enPartie && <button className={cl} aria-label="Accueil" title="Accueil" onClick={quitter}><Ico nom="maison" taille={t} /></button>}
        {pleinEcranPossible && <button className={cl} aria-label="Plein écran" title="Plein écran" onClick={basculerPleinEcran}><Ico nom={typeof document !== "undefined" && document.fullscreenElement ? "quitterPleinEcran" : "pleinEcran"} taille={t} /></button>}
      </div>
    );
  };

  const restantes = t => game && game.mene
    ? game.players.filter(p => p.team === t).reduce((s, p) => s + (game.mene.left[p.id] || 0), 0)
    : 0;
  const nomCourt = t => TEAM_NAMES[t].replace("Équipe ", "").toUpperCase();
  const nomLong = t => TEAM_NAMES[t].toUpperCase();

  // ---- Accueil -----------------------------------------------------
  if (screen === "entry") {
    return (
      <div style={S.page}>
        <style>{CSS_BASE}</style>
        {aide && <PanneauAide fermer={() => setAide(false)} lancer={lancer} />}
        <div style={S.enseigne}>
          <h1 style={S.titre}>PÉTANQUE&nbsp;!</h1>
          <div style={S.accroche}>JUSQU'À 9 JOUEURS</div>
        </div>
        <div style={S.plaque}>
          <label style={S.etiquette} htmlFor="nom">NOM DE JOUEUR</label>
          <div style={S.rangee}>
            <input id="nom" className="champ" value={name} onChange={e => setName(e.target.value)} placeholder="Fernand" />
            <button className="bi g" aria-label="Nom au hasard" title="Nom au hasard" onClick={() => setName(prenomAleatoire())}><Ico nom="de" taille={22} /></button>
          </div>
          {codeDuLien ? (
            <button className="bp" style={{ marginTop: 6 }} disabled={busy} onClick={() => join()}>REJOINDRE LA PARTIE {codeDuLien}</button>
          ) : (
            <>
              <button className="bp" style={{ marginTop: 6 }} disabled={busy} onClick={creerPartie}>CRÉER UNE PARTIE</button>
              {!saisirCode ? (
                <button className="bs" onClick={() => setSaisirCode(true)}>REJOINDRE AVEC UN CODE</button>
              ) : (
                <>
                  <label style={S.etiquette} htmlFor="code">CODE DE LA PARTIE</label>
                  <div style={S.rangee}>
                    <input id="code" className="champ" style={{ letterSpacing: 1 }} value={code} autoFocus
                           onChange={e => setCode(e.target.value)} placeholder="PLATANE66" />
                    <button className="bp" style={{ padding: "0 16px", minHeight: 46 }} disabled={busy} onClick={() => join()}>REJOINDRE</button>
                  </div>
                </>
              )}
            </>
          )}
          {notice && <div style={S.motInfo}>{notice}</div>}
        </div>
        {outils(false, true)}
      </div>
    );
  }

  if (!game) return <div style={S.page}><style>{CSS_BASE}</style><div style={S.motInfo}>Chargement…</div></div>;

  // ---- Salon -------------------------------------------------------
  if (game.phase === "lobby") {
    const compte = t => game.players.filter(p => p.team === t).length;
    return (
      <div style={S.page}>
        <style>{CSS_BASE}</style>
        {aide && <PanneauAide fermer={() => setAide(false)} lancer={lancer} />}
        <div style={S.enseigne}>
          <h1 style={S.titrePetit}>PARTIE {code}</h1>
          <div style={S.accroche}>{game.players.length}/9 JOUEURS · CHACUN CHOISIT SON ÉQUIPE</div>
        </div>
        <button className="bs" style={S.large} onClick={partager}><Ico nom="partage" taille={18} />PARTAGER LE LIEN</button>
        {TEAMS.map(t => (
          <div key={t} style={S.plaqueEquipe}>
            <div style={S.equipeTete}>
              <span style={{ ...S.pastille, background: TEAM_COLORS[t] }} />
              <span style={S.equipeNom}>{nomLong(t)}</span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                {me && me.team !== t && compte(t) < 3 && (
                  <button className="bs petit" onClick={() => pickTeam(t)}>ME PLACER ICI</button>
                )}
                {isHost && game.players.length < 9 && compte(t) < 3 && (
                  <button className="bi" aria-label="Ajouter un bot" title="Ajouter un bot" style={{ width: 36, height: 36 }}
                          onClick={() => ajouterBot(t)}><Ico nom="robot" taille={18} /></button>
                )}
              </div>
            </div>
            {compte(t) > 0 && (
              <div style={S.puces}>
                {game.players.filter(p => p.team === t).map(p => (
                  <span key={p.id} className="puce">
                    {p.bot && <Ico nom="robot" taille={14} couleur={CREME} />}
                    {p.name}{p.id === meId ? " (toi)" : ""}
                    {p.bot && <span style={{ opacity: 0.6, fontWeight: 500 }}>· {NIVEAUX_BOT[p.niveau]?.nom ?? ""}</span>}
                    {p.bot && isHost && (
                      <button className="x" aria-label="Retirer" title="Retirer" onClick={() => retirerBot(p.id)}><Ico nom="croix" taille={14} couleur={CREME} /></button>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {me && me.fig && (
          <div style={S.plaque}>
            <label style={S.etiquette}>TA FIGURE</label>
            <div style={S.carteProfil}>
              <div style={S.profilPortrait}><Portrait fig={me.fig} taille={78} /></div>
              <div style={S.profilTexte}>
                <div style={S.profilNom}>{FIGURES[me.fig.nom].nom.toUpperCase()}</div>
                <div style={S.profilTag}>{FIGURES[me.fig.nom].tag}</div>
                <div style={S.profilDetail}>
                  {COUVRE_CHEFS[me.fig.chef].nom} · polo {POLOS[me.fig.polo].nom.toLowerCase()}
                  <span style={{ ...S.pastilleNum, background: TEAM_COLORS[me.team] }}>{me.fig.num}</span>
                </div>
              </div>
            </div>
            <button className="bs" style={{ minHeight: 44 }} onClick={() => setGalerie(true)}>CHOISIR MA FIGURE</button>
          </div>
        )}
        {isHost && (
          <div style={S.plaque}>
            <button className="bs" style={S.replier} aria-expanded={reglagesOuverts}
                    onClick={() => setReglagesOuverts(v => !v)}>
              <span>RÉGLAGES DE LA PARTIE</span>
              <span style={{ ...S.chevron, transform: reglagesOuverts ? "rotate(180deg)" : "none" }}>▾</span>
            </button>
            {!reglagesOuverts && (
              <p style={S.note}>
                {game.boulesEach} boule{game.boulesEach > 1 ? "s" : ""} · {cibleDe(game)} points
                {game.sansTournee ? " · sans tournée" : " · avec tournée"}
              </p>
            )}
            {reglagesOuverts && (<>
            <label style={S.etiquette}>BOULES PAR JOUEUR</label>
            <div style={S.rangee}>
              {[1, 2, 3].map(n => (
                <button key={n} className={game.boulesEach === n ? "bp" : "bs"} style={S.segment} onClick={() => setBoules(n)}>{n}</button>
              ))}
            </div>
            <p style={S.note}>Équipes inégales ? Le total de boules par équipe est équilibré tout seul.</p>
            <label style={S.etiquette}>POINTS POUR GAGNER</label>
            <div style={S.rangee}>
              {CIBLES.map(n => (
                <button key={n} className={cibleDe(game) === n ? "bp" : "bs"} style={S.segment} onClick={() => setCible(n)}>{n}</button>
              ))}
            </div>
            <label style={S.etiquette}>NIVEAU DES BOTS</label>
            <div style={S.rangee}>
              {ORDRE_BOTS.map(k => (
                <button key={k} className={niveauBot === k ? "bp" : "bs"} style={S.segment} onClick={() => setNiveauBot(k)}>{NIVEAUX_BOT[k].nom.toUpperCase()}</button>
              ))}
            </div>
            <label style={S.etiquette}>TOURNÉES DE PASTIS</label>
            <div style={S.rangee}>
              <button className={!game.sansTournee ? "bp" : "bs"} style={S.segment} onClick={() => setSansTournee(false)}>AVEC</button>
              <button className={game.sansTournee ? "bp" : "bs"} style={S.segment} onClick={() => setSansTournee(true)}>SANS</button>
            </div>
            <label style={S.etiquette}>CRIS DU SUD</label>
            <div style={S.rangee}>
              <button className={!game.sansCris ? "bp" : "bs"} style={S.segment} onClick={() => setSansCris(false)}>AVEC</button>
              <button className={game.sansCris ? "bp" : "bs"} style={S.segment} onClick={() => setSansCris(true)}>SANS</button>
            </div>
            </>)}
            <button className="bp" style={{ marginTop: 6 }} onClick={start}>LANCER LA PARTIE</button>
          </div>
        )}
        {!isHost && (
          <div style={S.motInfo}>
            {game.sansTournee ? "Sans tournée — " : ""}{meneur?.name ?? "l'hôte"} lance la partie…
          </div>
        )}
        {galerie && me && me.fig && (
          <div style={S.voile} onClick={e => e.target === e.currentTarget && setGalerie(false)}>
            <div style={S.plaqueGalerie}>
              <div style={S.plaqueTitre}>CHOISIS TA FIGURE</div>
              <div style={S.grilleFigures}>
                {ORDRE_FIGURES.map(f => (
                  <button key={f} className={"fig" + (me.fig.nom === f ? " prise" : "")}
                          aria-label={FIGURES[f].nom} onClick={() => changerFigure("nom", f)}>
                    <Portrait fig={{ ...me.fig, nom: f }} taille={66} chefPropre={me.fig.nom !== f} />
                    <span style={S.figNom}>{FIGURES[f].nom.toUpperCase()}</span>
                  </button>
                ))}
              </div>
              <label style={S.etiquette}>COUVRE-CHEF</label>
              <div style={S.rangee}>
                {ORDRE_CHEFS.map(c => (
                  <button key={c} className={me.fig.chef === c ? "bp" : "bs"} style={S.segment}
                          onClick={() => changerFigure("chef", c)}>{COUVRE_CHEFS[c].nom.toUpperCase()}</button>
                ))}
              </div>
              <label style={S.etiquette}>POLO</label>
              <div style={S.rangee}>
                {ORDRE_POLOS.map(c => (
                  <button key={c} className={me.fig.polo === c ? "bp" : "bs"} style={{ ...S.segment, minHeight: 44 }}
                          aria-label={POLOS[c].nom} onClick={() => changerFigure("polo", c)}>
                    <span style={{ ...S.pastillePolo, background: POLOS[c].ton }} />
                  </button>
                ))}
              </div>
              <label style={S.etiquette}>NUMÉRO</label>
              <div style={S.grilleNums}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
                  const libre = numeroDisponible(game, n, meId);
                  const mien = me.fig.num === n;
                  return (
                    <button key={n} className={"bi p" + (mien ? "" : libre ? "" : " eteint")}
                            style={{ ...S.caseNum, ...(mien ? S.caseNumPrise : null) }}
                            disabled={!libre && !mien} onClick={() => changerNumero(n)}>{n}</button>
                  );
                })}
              </div>
              <p style={S.note}>Le numéro se lit dans le dos, depuis le fond du terrain. Il distingue deux joueurs qui ont pris la même figure.</p>
              <button className="bp" style={{ minHeight: 44 }} onClick={() => setGalerie(false)}>C'EST MOI</button>
            </div>
          </div>
        )}
        <div style={S.outils}>
          <button className="bi g" aria-label="Accueil" title="Accueil" onClick={quitter}><Ico nom="maison" taille={22} /></button>
          {outils(false, true)}
        </div>
        {notice && <div style={S.motInfo}>{notice}</div>}
      </div>
    );
  }

  // ---- Partie ------------------------------------------------------
  const turnPlayer = game.players.find(p => p.id === turnId);
  // Proposé à l'hôte seulement, et jamais pour le joueur en train de jouer
  const absentAProposer = isHost && game.phase === "playing"
    ? game.players.find(p => !p.bot && (game.absents?.[p.id] || 0) >= 3) : null;
  const pointLive = game.phase === "playing" && game.mene && game.mene.cochonnet && game.mene.boules.length
    ? scoreMene(game) : null;
  const equipes = activeTeams(game);

  // La plaque de bois gravée à rails (maquette-scoreboard.html) : le score
  // EST la position du jeton sur son rail 0-13, tout le reste est gravé ;
  // seuls restent en couleur les pastilles d'équipe, le liquide des
  // verres et le nom du joueur au tour — l'unique indicateur du tour. La
  // plaque est plantée sur deux poteaux qui descendent jusqu'au sable.
  const chrono = game.phase !== "playing" ? null
    : tourneeEnAttente ? tourneeReste
    : (!animating && !gel) ? resteTemps : null;
  const NOMS_GRAVES = { A: "#1a6e9c", B: "#a63f2b", C: "#4b6a44" }; // lisibles sur le bois
  const trois = equipes.length > 2;
  // La plaque ouverte a de la place : rails de 18 px à deux équipes, 14 à
  // trois. Le rail va de 0 au nombre de points choisi, pas toujours à 13.
  const cible = cibleDe(game);
  const crans = cible + 1;
  const railH = trois ? 14 : 18, railPas = trois ? 18 : 22, railTop = 6;
  // Pendant l'ouverture automatique, le jeton part du score précédent puis
  // grimpe : c'est la transition CSS de S.jeton qui fait le mouvement.
  const scoreDe = t => Math.max(0, Math.min(cible, (scoresAvant ? scoresAvant[t] : game.scores[t]) || 0));
  const rail = (t, i) => {
    const sc = scoreDe(t);
    return (
      <div key={t} style={{ ...S.rail, top: railTop + i * railPas, height: railH }}>
        {Array.from({ length: crans }, (_, n) => (
          <span key={n} style={{ ...S.railChiffre, visibility: n === sc ? "hidden" : "visible" }}>{n}</span>
        ))}
        {/* le jeton glisse le long du rail jusqu'à sa case (transition CSS) */}
        <span style={{ ...S.jeton, width: trois ? 13 : 16, height: trois ? 13 : 16, background: TEAM_COLORS[t],
                       left: `calc(3px + ${((sc + 0.5) / crans).toFixed(5)} * (100% - 6px))` }}>{sc}</span>
      </div>
    );
  };
  const verreGrave = (
    <svg width="8" height="10" viewBox="0 0 12 14" fill="none" stroke="#4a2f16" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 1h8l-1.2 7a2.8 2.8 0 0 1-5.6 0z" /><rect x="4" y="2.4" width="4" height="4" fill={PASTIS} stroke="none" />
    </svg>
  );
  // un flanc : pastille + boules restantes + verre ; en miroir à droite
  const flanc = (t, sens) => (
    <span key={t} style={{ ...S.flanc, flexDirection: sens === "droite" ? "row-reverse" : "row",
                           justifyContent: sens === "centre" ? "center" : "flex-start" }}>
      <span style={{ ...S.pastille, width: 7, height: 7, boxShadow: "0 0 0 1.2px #4a2f16", background: TEAM_COLORS[t] }} />
      {game.mene && <span>{restantes(t)}</span>}
      {(game.drinks?.[t] || 0) > 0 && <>{verreGrave}<span>{game.drinks[t]}</span></>}
    </span>
  );
  const nomTour = game.phase === "playing" && turnPlayer ? turnPlayer.name.toUpperCase() : null;
  const ligneCentre = (
    <span style={S.graveCentre}>
      MÈNE {game.mene?.num ?? "–"}
      {chrono !== null && (
        <> · <span style={{ display: "inline-flex", verticalAlign: -1 }}><Ico nom="horloge" taille={11} couleur="#4a2f16" epaisseur={2.4} /></span>{" "}
          <span className={chrono <= 5 && !tourneeEnAttente ? "chronoRouge" : ""}>{chrono}</span></>
      )}
      {nomTour && <> · <span style={{ color: NOMS_GRAVES[turnPlayer.team] }}>{nomTour}</span></>}
    </span>
  );
  // Un groupe d'équipe du bandeau replié : jeton posé sur son score, boules
  // restantes, verre de tournées. En miroir à droite, à deux équipes.
  const capacite = t => game.players.filter(p => p.team === t).length * (game.boulesEach || 3);
  const enPastilles = equipes.every(t => capacite(t) > 0 && capacite(t) <= 4);
  const groupeEquipe = (t, sens) => {
    const cap = capacite(t), reste = restantes(t);
    return (
      <span key={t} style={{ ...S.groupe, flexDirection: sens === "droite" ? "row-reverse" : "row" }}>
        <span style={{ ...S.jetonBandeau, background: TEAM_COLORS[t] }}>{Math.min(cible, game.scores[t] || 0)}</span>
        {game.mene && (enPastilles ? (
          <span style={S.boulesPoints}>
            {Array.from({ length: cap }, (_, i) => (
              <span key={i} style={{ ...S.boulePoint, background: i < reste ? TEAM_COLORS[t] : "transparent" }} />
            ))}
          </span>
        ) : (
          <span style={S.boulesNombre}>
            <span style={{ ...S.pastille, width: 7, height: 7, boxShadow: "0 0 0 1.2px #4a2f16", background: TEAM_COLORS[t] }} />
            {reste}
          </span>
        ))}
        {(game.drinks?.[t] || 0) > 0 && <span style={S.boulesNombre}>{verreGrave}{game.drinks[t]}</span>}
      </span>
    );
  };

  // LE BANDEAU REPLIÉ, dans la bande fixe : 28 px à deux équipes, 44 à trois.
  // Il se clique pour ouvrir la plaque complète ; sa zone de tap fait 44 px
  // par débord invisible, comme les boutons de jeu.
  const hautBandeau = BANDEAU_BAS - (trois ? 50 : 34);
  const bandeauCompteur = (
    <div className="cpt" style={{ ...S.bandeauCompteur, top: hautBandeau, height: trois ? 44 : 28,
                                  flexDirection: trois ? "column" : "row",
                                  justifyContent: "center", gap: trois ? 0 : 8 }}
         role="button" tabIndex={0} aria-label="Ouvrir le compteur"
         onClick={() => setPlaque(p => (p ? null : "clic"))}>
      {trois ? (
        <>
          <div style={S.rangeeGroupes}>{equipes.map(t => groupeEquipe(t, "gauche"))}</div>
          <div style={S.ligneSous}>{ligneCentre}</div>
        </>
      ) : (
        <>
          {groupeEquipe(equipes[0], "gauche")}
          <span style={S.centreBandeau}>{ligneCentre}</span>
          {equipes[1] ? groupeEquipe(equipes[1], "droite") : <span style={S.groupe} />}
        </>
      )}
    </div>
  );

  // Panneau planté dans la bande fixe : poteaux de 10 px à 28 % et 72 %, et
  // sous chaque pied une ombre dure et courte de 34 x 5 px. Rien d'autre.
  const fronton = (
    <>
      <div style={{ ...S.plaqueOmbre, left: "28%" }} />
      <div style={{ ...S.plaqueOmbre, left: "72%" }} />
      <div style={{ ...S.poteau, left: "28%" }} />
      <div style={{ ...S.poteau, left: "72%" }} />
      {bandeauCompteur}
    </>
  );

  // LA PLAQUE COMPLÈTE : même composant pour les deux déclencheurs (fin de
  // mène ou clic). En SURIMPRESSION sur le terrain — elle ne le pousse
  // jamais : le cercle de lancer ne bouge pas d'un pixel quand elle s'ouvre.
  const hauteurPlaque = trois ? railTop + 3 * railPas + 16 : railTop + 2 * railPas + 16;
  const plaqueComplete = plaque && (
    <>
      {plaque === "clic" && <div style={S.fondPlaque} onClick={() => setPlaque(null)} />}
      <div style={{ ...S.plaqueOuverte, height: hauteurPlaque }}
           onClick={() => plaque === "clic" && setPlaque(null)}>
        {equipes.map(rail)}
        <div style={{ ...S.bandeau, top: hauteurPlaque - 13, fontSize: trois ? 10 : 11 }}>
          {trois ? <>{flanc(equipes[0], "gauche")}{ligneCentre}{flanc(equipes[2], "droite")}</>
                 : <>{flanc(equipes[0], "gauche")}{ligneCentre}{equipes[1] ? flanc(equipes[1], "droite") : <span style={S.flanc} />}</>}
        </div>
      </div>
    </>
  );

  // Rien n'est écrit sur le sable, et rien ne bouge le terrain : messages
  // passagers en ardoise posée sous le fronton, cri du Sud en plaque
  // posée sur le terrain — tout en position absolue.
  const texteArdoise = messageChrono || notice
    || (tourneeEnAttente && !(me && game.tourneePending === me.team) ? `${TEAM_NAMES[game.tourneePending]} choisit à qui offrir la tournée…` : null);

  const plaqueInfo = (texte, boutons) => (
    <div style={S.plaqueInfo}>
      <span style={S.plaqueInfoTexte}>{texte}</span>
      {boutons}
    </div>
  );
  const surimpressions = (
    <>
      {enPause && (
        <div style={S.voilePause}>
          <div style={S.plaquePause}>
            <div style={S.pauseTitre}>PARTIE EN PAUSE</div>
            <div style={S.pauseSous}>
              {pauseur ? `${pauseur.name} a demandé une pause.` : "Une pause est en cours."}
            </div>
            {pauseReste <= PAUSE_ALERTE && (
              <div style={S.pauseCompte}>
                Reprise automatique par un bot dans{" "}
                <span className="chronoRouge">{pauseReste}</span> s
              </div>
            )}
            {pauseurId === meId ? (
              <button className="bp" style={{ minHeight: 44 }} onClick={reprendre}>
                <Ico nom="reprendre" taille={16} /> REPRENDRE
              </button>
            ) : (
              <div style={S.pauseSous}>On attend {pauseur ? pauseur.name : "le joueur"}…</div>
            )}
          </div>
        </div>
      )}
      {texteArdoise && <div style={S.motTerrain}>{texteArdoise}</div>}
      {/* Le retour au lanceur, pour LUI SEUL : il sort d'un état local, il ne
          peut pas atteindre un autre écran. Plaque émaillée, 1,5 s. */}
      {retour && <div style={S.retourGeste}>{retour}</div>}
      {/* La ligne d'aide du geste, en plaque discrète EN HAUT du terrain :
          le budget vertical de DESIGN.md §5 ter ne laisse pas un pixel à la
          rangée de boutons, et le bas de l'image appartient au joueur. Elle
          accompagne le didacticiel ; passé lui, elle attend qu'on la
          demande dans les options. */}
      {lancer === "donnee" && peutLancer && !retour && (tuto || ligneAide) && (
        <div style={S.aideGeste}>{aideDuGeste()}</div>
      )}
      {cri && <div style={S.criPlaque}><span style={S.criTexte}>{cri}</span></div>}
      {!me && game.phase !== "finished" && plaqueInfo(
        <><Ico nom="oeil" taille={16} /> Tu regardes la partie.</>,
        placeLibre(game) && <button className="bs petit" onClick={entrerEnJeu}>ENTRER</button>)}
      {absentAProposer && plaqueInfo(
        absentAProposer.id === meId ? "Tu as laissé filer 3 lancers — un bot peut prendre la suite."
                                    : `${absentAProposer.name} a laissé filer 3 lancers.`,
        <>
          <button className="bs petit" onClick={() => remplacerParBot(absentAProposer.id)}><Ico nom="robot" taille={14} />{absentAProposer.id === meId ? "UN BOT POUR MOI" : "LE REMPLACER"}</button>
          <button className="bs petit creux" onClick={() => laisserJoueur(absentAProposer.id)}>{absentAProposer.id === meId ? "JE JOUE" : "L'ATTENDRE"}</button>
        </>)}
      {me?.bot && me.remplace && plaqueInfo(
        <><Ico nom="robot" taille={16} /> Un bot joue tes boules pendant ton absence.</>,
        <button className="bs petit" onClick={reprendreMain}>JE REPRENDS</button>)}
    </>
  );

  return (
    <div style={{ ...S.pageGame, background: CH.fond }}>
      <style>{CSS_BASE}{CSS_IVRESSE}</style>
      <Compteur />
      {aide && <PanneauAide fermer={() => setAide(false)} lancer={lancer} revoirGeste={() => { setAide(false); setTuto(true); }} />}
      {tuto && !aide && <Didacticiel fermer={fermerTuto} lancer={lancer} />}
      {options && (
        <div style={S.voile} onClick={e => e.target === e.currentTarget && setOptions(false)}>
          <div style={{ ...S.plaquePopin, alignItems: "stretch", textAlign: "left", gap: 10 }}>
            <div style={{ ...S.popinTitre, textAlign: "center" }}>OPTIONS</div>
            <label style={S.etiquette}>LANCER</label>
            <div style={S.rangee}>
              <button className={lancer === "donnee" ? "bp" : "bs"} style={S.segment} onClick={() => choisirLancer("donnee")}>DONNÉE</button>
              <button className={lancer === "fronde" ? "bp" : "bs"} style={S.segment} onClick={() => choisirLancer("fronde")}>FRONDE</button>
            </div>
            <label style={S.etiquette}>VUE DU TERRAIN</label>
            <div style={S.rangee}>
              <button className={vue === "dessus" ? "bp" : "bs"} style={S.segment} onClick={() => choisirVue("dessus")}>DE DESSUS</button>
              <button className={vue === "joueur" ? "bp" : "bs"} style={S.segment} onClick={() => choisirVue("joueur")}>JOUEUR</button>
            </div>
            <label style={S.etiquette}>CHARTE</label>
            <div style={S.rangee}>
              {ORDRE_CHARTES.map(c => (
                <button key={c} className={charte === c ? "bp" : "bs"} style={S.segment}
                        onClick={() => choisirCharte(c)}>{CHARTES[c].nom.toUpperCase()}</button>
              ))}
            </div>
            <label style={S.etiquette}>LIGNE D'AIDE</label>
            <div style={S.rangee}>
              <button className={ligneAide ? "bp" : "bs"} style={S.segment} onClick={() => choisirLigneAide(true)}>AFFICHÉE</button>
              <button className={!ligneAide ? "bp" : "bs"} style={S.segment} onClick={() => choisirLigneAide(false)}>MASQUÉE</button>
            </div>
            <p style={S.note}>Les quatre réglages sont personnels et se changent en pleine partie : c'est fait pour comparer. La ligne d'aide rappelle le geste en haut du terrain ; elle accompagne le didacticiel, puis se tait.</p>
            <button className="bp" style={{ minHeight: 44 }} onClick={() => setOptions(false)}>FERMER</button>
          </div>
        </div>
      )}
      {outils(true)}
      {tourneeEnAttente && me && !me.bot && game.tourneePending === me.team && (
        <div style={S.voile}>
          <div style={S.plaquePopin}>
            <Verre grand />
            <div style={S.popinTitre}>MÈNE GAGNÉE&nbsp;!</div>
            <div style={S.popinSous}>La tournée est pour…</div>
            {equipes.filter(t => t !== me.team).map(t => (
              <button key={t} className="bp" style={{ background: TEAM_COLORS[t], color: t === "C" ? NUIT : CREME, letterSpacing: 2, fontSize: 16 }}
                      onClick={() => offrirTournee(t)}>{nomLong(t)}</button>
            ))}
            <button className="bs creux" style={{ letterSpacing: 2 }} onClick={() => offrirTournee(null)}>PASSER · {tourneeReste}</button>
          </div>
        </div>
      )}
      {game.phase === "finished" ? (
        <>
          <style>{CSS_FETE}</style>
          <Confettis graine={game.winner + ":" + (game.rev || 0)} />
          <div style={S.centreEcran}>
          <div style={{ ...S.plaquePopin, zIndex: 2 }}>
            <Trophee />
            <div style={{ ...S.popinTitre, color: TEAM_COLORS[game.winner] }}>{nomLong(game.winner)}</div>
            <div style={{ ...S.popinTitre, fontSize: 21 }}>GAGNE&nbsp;!</div>
            <div style={S.popinSous}>{equipes.map(t => `${nomCourt(t)} ${game.scores[t]}`).join("  —  ")}</div>
            {equipes.filter(t => t !== game.winner && game.scores[t] === 0).map(t => (
              <div key={t} style={S.fanny}>
                <div style={S.fannyTampon}>FANNY !</div>
                <div style={S.popinSous}>{TEAM_NAMES[t]} finit à zéro : {game.sansTournee ? "il faut embrasser Fanny." : "la tournée de pastis est pour eux."}</div>
              </div>
            ))}
            {me?.fig && !estApp() && (
              <div style={S.gardeFigure}>
                <Portrait fig={me.fig} taille={64} />
                <div style={S.gardeTexte}>
                  <b>{FIGURES[me.fig.nom].nom}</b> repart avec la partie.
                  <br />Dans l'app, il reste ton personnage.
                </div>
                <a className="bs" style={S.gardeLien} href="https://petanque.app" target="_blank" rel="noreferrer">GARDER MON PERSONNAGE</a>
              </div>
            )}
            {isHost && <button className="bp" style={{ marginTop: 4 }} onClick={resetGame}>NOUVELLE PARTIE</button>}
          </div>
          </div>
        </>
      ) : (
        <>
          {/* BANDE FIXE : décor du village, plaque plantée, poteaux. Elle ne
              bouge JAMAIS — la fenêtre caméra du terrain défile dessous. */}
          <div style={S.bandeFixe}>
            <canvas ref={bandeRef} style={S.canvasBande} />
            {fronton}
          </div>
          <div ref={cadreRef} style={{
            ...S.cadreTerrain,
            ...ivresseStyle(ivresseNiveau),
          }}>
            <canvas ref={canvasRef}
              width={Math.round(largeurVue * densiteVue())} height={Math.round(VIEW_H * densiteVue())}
              style={S.canvas}
              onPointerDown={surPointerDown} onPointerMove={surPointerMove}
              onPointerUp={surPointerUp} onPointerCancel={surPointerCancel} />
            {surimpressions}
            {plaqueComplete}
          </div>
          <div style={{ ...S.commandes, background: CH.rangee, height: 44 }}>
            {/* Rangée de 44 px, boutons de 38 px visuels (maquette-jeu.html) ;
                la zone de tap reste à 46 px par un débord invisible. À la
                donnée, quatre coups à la place de POINTER/TIRER ; pendant la
                phase du cochonnet, la place du bouton devient une plaque. */}
            <div style={{ ...S.rangee, gap: 6 }}>
              {cochToThrow ? (
                lancer === "donnee" ? (
                  <div style={S.plaquePose}>Pose le cochonnet</div>
                ) : (
                  <button className="bp bj" disabled={!peutLancer} style={S.boutonJeu} onClick={() => throwBoule()}>LANCER LE COCHONNET</button>
                )
              ) : lancer === "donnee" ? (
                ORDRE_COUPS.map(c => (
                  <button key={c} className={(coup === c ? "bp" : "bs") + " bj"} disabled={!peutLancer}
                          style={S.boutonCoup} onClick={() => setCoup(c)}>
                    {COUPS_DONNEE[c].court.toUpperCase()}
                  </button>
                ))
              ) : (
                <>
                  <button className={(mode === "point" ? "bp" : "bs") + " bj"} disabled={!peutLancer} style={S.boutonJeu} onClick={() => setMode("point")}>POINTER</button>
                  <button className={(mode === "tir" ? "bp" : "bs") + " bj"} disabled={!peutLancer} style={S.boutonJeu} onClick={() => setMode("tir")}>TIRER</button>
                </>
              )}
              <button className="bs bj" style={S.boutonOptions} aria-label="Options" title="Options" onClick={() => setOptions(true)}><Ico nom="engrenage" taille={19} /></button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Styles ------------------------------------------------

const styles = {
  page: {
    // Le body ne défile pas (index.html) : c'est cet écran qui défile lui-même,
    // il lui faut donc une hauteur fixe, pas un minimum
    height: "100dvh", overflowY: "auto", background: "linear-gradient(180deg, #27607e 0%, #333d24 62%, #232919 100%)",
    color: CREME, fontFamily: "'Oswald', -apple-system, 'Segoe UI', Roboto, sans-serif",
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "24px 20px", boxSizing: "border-box", gap: 18,
  },
  // Écran de jeu : jamais de défilement, le terrain prend toute la place
  // que le fronton et les boutons lui laissent
  pageGame: {
    height: "100dvh", overflow: "hidden", background: "linear-gradient(180deg, #27607e 0%, #333d24 62%, #232919 100%)",
    color: CREME, fontFamily: "'Oswald', -apple-system, 'Segoe UI', Roboto, sans-serif",
    display: "flex", flexDirection: "column", alignItems: "stretch",
    // bord à bord, zéro gouttière : la barre d'icônes touche le haut, la
    // rangée de boutons touche le bas, et le terrain prend tout le reste.
    // En bas, la seule marge est celle de la barre de navigation du téléphone.
    padding: "0 0 env(safe-area-inset-bottom, 0px)", boxSizing: "border-box", gap: 0,
    maxWidth: 520, margin: "0 auto", // sur grand écran, le jeu reste une colonne
  },
  enseigne: { display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginTop: 8, textAlign: "center" },
  titre: {
    margin: 0, fontFamily: "'Alfa Slab One', serif", fontSize: 46, lineHeight: 1, color: CREME,
    textShadow: "3px 3px 0 rgba(16, 26, 16, 0.45)", letterSpacing: 1, fontWeight: 400,
  },
  titrePetit: {
    margin: 0, fontFamily: "'Alfa Slab One', serif", fontSize: 30, lineHeight: 1.1, color: CREME,
    textShadow: "3px 3px 0 rgba(16, 26, 16, 0.45)", letterSpacing: 1, fontWeight: 400,
  },
  accroche: { fontSize: 12, fontWeight: 600, letterSpacing: 2.5, color: "#8fd4f0" },
  // La plaque émaillée : crème, double liseré bleu nuit, ombre franche
  plaque: {
    width: "100%", maxWidth: 390, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `3px solid ${NUIT}`, borderRadius: 6,
    boxShadow: `0 4px 0 rgba(0, 0, 0, 0.35), inset 0 0 0 3px ${CREME}, inset 0 0 0 4px ${NUIT}`,
    padding: "20px 16px", display: "flex", flexDirection: "column", gap: 12,
  },
  plaquePopin: {
    width: "100%", maxWidth: 330, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `3px solid ${NUIT}`, borderRadius: 8,
    boxShadow: `0 5px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 4px ${CREME}, inset 0 0 0 6px ${NUIT}`,
    padding: "26px 22px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center",
  },
  plaqueEquipe: {
    width: "100%", maxWidth: 390, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `2px solid ${NUIT}`, borderRadius: 6, boxShadow: "0 3px 0 rgba(0, 0, 0, 0.35)",
    padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8,
  },
  plaqueInfo: { // surimpression au bas du terrain
    position: "absolute", left: 6, right: 6, bottom: 8, zIndex: 3, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `2px solid ${NUIT}`, borderRadius: 4, boxShadow: "0 3px 0 rgba(0, 0, 0, 0.35)",
    padding: "6px 10px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8,
  },
  plaqueInfoTexte: { flex: 1, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, minWidth: 140 },
  plaqueTitre: { fontFamily: "'Alfa Slab One', serif", fontSize: 21, lineHeight: 1.15, margin: 0, color: NUIT, textAlign: "center", fontWeight: 400 },
  popinTitre: { fontFamily: "'Alfa Slab One', serif", fontSize: 25, lineHeight: 1.1, color: NUIT, fontWeight: 400 },
  popinSous: { fontSize: 15, fontWeight: 500, letterSpacing: 0.5, color: NUIT, marginTop: -4 },
  pastilles: { display: "flex", gap: 8 },
  centreEcran: { flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 10px" },
  pastilleTuto: { width: 10, height: 10, borderRadius: "50%", border: `2px solid ${NUIT}`, boxSizing: "border-box" },
  etiquette: { fontSize: 12, fontWeight: 600, letterSpacing: 1.5, color: NUIT },
  note: { fontSize: 12, lineHeight: 1.4, margin: "-4px 0 0", color: NUIT, opacity: 0.75, fontFamily: "-apple-system, 'Segoe UI', Roboto, sans-serif" },
  rangee: { display: "flex", gap: 8, alignItems: "stretch" },
  // --- figures : carte de profil au salon, et galerie de choix
  carteProfil: { display: "flex", alignItems: "center", gap: 12 },
  profilPortrait: {
    width: 84, height: 76, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
    background: "#faf6ea", border: `2px solid ${NUIT}`, borderRadius: 6, overflow: "hidden",
  },
  profilTexte: { display: "flex", flexDirection: "column", gap: 2, minWidth: 0 },
  profilNom: { fontFamily: "'Alfa Slab One', serif", fontSize: 16, color: NUIT, fontWeight: 400, lineHeight: 1.1 },
  profilTag: { fontSize: 11, fontWeight: 500, color: NUIT, opacity: 0.75 },
  profilDetail: { fontSize: 11, fontWeight: 600, color: NUIT, display: "flex", alignItems: "center", gap: 6, marginTop: 2 },
  pastilleNum: {
    width: 20, height: 20, borderRadius: "50%", color: "#ffffff", fontSize: 12, fontWeight: 700,
    display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 1.5px #4a2f16",
  },
  plaqueGalerie: {
    width: "100%", maxWidth: 360, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `3px solid ${NUIT}`, borderRadius: 8,
    boxShadow: `0 5px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 4px ${CREME}, inset 0 0 0 6px ${NUIT}`,
    padding: "18px 14px 14px", display: "flex", flexDirection: "column", gap: 8,
    maxHeight: "92dvh", overflowY: "auto",
  },
  grilleFigures: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 },
  figNom: { fontSize: 9, fontWeight: 700, letterSpacing: 0.5, color: NUIT, lineHeight: 1.1, textAlign: "center" },
  grilleNums: { display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 4 },
  caseNum: { width: "100%", minWidth: 0 },
  caseNumPrise: { background: PASTIS, borderColor: NUIT },
  pastillePolo: { width: 22, height: 22, borderRadius: "50%", boxShadow: "0 0 0 2px #4a2f16", display: "inline-block" },
  gardeFigure: {
    display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: 6,
    paddingTop: 12, borderTop: `2px solid rgba(29, 58, 79, 0.25)`, width: "100%",
  },
  gardeTexte: { fontSize: 12, lineHeight: 1.4, color: NUIT, textAlign: "center" },
  gardeLien: { minHeight: 44, padding: "0 14px", fontSize: 13, textDecoration: "none" },
  // En-tête du panneau repliable : pleine largeur, 44 px de plancher tactile
  replier: { width: "100%", minHeight: 44, padding: "0 12px", fontSize: 13, letterSpacing: 1.5, justifyContent: "space-between" },
  chevron: { fontSize: 14, lineHeight: 1, transition: "transform .18s ease" },
  segment: { flex: 1, padding: "10px 6px", fontSize: 15, letterSpacing: 1, minHeight: 46 },
  large: { width: "100%", maxWidth: 390, boxSizing: "border-box" },
  outils: { display: "flex", justifyContent: "center", gap: 8, padding: "0 6px" },
  // En partie : bande de 46 px, fond bleu émail, icônes de 34 px (maquette-jeu.html)
  outilsPartie: {
    flex: "0 0 46px", height: 46, background: "#27607e", display: "flex",
    alignItems: "center", justifyContent: "center", gap: 8, padding: "0 6px",
    boxSizing: "border-box", flexShrink: 0,
  },
  pastille: { width: 10, height: 10, borderRadius: "50%", flexShrink: 0, boxShadow: "0 0 0 1.5px #4a2f16" }, // liseré : lisible sur bois comme sur crème
  equipeTete: { display: "flex", alignItems: "center", gap: 8 },
  equipeNom: { fontSize: 15, fontWeight: 700, letterSpacing: 2 },
  puces: { display: "flex", flexWrap: "wrap", gap: 6 },
  // Message passager HORS terrain : plaque émaillée de la charte. Sur le
  // terrain, c'est motTerrain, même langage. Plus aucune bande sombre.
  motInfo: {
    width: "100%", maxWidth: 390, boxSizing: "border-box",
    background: CREME, color: NUIT, border: `2px solid ${NUIT}`, borderRadius: 4,
    boxShadow: "0 2px 0 rgba(29, 58, 79, 0.6)",
    padding: "7px 12px", textAlign: "center",
    fontSize: 12, fontWeight: 600, letterSpacing: 0.5,
  },
  // Message passager SUR le terrain : plaque émaillée de la charte, posée en
  // surimpression sous la bande fixe. Plus aucune bande sombre nulle part —
  // ni dans le flux, ni sur le terrain. Elle ne prend pas un pixel au terrain.
  motTerrain: {
    position: "absolute", left: 6, right: 6, top: 6, zIndex: 4, boxSizing: "border-box",
    background: CREME, color: NUIT, border: `2px solid ${NUIT}`, borderRadius: 4,
    boxShadow: "0 3px 0 rgba(0, 0, 0, 0.35)", fontFamily: "'Oswald', sans-serif",
    fontSize: 12, fontWeight: 600, letterSpacing: 0.5,
    padding: "6px 10px", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
  },
  // La pause : un voile sur le seul terrain, et la plaque émaillée de la charte
  voilePause: {
    position: "absolute", inset: 0, zIndex: 7, background: "rgba(16, 20, 11, 0.55)",
    display: "flex", alignItems: "center", justifyContent: "center", padding: 20, boxSizing: "border-box",
  },
  plaquePause: {
    width: "100%", maxWidth: 300, boxSizing: "border-box", background: CREME, color: NUIT,
    border: `3px solid ${NUIT}`, borderRadius: 8,
    boxShadow: `0 5px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 4px ${CREME}, inset 0 0 0 6px ${NUIT}`,
    padding: "20px 18px 18px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center",
  },
  pauseTitre: { fontFamily: "'Alfa Slab One', serif", fontSize: 21, lineHeight: 1.1, color: NUIT, fontWeight: 400 },
  pauseSous: { fontSize: 13, fontWeight: 500, letterSpacing: 0.5, color: NUIT },
  pauseCompte: { fontSize: 13, fontWeight: 700, letterSpacing: 0.5, color: NUIT },
  // Le cri du Sud : plaque posée sur le terrain, le temps de le dire
  criPlaque: {
    position: "absolute", left: 16, right: 16, top: "42%", zIndex: 4, boxSizing: "border-box",
    background: CREME, color: NUIT, border: `3px solid ${NUIT}`, borderRadius: 6,
    boxShadow: `0 4px 0 rgba(0, 0, 0, 0.35), inset 0 0 0 3px ${CREME}, inset 0 0 0 4px ${NUIT}`,
    padding: "12px 14px", textAlign: "center", animation: "trinquer .5s both",
  },
  criTexte: { fontFamily: "'Alfa Slab One', serif", fontSize: 19, lineHeight: 1.2, letterSpacing: 0.5 },
  // Le terrain : pleine largeur, fin cadre bois ; les bandeaux s'y collent
  // LA BANDE FIXE (118 px, maquette-jeu.html) : décor du village, plaque
  // plantée et poteaux. Elle ne bouge jamais ; le terrain défile dessous.
  bandeFixe: {
    flex: `0 0 ${BANDE_H}px`, height: BANDE_H, position: "relative", overflow: "hidden",
    width: "100%", boxSizing: "border-box", flexShrink: 0,
    background: "linear-gradient(180deg, #a9d3e8, #cfe6ef)",
  },
  canvasBande: { display: "block", width: "100%", height: BANDE_H },
  // Le terrain : bord à bord, du bas de la bande fixe jusqu'aux boutons
  cadreTerrain: {
    position: "relative", flex: "1 1 auto", minHeight: 0, width: "100%", boxSizing: "border-box",
    overflow: "hidden", background: "#d8c49a",
    display: "flex", justifyContent: "center", alignItems: "flex-start",
  },
  // Le canvas remplit le cadre ; l'image garde son ratio, calée en bas —
  // l'éventuel vide du haut est du ciel, sous le fronton
  canvas: {
    display: "block", width: "100%", height: "100%", objectFit: "contain", objectPosition: "50% 100%",
    touchAction: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none",
  },
  // Rangée de commandes : 44 px de haut, boutons de 38 px, aucun padding
  // vertical — le terrain descend jusqu'à elle (cotes de maquette-jeu.html)
  commandes: { display: "flex", flexDirection: "column", gap: 4, padding: "0 6px", boxSizing: "border-box", flexShrink: 0, justifyContent: "center", background: "#232919" },
  boutonJeu: { flex: 1, height: 38, minHeight: 38, padding: "0 8px", fontSize: 14, letterSpacing: 1.5 },
  // Quatre coups au lieu de deux : à 360 px il reste 71,5 px par bouton une
  // fois l'engrenage et les gouttières retirés. La typo reste celle des
  // boutons de jeu (14 px) ; c'est le libellé qui raccourcit — DEMI.
  boutonCoup: { flex: 1, height: 38, minHeight: 38, padding: "0 4px", fontSize: 14, letterSpacing: 1 },
  // Phase cochonnet à la donnée : la place du bouton devient une plaque qui
  // ne se clique pas. Même hauteur, pour que la rangée ne bouge pas d'un pixel.
  plaquePose: {
    flex: 1, height: 38, display: "flex", alignItems: "center", justifyContent: "center",
    background: CREME, color: NUIT, border: `2px solid ${NUIT}`, borderRadius: 4,
    boxShadow: "0 2px 0 rgba(0, 0, 0, 0.35)", boxSizing: "border-box",
    fontFamily: "'Oswald', sans-serif", fontSize: 13, fontWeight: 600, letterSpacing: 1,
  },
  // La ligne d'aide du geste : plaque discrète, au bas du terrain, en
  // surimpression — elle ne prend pas un pixel au terrain.
  compteur: {
    position: "fixed", top: 4, right: 4, zIndex: 90, pointerEvents: "none",
    background: "rgba(31, 58, 86, 0.82)", color: CREME, borderRadius: 3,
    fontFamily: "'Oswald', sans-serif", fontSize: 10, letterSpacing: 0.4,
    padding: "2px 6px", whiteSpace: "nowrap",
  },
  aideGeste: {
    // EN HAUT du terrain, sous la plaque : en bas, elle couvrait le joueur.
    position: "absolute", left: 6, right: 6, top: 6, zIndex: 4, boxSizing: "border-box",
    background: CREME, color: NUIT, border: `2px solid ${NUIT}`, borderRadius: 4,
    boxShadow: "0 2px 0 rgba(0, 0, 0, 0.3)", fontFamily: "'Oswald', sans-serif",
    fontSize: 12, fontWeight: 600, letterSpacing: 0.5, opacity: 0.92,
    padding: "5px 10px", textAlign: "center", whiteSpace: "nowrap", pointerEvents: "none",
  },
  // Le retour après le coup : même plaque, mais au milieu du terrain — c'est
  // un verdict, pas une consigne.
  retourGeste: {
    position: "absolute", left: "50%", transform: "translateX(-50%)", bottom: 8, zIndex: 5,
    background: CREME, color: NUIT, border: `2px solid ${NUIT}`, borderRadius: 4,
    boxShadow: "0 3px 0 rgba(0, 0, 0, 0.35)", fontFamily: "'Oswald', sans-serif",
    fontSize: 14, fontWeight: 600, letterSpacing: 1,
    padding: "7px 16px", whiteSpace: "nowrap", pointerEvents: "none",
  },
  boutonOptions: { width: 38, height: 38, minHeight: 38, padding: 0, flexShrink: 0 },
  // Le fronton du boulodrome
  // LE BANDEAU REPLIÉ, planté sur les poteaux dans la bande fixe
  bandeauCompteur: {
    position: "absolute", left: 10, right: 10, zIndex: 3, boxSizing: "border-box",
    background: "linear-gradient(180deg, #c59a63, #a87d4b)",
    border: "3px solid #7a5a35", borderRadius: 6,
    boxShadow: "0 4px 0 rgba(0, 0, 0, 0.4)",
    color: "#4a2f16", fontFamily: "'Oswald', sans-serif",
    display: "flex", alignItems: "center", gap: 8, padding: "0 8px",
    cursor: "pointer", userSelect: "none", WebkitTapHighlightColor: "transparent",
  },
  rangeeGroupes: { display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" },
  ligneSous: { display: "flex", justifyContent: "center", width: "100%", marginTop: 1 },
  groupe: { display: "flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, color: "#4a2f16" },
  centreBandeau: { flex: 1, display: "flex", justifyContent: "center", minWidth: 0, overflow: "hidden" },
  jetonBandeau: {
    width: 20, height: 20, borderRadius: "50%", flexShrink: 0, color: "#ffffff",
    fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 0 0 1.5px #4a2f16",
  },
  boulesPoints: { display: "flex", gap: 3, alignItems: "center" },
  boulePoint: { width: 7, height: 7, borderRadius: "50%", boxShadow: "0 0 0 1.2px #4a2f16" },
  boulesNombre: { display: "flex", alignItems: "center", gap: 2 },
  // LA PLAQUE COMPLÈTE, en surimpression sur le terrain — jamais dans le flux
  plaqueOuverte: {
    position: "absolute", top: 6, left: 6, right: 6, zIndex: 6, boxSizing: "content-box",
    background: "repeating-linear-gradient(180deg, rgba(122, 90, 53, 0.14) 0 3px, rgba(0, 0, 0, 0) 3px 14px), linear-gradient(180deg, #c59a63, #a87d4b)",
    border: "3px solid #7a5a35", borderRadius: 8,
    boxShadow: "0 4px 0 rgba(0, 0, 0, 0.4), inset 0 0 12px rgba(74, 47, 22, 0.35)",
    color: "#4a2f16", fontFamily: "'Oswald', sans-serif",
    animation: "ouvrirPlaque .18s ease-out both",
  },
  // Ferme la plaque au clic ailleurs, quand c'est le joueur qui l'a ouverte
  fondPlaque: { position: "absolute", inset: 0, zIndex: 5 },
  // Poteaux : bois foncé contrasté, 10 x 34 px, plantés à 28 % et 72 %
  poteau: {
    position: "absolute", top: 64, width: 10, height: 26, marginLeft: -5, zIndex: 2,
    background: "linear-gradient(90deg, #8a6540, #6b4e30)", borderRadius: 2,
  },
  // Ombre de la charte : DURE et COURTE, un simple trait sous chaque pied.
  // 34 x 5 px, jamais une barre qui traverse le terrain.
  plaqueOmbre: {
    position: "absolute", top: 88, width: 34, height: 5, marginLeft: -17, zIndex: 1,
    borderRadius: 3, background: "rgba(70, 55, 30, 0.28)",
  },
  rail: {
    position: "absolute", left: 10, right: 10, borderTop: "2px solid #7a5a35", borderBottom: "2px solid #7a5a35",
    display: "flex", alignItems: "center", padding: "0 3px", boxSizing: "border-box",
  },
  railChiffre: { flex: 1, textAlign: "center", fontSize: 10, fontWeight: 700, color: "#4a2f16", lineHeight: 1 },
  jeton: {
    position: "absolute", top: "50%", transform: "translate(-50%, -50%)", width: 15, height: 15, borderRadius: "50%",
    color: "#ffffff", fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 0 0 1.5px #4a2f16",
    transition: "left .6s cubic-bezier(.3, .8, .4, 1)", // le jeton glisse jusqu'à sa case
  },
  bandeau: { position: "absolute", left: 12, right: 12, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, fontWeight: 700, color: "#4a2f16", lineHeight: 1 },
  flanc: { flex: 1, display: "flex", alignItems: "center", gap: 3, minWidth: 0 },
  graveCentre: { flex: "0 0 auto", fontSize: 10, fontWeight: 600, letterSpacing: 2, color: "#4a2f16", textShadow: "0 1px 0 rgba(255, 240, 214, 0.35)", whiteSpace: "nowrap" },
  // Voile sombre des pop-ins
  voile: {
    position: "fixed", inset: 0, zIndex: 60, background: "rgba(16, 20, 11, 0.78)",
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18,
    padding: 20, boxSizing: "border-box", overflowY: "auto",
  },
  tourneeTxt: { fontFamily: "'Alfa Slab One', serif", fontSize: 21, color: PASTIS, textAlign: "center", maxWidth: 300, margin: 0, lineHeight: 1.3, fontWeight: 400 },
  confettis: { position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 1 },
  fanny: { display: "flex", flexDirection: "column", alignItems: "center", gap: 14, margin: "6px 0" },
  fannyTampon: {
    fontFamily: "'Alfa Slab One', serif", fontSize: 30, letterSpacing: 3, color: "#bd4f3a", fontWeight: 400,
    border: "4px solid #bd4f3a", borderRadius: 6, padding: "2px 14px",
    animation: "tampon .7s .5s cubic-bezier(.2,1.2,.4,1) both",
  },
  aideTitre2: { fontSize: 13, fontWeight: 700, letterSpacing: 1.5, margin: "0 0 2px", color: NUIT, textTransform: "uppercase" },
  aideTexte: { fontSize: 13, lineHeight: 1.5, margin: 0, color: NUIT, fontFamily: "-apple-system, 'Segoe UI', Roboto, sans-serif" },
};
