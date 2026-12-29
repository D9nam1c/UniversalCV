const api = window.universalCV;
const byId = (id) => document.getElementById(id);
const glyphs = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moonStars: '<path d="M19.5 15.5a8 8 0 0 1-11-11A8.5 8.5 0 1 0 19.5 15.5Z"/><path d="M16 3v5m-2.5-2.5h5M21 9v3m-1.5-1.5h3"/>',
  brand: '<path d="M4 5.5 11.8 3 20 5.5v9l-8.2 4L4 14.5z"/><path d="m4 9 7.8 3L20 9M11.8 12v6.5"/><path d="M6 18.2 11.8 21l6.2-3"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  stack: '<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10m-5-13h6m-6 4h6"/>',
  file: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M13 2v7h7M8 13h8m-8 4h6"/>',
  shield: '<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10z"/><path d="m9 12 2 2 4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2h1.4l.5 2.5 2 .8 2.2-1.3 2 2-1.3 2.2.8 2 2.5.5v2.7l-2.5.5-.8 2 1.3 2.2-2 2-2.2-1.3-2 .8-.5 2.5h-2.7l-.5-2.5-2-.8-2.2 1.3-2-2 1.3-2.2-.8-2-2.5-.5v-2.7l2.5-.5.8-2L4 6l2-2 2.2 1.3 2-.8.5-2.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a21 21 0 0 0 18 0m-9 0v3"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 .8l4-4a4 4 0 0 0-5.7-5.7l-2.2 2.2m2 4.7a4 4 0 0 0-6-.8l-4 4a4 4 0 0 0 5.7 5.7l2.2-2.2"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  sparkles: '<path d="m10 2 1.9 5.9L18 10l-6.1 2.1L10 18l-2-5.9L2 10l6-2.1L10 2zm9 11 1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.8z"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  chat: '<path d="M20.5 11.4a8.6 8.6 0 0 1-8.9 8.4 10 10 0 0 1-3.5-.7L4 20l.9-3.7a7.9 7.9 0 0 1-1.5-4.9A8.6 8.6 0 0 1 12 3a8.6 8.6 0 0 1 8.5 8.4z"/><path d="M8 11h8m-8 3h5"/>',
  send: '<path d="m4 11 16-7-7 16-2.2-6.8L4 11zm6.8 2.2L20 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
  pen: '<path d="m13 6 5 5m-13 8 1-5 10-10a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L10 18zm-1 2h16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M6.5 7a7 7 0 0 1 11-1L20 9m-16 6 2.5 3a7 7 0 0 0 11-1"/>',
};

function paintIcon(element, name = element.dataset.icon) {
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;
  return element;
}

document.querySelectorAll('[data-icon]').forEach((element) => paintIcon(element));

const emptyApplication = () => ({
  id: '', role: '', company: '', url: '', description: '', resume: '', letter: '', generatedAt: '',
  updatedAt: '', exportFolder: '', messages: [], proposal: null,
});
const appFields = { jobUrl: 'url', jobDescription: 'description', jobRole: 'role', jobCompany: 'company' };
const settingFields = {
  settingModel: 'model', settingReasoning: 'reasoning', settingTone: 'tone', settingResumeLength: 'resumeLength',
  settingLetterLength: 'letterLength', settingDirectory: 'directory', settingFormat: 'format',
};
const recommendedModel = 'qwen3:8b';
const ready = () => current().generatedAt && Boolean(current().resume.trim() && current().letter.trim());
let data;
let available;
let view = 'workspace';
let activeTab = 'resume';
let working = '';
let importing = false;
let exporting = false;
let baseFile = '';
let baseTemplate = '';
let toastTimer;
let revisionRequest = '';

function current() { return data.applications.find(({ id }) => id === data.activeId) || emptyApplication(); }

function remember(application) {
  if (!application.id) {
    application.id = crypto.randomUUID();
    data.applications.push(application);
    data.activeId = application.id;
  }
  application.updatedAt = new Date().toISOString();
  persist();
}

