// Start page interactions without waiting for the full icon set or duplicate
// demo pages from the design export. Keep the complete sources for uploads.
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const marker='ReactDOM.createRoot(';
exports.prepare=(design,js,shared)=>{
  const runtime=read('properties/vendor/runtime.js');
  const split=runtime.lastIndexOf('/**', runtime.indexOf('@license lucide v'));
  if(split<0 || !js.includes(marker)) throw Error('Unknown website runtime');
  const icons=shared('icons.js',runtime.slice(0,runtime.indexOf('/**'))+runtime.slice(split)+
    '\n;if(window.lucide && document.documentElement.hasAttribute("data-ready"))window.lucide.createIcons();');
  // These views are defined by the current upload, not its template.
  const core=design.replace(/\/\/ deploy\/assets\/maps\/map-bounds.js[\s\S]*?(?=__ds_ns.Button = __ds_scope.Button;)/,'');
  const renderer=require('./prerender.cjs');
  const cards=require('./cards.cjs')(renderer(core,js));
  js='const cardFiles='+JSON.stringify(cards)+';const cardSrc=src=>cardFiles[src]||src;\n'+js;
  js=js.replaceAll('image:largePhoto(l.image&&window.__ASSET?window.__ASSET(l.image):l.image)','image:cardSrc(largePhoto(l.image&&window.__ASSET?window.__ASSET(l.image):l.image))')
    .replace('src:src,alt:l.title,loading:', 'src:cardSrc(src),alt:l.title,loading:')
    .replace('src:m.photo,alt:m.name','src:cardSrc(m.photo),alt:m.name')
    .replace("src:window.__ASSET?window.__ASSET('team-daniel-alex.jpg'):'team-daniel-alex.jpg'",  'src:cardSrc("team-daniel-alex.jpg")');
  const render=renderer(core,js);
  // Fetch photos a few screens before they are needed, in both directions.
  const ahead=`
  (()=>{
    let timer=0;
    const load=()=>{
      timer=0;
      const reach=innerHeight*4;
      document.querySelectorAll('img[loading="lazy"]').forEach(img=>{
        const box=img.getBoundingClientRect();
        if(box.bottom>-reach && box.top<innerHeight+reach) img.loading='eager';
      });
    };
    const queue=()=>{if(!timer) timer=setTimeout(load,150)};
    addEventListener('scroll',queue,{passive:true});
    if(document.readyState==='complete') queue(); else addEventListener('load',queue,{once:true});
  })();`;
  const start=js.slice(0,js.lastIndexOf(marker)).replace('function App(){',`function App(){
    React.useEffect(()=>{
      document.documentElement.setAttribute('data-ready','');
      const menu=document.getElementById('quick-nav');
      if(menu) menu.addEventListener('click',event=>{if(event.target.closest('a')) menu.open=false;});
    },[]);
  `)+`
  {
    const node=document.getElementById('root');
    const app=React.createElement(App);
    if(node.dataset.page===location.pathname && !new URLSearchParams(location.search).has('go')){
      ReactDOM.hydrateRoot(node,app);
    } else ReactDOM.createRoot(node).render(app);
  }`+ahead;
  const bundle=shared('browse.js',[runtime.slice(0,split),core,read('properties/closed.js'),start].join('\n;\n'));
  return {render,icons,bundle,cards};
};

exports.shell=(page,{bundle,icons,cards})=>page
  .replace(/<script defer src="[^"]+"><\/script>\s*/g,'')
  .replace('<body>',()=>'<body><script>window.cardOriginal='+JSON.stringify(Object.fromEntries(Object.entries(cards).map(([src,dest])=>[dest,src])))+';document.addEventListener("error",function(e){const t=e.target;if(t.tagName!=="IMG")return;const src=window.cardOriginal[t.getAttribute("src")];if(src){e.stopImmediatePropagation();t.src=src}},true)</script>')
  .replace('</head>',()=>'<style>'+exports.style+'</style><script defer src="'+bundle+'"></script><script defer fetchpriority="low" src="'+icons+'"></script></head>')
  .replace(/\/\/ Scroll-reveal driver[\s\S]*?(?=\/\/ Cursor:)/,
    'if(matchMedia("(hover:hover) and (pointer:fine)").matches) document.documentElement.classList.add("anim-ok");\n')
  .replace("const SEL = '.tilt3d, .svc';","if (!matchMedia('(pointer:fine)').matches) return;\n  const SEL = '.tilt3d, .svc';")
  .replace("if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;",
           "if (!window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer:fine)').matches) return;");

