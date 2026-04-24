const express = require('express');
const cors = require('cors');
const { processData } = require('./logic/processData');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('public')); // serve frontend

app.post('/bfhl', (req, res) => {
  const { data } = req.body;

  if (!data || !Array.isArray(data)) {
    return res.status(400).json({ error: 'Invalid request. "data" must be an array.' });
  }

  const result = processData(data);
  res.json(result);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));