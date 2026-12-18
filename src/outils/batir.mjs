// BÂTIR LE JEU dans `dist/` : la page, le code, les polices, les sons.
// Le dossier est complet et autonome — on le pose où l'on veut, et c'est ce
// que publie le robot, pour `main` comme pour chaque branche d'essai.
//
// React est EMBARQUÉ dans `app.js`, plus chargé depuis un autre site : la
// page ne dépend plus d'un CDN, et les deux fichiers de raccord
// (`react-shim.js`, `react-dom-client-shim.js`) n'ont plus de raison d'être.
import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile, stat } from "node:fs/promises";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIST = join(RACINE, process.env.DIST || "dist");

// D'OÙ VIENT LE JEU CHARGÉ. Le compteur `?mesure` l'affiche, pour qu'on sache
// en regardant l'iPhone quelle branche on essaie. Hors `?mesure`, rien ne
// change à l'écran. Le robot pose les deux dans l'environnement ; à la main,
// on les lit dans git.
const git = (cmd, defaut) => {
  try { return execSync(cmd, { cwd: RACINE, stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || defaut; }
  catch { return defaut; }
};
const VERSION = {
  commit: process.env.PETANQUE_COMMIT || git("git rev-parse --short=7 HEAD", "inconnu"),
  branche: process.env.PETANQUE_BRANCHE || git("git rev-parse --abbrev-ref HEAD", "inconnue"),
};

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

await build({
  entryPoints: [join(RACINE, "entry.jsx")],
  bundle: true, minify: true, jsx: "transform",
  define: { PETANQUE_VERSION: JSON.stringify(JSON.stringify(VERSION)) },
  outfile: join(DIST, "app.js"),
});

// La page : les deux balises de CDN disparaissent, React étant embarqué.
const page = (await readFile(join(RACINE, "index.html"), "utf8"))
  .replace(/^\s*<script src="https:\/\/cdnjs\.cloudflare\.com[^"]*"><\/script>\n/gm, "");
if (page.includes("cdnjs.cloudflare.com")) throw new Error("une balise de CDN subsiste dans index.html");
await writeFile(join(DIST, "index.html"), page);

// Les polices et les sons. CHAQUE DOSSIER EST COMPLET, sons compris : une
// branche du module `son` doit pouvoir s'essayer à son adresse, et le jeu
// d'une branche doit être le même que celui de `main`. 2,6 Mo par branche,
// contre 1 Go de plafond chez GitHub Pages.
await cp(join(RACINE, "fonts"), join(DIST, "fonts"), { recursive: true });
for (const son of ["cigales.mp3", "musique.mp3"]) {
  await cp(join(RACINE, son), join(DIST, son));
}

const poids = async f => Math.round((await stat(join(DIST, f))).size / 1024);
console.log(`dist/ bâti — ${VERSION.branche} ${VERSION.commit}`);
console.log(`  app.js ${await poids("app.js")} Ko (React embarqué), index.html ${await poids("index.html")} Ko`);
console.log(`  sons ${await poids("cigales.mp3") + await poids("musique.mp3")} Ko, polices 4 fichiers`);
