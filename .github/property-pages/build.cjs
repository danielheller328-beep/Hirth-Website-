// Run from the site root after the existing upload normalizer.
// Generate static property pages; all pages share the site's actual React source.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(file, 'utf8');
const write = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
};
const origin = 'https://hirthgroup.com';
let html = read('index.html');
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const data = {};
for (const [, script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
  if (script.includes('window.CLOSED_REAL =') || script.includes('const LISTINGS =')) {
    vm.runInNewContext(script.split('// BEGIN property mapping')[0], {window:data}, {timeout:3000});
  }
}
const listings = data.LISTINGS.filter(l => l.status !== 'closed').concat(data.SOLD_LIST);
if (!listings.length || !data.SOLD_LIST.length) throw Error('Missing property inventory');
const labels = {'for-sale':'For Sale','in-escrow':'In Escrow','for-lease':'For Lease',leased:'Leased',closed:'Closed'};
const ids = new Set();
const records = listings.map(l => {
  const label = labels[l.status];
  const address = slug(l.title);
  if (!address || !label) throw Error('Unknown listing: ' + l.title);
  const sold = l.status === 'closed';
  const amount = sold && l.price && /^\$\d/.test(l.price) ? l.price : '';
  const repeated = listings.some(other => other !== l && slug(other.title) === address);
  const suffix = repeated && sold ? '-closed-' + slug(amount) : '';
  let id = address + suffix;
  if (ids.has(id)) id += '-' + slug(l.status + '-' + l.meta);
  if (ids.has(id)) throw Error('Ambiguous property: ' + id);
  ids.add(id);
  const url = '/properties/' + id + '/';
  const region = (l.meta || '').split('·')[0].trim();
  const detail = [label,amount].filter(Boolean).join(' ');
  const title = [l.title,region].filter(Boolean).join(', ') + ' | ' + detail + ' | The Hirth Group';
  const description = [l.title,detail,l.meta,l.headline || l.dealType,'The Hirth Group'].filter(Boolean).join(' · ').slice(0,200);
  const tags = {description, 'og:title':title, 'og:description':description, 'og:type':'website', 'og:url':origin + url};
  const photo = String(l.image || '');
  if (/^assets\/[\w ./()-]+$/i.test(photo)) {
    const file = fs.existsSync(photo) ? photo : path.basename(photo);
    if (fs.existsSync(file)) tags['og:image'] = new URL(file, origin).href;
  }
  return {path:url,seo:{title,tags}};
});

const replace = (pattern, replacement) => {
  if (!pattern.test(html)) throw Error('Cannot locate ' + pattern);
  html = html.replace(pattern, () => replacement);
};
const routes = read(__dirname + '/routes.jsx').trimEnd();
if (!html.includes('// BEGIN property routes')) {
  replace(/<title>The Hirth Group<\/title>/, '<base href="/">\n<title>The Hirth Group</title>\n<link rel="canonical" href="' + origin + '/">');
  replace(/const listingHolder = [\s\S]*?window\.HirthOpenFlyer = [^\n]+/, 'const flyerOnly = l => l && l.flyer && l.status === "for-lease" && !l.description && !l.specs && !l.gallery && !l.headline;');
  replace(/  const \[selected, setSelected\] = React\.useState\(null\);[\s\S]*?(?=  React\.useEffect\(\(\) => \{\n    const heavy =)/,
    '  // BEGIN property routes\n  // END property routes\n');
  html = html.replaceAll('onOpen={() => window.HirthOpenListing(l)}', 'href={l.path} onOpen={() => window.HirthOpenListing(l)}')
    .replace('<article\n      className="sold-card"', '<a href={l.path} className="sold-card"')
    .replace('onClick={() => window.HirthOpenListing(l)}', 'onClick={(e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); window.HirthOpenListing(l); } }}')
    .replace('</article>\n  );\n});\n\nfunction PropertiesPage', '</a>\n  );\n});\n\nfunction PropertiesPage')
    .replace('.sold-card { box-shadow:', '.sold-card { display: block; text-decoration: none; box-shadow:')
    .replace('onClose={() => setSelected(null)}', 'onClose={closeProperty}')
    .replace('onClose={() => setFlyer(null)}', 'onClose={closeProperty}')
    .replace('onClose(); window.HirthOpenFlyer', 'window.HirthOpenFlyer')
    .replace('onClose(); go(\'contact\');', 'go(\'contact\');')
    .replaceAll("if (e.key === 'Escape') onClose();", "if (listing && e.key === 'Escape') onClose();")
    .replaceAll("document.body.style.overflow = listing ? 'hidden' : '';", "if (listing) document.body.style.overflow = 'hidden';")
    .replaceAll("window.removeEventListener('keydown', onKey); document.body.style.overflow = '';", "window.removeEventListener('keydown', onKey); if (listing) document.body.style.overflow = '';")
    .replace('<h2 style={{ fontFamily: \'var(--font-display)\', fontSize: \'34px\', color: \'#fff\', margin: \'12px 0 0\', lineHeight: 1.12 }}>{listing.title}</h2>', '<h1 style={{ fontFamily: \'var(--font-display)\', fontSize: \'34px\', color: \'#fff\', margin: \'12px 0 0\', lineHeight: 1.12 }}>{listing.title}</h1>');
  replace(/      m\.bindPopup\([^\n]+/, [
    '      const popup = document.createElement("div");',
    '      const heading = document.createElement("strong"); heading.textContent = p.l.title;',
    '      const meta = document.createElement("span"); meta.className = "hg-pop-meta"; meta.textContent = p.l.meta || "";',
    '      const link = document.createElement("a"); link.className = "hg-pop-link"; link.href = p.l.path; link.textContent = "View details →";',
    '      link.onclick = e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); window.HirthOpenListing(p.l); } };',
    '      popup.append(heading, document.createElement("br"), meta, document.createElement("br"), link);',
    '      m.bindPopup(popup, { closeButton: false });'
  ].join('\n'));
  replace(/    \/\/ build a lookup for popup click[\s\S]*?(?=    \/\/ fit to LA)/, '');
  replace(/Object.assign\(window, \{ LISTINGS,[^\n]+/, html.match(/Object.assign\(window, \{ LISTINGS,[^\n]+/)[0] + '\n// BEGIN property mapping\n// END property mapping');
}
replace(/  \/\/ BEGIN property routes[\s\S]*?  \/\/ END property routes/, '  // BEGIN property routes\n' + routes + '\n  // END property routes');
replace(/\/\/ BEGIN property mapping[\s\S]*?\/\/ END property mapping/, [
  '// BEGIN property mapping',
  'window.propertyRoutes = new Map();',
  'const propertyRecords = ' + JSON.stringify(records).replaceAll('<','\\u003c') + ';',
  'LISTINGS.filter(l => l.status !== "closed").concat(SOLD_LIST).forEach((l,i) => {',
  '  Object.assign(l,propertyRecords[i]); window.propertyRoutes.set(l.path, l);',
  '});',
  '// END property mapping'
].join('\n'));
if (!html.includes('href={l.path} className="sold-card"') || html.includes('setSelected(null)') || !html.includes('href={l.path} onOpen')) throw Error('Listing markup changed');

// Keep the uploaded homepage self-contained. The smaller static pages reuse
// its scripts and styles, rather than duplicating the site for every sale.
const crypto = require('node:crypto');
function shared(name, source) {
  const hash = crypto.createHash('sha256').update(source).digest('hex').slice(0,12);
  write('properties/' + name, source);
  return '/properties/' + name + '?v=' + hash;
}
const blocks = [...html.matchAll(/<script type="text\/babel">([\s\S]*?)<\/script>/g)];
const jsx = shared('site.jsx', blocks.map(b => b[1]).join('\n;\n'));
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const style = shared('site.css',css.replaceAll("url('assets/", "url('/assets/"));
const closed = html.match(/<script>(\/\/ Auto-generated manifest[\s\S]*?)<\/script>/)[1];
const manifest = shared('closed.js',closed);
const shell = html
  .replace(/<script type="text\/babel">[\s\S]*?<\/script>/g, '')
  .replace('<style>' + css + '</style>', '<link rel="stylesheet" href="'+style+'">')
  .replace('<script>' + closed + '</script>', '<script src="'+manifest+'"></script>\n<script type="text/babel" src="'+jsx+'"></script>');
const paths = ['/'];
records.forEach(({path:url,seo:{title,tags}},i) => {
  const l = listings[i];
  const tagsHTML = Object.entries(tags).map(([key,value]) =>
    '<meta data-property ' + (key.startsWith('og:')?'property':'name') + '="' + key + '" content="' + escape(value) + '">').join('\n');
  const fallback = '<main style="padding:2rem;color:white;background:#0b141a"><h1>' + escape(l.title) +
    '</h1><p>' + escape(tags.description) + '</p>' +
    (Array.isArray(l.description) ? l.description.map(p => '<p>' + escape(p) + '</p>').join('') : '') +
    '<a style="color:white" href="/">The Hirth Group</a></main>';
  const page = shell.replace('<title>The Hirth Group</title>', () => '<title>' + escape(title) + '</title>\n' + tagsHTML)
    .replace('rel="canonical" href="' + origin + '/"', 'rel="canonical" href="' + origin + url + '"')
    .replace('<div id="root"></div>', () => '<div id="root">' + fallback + '</div>');
  write('.' + url + 'index.html',page);
  paths.push(url);
});
// Only retire pages created by this builder.
const inventory = '.github/property-pages/paths.json';
for (const old of fs.existsSync(inventory) ? JSON.parse(read(inventory)) : []) {
  if (/^\/properties\/[a-z0-9-]+\/$/.test(old) && !paths.includes(old)) fs.rmSync('.'+old+'index.html',{force:true});
}
write(inventory,JSON.stringify(paths,null,2)+'\n');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  paths.map(url => '  <url><loc>' + origin + url + '</loc></url>').join('\n') + '\n</urlset>\n');
write('index.html',html);
console.log('Generated ' + listings.length + ' property pages');
