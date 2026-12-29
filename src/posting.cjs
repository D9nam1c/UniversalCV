const http = require('node:http');
const https = require('node:https');
const { lookup } = require('node:dns/promises');
const ipaddr = require('ipaddr.js');
const { load, loadBuffer } = require('cheerio');

const maxBytes = 2 * 1024 * 1024;

function publicAddress(address) {
  return ipaddr.process(address).range() === 'unicast';
}

function parseUrl(value) {
  const input = value.trim().replace(/^<([^<>]+)>$/, '$1');
  const address = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?=[/?#]|$)/i.test(input) ? `https://${input}` : input;
  let url;
  try { url = new URL(address); } catch { throw new Error('Enter a complete job posting URL.'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) {
    throw new Error('Use a public HTTP or HTTPS page with a standard port.');
  }
  return url;
}

function postingResponseError(status) {
  if (status === 401 || status === 403) return new Error(`The site refused direct import (HTTP ${status}). Open the posting in your browser and copy the job description.`);
  if (status === 404 || status === 410) return new Error(`The posting may have moved or expired (HTTP ${status}). Check the link in your browser.`);
  if (status === 429) return new Error('The site is limiting requests. Open the posting in your browser or try importing again later.');
  return new Error(`The page did not return readable text (HTTP ${status}).`);
}

async function download(url, signal) {
  const answers = await lookup(url.hostname.replace(/^\[|\]$/g, ''), { all: true });
  if (!answers.length || answers.some(({ address }) => !publicAddress(address))) {
    throw new Error('Only public internet pages can be imported.');
  }
  const { address, family } = answers.find((answer) => answer.family === 4) || answers[0];
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.get(url, {
      signal,
      lookup: (_hostname, options, callback) => options.all
        ? callback(null, [{ address, family }])
        : callback(null, address, family),
      headers: { Accept: 'text/html, application/xhtml+xml, text/plain', 'User-Agent': 'UniversalCV/1.0' },
    }, (response) => {
      response.on('error', reject);
      const { statusCode, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        response.destroy();
        resolve({ redirect: headers.location });
        return;
      }
      const type = headers['content-type'] || '';
      if (statusCode !== 200 || !/^(text\/(html|plain)|application\/xhtml\+xml)\b/i.test(type)) {
        response.destroy();
        reject(postingResponseError(statusCode));
        return;
      }
      let size = 0;
      const chunks = [];
      response.on('data', (chunk) => {
        size += chunk.length;
        if (size > maxBytes) response.destroy(new Error('The page is too large to import.'));
        else chunks.push(chunk);
      });
      response.on('end', () => resolve({ bytes: Buffer.concat(chunks), type }));
    });
    request.on('error', reject);
  });
}

function tidy(text) {
  return text.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function firstPosting(value) {
  if (Array.isArray(value)) return value.map(firstPosting).find(Boolean);
  if (!value || typeof value !== 'object') return undefined;
  if ([value['@type']].flat().includes('JobPosting')) return value;
  return firstPosting(value['@graph']);
}

function readableText($, node) {
  node.find('br').replaceWith('\n');
  node.find('li').prepend('\n• ');
  node.find('p, li, h1, h2, h3, h4, section, div, tr').append('\n');
  return tidy(node.text());
}

function extractPosting(bytes, type) {
  if (type.toLowerCase().startsWith('text/plain')) return { title: '', company: '', text: tidy(bytes.toString('utf8')) };
  const $ = loadBuffer(bytes, { encoding: { transportLayerEncodingLabel: type.match(/charset\s*=\s*["']?([^;\s"']+)/i)?.[1] } });
  for (const node of $('script[type="application/ld+json"]')) {
    let posting;
    try { posting = firstPosting(JSON.parse($(node).text())); } catch { continue; }
    if (typeof posting?.description === 'string') {
      const $description = load(posting.description);
      $description('script, style').remove();
      const description = readableText($description, $description('body'));
      if (description.length < 100) continue;
      const title = typeof posting.title === 'string' ? posting.title.trim() : '';
      const company = typeof posting.hiringOrganization?.name === 'string' ? posting.hiringOrganization.name.trim() : '';
      return { title, company, text: [title, company, description].filter(Boolean).join('\n\n') };
    }
  }
  $('script, style, noscript, nav, footer, aside, template, form, [hidden], [aria-hidden="true"]').remove();
  const title = tidy($('h1').first().text() || $('title').first().text());
  const description = $('#jobDescriptionText, [itemprop="description"]').first();
  if (description.length) {
    const text = readableText($, description);
    if (text.length >= 100) return { title: title.slice(0, 140), company: '', text };
  }
  const main = $('main, [role="main"]').first();
  return { title: title.length <= 140 ? title : '', company: '', text: readableText($, main.length ? main : $('body')) };
}

async function fetchPosting(value, cancellation) {
  let url = parseUrl(value);
  const timeout = AbortSignal.timeout(15_000);
  const signal = cancellation ? AbortSignal.any([cancellation, timeout]) : timeout;
  for (let attempt = 0; attempt < 5; attempt++) {
    const result = await download(url, signal);
    if (result.redirect) {
      url = parseUrl(new URL(result.redirect, url).href);
      continue;
    }
    const page = extractPosting(result.bytes, result.type);
    if (page.text.length < 100 || /^(access denied|just a moment|verify you are human|attention required)/i.test(page.title)) {
      throw new Error('The page did not contain enough readable text.');
    }
    return { ...page, text: page.text.slice(0, 14000), url: url.href, truncated: page.text.length > 14000 };
  }
  throw new Error('The page redirected too many times.');
}

module.exports = { extractPosting, fetchPosting, parseUrl, postingResponseError, publicAddress };
