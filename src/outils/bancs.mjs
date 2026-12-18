// LANCER LES BANCS. Sans argument, les onze. Avec un argument, ceux dont le
// nom le contient — `npm test -- physique` prendra les bancs du module
// `physique` quand les modules existeront (livraison 2) ; d'ici là il prend
// les bancs dont le nom contient le mot.
//
// DEUX BANCS SE COMPARENT À LA RÉFÉRENCE d'avant la découpe, octet par
// octet : `empreinte` (le lancer) et `empreinte-partie` (le tour de jeu).
// C'est la preuve « rien n'a bougé » de la mission. Les autres bancs disent
// eux-mêmes s'ils passent, par leur code de sortie.
import { build } from "esbuild";
import { readdir, readFile, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const REF = join(RACINE, "reference", "decoupe", "bancs");
const filtre = process.argv[2] || "";

// Les durées d'horloge de `bots` changent à chaque passage, sur n'importe
// quelle machine ; ses chiffres de jeu, eux, sont au bit près. On masque les
// durées et rien d'autre (voir reference/decoupe/LISEZ-MOI.md).
const MASQUES = { bots: t => t.replace(/· [0-9]+\.[0-9]+ s$/gm, "· DUREE s").replace(/[0-9]+ ms/g, "DUREE ms") };
const COMPARES = new Set(["empreinte", "empreinte-partie"]);

const tous = (await readdir(join(RACINE, "tests")))
  .filter(f => f.endsWith(".js") && f !== "react-vide.js")
  .map(f => f.replace(/\.js$/, ""))
  .sort();
const choisis = tous.filter(n => n.includes(filtre));
if (!choisis.length) {
  console.error(`aucun banc ne correspond à « ${filtre} ». Il y a : ${tous.join(", ")}`);
  process.exit(1);
}

const tmp = await mkdtemp(join(tmpdir(), "bancs-"));
let echecs = 0;
try {
  for (const nom of choisis) {
    const sortie = join(tmp, nom + ".cjs");
    await build({
      entryPoints: [join(RACINE, "tests", nom + ".js")],
      bundle: true, platform: "node", outfile: sortie,
      alias: { react: join(RACINE, "tests", "react-vide.js") },
      logLevel: "error",
    });
    let texte = "", code = 0;
    try { texte = execFileSync(process.execPath, [sortie], { encoding: "utf8", maxBuffer: 64 << 20 }); }
    catch (e) { texte = (e.stdout || "") + (e.stderr || ""); code = e.status ?? 1; }

    let verdict;
    if (COMPARES.has(nom)) {
      const attendu = await readFile(join(REF, nom + ".txt"), "utf8").catch(() => null);
      if (attendu === null) { verdict = "PAS DE RÉFÉRENCE"; echecs++; }
      else if (attendu === texte) verdict = "identique à la référence";
      else {
        verdict = "DIFFÈRE DE LA RÉFÉRENCE";
        echecs++;
        const a = attendu.split("\n"), b = texte.split("\n");
        for (let i = 0, vus = 0; i < Math.max(a.length, b.length) && vus < 3; i++) {
          if (a[i] !== b[i]) { console.log(`      ligne ${i + 1}\n        attendu : ${(a[i] || "").slice(0, 110)}\n        obtenu  : ${(b[i] || "").slice(0, 110)}`); vus++; }
        }
      }
    } else if (code !== 0) { verdict = `ÉCHEC (code ${code})`; echecs++; }
    else {
      const masque = MASQUES[nom];
      const ref = await readFile(join(REF, nom + (masque ? ".masque.txt" : ".txt")), "utf8").catch(() => null);
      const vu = masque ? masque(texte) : texte;
      verdict = ref === null ? "passe (pas de référence)"
        : ref === vu ? "passe, identique à la référence"
        : "passe, mais la sortie a changé";
    }
    console.log(`  ${verdict.startsWith("DIFF") || verdict.startsWith("ÉCHEC") || verdict.startsWith("PAS") ? "✗" : "✓"} ${nom.padEnd(18)} ${verdict}`);
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
console.log(echecs ? `\n${echecs} banc(s) en échec` : `\n${choisis.length} banc(s), tout passe.`);
process.exit(echecs ? 1 : 0);
