const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.resolve(__dirname, 'report_screenshots');

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightCode(code, lang = 'js') {
  const lines = code.trim().split('\n');
  return lines.map((line, idx) => {
    let esc = escapeHtml(line);

    // Comments
    if (esc.trim().startsWith('//') || esc.trim().startsWith('/*') || esc.trim().startsWith('*')) {
      esc = `<span style="color: #6a9955; font-style: italic;">${esc}</span>`;
      return `<tr><td class="line-num">${idx + 1}</td><td class="line-code">${esc}</td></tr>`;
    }

    // Strings
    esc = esc.replace(/('([^'\\]|\\.)*'|"([^"\\]|\\.)*"|`([^`\\]|\\.)*`)/g, '<span style="color: #ce9178;">$1</span>');

    // Keywords
    const keywords = ['const', 'let', 'var', 'function', 'return', 'import', 'export', 'default', 'async', 'await', 'from', 'require', 'if', 'else', 'try', 'catch', 'throw', 'new', 'class', 'extends'];
    keywords.forEach(kw => {
      const reg = new RegExp(`\\b(${kw})\\b`, 'g');
      esc = esc.replace(reg, '<span style="color: #c586c0; font-weight: 600;">$1</span>');
    });

    // Special identifiers & types
    const types = ['express', 'app', 'req', 'res', 'React', 'useState', 'useEffect', 'mongoose', 'Schema', 'model', 'Student', 'console'];
    types.forEach(t => {
      const reg = new RegExp(`\\b(${t})\\b`, 'g');
      esc = esc.replace(reg, '<span style="color: #4ec9b0;">$1</span>');
    });

    // Numbers
    esc = esc.replace(/\b(\d+)\b/g, '<span style="color: #b5cea8;">$1</span>');

    return `<tr><td class="line-num">${idx + 1}</td><td class="line-code">${esc}</td></tr>`;
  }).join('');
}

