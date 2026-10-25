import fs from "fs";
import path from "path";

const assetsDir = path.resolve(process.cwd(), "dist", "assets");
if (!fs.existsSync(assetsDir)) {
  console.log("No dist/assets directory found.");
  process.exit(0);
}

const activeAssets = new Set([
  "index-DfuZRZD-.css",
  "purify.es-Csrj9YNg.js",
  "vendor-icons-C3BZkNo1.js",
  "index.es-Bf5Trsnp.js",
  "vendor-charts-voZiAlTc.js",
  "vendor-excel-BBWTpfDg.js",
  "vendor-pdf-6X4cHsUx.js",
  "index-C-TmVZRs.js"
]);

let deletedCount = 0;
let savedBytes = 0;

for (const file of fs.readdirSync(assetsDir)) {
  if (!activeAssets.has(file)) {
    const fullPath = path.join(assetsDir, file);
    const stat = fs.statSync(fullPath);
    savedBytes += stat.size;
    fs.unlinkSync(fullPath);
    deletedCount++;
  }
}

console.log(`Cleaned ${deletedCount} stale build files.`);
console.log(`Reclaimed ${(savedBytes / (1024 * 1024)).toFixed(2)} MB!`);
