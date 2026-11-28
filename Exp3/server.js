const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Path to Exp 2 bookings.json (Read-Only Baseline Source)
// Path to Exp 3 bookings.json (Where all altered / modified records are stored)
const EXP2_FILE = path.resolve(__dirname, '../Exp2/bookings.json');
const EXP3_FILE = path.join(__dirname, 'bookings.json');

// Ensure Exp 3 bookings.json exists
if (!fs.existsSync(EXP3_FILE)) {
  fs.writeFileSync(EXP3_FILE, '[]', 'utf8');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Helper: Read baseline JSON from Exp 2 file (READ-ONLY - NEVER MODIFIED BY EXP 3)
function readExp2Bookings() {
  try {
    if (!fs.existsSync(EXP2_FILE)) {
      return [];
    }
    const content = fs.readFileSync(EXP2_FILE, 'utf8').trim();
    if (!content) return [];
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading Exp 2 bookings.json:', err);
    return [];
  }
}

// Helper: Read altered / modified bookings from Exp 3 file
function readExp3Bookings() {
  try {
    if (!fs.existsSync(EXP3_FILE)) {
      fs.writeFileSync(EXP3_FILE, '[]', 'utf8');
      return [];
    }
    const content = fs.readFileSync(EXP3_FILE, 'utf8').trim();
    if (!content) return [];
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading Exp 3 bookings.json:', err);
    return [];
  }
}

// Helper: Write updated bookings ONLY into Exp 3 bookings.json (Exp 2 is NEVER touched!)
function writeExp3Bookings(data) {
  try {
    const safeData = Array.isArray(data) ? data : [];
    fs.writeFileSync(EXP3_FILE, JSON.stringify(safeData, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing to Exp 3 bookings.json:', err);
    return false;
  }
}

// Helper: Validation
function validateBookingData(body, isUpdate = true) {
  const { name, phone, date, day, hallWidth, hallLength, tables, chairs } = body;

  if (name !== undefined) {
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new Error('Customer name must be at least 2 characters long.');
    }
  } else if (!isUpdate) {
    throw new Error('Customer name is required.');
  }

  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      throw new Error('Invalid phone number: Phone must be exactly 10 digits (digits only, e.g. 9876543210).');
    }
  } else if (!isUpdate) {
    throw new Error('Phone number is required.');
  }

  if (date !== undefined) {
    if (!date) throw new Error('Event date is required.');
    const todayStr = new Date().toISOString().split('T')[0];
    if (date < todayStr) {
      throw new Error(`Registration date error: Cannot set a past date (${date}). Select today (${todayStr}) or a future date.`);
    }
  } else if (!isUpdate) {
    throw new Error('Event date is required.');
  }

  if (hallWidth !== undefined) {
    const w = parseFloat(hallWidth);
    if (isNaN(w) || w <= 0) throw new Error('Hall width must be a positive number.');
  }

  if (hallLength !== undefined) {
    const l = parseFloat(hallLength);
    if (isNaN(l) || l <= 0) throw new Error('Hall length must be a positive number.');
  }

  if (tables !== undefined) {
    const t = parseInt(tables, 10);
    if (isNaN(t) || t < 1) throw new Error('Number of tables must be at least 1.');
  }

  if (chairs !== undefined) {
    const c = parseInt(chairs, 10);
    if (isNaN(c) || c < 1) throw new Error('Chairs per table must be at least 1.');
  }
}

// ==========================================
// ROUTES: STATIC & INFORMATIONAL
// ==========================================

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Explicit route to serve Exp 3 JSON file
app.get('/api/exp3-json', (req, res) => {
  res.sendFile(EXP3_FILE);
});

