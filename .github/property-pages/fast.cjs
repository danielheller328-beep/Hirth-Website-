// Keep exports editable. Compile the same application for / and all deep links.
const fs = require('node:fs');
const crypto = require('node:crypto');
const read = p => fs.readFileSync(p, 'utf8');
const hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0,20);
const folder = 'properties/photos/';
function extract(uri) {
  const m = /^data:image\/(jpeg|png|webp);base64,([\w+/=]+)$/.exec(uri);
  if (!m) throw Error('Unsupported inline photo');
  const bytes = Buffer.from(m[2], 'base64');
  const path = folder + hash(bytes) + '.' + (m[1]==='jpeg'?'jpg':m[1]);
  if (!fs.existsSync(path)) fs.writeFileSync(path, bytes);
  return path;
}

exports.prepare = function(html) {
  // Restore the uploaded source before every rebuild, including after a manual edit.
  html = html.replace(/<template data-export>([\s\S]*?)<\/template>/g,(_,tag)=>tag).replace(/<!-- fast-head -->[\s\S]*?<!-- end-fast-head -->/, '')
    .replace(/<!-- fast-preview -->[\s\S]*?<!-- end-fast-preview -->/g, '');
  fs.mkdirSync(folder,{recursive:true});
  const embedded = {};
  for (const [,file] of html.matchAll(/<script [^>]*src="(_assets-\d+\.js)"/g)) {
    const json = read(file).match(/var D=(\{.*\});for\(var k in D\)/);
    if (!json) throw Error('Unknown photo bundle: '+file);
    for (const [name,uri] of Object.entries(JSON.parse(json[1]))) embedded[name]=extract(uri);
  }
  // Photos that were embedded inside the inventory itself.
  html=html.replace(/data:image\/(?:jpeg|png|webp);base64,[\w+/=]{8192,}/g, extract);
  return {html,embedded};
};

