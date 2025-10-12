import consultantData from './src/data/consultants.js';
import fs from 'fs';

let sql = '-- Import consultants data\n\n';

consultantData.forEach(consultant => {
  const firm = consultant.firm.replace(/'/g, "''");
  const contact = consultant.contact.replace(/'/g, "''");
  const email = consultant.email;
  const phone = consultant.phone ? `'${consultant.phone}'` : 'NULL';
  const service = consultant.service.replace(/'/g, "''");
  const regions = consultant.regions.map(r => `'${r.replace(/'/g, "''")}'`).join(', ');
  
  sql += `INSERT INTO consultants (firm, contact, email, phone, service, regions, is_custom) VALUES ('${firm}', '${contact}', '${email}', ${phone}, '${service}', ARRAY[${regions}], false);\n`;
});

fs.writeFileSync('import-consultants.sql', sql);
console.log('✅ Generated import-consultants.sql');
console.log('📁 Copy this file and run it in Supabase SQL Editor');