function persist() {
  return api.save(data).catch((error) => {
    toast(`Workspace could not be saved. ${detail(error)}`, 8500);
    return false;
  });
}

function renderTheme() {
  document.documentElement.dataset.theme = data.settings.theme;
  for (const button of document.querySelectorAll('[data-set-theme]')) {
    button.setAttribute('aria-pressed', String(button.dataset.setTheme === data.settings.theme));
  }
}

function detail(error) {
  return (error?.message || String(error)).replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '');
}

function toast(text, duration = 4000) {
  clearTimeout(toastTimer);
  byId('toast').textContent = text;
  byId('toast').hidden = false;
  toastTimer = setTimeout(() => { byId('toast').hidden = true; }, duration);
}

function notice(id, text = '', kind = '') {
  const element = byId(id);
  element.textContent = text;
  element.classList.toggle('error', kind === 'error');
  element.classList.toggle('success', kind === 'success');
  if (id !== 'chatFeedback') element.hidden = !text;
}

function updateCount() {
  const amount = byId('jobDescription').value.length;
  byId('characterCount').textContent = `${amount.toLocaleString()} character${amount === 1 ? '' : 's'}`;
}

function renderBase() {
  byId('baseName').textContent = data.base.text ? data.base.name || 'Pasted resume' : 'Add your resume';
  byId('baseMeta').textContent = data.base.templatePath ? 'Original Word layout available' : data.base.text ? 'Add an editable DOCX to preserve layout' : 'PDF, DOCX, TXT, or pasted text';
  byId('baseButtonLabel').textContent = data.base.text ? 'Edit resume' : 'Add resume';
}

function renderDraft() {
  const app = current();
  const drafted = Boolean(app.generatedAt);
  for (const [tab, id] of [['resume', 'resumeTab'], ['letter', 'letterTab']]) {
    const selected = tab === activeTab;
    byId(id).classList.toggle('selected', selected);
    byId(id).setAttribute('aria-selected', String(selected));
    byId(id).tabIndex = selected ? 0 : -1;
  }
  byId('draftPanel').setAttribute('aria-labelledby', activeTab === 'resume' ? 'resumeTab' : 'letterTab');
  byId('draftEmpty').hidden = drafted;
  byId('draftEmptyTitle').textContent = activeTab === 'resume' ? 'Your tailored resume will appear here' : 'Your cover letter will appear here';
  byId('draftText').hidden = !drafted;
  byId('draftText').value = app[activeTab];
  byId('draftText').setAttribute('aria-label', activeTab === 'resume' ? 'Edit resume draft' : 'Edit cover letter draft');
  byId('exportFooter').hidden = !app.exportFolder;
  byId('exportLabel').textContent = app.exportFolder ? 'Last export saved locally' : '';
  byId('exportLabel').title = app.exportFolder;
  refreshControls();
}

function renderChat() {
  const app = current();
  const list = byId('chatMessages');
  list.replaceChildren();
  const messages = revisionRequest ? [...app.messages, { role: 'user', text: revisionRequest }] : app.messages;
  list.hidden = !messages.length;
  for (const message of messages) {
    const bubble = document.createElement('div');
    bubble.className = `chat-message ${message.role}`;
    const author = document.createElement('small');
    author.textContent = message.role === 'user' ? 'You' : 'Revision agent';
    const text = document.createElement('span');
    text.textContent = message.text;
    bubble.append(author, text);
    if (message.sources?.length) {
      const sources = document.createElement('small');
      sources.textContent = `Read ${message.sources.map((url) => new URL(url).hostname).join(', ')}`;
      bubble.append(sources);
    }
    list.append(bubble);
  }
  list.scrollTop = list.scrollHeight;
  byId('proposal').hidden = !app.proposal;
  if (app.proposal) {
    byId('proposalTitle').textContent = app.proposal.resume && app.proposal.letter ? 'Suggested changes to both drafts'
      : app.proposal.resume ? 'Suggested resume revision' : 'Suggested cover letter revision';
  }
  refreshControls();
}

