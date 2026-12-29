// The intro is independent of React so a slow app bundle can't interrupt or
// replay it. It follows the original Earth descent's pace and overlaps, sampled
// into keyframes so the browser can animate it without running any script.
const LA = {x:17.15, y:39.93};
const ss = t => { t=Math.min(1,Math.max(0,t)); return t*t*(3-2*t); };
const seg = (p,a,b) => ss((p-a)/(b-a));
function timeline() {
  // The original eased a 4.2s linear descent through two low-pass filters.
  const dt=1/240, points=[];
  let target=0, smooth=0, p=0;
  for (let t=0; p<0.95; t+=dt) {
    points.push(p);
    target=Math.min(1,t/4.2);
    smooth+=(target-smooth)*(1-Math.exp(-dt*5));
    p+=(smooth-p)*(1-Math.exp(-dt*4.2));
  }
  points.push(0.95);
  const steps=48;
  const frames=(name,style)=>'@keyframes '+name+'{'+Array.from({length:steps+1},(_,i)=>
    +(i/steps*100).toFixed(2)+'%{'+style(points[Math.round(i/steps*(points.length-1))])+'}').join('')+'}';
  const n = v => +v.toFixed(3);
  return {seconds:n((points.length-1)*dt), css:[
    frames('hg-land',p=>'opacity:'+n(1-seg(p,0.82,0.95))),
    frames('hg-earth',p=>{
      const drift=seg(p,0.04,0.46), zoom=1+Math.pow(seg(p,0,0.56),1.5)*1.5;
      return 'transform:translate3d('+n((50-LA.x)*drift)+'%,'+n((50-LA.y)*drift)+'%,0) scale('+n(zoom)+');opacity:'+n(1-seg(p,0.46,0.6));
    }),
    // Keep moving through the final crossfade instead of stopping before it.
    frames('hg-region',p=>'transform:translate3d(-47.78%,-55.4%,0) scale('+n(Math.pow(1.7,seg(p,0.4,1.02)))+');opacity:'+n(seg(p,0.44,0.58))),
    frames('hg-stars',p=>'opacity:'+n(1-seg(p,0.3,0.52))),
    frames('hg-brand',p=>'opacity:'+n(1-seg(p,0.02,0.13))),
    frames('hg-caption',p=>'opacity:'+n(seg(p,0.05,0.1)*(1-seg(p,0.42,0.47)))),
    frames('hg-california',p=>'opacity:'+n(seg(p,0.6,0.65)*(1-seg(p,0.8,0.86))))
  ].join('\n  ')};
}
module.exports = (compact, logo) => {
  const earth=compact('assets/maps/earth-mercator-blue.jpg',820,85);
  const socal=compact('assets/maps/dive-socal-blue.jpg',900,81);
  const {seconds,css}=timeline();
  const run = name => 'animation:'+name+' '+seconds+'s linear both';
  return `<style>
#hg-globe{display:none}
@media (prefers-reduced-motion:no-preference) {
  #hg-globe{display:block;position:absolute;inset:0 0 auto;height:100vh;height:100svh;overflow:hidden;z-index:90;background:radial-gradient(120% 120% at 50% 30%,#0d1822,#04080c 70%);${run('hg-land')},hg-gone 0s ${seconds}s forwards}
  #hg-globe.hg-skip{opacity:0!important;pointer-events:none;transition:opacity .35s ease-out}
  #hg-globe .hg-sky{position:absolute;inset:0;${run('hg-stars')}}
  #hg-globe .dive-planet-wrap{position:absolute;width:74vmin;height:74vmin;left:calc(50% - 37vmin);top:calc(53% - 37vmin);transform-origin:${LA.x}% ${LA.y}%;will-change:transform,opacity;${run('hg-earth')}}
  #hg-globe .dive-planet{box-shadow:inset -7vmin -6vmin 19vmin #000b,inset 0 0 9vmin #08101666;background-image:url("${earth}")}
  #hg-globe .dive-la-glint{left:${LA.x}%;top:${LA.y}%}
  #hg-globe .dive-socal{position:absolute;width:128vmax;height:128vmax;left:50%;top:50%;transform-origin:47.78% 55.4%;background:url("${socal}") center/100% 100%;will-change:transform,opacity;${run('hg-region')}}
  #hg-globe .dive-intro{display:flex;position:absolute;inset:0;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:0 16px;${run('hg-brand')}}
  #hg-globe .dive-intro img{width:210px;filter:drop-shadow(0 3px 8px #0009)}
  #hg-globe .dive-intro span{width:56px;height:2px;background:linear-gradient(90deg,var(--gold),var(--gold-200))}
  #hg-globe p{color:#ffffffbf;text-align:center;text-transform:uppercase;letter-spacing:.22em;font:500 13px var(--font-sans)}
  #hg-globe .dive-label{position:absolute;inset:auto 0 11%;letter-spacing:.3em;font-size:12px;text-shadow:0 1px 6px #000c;${run('hg-caption')}}
  #hg-globe .dive-label:last-child{animation-name:hg-california}
  /* Nobody can see the site's ambient layers behind the Earth. Don't draw them. */
  html.hg-intro :is(.world-bg,.world-aurora,.world-veil,.par-wrap){display:none}
  html.hg-intro .mk-ring{animation-play-state:paused}
  @keyframes hg-gone{to{visibility:hidden}}
  ${css}
}
</style>
<div id="hg-globe" aria-hidden="true">
  <div class="hg-sky"><div class="dive-stars"></div></div>
  <div class="dive-planet-wrap"><div class="dive-planet"><span class="dive-la-glint"></span></div></div>
  <div class="dive-socal"></div>
  <div class="dive-intro"><img alt="" src="${logo}"><span></span><p>Commercial Real Estate · Los Angeles, California</p></div>
  <p class="dive-label">Earth</p><p class="dive-label">Southern California</p>
</div>
<script>
(()=>{
  const globe=document.getElementById('hg-globe'), root=document.documentElement;
  const events=['scroll','wheel','keydown','pagehide'];
  let ended=false, started=false;
  // Start the full app after the descent so it can't freeze the animation.
  // Links and the menu are plain HTML and work before that.
  function start(){
    if(started) return;
    started=true;
    const run=()=>document.querySelectorAll('script[data-after-intro]').forEach(tag=>{
      const script=document.createElement('script');
      script.async=false; script.src=tag.getAttribute('src');
      document.body.append(script);
    });
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run,{once:true}); else run();
  }
  function finish(){
    if(!ended){
      ended=true;
      root.classList.remove('hg-intro');
      events.forEach(name=>removeEventListener(name,skip,true));
      if('scrollRestoration' in history) history.scrollRestoration='auto';
    }
    globe.remove();
    start();
  }
  // Leave gently when the visitor moves on. A resting finger is not a skip.
  function skip(event){
    if(ended) return;
    if(event.type==='pagehide') return finish();
    if(event.type==='scroll' && scrollY<=2) return;
    if(event.type==='keydown' && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) return;
    ended=true;
    root.classList.remove('hg-intro');
    events.forEach(name=>removeEventListener(name,skip,true));
    if('scrollRestoration' in history) history.scrollRestoration='auto';
    globe.style.opacity=getComputedStyle(globe).opacity;
    globe.style.animation='none';
    globe.offsetWidth;
    globe.classList.add('hg-skip');
    setTimeout(finish,360);
  }
  const returning=performance.getEntriesByType?.('navigation')[0]?.type==='back_forward';
  if(location.pathname!=='/' || location.hash || returning || new URLSearchParams(location.search).has('go') || matchMedia('(prefers-reduced-motion:reduce)').matches){ended=true;return finish();}
  // A refresh opens at the top with the Earth, even from halfway down the page.
  if('scrollRestoration' in history) history.scrollRestoration='manual';
  if(scrollY) scrollTo(0,0);
  root.classList.add('hg-intro');
  events.forEach(name=>addEventListener(name,skip,{capture:true,passive:true}));
  globe.addEventListener('click',skip);
  // Someone reaching for the menu needs the app now.
  addEventListener('pointerdown',e=>{if(!globe.contains(e.target)) start()},{once:true,passive:true});
  globe.addEventListener('animationend',e=>{if(e.target===globe && e.animationName==='hg-land') finish()});
  // Never leave the page waiting if a browser drops the animation event.
  setTimeout(finish,${Math.round(seconds*1000)+1500});
})();
</script>`;
};
