// Génère les icônes de l'app (PWA, iPhone, favicon) à partir de public/icon.svg.
// Usage : node scripts/build-icons.mjs
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const svg = await readFile(join(root, "public", "icon.svg"));

const out = [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];
for (const [name, size] of out) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(join(root, "public", name));
}
// Version « maskable » : le dessin est réduit pour rester visible quand Android découpe l'icône en rond.
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#d9622b" } })
  .composite([{ input: await sharp(svg, { density: 384 }).resize(360, 360).png().toBuffer(), gravity: "center" }])
  .png()
  .toFile(join(root, "public", "icon-maskable-512.png"));
console.log("Icônes générées dans public/");
