const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Read your Excel file
console.log('Reading Excel file...');
const workbook = XLSX.readFile('_SOQ Matrix  CURRENT.xlsx');
const worksheet = workbook.Sheets["ESC REGIONS (FILTERED)"];
const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

// Process data (same logic as in your React component)
console.log('Processing data...');
const headers = jsonData[2]; // Headers are in row 3 (index 2)
const consultants = [];

for (let i = 3; i < jsonData.length; i++) {
  const row = jsonData[i];
  if (row && row[0] && row[0].trim() !== '') {
    const consultant = {
      id: i,
      firm: row[0] || '',
      contact: row[1] || '',
      email: row[2] || '',
      service: row[3] || '',
      regions: []
    };
    
    // Process regions (columns 4+ based on headers)
    for (let j = 4; j < headers.length && j < row.length; j++) {
      if (row[j] && (row[j].toString().toLowerCase() === 'yes' || row[j].toString().toLowerCase() === 'x')) {
        consultant.regions.push(headers[j]);
      }
    }
    
    consultants.push(consultant);
  }
}

// Create public/data directory if it doesn't exist
const dataDir = path.join(__dirname, 'public', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Save as JSON file
const outputPath = path.join(dataDir, 'consultants.json');
fs.writeFileSync(outputPath, JSON.stringify(consultants, null, 2));

console.log(`✅ Successfully processed ${consultants.length} consultants`);
console.log(`📄 Data saved to: ${outputPath}`);
console.log('🚀 You can now run: npm run build');

// Also log some statistics
const services = new Set();
const regions = new Set();
consultants.forEach(consultant => {
  services.add(consultant.service);
  consultant.regions.forEach(region => regions.add(region));
});

console.log(`\n📊 Statistics:`);
console.log(`   • ${consultants.length} consultant firms`);
console.log(`   • ${services.size} service categories`);
console.log(`   • ${regions.size} coverage areas`);