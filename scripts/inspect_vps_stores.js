const fs = require('fs');
const path = '/var/www/eastport-erp/system/database/server_data_stores.json';
const db = JSON.parse(fs.readFileSync(path, 'utf8'));
const sizes = Object.entries(db).map(([k, v]) => ({
  key: k,
  count: Array.isArray(v) ? v.length : typeof v,
  sizeKB: (JSON.stringify(v).length / 1024).toFixed(2)
})).sort((a, b) => parseFloat(b.sizeKB) - parseFloat(a.sizeKB));
console.log('Total keys:', sizes.length);
console.log('Top keys on VPS:');
sizes.slice(0, 25).forEach(s => console.log(`${s.key}: ${s.sizeKB} KB (count: ${s.count})`));
