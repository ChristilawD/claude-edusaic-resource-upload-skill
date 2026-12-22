#!/usr/bin/env node
// Checks an Edusaic batch file before upload. Reads only; changes nothing.
// Usage: node check-batch.js <batch.json> [--root <product folder>] [--doc <doc.md>] [--avoid "word,phrase"]
// --doc is the Edusaic Back End Reference Google Doc saved as Markdown.
// Exit code: 0 = no errors, 1 = errors found, 2 = could not run.
const fs = require('fs');
const path = require('path');

const MB = 1024 * 1024;
const IMAGE = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
const RESOURCE = ('.pdf .doc .docx .dot .rtf .txt .epub .pub .wpd .ppt .pptx .pps .ppsx .key .xls .xlsx .xlt .xltx .ods ' +
  '.notebook .flipchart .zip .png .jpg .jpeg .webp .gif .bmp .tif .tiff .mp3 .m4a .mp4 .mov .m4v .avi .mkv .mpeg .mpg .wmv').split(' ');

function stop(message) {
  console.error(message);
  process.exit(2);
}

function parseArgs(argv) {
  const args = { avoid: [] };
  for (let i = 0; i < argv.length; i++) {
    if (['--root', '--doc', '--avoid'].includes(argv[i])) {
      const value = argv[++i];
      if (value === undefined) stop(`${argv[i - 1]} needs a value`);
      if (argv[i - 1] === '--root') args.root = value;
      else if (argv[i - 1] === '--doc') args.doc = value;
      else args.avoid = value.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (!args.batch) args.batch = argv[i];
    else stop(`Unexpected argument: ${argv[i]}`);
  }
  if (!args.batch) stop('Usage: node check-batch.js <batch.json> [--root <product folder>] [--doc <doc.md>] [--avoid "word,phrase"]');
  return args;
}

// The backup copy of the option lists.
function loadOptions(file) {
  const lists = {};
  for (const section of fs.readFileSync(file, 'utf8').split(/^## /m).slice(1)) {
    const name = section.split(/\r?\n/, 1)[0].trim();
    lists[name] = new Set([...section.matchAll(/^\*\*[^*\n]+:\*\* (.+)$/gm)]
      .flatMap((m) => m[1].split(';').map((s) => s.trim())));
  }
  return lists;
}

// Reads the same lists from the Google Doc's Markdown: level 2 headings are
// fields, bullets are options, and some level 3 headings are options too.
function loadDoc(file) {
  const clean = (s) => s.replace(/\\(.)/g, '$1').replace(/\*/g, '')
    .replace(/\s*\((new|max|top level)\b[^)]*\)/gi, '').trim();
  const lists = {};
  let current = null;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
    if (heading && heading[1].length < 3) {
      const name = clean(heading[2]);
      current = ['Grades', 'File Format', 'Subject', 'Tags'].includes(name) ? (lists[name] = new Set()) : null;
    } else if (heading && current && /\(top level/i.test(heading[2])) current.add(clean(heading[2]));
    else if (bullet && current) current.add(clean(bullet[1]));
  }
  const missing = ['Grades', 'File Format', 'Subject', 'Tags'].filter((n) => !lists[n] || lists[n].size < 5);
  if (missing.length) stop(`Could not find these lists in ${file}: ${missing.join(', ')}. Save the doc with its headings and bullets.`);
  return lists;
}

// Returns [width, height], or null if the header can't be read.
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.length < 30) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    return null;
  }
  if (b.readUInt16BE(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

function checkItem(item, ctx) {
  const errors = [];
  const warnings = [];
  const { options, doc, root, avoid } = ctx;
  const title = item.title || '';
  const html = item.description_html || '';
  const text = html.replace(/<[^>]*>/g, ' ').trim();

  if (!title.trim()) errors.push('no title');
  if (title.length > 80) errors.push(`title is ${title.length} characters (limit 80)`);
  if (!text) errors.push('no description');
  if (/<(table|img)\b/i.test(html)) errors.push('description has a table or image, which the editor does not support');
  if (/\b\d+[- ](page|slide)s?\b/i.test(text)) warnings.push('description mentions a page or slide count');

  // href values count too, since a link can hide an old store address.
  const fileNames = [item.resource, item.preview, item.cover, ...(item.thumbnails || [])].filter(Boolean);
  const searchable = [title, html, ...fileNames].join('\n').toLowerCase();
  for (const word of avoid) {
    if (searchable.includes(word.toLowerCase())) errors.push(`contains "${word}", which is on the avoid list`);
  }

  const checkList = (key, label, max, listName) => {
    const values = item[key];
    if (!Array.isArray(values) || !values.length) {
      errors.push(`no ${label}`);
      return;
    }
    if (values.length > max) errors.push(`${values.length} ${label} (limit ${max})`);
    if (new Set(values).size !== values.length) warnings.push(`repeated ${label}`);
    for (const v of values) {
      if (doc && !doc[listName].has(v)) warnings.push(`"${v}" is not in the Google Doc's list for ${label}; check the live form`);
      else if (!doc && !options[listName].has(v)) warnings.push(`"${v}" is not in the backup list for ${label}; check the Google Doc`);
    }
  };
  checkList('grades', 'grades', Infinity, 'Grades');
  checkList('subjects', 'subjects', 3, 'Subject');
  checkList('formats', 'file formats', 3, 'File Format');
  checkList('tags', 'tags', 10, 'Tags');
  if ((item.grades || []).length > 4) warnings.push(`${item.grades.length} grades; Edusaic warns above 4`);

  if (item.price_type === 'Paid') {
    if (!/^\d+(\.\d{1,2})?$/.test(String(item.price ?? '')) || Number(item.price) <= 0) {
      errors.push(`paid, but the price is "${item.price ?? ''}"`);
    }
  } else if (item.price_type !== 'Free') errors.push('price_type must be Paid or Free');

  if (item.pages != null && item.pages !== '' && !/^\d+$/.test(String(item.pages))) errors.push('pages must be digits only');
  for (const [key, label, listName] of [
    ['tax', 'tax category', 'Tax category'],
    ['teaching_duration', 'teaching duration', 'Teaching duration'],
    ['answer_key', 'answer key', 'Answer key'],
  ]) {
    if (item[key] && !options[listName].has(item[key])) errors.push(`"${item[key]}" is not a known ${label}`);
  }

  const thumbs = item.thumbnails || [];
  if (thumbs.length > 3) errors.push(`${thumbs.length} thumbnails (limit 3)`);
  if (!item.resource) errors.push('no resource file');
  if (!item.cover) errors.push('no cover');
  if (!item.preview) warnings.push('no preview file');

  const checkFile = (name, label, types, maxMB) => {
    if (!name) return;
    const ext = path.extname(name).toLowerCase();
    if (!types.includes(ext)) errors.push(`${label} type ${ext || '(none)'} is not accepted: ${name}`);
    if (!root) return;
    const onDisk = (item.staging || {})[name] || name;
    // Batch files may use Windows separators; make them work anywhere.
    const file = path.join(root, ...String(item.folder || '').split(/[\\/]/), onDisk);
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      errors.push(`${label} not found: ${file}`);
      return;
    }
    if (stat.size === 0) errors.push(`${label} is empty: ${onDisk}`);
    if (stat.size > maxMB * MB) errors.push(`${label} is ${(stat.size / MB).toFixed(1)} MB (limit ${maxMB} MB)`);
    if (label === 'cover' && IMAGE.includes(ext)) {
      let size = null;
      try { size = imageSize(file); } catch { /* reported below */ }
      if (!size) warnings.push('could not read the cover size; check that it is square');
      else if (size[0] !== size[1]) errors.push(`cover is ${size[0]}x${size[1]}, not square`);
    }
  };
  checkFile(item.resource, 'resource', RESOURCE, 2048);
  checkFile(item.preview, 'preview', ['.pdf', ...IMAGE], 30);
  checkFile(item.cover, 'cover', IMAGE, 4);
  for (const t of thumbs) checkFile(t, 'thumbnail', IMAGE, 4);

  return { errors, warnings };
}

const args = parseArgs(process.argv.slice(2));
let batch;
try {
  batch = JSON.parse(fs.readFileSync(args.batch, 'utf8').replace(/^\uFEFF/, ''));
} catch (e) {
  stop(`Could not read ${args.batch}: ${e.message}`);
}
if (!Array.isArray(batch)) stop('The batch file must be a JSON array of products');
if (args.root && !fs.existsSync(args.root)) stop(`Product folder not found: ${args.root}`);

const options = loadOptions(path.join(__dirname, '..', 'references', 'edusaic-form.md'));
let doc = null;
if (args.doc) {
  if (!fs.existsSync(args.doc)) stop(`Doc file not found: ${args.doc}`);
  doc = loadDoc(args.doc);
}
const seen = new Map();
let errorCount = 0;
let warningCount = 0;
batch.forEach((item, i) => {
  const { errors, warnings } = checkItem(item, { options, doc, root: args.root, avoid: args.avoid });
  const key = (item.title || '').trim().toLowerCase();
  if (key && seen.has(key)) errors.push(`same title as product ${seen.get(key)}`);
  else if (key) seen.set(key, i + 1);
  errorCount += errors.length;
  warningCount += warnings.length;
  if (errors.length || warnings.length) {
    console.log(`\n${i + 1}. ${item.title || item.folder || '(untitled)'}`);
    errors.forEach((e) => console.log(`   ERROR   ${e}`));
    warnings.forEach((w) => console.log(`   warning ${w}`));
  }
});
console.log(`\n${batch.length} products checked: ${errorCount} errors, ${warningCount} warnings` +
  (args.root ? '' : ' (files on disk not checked; pass --root to include them)'));
process.exit(errorCount ? 1 : 0);
