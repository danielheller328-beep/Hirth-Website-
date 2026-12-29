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
const fast = require('./fast.cjs');
let {html,embedded} = fast.prepare(require('./opening.cjs').restore(read('index.html')));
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

const pages = {};
for (const [id, slug, label] of [
  ['home', '', 'The Hirth Group'], ['properties-for-sale','for-sale','Properties for Sale'],
  ['properties-for-lease','for-lease','Properties for Lease'], ['properties-closed','closed','Closed Sales'],
  ['properties-leased','leased','Leased Properties'], ['about-team','team','Our Team'],
  ['about-services','services','Services'], ['about-testimonials','testimonials','Testimonials'],
  ['daniel-hirth','daniel-hirth','Daniel Hirth'], ['alex-reyhan','alex-reyhan','Alex Reyhan'],
  ['contact','contact','Contact']
]) {
  const path = slug ? '/' + slug + '/' : '/';
  const title = slug ? label + ' | The Hirth Group' : label;
  pages[id] = {path, seo:{title, tags:{'og:title':title, 'og:url':origin+path, 'og:type':'website'}}};
}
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
// Resolve flat uploads before rendering, including navigation from the homepage.
const copies = {};
for (const l of listings) {
  for (const src of [l.image, ...(l.gallery || []), l.flyer]) {
    if (typeof src === 'string' && src.startsWith('assets/') && !fs.existsSync(src) && fs.existsSync(path.basename(src))) {
      copies[src] = path.basename(src);
    }
  }
}
const media = p => typeof p==='string' ? embedded[path.basename(p)] || p : p;
const optimizedListings = listings.map(l=>({image:media(l.image),gallery:(l.gallery || []).map(media)}));
const photos = require('./photos.cjs')(optimizedListings, copies);
const gallery = read(__dirname + '/gallery.jsx').trimEnd();
replace(/\/\/ BEGIN property mapping[\s\S]*?\/\/ END property mapping/, [
  '// BEGIN property mapping',
  'window.propertyRoutes = new Map();',
  'const rootCopies = ' + JSON.stringify(copies).replaceAll('<','\\u003c') + ';',
  'window.sitePages = ' + JSON.stringify(pages) + ';',
  'const propertyRecords = ' + JSON.stringify(records).replaceAll('<','\\u003c') + ';',
  'LISTINGS.filter(l => l.status !== "closed").concat(SOLD_LIST).forEach((l,i) => {',
  '  Object.assign(l,propertyRecords[i]);',
  '  if (rootCopies[l.image]) l.image = rootCopies[l.image];',
  '  if (rootCopies[l.flyer]) l.flyer = rootCopies[l.flyer];',
  '  if (l.gallery) l.gallery = l.gallery.map(p => rootCopies[p] || p);',
  '  window.propertyRoutes.set(l.path, l);',
  '});',
  'const photoSizes = ' + JSON.stringify(photos).replaceAll('<','\\u003c') + ';',
  'function largePhoto(p) { return photoSizes[p]?.large || p; }',
  'function thumbPhoto(p) { return photoSizes[p]?.thumb || p; }',
  gallery,
  '// END property mapping'
].join('\n'));
// Apply to both the editable homepage and the compiled direct links.
html = html
  .replace(/^\(function\(\)\{try\{LISTINGS\.forEach.*XMLHttpRequest.*$/m, '')
  .replace(/const items = LISTINGS\.filter\((.+)\);/, 'const items = React.useMemo(() => LISTINGS.filter($1), [status]);')
  .replaceAll('image={l.image && window.__ASSET ? window.__ASSET(l.image) : l.image}', 'image={largePhoto(l.image && window.__ASSET ? window.__ASSET(l.image) : l.image)}')
  .replace(/<img src=\{shots\[Math.min\(shot,[^\n]+?\/>/, '<ListingPhoto key={listing.path} src={largePhoto(shots[Math.min(shot, shots.length - 1)])} shots={shots} title={listing.title} />')
  .replace('src={src} alt="" loading="lazy" decoding="async"', 'src={thumbPhoto(src)} alt="" loading="lazy" decoding="async"')
  .replace("animation: 'pageIn 0.3s var(--ease-out) both'", "overscrollBehavior: 'contain'")
  .replace('  const [shot, setShot] = React.useState(0);\n  React.useEffect(() => { setShot(0); }, [listing && listing.title]);', '  const [shot, setShot] = React.useState(0);')
  .replace('<ListingModal listing={selected}', '<ListingModal key={selected?.path || "closed"} listing={selected}');
// Keep normal browser actions (copy, modifier click and open in new tab).
html = html.replace(/href="#" onClick=\{\(e\) => \{ e.preventDefault\(\); go\(([^)]+)\); \}\}/g,
    'href={window.sitePages[$1].path} onClick={e => go($1, e)}')
  .replace(/onClick=\{\(\) => go\(('(?:properties-for-sale|about-[a-z]+|contact)'|m\.page)\)\}/g,
    'href={window.sitePages[$1].path} onClick={e => go($1, e)}')
  .replace("onClick={() => { go('contact'); }}", "href={window.sitePages.contact.path} onClick={e => go('contact', e)}");
// Reapply the card fallback if a later export replaces the design bundle.
// Only try photos for the same listing; reuse its normal empty state at the end.
const cardMedia = `  const [failedPhotos, setFailedPhotos] = React.useState([]);
  const cardPhoto = [image, ...(gallery || [])].find(src => src && !failedPhotos.includes(src));
  const media = cardPhoto ? /*#__PURE__*/React.createElement("img", {
    src: cardPhoto,
    onError: () => setFailedPhotos(previous => previous.concat(cardPhoto)),`;
const ds = read('ds-bundle.js')
  .replace('function PropertyCard({\n  image,\n  title,', 'function PropertyCard({\n  image,\n  gallery,\n  title,')
  .replace('  const media = image ? /*#__PURE__*/React.createElement("img", {\n    src: image,', cardMedia)
  .replace('    src: cardPhoto,\n    onError:', '    src: cardPhoto,\n    loading: "lazy", decoding: "async",\n    onError:')
  .replace('if (onOpen) {', 'if (onOpen && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) {')
  .replaceAll('const go = page => e => {\n    e.preventDefault();', 'const go = page => e => {\n    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;\n    e.preventDefault();')
  .replace(/href: "#",\n    onClick: go\(([^)]+)\)/g, 'href: window.sitePages?.[$1]?.path || "#",\n    onClick: go($1)');
write('ds-bundle.js', ds);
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
const source = fast.compile(blocks.map(b => b[1]).join('\n;\n'),embedded);
// Only ship code built by the pinned compiler.
const compiler = process.env.HIRTH_COMPILER;
let js;
if (compiler && fs.existsSync(compiler) && crypto.createHash('sha384').update(fs.readFileSync(compiler)).digest('base64') === 'm08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y') {
  js = require(path.resolve(compiler)).transform(source, {presets:['react'],compact:true,comments:false}).code;
}
const jsx = shared(js ? 'site.js' : 'site.jsx', js || source);
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const style = shared('site.css',css.replaceAll("url('assets/", "url('/assets/"));
const closed = html.match(/<script>(\/\/ Auto-generated manifest[\s\S]*?)<\/script>/)[1];
const manifest = shared('closed.js',closed);
let shell = html
  .replace(/<script src="([^"]+)"/g, '<script defer src="$1"')
  .replace('<script defer src="ds-bundle.js" defer>', '<script defer src="ds-bundle.js">')
  .replace('<base href="/">','<base href="/">\n<style>html,body{background:#0b141a;margin:0}</style>')
  .replace(/<script type="text\/babel">[\s\S]*?<\/script>/g, '')
  .replace('<style>' + css + '</style>', '<link rel="stylesheet" href="'+style+'">')
  .replace('<script>' + closed + '</script>', '<script defer src="'+manifest+'"></script>\n<script type="text/babel" src="'+jsx+'"></script>');
if (js) shell = shell.replace(/<script defer src="https:\/\/unpkg.com\/@babel\/standalone[^>]+><\/script>/, '')
  .replace('<script type="text/babel" src="'+jsx+'"', '<script defer src="'+jsx+'"');
if (!js) throw Error('Verified compiler required: refusing to publish a slower runtime');
const featured = (data.FEATURED || []).flatMap(l => {
  const i = listings.indexOf(l);
  if (i<0) return [];
  const file = copies[optimizedListings[i].image] || optimizedListings[i].image;
  const src = photos[file]?.large || file;
  return ['<a href="'+records[i].path+'">'+
    (src ? '<img loading="lazy" decoding="async" fetchpriority="low" src="'+escape(src)+'" alt="'+escape(l.title)+'">' : '')+
    '<div style="padding:20px 24px 24px"><h3 style="font-size:20px">'+escape(l.title)+'</h3>'+
    '<p style="font-size:11.5px;text-transform:uppercase;letter-spacing:.14em;margin-top:8px;color:var(--text-muted)">'+escape(l.meta || '')+'</p>'+
    '<p style="color:var(--gold-200);font-weight:600;margin-top:16px">'+escape(l.price || '')+'</p></div></a>'];
});
({html,shell}=fast.render({html,shell,jsx,manifest,style,css,closed,shared,featured}));
const paths = ['/'];
for (const {path:url,seo} of Object.values(pages)) {
  if (url === '/') continue;
  const meta = Object.entries(seo.tags).map(([key,value]) => '<meta data-property property="'+key+'" content="'+escape(value)+'">').join('\n');
  const first = optimizedListings.find((l,i)=>url==='/'+listings[i].status+'/');
  const file = first && (copies[first.image] || first.image);
  const cover = photos[file]?.large || file;
  const preload = cover && !cover.startsWith('data:') ? '<link rel="preload" as="image" href="'+escape(cover)+'">' : '';
  const page = shell.replace('<base href="/">',()=>'<base href="/">'+preload).replace('<title>The Hirth Group</title>', '<title>'+escape(seo.title)+'</title>\n'+meta)
    .replace('rel="canonical" href="' + origin + '/"', 'rel="canonical" href="' + origin + url + '"');
  const firstPaint = require('./first-paint.cjs').section(url,seo,records,listings);
  write('.' + url + 'index.html', page.replace('<div id="root"></div>',()=>'<div id="root">'+firstPaint+'</div>'));
  paths.push(url);
}
records.forEach(({path:url,seo:{title,tags}},i) => {
  const l = listings[i];
  const tagsHTML = Object.entries(tags).map(([key,value]) =>
    '<meta data-property ' + (key.startsWith('og:')?'property':'name') + '="' + key + '" content="' + escape(value) + '">').join('\n');
  const cover = media(copies[l.image] || l.image);
  const photo = photos[cover]?.large || (cover?.startsWith('properties/photos/') ? cover : tags['og:image']);
  const preload = photo ? '<link rel="preload" as="image" fetchpriority="high" href="' + escape(photo) + '">' : '';
  const preview = '<div data-first-photo style="max-width:1180px;margin:auto;background:var(--surface-inverse)">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;padding:20px 32px;background:var(--navy-950)">' +
    '<a href="' + pages['properties-' + (l.status === 'in-escrow' ? 'for-sale' : l.status)].path + '" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--text-inverse-secondary);font:var(--weight-medium) 12px var(--font-sans);letter-spacing:var(--tracking-caps);text-transform:uppercase"><span style="font-size:15px">←</span>Back to Listings</a>' +
    '<img src="assets/logo-hirth-white.png" alt="The Hirth Group" style="height:40px;width:auto"></div>' +
    '<div style="width:100%;aspect-ratio:16/9;background:var(--navy-900)">' +
    (photo ? '<img fetchpriority="high" src="' + escape(photo) + '" alt="' + escape(l.title) + '" style="display:block;width:100%;height:100%;object-fit:contain">' : '') +
    '</div>' +
    (photo && l.gallery?.length ? '<div style="display:flex;gap:10px;padding:14px 44px 0;flex-wrap:wrap">' +
      [l.image,...l.gallery].map((src,k) => '<img loading="lazy" decoding="async" alt="" src="' + escape(photos[media(copies[src] || src)]?.thumb || media(copies[src] || src)) + '" style="box-sizing:border-box;width:104px;height:68px;object-fit:cover;border:' + (k ? '1px solid var(--border-inverse);opacity:.62' : '2px solid var(--gold-500)') + '">').join('') + '</div>' : '') +
    '</div>';
  const fallback = '<main style="padding:2rem;color:white;background:#0b141a"><h1>' + escape(l.title) +
    '</h1><p>' + escape(tags.description) + '</p>' +
    (Array.isArray(l.description) ? l.description.map(p => '<p>' + escape(p) + '</p>').join('') : '') +
    '<a style="color:white" href="/">The Hirth Group</a></main>';
  const page = shell.replace('<base href="/">', () => '<base href="/">' + preload).replace('<title>The Hirth Group</title>', () => '<title>' + escape(title) + '</title>\n' + tagsHTML)
    .replace('rel="canonical" href="' + origin + '/"', 'rel="canonical" href="' + origin + url + '"')
    .replace('<div id="root"></div>', () => '<div id="root">' + preview + fallback + '</div>');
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
