// Deux appareils lancent la même boule (lot 6 sexies). C'est Firebase qui
// dit qui a lancé le premier : au lâcher, chaque appareil tente d'écrire sa
// fiche à une place qui n'accepte qu'UNE écriture. Ce banc vérifie, hors
// navigateur, les deux pièces qui ne dépendent pas de l'écran :
//   - `reserverLancer` : ce qu'il conclut de chaque réponse possible de la
//     base — et qu'il ne fait un perdant que sur un refus explicite ;
//   - la numérotation des versions : le résultat d'un lancer passe
//     au-dessus de toute annonce partie du même tapis, quelle que soit
//     l'heure que croit avoir le téléphone.
// Ce que deux VRAIS clients font de tout cela (le vol arrêté, le lancer du
// gagnant rejoué, les écrans qui finissent pareil) se prouve dans le
// navigateur : `banc-concurrents.html`.
import { reserverLancer, effacerReservations, revSuivante, jetonNeuf } from "../App.jsx";

let ko = 0;
const ok = (b, m) => { console.log((b ? "  ✓ " : "  ✗ ") + m); if (!b) ko++; };
const dors = ms => new Promise(r => setTimeout(r, ms));

// Une base de banc, réduite à ce qui compte ici : elle sert les requêtes
// DANS L'ORDRE OÙ ELLES ARRIVENT, et refuse une écriture conditionnelle sur
// une place prise. `pannes` permet de lui faire rendre autre chose.
function baseDeBanc() {
  const places = new Map(), journal = [];
  const base = {
    places, journal, pannes: [],
    async fetch(url, opts = {}) {
      const methode = opts.method || "GET";
      const place = decodeURIComponent(String(url).split("firebasedatabase.app/")[1].split(".json")[0]);
      if (opts.latence) await dors(opts.latence);
      journal.push({ methode, place, conditionnelle: !!(opts.headers && opts.headers["if-match"]) });
      const panne = base.pannes.shift();
      if (panne === "coupure" || panne === "opaque") throw new TypeError("réseau coupé");
      if (panne === "perdue") {           // l'écriture arrive, la réponse se perd
        if (!places.has(place)) places.set(place, opts.body);
        throw new TypeError("réponse perdue");
      }
      if (typeof panne === "number") return { ok: false, status: panne, json: async () => ({ error: "refus" }) };
      if (methode === "DELETE") {
        for (const k of Array.from(places.keys())) if (k === place || k.startsWith(place + "/")) places.delete(k);
        return { ok: true, status: 200, json: async () => null };
      }
      if (methode === "PUT") {
        if (opts.headers && opts.headers["if-match"] === "null_etag" && places.has(place)) {
          const tenue = places.get(place);
          return { ok: false, status: 412, json: async () => {
            if (panne === "illisible") throw new SyntaxError("corps illisible");
            return JSON.parse(tenue);
          } };
        }
        places.set(place, opts.body);
        return { ok: true, status: 200, json: async () => JSON.parse(opts.body) };
      }
      return { ok: true, status: 200, json: async () => (places.has(place) ? JSON.parse(places.get(place)) : null) };
    },
  };
  return base;
}
const fiche = (qui, tour = "1|p1|0|1") => ({ jeton: qui + "-" + jetonNeuf(), id: Date.now(), startAt: Date.now() + 220,
  thrown: { x: 1, y: 2, vx: 0, vy: -3, pid: "p1" }, pid: "p1", par: qui, tour });
const vite = { essais: 2, delai: 500, pause: 10 };

