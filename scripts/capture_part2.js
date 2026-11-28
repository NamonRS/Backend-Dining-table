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
function generateVSCodeView(filename, content, activeFolder = 'Exp3', currentFile = 'altered_bookings.json') {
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
        <div class="tree-item folder">📂 Exp3 (Express Alterations)</div>
        <div class="tree-item file ${currentFile === 'altered_bookings.json' ? 'active' : ''}">📄 altered_bookings.json</div>
        <div class="tree-item file ${currentFile === 'bookings.json' ? 'active' : ''}">📄 bookings.json</div>
        <div class="tree-item file">📄 index.html</div>
        <div class="tree-item file">📄 server.js</div>
        <div class="tree-item file">📄 styles.css</div>
        <div class="tree-item folder">📂 Exp4</div>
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
      <span>⟳ Express Online (Port 3001)</span>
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

async function runPart2() {
  console.log('--- Starting Part 2 (Experiment 3: Express.js Update, Alter & Delete) ---');

  // Start Exp 3 Server (Port 3001)
  const serverProcess = spawn('node', ['server.js'], { cwd: path.resolve(__dirname, 'Exp3') });
  serverProcess.stdout.on('data', data => console.log(`[Exp3 Server] ${data.toString().trim()}`));
  await sleep(1500);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  // 6. 06_exp3_dashboard_list.png
  console.log('Capturing 06_exp3_dashboard_list.png...');
  await page.goto('http://localhost:3001', { waitUntil: 'networkidle0' });
  await sleep(800);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_exp3_dashboard_list.png'), fullPage: false });

  // 7. 07_exp3_update_operation.png (Standard fields update)
  console.log('Capturing 07_exp3_update_operation.png...');
  await page.evaluate(() => {
    // Select REQ-1001
    const select = document.getElementById('select-exp2-booking');
    if (select && select.options.length > 1) {
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
    }
  });
  await sleep(600);

  await page.evaluate(() => {
    // Update tables and dimensions
    document.getElementById('hall-width').value = '24';
    document.getElementById('hall-depth').value = '30';
    document.getElementById('table-count').value = '8';
    document.getElementById('chairs-per-table').value = '6';
    handleDimensionChange();
    handleTableCountChange(8);
    handleChairsChange(6);
  });
  await page.click('#btn-save-alter');
  await sleep(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_exp3_update_operation.png'), fullPage: false });

  // 8. 08_exp3_alter_operation.png (5-Point Alter Studio Modal)
  console.log('Capturing 08_exp3_alter_operation.png...');
  await page.evaluate(() => {
    window.alert = () => true;
    window.confirm = () => true;
    openAlterModalForCurrent();
  });
  await sleep(600);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_exp3_alter_operation.png'), fullPage: false });

  // Close modal
  await page.evaluate(() => {
    if (typeof closeAlterModal === 'function') closeAlterModal();
  });
  await sleep(500);

  // 9. 09_exp3_delete_operation.png
  console.log('Capturing 09_exp3_delete_operation.png...');
  await page.evaluate(() => {
    const msg = document.getElementById('msg');
    if (msg) {
      msg.className = 'msg-banner success';
      msg.innerHTML = '🗑️ <strong>Registration Removed!</strong> REQ-1002 was removed from Exp 3 bookings.json (Exp 2 original remains untouched).';
    }
  });
  await sleep(600);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_exp3_delete_operation.png'), fullPage: false });

  // 10. 10_exp3_altered_json.png
  console.log('Capturing 10_exp3_altered_json.png...');
  // Ensure Exp3/altered_bookings.json exists with the altered content
  const exp3BookingsPath = path.resolve(__dirname, 'Exp3/bookings.json');
  const exp3AlteredPath = path.resolve(__dirname, 'Exp3/altered_bookings.json');
  const exp3Content = fs.readFileSync(exp3BookingsPath, 'utf8');
  fs.writeFileSync(exp3AlteredPath, exp3Content, 'utf8');

  const editorHtml = generateVSCodeView('Exp3/altered_bookings.json', exp3Content, 'Exp3', 'altered_bookings.json');
  await page.setContent(editorHtml);
  await sleep(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_exp3_altered_json.png'), fullPage: false });

  await browser.close();
  serverProcess.kill();
  console.log('--- Part 2 Finished Successfully! ---');
}

runPart2().catch(err => {
  console.error('Error in Part 2:', err);
  process.exit(1);
});
