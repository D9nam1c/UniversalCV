const fs = require('node:fs/promises');
const path = require('node:path');
const { localName, recommendedModel } = require('./agent.cjs');

function defaults(directory) {
  return { model: recommendedModel, reasoning: 'High', tone: 'Professional', resumeLength: 'Balanced', letterLength: 'Balanced', format: 'docx', directory, autoExport: true, theme: 'light' };
}

function validSettings(input, directory) {
  const settings = defaults(directory);
  if (!input) return settings;
  const options = {
    reasoning: ['Low', 'Medium', 'High'], tone: ['Professional', 'Confident', 'Warm', 'Direct', 'Formal'],
    resumeLength: ['Concise', 'Balanced', 'Detailed'], letterLength: ['Concise', 'Balanced', 'Detailed'], format: ['docx', 'pdf', 'txt'], theme: ['light', 'dark'],
  };
  for (const [key, values] of Object.entries(options)) if (values.includes(input[key])) settings[key] = input[key];
  if (localName(input.model)) settings.model = input.model;
  if (typeof input.directory === 'string' && path.isAbsolute(input.directory) && input.directory.length <= 1000) settings.directory = input.directory;
  if (typeof input.autoExport === 'boolean') settings.autoExport = input.autoExport;
  return settings;
}

function text(value, limit) { return typeof value === 'string' ? value.slice(0, limit) : ''; }

function validApplication(input = {}) {
  const messages = Array.isArray(input.messages) ? input.messages.slice(-60).filter((entry) => entry && ['user', 'assistant'].includes(entry.role)) : [];
  return {
    id: text(input.id, 80), role: text(input.role, 140), company: text(input.company, 140),
    url: text(input.url, 2400), description: text(input.description, 14000),
    resume: text(input.resume, 18000), letter: text(input.letter, 18000),
    generatedAt: text(input.generatedAt, 45), updatedAt: text(input.updatedAt, 45), exportFolder: text(input.exportFolder, 1200),
    messages: messages.map((entry) => ({ role: entry.role, text: text(entry.text, 3000), sources: Array.isArray(entry.sources) ? entry.sources.slice(0, 2).map((url) => text(url, 2400)) : [] })),
    proposal: input.proposal ? { resume: text(input.proposal.resume, 18000), letter: text(input.proposal.letter, 18000) } : null,
  };
}

function normalize(input, directory) {
  const applications = Array.isArray(input?.applications) ? input.applications.filter((entry) => entry && typeof entry.id === 'string' && entry.id).map(validApplication) : [];
  return {
    settings: validSettings(input?.settings, directory),
    base: { name: text(input?.base?.name, 260), text: text(input?.base?.text, 14000), templatePath: resumeTemplate(input?.base?.templatePath) },
    activeId: applications.some(({ id }) => id === input?.activeId) ? input.activeId : '',
    applications,
  };
}

function resumeTemplate(file) {
  return typeof file === 'string' && file.length <= 1200 && path.isAbsolute(file) && path.extname(file).toLowerCase() === '.docx' ? file : '';
}

function store(file, directory) {
  let pending = Promise.resolve();
  return {
    async load() {
      await pending;
      try { return normalize(JSON.parse(await fs.readFile(file, 'utf8')), directory); }
      catch (error) {
        if (error.code === 'ENOENT') return normalize({}, directory);
        throw error;
      }
    },
    save(value) {
      const snapshot = JSON.stringify(normalize(value, directory));
      const write = pending.then(async () => {
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(`${file}.tmp`, snapshot, 'utf8');
        await fs.rename(`${file}.tmp`, file);
      });
      pending = write.catch(() => {});
      return write;
    },
  };
}

module.exports = { store, validApplication, validSettings };
