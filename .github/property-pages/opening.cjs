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
exports.page = ({html,shell,layout,headHome,home}) => {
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
    '</style>';
  return shell.replace('<base href="/">','<base href="/">'+mark)
    .replace('<link rel="stylesheet" href="'+layout+'">',()=>styles)
    .replace('<link rel="preload" href="/assets/logo-hirth-white.png" as="image">','')
    .replace('var s=t.getAttribute("src")||"";', 'var s=t.getAttribute("src")||"";if(s.endsWith("/logo-hirth-white.png")&&window.homeMark&&s!==window.homeMark){t.src=window.homeMark;return;}')
    .replace('</body>',()=>'<script>window.homeMark="'+logo+'";</script></body>')
    .replace('</head>',()=>headHome+'</head>')
    .replace('<body>',()=>'<body>'+require('./globe.cjs')(compact,logo))
    // Download the app during the opening, but let globe.cjs decide when it runs.
    .replace(/<script defer( fetchpriority="low")? src="(\/properties\/(?:browse|icons)\.js[^"]+)"><\/script>/g,
      (_,low='',src)=>'<link rel="preload" as="script"'+low+' href="'+src+'"><script type="text/plain" data-after-intro src="'+src+'"></script>');
};
