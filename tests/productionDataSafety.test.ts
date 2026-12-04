import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();

describe('Production Zero-Data-Loss & Git Isolation Safeguards', () => {
  it('1. Runtime database JSON stores are gitignored and untracked in Git', () => {
    const gitignore = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
    assert.match(gitignore, /system\/database\/server_data_stores\.json/);
    assert.match(gitignore, /system\/database\/ncba_settings\.json/);
    assert.match(gitignore, /system\/database\/ncba_transactions\.json/);
    assert.match(gitignore, /system\/database\/otp_settings\.json/);

    const tracked = execSync('git ls-files system/database/', { encoding: 'utf8' });
    assert.doesNotMatch(tracked, /server_data_stores\.json/, 'server_data_stores.json must NOT be tracked in Git');
    assert.doesNotMatch(tracked, /ncba_settings\.json/, 'ncba_settings.json must NOT be tracked in Git');
    assert.doesNotMatch(tracked, /ncba_transactions\.json/, 'ncba_transactions.json must NOT be tracked in Git');
  });

  it('2. deploy/deploy.sh takes a pre-deploy pg_dump snapshot and preserves runtime state across git reset', () => {
    const deploySh = fs.readFileSync(path.join(rootDir, 'deploy/deploy.sh'), 'utf8');
    assert.match(deploySh, /pre_deploy_db_\$\{TIMESTAMP\}\.sql\.gz/);
    assert.match(deploySh, /RUNTIME_STASH=/);
    assert.match(deploySh, /Preserved live runtime store/);
    assert.doesNotMatch(deploySh, /^\s*npm run db:seed/m, 'deploy.sh must never execute db:seed');
    assert.doesNotMatch(deploySh, /^\s*npm run db:populate/m, 'deploy.sh must never execute db:populate');
  });

  it('3. server.ts hydrates from PostgreSQL first and blocks accidental empty/destructive pushes', () => {
    const serverTs = fs.readFileSync(path.join(rootDir, 'server.ts'), 'utf8');
    assert.match(serverTs, /Hydrated \$\{pgKeyCount\} authoritative stores directly from live PostgreSQL/);
    assert.match(serverTs, /PROTECTED_ARRAY_STORES/);
    assert.match(serverTs, /CONFIRM_PRODUCTION_PURGE/);
    assert.match(serverTs, /Blocked empty-array overwrite/);
    assert.match(serverTs, /if \(k === "consistency_audit_report"\)\s*\{\s*return;\s*\}/);
  });

  it('4. src/db.ts gates server pushes behind server hydration and never pushes during initialize()', () => {
    const dbTs = fs.readFileSync(path.join(rootDir, 'src/db.ts'), 'utf8');
    assert.match(dbTs, /public static hasHydratedFromServer = false;/);
    assert.match(dbTs, /public static markServerHydrated\(\): void/);
    assert.match(dbTs, /this\.hasHydratedFromServer \|\| options\?\.forceServerPush === true/);

    // Verify every this.save(...) inside initialize() specifies skipServerPush: true
    const initStart = dbTs.indexOf('public static initialize(): void');
    const initEnd = dbTs.indexOf('public static seedSchoolData(', initStart);
    assert.ok(initStart > 0 && initEnd > initStart, 'initialize() method bounds found');
    const initBody = dbTs.slice(initStart, initEnd);
    const saveCalls = initBody.match(/this\.save\([^)]*\)/g) || [];
    assert.ok(saveCalls.length > 0, 'Expected local cache saves inside initialize()');
    for (const call of saveCalls) {
      assert.match(call, /skipServerPush:\s*true/, `initialize() call must set skipServerPush: true -> ${call}`);
    }
  });

  it('5. App.tsx marks server hydrated on pull and runs background consistency check read-only', () => {
    const appTsx = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    assert.match(appTsx, /enforceGlobalConsistency\(\{\s*logAuditTrail:\s*false,\s*skipServerPush:\s*true\s*\}\)/);
    assert.match(appTsx, /EastportCollegeDatabase\.markServerHydrated\(\)/);
  });

  it('6. Database seeders refuse to overwrite live production data without --force-seed-production', () => {
    const seeder = fs.readFileSync(path.join(rootDir, 'scripts/seed_canonical_to_postgres.ts'), 'utf8');
    const initDb = fs.readFileSync(path.join(rootDir, 'system/database/init_db.js'), 'utf8');
    assert.match(seeder, /--force-seed-production/);
    assert.match(seeder, /PRODUCTION DATA SAFETY LOCK/);
    assert.match(initDb, /--force-seed-production/);
    assert.match(initDb, /skipping seeds\.sql/);
  });
});
