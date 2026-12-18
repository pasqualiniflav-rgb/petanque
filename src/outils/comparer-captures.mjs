// COMPARER DEUX JEUX DE CAPTURES, pixel par pixel.
//
// Pourquoi ce script existe : sept des douze captures ne sont PAS
// reproductibles à l'octet près, même en relançant deux fois sur le MÊME
// code (mesuré le 18 décembre). La cause est l'horloge du banc, qui avance
// par images entières et dépasse sa cible d'un montant variable : la durée
// d'immobilité du doigt change de quelques millisecondes, donc la
// concentration, donc le point de chute tiré, donc la position des boules.
// Les cinq écrans sans boule lancée, eux, sont identiques à l'octet.
//
// On compare donc la PART DE PIXELS QUI DIFFÈRENT, et on la juge contre le
// bruit mesuré entre deux passages sur le même code.
//   node src/outils/comparer-captures.mjs <dossierA> <dossierB>
import { readdir, readFile } from "node:fs/promises";
import { join, basename } from "node:path";
import { inflateSync } from "node:zlib";

// Un PNG, décodé juste assez pour en sortir les pixels. Chrome les écrit en
// RVB 8 bits non entrelacés (type 2) ; on accepte aussi RVBA (type 6).
function pixels(buf) {
  let p = 8, w = 0, h = 0, prof = 0, type = -1, idat = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), nom = buf.toString("ascii", p + 4, p + 8);
    const d = buf.subarray(p + 8, p + 8 + n);
    if (nom === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); prof = d[8]; type = d[9];
      if (prof !== 8 || (type !== 2 && type !== 6) || d[12] !== 0)
        throw new Error(`PNG inattendu (profondeur ${prof}, type ${type}, entrelacement ${d[12]})`); }
    else if (nom === "IDAT") idat.push(d);
    else if (nom === "IEND") break;
    p += 12 + n;
  }
  const voies = type === 6 ? 4 : 3;
  const brut = inflateSync(Buffer.concat(idat));
  const lig = w * voies, out = Buffer.alloc(h * lig);
  for (let y = 0; y < h; y++) {
    const f = brut[y * (lig + 1)], src = y * (lig + 1) + 1, dst = y * lig;
    for (let x = 0; x < lig; x++) {
      const a = x >= voies ? out[dst + x - voies] : 0, b = y > 0 ? out[dst - lig + x] : 0;
      const c = x >= voies && y > 0 ? out[dst - lig + x - voies] : 0, v = brut[src + x];
      let r;
      if (f === 0) r = v;
      else if (f === 1) r = v + a;
      else if (f === 2) r = v + b;
      else if (f === 3) r = v + ((a + b) >> 1);
      else { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
             r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      out[dst + x] = r & 255;
    }
  }
  return { w, h, out, voies };
}

const [A, B] = process.argv.slice(2);
if (!A || !B) { console.error("usage : node src/outils/comparer-captures.mjs <dossierA> <dossierB>"); process.exit(2); }
const noms = (await readdir(A)).filter(f => f.endsWith(".png")).sort();
let pire = 0;
for (const nom of noms) {
  const a = pixels(await readFile(join(A, nom))), b = pixels(await readFile(join(B, nom)));
  if (a.w !== b.w || a.h !== b.h) { console.log(`  ✗ ${nom.padEnd(24)} tailles différentes`); pire = 100; continue; }
  let n = 0;
  for (let i = 0; i < a.out.length; i += a.voies) {
    if (a.out[i] !== b.out[i] || a.out[i + 1] !== b.out[i + 1] || a.out[i + 2] !== b.out[i + 2]) n++;
  }
  const part = (100 * n) / (a.w * a.h);
  pire = Math.max(pire, part);
  console.log(`  ${n === 0 ? "✓" : "·"} ${nom.padEnd(24)} ${n === 0 ? "identique au pixel" : part.toFixed(3) + " % des pixels diffèrent"}`);
}
console.log(`\npire écart : ${pire.toFixed(3)} % des pixels`);
