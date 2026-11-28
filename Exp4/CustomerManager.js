// ==============================================================================
// Exp 4: Customer Management System (React Frontend)
// Requirement 1: Separate React JS file implementing State and Props
// ==============================================================================

const { useState, useEffect, useMemo, useCallback } = React;

// Detect base URL dynamically (Express or Live Server)
const API_BASE = (window.location.protocol.startsWith('http')) ? '' : 'http://localhost:3000';

// ==============================================================================
// COMPONENT 1: UpdateMessageBanner
// Requirement 3: Receives customerName automatically through Props
// Requirement 5: Displays customer name and update count (1 time, 2 times, 3 times...)
// ==============================================================================
function UpdateMessageBanner(props) {
  const { customerName, updateCount, message } = props;
  if (!updateCount || updateCount === 0) return null;

  const timesWord = updateCount === 1 ? '1 time' : `${updateCount} times`;

  return (
    <div className="update-status-callout" role="alert">
      <div className="callout-icon">🎉</div>
      <div className="callout-body">
        <div className="callout-title">🎉 Thank You, {customerName}! Record Updated Successfully!</div>
        <div className="callout-message">
          {message || `Thank you, ${customerName}! Your record has been updated ${timesWord}.`}
        </div>
      </div>
      <div className="callout-badge">
        <span className="badge-count-num">{updateCount}</span>
        <span className="badge-count-lbl">{updateCount === 1 ? 'update' : 'updates'}</span>
      </div>
    </div>
  );
}

