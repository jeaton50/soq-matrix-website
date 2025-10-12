const fs = require('fs');

// Read the consultants.js file as text
const fileContent = fs.readFileSync('./src/data/consultants.js', 'utf8');

// Extract the JSON array using regex
const match = fileContent.match(/const consultantData = (\[[\s\S]*?\]);/);
if (!match) {
  console.error('Could not find consultantData in file');
  process.exit(1);
}

// Parse the JSON
const consultantData = eval(match[1]);

let sql = '-- Import consultants data\n\n';

consultantData.forEach(consultant => {
  const firm = consultant.firm.replace(/'/g, "''");
  const contact = consultant.contact.replace(/'/g, "''");
  const email = consultant.email;
  const phone = consultant.phone ? `'${consultant.phone}'` : 'NULL';
  const service = consultant.service.replace(/'/g, "''");
  
  // Handle empty regions array
  let regionsArray;
  if (consultant.regions && consultant.regions.length > 0) {
    const regions = consultant.regions.map(r => `'${r.replace(/'/g, "''")}'`).join(', ');
    regionsArray = `ARRAY[${regions}]`;
  } else {
    regionsArray = `ARRAY[]::text[]`; // Cast empty array to text array
  }
  
  sql += `INSERT INTO consultants (firm, contact, email, phone, service, regions, is_custom) VALUES ('${firm}', '${contact}', '${email}', ${phone}, '${service}', ${regionsArray}, false);\n`;
});

fs.writeFileSync('import-consultants.sql', sql);
console.log(`✅ Generated import-consultants.sql with ${consultantData.length} consultants`);
console.log('📁 Now:');
console.log('  1. Open import-consultants.sql');
console.log('  2. Copy all contents');
console.log('  3. Paste in Supabase SQL Editor');
console.log('  4. Click Run');