exports.compile = function(source,embedded) {
  // Preserve the export's filename resolution without loading every photo on first paint.
  const team = ['daniel-hirth-portrait-2023.jpg','team-alex-reyhan-2023.jpg','team-daniel-alex.jpg'];
  const portraits = team.map(name => {
    const path = 'assets/photos/'+name;
    const image = fs.existsSync(path) ? path : name;
    if (!fs.existsSync(image)) throw Error('Missing team photo: '+name);
    return {image,gallery:[image]};
  });
  const sizes = require('./photos.cjs')(portraits,{});
  for (const {image} of portraits) {
    const name = image.split('/').pop();
    const big = sizes[image]?.large || image;
    const small = sizes[image]?.thumb || big;
    const path = 'assets/photos/'+name;
    source = source.replace(/const HIRTH_AGENTS = \[[\s\S]*?\];/, block=>block.replaceAll(path,small))
      .replaceAll(path,big);
  }
  source = source.replace('<img src={window.__ASSET ? window.__ASSET(\'team-daniel-alex.jpg\')', '<img loading="lazy" decoding="async" src={window.__ASSET ? window.__ASSET(\'team-daniel-alex.jpg\')');
  // Let the visitor scroll immediately; finish the intro on the first scroll.
  if (source.includes('function DiveHero(') && source.includes('const SENS = 1 / 2600;')) {
    source=source.replace(/      \/\/ DESKTOP: the earth[\s\S]*?(?=      const planet = wrap)/,
      '      if (!framesOk || reduced || window.scrollY > 0 || window.__introPlayed) return;\n      window.__introPlayed = true;\n')
      .replace(/      \/\/ Scroll-jack:[\s\S]*?(?=      const setFlat)/,
        '      const onScroll = () => { if (!done && window.scrollY > 0) target = 1; };\n')
      .replace(/      const AUTO_MS = 4200;[^\n]*/, '      const AUTO_MS = 1600;')
      .replace('Math.exp(-dt * 5.0)', 'Math.exp(-dt * 18)').replace('Math.exp(-dt * 4.2)', 'Math.exp(-dt * 20)')
      .replace('if (!done) target = clamp((now - diveStart) / AUTO_MS, 0, 1);', 'if (!done) target = Math.max(target, clamp((now - diveStart) / AUTO_MS, 0, 1));')
      .replace('        if (!done && prog >= 0.985)', '        if (!done && (prog >= 0.985 || window.scrollY > 0 || now - diveStart >= AUTO_MS))')
      .replace('          releaseLock();\n          window.scrollTo({ top: 0 });','')
      .replace(/        raf = requestAnimationFrame\(loop\);\n      \};\n\n      let disposed = false;/,'        if (!done) raf = requestAnimationFrame(loop);\n      };\n\n      let disposed = false;')
      .replace(/      \/\/ Wall-clock backstop[\s\S]*?(?=      window.addEventListener\('scroll', onScroll)/,'      const onResize = () => { place(); onScroll(); };\n')
      .replace('        clearTimeout(watchdog);\n        releaseLock();','');
    if (/releaseLock\(|touchAction = 'none'/.test(source)) throw Error('Unexpected intro controls');
  }
  return 'Object.assign(window.__ASSET_MAP,' + JSON.stringify(embedded).replaceAll('<','\\u003c') + ');\n' + source;
};

exports.render = function({html, shell, jsx, manifest, style, css, closed, shared}) {
  const tokens = read('styles.css').replace(/@import '\.\/(tokens\/[\w-]+\.css)';/g,
    (_,file)=>read(file).replaceAll('../assets/','/assets/'));
  const layout = shared('layout.css',tokens+'\n'+read('properties/vendor/leaflet.css')+'\n'+read('properties/site.css').replace('animation: pageIn 0.7s var(--ease-out) both;', 'animation: none;'));
  const url = path => '/'+path+'?v='+hash(read(path));
  const scripts = [url('properties/vendor/runtime.js'),url('ds-bundle.js'),manifest,jsx]
    .map(src=>'<script defer src="'+src+'"></script>').join('\n');
  const head = '<!-- fast-head --><style>html,body{background:#0b141a;margin:0}</style>\n'+
    '<link rel="stylesheet" href="'+layout+'">\n'+scripts+
    '\n<link rel="preload" href="/assets/logo-hirth-white.png" as="image">\n'+
    '<link rel="preload" href="/assets/fonts/marcellus-400.woff2" as="font" type="font/woff2" crossorigin>\n'+
    '<link rel="preload" href="/assets/fonts/archivo-variable.woff2" as="font" type="font/woff2" crossorigin><!-- end-fast-head -->';
  // Keep the original export scripts inert on the homepage for the next upload.
  const external = /<script (?:defer )?src="(?:https:\/\/unpkg\.com\/[^"]+|_assets-\d+\.js|ds-bundle\.js)"[^>]*><\/script>|<link rel="stylesheet" href="(?:styles\.css|https:\/\/unpkg\.com\/leaflet[^"]*)"[^>]*>/g;
  const start = page=>page.replace('<base href="/">',()=>'<base href="/">'+head);
  shell = start(shell.replace(external,'').replace('<link rel="stylesheet" href="'+style+'">','')
    .replace('<script defer src="'+manifest+'"></script>','').replace('<script defer src="'+jsx+'"></script>',''));
  const inert = tag=>'<template data-export>'+tag+'</template>';
  html=start(html.replace(external,inert).replace('<style>'+css+'</style>',inert)
    .replace('<script>'+closed+'</script>',inert));
  // Do not replay an intro over a usable page. Keep the static and interactive
  // hero the same height, and allow wrapping instead of clipping buttons.
  const headHome = '<!-- fast-preview --><link rel="preload" as="image" href="/assets/maps/la-hero-dark.jpg">'+
    '<style>.dive-wrap:not(.dive-on) .dive-sticky{min-height:100vh;min-height:100svh;padding-block:22px 38px}'+
    '.dive-wrap:not(.dive-on) .dive-final{position:relative!important;width:100%}'+
    '@media(max-width:680px){.dive-final .container{padding-top:82px!important}.dive-final .container>img{height:84px!important;margin-bottom:18px!important}'+
    '.dive-final .container>p:not(:first-of-type),.dive-final .container>p.fx{margin:18px 0 24px!important}'+
    '.dive-final .container a{padding:14px 18px!important;font-size:12px!important}}</style>'+
    '<script>window.__introPlayed=true;</script><!-- end-fast-preview -->';
  const home = require('./first-paint.cjs').home(html);
  if (!home.includes('href="/for-sale/"') || !home.includes('<h1')) throw Error('No homepage navigation');
  html=html.replace('<div id="root"></div>',()=>'<div id="root"><!-- fast-preview -->'+home+'<!-- end-fast-preview --></div>')
    .replace('</head>',()=>headHome+'</head>');
  for (const page of [html,shell]) {
    const active=page.replace(/<template data-export>[\s\S]*?<\/template>/g,'');
    if (/src="(?:https:\/\/unpkg|_assets-)/.test(active) || active.split('src="'+jsx+'"').length!==2)
      throw Error('Check startup scripts before publishing');
  }
  return {html,shell};
};
