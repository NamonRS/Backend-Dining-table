const http = require('http');
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'bookings.json');
if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '[]');

const server = http.createServer((req, res) => {
  // Enable CORS for VS Code Live Server & cross-origin requests
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }

  if (req.method === 'GET' && req.url === '/styles.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    return fs.createReadStream(path.join(__dirname, 'styles.css')).pipe(res);
  }

  if (req.method === 'GET' && req.url === '/latest') {
    const list = JSON.parse(fs.readFileSync(FILE, 'utf8') || '[]');
    const latest = list.length > 0 ? list[list.length - 1] : null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ booking: latest }));
  }

  if (req.method === 'GET' && req.url === '/bookings') {
    const list = JSON.parse(fs.readFileSync(FILE, 'utf8') || '[]');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ bookings: list }));
  }

  if (req.method === 'POST' && req.url === '/cancel') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { reqId } = JSON.parse(body || '{}');
        if (!reqId) throw new Error('Request ID is required for cancellation.');
        let list = JSON.parse(fs.readFileSync(FILE, 'utf8') || '[]');
        const initialLength = list.length;
        list = list.filter(b => b.reqId !== reqId);
        if (list.length === initialLength) {
          throw new Error(`Booking ${reqId} not found.`);
        }
        fs.writeFileSync(FILE, JSON.stringify(list, null, 2));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: `Booking ${reqId} canceled successfully.` }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/book') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { 
          name, phone, date, day, 
          hallWidth, hallLength, 
          tables, chairs, 
          tableType, shapeFilter, layoutStyle, floorLevel, tableStates 
        } = JSON.parse(body || '{}');

        // Validation
        if (!name || name.trim().length < 2) {
          throw new Error('Customer name must be at least 2 characters long.');
        }
        if (!phone || !/^\d{10}$/.test(phone.trim())) {
          throw new Error('Invalid phone number: Phone must be exactly 10 digits (digits only, e.g. 9876543210).');
        }
        if (!date) {
          throw new Error('Event date is required.');
        }

        // Validate that registration date cannot be in the past
        const todayStr = new Date().toISOString().split('T')[0];
        if (date < todayStr) {
          throw new Error(`Registration date error: Cannot register for a past date (${date}). Please select today (${todayStr}) or a future date.`);
        }

        if (!day) throw new Error('Event day is required.');

        const width = parseFloat(hallWidth);
        const length = parseFloat(hallLength);
        if (isNaN(width) || isNaN(length) || width <= 0 || length <= 0) throw new Error('Hall dimensions must be positive numbers.');

        const numTables = parseInt(tables, 10);
        const numChairs = parseInt(chairs, 10);
        if (isNaN(numTables) || numTables < 1) throw new Error('No. of tables must be at least 1.');
        if (isNaN(numChairs) || numChairs < 1) throw new Error('Chairs per table must be at least 1.');

        // Generate automatic Request ID
        const list = JSON.parse(fs.readFileSync(FILE, 'utf8') || '[]');
        const reqId = 'REQ-' + (1000 + list.length + 1);

        // Save entry to bookings.json
        const booking = {
          reqId,
          id: Date.now(),
          name: name.trim(),
          phone,
          date,
          day,
          hallDimension: `${width}m × ${length}m`,
          hallWidth: width,
          hallLength: length,
          tables: numTables,
          chairs: numChairs,
          tableType: tableType || 'auto',
          shapeFilter: shapeFilter || 'mixed',
          layoutStyle: layoutStyle || 'standard',
          floorLevel: floorLevel || 'Floor 1',
          tableStates: tableStates || null
        };

        list.push(booking);
        fs.writeFileSync(FILE, JSON.stringify(list, null, 2));

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, booking }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

const PORT = 3000;

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is already in use by another instance. Server running at http://localhost:${PORT}`);
    process.exit(0);
  } else {
    console.error('Server error:', err);
  }
});

server.listen(PORT, () => console.log(`Exp 2 Server running at http://localhost:${PORT}`));
