const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const VPS_HOST = '85.155.113.104';
const VPS_USER = 'root';
const VPS_APP_DIR = '/var/www/eastport-erp';

console.log('=== High-Speed Zero-Downtime Deployment ===');

// 1. Check dist directory
if (!fs.existsSync('dist') || !fs.existsSync('dist/server.cjs')) {
  console.log('Building project locally...');
  execSync('npm run build', { stdio: 'inherit' });
} else {
  console.log('✓ Found existing pre-built dist/ bundle.');
}

// 2. Package dist into archive
console.log('Packaging dist/ into dist.tar.gz...');
execSync('tar -czf dist.tar.gz dist', { stdio: 'inherit' });

// 3. Upload archive to VPS
console.log(`Uploading dist.tar.gz to VPS (${VPS_HOST})...`);
execSync(`scp -o BatchMode=yes -o StrictHostKeyChecking=no dist.tar.gz ${VPS_USER}@${VPS_HOST}:/tmp/dist.tar.gz`, { stdio: 'inherit' });

// 4. Extract on VPS and zero-downtime PM2 reload
console.log('Unpacking on VPS and reloading PM2 worker...');
const remoteCommands = [
  `cd ${VPS_APP_DIR}`,
  `tar -xzf /tmp/dist.tar.gz -C ${VPS_APP_DIR}/`,
  `rm -f /tmp/dist.tar.gz`,
  `pm2 reload eastport-erp`,
  `curl -s -o /dev/null -w "Live Endpoint Response: %{http_code}\\n" https://eastportinternationalcollege.ac.ke/api/health`
].join(' && ');

execSync(`ssh -o BatchMode=yes -o StrictHostKeyChecking=no ${VPS_USER}@${VPS_HOST} "${remoteCommands}"`, { stdio: 'inherit' });

// 5. Clean local archive
if (fs.existsSync('dist.tar.gz')) {
  fs.unlinkSync('dist.tar.gz');
}

console.log('\n✓ Deployment completed in seconds with ZERO VPS build load and ZERO downtime!');