function refreshControls() {
  const locked = Boolean(working || importing || exporting);
  byId('newApplication').disabled = locked;
  byId('historyNew').disabled = locked;
  byId('importPosting').disabled = Boolean(working || importing);
  byId('pastePosting').disabled = Boolean(working || importing);
  byId('generate').disabled = locked;
  byId('generateLabel').textContent = working === 'generate' ? 'Generating drafts…' : current().generatedAt ? 'Generate a new version' : 'Generate application drafts';
  byId('cancelGeneration').hidden = working !== 'generate';
  byId('cancelRevision').hidden = working !== 'revise';
  byId('exportDrafts').disabled = !ready() || locked;
  byId('chatInput').disabled = !ready() || locked || Boolean(current().proposal);
  byId('revisionTarget').disabled = byId('chatInput').disabled;
  byId('sendChat').disabled = byId('chatInput').disabled || !byId('chatInput').value.trim();
  byId('draftText').readOnly = Boolean(working || exporting || current().proposal);
  for (const id of Object.keys(appFields)) byId(id).readOnly = Boolean(working);
  byId('chatInput').placeholder = current().proposal ? 'Apply or dismiss the suggested revision to continue' : 'e.g. Make the opening more direct';
  byId('applyProposal').disabled = locked;
  byId('applyReviewed').disabled = locked;
  for (const button of document.querySelectorAll('.history-item')) button.disabled = locked;
}

function renderWorkspace() {
  const app = current();
  for (const [id, field] of Object.entries(appFields)) byId(id).value = app[field];
  updateCount();
  renderBase();
  renderDraft();
  renderChat();
}

function switchView(next) {
  view = next;
  byId('workspaceView').hidden = next !== 'workspace';
  byId('historyView').hidden = next !== 'history';
  byId('breadcrumb').textContent = next === 'workspace' ? 'Workspace' : 'Applications';
  for (const [key, id] of [['workspace', 'workspaceNav'], ['history', 'historyNav']]) {
    byId(id).classList.toggle('active', key === next);
    if (key === next) byId(id).setAttribute('aria-current', 'page');
    else byId(id).removeAttribute('aria-current');
  }
  if (next === 'history') renderHistory();
  document.querySelector('main').scrollTop = 0;
}

function renderHistory() {
  const list = byId('historyList');
  list.replaceChildren();
  const applications = [...data.applications].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  if (!applications.length) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    const icon = document.createElement('span');
    icon.className = 'section-icon';
    const title = document.createElement('strong');
    title.textContent = 'No applications yet';
    const description = document.createElement('p');
    description.textContent = 'An application appears here when you start adding job details.';
    empty.append(paintIcon(icon, 'stack'), title, description);
    list.append(empty);
  }
  for (const app of applications) {
    const button = document.createElement('button');
    button.className = 'history-item';
    button.type = 'button';
    const icon = document.createElement('span');
    icon.className = 'section-icon';
    const info = document.createElement('span');
    info.className = 'history-info';
    const title = document.createElement('strong');
    title.textContent = app.role || app.company || 'Untitled application';
    const company = document.createElement('small');
    company.textContent = [app.role ? app.company : '', app.generatedAt ? 'Drafts generated' : 'Job details in progress'].filter(Boolean).join(' · ');
    info.append(title, company);
    const date = document.createElement('span');
    date.className = 'history-date';
    date.textContent = app.updatedAt ? new Date(app.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
    button.append(paintIcon(icon, 'briefcase'), info, date, paintIcon(document.createElement('span'), 'arrowRight'));
    button.addEventListener('click', () => activate(app.id));
    list.append(button);
  }
  refreshControls();
}

