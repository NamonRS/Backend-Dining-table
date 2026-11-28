const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const DEFAULT_PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Primary database: customers.json (Empty by default for live demo)
const CUSTOMERS_FILE = path.join(__dirname, 'customers.json');
const BOOKINGS_FILE = path.join(__dirname, 'bookings.json');

// Ensure database files exist and are initialized
function initStorage() {
  if (!fs.existsSync(CUSTOMERS_FILE)) {
    fs.writeFileSync(CUSTOMERS_FILE, '[]', 'utf8');
  }
  if (!fs.existsSync(BOOKINGS_FILE)) {
    fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf8');
  }
}
initStorage();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Helper: Read customers from JSON file
function readCustomers() {
  try {
    if (!fs.existsSync(CUSTOMERS_FILE)) {
      fs.writeFileSync(CUSTOMERS_FILE, '[]', 'utf8');
      return [];
    }
    const content = fs.readFileSync(CUSTOMERS_FILE, 'utf8').trim();
    if (!content) return [];
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading customers.json:', err);
    return [];
  }
}

// Helper: Write customers to JSON file (syncs to both customers.json and bookings.json)
function writeCustomers(data) {
  try {
    const safeData = Array.isArray(data) ? data : [];
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(safeData, null, 2), 'utf8');
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(safeData, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing to customers.json:', err);
    return false;
  }
}

// Requirement 8: Generate sequential IDs: CUST001, CUST002, CUST003...
function generateSequentialCustId(list) {
  let maxNum = 0;
  list.forEach(c => {
    const id = c.custId || c.reqId || '';
    const match = id.match(/CUST(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });
  const nextNum = maxNum + 1;
  return `CUST${String(nextNum).padStart(3, '0')}`;
}

// Validation helper
function validateCustomerData(body, isUpdate = false, existingRecord = null) {
  const { custId, username, name, phone, date, day, hallWidth, hallLength, tables, chairs } = body;

  // Requirement 6: Do not allow Customer ID or Username to be modified on update
  if (isUpdate && existingRecord) {
    if (custId !== undefined && custId !== existingRecord.custId && custId !== existingRecord.reqId) {
      throw new Error('Forbidden: Customer ID cannot be modified.');
    }
    if (username !== undefined && username.trim() !== existingRecord.username) {
      throw new Error('Forbidden: Username cannot be modified.');
    }
  }

  // Requirement 7: Username must not contain numbers
  if (!isUpdate) {
    if (!username || typeof username !== 'string' || username.trim().length === 0) {
      throw new Error('Username is required.');
    }
    const cleanUsername = username.trim();
    if (/\d/.test(cleanUsername)) {
      throw new Error('Validation Error: Username must not contain numbers.');
    }
  }

  // Name validation
  if (name !== undefined) {
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new Error('Customer name must be at least 2 characters long.');
    }
  } else if (!isUpdate) {
    throw new Error('Customer full name is required.');
  }

  // Phone validation (10 digits)
  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) {
      throw new Error('Invalid phone number: Phone must be exactly 10 digits (digits only).');
    }
  } else if (!isUpdate) {
    throw new Error('Phone number is required.');
  }

  // Date validation
  if (date !== undefined) {
    if (!date) throw new Error('Event date is required.');
  } else if (!isUpdate) {
    throw new Error('Event date is required.');
  }

  // Day validation
  if (day !== undefined) {
    if (!day || typeof day !== 'string') throw new Error('Event day is required.');
  } else if (!isUpdate) {
    throw new Error('Event day is required.');
  }

  // Dimensions & Seating validation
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
    if (isNaN(t) || t < 1) throw new Error('Tables count must be at least 1.');
  }
  if (chairs !== undefined) {
    const c = parseInt(chairs, 10);
    if (isNaN(c) || c < 1) throw new Error('Chairs per table must be at least 1.');
  }
}

// ====================================================
// ROUTES: STATIC & METADATA
// ====================================================

// Serve main React customer management application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Explicit routes to serve JSON database
app.get(['/customers.json', '/bookings.json', '/api/json'], (req, res) => {
  res.sendFile(CUSTOMERS_FILE);
});

// Requirement 9: Empty JSON database endpoint (for live demonstration setup)
app.post(['/api/reset', '/api/empty'], (req, res) => {
  writeCustomers([]);
  res.json({
    success: true,
    message: 'JSON database emptied successfully. Ready for live demonstration of 5 records.',
    count: 0
  });
});

// Server status and Lab 4 requirements checklist
app.get('/api/status', (req, res) => {
  const list = readCustomers();
  res.json({
    experiment: 'Exp 4: Customer Management System with React, State, Props & CRUD',
    status: 'online',
    port: req.socket.localPort,
    totalRecords: list.length,
    databaseFile: 'Exp4/customers.json (and Exp4/bookings.json)',
    requirementsCovered: [
      '1. Separate React JS file (CustomerManager.js) implementing State and Props',
      '2. useState(0) tracking update counts per customer record',
      '3. Customer name passed automatically through props',
      '4. Update button onClick calls update-count function',
      '5. Display message showing customer name and update count (1 time, 2 times, 3 times...)',
      '6. Customer ID and Username are locked/read-only and cannot be modified',
      '7. Username strictly cannot contain numbers',
      '8. Sequential IDs generated: CUST001, CUST002, CUST003...',
      '9. JSON file initialized empty for creating 5 customer records live',
      '10. Full Create, Read, Update, and Delete demonstration support'
    ]
  });
});

