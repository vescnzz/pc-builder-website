/**
 * Deploy Artifact Cache-Bust Stamper (aPart City v3.5 CI/CD).
 *
 * Usage: node scripts/stamp-cache-bust.mjs <htmlPath> <versionStamp>
 * Updates local ./css/*.css?v=... and ./js/*.js?v=... references in the deploy
 * artifact without modifying the repository source index.html.
 */

import { readFileSync, writeFileSync } from "node:fs";

const [, , targetPath, rawStamp] = process.argv;

if (!targetPath || !rawStamp) {
  console.error("Usage: node scripts/stamp-cache-bust.mjs <htmlPath> <versionStamp>");
  process.exit(1);
}

const cleanStamp = String(rawStamp).trim().replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 12);
if (!cleanStamp) {
  console.error("Invalid version stamp provided.");
  process.exit(1);
}

const html = readFileSync(targetPath, "utf8");
let replaced = 0;

const stamped = html.replace(
  /(href|src)="(\.\/(?:css|js)\/[^"?]+)\?v=[^"]+"/g,
  (_match, attr, assetPath) => {
    replaced += 1;
    return `${attr}="${assetPath}?v=${cleanStamp}"`;
  }
);

if (replaced === 0) {
  console.error(`No local ?v= asset references found in ${targetPath}`);
  process.exit(1);
}

writeFileSync(targetPath, stamped, "utf8");
console.log(`Stamped ${replaced} local asset URLs in ${targetPath} with ?v=${cleanStamp}`);