function activate(id) {
  data.activeId = id;
  activeTab = 'resume';
  byId('revisionTarget').value = 'resume';
  byId('chatInput').value = '';
  for (const name of ['importFeedback', 'generateFeedback', 'chatFeedback']) notice(name);
  byId('postingFallback').hidden = true;
  persist();
  renderWorkspace();
  switchView('workspace');
  if (!id) byId('jobUrl').focus();
}

async function importPosting() {
  const app = current();
  const url = byId('jobUrl').value.trim();
  if (!url) { notice('importFeedback', 'Enter a job posting URL first.', 'error'); byId('jobUrl').focus(); return false; }
  if (app.description.trim() && !window.confirm('Replace the current job description with text from this URL?')) return false;
  const originalDescription = app.description;
  importing = true;
  byId('postingFallback').hidden = true;
  refreshControls();
  notice('importFeedback', 'Reading the public posting…');
  try {
    const page = await api.importPosting(url);
    if (app.description !== originalDescription || app.url.trim() !== url) {
      notice('importFeedback', 'The job details changed during import. Import again to use the page.');
      return false;
    }
    app.description = page.text;
    if (!app.role && page.title) app.role = page.title.slice(0, 140);
    if (!app.company && page.company) app.company = page.company.slice(0, 140);
    remember(app);
    renderWorkspace();
    notice('importFeedback', page.truncated ? 'Posting imported and shortened to fit. Review the text below.' : 'Posting imported. Review the text below.', 'success');
    return true;
  } catch (error) {
    if (byId('jobUrl').value.trim() !== url) return false;
    notice('importFeedback', `Could not import this posting. ${detail(error)}`, 'error');
    byId('postingFallback').hidden = false;
    return false;
  } finally { importing = false; refreshControls(); }
}

async function pastePosting() {
  if (working || importing) return;
  const app = current();
  const previous = app.description;
  try {
    const text = await api.pastePosting();
    if (text.length < 40 || /^https?:\/\/\S+$/i.test(text)) {
      notice('importFeedback', 'Copy the job description from the browser, then try pasting again.', 'error');
      return;
    }
    if (working || importing || current().id !== app.id || app.description !== previous) return;
    if (previous.trim() && !window.confirm('Replace the current job description with the copied text?')) return;
    app.description = text.slice(0, 14000);
    remember(app);
    renderWorkspace();
    notice('importFeedback', text.length > 14000 ? 'Description pasted and shortened to fit.' : 'Description pasted. Review the text below.', 'success');
    byId('postingFallback').hidden = true;
    byId('jobDescription').focus();
  } catch (error) { notice('importFeedback', detail(error), 'error'); }
}

async function exportFiles(automatic = false) {
  const app = current();
  if (!ready() || exporting) return;
  exporting = true;
  refreshControls();
  try {
    const destination = data.settings.directory;
    const { location, fallbackDirectory, compacted } = await api.exportDrafts(data.settings, app);
    app.exportFolder = location;
    if (fallbackDirectory && data.settings.directory === destination) data.settings.directory = fallbackDirectory;
    remember(app);
    renderDraft();
    toast(fallbackDirectory ? `Documents was unavailable. Both files were saved in ${fallbackDirectory}.` : compacted ? 'Both files were exported. Resume spacing was tightened to fit one page.' : 'One-page resume and cover letter exported.', fallbackDirectory ? 8500 : undefined);
  } catch (error) {
    toast(`${automatic ? 'Drafts are saved in the workspace. Export failed.' : 'Export failed.'} ${detail(error)}`, 7500);
  } finally { exporting = false; refreshControls(); }
}