// Server status & experiment info
app.get('/api/status', (req, res) => {
  const exp2List = readExp2Bookings();
  const exp3List = readExp3Bookings();
  res.json({
    experiment: 'Exp 3: Dining Hall Reservation Studio (Altered / Modified Bookings in Exp 3 JSON)',
    server: 'Express.js',
    status: 'online',
    port: PORT,
    sourceBaseline: 'Exp2/bookings.json (Read-Only Baseline)',
    alteredStorage: 'Exp3/bookings.json (Altered Bookings Saved Here)',
    totalExp2Bookings: exp2List.length,
    totalExp3AlteredBookings: exp3List.length,
    features: [
      'Uses Exp 2 JSON as source baseline without modifying Exp 2',
      'All modified, altered, and edited bookings are stored and shown in Exp 3 JSON file (Exp3/bookings.json)',
      'Exp 2 remains pristine and untouched',
      'Full 5-point alteration capabilities (Phone, Name, Schedule, Dimensions, Seating)'
    ]
  });
});

// ==========================================
// ROUTES: READ (GET)
// ==========================================

// GET bookings - In Exp 3, returns the altered/modified bookings from Exp3/bookings.json
// If ?all=true is passed, returns all Exp 2 bookings merged with any Exp 3 alterations
app.get(['/bookings', '/api/bookings'], (req, res) => {
  const exp3List = readExp3Bookings();

  if (req.query.all === 'true') {
    const exp2List = readExp2Bookings();
    // Merge: if altered in Exp 3, provide altered copy, otherwise Exp 2 original
    const combined = exp2List.map(b => {
      const altered = exp3List.find(a => a.reqId === b.reqId);
      return altered || { ...b, isAltered: false };
    });
    return res.json({ success: true, count: combined.length, bookings: combined });
  }

  // Returns ONLY altered bookings saved in Exp 3 bookings.json
  res.json({ success: true, count: exp3List.length, bookings: exp3List });
});

// GET all Exp 2 source bookings for the selector dropdown
app.get('/api/exp2-bookings', (req, res) => {
  const exp2List = readExp2Bookings();
  const exp3List = readExp3Bookings();

  const formatted = exp2List.map(b => {
    const altered = exp3List.find(a => a.reqId === b.reqId);
    return {
      ...b,
      isAltered: !!altered,
      hasExp3AlteredCopy: !!altered
    };
  });

  res.json({ success: true, count: formatted.length, bookings: formatted });
});

// GET latest booking - returns latest altered booking in Exp 3
app.get(['/latest', '/api/latest'], (req, res) => {
  const exp3List = readExp3Bookings();
  const latest = exp3List.length > 0 ? exp3List[exp3List.length - 1] : null;
  res.json({ success: true, booking: latest });
});

// GET single booking by reqId
// Looks up in Exp 3 (altered) first; if not yet altered, looks up in Exp 2 (original)
app.get(['/bookings/:reqId', '/api/bookings/:reqId'], (req, res) => {
  const { reqId } = req.params;
  const exp3List = readExp3Bookings();
  const foundInExp3 = exp3List.find(b => b.reqId === reqId);

  if (foundInExp3) {
    return res.json({
      success: true,
      booking: foundInExp3,
      source: 'Exp3/bookings.json (Altered)',
      isAltered: true
    });
  }

  const exp2List = readExp2Bookings();
  const foundInExp2 = exp2List.find(b => b.reqId === reqId);

  if (foundInExp2) {
    return res.json({
      success: true,
      booking: foundInExp2,
      source: 'Exp2/bookings.json (Read-Only Original)',
      isAltered: false
    });
  }

  res.status(404).json({ success: false, error: `Booking ${reqId} not found in Exp 3 or Exp 2.` });
});

// ==========================================
// ROUTES: CREATE (POST) - DISABLED IN EXP 3
// ==========================================

// Exp 3 does not create new bookings from scratch; it modifies/alters existing ones from Exp 2
app.post(['/book', '/api/bookings'], (req, res) => {
  res.status(400).json({
    success: false,
    error: 'Creating new reservations is disabled in Exp 3. Exp 3 selects existing reservations from Exp 2 and saves altered/modified versions into Exp3/bookings.json.'
  });
});