// ====================================================
// CRUD: 1. CREATE (POST /customers, POST /book)
// ====================================================

app.post(['/customers', '/api/customers', '/book', '/api/bookings'], (req, res) => {
  try {
    validateCustomerData(req.body, false);

    const {
      username,
      name,
      phone,
      date,
      day,
      hallWidth,
      hallLength,
      tables,
      chairs,
      shapeFilter,
      floorLevel,
      tableStates
    } = req.body;

    const list = readCustomers();
    // Requirement 8: Generate sequential IDs: CUST001, CUST002, CUST003...
    const custId = generateSequentialCustId(list);

    const width = parseFloat(hallWidth) || 18;
    const length = parseFloat(hallLength) || 20;
    const numTables = parseInt(tables, 10) || 6;
    const numChairs = parseInt(chairs, 10) || 4;

    // Generate table layout states
    let finalTableStates = tableStates;
    if (!finalTableStates || !Array.isArray(finalTableStates)) {
      const SHAPES = ['rectangle', 'round', 'square'];
      const chosenShape = shapeFilter || 'mixed';
      finalTableStates = [];
      for (let i = 0; i < numTables; i++) {
        finalTableStates.push({
          id: i + 1,
          chairs: numChairs,
          shape: chosenShape === 'mixed' ? SHAPES[i % SHAPES.length] : chosenShape,
          status: 'available'
        });
      }
    }

    const newCustomer = {
      custId,                     // e.g. CUST001
      reqId: custId,              // backwards compatibility alias
      username: username.trim(),  // strictly no numbers allowed
      name: name.trim(),
      phone: String(phone).trim(),
      date,
      day,
      hallDimension: `${width}m × ${length}m`,
      hallWidth: width,
      hallLength: length,
      tables: numTables,
      chairs: numChairs,
      shapeFilter: shapeFilter || 'mixed',
      floorLevel: floorLevel || 'Floor 1',
      updateCount: 0,             // starts at 0
      editCount: 0,               // edit count tracker alias
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      alterationLog: [],
      tableStates: finalTableStates
    };

    list.push(newCustomer);
    writeCustomers(list);

    res.status(201).json({
      success: true,
      message: `Customer record ${custId} created successfully for ${newCustomer.name} (@${newCustomer.username}).`,
      customer: newCustomer,
      booking: newCustomer
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ====================================================
// CRUD: 2. READ (GET /customers, GET /customers/:id)
// ====================================================

// GET all customers (supports search and floor filter)
app.get(['/customers', '/api/customers', '/bookings', '/api/bookings'], (req, res) => {
  const list = readCustomers();
  let result = [...list];

  if (req.query.search) {
    const q = req.query.search.toLowerCase().trim();
    result = result.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.username && c.username.toLowerCase().includes(q)) ||
      (c.custId && c.custId.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q))
    );
  }

  if (req.query.floor) {
    const f = req.query.floor.toLowerCase().trim();
    result = result.filter(c => c.floorLevel && c.floorLevel.toLowerCase().includes(f));
  }

  res.json({
    success: true,
    count: result.length,
    total: list.length,
    customers: result,
    bookings: result
  });
});

// GET single customer by ID (e.g. CUST001)
app.get(['/customers/:id', '/api/customers/:id', '/bookings/:id', '/api/bookings/:id'], (req, res) => {
  const { id } = req.params;
  const list = readCustomers();
  const found = list.find(c =>
    (c.custId && c.custId.toUpperCase() === id.toUpperCase()) ||
    (c.reqId && c.reqId.toUpperCase() === id.toUpperCase())
  );

  if (!found) {
    return res.status(404).json({ success: false, error: `Customer record ${id} not found.` });
  }

  res.json({ success: true, customer: found, booking: found });
});

// ====================================================
// CRUD: 3. UPDATE (PUT /customers/:id, PATCH /customers/:id)
// ====================================================

app.put(['/customers/:id', '/api/customers/:id', '/update/:id', '/bookings/:id'], (req, res) => {
  try {
    const { id } = req.params;
    const list = readCustomers();
    const index = list.findIndex(c =>
      (c.custId && c.custId.toUpperCase() === id.toUpperCase()) ||
      (c.reqId && c.reqId.toUpperCase() === id.toUpperCase())
    );

    if (index === -1) {
      return res.status(404).json({ success: false, error: `Customer record ${id} not found.` });
    }

    const existing = list[index];

    // Requirement 6: Do not allow Customer ID or Username to be modified
    validateCustomerData(req.body, true, existing);

    const {
      name, phone, date, day,
      hallWidth, hallLength,
      tables, chairs,
      shapeFilter, floorLevel, tableStates, status
    } = req.body;

    const changes = [];
    if (phone !== undefined && String(phone).trim() !== existing.phone) {
      changes.push(`Phone updated from ${existing.phone} to ${String(phone).trim()}`);
      existing.phone = String(phone).trim();
    }
    if (name !== undefined && name.trim() !== existing.name) {
      changes.push(`Name updated from "${existing.name}" to "${name.trim()}"`);
      existing.name = name.trim();
    }
    if (date !== undefined && date !== existing.date) {
      changes.push(`Date changed from ${existing.date} to ${date}`);
      existing.date = date;
    }
    if (day !== undefined && day !== existing.day) {
      changes.push(`Day changed from ${existing.day} to ${day}`);
      existing.day = day;
    }
    if (hallWidth !== undefined) existing.hallWidth = parseFloat(hallWidth);
    if (hallLength !== undefined) existing.hallLength = parseFloat(hallLength);
    if (existing.hallWidth && existing.hallLength) {
      existing.hallDimension = `${existing.hallWidth}m × ${existing.hallLength}m`;
    }
    if (tables !== undefined) existing.tables = parseInt(tables, 10);
    if (chairs !== undefined) existing.chairs = parseInt(chairs, 10);
    if (shapeFilter !== undefined) existing.shapeFilter = shapeFilter;
    if (floorLevel !== undefined) existing.floorLevel = floorLevel;
    if (tableStates !== undefined) existing.tableStates = tableStates;
    if (status !== undefined) existing.status = status;

    // Increment update count & edit count
    existing.updateCount = (existing.updateCount || 0) + 1;
    existing.editCount = existing.updateCount;
    existing.isAltered = true;
    existing.lastUpdated = new Date().toISOString();

    if (!Array.isArray(existing.alterationLog)) existing.alterationLog = [];
    existing.alterationLog.push({
      updateNumber: existing.updateCount,
      timestamp: existing.lastUpdated,
      changes: changes.length > 0 ? changes : ['Record details refreshed']
    });

    list[index] = existing;
    writeCustomers(list);

    // Requirement 5 & Thank You message phrasing
    const timesWord = existing.updateCount === 1 ? '1 time' : `${existing.updateCount} times`;
    const message = `Customer ${existing.name} has updated their record ${timesWord}. Thank you, ${existing.name}!`;

    res.json({
      success: true,
      message,
      updateCount: existing.updateCount,
      editCount: existing.editCount,
      customer: existing,
      booking: existing
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Also support PATCH /alter/:id for 5-point alterations
app.patch(['/alter/:id', '/customers/:id/alter'], (req, res) => {
  req.method = 'PUT';
  return app._router.handle(req, res, () => { });
});

// ====================================================
// CRUD: 4. DELETE (DELETE /customers/:id)
// ====================================================

app.delete(['/customers/:id', '/api/customers/:id', '/delete/:id', '/bookings/:id'], (req, res) => {
  try {
    const { id } = req.params;
    let list = readCustomers();
    const index = list.findIndex(c =>
      (c.custId && c.custId.toUpperCase() === id.toUpperCase()) ||
      (c.reqId && c.reqId.toUpperCase() === id.toUpperCase())
    );

    if (index === -1) {
      return res.status(404).json({ success: false, error: `Customer record ${id} not found.` });
    }

    const removed = list[index];
    list = list.filter(c =>
      (c.custId && c.custId.toUpperCase() !== id.toUpperCase()) &&
      (c.reqId && c.reqId.toUpperCase() !== id.toUpperCase())
    );
    writeCustomers(list);

    res.json({
      success: true,
      message: `Customer ${removed.custId} (${removed.name}) was successfully deleted.`,
      deletedCustomer: removed,
      remainingCount: list.length
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Start listening with auto fallback port
function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`================================================================`);
    console.log(`🚀 Lab 4 Customer Management System (React + Express) running!`);
    console.log(`🌐 Application URL:   http://localhost:${port}`);
    console.log(`💾 Customers JSON:    ${CUSTOMERS_FILE}`);
    console.log(`✨ Features & Checklist:`);
    console.log(`   1. Separate React JS file implementing State and Props`);
    console.log(`   2. useState(0) tracking update counts`);
    console.log(`   3. Customer name passed automatically through props`);
    console.log(`   4. Update button onClick calls update-count function`);
    console.log(`   5. Live message showing customer name and update count (1 time, 2 times...)`);
    console.log(`   6. Customer ID and Username are strictly locked and unmodifiable`);
    console.log(`   7. Username cannot contain numbers`);
    console.log(`   8. Sequential IDs: CUST001, CUST002, CUST003...`);
    console.log(`   9. JSON file initialized empty for creating 5 records live`);
    console.log(`   10. Complete Create, Read, Update, Delete demonstration`);
    console.log(`================================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      console.warn(`⚠️  Port ${port} in use, trying port ${nextPort}...`);
      startServer(nextPort);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(DEFAULT_PORT);

module.exports = app;
