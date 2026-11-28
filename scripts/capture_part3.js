const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.resolve(__dirname, 'report_screenshots');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Generate VS Code Editor Mock HTML
function generateVSCodeView(filename, content, activeFolder = 'Exp4', currentFile = 'customers.json') {
  const lines = content.split('\n');
  const highlightedLines = lines.map((line, idx) => {
    let colored = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    colored = colored.replace(/"([^"]+)":/g, '<span style="color: #9cdcfe;">"$1"</span>:');
    colored = colored.replace(/: "([^"]*)"/g, ': <span style="color: #ce9178;">"$1"</span>');
    colored = colored.replace(/: (\d+)/g, ': <span style="color: #b5cea8;">$1</span>');
    colored = colored.replace(/: (true|false|null)/g, ': <span style="color: #569cd6;">$1</span>');

    return `<tr><td class="line-num">${idx + 1}</td><td class="line-code">${colored}</td></tr>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=Segoe+UI:wght@400;600&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #1e1e1e; color: #d4d4d4; font-family: 'Segoe UI', sans-serif; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    .titlebar { background: #323233; height: 32px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; font-size: 12px; color: #cccccc; border-bottom: 1px solid #252526; }
    .titlebar-center { font-weight: 500; color: #9da0a5; }
    .main-layout { flex: 1; display: flex; height: calc(100vh - 54px); }
    .activity-bar { width: 48px; background: #333333; display: flex; flex-direction: column; align-items: center; padding-top: 10px; gap: 16px; border-right: 1px solid #252526; }
    .activity-icon { font-size: 20px; opacity: 0.7; }
    .activity-icon.active { opacity: 1; border-left: 2px solid #ffffff; padding-left: 10px; }
    .sidebar { width: 260px; background: #252526; border-right: 1px solid #1e1e1e; font-size: 13px; color: #cccccc; display: flex; flex-direction: column; }
    .sidebar-header { padding: 10px 16px; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #8e8e8e; display: flex; justify-content: space-between; }
    .file-tree { padding: 4px 8px; font-family: 'Segoe UI', sans-serif; }
    .tree-item { padding: 4px 8px; display: flex; align-items: center; gap: 6px; border-radius: 4px; }
    .tree-item.folder { font-weight: 600; color: #e1e1e1; }
    .tree-item.file { padding-left: 24px; color: #cccccc; }
    .tree-item.file.active { background: #37373d; color: #ffffff; font-weight: 500; }
    .editor-container { flex: 1; display: flex; flex-direction: column; background: #1e1e1e; }
    .tabs-bar { background: #252526; display: flex; height: 35px; border-bottom: 1px solid #1e1e1e; }
    .tab { background: #1e1e1e; color: #ffffff; padding: 0 16px; display: flex; align-items: center; gap: 8px; font-size: 13px; border-top: 2px solid #007acc; border-right: 1px solid #252526; }
    .breadcrumbs { height: 24px; background: #1e1e1e; border-bottom: 1px solid #282828; display: flex; align-items: center; padding: 0 16px; font-size: 11px; color: #8e8e8e; gap: 6px; }
    .code-scroll { flex: 1; overflow-y: auto; padding: 12px 0; font-family: 'Fira Code', Consolas, monospace; font-size: 14px; line-height: 1.5; }
    table { border-collapse: collapse; width: 100%; }
    .line-num { width: 50px; text-align: right; padding-right: 18px; color: #858585; user-select: none; font-size: 12px; }
    .line-code { padding-left: 10px; white-space: pre-wrap; word-break: break-all; }
    .statusbar { height: 22px; background: #007acc; color: #ffffff; display: flex; align-items: center; justify-content: space-between; padding: 0 10px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="titlebar">
    <div style="display:flex; gap:6px;">
      <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:#ed655a;"></span>
      <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:#e0c439;"></span>
      <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:#72be47;"></span>
    </div>
    <div class="titlebar-center">
      ${filename} - Backend Programming (23CSEDE11) - Visual Studio Code
    </div>
    <div style="font-size:11px; color:#aaa;">Namon Raj Shrestha • 24BTRCN078</div>
  </div>

  <div class="main-layout">
    <div class="activity-bar">
      <div class="activity-icon active">📁</div>
      <div class="activity-icon">🔍</div>
      <div class="activity-icon">⑂</div>
      <div class="activity-icon">▷</div>
      <div class="activity-icon">⚙️</div>
    </div>

    <div class="sidebar">
      <div class="sidebar-header">
        <span>Explorer: Backend Programming</span>
        <span>•••</span>
      </div>
      <div class="file-tree">
        <div class="tree-item folder">📂 Exp1</div>
        <div class="tree-item folder">📂 Exp2</div>
        <div class="tree-item folder">📂 Exp3</div>
        <div class="tree-item folder">📂 Exp4 (React & Express System)</div>
        <div class="tree-item file">📄 CustomerManager.js</div>
        <div class="tree-item file ${currentFile === 'customers.json' ? 'active' : ''}">📄 customers.json</div>
        <div class="tree-item file">📄 index.html</div>
        <div class="tree-item file">📄 package.json</div>
        <div class="tree-item file">📄 server.js</div>
        <div class="tree-item file">📄 styles.css</div>
        <div class="tree-item folder">📂 report_screenshots</div>
      </div>
    </div>

    <div class="editor-container">
      <div class="tabs-bar">
        <div class="tab">
          <span style="color:#e5c07b;">{ }</span>
          <span>${currentFile}</span>
          <span style="margin-left:8px; opacity:0.6; font-size:12px;">×</span>
        </div>
      </div>

      <div class="breadcrumbs">
        <span>Backend Programming</span>
        <span>›</span>
        <span>${activeFolder}</span>
        <span>›</span>
        <span style="color:#ffffff;">${currentFile}</span>
      </div>

      <div class="code-scroll">
        <table>
          <tbody>
            ${highlightedLines}
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="statusbar">
    <div style="display:flex; gap:16px;">
      <span>main*</span>
      <span>⟳ React App Synced</span>
      <span>0 errors, 0 warnings</span>
    </div>
    <div style="display:flex; gap:16px;">
      <span>Ln ${lines.length}, Col 1</span>
      <span>Spaces: 2</span>
      <span>UTF-8</span>
      <span>JSON</span>
      <span>Prettier</span>
    </div>
  </div>
</body>
</html>
`;
}

