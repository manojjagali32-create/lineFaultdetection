// app.js
const statusCard = document.getElementById('statusCard');
const statusTitle = document.getElementById('statusTitle');
const statusMessage = document.getElementById('statusMessage');
const locationEl = document.getElementById('location');
const timestampEl = document.getElementById('timestamp');
const manualBtn = document.getElementById('manualSet');

let wsUrl;
if (location.protocol === 'https:') {
  wsUrl = 'wss://' + location.host;
} else {
  wsUrl = 'ws://' + location.host;
}
const ws = new WebSocket(wsUrl);

ws.addEventListener('open', () => {
  statusTitle.textContent = 'Connected';
  statusMessage.textContent = 'Waiting for events...';
});

ws.addEventListener('message', (ev) => {
  try {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'wire_event') {
      updateUI(msg.data);
    } else if (msg.type === 'info') {
      console.log('Info:', msg.msg);
    }
  } catch (e) {
    console.error('Invalid message', e);
  }
});

ws.addEventListener('close', () => {
  statusTitle.textContent = 'Disconnected';
  statusMessage.textContent = 'WebSocket closed';
});

function updateUI(data) {
  const s = data.status || 'UNKNOWN';
  const time = data.timestamp || new Date().toISOString();
  const loc = (data.location && data.location.lat && data.location.lon) ? `${data.location.lat.toFixed(6)}, ${data.location.lon.toFixed(6)}` : 'Not provided';

  timestampEl.textContent = time;
  locationEl.textContent = loc;

  if (s === 'OK') {
    statusCard.classList.remove('danger');
    statusCard.classList.add('safe');
    statusTitle.textContent = '✔️ Line Connected';
    statusMessage.textContent = 'Everything is normal.';
  } else if (s === 'CUT') {
    statusCard.classList.remove('safe');
    statusCard.classList.add('danger');
    statusTitle.textContent = '⚠️ Line Disconnected / Wire Cut';
    statusMessage.textContent = 'Immediate attention required!';
  } else {
    statusTitle.textContent = 'Unknown';
    statusMessage.textContent = JSON.stringify(data);
  }
}

// Manual location set (simple prompt)
manualBtn.addEventListener('click', () => {
  const lat = parseFloat(prompt('Enter latitude (e.g., 12.9716)'));
  const lon = parseFloat(prompt('Enter longitude (e.g., 77.5946)'));
  if (!isNaN(lat) && !isNaN(lon)) {
    // Send to backend to store or broadcast
    fetch('/set-location', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({lat, lon})
    }).then(r => r.json()).then(x => alert('Location set')).catch(e => alert('Failed'));
  } else {
    alert('Invalid coordinates');
  }
});
