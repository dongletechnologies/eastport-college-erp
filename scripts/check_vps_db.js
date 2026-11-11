const fs = require('fs');
const db = JSON.parse(fs.readFileSync('/var/www/eastport-erp/system/database/server_data_stores.json', 'utf8'));
console.log('VPS students:', db.students ? db.students.length : 0);
console.log('VPS receipts:', db.fee_receipts ? db.fee_receipts.length : 0);
console.log('First student:', db.students && db.students[0] ? db.students[0].fullName : null);
console.log('Sample receipt:', db.fee_receipts && db.fee_receipts[0] ? db.fee_receipts[0].id : null);
