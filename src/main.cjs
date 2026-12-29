const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, shell } = require('electron');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');
const agent = require('./agent.cjs');
const { fetchPosting, parseUrl } = require('./posting.cjs');
const { exportDrafts, prepareOnePageResume, readResume } = require('./documents.cjs');
const { store, validApplication, validSettings } = require('./workspace.cjs');

const entry = path.join(__dirname, 'index.html');
const entryUrl = pathToFileURL(entry).href;
const windowColors = {
  light: { background: '#f5f6fa', controls: { color: '#ffffff', symbolColor: '#354057', height: 42 } },
  dark: { background: '#12141b', controls: { color: '#1a1d27', symbolColor: '#e8ecf7', height: 42 } },
};
let window;
let windowTheme = 'light';
let serverProcess;
let runnerCheck;
let operation;

async function findRunner() {
  let status = await agent.status();
  if (status.connected || process.platform !== 'win32' || !process.env.LOCALAPPDATA) return status;
  const binary = path.join(process.env.LOCALAPPDATA, 'Programs', 'Ollama', 'ollama.exe');
  if (!existsSync(binary)) return status;
  if (!serverProcess) {
    serverProcess = spawn(binary, ['serve'], {
      windowsHide: true, stdio: 'ignore', env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434', OLLAMA_NO_CLOUD: '1' },
    });
    serverProcess.once('error', () => { serverProcess = null; });
    serverProcess.once('exit', () => { serverProcess = null; });
  }
  for (let attempt = 0; attempt < 16; attempt++) {
    await delay(750);
    status = await agent.status();
    if (status.connected || !serverProcess) break;
  }
  return status;
}

function startRunner() {
  runnerCheck ??= findRunner().finally(() => { runnerCheck = null; });
  return runnerCheck;
}

function createWindow() {
  window = new BrowserWindow({
    width: 1390, height: 980, minWidth: 780, minHeight: 600, show: false, backgroundColor: windowColors.light.background, icon: path.join(__dirname, 'app.ico'),
    titleBarStyle: 'hidden', titleBarOverlay: windowColors.light.controls,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => { window = null; });
  window.loadFile(entry);
}

function applyWindowTheme(theme) {
  if (theme === windowTheme) return;
  const { background, controls } = windowColors[theme];
  window.setBackgroundColor(background);
  if (process.platform === 'win32' || process.platform === 'linux') window.setTitleBarOverlay(controls);
  windowTheme = theme;
}

async function printPdf(html) {
  const printer = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try {
    await printer.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    return await printer.webContents.printToPDF({ preferCSSPageSize: true });
  } finally { printer.destroy(); }
}

async function runOperation(event, work) {
  if (operation) throw new Error('A model operation is already in progress.');
  const controller = new AbortController();
  operation = controller;
  try {
    const progress = (value) => {
      if (!event.sender.isDestroyed()) event.sender.send('model:progress', value);
    };
    return await work(controller.signal, progress);
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Canceled.');
    if (error.name === 'TimeoutError') throw new Error('The local model took too long to respond.');
    throw error;
  } finally { operation = null; }
}

function register() {
  const folder = path.join(app.getPath('documents'), 'UniversalCV');
  const desktopExports = path.join(app.getPath('desktop'), 'UniversalCV Exports');
  const workspace = store(path.join(app.getPath('userData'), 'workspace.json'), folder);
  const handle = (channel, callback) => ipcMain.handle(channel, (event, ...args) => {
    if (event.sender !== window?.webContents || event.senderFrame?.url !== entryUrl) throw new Error('Unrecognized application frame.');
    return callback(event, ...args);
  });
  handle('workspace:load', async () => {
    const saved = await workspace.load();
    applyWindowTheme(saved.settings.theme);
    return saved;
  });
  handle('workspace:save', (_event, value) => {
    applyWindowTheme(value?.settings?.theme === 'dark' ? 'dark' : 'light');
    return workspace.save(value);
  });
  handle('model:status', startRunner);
  handle('model:download', (event) => runOperation(event, (signal, progress) => agent.pullRecommended(signal, progress)));
  handle('model:cancel', () => operation?.abort());
  handle('model:generate', (event, settings, application, base) => runOperation(event, (signal, progress) => agent.generate(
    validSettings(settings, folder), validApplication(application), { text: String(base?.text || '').slice(0, 14000) },
    AbortSignal.any([signal, AbortSignal.timeout(12 * 60_000)]), progress,
  )));
  handle('model:revise', (event, settings, application, base, instruction, target) => runOperation(event, (signal, progress) => agent.revise(
    validSettings(settings, folder), validApplication(application), { text: String(base?.text || '').slice(0, 14000) },
    String(instruction || '').slice(0, 3000), target, AbortSignal.any([signal, AbortSignal.timeout(12 * 60_000)]), progress,
  )));
  handle('posting:import', (_event, url) => fetchPosting(String(url).trim().slice(0, 2400)));
  handle('posting:open', (_event, url) => shell.openExternal(parseUrl(String(url).slice(0, 2400)).href));
  handle('posting:paste', () => clipboard.readText().trim().slice(0, 14001));
  handle('resume:import', async () => {
    const result = await dialog.showOpenDialog(window, {
      title: 'Choose your base resume', properties: ['openFile'],
      filters: [{ name: 'Resume documents', extensions: ['pdf', 'docx', 'txt', 'md'] }],
    });
    return result.canceled ? null : readResume(result.filePaths[0]);
  });
  handle('folder:choose', async (_event, current) => {
    const result = await dialog.showOpenDialog(window, {
      title: 'Choose an export folder', defaultPath: validSettings({ directory: current }, folder).directory,
      properties: ['openDirectory', 'createDirectory'],
    });
    return result.canceled ? null : result.filePaths[0];
  });
  handle('drafts:export', async (_event, settings, application) => {
    const preferences = validSettings(settings, folder);
    const fallback = path.resolve(preferences.directory) === path.resolve(folder) ? desktopExports : undefined;
    const { base } = await workspace.load();
    let compacted = false;
    const location = await exportDrafts(preferences, validApplication(application), printPdf, fallback, async (text, format) => {
      const result = await prepareOnePageResume(text, format, base.templatePath, printPdf);
      compacted = result.compacted;
      return result.bytes;
    });
    return { location, compacted, fallbackDirectory: fallback && path.dirname(location) === fallback ? fallback : null };
  });
  handle('folder:open', async (_event, id) => {
    const data = await workspace.load();
    const location = data.applications.find((application) => application.id === id)?.exportFolder;
    if (!location) return;
    const error = await shell.openPath(location);
    if (error) throw new Error('The export folder could not be opened.');
  });
  handle('ollama:website', () => shell.openExternal('https://ollama.com/download/windows'));
}

app.setName('UniversalCV');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    register();
    createWindow();
    startRunner();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { operation?.abort(); serverProcess?.kill(); });
}
