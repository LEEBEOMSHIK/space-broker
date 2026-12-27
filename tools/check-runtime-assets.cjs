'use strict';

// Read-only inventory for the classic scripts loaded by index.html.
const fs = require('node:fs');
const path = require('node:path');
const { posix } = path;

// Local merchant studies are gitignored. The classic merchant works without them.
const localOnly = new Set(['assets/ruan/merchant.png', 'assets/ruan/ruan-local.glb']);
const excluded = /(?:^|\/)(?:playtest|tools|tests|docs|handoff)\/|\.blend\d*$|^(?!assets\/guide\/).*\.(?:mp4|webm|mov)$/i;

function htmlReferences(html, add) {
  for (const [tag] of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
    for (const attr of tag.matchAll(/\s(?:src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      add(attr[1] ?? attr[2] ?? attr[3]);
    }
  }
}

function cssReferences(css, add) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of clean.matchAll(/(?:\burl\(\s*|@import\s+(?=["']))(?:"([^"]*)"|'([^']*)'|([^\s)]+))/gi)) {
    add(match[1] ?? match[2] ?? match[3]);
  }
}

function scriptReferences(script, add) {
  // Match complete strings before comments so URLs inside strings survive.
  const tokens = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|(["'`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g;
  for (const match of script.matchAll(tokens)) {
    const value = match[2];
    if (!value) continue;
    const end = match.index + match[0].length;
    const joined = /^\s*\+/.test(script.slice(end, end + 32));
    // Includes paths embedded in HTML strings such as <img src="assets/...">.
    for (const ref of value.matchAll(/(?:^|["'(])((?:\.{0,2}\/)*(?:assets|playtest)\/[^"'<>)]*)/g)) {
      add(ref[1], joined && ref.index + ref[0].length === value.length);
    }
    // Only standalone root textures, never a suffix like name + '-4k.png'.
    if (!/\+\s*$/.test(script.slice(Math.max(0, match.index - 32), match.index)) &&
        /^(?:\.\/|\/)?[\w-]+\.(?:png|webp|jpe?g|svg|ogg|glb|mp4|blend\d*)(?:[?#].*)?$/i.test(value)) {
      add(value, joined);
    }
  }
}

// Explicit variants for files that the game selects at runtime. Keep unknown
// prefixes visible even when all known files are on disk.
function variants(catalog) {
  return [
    ...catalog.ships.map(ship => ship.portrait),
    ...catalog.crew.flatMap(({ id }) => ['', '-reverse', '-aura', '-cast']
      .map(suffix => 'assets/guide/link-' + id + suffix + '.mp4')),
    ...['finish', 'detail'].flatMap(name => ['', '-4k'].map(s => 'assets/eva/' + name + s + '.png')),
    ...['broker-hulls', 'broker-refits'].map(name => 'assets/orbit/' + name + '.png'),
    ...['A-crescent', 'B-citadel', 'C-occultation'].map(name => 'assets/flagships/' + name + '.png'),
    ...['nav-brass', 'departure', 'departure-pulse', 'orbital-dawn', 'escape-velocity',
      'undertow', 'slo-impacts', 'field-recordings', 'weapon-takes', 'redline', 'orbit-impacts']
      .map(name => 'assets/audio/' + name + '.ogg')
  ];
}

function audit(root = path.resolve(__dirname, '..'), catalog = null) {
  const required = new Set(), optional = new Map(), dynamic = new Map(), errors = [];
  const entries = new Map();
  function status(file) {
    // Windows lookups alone would miss case errors on a Linux host.
    let dir = root;
    const full = path.join(root, file);
    for (const part of file.split('/')) {
      if (!entries.has(dir)) {
        const list = fs.readdirSync(dir, { withFileTypes: true });
        entries.set(dir, new Map(list.map(item => [item.name, item])));
      }
      const item = entries.get(dir).get(part);
      if (!item) return 'missing or wrong case';
      if (item.isSymbolicLink()) return 'symbolic link';
      dir = path.join(dir, part);
      if (!item.isDirectory() && dir !== full) return 'not a directory';
    }
    const stat = fs.statSync(dir);
    return !stat.isFile() ? 'not a file' : !stat.size ? 'empty' : 'present';
  }
  function visit(file, from) {
    if (file.startsWith('../') || file === '..' || /[:\\]/.test(file) || excluded.test(file)) {
      errors.push(`${from} -> ${file} (excluded)`);
      return;
    }
    if (required.has(file)) return;
    if (localOnly.has(file)) {
      optional.set(file, status(file));
      return;
    }
    required.add(file);
    const state = status(file);
    if (state !== 'present') {
      errors.push(`${from} -> ${file} (${state})`);
      return;
    }
    if (!/\.(?:html|css|js)$/i.test(file)) return;
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    // fetch() and Image.src resolve against the document, CSS against the sheet.
    const base = file.endsWith('.css') ? posix.dirname(file) : '.';
    function add(raw, joined = false) {
      const url = raw.trim().split(/[?#]/)[0];
      if (!url || /^(?:[a-z]+:|\/\/)/i.test(url)) return;
      let target;
      try {
        target = posix.join(url.startsWith('/') ? '.' : base, decodeURIComponent(url));
      } catch {
        errors.push(`${file} -> ${url} (invalid URL encoding)`);
        return;
      }
      if ((joined && !posix.extname(target)) || target.includes('${') || target.endsWith('/')) {
        const prefix = target.split('${')[0];
        if (!dynamic.has(prefix)) dynamic.set(prefix, new Set());
        dynamic.get(prefix).add(file);
      } else visit(target, file);
    }
    if (file === 'index.html') {
      const html = text.replace(/<!--[\s\S]*?-->/g, '');
      htmlReferences(html, add);
      for (const [, css] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) cssReferences(css, add);
      for (const [, js] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) scriptReferences(js, add);
    } else if (file.endsWith('.css')) cssReferences(text, add);
    else scriptReferences(text, add);
  }
  visit('index.html', 'entry');
  if (catalog) for (const file of variants(catalog)) visit(file, 'runtime variants');
  return { required, optional, dynamic, errors };
}

if (require.main === module) {
  const { required, optional, dynamic, errors } = audit(undefined, require('../handoff/OrbitCatalog.json'));
  console.log(`Required paths: ${required.size} | Local-only: ${optional.size} | Dynamic prefixes: ${dynamic.size} | Errors: ${errors.length}`);
  for (const [file, state] of optional) console.log('Local-only:', file, state);
  for (const [prefix, files] of dynamic) console.log('Dynamic (known variants only):', prefix + '*', [...files].join(', '));
  for (const message of errors) console.error(message);
  if (errors.length) process.exitCode = 1;
}
module.exports = { audit };