// ==============================================================================
// COMPONENT 2: CustomerUpdateSection
// Requirement 1: Implements State and Props
// Requirement 2: Uses useState(0) to track how many times a customer updates their record
// Requirement 3: Receives customerName automatically via props
// Requirement 4: Calls update-count function using the Update button's onClick
// Requirement 6: Do not allow Customer ID or Username to be modified (read-only/disabled)
// ==============================================================================
function CustomerUpdateSection(props) {
  // Requirement 3: customerName passed automatically through props
  const { customer, customerName, customerId, username, onUpdateSuccess } = props;

  // Requirement 2: Use useState(0) to track how many times a customer updates their record
  const [updateCount, setUpdateCount] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Local state for editable fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [day, setDay] = useState('Monday');
  const [hallWidth, setHallWidth] = useState(18);
  const [hallLength, setHallLength] = useState(20);
  const [tables, setTables] = useState(6);
  const [chairs, setChairs] = useState(4);
  const [shapeFilter, setShapeFilter] = useState('mixed');

  // Sync state whenever selected customer prop changes
  useEffect(() => {
    if (customer) {
      setFullName(customer.name || customerName || '');
      setPhone(customer.phone || '');
      setDate(customer.date || '');
      setDay(customer.day || 'Monday');
      setHallWidth(customer.hallWidth || 18);
      setHallLength(customer.hallLength || 20);
      setTables(customer.tables || 6);
      setChairs(customer.chairs || 4);
      setShapeFilter(customer.shapeFilter || 'mixed');
      // Initialize updateCount from record if exists, or preserve
      if (typeof customer.updateCount === 'number') {
        setUpdateCount(customer.updateCount);
      }
      setErrorMessage('');
    }
  }, [customer, customerId, customerName]);

  // Requirement 4: Call an update-count function using the Update button's onClick
  const handleUpdateClick = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!phone || !/^\d{10}$/.test(phone.trim())) {
      setErrorMessage('Phone must be exactly 10 digits.');
      return;
    }
    if (!fullName || fullName.trim().length < 2) {
      setErrorMessage('Customer name must be at least 2 characters long.');
      return;
    }
    if (!date) {
      setErrorMessage('Event date is required.');
      return;
    }

    setIsSubmitting(true);

    // Payload (Note: custId and username are NOT modified as per Requirement 6)
    const payload = {
      name: fullName.trim(),
      phone: phone.trim(),
      date,
      day,
      hallWidth: parseFloat(hallWidth),
      hallLength: parseFloat(hallLength),
      tables: parseInt(tables, 10),
      chairs: parseInt(chairs, 10),
      shapeFilter
    };

    try {
      const targetId = customerId || customer?.custId;
      const res = await fetch(`${API_BASE}/customers/${targetId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setIsSubmitting(false);

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update customer record.');
      }

      // Requirement 2: Track how many times a customer updates their record
      const nextCount = updateCount + 1;
      setUpdateCount(nextCount);

      // Requirement 5: Display a message after every successful update showing customer's name, update count and Thank You message
      const timesWord = nextCount === 1 ? '1 time' : `${nextCount} times`;
      const msg = `Thank you, ${customerName || fullName}! Your customer record has been updated ${timesWord}.`;
      setSuccessMessage(msg);

      if (onUpdateSuccess) {
        onUpdateSuccess(data.customer, nextCount, msg);
      }
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(err.message);
    }
  };

  if (!customer) {
    return (
      <div className="config-card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📂</div>
        <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>No Customer Selected for Update</h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
          Please select an existing customer from the directory below or create a new customer record.
        </p>
      </div>
    );
  }

  return (
    <div className="config-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <div>
          <h2 class="card-title" style={{ margin: 0 }}>
            <span>✏️</span>
            <span>Update Customer Record</span>
          </h2>
          <p class="card-subtitle" style={{ margin: 0 }}>
            Updating credentials for <strong>{customerName}</strong>
          </p>
        </div>
        <span className="badge-tag-exp">Active: {customerId}</span>
      </div>

      {/* Requirement 5: Display update count message banner */}
      <UpdateMessageBanner
        customerName={customerName || fullName}
        updateCount={updateCount}
        message={successMessage}
      />

      {errorMessage && (
        <div className="msg-banner error" style={{ marginBottom: '1rem' }}>
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleUpdateClick}>
        {/* Requirement 6: Locked / Unmodifiable Credentials */}
        <div className="section-label">Locked Credentials (Cannot Be Modified)</div>
        <div className="locked-credentials-box">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">
                <span>Customer ID (Locked) 🔒</span>
                <span className="field-hint">Fixed Sequential ID</span>
              </label>
              <input
                type="text"
                value={customerId || ''}
                disabled
                readOnly
                className="form-input read-only-input"
                title="Customer ID cannot be modified"
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <span>Username (Locked) 🔒</span>
                <span className="field-hint">No Numbers • Fixed</span>
              </label>
              <input
                type="text"
                value={username || ''}
                disabled
                readOnly
                className="form-input read-only-input"
                title="Username cannot be modified"
              />
            </div>
          </div>
          <div className="locked-notice">
            ℹ️ <strong>Requirement 6 Enforced:</strong> Customer ID and Username are permanently locked and cannot be edited.
          </div>
        </div>

        {/* Editable Fields */}
        <div className="section-label">Editable Customer Information</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Full Name *</span>
              <span className="field-hint">Min 2 chars</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Phone Number *</span>
              <span className="field-hint">10 digits</span>
            </label>
            <input
              type="tel"
              value={phone}
              maxLength={10}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              required
              className="form-input"
            />
          </div>
        </div>

        <div className="section-label">Event Schedule & Dining Proportions</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Event Date *</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                const d = new Date(e.target.value + 'T00:00:00');
                if (!isNaN(d.getTime())) {
                  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                  setDay(days[d.getDay()]);
                }
              }}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Day of Week</span>
            </label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="form-select"
            >
              <option value="Monday">Monday</option>
              <option value="Tuesday">Tuesday</option>
              <option value="Wednesday">Wednesday</option>
              <option value="Thursday">Thursday</option>
              <option value="Friday">Friday</option>
              <option value="Saturday">Saturday</option>
              <option value="Sunday">Sunday</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Hall Width (m)</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setHallWidth(Math.max(8, hallWidth - 1))}>−</button>
              <input
                type="number"
                min="8"
                max="60"
                value={hallWidth}
                onChange={(e) => setHallWidth(parseInt(e.target.value) || 18)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setHallWidth(Math.min(60, hallWidth + 1))}>+</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Hall Length (m)</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setHallLength(Math.max(8, hallLength - 1))}>−</button>
              <input
                type="number"
                min="8"
                max="60"
                value={hallLength}
                onChange={(e) => setHallLength(parseInt(e.target.value) || 20)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setHallLength(Math.min(60, hallLength + 1))}>+</button>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Total Tables</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setTables(Math.max(1, tables - 1))}>−</button>
              <input
                type="number"
                min="1"
                max="30"
                value={tables}
                onChange={(e) => setTables(parseInt(e.target.value) || 6)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setTables(Math.min(30, tables + 1))}>+</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Chairs / Table</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setChairs(Math.max(1, chairs - 1))}>−</button>
              <input
                type="number"
                min="1"
                max="14"
                value={chairs}
                onChange={(e) => setChairs(parseInt(e.target.value) || 4)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setChairs(Math.min(14, chairs + 1))}>+</button>
            </div>
          </div>
        </div>

        {/* Requirement 4: Call an update-count function using the Update button's onClick */}
        <div style={{ marginTop: '1.25rem' }}>
          <button
            type="button"
            id="btn-update-customer"
            onClick={handleUpdateClick}
            disabled={isSubmitting}
            className="btn-submit-booking"
            style={{ background: 'var(--grad-primary)' }}
          >
            <span>💾</span>
            <span>
              {isSubmitting
                ? 'Updating Record...'
                : `Update Record for ${customerName} (Update #${updateCount + 1})`}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

// ==============================================================================
// COMPONENT 3: CustomerCreateCard
// Requirement 7: Username must not contain numbers
// Requirement 8: Generate sequential IDs: CUST001, CUST002, CUST003...
// ==============================================================================
function CustomerCreateCard(props) {
  const { nextId, onCustomerCreated, currentFloor } = props;

  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [day, setDay] = useState('Monday');
  const [hallWidth, setHallWidth] = useState(18);
  const [hallLength, setHallLength] = useState(20);
  const [tables, setTables] = useState(6);
  const [chairs, setChairs] = useState(4);
  const [shapeFilter, setShapeFilter] = useState('mixed');
  const [formMsg, setFormMsg] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Requirement 7: Username validation (strictly no numbers)
  const handleUsernameChange = (val) => {
    setUsername(val);
    if (!val) {
      setUsernameError('');
      return;
    }
    if (/\d/.test(val)) {
      setUsernameError('❌ Validation Error: Username must not contain numbers (Requirement 7).');
    } else {
      setUsernameError('');
    }
  };

  const handleDateChange = (val) => {
    setDate(val);
    const d = new Date(val + 'T00:00:00');
    if (!isNaN(d.getTime())) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      setDay(days[d.getDay()]);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormMsg(null);

    // Requirement 7 check
    if (/\d/.test(username)) {
      setFormMsg({ type: 'error', text: 'Cannot create record: Username must not contain numbers.' });
      return;
    }
    if (!username.trim()) {
      setFormMsg({ type: 'error', text: 'Username is required.' });
      return;
    }
    if (!name || name.trim().length < 2) {
      setFormMsg({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!phone || !/^\d{10}$/.test(phone.trim())) {
      setFormMsg({ type: 'error', text: 'Phone number must be exactly 10 digits.' });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      username: username.trim(),
      name: name.trim(),
      phone: phone.trim(),
      date,
      day,
      hallWidth: parseFloat(hallWidth),
      hallLength: parseFloat(hallLength),
      tables: parseInt(tables, 10),
      chairs: parseInt(chairs, 10),
      shapeFilter,
      floorLevel: currentFloor === 1 ? 'Floor 1' : 'Floor 2'
    };

    try {
      const res = await fetch(`${API_BASE}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setIsSubmitting(false);

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create customer record');
      }

      setFormMsg({
        type: 'success',
        text: `Customer ${data.customer.custId} created successfully for ${data.customer.name} (@${data.customer.username})!`
      });

      // Clear form for next entry
      setUsername('');
      setName('');
      setPhone('');

      if (onCustomerCreated) {
        onCustomerCreated(data.customer);
      }
    } catch (err) {
      setIsSubmitting(false);
      setFormMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="config-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <div>
          <h2 className="card-title" style={{ margin: 0 }}>
            <span>📝</span>
            <span>Create Customer Record</span>
          </h2>
          <p className="card-subtitle" style={{ margin: 0 }}>
            Generate next sequential customer identity
          </p>
        </div>
        <div className="next-id-pill" title="Requirement 8: Sequential ID generator">
          <span>Next ID: </span>
          <strong>{nextId}</strong>
        </div>
      </div>

      {formMsg && (
        <div className={`msg-banner ${formMsg.type}`} style={{ marginBottom: '1rem' }}>
          {formMsg.text}
        </div>
      )}

      <form onSubmit={handleCreateSubmit}>
        <div className="section-label">1. Identity & Credentials</div>
        <div className="form-grid-2">
          {/* Requirement 7: Username strictly without numbers */}
          <div className="form-group">
            <label className="form-label">
              <span>Username *</span>
              <span className="field-hint" style={{ color: usernameError ? 'var(--danger)' : 'var(--text-muted)' }}>
                No numbers allowed
              </span>
            </label>
            <input
              type="text"
              placeholder="e.g. namonshrestha"
              value={username}
              onChange={(e) => handleUsernameChange(e.target.value)}
              required
              className={`form-input ${usernameError ? 'input-error' : ''}`}
            />
            {usernameError && (
              <span className="field-feedback invalid" style={{ display: 'block', marginTop: '3px' }}>
                {usernameError}
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Full Name *</span>
              <span className="field-hint">Min 2 chars</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Namon Raj Shrestha"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="form-input"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Phone Number *</span>
              <span className="field-hint">10 digits</span>
            </label>
            <input
              type="tel"
              placeholder="e.g. 7676351569"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Event Date *</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              required
              className="form-input"
            />
          </div>
        </div>

        <div className="section-label">2. Hall Space & Furniture Setup</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Hall Width: {hallWidth}m</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setHallWidth(Math.max(8, hallWidth - 1))}>−</button>
              <input
                type="number"
                min="8"
                max="60"
                value={hallWidth}
                onChange={(e) => setHallWidth(parseInt(e.target.value) || 18)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setHallWidth(Math.min(60, hallWidth + 1))}>+</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Hall Length: {hallLength}m</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setHallLength(Math.max(8, hallLength - 1))}>−</button>
              <input
                type="number"
                min="8"
                max="60"
                value={hallLength}
                onChange={(e) => setHallLength(parseInt(e.target.value) || 20)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setHallLength(Math.min(60, hallLength + 1))}>+</button>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">
              <span>Total Tables: {tables}</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setTables(Math.max(1, tables - 1))}>−</button>
              <input
                type="number"
                min="1"
                max="30"
                value={tables}
                onChange={(e) => setTables(parseInt(e.target.value) || 6)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setTables(Math.min(30, tables + 1))}>+</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span>Chairs / Table: {chairs}</span>
            </label>
            <div className="stepper-input-wrapper">
              <button type="button" className="stepper-btn" onClick={() => setChairs(Math.max(1, chairs - 1))}>−</button>
              <input
                type="number"
                min="1"
                max="14"
                value={chairs}
                onChange={(e) => setChairs(parseInt(e.target.value) || 4)}
                className="modern-input"
              />
              <button type="button" className="stepper-btn" onClick={() => setChairs(Math.min(14, chairs + 1))}>+</button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !!usernameError}
          className="btn-submit-booking"
          style={{ marginTop: '1.25rem' }}
        >
          <span>➕</span>
          <span>{isSubmitting ? 'Registering Customer...' : `Create Customer (${nextId})`}</span>
        </button>
      </form>
    </div>
  );
}

// ==============================================================================
// COMPONENT 4: CustomerDirectory
// Requirement 10: Demonstrate Create, Read, Update, Delete
// ==============================================================================
function CustomerDirectory(props) {
  const { customers, selectedId, onSelectCustomer, onDeleteCustomer, onViewBlueprint } = props;
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return customers;
    const q = searchTerm.toLowerCase().trim();
    return customers.filter(c =>
      (c.custId && c.custId.toLowerCase().includes(q)) ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.username && c.username.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q))
    );
  }, [customers, searchTerm]);

  return (
    <div className="config-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <div>
          <h2 className="card-title" style={{ margin: 0 }}>
            <span>📋</span>
            <span>Customer Directory</span>
          </h2>
          <p className="card-subtitle" style={{ margin: 0 }}>
            Active Records: {customers.length}
          </p>
        </div>
        <span className="badge-tag-exp">{customers.length} Registered</span>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <input
          type="text"
          placeholder="Search by ID (CUST001), Name, Username, Phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
          style={{ width: '100%', boxSizing: 'border-box' }}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>📭</div>
          <strong>No customer records found.</strong>
          <p style={{ fontSize: '0.75rem', marginTop: '4px' }}>
            {customers.length === 0
              ? 'Database is currently empty (ready for live demo of 5 records).'
              : 'No customers match the search filter.'}
          </p>
        </div>
      ) : (
        <div className="recent-bookings-scroll" style={{ maxHeight: '420px' }}>
          {filtered.map(c => {
            const isSelected = selectedId === c.custId;
            const updateNum = c.updateCount || 0;
            return (
              <div
                key={c.custId}
                className={`reg-card ${isSelected ? 'is-active-edit' : ''}`}
                style={{ marginBottom: '0.75rem' }}
              >
                <div className="reg-card-top">
                  <div className="reg-card-name">
                    <span>👤</span>
                    <span>{c.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      (@{c.username})
                    </span>
                  </div>
                  <div className="reg-card-badges">
                    {updateNum > 0 && (
                      <span className="reg-altered-badge" title={`Updated ${updateNum} times`}>
                        ⚡ {updateNum} {updateNum === 1 ? 'update' : 'updates'}
                      </span>
                    )}
                    <span className="reg-id-badge" style={{ background: 'var(--primary)', color: 'white' }}>
                      {c.custId}
                    </span>
                  </div>
                </div>

                <div className="reg-details-grid">
                  <div className="reg-detail-item">
                    <span>📞 Phone: </span><strong>{c.phone}</strong>
                  </div>
                  <div className="reg-detail-item">
                    <span>📅 Date: </span><strong>{c.date} ({c.day})</strong>
                  </div>
                  <div className="reg-detail-item">
                    <span>📐 Space: </span><strong>{c.hallDimension}</strong>
                  </div>
                  <div className="reg-detail-item">
                    <span>🪑 Seating: </span><strong>{c.tables} Tables • {c.tables * c.chairs} Seats</strong>
                  </div>
                </div>

                <div className="reg-actions-row">
                  <button
                    type="button"
                    className="btn-reg-action btn-alter"
                    onClick={() => onSelectCustomer(c)}
                    title="Select to update record"
                  >
                    <span>✏️</span> Update Record
                  </button>
                  <button
                    type="button"
                    className="btn-reg-action btn-view-blueprint"
                    onClick={() => onViewBlueprint(c)}
                    title="View dining layout"
                  >
                    <span>👁️</span> Blueprint
                  </button>
                  <button
                    type="button"
                    className="btn-reg-action btn-delete"
                    onClick={() => onDeleteCustomer(c.custId, c.name)}
                    title="Delete customer record"
                  >
                    <span>🗑️</span> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==============================================================================
// COMPONENT 5: DiningFloorBlueprint
// Integrated from Exp 1 & Exp 2 (Floor Visualization)
// ==============================================================================
function DiningFloorBlueprint(props) {
  const { customer, currentFloor, onSwitchFloor } = props;

  const width = customer?.hallWidth || 18;
  const depth = customer?.hallLength || 20;
  const tablesCount = customer?.tables || 6;
  const chairsCount = customer?.chairs || 4;
  const shapeFilter = customer?.shapeFilter || 'mixed';

  // Compute metrics
  const totalSeats = tablesCount * chairsCount;
  const area = width * depth;
  const density = (totalSeats / area).toFixed(2);

  // Generate table positions for visualization
  const tablesArray = useMemo(() => {
    const list = [];
    const shapes = ['rectangle', 'round', 'square'];
    for (let i = 0; i < tablesCount; i++) {
      list.push({
        id: i + 1,
        shape: shapeFilter === 'mixed' ? shapes[i % shapes.length] : shapeFilter,
        chairs: chairsCount,
        status: 'available'
      });
    }
    return list;
  }, [tablesCount, chairsCount, shapeFilter]);

  return (
    <div className="visualization-card">
      <div className="canvas-top-bar">
        <div className="canvas-title-group">
          <h2>
            🏛️ {customer ? `${customer.name}'s Floor Blueprint (${customer.custId})` : 'Dining Hall Blueprint'}
          </h2>
          <p className="canvas-hint">
            {customer
              ? `Scheduled for ${customer.day}, ${customer.date} • Dimensions: ${width}m × ${depth}m`
              : 'Interactive floor plan visualization from Exp 1 & Exp 2'}
          </p>
        </div>

        <div className="metrics-row">
          <div className="metric-badge">
            <span className="metric-value highlight-green">{totalSeats}</span>
            <span className="metric-label">Total Seats</span>
          </div>
          <div className="metric-badge">
            <span className="metric-value">{tablesCount}</span>
            <span className="metric-label">Tables</span>
          </div>
          <div className="metric-badge">
            <span className="metric-value highlight-amber">{area} m²</span>
            <span className="metric-label">Floor Area</span>
          </div>
          <div className="metric-badge">
            <span className="metric-value">{density}</span>
            <span className="metric-label">Seats / m²</span>
          </div>
        </div>
      </div>

      <div className="architectural-layout-wrapper">
        <div className="ruler-corner">0,0</div>
        <div className="ruler-top">
          <span>0 m</span>
          <strong>Width: {width}.0 m</strong>
          <span>{width} m</span>
        </div>
        <div className="ruler-left">
          <span className="ruler-mark">0 m</span>
          <div className="ruler-vertical-text">Depth: {depth}.0 m</div>
          <span className="ruler-mark">{depth} m</span>
        </div>

        <div className="hall-floor-viewport">
          <div
            className="hall-floor"
            style={{ aspectRatio: `${width} / ${depth}` }}
          >
            <div className="hall-landmark landmark-buffet">🍽️ Serving Buffet Counter</div>
            <div className="hall-landmark landmark-kitchen">🚪 Kitchen & Service</div>
            <div className="hall-landmark landmark-bar">🍸 Beverage Station</div>
            <div className="hall-landmark landmark-entrance">🚪 Main Entrance & Host</div>

            <div className="hall-grid">
              {tablesArray.map(t => (
                <div key={t.id} className="table-spot">
                  <div className="table-spot-actions">
                    <span className="table-status-pill available">Available</span>
                  </div>
                  <div className={`table ${t.shape}`}>
                    <div className="table-center-label">
                      <span className="table-num">T-{String(t.id).padStart(2, '0')}</span>
                      <span className="table-capacity-indicator">{t.chairs} Seats</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="canvas-footer">
        <div className="footer-instructions">
          <span>💡 Lab 4 Integration:</span>
          <span className="instruction-tag">Exp 1 Blueprint Engine</span>
          <span className="instruction-tag">Exp 2 Customer Booking</span>
          <span className="instruction-tag">Exp 3 Express CRUD</span>
        </div>
        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
          Proportions: {width}m Width × {depth}m Depth
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// COMPONENT 6: LiveDemoHelper
// Requirement 9: Empty JSON file & create 5 customer records live
// ==============================================================================
function LiveDemoHelper(props) {
  const { count, onResetDatabase, onSeedFiveSampleRecords } = props;

  return (
    <div className="demo-helper-bar">
      <div className="demo-helper-left">
        <span className="demo-icon">🎯</span>
        <div>
          <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            Lab 4 Demonstration Tracker:
          </strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>
            Created <strong>{count}</strong> of <strong>5</strong> required live customer records
          </span>
        </div>
      </div>

      <div className="demo-helper-actions">
        {/* Requirement 9: Empty JSON file button */}
        <button
          type="button"
          onClick={onResetDatabase}
          className="btn-demo-reset"
          title="Empty JSON file before demonstration"
        >
          🗑️ Empty JSON File (Req 9)
        </button>

        {/* Quick helper for demonstration */}
        <button
          type="button"
          onClick={onSeedFiveSampleRecords}
          className="btn-demo-seed"
          title="Create 5 sample records live automatically"
        >
          ⚡ Create 5 Records Live (Req 9 & 10)
        </button>
      </div>
    </div>
  );
}

// ==============================================================================
// MAIN ROOT COMPONENT: CustomerManagerApp
// Requirement 1: Implements State and Props hierarchy
// ==============================================================================
function CustomerManagerApp() {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [activeMode, setActiveMode] = useState('directory'); // 'create' | 'update' | 'directory'
  const [currentFloor, setCurrentFloor] = useState(1);
  const [serverOnline, setServerOnline] = useState(false);
  const [serverPort, setServerPort] = useState(3000);

  // Compute next sequential ID (Requirement 8)
  const nextId = useMemo(() => {
    let maxNum = 0;
    customers.forEach(c => {
      const match = (c.custId || '').match(/CUST(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `CUST${String(maxNum + 1).padStart(3, '0')}`;
  }, [customers]);

  // Load all customers from Express API
  const loadCustomers = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/customers`);
      if (res.ok) {
        const data = await res.json();
        const list = data.customers || [];
        setCustomers(list);
        setServerOnline(true);

        // Keep selected customer in sync
        if (selectedCustomer) {
          const fresh = list.find(x => x.custId === selectedCustomer.custId);
          if (fresh) setSelectedCustomer(fresh);
        } else if (list.length > 0) {
          setSelectedCustomer(list[0]);
        }
      }
    } catch (err) {
      setServerOnline(false);
    }
  }, [selectedCustomer]);

  // Check server health
  const checkStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/status`);
      if (res.ok) {
        const data = await res.json();
        setServerOnline(true);
        if (data.port) setServerPort(data.port);
      }
    } catch (e) {
      setServerOnline(false);
    }
  };

  useEffect(() => {
    checkStatus();
    loadCustomers();
  }, []);

  // Handlers for CRUD
  const handleCustomerCreated = (newCust) => {
    loadCustomers();
    setSelectedCustomer(newCust);
    setActiveMode('directory');
  };

  const handleUpdateSuccess = (updatedCust, count, msg) => {
    loadCustomers();
    setSelectedCustomer(updatedCust);
  };

  const handleDeleteCustomer = async (custId, name) => {
    const ok = window.confirm(`Confirm Deletion:\nAre you sure you want to permanently delete customer ${custId} (${name})?`);
    if (!ok) return;

    try {
      const res = await fetch(`${API_BASE}/customers/${custId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to delete');
      alert(`Customer ${custId} deleted successfully.`);
      if (selectedCustomer?.custId === custId) {
        setSelectedCustomer(null);
      }
      loadCustomers();
    } catch (err) {
      alert(`Error deleting customer: ${err.message}`);
    }
  };

  // Requirement 9: Empty JSON file
  const handleResetDatabase = async () => {
    const ok = window.confirm('Requirement 9 Demo Setup:\nAre you sure you want to empty the JSON file to []?\nAll customer records will be cleared for the live demonstration.');
    if (!ok) return;

    try {
      const res = await fetch(`${API_BASE}/api/reset`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setCustomers([]);
        setSelectedCustomer(null);
        alert(data.message || 'JSON database emptied successfully.');
      }
    } catch (err) {
      alert(`Error resetting database: ${err.message}`);
    }
  };

  // Quick helper to seed 5 sample records live
  const handleSeedFiveSampleRecords = async () => {
    const sampleNames = [
      { username: 'namonshrestha', name: 'Namon Raj Shrestha', phone: '7676351569', date: '2026-11-25', day: 'Wednesday', tables: 6, chairs: 4 },
      { username: 'alicesmith', name: 'Alice Smith', phone: '9876543210', date: '2026-11-26', day: 'Thursday', tables: 8, chairs: 6 },
      { username: 'bobjohnson', name: 'Bob Johnson', phone: '9123456780', date: '2026-11-27', day: 'Friday', tables: 4, chairs: 4 },
      { username: 'clairedavis', name: 'Claire Davis', phone: '9845123456', date: '2026-11-28', day: 'Saturday', tables: 8, chairs: 8 },
      { username: 'emilybrown', name: 'Emily Brown', phone: '9786543210', date: '2026-11-29', day: 'Sunday', tables: 5, chairs: 4 }
    ];

    for (const s of sampleNames) {
      await fetch(`${API_BASE}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...s,
          hallWidth: 20,
          hallLength: 24,
          shapeFilter: 'mixed',
          floorLevel: 'Floor 1'
        })
      });
    }
    await loadCustomers();
    alert('Successfully created 5 customer records live (CUST001 to CUST005)!');
  };

  return (
    <div className="app-wrapper">
      {/* Top Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="brand-wrapper">
            <div className="brand-icon">🍽️</div>
            <div>
              <h1 className="app-title">
                Customer Management System
                <span className="system-badge" style={{ background: 'var(--grad-primary)', color: 'white' }}>
                  Lab 4 • React State & Props
                </span>
              </h1>
              <p className="app-subtitle">
                CRUD System (Create, Read, Update, Delete) with Express Backend & React Components
              </p>
            </div>
          </div>

          {/* Floor tabs */}
          <div className="floor-selector-bar">
            <button
              className={`floor-tab-btn ${currentFloor === 1 ? 'active' : ''}`}
              onClick={() => setCurrentFloor(1)}
            >
              <span className="floor-pill">1F</span>
              <span>Floor 1: Cozy Dining</span>
            </button>
            <button
              className={`floor-tab-btn ${currentFloor === 2 ? 'active' : ''}`}
              onClick={() => setCurrentFloor(2)}
            >
              <span className="floor-pill">2F</span>
              <span>Floor 2: Banquet & Parties</span>
            </button>
          </div>

          <div className="header-right-group">
            <div className={`server-badge ${serverOnline ? 'online' : 'offline'}`}>
              <span className="server-dot"></span>
              <span>{serverOnline ? `Express Online (Port ${serverPort})` : 'Server Offline'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Requirement 9 Tracker Banner */}
      <LiveDemoHelper
        count={customers.length}
        onResetDatabase={handleResetDatabase}
        onSeedFiveSampleRecords={handleSeedFiveSampleRecords}
      />

      {/* Main Grid Content */}
      <main className="main-content">
        <aside className="config-sidebar">
          {/* Navigation Mode Switcher */}
          <div className="mode-switcher-container">
            <button
              type="button"
              className={`mode-btn ${activeMode === 'directory' ? 'active' : ''}`}
              onClick={() => setActiveMode('directory')}
            >
              <span>📋</span>
              <span>Directory ({customers.length})</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${activeMode === 'create' ? 'active' : ''}`}
              onClick={() => setActiveMode('create')}
            >
              <span>➕</span>
              <span>Create ({nextId})</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${activeMode === 'update' ? 'active' : ''}`}
              onClick={() => setActiveMode('update')}
            >
              <span>✏️</span>
              <span>Update Record</span>
            </button>
          </div>

          {/* Tab 1: Directory */}
          {activeMode === 'directory' && (
            <CustomerDirectory
              customers={customers}
              selectedId={selectedCustomer?.custId}
              onSelectCustomer={(c) => {
                setSelectedCustomer(c);
                setActiveMode('update');
              }}
              onDeleteCustomer={handleDeleteCustomer}
              onViewBlueprint={(c) => setSelectedCustomer(c)}
            />
          )}

          {/* Tab 2: Create Customer */}
          {activeMode === 'create' && (
            <CustomerCreateCard
              nextId={nextId}
              onCustomerCreated={handleCustomerCreated}
              currentFloor={currentFloor}
            />
          )}

          {/* Tab 3: Update Customer (Requirement 1, 2, 3, 4, 5, 6) */}
          {activeMode === 'update' && (
            <CustomerUpdateSection
              customer={selectedCustomer}
              // Requirement 3: customerName passed automatically through props
              customerName={selectedCustomer?.name || ''}
              customerId={selectedCustomer?.custId || ''}
              username={selectedCustomer?.username || ''}
              onUpdateSuccess={handleUpdateSuccess}
            />
          )}
        </aside>

        {/* Blueprint Visualizer (Exp 1 + Exp 2 Component) */}
        <section className="canvas-area">
          <DiningFloorBlueprint
            customer={selectedCustomer}
            currentFloor={currentFloor}
            onSwitchFloor={(f) => setCurrentFloor(f)}
          />
        </section>
      </main>
    </div>
  );
}

// Mount React Root
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<CustomerManagerApp />);
}
