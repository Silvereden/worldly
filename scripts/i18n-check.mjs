// Liste les textes passés à t("…") dans le code et vérifie qu'ils sont traduits dans chaque langue.
// Usage : node scripts/i18n-check.mjs   (option --write : ajoute les textes manquants, en français, à compléter)
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

async function* files(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(tsx?|mts)$/.test(e.name)) yield p;
  }
}
const keys = new Set();
const re = /\bt\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g;
for await (const f of files(join(root, "src"))) {
  const src = await readFile(f, "utf8");
  for (const m of src.matchAll(re)) if (!m[2].includes("${")) keys.add(m[2].replace(/\\(["'`\\])/g, "$1"));
}
// Libellés passés indirectement (régions, rôles, catégories)
const fr = await readFile(join(root, "src", "i18n", "fr.ts"), "utf8");
for (const m of fr.matchAll(/:\s*"([^"]+)"/g)) keys.add(m[1]);
console.log(`${keys.size} textes à traduire`);
let missingTotal = 0;
for (const l of ["en", "es", "ar", "zh", "ru"]) {
  const file = join(root, "src", "i18n", "messages", `${l}.json`);
  const dict = JSON.parse(await readFile(file, "utf8"));
  const missing = [...keys].filter((k) => !dict[k]);
  missingTotal += missing.length;
  console.log(`${l} : ${keys.size - missing.length}/${keys.size}`);
  if (process.argv.includes("--list") && missing.length) console.log("  " + missing.slice(0, 400).join("\n  "));
}
process.exit(missingTotal ? 1 : 0);
