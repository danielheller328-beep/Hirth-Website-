// Keep the editable export for rebuilds, but never send its duplicate JSX and
// inventory down the wire. A fresh upload replaces the source on the next run.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const source = __dirname + '/home-source.html';
const mark = '<!-- hirth:compiled-home -->';
exports.restore = html => html.includes(mark) && !html.includes('<script type="text/babel">')
  ? fs.readFileSync(source,'utf8') : html;

// Store the four optimized textures with the builder so uploads work even
// on runners without ImageMagick. Re-encode only if the source changes.
const cached = require('./opening-images.json');
function compact(file,width,quality) {
  const entry = cached[file];
  if (entry && entry.width===width && entry.quality===quality && entry.hash===require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')) return entry.url;
  try {
    const bytes = execFileSync('convert',[file,'-resize',width+'x>', '-strip','-quality',String(quality),'webp:-']);
    return 'data:image/webp;base64,'+bytes.toString('base64');
  } catch {
    return '/'+file;
  }
}
exports.page = ({html,shell,layout,headHome,home,featured}) => {
  fs.writeFileSync(source,html);
  const logo=compact('assets/logo-hirth-white.png',256,94);
  const map=compact('assets/maps/la-hero-dark.jpg',720,73);
  const css=fs.readFileSync('properties/layout.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ');
  // The same small assets back both the initial markup and interactive page.
  // Use the same map framing on phones before and after React takes over.
  const styles = '<style>'+css+
    ':root{--first-mark:url("'+logo+'");--first-map:url("'+map+'")}'+
    'nav img[alt="The Hirth Group"],.dive-final img[alt="The Hirth Group"]{aspect-ratio:1;background:var(--first-mark) center/contain no-repeat}'+
    '.dive-sticky{background:linear-gradient(#0b141ab5,#0b141ada),var(--first-map) center/cover!important}'+
    '@media(max-width:900px){.dive-sticky [data-cursor-par="16"]>div{width:max(128%,165svh)!important;transform:translate(-50%,-50%)!important}'+
    '.dive-sticky .map-tint{background-image:var(--first-map)!important}.dive-sticky .mk{opacity:.6}}'+
    '@media(max-width:900px){.world-map{background-image:var(--first-map)}.texture-map::before{background-image:var(--first-map)}}'+
    '.first-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}'+
    '.first-cards a{display:block;color:white;background:var(--surface-card);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);overflow:hidden}'+
    '.first-cards img{width:100%;aspect-ratio:3/2;object-fit:cover}'+
    '</style>';
  const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const stats = [...html.matchAll(/value: '([^']+)', suffix: '([^']*)', label: '([^']+)', countUp/g)]
    .map(([,v,s,l])=>'<div style="text-align:center"><div style="font:400 clamp(48px,5.2vw,72px)/1.02 var(--font-display);font-variant-numeric:tabular-nums;letter-spacing:-.01em;white-space:nowrap">'+escape(v)+'<span style="color:var(--gold-300)">'+escape(s)+'</span></div><div style="font-size:12.5px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--gold-400);margin-top:14px">'+escape(l)+'</div></div>');
  const below = (stats.length?'<section class="statband3d" style="padding:64px var(--container-pad);background:linear-gradient(160deg,#16323f,#0b1820);color:white"><div class="reveal-up" data-in="1"><div style="display:flex;align-items:center;justify-content:center;gap:clamp(40px,7vw,96px)">'+stats.join('<div class="stat-div" style="height:72px;width:1px;background:var(--border-inverse)"></div>')+'</div></div></section>':'')+
    (featured.length?'<section class="container" style="padding-block:var(--space-10);color:white"><a href="/for-sale/" style="color:var(--blue-400);letter-spacing:.2em;font-size:13px">FEATURED LISTINGS</a><h2 style="font-size:var(--text-h2);margin:16px 0 48px">Currently on the Market</h2><div class="r-grid-4 first-cards">'+featured.join('')+'</div></section>':'');
  const first = home.replaceAll('/assets/logo-hirth-white.png',logo)
    .replace('</div></main>','<small style="position:absolute;right:14px;bottom:10px;color:#ffffff85;font-size:10px">Maps © OpenStreetMap contributors · © CARTO</small></div></main>');
  return shell.replace('<base href="/">','<base href="/">'+mark)
    .replace('<link rel="stylesheet" href="'+layout+'">',()=>styles)
    .replace('<link rel="preload" href="/assets/logo-hirth-white.png" as="image">','')
    .replace('var s=t.getAttribute("src")||"";', 'var s=t.getAttribute("src")||"";if(s.endsWith("/logo-hirth-white.png")&&window.homeMark&&s!==window.homeMark){t.src=window.homeMark;return;}')
    .replace('</body>','<script>window.homeMark=document.querySelector("nav img").src;</script></body>')
    .replace('</head>',()=>headHome+'</head>')
    .replace('<body>',()=>'<body>'+require('./globe.cjs')(compact,logo))
    .replace('<div id="root"></div>',()=>'<div id="root">'+first+below+'</div>');
};