async function generate() {
  if (working || importing || exporting) return;
  if (data.base.text.trim().length < 30) { notice('generateFeedback', 'Add your base resume to continue.', 'error'); openBase(); return; }
  if (!current().description.trim() && current().url && !await importPosting()) return;
  if (current().description.trim().length < 40) {
    notice('generateFeedback', 'Import the posting or paste a fuller job description.', 'error'); byId('jobDescription').focus(); return;
  }
  const app = current();
  working = 'generate';
  refreshControls();
  notice('generateFeedback', 'Starting the local model…');
  try {
    const drafts = await api.generate(data.settings, app, data.base);
    const next = app.generatedAt ? { ...app, id: '', messages: [], proposal: null, exportFolder: '' } : app;
    Object.assign(next, {
      resume: drafts.resume, letter: drafts.letter, role: app.role.trim() || drafts.role,
      company: app.company.trim() || drafts.company, generatedAt: new Date().toISOString(),
    });
    remember(next);
    notice('chatFeedback');
    byId('chatInput').value = '';
    renderWorkspace();
    notice('generateFeedback', 'Both drafts are ready to review.', 'success');
    if (data.settings.autoExport) await exportFiles(true);
  } catch (error) {
    notice('generateFeedback', detail(error), detail(error) === 'Canceled.' ? '' : 'error');
    refreshStatus();
  } finally { working = ''; refreshControls(); }
}

async function sendRevision(event) {
  event.preventDefault();
  const instruction = byId('chatInput').value.trim();
  const app = current();
  if (!instruction || !ready() || working || app.proposal) return;
  working = 'revise';
  revisionRequest = instruction;
  renderChat();
  notice('chatFeedback', 'Starting the local model…');
  try {
    const result = await api.revise(data.settings, app, data.base, instruction, byId('revisionTarget').value);
    app.messages = [...app.messages, { role: 'user', text: instruction }, { role: 'assistant', text: result.reply, sources: result.sources }].slice(-60);
    app.proposal = result.resume || result.letter ? { resume: result.resume, letter: result.letter } : null;
    byId('chatInput').value = '';
    remember(app);
    notice('chatFeedback');
  } catch (error) { notice('chatFeedback', detail(error), detail(error) === 'Canceled.' ? '' : 'error'); }
  finally { working = ''; revisionRequest = ''; renderChat(); }
}

function reviewProposal() {
  const { proposal } = current();
  if (!proposal) return;
  const preview = byId('proposalPreview');
  preview.replaceChildren();
  for (const [field, name] of [['resume', 'Resume'], ['letter', 'Cover letter']]) {
    if (!proposal[field]) continue;
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = name;
    const content = document.createElement('pre');
    content.textContent = proposal[field];
    section.append(title, content);
    preview.append(section);
  }
  byId('proposalDialog').showModal();
}

async function applyProposal() {
  const app = current();
  const { proposal } = app;
  if (working || exporting || !proposal) return;
  if (proposal.resume) app.resume = proposal.resume;
  if (proposal.letter) app.letter = proposal.letter;
  activeTab = proposal.letter && !proposal.resume ? 'letter' : 'resume';
  byId('revisionTarget').value = activeTab;
  app.proposal = null;
  remember(app);
  byId('proposalDialog').close();
  renderDraft();
  renderChat();
  notice('chatFeedback', 'Revision applied.');
  if (data.settings.autoExport) await exportFiles(true);
}

function openBase() {
  baseFile = data.base.name;
  baseTemplate = data.base.templatePath;
  byId('baseText').value = data.base.text;
  notice('baseDialogFeedback');
  byId('baseDialog').showModal();
}

async function chooseResume() {
  byId('chooseResume').disabled = true;
  try {
    const result = await api.importResume();
    if (!result) return;
    byId('baseText').value = result.text;
    baseFile = result.name;
    baseTemplate = result.templatePath;
    notice('baseDialogFeedback', result.truncated ? 'Resume shortened to 14,000 characters. Review the imported text.' : `${result.name} imported. Review the text before saving.`, 'success');
  } catch (error) { notice('baseDialogFeedback', detail(error), 'error'); }
  finally { byId('chooseResume').disabled = false; }
}

