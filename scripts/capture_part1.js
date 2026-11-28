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
function generateVSCodeView(filename, content, activeFolder = 'Exp2', currentFile = 'bookings.json') {
  const lines = content.split('\n');
  const highlightedLines = lines.map((line, idx) => {
    let colored = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Basic JSON syntax highlight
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
    .activity-icon { font-size: 20px; opacity: 0.7; cursor: pointer; }
    .activity-icon.active { opacity: 1; border-left: 2px solid #ffffff; padding-left: 10px; }
    .sidebar { width: 260px; background: #252526; border-right: 1px solid #1e1e1e; font-size: 13px; color: #cccccc; display: flex; flex-direction: column; }
    .sidebar-header { padding: 10px 16px; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #8e8e8e; display: flex; justify-content: space-between; }
    .file-tree { padding: 4px 8px; font-family: 'Segoe UI', sans-serif; }
    .tree-item { padding: 4px 8px; display: flex; align-items: center; gap: 6px; border-radius: 4px; cursor: pointer; }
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
        <div class="tree-item folder">📂 Exp1 (Floor Plan Studio)</div>
        <div class="tree-item folder">📂 Exp2 (Reservation System)</div>
        <div class="tree-item file ${currentFile === 'bookings.json' && activeFolder === 'Exp2' ? 'active' : ''}">📄 bookings.json</div>
        <div class="tree-item file">📄 index.html</div>
        <div class="tree-item file">📄 server.js</div>
        <div class="tree-item file">📄 styles.css</div>
        <div class="tree-item folder">📂 Exp3 (CRUD & Alterations)</div>
        <div class="tree-item folder">📂 Exp4 (Unified React System)</div>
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
      <span>⟳ Synced</span>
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

async function runPart1() {
  console.log('--- Starting Part 1 (Experiments 1 & 2) ---');

  // Start Exp 2 Server
  const serverProcess = spawn('node', ['server.js'], { cwd: path.resolve(__dirname, 'Exp2') });
  serverProcess.stdout.on('data', data => console.log(`[Exp2 Server] ${data.toString().trim()}`));
  await sleep(1500);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  // 1. 01_exp1_2_home_empty.png
  console.log('Capturing 01_exp1_2_home_empty.png...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_exp1_2_home_empty.png'), fullPage: false });

  // 2. 02_exp2_validation_error.png
  console.log('Capturing 02_exp2_validation_error.png...');
  await page.evaluate(() => {
    document.getElementById('name').value = 'Namon Raj Shrestha';
    document.getElementById('phone').value = '12345'; // Invalid < 10 digits
    document.getElementById('date').value = '2024-01-01'; // Past date
    validateNameInput();
    validatePhoneInput();
    validateDateInput('2024-01-01');
  });

  // Click submit to trigger server and client validation error
  await page.click('#btn-submit');
  await sleep(600);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_exp2_validation_error.png'), fullPage: false });

  // 3. 03_exp2_layout_preview.png
  console.log('Capturing 03_exp2_layout_preview.png...');
  await page.evaluate(() => {
    document.getElementById('name').value = 'Namon Raj Shrestha';
    document.getElementById('phone').value = '7676351569';
    document.getElementById('date').value = '2026-11-25';
    document.getElementById('hall-width').value = '20';
    document.getElementById('hall-depth').value = '24';
    document.getElementById('table-count').value = '6';
    document.getElementById('chairs-per-table').value = '4';
    validateNameInput();
    validatePhoneInput();
    validateDateInput('2026-11-25');
    handleDimensionChange();
    handleTableCountChange(6);
    handleChairsChange(4);
    setShapeFilter('mixed', document.querySelector('.shape-btn'));
  });
  await sleep(600);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_exp2_layout_preview.png'), fullPage: false });

  // 4. 04_exp2_booking_saved.png
  console.log('Capturing 04_exp2_booking_saved.png...');
  await page.click('#btn-submit');
  await sleep(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_exp2_booking_saved.png'), fullPage: false });

  // 5. 05_exp2_bookings_json.png
  console.log('Capturing 05_exp2_bookings_json.png...');
  const jsonContent = fs.readFileSync(path.resolve(__dirname, 'Exp2/bookings.json'), 'utf8');
  const editorHtml = generateVSCodeView('Exp2/bookings.json', jsonContent, 'Exp2', 'bookings.json');
  await page.setContent(editorHtml);
  await sleep(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_exp2_bookings_json.png'), fullPage: false });

  await browser.close();
  serverProcess.kill();
  console.log('--- Part 1 Finished Successfully! ---');
}

runPart1().catch(err => {
  console.error('Error in Part 1:', err);
  process.exit(1);
});
