const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 4000; // Railway uses dynamic ports

// Path to your JSON file
const DATA_FILE = './consultants.json';

// CORS configuration - allow your Netlify domain
app.use(cors({
  origin: [
    'https://soq-matrix-website.netlify.app',
    'http://localhost:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Helper to read consultants
function readConsultants() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE);
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error reading consultants:', error);
    return [];
  }
}

// Helper to write consultants
function writeConsultants(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing consultants:', error);
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Add /api prefix to match frontend calls
app.get('/api/consultants', (req, res) => {
  try {
    const consultants = readConsultants();
    res.json(consultants);
  } catch (err) {
    console.error('Error fetching consultants:', err);
    res.status(500).json({ error: 'Failed to load consultants.' });
  }
});

app.post('/api/consultants', (req, res) => {
  try {
    const consultants = readConsultants();
    const newConsultant = req.body;
    newConsultant.id = (consultants.length > 0 ? Math.max(...consultants.map(c => c.id)) + 1 : 1);
    consultants.push(newConsultant);
    writeConsultants(consultants);
    res.json(newConsultant);
  } catch (err) {
    console.error('Error adding consultant:', err);
    res.status(500).json({ error: 'Failed to add consultant.' });
  }
});

app.put('/api/consultants/:id', (req, res) => {
  try {
    const consultants = readConsultants();
    const id = parseInt(req.params.id, 10);
    const idx = consultants.findIndex(c => c.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Consultant not found.' });
    consultants[idx] = { ...consultants[idx], ...req.body, id };
    writeConsultants(consultants);
    res.json(consultants[idx]);
  } catch (err) {
    console.error('Error updating consultant:', err);
    res.status(500).json({ error: 'Failed to update consultant.' });
  }
});

app.delete('/api/consultants/:id', (req, res) => {
  try {
    let consultants = readConsultants();
    const id = parseInt(req.params.id, 10);
    consultants = consultants.filter(c => c.id !== id);
    writeConsultants(consultants);
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting consultant:', err);
    res.status(500).json({ error: 'Failed to delete consultant.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Consultants API running on port ${PORT}`);
  console.log(`🔗 Environment: ${process.env.NODE_ENV || 'development'}`);
});