async function runPart3() {
  console.log('--- Starting Part 3 (Experiment 4: React.js Update Count & Thank You Message) ---');

  // Pre-seed Exp4/customers.json with customer Namon Raj Shrestha so the React UI opens populated
  const sampleCustomer = [
    {
      custId: "CUST001",
      reqId: "CUST001",
      username: "namonshrestha",
      name: "Namon Raj Shrestha",
      phone: "7676351569",
      date: "2026-11-25",
      day: "Wednesday",
      hallDimension: "20m × 24m",
      hallWidth: 20,
      hallLength: 24,
      tables: 6,
      chairs: 4,
      shapeFilter: "mixed",
      floorLevel: "Floor 1",
      updateCount: 0,
      editCount: 0,
      status: "confirmed",
      createdAt: new Date().toISOString(),
      alterationLog: []
    }
  ];
  fs.writeFileSync(path.resolve(__dirname, 'Exp4/customers.json'), JSON.stringify(sampleCustomer, null, 2), 'utf8');
  fs.writeFileSync(path.resolve(__dirname, 'Exp4/bookings.json'), JSON.stringify(sampleCustomer, null, 2), 'utf8');

  // Start Exp 4 Server
  const serverProcess = spawn('node', ['server.js'], { cwd: path.resolve(__dirname, 'Exp4') });
  serverProcess.stdout.on('data', data => console.log(`[Exp4 Server] ${data.toString().trim()}`));
  await sleep(1500);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  // 11. 11_exp4_react_ui.png
  console.log('Capturing 11_exp4_react_ui.png...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await sleep(1200); // Allow React to hydrate and render
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_exp4_react_ui.png'), fullPage: false });

  // 12. 12_exp4_update_count_thankyou.png
  console.log('Capturing 12_exp4_update_count_thankyou.png...');
  // Click on "Update Record" button in directory or switch to update mode
  await page.evaluate(() => {
    // Click on Update button for CUST001
    const updateBtns = document.querySelectorAll('.btn-alter');
    if (updateBtns.length > 0) {
      updateBtns[0].click();
    }
  });
  await sleep(600);

  // Perform update by clicking the update record button
  await page.click('#btn-update-customer');
  await sleep(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_exp4_update_count_thankyou.png'), fullPage: false });

  // 13. 13_exp4_customers_json.png
  console.log('Capturing 13_exp4_customers_json.png...');
  const exp4Content = fs.readFileSync(path.resolve(__dirname, 'Exp4/customers.json'), 'utf8');
  const editorHtml = generateVSCodeView('Exp4/customers.json', exp4Content, 'Exp4', 'customers.json');
  await page.setContent(editorHtml);
  await sleep(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_exp4_customers_json.png'), fullPage: false });

  await browser.close();
  serverProcess.kill();
  console.log('--- Part 3 Finished Successfully! ---');
}

runPart3().catch(err => {
  console.error('Error in Part 3:', err);
  process.exit(1);
});