async function banc() {
console.log("=== La réservation d'un lancer ===");

// 1. La place est vide : elle est à nous.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  const v = await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  ok(v.verdict === "gagne", "place vide : gagné");
  ok(b.journal.length === 1 && b.journal[0].conditionnelle && b.journal[0].place === "petanque/lancers-PLATANE/1000",
     "une seule requête, conditionnelle, à petanque/lancers-<code>/<version> — à côté du nœud de la partie, pas dedans");
}
// 2. Un autre l'a déjà : perdu, et on reçoit SA fiche — donc son lancer.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  const fa = fiche("a"), fb = fiche("b");
  await reserverLancer("PLATANE", "1000", fa, vite);
  const v = await reserverLancer("PLATANE", "1000", fb, vite);
  ok(v.verdict === "perdu" && v.gagnant.jeton === fa.jeton && v.gagnant.par === "a" && !!v.gagnant.thrown,
     "place prise : perdu, avec la fiche du gagnant (son lancer, et qui l'a lancé)");
  ok(JSON.parse(b.places.get("petanque/lancers-PLATANE/1000")).jeton === fa.jeton, "la place n'a pas été réécrite");
}
// 3. Une autre version du tapis, une autre place : pas de conflit.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  const v = await reserverLancer("PLATANE", "1001", fiche("b"), vite);
  ok(v.verdict === "gagne", "le lancer suivant part d'un autre tapis : sa place est libre");
}
// 4. Notre première écriture était arrivée, sa réponse s'est perdue : le
//    second essai est refusé… par notre propre fiche. C'est gagné.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  b.pannes = ["perdue"];
  const v = await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  ok(v.verdict === "gagne" && b.journal.length === 2, "réponse perdue puis refus par NOTRE fiche : gagné, pas perdu");
}
// 5. Le refus arrive, mais son contenu ne se lit pas : on va lire la place.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  const fa = fiche("a");
  await reserverLancer("PLATANE", "1000", fa, vite);
  b.pannes = ["illisible"];
  const v = await reserverLancer("PLATANE", "1000", fiche("b"), vite);
  ok(v.verdict === "perdu" && v.gagnant.jeton === fa.jeton, "refus au contenu illisible : la place est relue, le gagnant retrouvé");
}
// 6. La fiche en place est celle d'un AUTRE tour : on ne rejoue pas ça.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  await reserverLancer("PLATANE", "1000", fiche("a", "1|p1|0|1"), vite);
  const v = await reserverLancer("PLATANE", "1000", fiche("b", "2|p2|3|1"), vite);
  ok(v.verdict === "sans-arbitre", "fiche d'un autre tour à la même place : pas d'arbitre, personne ne perd");
}
// 7. Les règles de la base refusent la place : on n'insiste pas, et on ne
//    bloque pas la partie.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  b.pannes = [401];
  const v = await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  ok(v.verdict === "sans-arbitre" && b.journal.length === 1, "refus des règles (401) : pas d'arbitre, une seule requête");
}
// 8. Réseau coupé : deux essais, une dernière lecture, puis pas d'arbitre.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  b.pannes = ["coupure", "coupure", "coupure"];
  const v = await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  ok(v.verdict === "sans-arbitre" && v.raison === "réseau" && b.journal.length === 3 && b.journal[2].methode === "GET",
     "réseau coupé : deux essais, une lecture, puis pas d'arbitre");
}
// 8 bis. Le navigateur ne montre pas le refus (réponse illisible pour la
//    page) : l'écriture échoue sans rien dire, mais la place, relue, dit
//    qui la tient.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  const fa = fiche("a");
  await reserverLancer("PLATANE", "1000", fa, vite);
  b.pannes = ["opaque", "opaque"];
  const v = await reserverLancer("PLATANE", "1000", fiche("b"), vite);
  ok(v.verdict === "perdu" && v.gagnant.jeton === fa.jeton, "refus que le navigateur ne montre pas : la place est relue, perdu quand même");
}
// 9. Une erreur du serveur, puis ça passe.
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  b.pannes = [503];
  const v = await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  ok(v.verdict === "gagne" && b.journal.length === 2, "erreur 503 puis succès : gagné au second essai");
}

console.log("\n=== Le premier ARRIVÉ gagne, pas le premier parti ===");
// A part le premier, mais son réseau est lent ; B part 50 ms après, sur un
// réseau rapide. Puis l'inverse. L'horloge des téléphones n'entre nulle part.
for (const [nom, departA, departB] of [["A part, B 50 ms après", 0, 50], ["B part, A 50 ms après", 50, 0]]) {
  const b = baseDeBanc();
  const lent = (u, o) => b.fetch(u, { ...o, latence: 300 }), rapide = (u, o) => b.fetch(u, { ...o, latence: 20 });
  const fa = fiche("a"), fb = fiche("b");
  const partir = async (apres, reseau, f) => {
    await dors(apres);
    globalThis.fetch = reseau;                 // (chaque appel lit `fetch` au moment où il part)
    return reserverLancer("PLATANE", "1000", f, { essais: 2, delai: 2000, pause: 10 });
  };
  const [va, vb] = await Promise.all([partir(departA, lent, fa), partir(departB, rapide, fb)]);
  ok(vb.verdict === "gagne" && va.verdict === "perdu" && va.gagnant.jeton === fb.jeton,
     `${nom} (A à 300 ms, B à 20 ms) : B arrive le premier et gagne, A reçoit la fiche de B`);
}

console.log("\n=== Les versions ===");
// L'annonce d'un lancer porte la version du tapis de départ plus un, sans
// horloge. Le résultat se numérote `revSuivante(départ + 1, vue + 1)` :
// au moins deux crans au-dessus du départ, et au-dessus de tout ce que
// l'appareil a vu passer.
{
  const vraie = Date.now;
  const depart = 1797441579411;
  const annonce = depart + 1;
  for (const [nom, decalage] of [["à l'heure", 0], ["en retard d'une heure", -3600e3], ["en avance de 2 s", 2000]]) {
    Date.now = () => depart + 3000 + decalage;      // trois secondes de vol plus tard
    const resultat = revSuivante(depart + 1, 0);
    ok(resultat > annonce && resultat >= depart + 2, `téléphone ${nom} : le résultat (${resultat - depart > 0 ? "+" : ""}${resultat - depart}) passe au-dessus de toute annonce du même tapis (+1)`);
  }
  // Une version plus haute vue pendant le vol (un autre appareil, en avance) :
  Date.now = () => depart + 3000;
  const vue = depart + 9000;
  ok(revSuivante(depart + 1, vue + 1) === vue + 1, "une version plus haute a été vue pendant le vol : le résultat passe encore au-dessus");
  Date.now = vraie;
}

console.log("\n=== Nouvelle partie ===");
{
  const b = baseDeBanc(); globalThis.fetch = b.fetch;
  await reserverLancer("PLATANE", "1000", fiche("a"), vite);
  await reserverLancer("PLATANE", "1001", fiche("a"), vite);
  await reserverLancer("OLIVIER", "1000", fiche("a"), vite);
  const fait = await effacerReservations("PLATANE");
  ok(fait && !b.places.has("petanque/lancers-PLATANE/1000") && !b.places.has("petanque/lancers-PLATANE/1001"),
     "les réservations de la partie sont effacées");
  ok(b.places.has("petanque/lancers-OLIVIER/1000"), "celles des autres parties restent");
}

console.log(ko ? `\n${ko} échec(s).` : "\nTout passe.");
process.exit(ko ? 1 : 0);
}
banc();