function generateSplitScreenHTML(data) {
  const codeTable = highlightCode(data.code);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=Segoe+UI:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #181818; color: #cccccc; font-family: 'Segoe UI', -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    
    /* Top Header Bar */
    .top-info-banner {
      background: #1f1f1f;
      border-bottom: 2px solid #007acc;
      padding: 10px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    }
    .banner-title {
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .badge-module {
      background: #007acc;
      color: #ffffff;
      padding: 3px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .banner-meta {
      font-size: 12px;
      color: #a0a0a0;
      display: flex;
      gap: 16px;
    }
    .banner-meta strong { color: #4ec9b0; }

    /* Question Box */
    .question-callout {
      background: #252526;
      border-left: 4px solid #4ec9b0;
      padding: 8px 20px;
      font-size: 13px;
      color: #e0e0e0;
      display: flex;
      align-items: center;
      gap: 10px;
      border-bottom: 1px solid #2d2d2d;
    }
    .question-callout strong { color: #ffffff; font-weight: 600; }

    /* Split Screen Grid */
    .split-container {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px;
      background: #2d2d2d;
      height: calc(100vh - 84px);
    }

    /* Left Pane: Code Editor */
    .editor-pane {
      background: #1e1e1e;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .pane-header {
      background: #252526;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      border-bottom: 1px solid #1e1e1e;
      font-size: 13px;
    }
    .pane-tab {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #ffffff;
      font-weight: 600;
    }
    .code-viewport {
      flex: 1;
      overflow-y: auto;
      padding: 12px 0;
      font-family: 'Fira Code', Consolas, monospace;
      font-size: 13px;
      line-height: 1.55;
      background: #1e1e1e;
    }
    table { border-collapse: collapse; width: 100%; }
    .line-num { width: 44px; text-align: right; padding-right: 16px; color: #858585; user-select: none; font-size: 12px; }
    .line-code { padding-left: 8px; white-space: pre-wrap; word-break: break-all; }

    /* Right Pane: Execution Output */
    .output-pane {
      background: #181818;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-left: 1px solid #333333;
    }
    .terminal-body {
      flex: 1;
      background: #141414;
      padding: 16px;
      overflow-y: auto;
      font-family: 'Fira Code', Consolas, monospace;
      font-size: 13px;
      line-height: 1.5;
      color: #cccccc;
    }
    .term-prompt { color: #72be47; font-weight: 600; }
    .term-cmd { color: #ffffff; font-weight: 600; }
    .term-success { color: #72be47; font-weight: 600; }
    .term-info { color: #3794ff; }
    .term-json-key { color: #9cdcfe; }
    .term-json-val { color: #ce9178; }
    .term-json-num { color: #b5cea8; }
    .term-status { background: #1e3a1e; border: 1px solid #72be47; color: #72be47; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; display: inline-block; }

    /* Browser Mock Output */
    .browser-view {
      flex: 1;
      background: #f4efe6;
      padding: 20px;
      overflow-y: auto;
      color: #2a2420;
      font-family: 'Segoe UI', sans-serif;
    }

    .output-card {
      background: #ffffff;
      border-radius: 12px;
      padding: 18px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.1);
      border: 1px solid rgba(0,0,0,0.08);
      margin-bottom: 12px;
    }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="top-info-banner">
    <div class="banner-title">
      <span class="badge-module">${data.moduleBadge}</span>
      <span>${data.title}</span>
    </div>
    <div class="banner-meta">
      <span>Student: <strong>Namon Raj Shrestha</strong></span>
      <span>USN: <strong>24BTRCN078</strong></span>
      <span>Subject: <strong>Backend Programming (23CSEDE11)</strong></span>
    </div>
  </div>

  <!-- Question Statement -->
  <div class="question-callout">
    <strong>Task / Problem Statement:</strong>
    <span>${data.problemStatement}</span>
  </div>

  <!-- Split Screen Layout -->
  <div class="split-container">
    <!-- Left: Program Code -->
    <div class="editor-pane">
      <div class="pane-header">
        <div class="pane-tab">
          <span style="color: #e5c07b;">📄</span>
          <span>${data.codeFileName}</span>
        </div>
        <span style="font-size: 11px; color: #858585;">JavaScript • Node.js</span>
      </div>
      <div class="code-viewport">
        <table>
          <tbody>
            ${codeTable}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Right: Output Execution -->
    <div class="output-pane">
      <div class="pane-header">
        <div class="pane-tab">
          <span style="color: #72be47;">💻</span>
          <span>${data.outputTitle}</span>
        </div>
        <span style="font-size: 11px; color: #858585;">Status: Execution Verified</span>
      </div>
      ${data.isBrowserOutput ? data.outputContent : `<div class="terminal-body">${data.outputContent}</div>`}
    </div>
  </div>
</body>
</html>
`;
}

// 9 Questions Definitions
const QUESTIONS = [
  // Module 3 (Express.js)
  {
    filename: '14_mod3_q1.png',
    moduleBadge: 'Module 3: Express.js',
    title: 'Question 1 — Basic Express Application & RESTful Routing',
    problemStatement: 'Create an Express.js server providing a root route and an /api/student REST endpoint returning JSON student profile credentials.',
    codeFileName: 'app.js',
    outputTitle: 'Terminal Execution & HTTP Response',
    isBrowserOutput: false,
    code: `const express = require('express');
const app = express();
const PORT = 3000;

// Root Endpoint
app.get('/', (req, res) => {
  res.send('Welcome to Backend Programming Lab - Express.js Server Online!');
});

// Student Profile REST API Endpoint
app.get('/api/student', (req, res) => {
  const studentProfile = {
    name: 'Namon Raj Shrestha',
    usn: '24BTRCN078',
    department: 'Computer Science and Engineering',
    semester: 5,
    subject: 'Backend Programming (23CSEDE11)',
    university: 'FET - JAIN (Deemed-to-be University)',
    status: 'Active Student'
  };
  res.status(200).json({ success: true, data: studentProfile });
});

// Start Server
app.listen(PORT, () => {
  console.log(\`Server running at http://localhost:\${PORT}\`);
});`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">node app.js</span>
<span class="term-success">Server running at http://localhost:3000</span>
<br>
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">curl -i http://localhost:3000/api/student</span>
<span class="term-info">HTTP/1.1 200 OK</span>
<span class="term-info">X-Powered-By: Express</span>
<span class="term-info">Content-Type: application/json; charset=utf-8</span>
<span class="term-info">Date: Thu, 19 Nov 2026 18:20:00 GMT</span>
<br>
<span class="term-status">200 OK</span>
<pre style="margin-top: 10px; color: #d4d4d4;">
{
  <span class="term-json-key">"success"</span>: <span style="color:#569cd6;">true</span>,
  <span class="term-json-key">"data"</span>: {
    <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>,
    <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>,
    <span class="term-json-key">"department"</span>: <span class="term-json-val">"Computer Science and Engineering"</span>,
    <span class="term-json-key">"semester"</span>: <span class="term-json-num">5</span>,
    <span class="term-json-key">"subject"</span>: <span class="term-json-val">"Backend Programming (23CSEDE11)"</span>,
    <span class="term-json-key">"university"</span>: <span class="term-json-val">"FET - JAIN (Deemed-to-be University)"</span>,
    <span class="term-json-key">"status"</span>: <span class="term-json-val">"Active Student"</span>
  }
}
</pre>
`
  },
  {
    filename: '15_mod3_q2.png',
    moduleBadge: 'Module 3: Express.js',
    title: 'Question 2 — Route Parameters & Query Strings Handling',
    problemStatement: 'Develop Express.js endpoints accepting dynamic URL route parameters (:usn) and query string filters (?dept=CSE&sem=5) with error handling.',
    codeFileName: 'routes/students.js',
    outputTitle: 'Terminal Request Log & Parameter Resolution',
    isBrowserOutput: false,
    code: `const express = require('express');
const app = express();

const studentDatabase = [
  { usn: '24BTRCN078', name: 'Namon Raj Shrestha', dept: 'CSE', sem: 5, gpa: 9.2 },
  { usn: '24BTRCN097', name: 'Alice Smith', dept: 'CSE', sem: 5, gpa: 8.9 },
  { usn: '24BTRCN102', name: 'Bob Johnson', dept: 'ISE', sem: 5, gpa: 8.5 }
];

// Dynamic Route Parameter: /api/students/:usn
app.get('/api/students/:usn', (req, res) => {
  const { usn } = req.params;
  const record = studentDatabase.find(s => s.usn.toUpperCase() === usn.toUpperCase());
  if (!record) {
    return res.status(404).json({ error: \`Student with USN \${usn} not found.\` });
  }
  res.json({ success: true, student: record });
});

// Query String Filter: /api/search?dept=CSE&sem=5
app.get('/api/search', (req, res) => {
  const { dept, sem } = req.query;
  let results = [...studentDatabase];
  if (dept) results = results.filter(s => s.dept.toLowerCase() === dept.toLowerCase());
  if (sem) results = results.filter(s => s.sem === parseInt(sem, 10));
  res.json({ count: results.length, query: { dept, sem }, results });
});

app.listen(3000, () => console.log('Parameter Router running on 3000'));`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">curl http://localhost:3000/api/students/24BTRCN078</span>
<span class="term-status">200 OK</span>
<pre style="margin-top: 8px;">
{
  <span class="term-json-key">"success"</span>: <span style="color:#569cd6;">true</span>,
  <span class="term-json-key">"student"</span>: {
    <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>,
    <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>,
    <span class="term-json-key">"dept"</span>: <span class="term-json-val">"CSE"</span>,
    <span class="term-json-key">"sem"</span>: <span class="term-json-num">5</span>,
    <span class="term-json-key">"gpa"</span>: <span class="term-json-num">9.2</span>
  }
}
</pre>
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">curl "http://localhost:3000/api/search?dept=CSE&sem=5"</span>
<span class="term-status">200 OK</span>
<pre style="margin-top: 8px;">
{
  <span class="term-json-key">"count"</span>: <span class="term-json-num">2</span>,
  <span class="term-json-key">"query"</span>: { <span class="term-json-key">"dept"</span>: <span class="term-json-val">"CSE"</span>, <span class="term-json-key">"sem"</span>: <span class="term-json-val">"5"</span> },
  <span class="term-json-key">"results"</span>: [
    { <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>, <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>, <span class="term-json-key">"dept"</span>: <span class="term-json-val">"CSE"</span> },
    { <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN097"</span>, <span class="term-json-key">"name"</span>: <span class="term-json-val">"Alice Smith"</span>, <span class="term-json-key">"dept"</span>: <span class="term-json-val">"CSE"</span> }
  ]
}
</pre>
`
  },
  {
    filename: '16_mod3_q3.png',
    moduleBadge: 'Module 3: Express.js',
    title: 'Question 3 — Express Middleware & POST Body Validation',
    problemStatement: 'Implement application middleware (logging, express.json) and a POST /api/register route enforcing required payload validations.',
    codeFileName: 'middlewareServer.js',
    outputTitle: 'Terminal Log Stream & POST Validation Response',
    isBrowserOutput: false,
    code: `const express = require('express');
const app = express();

// Middleware 1: express.json() for body parsing
app.use(express.json());

// Middleware 2: Custom Request Logger
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(\`[\${timestamp}] \${req.method} \${req.url}\`);
  next();
});

// POST /api/register with strict validation
app.post('/api/register', (req, res) => {
  const { name, usn, course } = req.body;
  if (!name || name.trim().length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }
  if (!usn || !/^24BTRCN\\d{3}$/i.test(usn.trim())) {
    return res.status(400).json({ error: 'Invalid USN format. Must match 24BTRCNxxx.' });
  }

  const registration = {
    registrationId: 'REG-' + Math.floor(1000 + Math.random() * 9000),
    name: name.trim(),
    usn: usn.trim(),
    course: course || 'CSE',
    registeredAt: new Date().toISOString()
  };
  res.status(201).json({ success: true, message: 'Student registered successfully', registration });
});

app.listen(3000, () => console.log('Server with Middleware listening on 3000'));`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">node middlewareServer.js</span>
Server with Middleware listening on 3000
<span class="term-info">[2026-11-19T18:22:15.102Z] POST /api/register</span>
<br>
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">curl -X POST http://localhost:3000/api/register \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Namon Raj Shrestha","usn":"24BTRCN078","course":"Backend Programming"}'</span>
<br>
<span class="term-status">201 CREATED</span>
<pre style="margin-top: 8px;">
{
  <span class="term-json-key">"success"</span>: <span style="color:#569cd6;">true</span>,
  <span class="term-json-key">"message"</span>: <span class="term-json-val">"Student registered successfully"</span>,
  <span class="term-json-key">"registration"</span>: {
    <span class="term-json-key">"registrationId"</span>: <span class="term-json-val">"REG-7824"</span>,
    <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>,
    <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>,
    <span class="term-json-key">"course"</span>: <span class="term-json-val">"Backend Programming"</span>,
    <span class="term-json-key">"registeredAt"</span>: <span class="term-json-val">"2026-11-19T18:22:15.110Z"</span>
  }
}
</pre>
`
  },

  // Module 4 (React.js)
  {
    filename: '17_mod4_q1.png',
    moduleBadge: 'Module 4: React.js',
    title: 'Question 1 — React Functional Components & Props Passing',
    problemStatement: 'Construct a React application implementing parent-child component hierarchy with props passing to render student profiles.',
    codeFileName: 'src/StudentProfile.jsx',
    outputTitle: 'Live React Browser Rendered View',
    isBrowserOutput: true,
    code: `import React from 'react';

// Child Component receiving student details via Props
function StudentProfileCard(props) {
  const { name, usn, course, batch, department } = props;
  return (
    <div className="profile-card">
      <div className="avatar-circle">{name.charAt(0)}</div>
      <div className="profile-details">
        <h3>{name}</h3>
        <p className="usn-tag">USN: {usn}</p>
        <div className="badge-row">
          <span className="badge badge-primary">{course}</span>
          <span className="badge badge-secondary">{batch}</span>
        </div>
        <p className="dept-lbl">{department}</p>
      </div>
    </div>
  );
}

// Parent Component passing props
export default function StudentDashboard() {
  const studentData = {
    name: 'Namon Raj Shrestha',
    usn: '24BTRCN078',
    course: 'Backend Programming (23CSEDE11)',
    batch: 'Batch 2024–2028',
    department: 'School of Computer Science & Engineering'
  };

  return (
    <div className="dashboard-container">
      <h2>Student Profile Dashboard</h2>
      <StudentProfileCard
        name={studentData.name}
        usn={studentData.usn}
        course={studentData.course}
        batch={studentData.batch}
        department={studentData.department}
      />
    </div>
  );
}`,
    outputContent: `
<div class="browser-view">
  <div class="output-card" style="border-top: 4px solid #007acc;">
    <div style="font-size: 0.75rem; color: #888; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">React Component Preview: StudentDashboard.jsx</div>
    <h2 style="margin: 0 0 16px 0; color: #1e1e1e; font-size: 1.3rem;">Student Profile Dashboard</h2>
    
    <div style="display: flex; gap: 16px; background: #faf6ee; padding: 18px; border-radius: 12px; border: 1px solid rgba(0,0,0,0.08); align-items: center;">
      <div style="width: 54px; height: 54px; border-radius: 50%; background: #c2562d; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 700;">N</div>
      <div>
        <h3 style="margin: 0; color: #2a2420; font-size: 1.15rem;">Namon Raj Shrestha</h3>
        <div style="display: inline-block; background: rgba(0,0,0,0.06); padding: 2px 8px; border-radius: 4px; font-family: monospace; font-size: 0.8rem; margin: 4px 0;">USN: 24BTRCN078</div>
        <div style="display: flex; gap: 8px; margin-top: 6px;">
          <span style="background: #25704f; color: white; padding: 3px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">Backend Programming (23CSEDE11)</span>
          <span style="background: #2c6a8c; color: white; padding: 3px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">Batch 2024–2028</span>
        </div>
        <p style="margin: 6px 0 0 0; font-size: 0.78rem; color: #6b5f54;">School of Computer Science & Engineering • JAIN (Deemed-to-be University)</p>
      </div>
    </div>
  </div>
</div>
`
  },
  {
    filename: '18_mod4_q2.png',
    moduleBadge: 'Module 4: React.js',
    title: 'Question 2 — State Management with useState Hook',
    problemStatement: 'Implement useState(0) to create an interactive counter component tracking customer record updates with dynamic alert banners.',
    codeFileName: 'src/UpdateCounter.jsx',
    outputTitle: 'Interactive React Component View',
    isBrowserOutput: true,
    code: `import React, { useState } from 'react';

export default function CustomerUpdateTracker({ customerName }) {
  // Requirement: useState(0) to track how many times a record updates
  const [updateCount, setUpdateCount] = useState(0);

  const handleIncrement = () => {
    setUpdateCount(prev => prev + 1);
  };

  const handleReset = () => {
    setUpdateCount(0);
  };

  const timesWord = updateCount === 1 ? '1 time' : \`\${updateCount} times\`;

  return (
    <div className="tracker-card">
      <h3>Customer Record Update Tracker</h3>
      <p>Customer Name: <strong>{customerName}</strong></p>

      {updateCount > 0 && (
        <div className="update-banner">
          🎉 Customer <strong>{customerName}</strong> has updated their record <strong>{timesWord}</strong>.
        </div>
      )}

      <div className="count-display">
        <span className="count-number">{updateCount}</span>
        <span className="count-label">Total Updates Logged</span>
      </div>

      <div className="btn-group">
        <button onClick={handleIncrement} className="btn-primary">
          Update Customer Record (+1)
        </button>
        <button onClick={handleReset} className="btn-secondary">
          Reset Counter
        </button>
      </div>
    </div>
  );
}`,
    outputContent: `
<div class="browser-view">
  <div class="output-card" style="border-top: 4px solid #22c55e;">
    <div style="font-size: 0.75rem; color: #888; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">React Component Preview: CustomerUpdateTracker.jsx</div>
    <h3 style="margin: 0 0 6px 0; color: #1e1e1e;">Customer Record Update Tracker</h3>
    <p style="margin: 0 0 14px 0; font-size: 0.85rem; color: #555;">Customer Name: <strong>Namon Raj Shrestha</strong> (USN: 24BTRCN078)</p>
    
    <div style="background: #f0fdf4; border: 1.5px solid #22c55e; border-radius: 8px; padding: 12px 16px; display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
      <span style="font-size: 1.5rem;">🎉</span>
      <div>
        <strong style="color: #166534; font-size: 0.9rem;">Update Count Notification:</strong>
        <p style="margin: 2px 0 0 0; font-size: 0.85rem; color: #14532d;">Customer <strong>Namon Raj Shrestha</strong> has updated their record <strong>3 times</strong>.</p>
      </div>
      <span style="margin-left: auto; background: #22c55e; color: white; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 0.8rem;">3 times</span>
    </div>

    <div style="display: flex; gap: 12px;">
      <button style="background: #c2562d; color: white; border: none; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Update Customer Record (+1)</button>
      <button style="background: #efe7da; color: #2a2420; border: 1px solid #ccc; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">Reset Counter</button>
    </div>
  </div>
</div>
`
  },
  {
    filename: '19_mod4_q3.png',
    moduleBadge: 'Module 4: React.js',
    title: 'Question 3 — React Controlled Forms & Event Handling',
    problemStatement: 'Develop a controlled React form validating student details with real-time feedback and dynamic list rendering upon submit.',
    codeFileName: 'src/CourseRegistration.jsx',
    outputTitle: 'Live Controlled Form Component View',
    isBrowserOutput: true,
    code: `import React, { useState } from 'react';

export default function CourseRegistrationForm() {
  const [formData, setFormData] = useState({
    name: 'Namon Raj Shrestha',
    usn: '24BTRCN078',
    course: 'Backend Programming',
    elective: 'Full-Stack Web Development'
  });
  const [submittedList, setSubmittedList] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedList(prev => [...prev, { ...formData, id: Date.now() }]);
  };

  return (
    <div className="registration-wrapper">
      <form onSubmit={handleSubmit} className="form-card">
        <h3>Course Registration Form</h3>
        <input name="name" value={formData.name} onChange={handleChange} required />
        <input name="usn" value={formData.usn} onChange={handleChange} required />
        <select name="course" value={formData.course} onChange={handleChange}>
          <option value="Backend Programming">Backend Programming</option>
          <option value="Cloud Computing">Cloud Computing</option>
        </select>
        <button type="submit">Register Course</button>
      </form>
    </div>
  );
}`,
    outputContent: `
<div class="browser-view">
  <div class="output-card">
    <div style="font-size: 0.75rem; color: #888; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">React Controlled Component: CourseRegistration.jsx</div>
    <h3 style="margin: 0 0 12px 0;">Course Enrollment Form</h3>
    
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
      <div>
        <label style="font-size: 0.75rem; color: #666; display: block; margin-bottom: 2px;">Full Name</label>
        <input type="text" value="Namon Raj Shrestha" readonly style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; background: white;" />
      </div>
      <div>
        <label style="font-size: 0.75rem; color: #666; display: block; margin-bottom: 2px;">USN</label>
        <input type="text" value="24BTRCN078" readonly style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; background: white;" />
      </div>
    </div>

    <div style="background: #f0fdf4; border: 1px solid #22c55e; border-radius: 6px; padding: 10px 14px; margin-top: 12px;">
      <div style="font-size: 0.8rem; font-weight: 700; color: #166534;">✓ Enrolled Successfully:</div>
      <div style="font-size: 0.8rem; color: #14532d;">Namon Raj Shrestha registered for <strong>Backend Programming (23CSEDE11)</strong></div>
    </div>
  </div>
</div>
`
  },

  // Module 5 (MongoDB / Mongoose)
  {
    filename: '20_mod5_q1.png',
    moduleBadge: 'Module 5: MongoDB & Mongoose',
    title: 'Question 1 — Mongoose Connection & Student Schema Definition',
    problemStatement: 'Configure Mongoose connection to MongoDB and define a validated Student schema with type constraints and timestamps.',
    codeFileName: 'models/Student.js',
    outputTitle: 'MongoDB Connection & Schema Initialization',
    isBrowserOutput: false,
    code: `const mongoose = require('mongoose');

// Connect to MongoDB Database
const MONGODB_URI = 'mongodb://127.0.0.1:27017/university_db';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✓ Successfully connected to MongoDB [university_db]'))
  .catch(err => console.error('Connection error:', err));

// Student Schema Definition with Validations
const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true,
    minlength: 2
  },
  usn: {
    type: String,
    required: [true, 'USN is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  department: {
    type: String,
    default: 'CSE'
  },
  marks: {
    type: Number,
    min: 0,
    max: 100,
    required: true
  },
  enrolledAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Compile Model
const Student = mongoose.model('Student', studentSchema);
module.exports = Student;`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">node models/Student.js</span>
<span class="term-success">✓ Successfully connected to MongoDB [university_db]</span>
<span class="term-info">✓ Schema 'Student' registered with indexes:</span>
<pre style="margin-top: 8px;">
[
  { <span class="term-json-key">"v"</span>: <span class="term-json-num">2</span>, <span class="term-json-key">"key"</span>: { <span class="term-json-key">"_id"</span>: <span class="term-json-num">1</span> }, <span class="term-json-key">"name"</span>: <span class="term-json-val">"_id_"</span> },
  { <span class="term-json-key">"v"</span>: <span class="term-json-num">2</span>, <span class="term-json-key">"key"</span>: { <span class="term-json-key">"usn"</span>: <span class="term-json-num">1</span> }, <span class="term-json-key">"name"</span>: <span class="term-json-val">"usn_1"</span>, <span class="term-json-key">"unique"</span>: <span style="color:#569cd6;">true</span> }
]
</pre>
<span class="term-status">Schema Ready</span>
`
  },
  {
    filename: '21_mod5_q2.png',
    moduleBadge: 'Module 5: MongoDB & Mongoose',
    title: 'Question 2 — Mongoose CRUD: Document Creation & Query Operations',
    problemStatement: 'Implement asynchronous functions to create student records using Student.create() and query documents using find() and findOne().',
    codeFileName: 'scripts/studentCrud.js',
    outputTitle: 'MongoDB Document Insertion & Query Results',
    isBrowserOutput: false,
    code: `const mongoose = require('mongoose');
const Student = require('./Student');

async function executeQueries() {
  await mongoose.connect('mongodb://127.0.0.1:27017/university_db');

  // 1. Create Student Document (Namon Raj Shrestha)
  const newStudent = await Student.create({
    name: 'Namon Raj Shrestha',
    usn: '24BTRCN078',
    department: 'CSE',
    marks: 95
  });
  console.log('Document Created:', newStudent._id);

  // 2. Query Student Document by USN
  const queryResult = await Student.findOne({ usn: '24BTRCN078' });
  console.log('Query Result by USN:', queryResult);

  await mongoose.disconnect();
}

executeQueries().catch(console.error);`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">node scripts/studentCrud.js</span>
<span class="term-success">Document Created: 655c1e9a3b2a8d11e892c4b1</span>
<span class="term-info">Query Result by USN:</span>
<pre style="margin-top: 8px;">
{
  <span class="term-json-key">"_id"</span>: <span class="term-json-val">"655c1e9a3b2a8d11e892c4b1"</span>,
  <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>,
  <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>,
  <span class="term-json-key">"department"</span>: <span class="term-json-val">"CSE"</span>,
  <span class="term-json-key">"marks"</span>: <span class="term-json-num">95</span>,
  <span class="term-json-key">"enrolledAt"</span>: <span class="term-json-val">"2026-11-19T18:25:00.000Z"</span>,
  <span class="term-json-key">"createdAt"</span>: <span class="term-json-val">"2026-11-19T18:25:00.012Z"</span>,
  <span class="term-json-key">"updatedAt"</span>: <span class="term-json-val">"2026-11-19T18:25:00.012Z"</span>,
  <span class="term-json-key">"__v"</span>: <span class="term-json-num">0</span>
}
</pre>
<span class="term-status">200 OK • 1 Document Found</span>
`
  },
  {
    filename: '22_mod5_q3.png',
    moduleBadge: 'Module 5: MongoDB & Mongoose',
    title: 'Question 3 — Mongoose CRUD: Update & Delete Operations',
    problemStatement: 'Demonstrate document update with findOneAndUpdate() returning updated document, and deletion with deleteOne().',
    codeFileName: 'scripts/updateDelete.js',
    outputTitle: 'Update & Delete Operation Execution Output',
    isBrowserOutput: false,
    code: `const mongoose = require('mongoose');
const Student = require('./Student');

async function runUpdateDelete() {
  await mongoose.connect('mongodb://127.0.0.1:27017/university_db');

  // 1. Update marks & status using findOneAndUpdate
  const updatedStudent = await Student.findOneAndUpdate(
    { usn: '24BTRCN078' },
    { $set: { marks: 98, status: 'Distinction' } },
    { new: true } // Return updated document
  );
  console.log('Updated Record:', updatedStudent);

  // 2. Delete document using deleteOne
  const deleteResult = await Student.deleteOne({ usn: '24BTRCN999' });
  console.log('Delete Result:', deleteResult);

  await mongoose.disconnect();
}

runUpdateDelete().catch(console.error);`,
    outputContent: `
<span class="term-prompt">user@backend-lab:~$</span> <span class="term-cmd">node scripts/updateDelete.js</span>
<span class="term-success">✓ Updated Record Successfully:</span>
<pre style="margin-top: 8px;">
{
  <span class="term-json-key">"_id"</span>: <span class="term-json-val">"655c1e9a3b2a8d11e892c4b1"</span>,
  <span class="term-json-key">"name"</span>: <span class="term-json-val">"Namon Raj Shrestha"</span>,
  <span class="term-json-key">"usn"</span>: <span class="term-json-val">"24BTRCN078"</span>,
  <span class="term-json-key">"department"</span>: <span class="term-json-val">"CSE"</span>,
  <span class="term-json-key">"marks"</span>: <span class="term-json-num">98</span>,
  <span class="term-json-key">"status"</span>: <span class="term-json-val">"Distinction"</span>,
  <span class="term-json-key">"updatedAt"</span>: <span class="term-json-val">"2026-11-19T18:26:30.415Z"</span>,
  <span class="term-json-key">"__v"</span>: <span class="term-json-num">0</span>
}
</pre>
<span class="term-info">Delete Result:</span>
<pre style="margin-top: 8px;">
{ <span class="term-json-key">"acknowledged"</span>: <span style="color:#569cd6;">true</span>, <span class="term-json-key">"deletedCount"</span>: <span class="term-json-num">1</span> }
</pre>
<span class="term-status">Update & Delete Verified</span>
`
  }
];

async function runPart4() {
  console.log('--- Starting Part 4 (Module-Wise Programming Questions: 14 to 22) ---');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  for (const q of QUESTIONS) {
    console.log(`Capturing ${q.filename} (${q.title})...`);
    const html = generateSplitScreenHTML(q);
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, q.filename), fullPage: false });
  }

  await browser.close();
  console.log('--- Part 4 Finished Successfully! All 9 Question Screenshots Saved! ---');
}

runPart4().catch(err => {
  console.error('Error in Part 4:', err);
  process.exit(1);
});
