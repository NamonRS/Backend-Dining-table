# Lab 4: Customer Management System (Combined Exp 1, Exp 2, and Exp 3)

A complete, production-grade Customer Management System combining Experiments 1, 2, and 3 with full CRUD operations (Create, Read, Update, Delete), powered by an **Express.js backend** and a modular **React JS frontend implementing State and Props**.

---

## 📋 Lab 4 Requirements & Implementation Checklist

| # | Lab 4 Requirement | Implementation in Exp 4 |
| :---: | :--- | :--- |
| **1** | **Separate React JS file implementing State and Props** | Created [`CustomerManager.js`](file:///d:/Backend%20Programming/Exp4/CustomerManager.js) containing modular components (`CustomerManagerApp`, `CustomerUpdateSection`, `CustomerCreateCard`, `CustomerDirectory`, `UpdateMessageBanner`, `DiningFloorBlueprint`) sharing State and Props. |
| **2** | **Use `useState(0)` to track customer update count** | Implemented directly in `CustomerUpdateSection`: `const [updateCount, setUpdateCount] = useState(0);` |
| **3** | **Pass customer name through props automatically** | `<CustomerUpdateSection customerName={selectedCustomer?.name} customerId={selectedCustomer?.custId} ... />` and `<UpdateMessageBanner customerName={customerName} updateCount={updateCount} ... />` receive `customerName` via props. |
| **4** | **Call update-count function using Update button's `onClick`** | The Update button uses `onClick={handleUpdateClick}`, which validates fields, sends `PUT /customers/:id`, and increments `updateCount`. |
| **5** | **Display message showing customer name & update count** | Renders prominent status banner after every update: `"Customer [Name] has updated their record 1 time."`, `"Customer [Name] has updated their record 2 times."`, etc. |
| **6** | **Do not allow Customer ID or Username to be modified** | Customer ID (`CUSTxxx`) and Username are rendered with `disabled readOnly className="read-only-input"`, and backend rejects any update attempt modifying either. |
| **7** | **Username must not contain numbers** | Client validates with instant feedback (`if (/\d/.test(val)) ...`) and server rejects any username with digits with HTTP 400. |
| **8** | **Generate sequential IDs: `CUST001, CUST002, CUST003...`** | The generator parses existing records and produces zero-padded sequential IDs: `CUST001`, `CUST002`, `CUST003`... |
| **9** | **Empty the JSON file before demo & create 5 records live** | `customers.json` and `bookings.json` are initialized to `[]`. A one-click **"Empty JSON File"** button and live creation helpers are provided. |
| **10** | **Demonstrate Create, Read, Update, Delete & increasing count** | Full CRUD workflows are available in the UI and tested with increasing update count messages. |

---

## 📁 File Structure

```
d:/Backend Programming/Exp4/
├── CustomerManager.js   # Requirement 1: Dedicated React JS file with State & Props
├── index.html           # React root mount and CDN script loaders (React 18, Babel)
├── server.js            # Express.js RESTful CRUD server with validation & sequential IDs
├── customers.json       # Primary JSON database initialized empty: [] (Requirement 9)
├── bookings.json        # Synced JSON database initialized empty: []
├── styles.css           # Architectural styling, update banners, and locked inputs
├── package.json         # Project dependencies (express, cors, react, react-dom)
└── README.md            # Lab 4 documentation and rubric checklist
```

---

## 🚀 Running the Project

1. Navigate to the `Exp4` folder:
   ```powershell
   cd "d:\Backend Programming\Exp4"
   ```

2. Start the Express server:
   ```powershell
   npm start
   ```

3. Open your browser:
   ```
   http://localhost:3000
   ```

---

## 🎬 Live Demonstration Guide (Step-by-Step)

1. **Verify Empty Database (Req 9)**:
   - On load, verify the database shows `0 Bookings` and `customers.json` contains `[]`.
   - (Optional: Click **"🗑️ Empty JSON File (Req 9)"** at any point to reset to `[]`).

2. **Create 5 Customer Records Live (Req 7, 8, 9, 10)**:
   - Click **"➕ Create (CUST001)"**.
   - Test Username Validation (Req 7): Type `user123` in the username field. Notice the instant validation message: *"Username must not contain numbers"*. Change it to `namonshrestha`.
   - Enter Name `Namon Raj Shrestha`, 10-digit Phone `7676351569`, and submit.
   - Record `CUST001` is created!
   - Repeat (or use the demo button) to create `CUST002`, `CUST003`, `CUST004`, and `CUST005`.

3. **Read / View Records**:
   - In the **Directory** tab, observe all 5 records displayed with their sequential IDs (`CUST001` to `CUST005`), usernames, phones, and seating info.
   - Click **"👁️ Blueprint"** on any customer to view their table allocation on the Exp 1 architectural floor plan.

4. **Update Customer & Test Update Count (Req 2, 3, 4, 5, 6)**:
   - Click **"✏️ Update Record"** on customer `CUST001`.
   - Note that **Customer ID (`CUST001`)** and **Username (`namonshrestha`)** are locked/disabled and cannot be changed (Req 6).
   - Change the phone number or table count, and click **"Update Record"** (Req 4).
   - Observe the update banner (Req 5):
     `Customer Namon Raj Shrestha has updated their record 1 time.`
   - Click **"Update Record"** again:
     `Customer Namon Raj Shrestha has updated their record 2 times.`
   - Click **"Update Record"** again:
     `Customer Namon Raj Shrestha has updated their record 3 times.`

5. **Delete Customer**:
   - In the Directory, click **"🗑️ Delete"** on any customer. Confirm the prompt and observe the record being removed and database updated.
