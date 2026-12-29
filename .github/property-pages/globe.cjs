// The intro is independent of React so a slow app bundle can't interrupt or
// replay it. Use the same LA anchor and maps as the original Earth descent.
module.exports = (compact, logo) => {
  const earth=compact('assets/maps/earth-mercator-blue.jpg',820,85);
  const socal=compact('assets/maps/dive-socal-blue.jpg',900,81);
  return `<style>
#hg-globe{display:none}
@media (prefers-reduced-motion:no-preference) {
  #hg-globe{display:block;position:absolute;inset:0 0 auto;height:100vh;height:100svh;overflow:hidden;pointer-events:none;z-index:90;background:radial-gradient(120% 120% at 50% 30%,#0d1822,#04080c 70%);animation:hg-land 2.4s ease-out forwards}
  #hg-globe .dive-planet-wrap{position:absolute;width:74vmin;height:74vmin;left:calc(50% - 37vmin);top:calc(53% - 37vmin);transform-origin:17.15% 39.93%;animation:hg-earth 2.4s ease-in-out both}
  #hg-globe .dive-planet{box-shadow:inset -7vmin -6vmin 19vmin #000b,inset 0 0 9vmin #08101666;background-image:url("${earth}")}
  #hg-globe .dive-la-glint{left:17.15%;top:39.93%}
  #hg-globe .dive-socal{position:absolute;width:116vmax;height:116vmax;left:50%;top:50%;transform-origin:47.78% 55.4%;background:url("${socal}") center/100% 100%;animation:hg-region 2.4s ease-in-out both}
  #hg-globe .dive-intro{display:flex;position:absolute;inset:0;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:0 16px;animation:hg-brand 2.4s both}
  #hg-globe .dive-intro img{width:210px;filter:drop-shadow(0 3px 8px #0009)}
  #hg-globe .dive-intro span{width:56px;height:2px;background:linear-gradient(90deg,var(--gold),var(--gold-200))}
  #hg-globe p{color:#ffffffbf;text-align:center;text-transform:uppercase;letter-spacing:.22em;font:500 13px var(--font-sans)}
  #hg-globe .dive-label{position:absolute;inset:auto 0 11%;letter-spacing:.3em;font-size:12px;text-shadow:0 1px 6px #000c;animation:hg-caption 2.4s both}
  #hg-globe .dive-label:last-child{animation-name:hg-california}
  @keyframes hg-land{0%,82%{visibility:visible;opacity:1}100%{visibility:hidden;opacity:0}}
  @keyframes hg-earth{0%{transform:translate3d(-2%,0,0) scale(.94);animation-timing-function:linear}30%{transform:translate3d(0,0,0) scale(1);animation-timing-function:cubic-bezier(.48,.04,.75,.6)}0%,48%{opacity:1}65%,100%{transform:translate3d(32.85%,10.07%,0) scale(2.25)}64%,100%{opacity:0}}
  @keyframes hg-region{0%,45%{transform:translate3d(-47.78%,-55.4%,0) scale(1);opacity:0;animation-timing-function:ease-out}61%{opacity:1}100%{transform:translate3d(-47.78%,-55.4%,0) scale(1.7);opacity:1}}
  @keyframes hg-brand{0%,5%{opacity:1}17%,100%{opacity:0}}
  @keyframes hg-caption{0%,12%,47%,100%{opacity:0}19%,40%{opacity:1}}
  @keyframes hg-california{0%,57%,87%,100%{opacity:0}63%,80%{opacity:1}}
}
</style>
<div id="hg-globe" aria-hidden="true">
  <div class="dive-stars"></div>
  <div class="dive-planet-wrap"><div class="dive-planet"><span class="dive-la-glint"></span></div></div>
  <div class="dive-socal"></div>
  <div class="dive-intro"><img alt="" src="${logo}"><span></span><p>Commercial Real Estate · Los Angeles, California</p></div>
  <p class="dive-label">Earth</p><p class="dive-label">Southern California</p>
</div>
<script>
(()=>{
  const globe=document.getElementById('hg-globe');
  const events=['scroll','pointerdown','touchstart','keydown','pagehide'];
  function finish(event){
    if(event?.type==="scroll" && scrollY<=0) return;
    globe.remove();
    events.forEach(name=>window.removeEventListener(name,finish,true));
  }
  if(location.pathname!=='/' || new URLSearchParams(location.search).has('go') || scrollY || matchMedia('(prefers-reduced-motion:reduce)').matches) return finish();
  events.forEach(name=>window.addEventListener(name,finish,{capture:true,passive:true}));
  globe.addEventListener('animationend',e=>{if(e.target===globe)finish()});
  // CSS hides the intro even if JS is busy. Cleanup follows the actual animation.
})();
</script>`;
};
