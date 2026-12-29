const fs = require('node:fs/promises');
const path = require('node:path');
const AdmZip = require('adm-zip');
const { load } = require('cheerio');
const { Document, Packer, Paragraph, TextRun, HeadingLevel } = require('docx');
const { applyTemplate, paginateInWord } = require('./resume-layout.cjs');

async function readResume(file) {
  const { size } = await fs.stat(file);
  if (size > 12 * 1024 * 1024) throw new Error('Choose a resume smaller than 12 MB.');
  const bytes = await fs.readFile(file);
  let text;
  switch (path.extname(file).toLowerCase()) {
    case '.txt':
    case '.md':
      text = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.toString('utf16le') : bytes.toString('utf8');
      break;
    case '.docx': {
      const xml = new AdmZip(bytes).getEntry('word/document.xml');
      if (!xml || xml.header.size > 6 * 1024 * 1024) throw new Error('This Word document could not be read.');
      const $ = load(xml.getData().toString('utf8'), { xml: true });
      $('w\\:del, w\\:instrText').remove();
      text = $('w\\:p').map((_index, item) => {
        const paragraph = $(item);
        const parts = paragraph.find('w\\:t, w\\:tab, w\\:br').map((_part, node) => {
          if (node.name === 'w:tab') return ' ';
          if (node.name === 'w:br') return '\n';
          return $(node).text();
        }).get();
        return `${paragraph.find('w\\:numPr').length ? '• ' : ''}${parts.join('')}`;
      }).get().join('\n');
      break;
    }
    case '.pdf': {
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: true });
      try {
        const pdfDocument = await task.promise;
        const pages = [];
        for (let number = 1; number <= Math.min(pdfDocument.numPages, 30); number++) {
          const page = await pdfDocument.getPage(number);
          const content = await page.getTextContent();
          pages.push(content.items.map((item) => item.str === undefined ? '' : `${item.str}${item.hasEOL ? '\n' : ' '}`).join('').trim());
        }
        text = pages.join('\n\n');
      } finally { await task.destroy(); }
      break;
    }
    default: throw new Error('Choose a PDF, DOCX, TXT, or Markdown resume.');
  }
  text = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  if (text.length < 30) throw new Error('There was too little selectable text in this file. Paste your resume text if it is a scanned document.');
  return { name: path.basename(file), text: text.slice(0, 14000), truncated: text.length > 14000,
    templatePath: path.extname(file).toLowerCase() === '.docx' ? file : '' };
}

function documentLines(text, type) {
  const sectionHeading = /^(?:(?:professional|career|relevant|work|technical|core|selected) )?(?:profile|objective|summary|experience|employment|history|skills|competencies|education|projects|certifications?|awards|publications|languages|volunteer(?:ing| experience)?|interests|achievements|credentials|training|professional development)\s*:?$/i;
  return text.split(/\r?\n/).map((value, index) => {
    const line = value.trim();
    if (type === 'resume' && index === 0) return { line, kind: 'name' };
    if (type === 'resume' && sectionHeading.test(line)) return { line: line.replace(/:$/, ''), kind: 'section' };
    if (/^[•*-]\s+/.test(line)) return { line: line.replace(/^[•*-]\s+/, ''), kind: 'bullet' };
    return { line, kind: line ? 'body' : 'space' };
  });
}

async function word(text, type) {
  const children = documentLines(text, type).map(({ line, kind }) => new Paragraph({
    children: [new TextRun(line)],
    ...(kind === 'name' && { heading: HeadingLevel.TITLE }),
    ...(kind === 'section' && { heading: HeadingLevel.HEADING_1 }),
    ...(kind === 'bullet' && { bullet: { level: 0 } }),
    spacing: { before: kind === 'section' ? 145 : 0, after: kind === 'space' ? 0 : 35, line: 258 },
    ...(kind === 'space' && { spacing: { after: 0, line: 70 } }),
  }));
  return Packer.toBuffer(new Document({
    styles: { default: {
      document: { run: { font: 'Calibri', size: 22, color: '1B2331' } },
      title: { run: { font: 'Calibri', size: 42, bold: true, color: '19233A' } },
      heading1: { run: { font: 'Calibri', size: 25, bold: true, color: '19233A' } },
    } },
    sections: [{ properties: { page: { margin: { top: 850, bottom: 850, left: 950, right: 950 } } }, children }],
  }));
}

