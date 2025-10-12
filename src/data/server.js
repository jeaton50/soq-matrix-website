const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();
const PORT = 4000;

// Path to your JSON file
const DATA_FILE = './consultants.json';

app.use(cors());
app.use(express.json());

// Helper to read consultants
function readConsultants() {
  const raw = fs.readFileSync(DATA_FILE);
  return JSON.parse(raw);
}

// Helper to write consultants
function writeConsultants(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Get all consultants
app.get('/consultants', (req, res) => {
  try {
    const consultants = readConsultants();
    res.json(consultants);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load consultants.' });
  }
});

// Add a consultant
app.post('/consultants', (req, res) => {
  try {
    const consultants = readConsultants();
    const newConsultant = req.body;
    // Assign a new unique ID
    newConsultant.id = (consultants.length > 0 ? Math.max(...consultants.map(c => c.id)) + 1 : 1);
    consultants.push(newConsultant);
    writeConsultants(consultants);
    res.json(newConsultant);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add consultant.' });
  }
});

// Update a consultant
app.put('/consultants/:id', (req, res) => {
  try {
    const consultants = readConsultants();
    const id = parseInt(req.params.id, 10);
    const idx = consultants.findIndex(c => c.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Consultant not found.' });
    consultants[idx] = { ...consultants[idx], ...req.body, id };
    writeConsultants(consultants);
    res.json(consultants[idx]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update consultant.' });
  }
});

// Delete a consultant
app.delete('/consultants/:id', (req, res) => {
  try {
    let consultants = readConsultants();
    const id = parseInt(req.params.id, 10);
    consultants = consultants.filter(c => c.id !== id);
    writeConsultants(consultants);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete consultant.' });
  }
});

app.listen(PORT, () => console.log(`Consultants API running on http://localhost:${PORT}`));
