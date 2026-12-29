const assert = require('node:assert/strict');
const { mkdtemp, readFile, readdir, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { exportDrafts, readResume } = require('../src/documents.cjs');
const { extractPosting, fetchPosting, parseUrl, postingResponseError, publicAddress } = require('../src/posting.cjs');
const { checkResumeHistory, localName, tailorFromSource } = require('../src/agent.cjs');
const { store } = require('../src/workspace.cjs');
const { applyTemplate } = require('../src/resume-layout.cjs');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const AdmZip = require('adm-zip');

const sample = {
  id: 'application-1', role: 'Records Coordinator', company: 'Example Health',
  description: 'Maintain records and document standard procedures for the support team.',
  resume: 'Morgan Chen\n\nEXPERIENCE\n• Organized intake records and documented team procedures.',
  letter: 'Dear Hiring Team,\n\nI am applying for the Records Coordinator role. I bring experience organizing records.',
};

async function tempFolder(t) {
  const folder = await mkdtemp(path.join(tmpdir(), 'universalcv-test-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

test('prefers structured postings over page navigation and scripts', () => {
  const structured = { '@graph': [{ '@type': 'JobPosting', title: sample.role, hiringOrganization: { name: sample.company }, description: `<p>${sample.description} You will also support a seasonal audit and manage weekly reporting.</p><ul><li>Maintain intake records</li></ul>` }] };
  const html = Buffer.from(`<h1>Careers</h1><nav>Navigation</nav><script type="application/ld+json">${JSON.stringify(structured)}</script>`);
  const page = extractPosting(html, 'text/html');
  assert.equal(page.title, sample.role);
  assert.equal(page.company, sample.company);
  assert.match(page.text, /• Maintain intake records/);
  assert.doesNotMatch(page.text, /Navigation/);
});

test('public page import refuses loopback and private address families', async () => {
  for (const address of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '::1', '::ffff:192.168.1.2', 'fc00::1']) assert.equal(publicAddress(address), false);
  assert.equal(publicAddress('1.1.1.1'), true);
  await assert.rejects(fetchPosting('http://127.0.0.1'), /Only public/);
  await assert.rejects(fetchPosting('file:///C:/Windows'), /public HTTP/);
});

test('accepts copied job URLs and supplies browser instructions for protected postings', () => {
  assert.equal(parseUrl(' <www.indeed.com/viewjob?jk=example> ').href, 'https://www.indeed.com/viewjob?jk=example');
  assert.throws(() => parseUrl('javascript:alert(1)'), /public HTTP/);
  assert.match(postingResponseError(401).message, /copy the job description/);
  const description = `${sample.description} The role includes weekly collaboration with clinic staff and support for seasonal audits.`;
  const html = Buffer.from(`<h1>${sample.role}</h1><main><p>Surrounding page</p><div id="jobDescriptionText">${description}</div></main>`);
  assert.equal(extractPosting(html, 'text/html').text, description);
});

test('local model selection blocks cloud tags and remote endpoint names', () => {
  assert.equal(localName('qwen3:8b'), true);
  assert.equal(localName('gpt-oss:20b-cloud'), false);
  assert.equal(localName('ollama.com:443/library/qwen3:8b'), false);
});

test('rejects the prospective employer as work history and prioritizes only existing facts', () => {
  const base = 'Morgan Chen\n\nEXPERIENCE\nOffice Assistant | Previous Clinic | 2020–2026\n• Ordered supplies.\n• Maintained confidential intake records.';
  const unsafe = `${base}\nRecords Coordinator | Example Health | Current\n• Led a records team.`;
  assert.match(checkResumeHistory(unsafe, base, sample.company), /prospective employer/);
  const tailored = tailorFromSource(base, sample.description, sample.role);
  assert.match(tailored, /Target role: Records Coordinator/);
  assert.match(tailored, /Office Assistant \| Previous Clinic \| 2020–2026\n• Maintained confidential intake records\.\n• Ordered supplies\./);
  assert.doesNotMatch(tailored, /Example Health|Led a records team/);
});

test('workspace persists recent changes and uses defaults with an older settings file', async (t) => {
  const folder = await tempFolder(t);
  const workspace = store(path.join(folder, 'workspace.json'), folder);
  assert.equal((await workspace.load()).settings.reasoning, 'High');
  assert.equal((await workspace.load()).settings.theme, 'light');
  await Promise.all([
    workspace.save({ settings: { tone: 'Warm' }, activeId: sample.id, applications: [sample] }),
    workspace.save({ settings: { tone: 'Direct', theme: 'dark' }, activeId: sample.id, applications: [{ ...sample, generatedAt: '2026-12-28' }] }),
  ]);
  const saved = await workspace.load();
  assert.equal(saved.settings.tone, 'Direct');
  assert.equal(saved.settings.theme, 'dark');
  assert.equal(saved.settings.model, 'qwen3:8b');
  assert.equal(saved.activeId, sample.id);
  assert.equal(saved.applications[0].generatedAt, '2026-12-28');
});

test('exports separate application versions and reads Word output as resume input', async (t) => {
  const directory = await tempFolder(t);
  const docx = await exportDrafts({ directory, format: 'docx' }, sample);
  assert.deepEqual((await readdir(docx)).sort(), ['Cover Letter.docx', 'Resume.docx']);
  assert.equal((await readResume(path.join(docx, 'Resume.docx'))).text, sample.resume);
  const text = await exportDrafts({ directory, format: 'txt' }, sample);
  assert.notEqual(text, docx);
  assert.equal(await readFile(path.join(text, 'Cover Letter.txt'), 'utf8'), sample.letter);
});

test('uses the fallback for an unavailable default export folder and explains invalid custom destinations', async (t) => {
  const parent = await tempFolder(t);
  const blocked = path.join(parent, 'blocked');
  await writeFile(blocked, 'A file occupies this path.');
  const settings = { directory: path.join(blocked, 'UniversalCV'), format: 'docx' };
  const fallback = path.join(parent, 'Desktop Exports');
  const exported = await exportDrafts(settings, sample, undefined, fallback);
  assert.equal(path.dirname(exported), fallback);
  assert.deepEqual((await readdir(exported)).sort(), ['Cover Letter.docx', 'Resume.docx']);
  await assert.rejects(exportDrafts(settings, sample), /Choose a writable folder in Settings/);
});

test('preserves exact Word runs and page setup when a resume line was wrapped by PDF extraction', async () => {
  const original = await Packer.toBuffer(new Document({ sections: [{
    properties: { page: { margin: { top: 420 } } },
    children: [new Paragraph({ children: [new TextRun({ text: 'Morgan Chen', bold: true, color: '185486' })] }),
      new Paragraph('Organized intake records and documented team procedures.'), new Paragraph('Knowledge of office processes.')],
  }] }));
  const tailored = applyTemplate(original, 'Morgan Chen\nOrganized intake records and\ndocumented team procedures.\nKnowledge of records processes.');
  const xml = new AdmZip(tailored).readAsText('word/document.xml');
  assert.match(xml, /<w:b\/?>(?:<\/w:b>)?.*185486.*Morgan Chen/);
  assert.match(xml, /Organized intake records and documented team procedures\./);
  assert.match(xml, /Knowledge of records processes\./);
  assert.match(xml, /w:top="420"/);
});

test('imports a PDF resume and closes the PDF loading task', async (t) => {
  const directory = await tempFolder(t);
  const statement = 'Morgan Chen organized intake records and documented procedures.';
  const stream = `BT /F1 12 Tf 50 740 Td (${statement}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset.toString().padStart(10, '0');
  });
  const crossReference = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => `${offset} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${crossReference}\n%%EOF\n`;
  const file = path.join(directory, 'Resume.pdf');
  await writeFile(file, pdf);
  assert.equal((await readResume(file)).text, statement);
});
