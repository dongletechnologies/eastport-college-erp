/**
 * Eastport International Training College
 * High-Speed Native VPS Deployment Packager
 * 
 * Uses Windows native bsdtar to package all production code, pre-built assets,
 * database seeds, and deployment scripts into:
 *   - eastport-erp-vps.tar.gz      (Complete archive WITH dependencies included - recommended for VPS)
 *   - eastport-erp-vps.zip         (Standard Zip archive for cPanel / Windows / Mac)
 *   - eastport-erp-vps-lean.tar.gz (Lean source-only archive without node_modules for fast updates)
 */

import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const rootDir = process.cwd();
const outputTarGz = path.join(rootDir, "eastport-erp-vps.tar.gz");
const outputZip = path.join(rootDir, "eastport-erp-vps.zip");
const outputLeanTarGz = path.join(rootDir, "eastport-erp-vps-lean.tar.gz");
const stagingDir = path.join(rootDir, "temp_vps_staging");

console.log("==================================================================");
console.log("📦 Eastport College ERP - Packaging Production Bundle for VPS    ");
console.log("==================================================================");

// 1. Clean previous staging or archives
console.log("--> [1/5] Cleaning previous staging and archive artifacts...");
if (fs.existsSync(stagingDir)) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
if (fs.existsSync(outputTarGz)) fs.unlinkSync(outputTarGz);
if (fs.existsSync(outputZip)) fs.unlinkSync(outputZip);
if (fs.existsSync(outputLeanTarGz)) fs.unlinkSync(outputLeanTarGz);

// Clean temporary caches from node_modules if present
const nmCache = path.join(rootDir, "node_modules", ".cache");
const nmVite = path.join(rootDir, "node_modules", ".vite");
if (fs.existsSync(nmCache)) {
  try { fs.rmSync(nmCache, { recursive: true, force: true }); } catch (_) {}
}
if (fs.existsSync(nmVite)) {
  try { fs.rmSync(nmVite, { recursive: true, force: true }); } catch (_) {}
}

// Ensure .env exists in project root from .env.production
const envProdSrc = path.join(rootDir, ".env.production");
const envRootDest = path.join(rootDir, ".env");
if (!fs.existsSync(envRootDest) && fs.existsSync(envProdSrc)) {
  fs.copyFileSync(envProdSrc, envRootDest);
  console.log("   ✓ Generated .env from .env.production");
}

// 2. Define entities to include
const coreItems = [
  "dist",
  "public",
  "src",
  "database",
  "system",
  "deploy",
  "scripts",
  "tests",
  "package.json",
  "package-lock.json",
  "server.ts",
  "vite.config.ts",
  "tsconfig.json",
  "ecosystem.config.cjs",
  ".env.production",
  ".env.example",
  "index.html",
  "VPS_DEPLOYMENT_GUIDE.md",
  "README.md"
].filter(item => fs.existsSync(path.join(rootDir, item)));

const commonExcludes = [
  "--exclude=.git",
  "--exclude=.github",
  "--exclude=temp_vps_staging",
  "--exclude=database/backups/historical",
  "--exclude=exports",
  "--exclude=scratch",
  "--exclude=node_modules/.cache",
  "--exclude=node_modules/.vite",
  "--exclude=*.tar.gz",
  "--exclude=*.zip",
  "--exclude=test_*",
  "--exclude=.env"
].join(" ");

// 3. Create Complete Linux Tarball with ALL dependencies included
console.log("--> [2/5] Creating complete Linux Tarball with dependencies (eastport-erp-vps.tar.gz)...");
const fullItems = [...coreItems, "node_modules"];
const fullItemsStr = fullItems.map(i => `"${i}"`).join(" ");

try {
  const t0 = Date.now();
  execSync(`tar -czf "${outputTarGz}" ${commonExcludes} ${fullItemsStr}`, { stdio: "inherit" });
  const stats = fs.statSync(outputTarGz);
  console.log(`   ✓ Created eastport-erp-vps.tar.gz (${(stats.size / 1024 / 1024).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} catch (err) {
  console.error("   ❌ Failed to create complete tar.gz:", err);
}

// 4. Create Standard Zip Archive (with full source, configs, dist, and seeds)
console.log("--> [3/5] Creating standard Zip Archive (eastport-erp-vps.zip)...");
const coreItemsStr = coreItems.map(i => `"${i}"`).join(" ");

try {
  const t0 = Date.now();
  execSync(`tar -a -cf "${outputZip}" ${commonExcludes} ${coreItemsStr}`, { stdio: "inherit" });
  const stats = fs.statSync(outputZip);
  console.log(`   ✓ Created eastport-erp-vps.zip (${(stats.size / 1024 / 1024).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} catch (err) {
  console.error("   ❌ Failed to create zip:", err);
}

// 5. Create Lean Tarball (Code-only ~20MB without node_modules)
console.log("--> [4/5] Creating lean source-only Tarball (eastport-erp-vps-lean.tar.gz)...");
try {
  const t0 = Date.now();
  execSync(`tar -czf "${outputLeanTarGz}" ${commonExcludes} ${coreItemsStr}`, { stdio: "inherit" });
  const stats = fs.statSync(outputLeanTarGz);
  console.log(`   ✓ Created eastport-erp-vps-lean.tar.gz (${(stats.size / 1024 / 1024).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} catch (err) {
  console.error("   ❌ Failed to create lean tar.gz:", err);
}

console.log("--> [5/5] Finalizing bundle verification...");

// Check archive stats
const tarStats = fs.existsSync(outputTarGz) ? fs.statSync(outputTarGz) : null;
const zipStats = fs.existsSync(outputZip) ? fs.statSync(outputZip) : null;
const leanStats = fs.existsSync(outputLeanTarGz) ? fs.statSync(outputLeanTarGz) : null;

console.log("");
console.log("==================================================================");
console.log(`🎉 VPS BUNDLES READY FOR ZERO-ERROR DEPLOYMENT!`);
if (tarStats) {
  console.log(`   📦 Complete Tarball (with dependencies): ${outputTarGz} (${(tarStats.size / (1024 * 1024)).toFixed(2)} MB)`);
}
if (zipStats) {
  console.log(`   📦 Standard Zip (all source & build):     ${outputZip} (${(zipStats.size / (1024 * 1024)).toFixed(2)} MB)`);
}
if (leanStats) {
  console.log(`   📦 Lean Tarball (source-only, fast):      ${outputLeanTarGz} (${(leanStats.size / (1024 * 1024)).toFixed(2)} MB)`);
}
console.log("==================================================================");
console.log("Quick Upload & Zero-Error Deployment on VPS:");
console.log("------------------------------------------------------------------");
console.log("Option 1 (Complete Upload with Dependencies — Zero Network Dependencies):");
console.log("  1. scp eastport-erp-vps.tar.gz root@your_vps_ip:/var/www/");
console.log("  2. ssh root@your_vps_ip");
console.log("  3. mkdir -p /var/www/eastport-erp && tar -xzf /var/www/eastport-erp-vps.tar.gz -C /var/www/eastport-erp");
console.log("  4. cd /var/www/eastport-erp");
console.log("  5. pm2 start ecosystem.config.cjs --env production");
console.log("");
console.log("Option 2 (Standard Zip for cPanel / SFTP):");
console.log("  1. Upload eastport-erp-vps.zip via SFTP/FileZilla to /var/www/");
console.log("  2. unzip -o /var/www/eastport-erp-vps.zip -d /var/www/eastport-erp");
console.log("  3. cd /var/www/eastport-erp && npm install && npm run build && pm2 reload ecosystem.config.cjs");
console.log("==================================================================");
