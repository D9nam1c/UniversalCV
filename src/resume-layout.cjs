const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const AdmZip = require('adm-zip');
const { load } = require('cheerio');

const run = promisify(execFile);
const normalized = (text) => text.trim().replace(/^[•●▪–*-]\s+/, '').replace(/\s+/g, ' ');
const tokens = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

function similarity(left, right) {
  const a = tokens(left);
  const b = tokens(right);
  return [...a].filter((word) => b.has(word)).length / new Set([...a, ...b]).size || 0;
}

function applyTemplate(bytes, text) {
  const zip = new AdmZip(bytes);
  const entry = zip.getEntry('word/document.xml');
  if (!entry || entry.header.size > 6 * 1024 * 1024) throw new Error('The Word layout could not be read.');
  const $ = load(entry.getData().toString('utf8'), { xml: true });
  const body = $('w\\:body');
  const paragraphs = body.children('w\\:p');
  if (!paragraphs.length || body.children().not('w\\:p, w\\:sectPr').length || body.find('w\\:drawing, w\\:pict, w\\:object').length) {
    throw new Error('This resume uses a complex Word layout. Choose a Word resume with an editable paragraph layout.');
  }
  const source = paragraphs.toArray().map((element) => {
    const paragraph = $(element);
    const original = paragraph.find('w\\:t, w\\:tab, w\\:br').map((_index, node) => node.name === 'w:t' ? $(node).text() : ' ').get().join('');
    return { paragraph, original, key: normalized(original) };
  });
  const nonempty = source.filter(({ key }) => key);
  if (!nonempty.length) throw new Error('The Word layout has no editable resume text.');
  const spacer = source.find(({ key }) => !key);
  const bodyStyle = nonempty.filter(({ paragraph }) => !paragraph.find('w\\:numPr, w\\:b, w\\:hyperlink').length)
    .sort((a, b) => b.key.length - a.key.length)[0] || nonempty.at(-1);
  const draft = text.trim().split(/\r?\n/).map((line) => line.trim());
  const output = [];
  for (let index = 0; index < draft.length; index++) {
    if (!draft[index]) {
      if (spacer) output.push(spacer.paragraph.clone());
      else output.push($('<w:p/>'));
      continue;
    }
    let line = draft[index];
    let match = null;
    let best = 0;
    let end = index;
    let combined = line;
    // The text extracted from a PDF may add a line break where Word wraps a paragraph.
    for (let candidateEnd = index; candidateEnd < Math.min(index + 5, draft.length) && draft[candidateEnd]; candidateEnd++) {
      if (candidateEnd > index) combined += ` ${draft[candidateEnd]}`;
      const key = normalized(combined);
      for (const item of nonempty) {
        const score = (key === item.key ? 1 : similarity(key, item.key) * 0.95) - (candidateEnd - index) * 0.008;
        if (score > best) { best = score; match = item; line = combined; end = candidateEnd; }
      }
    }
    if (best < 0.52) { match = bodyStyle; line = draft[index]; end = index; }
    index = end;
    const styled = match.paragraph.clone();
    if (normalized(line) !== match.key || best < 0.52) {
      const textNodes = styled.find('w\\:t');
      const numbered = styled.find('w\\:numPr').length;
      if (numbered && !/^[•●▪–*-]\s+/.test(line)) styled.find('w\\:numPr').remove();
      const content = numbered ? normalized(line) : line;
      // Keep paragraph styles and the first run's formatting. Exact matches retain all inline runs.
      styled.find('w\\:tab, w\\:br, w\\:fldChar, w\\:instrText').remove();
      styled.find('w\\:hyperlink').each((_i, item) => { $(item).replaceWith($(item).children()); });
      textNodes.first().attr('xml:space', 'preserve').text(content);
      textNodes.slice(1).text('');
    }
    output.push(styled);
  }
  paragraphs.remove();
  const section = body.children('w\\:sectPr').first();
  for (const paragraph of output) {
    if (section.length) section.before(paragraph);
    else body.append(paragraph);
  }
  zip.updateFile('word/document.xml', Buffer.from($.xml()));
  return zip.toBuffer();
}

async function paginateInWord(bytes, format) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'UniversalCV-layout-'));
  try {
    const docx = path.join(folder, 'Resume.docx');
    const pdf = path.join(folder, 'Resume.pdf');
    await fs.writeFile(docx, bytes);
    const command = await fs.readFile(path.join(__dirname, 'paginate-resume.ps1'), 'utf8');
    let result;
    try {
      result = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], {
        windowsHide: true, timeout: 60_000, env: { ...process.env, UNIVERSALCV_LAYOUT_DOCX: docx, UNIVERSALCV_LAYOUT_PDF: format === 'pdf' ? pdf : '' },
      });
    } catch (error) {
      if (/UNIVERSALCV_RESUME_OVERFLOW/.test(error.stderr || '')) {
        throw new Error('The resume still exceeds one page. Shorten the draft or ask Revision chat to condense it before exporting.', { cause: error });
      }
      throw new Error('Microsoft Word could not verify the one-page resume. Check that desktop Word is installed and can open documents.', { cause: error });
    }
    return { bytes: await fs.readFile(format === 'pdf' ? pdf : docx), compacted: result.stdout.includes('UNIVERSALCV_COMPACTED') };
  } finally { await fs.rm(folder, { recursive: true, force: true }); }
}

module.exports = { applyTemplate, paginateInWord };
