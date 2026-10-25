/**
 * Eastport International Training College
 * High-Speed Native VPS Deployment Packager
 * 
 * Uses Windows native bsdtar to package all production code, pre-built assets,
 * database seeds, and deployment scripts into:
 *   - eastport-erp-vps.tar.gz (Native Linux format, fastest for Ubuntu VPS)
 *   - eastport-erp-vps.zip    (Standard Zip archive for cPanel / Windows / Mac)
 */

import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const rootDir = process.cwd();
const stagingDir = path.join(rootDir, "temp_vps_staging");
const outputTarGz = path.join(rootDir, "eastport-erp-vps.tar.gz");
const outputZip = path.join(rootDir, "eastport-erp-vps.zip");

console.log("==================================================================");
console.log("📦 Eastport College ERP - Packaging Production Bundle for VPS    ");
console.log("==================================================================");

// 1. Clean previous staging or archives
if (fs.existsSync(stagingDir)) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
if (fs.existsSync(outputTarGz)) fs.unlinkSync(outputTarGz);
if (fs.existsSync(outputZip)) fs.unlinkSync(outputZip);

fs.mkdirSync(stagingDir, { recursive: true });

// Folders to include
const includeDirs = [
  "dist",
  "public",
  "src",
  "database",
  "system",
  "deploy",
  "scripts"
];

// Root files to include
const includeFiles = [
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
  "README.md",
  "database.sqlite"
];

console.log("--> [1/4] Copying essential project directories to staging...");
for (const dir of includeDirs) {
  const src = path.join(rootDir, dir);
  const dest = path.join(stagingDir, dir);
  if (fs.existsSync(src)) {
    if (dir === "database") {
      fs.mkdirSync(dest, { recursive: true });
      for (const item of fs.readdirSync(src)) {
        const itemSrc = path.join(src, item);
        const itemDest = path.join(dest, item);
        if (item === "backups") {
          // Include only database-latest.* snapshot, skip older historical dumps
          fs.mkdirSync(itemDest, { recursive: true });
          const latestSql = path.join(itemSrc, "database-latest.sql");
          const latestJson = path.join(itemSrc, "database-latest.json");
          if (fs.existsSync(latestSql)) fs.copyFileSync(latestSql, path.join(itemDest, "database-latest.sql"));
          if (fs.existsSync(latestJson)) fs.copyFileSync(latestJson, path.join(itemDest, "database-latest.json"));
        } else {
          fs.cpSync(itemSrc, itemDest, { recursive: true });
        }
      }
      console.log(`   ✓ Copied directory: ${dir} (optimized, skipping historical dumps)`);
    } else {
      fs.cpSync(src, dest, { recursive: true });
      console.log(`   ✓ Copied directory: ${dir}`);
    }
  }
}

console.log("--> [2/4] Copying root configuration and deployment files...");
for (const file of includeFiles) {
  const src = path.join(rootDir, file);
  const dest = path.join(stagingDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`   ✓ Copied file: ${file}`);
  }
}

// Ensure .env exists in staging as .env.production copy so server boots out-of-the-box
const envProdSrc = path.join(rootDir, ".env.production");
const envDest = path.join(stagingDir, ".env");
if (fs.existsSync(envProdSrc)) {
  fs.copyFileSync(envProdSrc, envDest);
  console.log("   ✓ Generated default .env from .env.production");
}

console.log("--> [3/4] Creating ultra-compressed Linux Tarball (eastport-erp-vps.tar.gz)...");
try {
  execSync(`tar -czf "${outputTarGz}" -C "${stagingDir}" .`, { stdio: "inherit" });
  console.log("   ✓ Created eastport-erp-vps.tar.gz");
} catch (err) {
  console.error("   ❌ Failed to create tar.gz:", err);
}

console.log("--> [3b/4] Creating standard Zip Archive (eastport-erp-vps.zip)...");
try {
  execSync(`tar -a -cf "${outputZip}" -C "${stagingDir}" .`, { stdio: "inherit" });
  console.log("   ✓ Created eastport-erp-vps.zip");
} catch (err) {
  console.error("   ❌ Failed to create zip:", err);
}

console.log("--> [4/4] Cleaning temporary staging directory...");
fs.rmSync(stagingDir, { recursive: true, force: true });

// Check archive stats
const tarStats = fs.existsSync(outputTarGz) ? fs.statSync(outputTarGz) : null;
const zipStats = fs.existsSync(outputZip) ? fs.statSync(outputZip) : null;

console.log("");
console.log("==================================================================");
console.log(`🎉 VPS BUNDLES READY FOR UPLOAD!`);
if (tarStats) {
  console.log(`   📦 Linux Tarball: ${outputTarGz} (${(tarStats.size / (1024 * 1024)).toFixed(2)} MB) [RECOMMENDED FOR UBUNTU VPS]`);
}
if (zipStats) {
  console.log(`   📦 Standard Zip:  ${outputZip} (${(zipStats.size / (1024 * 1024)).toFixed(2)} MB)`);
}
console.log("==================================================================");
console.log("Quick Upload & Setup on your VPS:");
console.log("------------------------------------------------------------------");
console.log("Option A (Fastest via Tarball):");
console.log("  1. scp eastport-erp-vps.tar.gz root@your_vps_ip:/var/www/");
console.log("  2. ssh root@your_vps_ip");
console.log("  3. mkdir -p /var/www/eastport-erp && tar -xzf /var/www/eastport-erp-vps.tar.gz -C /var/www/eastport-erp");
console.log("  4. cd /var/www/eastport-erp && bash deploy/setup-vps.sh");
console.log("");
console.log("Option B (Standard Zip):");
console.log("  1. Upload eastport-erp-vps.zip via SFTP/FileZilla to /var/www/");
console.log("  2. unzip -o /var/www/eastport-erp-vps.zip -d /var/www/eastport-erp");
console.log("  3. cd /var/www/eastport-erp && bash deploy/setup-vps.sh");
console.log("==================================================================");