function pdfHtml(text, type) {
  const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const body = documentLines(text, type).map(({ line, kind }) => `<p class="${kind}">${kind === 'bullet' ? '• ' : ''}${escape(line)}</p>`).join('\n');
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>
    @page { size: letter; margin: .64in .72in; } body { font: 11pt/1.33 Calibri, Arial, sans-serif; color: #1b2331; margin: 0; }
    p { margin: 0 0 .14em; overflow-wrap: anywhere; orphans: 2; widows: 2; } .name { font-size: 22pt; font-weight: 700; margin-bottom: .28em; }
    .section { font-size: 13pt; font-weight: 700; margin-top: .52em; break-after: avoid; } .space { height: .61em; }
    .bullet { padding-left: 1em; text-indent: -.82em; }
  </style>${body}`;
}

async function makeExportFolder(directory, prefix, fallbackDirectory) {
  try {
    await fs.mkdir(directory, { recursive: true });
    return await fs.mkdtemp(path.join(directory, prefix));
  } catch (error) {
    const unavailable = ['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM', 'EROFS'].includes(error.code);
    if (!unavailable) throw error;
    if (fallbackDirectory) return makeExportFolder(fallbackDirectory, prefix);
    throw new Error(`Could not create an export folder in ${directory}. Choose a writable folder in Settings under File export.`, { cause: error });
  }
}

async function exportDrafts(settings, application, printPdf, fallbackDirectory, prepareResume) {
  const { resume, letter, role, company } = application;
  if (!resume.trim() || !letter.trim()) throw new Error('Both drafts must contain text before exporting.');
  const { directory, format } = settings;
  if (!path.isAbsolute(directory)) throw new Error('Select an export folder in Settings.');
  const files = await Promise.all([['resume', resume], ['letter', letter]].map(async ([type, text]) => {
    const extension = type === 'resume' && prepareResume && format === 'txt' ? 'pdf' : format;
    const filename = `${type === 'resume' ? 'Resume' : 'Cover Letter'}.${extension}`;
    const data = type === 'resume' && prepareResume ? await prepareResume(text, extension)
      : format === 'docx' ? await word(text, type)
      : format === 'pdf' ? await printPdf(pdfHtml(text, type)) : Buffer.from(text, 'utf8');
    return { filename, data };
  }));
  const label = [company, role].filter(Boolean).join(' - ').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').trim().slice(0, 86) || 'Application';
  const now = new Date();
  const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const folder = await makeExportFolder(directory, `${label} - ${date} - `, fallbackDirectory);
  try {
    // Stage both files first so a failed export never leaves a partially written document.
    for (const { filename, data } of files) await fs.writeFile(path.join(folder, `${filename}.partial`), data, { flag: 'wx' });
    for (const { filename } of files) await fs.rename(path.join(folder, `${filename}.partial`), path.join(folder, filename));
  } catch (error) {
    for (const { filename } of files) {
      await fs.unlink(path.join(folder, filename)).catch(() => {});
      await fs.unlink(path.join(folder, `${filename}.partial`)).catch(() => {});
    }
    await fs.rmdir(folder).catch(() => {});
    throw error;
  }
  return folder;
}

async function prepareOnePageResume(text, format, templatePath, printPdf) {
  if (process.platform === 'win32' && (templatePath || format === 'docx')) {
    let template;
    if (templatePath) {
      try { template = await fs.readFile(templatePath); }
      catch { throw new Error('The original Word resume is unavailable. Select it again under Base resume.'); }
    }
    const docx = template ? applyTemplate(template, text) : await word(text, 'resume');
    return paginateInWord(docx, format);
  }
  if (templatePath || format === 'docx') throw new Error('Layout preservation and one-page Word export require desktop Microsoft Word on Windows.');
  const bytes = await printPdf(pdfHtml(text, 'resume'));
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(bytes) });
  try {
    if ((await task.promise).numPages !== 1) throw new Error('The resume exceeds one page. Shorten the draft or ask Revision chat to condense it before exporting.');
    return { bytes, compacted: false };
  } finally { await task.destroy(); }
}

module.exports = { exportDrafts, prepareOnePageResume, readResume };
