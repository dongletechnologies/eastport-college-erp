import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

describe('VPS PostgreSQL & Audit Log Schema Reconciliation', () => {
  it('Fix 1: src/db/vpsPostgres.ts loads dotenv before any initialization', () => {
    const code = fs.readFileSync(path.join(rootDir, 'src/db/vpsPostgres.ts'), 'utf8');
    const firstLine = code.split('\n')[0].trim();
    assert.strictEqual(firstLine, "import 'dotenv/config';", "Line 1 must be import 'dotenv/config';");
  });

  it('Fix 2: system_audit_logs table definition matches production schema', () => {
    const code = fs.readFileSync(path.join(rootDir, 'src/db/vpsPostgres.ts'), 'utf8');
    const auditTableMatch = code.match(/CREATE TABLE IF NOT EXISTS system_audit_logs\s*\(([\s\S]*?)\);/);
    assert.ok(auditTableMatch, 'system_audit_logs table must exist in vpsPostgres.ts');
    
    const tableBody = auditTableMatch[1];
    assert.match(tableBody, /id VARCHAR\(64\) PRIMARY KEY/);
    assert.match(tableBody, /timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP/);
    assert.match(tableBody, /user_name VARCHAR\(255\) NOT NULL/);
    assert.match(tableBody, /user_role VARCHAR\(100\) NOT NULL/);
    assert.match(tableBody, /action TEXT NOT NULL/);
    assert.match(tableBody, /module VARCHAR\(100\) NOT NULL/);
    assert.match(tableBody, /details JSONB/);
    assert.match(tableBody, /ip_address VARCHAR\(50\) DEFAULT '127\.0\.0\.1'/);

    // Verify it does not use incompatible columns
    assert.doesNotMatch(tableBody, /\bcreated_at\b/);
    assert.doesNotMatch(tableBody, /\brole\s+VARCHAR/);
  });

  it('Fix 3: audit indexes include both idx_audit_timestamp and idx_audit_module', () => {
    const code = fs.readFileSync(path.join(rootDir, 'src/db/vpsPostgres.ts'), 'utf8');
    assert.match(code, /CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON system_audit_logs\s*\(timestamp DESC\);/);
    assert.match(code, /CREATE INDEX IF NOT EXISTS idx_audit_module ON system_audit_logs\s*\(module\);/);
  });

  it('Fix 4: logVpsAudit query and parameter mapping use exact column order and JSONB formatting', () => {
    const code = fs.readFileSync(path.join(rootDir, 'src/db/vpsPostgres.ts'), 'utf8');
    assert.match(code, /INSERT INTO system_audit_logs\s*\(\s*id,\s*action,\s*user_name,\s*user_role,\s*details,\s*module,\s*ip_address,\s*timestamp\s*\)\s*VALUES\s*\(\$1,\s*\$2,\s*\$3,\s*\$4,\s*\$5::jsonb,\s*\$6,\s*\$7,\s*NOW\(\)\)/);
    
    // Check parameters in order
    assert.match(code, /log\.id[\s\S]*?log\.action[\s\S]*?log\.user[\s\S]*?log\.role\s*\|\|\s*'Admin'[\s\S]*?JSON\.stringify\(log\.details\)[\s\S]*?log\.module\s*\|\|\s*'System'[\s\S]*?log\.ipAddress\s*\|\|\s*'127\.0\.0\.1'/);
  });

  it('Fix 5: src/db/schema.sql matches the production audit schema', () => {
    const code = fs.readFileSync(path.join(rootDir, 'src/db/schema.sql'), 'utf8');
    assert.match(code, /CREATE TABLE IF NOT EXISTS system_audit_logs \(\s*id VARCHAR\(64\) PRIMARY KEY/);
    assert.match(code, /timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP/);
    assert.match(code, /user_name VARCHAR\(255\) NOT NULL/);
    assert.match(code, /user_role VARCHAR\(100\) NOT NULL/);
    assert.match(code, /action TEXT NOT NULL/);
    assert.match(code, /module VARCHAR\(100\) NOT NULL/);
    assert.match(code, /details JSONB/);
    assert.match(code, /CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON system_audit_logs \(timestamp DESC\);/);
    assert.match(code, /CREATE INDEX IF NOT EXISTS idx_audit_module ON system_audit_logs \(module\);/);
  });
});
