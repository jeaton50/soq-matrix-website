const fs = require('fs');
const path = require('path');

// Read the generated JSON file
const jsonPath = path.join(__dirname, 'public', 'data', 'consultants.json');
if (!fs.existsSync(jsonPath)) {
  console.error('❌ consultants.json not found. Run convert-excel.js first.');
  process.exit(1);
}

const consultantData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
console.log(`📊 Found ${consultantData.length} consultants in JSON file`);

// Create the data directory
const dataDir = path.join(__dirname, 'src', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Create the data file
const dataFileContent = `// Auto-generated consultant data
const consultantData = ${JSON.stringify(consultantData, null, 2)};

export default consultantData;
`;

const dataFilePath = path.join(dataDir, 'consultants.js');
fs.writeFileSync(dataFilePath, dataFileContent);

console.log('✅ Created src/data/consultants.js');
console.log(`📈 File contains ${consultantData.length} consultants`);
console.log('📝 Now update your SOQWebsite.js component and run npm run build');