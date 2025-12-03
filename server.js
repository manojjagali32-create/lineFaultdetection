// server.js
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
app.use(express.json()); // parse application/json

// Serve frontend files from 'public' folder (if you put html/css/js there)
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on('connection', function connection(ws) {
  console.log('Frontend connected via WebSocket');
  ws.send(JSON.stringify({ type: 'info', msg: 'Connected to server' }));
});

// Helper: broadcast to all clients
function broadcast(dataObj) {
  const s = JSON.stringify(dataObj);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(s);
    }
  });
}

// POST endpoint for ESP32 to call
// Expects JSON: { status: "OK"|"CUT", timestamp: "...", location: { lat, lon } }
app.post('/alert', (req, res) => {
  const body = req.body;
  console.log('Received alert:', body);

  // Basic validation
  if (!body || !body.status) {
    return res.status(400).json({ error: 'Missing status' });
  }

  // Augment with server time and client IP
  const event = {
    deviceIp: req.ip,
    status: body.status,
    timestamp: body.timestamp || new Date().toISOString(),
    location: body.location || null
  };

  // Broadcast to frontend
  broadcast({ type: 'wire_event', data: event });

  return res.json({ ok: true });
});

// Optional: endpoint to get last known state or static device location
let lastEvent = null;
app.post('/alert', (req, res) => {
  lastEvent = req.body;
  broadcast({ type: 'wire_event', data: lastEvent });
  res.json({ok:true});
});

// Simple endpoint to check server
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});