// Never cover the page with invisible scroll targets. Keep the globe and
// the other design elements independent of reveal timers.
exports.style=`
html.anim-ok :is(.reveal3d,.reveal-up,.reveal-left,.reveal-right,.reveal-clip,.reveal-lines>*) {
  opacity:1!important;filter:none!important;clip-path:none!important;transition-delay:0s!important
}
html.anim-ok :is(.reveal3d,.reveal-up,.reveal-left,.reveal-right,.reveal-clip):not([data-in]),html.anim-ok .reveal-lines:not([data-in])>*{transform:none}
.sold-cell{content-visibility:visible;aspect-ratio:4/3}
/* The ambient glows used masks, blurs and blend modes across the whole screen.
   Those force the browser to keep and redraw several huge layers, which showed
   up as blank areas when scrolling back up. Plain gradients look the same. */
.world-bg{-webkit-mask-image:none;mask-image:none}
.world-aurora,.orb{mix-blend-mode:normal}
.orb{filter:none}
.orb1{width:760px;height:760px;top:-260px;right:-240px;background:radial-gradient(circle,rgba(27,156,216,.15),rgba(27,156,216,.06) 38%,transparent 68%)}
.orb2{width:680px;height:680px;bottom:-280px;left:-260px;background:radial-gradient(circle,rgba(79,107,124,.14),rgba(79,107,124,.06) 38%,transparent 68%)}
.orb3{width:640px;height:640px;background:radial-gradient(circle,rgba(205,163,95,.11),rgba(205,163,95,.04) 38%,transparent 68%)}
/* Swiping up at the top must not turn into an accidental full page reload. */
html{overscroll-behavior-y:none}
@media(pointer:coarse){
  /* Phones keep one still backdrop instead of a stack of moving ones. */
  .world-zoom,.world-pan,.world-map,.par-wrap,.hero-par,[data-cursor-par]{will-change:auto!important}
  .world-aurora{inset:0}
  .par-wrap{display:none}
  .reveal3d,.svc-card{transform:none!important;will-change:auto!important}

  .tilt3d{transform:none!important}
  .nav-mobile{max-height:calc(100svh - 90px);overflow:auto}
}
`;
exports.mount=(page,url,render) => {
  const markup=render(url);
  if(!markup.includes('<main ')||!markup.includes('<footer'))throw Error('Incomplete page '+url);
  // Early navigation lives outside the hydrated tree so an open menu
  // stays usable even while React attaches to the existing page.
  const quick = `<details id="quick-nav"><summary aria-label="Menu"><span></span></summary>
    <div>${[['','Home'],['for-sale/','For Sale'],['for-lease/','For Lease'],['closed/','Closed'],['leased/','Leased'],['team/','The Team'],['services/','Services'],['testimonials/','Testimonials'],['contact/','Contact']].map(([path,name])=>'<a href="/'+path+'">'+name+'</a>').join('')}</div></details>
    <style>
    #quick-nav{position:fixed;top:22px;right:var(--container-pad);z-index:101;color:white}
    #quick-nav summary{list-style:none;width:44px;height:44px;cursor:pointer;display:grid;place-items:center;border:1px solid var(--border-inverse);background:#14242e}
    #quick-nav summary::-webkit-details-marker{display:none}
    #quick-nav summary span{width:20px;height:1.5px;background:white;box-shadow:0 6px white,0 -6px white}
    #quick-nav div{position:absolute;right:0;width:240px;background:#14242e;padding:12px;max-height:calc(100svh - 78px);overflow:auto}
    #quick-nav a{display:block;padding:11px;color:white}
    html[data-ready] #quick-nav:not([open]){display:none}
    @media(max-width:900px){html:not([data-ready]) .nav-toggle{visibility:hidden}}
    @media(min-width:901px){#quick-nav{display:none}}
    </style>`;
  return page.replace('<div id="root"></div>',()=>quick+'<div id="root" data-page="'+url+'">'+markup+'</div>');
};