function statusOptions(selected) {
  const models = [...new Set([selected, ...available?.models || []])].filter(Boolean);
  byId('settingModel').replaceChildren(...models.map((name) => new Option(name, name)));
  byId('settingModel').value = selected;
  const connected = available?.connected;
  byId('installOllama').hidden = Boolean(connected);
  byId('downloadModel').hidden = !connected || available.models.includes(recommendedModel) || working === 'download';
  byId('cancelDownload').hidden = working !== 'download';
}

async function refreshStatus(inSettings = false) {
  if (inSettings) {
    byId('checkModel').disabled = true;
    notice('settingsStatus', 'Checking Ollama…');
  }
  try { available = await api.modelStatus(); }
  catch { available = { connected: false, models: [] }; }
  finally { byId('checkModel').disabled = false; }
  const defaultReady = available.models.includes(data.settings.model);
  byId('modelBadge').classList.toggle('ready', defaultReady);
  byId('modelBadge').classList.toggle('offline', !defaultReady);
  byId('modelBadgeLabel').textContent = defaultReady ? 'Local model ready' : available.connected ? 'Model setup required' : 'Ollama offline';
  if (byId('settingsDialog').open) {
    const selected = byId('settingModel').value || data.settings.model;
    statusOptions(selected);
    if (working !== 'download') notice('settingsStatus', available.connected
      ? available.models.includes(selected) ? `${selected} is installed and ready.` : 'Select an installed model or download Qwen3 8B (5.2 GB).'
      : 'Ollama is offline. Start it on this PC and check again.', available.models.includes(selected) ? 'success' : '');
  }
}

function openSettings() {
  statusOptions(data.settings.model);
  for (const [id, field] of Object.entries(settingFields)) byId(id).value = data.settings[field];
  byId('settingAutoExport').checked = data.settings.autoExport;
  byId('settingsDialog').showModal();
  refreshStatus(true);
}

async function downloadModel() {
  if (working) { notice('settingsStatus', 'Wait for the current model operation to finish.'); return; }
  working = 'download';
  refreshControls();
  statusOptions(byId('settingModel').value);
  notice('settingsStatus', 'Starting model download…');
  try {
    await api.downloadModel();
    if (![...byId('settingModel').options].some(({ value }) => value === recommendedModel)) {
      byId('settingModel').add(new Option(recommendedModel, recommendedModel));
    }
    byId('settingModel').value = recommendedModel;
    toast('Qwen3 8B is installed.');
  } catch (error) {
    notice('settingsStatus', detail(error), 'error');
    toast(detail(error));
  } finally {
    working = '';
    refreshControls();
    await refreshStatus();
  }
}