// ==========================================
// ROUTES: UPDATE (PUT) - General Update (Saves to Exp 3 JSON)
// ==========================================

app.put(['/update/:reqId', '/api/bookings/:reqId'], (req, res) => {
  try {
    const { reqId } = req.params;
    const exp3List = readExp3Bookings();
    const exp2List = readExp2Bookings();

    // Check if record is already in Exp 3; if not, pull from Exp 2
    let targetBooking = exp3List.find(b => b.reqId === reqId);
    let isExistingInExp3 = !!targetBooking;

    if (!targetBooking) {
      const exp2Original = exp2List.find(b => b.reqId === reqId);
      if (!exp2Original) {
        return res.status(404).json({ success: false, error: `Booking ${reqId} not found in Exp 2 or Exp 3.` });
      }
      // Clone original from Exp 2
      targetBooking = JSON.parse(JSON.stringify(exp2Original));
    } else {
      // Clone existing Exp 3 booking
      targetBooking = JSON.parse(JSON.stringify(targetBooking));
    }

    validateBookingData(req.body, true);

    const b = targetBooking;
    const {
      name, phone, date, day,
      hallWidth, hallLength,
      tables, chairs,
      tableType, shapeFilter, layoutStyle, floorLevel, tableStates, status
    } = req.body;

    const changesMade = [];

    if (phone !== undefined && String(phone).trim() !== b.phone) {
      changesMade.push(`Phone changed from ${b.phone} to ${String(phone).trim()}`);
      b.phone = String(phone).trim();
    }
    if (name !== undefined && name.trim() !== b.name) {
      changesMade.push(`Name changed from "${b.name}" to "${name.trim()}"`);
      b.name = name.trim();
    }
    if (date !== undefined && date !== b.date) {
      changesMade.push(`Date changed from ${b.date} to ${date}`);
      b.date = date;
    }
    if (day !== undefined && day !== b.day) {
      changesMade.push(`Day changed from ${b.day} to ${day}`);
      b.day = day;
    }
    if (hallWidth !== undefined) b.hallWidth = parseFloat(hallWidth);
    if (hallLength !== undefined) b.hallLength = parseFloat(hallLength);
    if (b.hallWidth && b.hallLength) b.hallDimension = `${b.hallWidth}m × ${b.hallLength}m`;
    if (tables !== undefined) b.tables = parseInt(tables, 10);
    if (chairs !== undefined) b.chairs = parseInt(chairs, 10);
    if (tableType !== undefined) b.tableType = tableType;
    if (shapeFilter !== undefined) b.shapeFilter = shapeFilter;
    if (layoutStyle !== undefined) b.layoutStyle = layoutStyle;
    if (floorLevel !== undefined) b.floorLevel = floorLevel;
    if (tableStates !== undefined) b.tableStates = tableStates;
    if (status !== undefined) b.status = status;

    if (!Array.isArray(b.alterationLog)) {
      b.alterationLog = [];
    }

    const logEntry = {
      alterationId: b.alterationLog.length + 1,
      timestamp: new Date().toISOString(),
      changes: changesMade.length > 0 ? changesMade : ['General details updated']
    };

    b.alterationLog.push(logEntry);
    b.lastAlteredAt = logEntry.timestamp;
    b.isAltered = true;
    b.updatedAt = logEntry.timestamp;

    // Save into Exp 3 list (Exp 2 is NOT touched!)
    if (isExistingInExp3) {
      const idx = exp3List.findIndex(x => x.reqId === reqId);
      exp3List[idx] = b;
    } else {
      exp3List.push(b);
    }

    writeExp3Bookings(exp3List);

    res.json({
      success: true,
      message: `Registration ${reqId} altered successfully and saved to Exp 3 bookings.json (Exp 2 remains untouched).`,
      savedIn: 'Exp3/bookings.json',
      booking: b
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Support POST /update for form submissions
app.post('/update', (req, res) => {
  const reqId = req.body.reqId;
  if (!reqId) {
    return res.status(400).json({ success: false, error: 'Request ID (reqId) is required for update.' });
  }
  req.params = { reqId };
  return app._router.handle(req, res, () => { });
});

// ==========================================
// ROUTES: ALTER (PATCH) - 5-Point Alterations (Saved into Exp 3 JSON)
// ==========================================

// PATCH /alter/:reqId - Handles 5 core changes saved to Exp3/bookings.json:
// 1. Phone number (their number)
// 2. Customer Name
// 3. Date & Day (Schedule)
// 4. Hall Dimensions (Width & Length)
// 5. Seating Plan (Tables & Chairs)
app.patch(['/alter/:reqId', '/api/bookings/:reqId/alter'], (req, res) => {
  try {
    const { reqId } = req.params;
    const exp3List = readExp3Bookings();
    const exp2List = readExp2Bookings();

    let targetBooking = exp3List.find(b => b.reqId === reqId);
    let isExistingInExp3 = !!targetBooking;

    if (!targetBooking) {
      const exp2Original = exp2List.find(b => b.reqId === reqId);
      if (!exp2Original) {
        return res.status(404).json({ success: false, error: `Registration ${reqId} not found in Exp 2 or Exp 3.` });
      }
      targetBooking = JSON.parse(JSON.stringify(exp2Original));
    } else {
      targetBooking = JSON.parse(JSON.stringify(targetBooking));
    }

    validateBookingData(req.body, true);

    const b = targetBooking;
    const changesMade = [];

    // Change 1: Alter Phone Number
    if (req.body.phone !== undefined && String(req.body.phone).trim() !== b.phone) {
      const oldPhone = b.phone;
      b.phone = String(req.body.phone).trim();
      changesMade.push(`Change 1 [Phone]: Updated phone from ${oldPhone} to ${b.phone}`);
    }

    // Change 2: Alter Customer Name
    if (req.body.name !== undefined && req.body.name.trim() !== b.name) {
      const oldName = b.name;
      b.name = req.body.name.trim();
      changesMade.push(`Change 2 [Customer Name]: Altered name from "${oldName}" to "${b.name}"`);
    }

    // Change 3: Alter Event Schedule (Date & Day)
    if ((req.body.date !== undefined && req.body.date !== b.date) || (req.body.day !== undefined && req.body.day !== b.day)) {
      const oldSchedule = `${b.day}, ${b.date}`;
      if (req.body.date) b.date = req.body.date;
      if (req.body.day) b.day = req.body.day;
      changesMade.push(`Change 3 [Schedule]: Rescheduled from (${oldSchedule}) to (${b.day}, ${b.date})`);
    }

    // Change 4: Alter Hall Dimensions (Width & Length)
    if (req.body.hallWidth !== undefined || req.body.hallLength !== undefined) {
      const oldDim = `${b.hallWidth}m × ${b.hallLength}m`;
      if (req.body.hallWidth) b.hallWidth = parseFloat(req.body.hallWidth);
      if (req.body.hallLength) b.hallLength = parseFloat(req.body.hallLength);
      b.hallDimension = `${b.hallWidth}m × ${b.hallLength}m`;
      changesMade.push(`Change 4 [Dimensions]: Altered hall space from ${oldDim} to ${b.hallDimension}`);
    }

    // Change 5: Alter Seating Capacity & Layout (Tables & Chairs)
    if (req.body.tables !== undefined || req.body.chairs !== undefined || req.body.shapeFilter !== undefined) {
      const oldSeating = `${b.tables} tables, ${b.chairs} chairs/table (${b.shapeFilter || 'mixed'})`;
      if (req.body.tables !== undefined) b.tables = parseInt(req.body.tables, 10);
      if (req.body.chairs !== undefined) b.chairs = parseInt(req.body.chairs, 10);
      if (req.body.shapeFilter !== undefined) b.shapeFilter = req.body.shapeFilter;
      if (req.body.tableStates !== undefined) b.tableStates = req.body.tableStates;
      changesMade.push(`Change 5 [Seating]: Altered capacity from [${oldSeating}] to [${b.tables} tables, ${b.chairs} chairs/table, shape: ${b.shapeFilter}]`);
    }

    if (req.body.floorLevel !== undefined) b.floorLevel = req.body.floorLevel;
    if (req.body.status !== undefined) b.status = req.body.status;

    if (changesMade.length === 0) {
      changesMade.push('Parameters re-confirmed (matching existing values).');
    }

    if (!Array.isArray(b.alterationLog)) {
      b.alterationLog = [];
    }

    const logEntry = {
      alterationId: b.alterationLog.length + 1,
      timestamp: new Date().toISOString(),
      changes: changesMade
    };

    b.alterationLog.push(logEntry);
    b.lastAlteredAt = logEntry.timestamp;
    b.isAltered = true;

    // Save into Exp 3 bookings.json (Exp 2 is NOT touched!)
    if (isExistingInExp3) {
      const idx = exp3List.findIndex(x => x.reqId === reqId);
      exp3List[idx] = b;
    } else {
      exp3List.push(b);
    }

    writeExp3Bookings(exp3List);

    res.json({
      success: true,
      message: `Successfully altered registration ${reqId}. Changes saved to Exp 3 bookings.json (Exp 2 remains untouched).`,
      savedIn: 'Exp3/bookings.json',
      changesCount: changesMade.length,
      changesMade,
      booking: b
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// POST /alter fallback for HTML forms
app.post('/alter', (req, res) => {
  const reqId = req.body.reqId;
  if (!reqId) {
    return res.status(400).json({ success: false, error: 'Request ID (reqId) is required to alter registration.' });
  }
  req.params = { reqId };
  const exp3List = readExp3Bookings();
  const exp2List = readExp2Bookings();

  let targetBooking = exp3List.find(b => b.reqId === reqId);
  let isExistingInExp3 = !!targetBooking;

  if (!targetBooking) {
    const exp2Original = exp2List.find(b => b.reqId === reqId);
    if (!exp2Original) {
      return res.status(404).json({ success: false, error: `Registration ${reqId} not found.` });
    }
    targetBooking = JSON.parse(JSON.stringify(exp2Original));
  } else {
    targetBooking = JSON.parse(JSON.stringify(targetBooking));
  }

  try {
    validateBookingData(req.body, true);
    const b = targetBooking;
    const changesMade = [];

    if (req.body.phone && String(req.body.phone).trim() !== b.phone) {
      const oldPhone = b.phone;
      b.phone = String(req.body.phone).trim();
      changesMade.push(`Change 1 [Phone]: Updated phone from ${oldPhone} to ${b.phone}`);
    }
    if (req.body.name && req.body.name.trim() !== b.name) {
      changesMade.push(`Change 2 [Customer Name]: Altered name to "${req.body.name.trim()}"`);
      b.name = req.body.name.trim();
    }
    if (req.body.date || req.body.day) {
      if (req.body.date) b.date = req.body.date;
      if (req.body.day) b.day = req.body.day;
      changesMade.push(`Change 3 [Schedule]: Rescheduled to ${b.day}, ${b.date}`);
    }
    if (req.body.hallWidth || req.body.hallLength) {
      if (req.body.hallWidth) b.hallWidth = parseFloat(req.body.hallWidth);
      if (req.body.hallLength) b.hallLength = parseFloat(req.body.hallLength);
      b.hallDimension = `${b.hallWidth}m × ${b.hallLength}m`;
      changesMade.push(`Change 4 [Dimensions]: Altered to ${b.hallDimension}`);
    }
    if (req.body.tables !== undefined || req.body.chairs !== undefined) {
      if (req.body.tables) b.tables = parseInt(req.body.tables, 10);
      if (req.body.chairs) b.chairs = parseInt(req.body.chairs, 10);
      changesMade.push(`Change 5 [Seating]: Altered to ${b.tables} tables, ${b.chairs} chairs`);
    }

    if (!b.alterationLog) b.alterationLog = [];
    b.alterationLog.push({ timestamp: new Date().toISOString(), changes: changesMade });
    b.isAltered = true;

    if (isExistingInExp3) {
      const idx = exp3List.findIndex(x => x.reqId === reqId);
      exp3List[idx] = b;
    } else {
      exp3List.push(b);
    }

    writeExp3Bookings(exp3List);

    res.json({
      success: true,
      message: `Registration ${reqId} altered successfully and saved to Exp 3 bookings.json (Exp 2 remains untouched).`,
      savedIn: 'Exp3/bookings.json',
      changesMade,
      booking: b
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ==========================================
// ROUTES: DELETE (DELETE & POST /cancel)
// ==========================================

// DELETE /delete/:reqId - Removes the altered registration from Exp 3 bookings.json
// Note: Exp 2 baseline is untouched!
app.delete(['/delete/:reqId', '/api/bookings/:reqId'], (req, res) => {
  try {
    const { reqId } = req.params;
    let exp3List = readExp3Bookings();
    const index = exp3List.findIndex(b => b.reqId === reqId);

    if (index === -1) {
      return res.status(404).json({
        success: false,
        error: `Altered registration ${reqId} not found in Exp 3 bookings.json.`
      });
    }

    // Remove from Exp 3
    exp3List = exp3List.filter(b => b.reqId !== reqId);
    writeExp3Bookings(exp3List);

    res.json({
      success: true,
      message: `Registration ${reqId} removed from Exp 3 bookings.json (Exp 2 original remains untouched).`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /cancel for backwards compatibility
app.post(['/cancel', '/delete'], (req, res) => {
  try {
    const { reqId } = req.body || {};
    if (!reqId) {
      return res.status(400).json({ success: false, error: 'Request ID (reqId) is required to delete.' });
    }
    let exp3List = readExp3Bookings();
    const initialLen = exp3List.length;
    exp3List = exp3List.filter(b => b.reqId !== reqId);

    if (exp3List.length === initialLen) {
      return res.status(404).json({
        success: false,
        error: `Altered registration ${reqId} not found in Exp 3 bookings.json.`
      });
    }

    writeExp3Bookings(exp3List);
    res.json({
      success: true,
      message: `Registration ${reqId} removed from Exp 3 bookings.json (Exp 2 original remains untouched).`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Catch-all 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint Not Found', path: req.originalUrl });
});

// Start listening
const server = app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Exp 3 Express.js Server running at http://localhost:${PORT}`);
  console.log(`📂 Read-Only Source Baseline: ${EXP2_FILE}`);
  console.log(`💾 Altered Data Storage:      ${EXP3_FILE}`);
  console.log(`🔒 Mode: Reads Exp 2 • Saves & shows alterations in Exp 3 bookings.json`);
  console.log(`🔧 Endpoints:`);
  console.log(`   - GET    /bookings, /api/bookings (Returns altered bookings from Exp 3 JSON)`);
  console.log(`   - GET    /bookings.json           (Serves Exp3/bookings.json directly)`);
  console.log(`   - GET    /api/exp2-bookings       (Lists Exp 2 source baseline records)`);
  console.log(`   - PUT    /update/:reqId           (Updates & saves into Exp 3 JSON)`);
  console.log(`   - PATCH  /alter/:reqId            (Applies 5 changes & saves into Exp 3 JSON)`);
  console.log(`   - DELETE /delete/:reqId           (Removes from Exp 3 JSON; Exp 2 untouched)`);
  console.log(`====================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const nextPort = PORT + 1;
    console.warn(`Port ${PORT} in use, attempting fallback port ${nextPort}...`);
    app.listen(nextPort, () => {
      console.log(`🚀 Exp 3 Express.js Server running on fallback port http://localhost:${nextPort}`);
    });
  } else {
    console.error('Express server error:', err);
  }
});

module.exports = app;