function bind() {
  for (const button of document.querySelectorAll('[data-set-theme]')) {
    button.addEventListener('click', () => {
      const theme = button.dataset.setTheme;
      if (theme === data.settings.theme) return;
      data.settings.theme = theme;
      renderTheme();
      persist();
    });
  }
  for (const [id, field] of Object.entries(appFields)) byId(id).addEventListener('input', (event) => {
    const value = event.target.value;
    const app = current();
    app[field] = value;
    if (app.id || value.trim()) remember(app);
    notice('generateFeedback');
    if (field === 'description') updateCount();
    if (field === 'url') { byId('postingFallback').hidden = true; notice('importFeedback'); }
  });
  byId('importPosting').addEventListener('click', importPosting);
  byId('openPosting').addEventListener('click', async () => {
    try { await api.openPosting(byId('jobUrl').value.trim()); }
    catch (error) { notice('importFeedback', detail(error), 'error'); }
  });
  byId('pastePosting').addEventListener('click', pastePosting);
  byId('jobUrl').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !byId('importPosting').disabled) importPosting(); });
  byId('generate').addEventListener('click', generate);
  byId('exportDrafts').addEventListener('click', () => exportFiles());
  byId('openExport').addEventListener('click', async () => {
    try { await persist(); await api.openFolder(current().id); } catch (error) { toast(detail(error)); }
  });
  for (const [tab, id] of [['resume', 'resumeTab'], ['letter', 'letterTab']]) {
    const select = () => { activeTab = tab; byId('revisionTarget').value = tab; renderDraft(); };
    byId(id).addEventListener('click', select);
    byId(id).addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = byId(event.key === 'Home' ? 'resumeTab' : event.key === 'End' ? 'letterTab' : tab === 'resume' ? 'letterTab' : 'resumeTab');
      next.click();
      next.focus();
    });
  }
  byId('draftText').addEventListener('input', (event) => {
    const app = current();
    app[activeTab] = event.target.value;
    remember(app);
    refreshControls();
  });
  byId('chatInput').addEventListener('input', refreshControls);
  byId('chatInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !byId('sendChat').disabled) byId('chatForm').requestSubmit();
  });
  byId('chatForm').addEventListener('submit', sendRevision);
  byId('reviewProposal').addEventListener('click', reviewProposal);
  byId('applyProposal').addEventListener('click', applyProposal);
  byId('applyReviewed').addEventListener('click', applyProposal);
  byId('dismissProposal').addEventListener('click', () => {
    const app = current();
    app.proposal = null;
    remember(app);
    renderChat();
  });
  for (const id of ['newApplication', 'historyNew']) byId(id).addEventListener('click', () => activate(''));
  byId('workspaceNav').addEventListener('click', () => switchView('workspace'));
  byId('historyNav').addEventListener('click', () => switchView('history'));
  for (const id of ['baseNav', 'baseButton']) byId(id).addEventListener('click', openBase);
  byId('chooseResume').addEventListener('click', chooseResume);
  byId('saveBase').addEventListener('click', async () => {
    const value = byId('baseText').value.trim();
    if (value.length < 30) { notice('baseDialogFeedback', 'Add at least 30 characters of resume text.', 'error'); return; }
    data.base = { name: baseFile, text: value, templatePath: baseTemplate };
    if (await persist() === false) return;
    byId('baseDialog').close();
    renderBase();
    notice('generateFeedback');
    toast('Base resume saved.');
  });
  for (const id of ['settingsNav', 'settingsTop', 'modelBadge']) byId(id).addEventListener('click', openSettings);
  for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => byId(button.dataset.close).close());
  for (const id of ['cancelDownload', 'cancelGeneration', 'cancelRevision']) byId(id).addEventListener('click', () => api.cancel());
  byId('checkModel').addEventListener('click', () => refreshStatus(true));
  byId('downloadModel').addEventListener('click', downloadModel);
  byId('installOllama').addEventListener('click', () => api.openOllamaWebsite());
  byId('browseFolder').addEventListener('click', async () => {
    try {
      const selected = await api.chooseFolder(byId('settingDirectory').value);
      if (selected) byId('settingDirectory').value = selected;
    } catch (error) { notice('settingsStatus', detail(error), 'error'); }
  });
  byId('settingsForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const directory = byId('settingDirectory').value.trim();
    if (!/^(?:[a-z]:[\\/]|\\\\[^\\]+\\[^\\]+|\/)/i.test(directory)) {
      byId('settingDirectory').focus();
      toast('Choose an absolute export folder.');
      return;
    }
    for (const [id, field] of Object.entries(settingFields)) data.settings[field] = byId(id).value.trim();
    data.settings.autoExport = byId('settingAutoExport').checked;
    if (await persist() === false) return;
    byId('settingsDialog').close();
    refreshStatus();
    toast('Settings saved.');
  });
  api.onProgress((progress) => {
    if (working === 'download') notice('settingsStatus', progress.percent === null ? progress.label : `${progress.label} · ${progress.percent}%`);
    else if (working === 'generate') notice('generateFeedback', `${progress}…`);
    else if (working === 'revise') notice('chatFeedback', `${progress}…`);
  });
}

async function initialize() {
  try {
    data = await api.load();
    renderTheme();
    bind();
    renderWorkspace();
    switchView(view);
    refreshStatus();
  } catch (error) { toast(`Could not load the local workspace. ${detail(error)}`, 15000); }
}

initialize();
