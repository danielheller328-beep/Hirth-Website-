// The intro is independent of React so a slow app bundle can't interrupt or
// replay it. Use the same LA anchor and maps as the original Earth descent.
module.exports = (compact, logo) => {
  const earth=compact('assets/maps/earth-mercator-blue.jpg',820,85);
  const socal=compact('assets/maps/dive-socal-blue.jpg',900,81);
  return `<style>
#hg-globe{display:none}
@media (prefers-reduced-motion:no-preference) {
  #hg-globe{display:block;position:absolute;inset:0 0 auto;height:100vh;height:100svh;overflow:hidden;pointer-events:none;z-index:90;background:radial-gradient(120% 120% at 50% 30%,#0d1822,#04080c 70%);visibility:hidden;animation:hg-land 3s ease-out}
  #hg-globe .dive-planet-wrap{position:absolute;width:74vmin;height:74vmin;left:calc(50% - 37vmin);top:calc(53% - 37vmin);transform-origin:17.15% 39.93%;animation:hg-earth 3s ease-in-out both}
  #hg-globe .dive-planet{background-image:url("${earth}")}
  #hg-globe .dive-la-glint{left:17.15%;top:39.93%}
  #hg-globe .dive-socal{position:absolute;width:128vmax;height:128vmax;left:50%;top:50%;transform-origin:47.78% 55.4%;background:url("${socal}") center/100% 100%;animation:hg-region 3s ease-in-out both}
  #hg-globe .dive-intro{display:flex;position:absolute;inset:0;flex-direction:column;align-items:center;justify-content:center;gap:28px;animation:hg-brand 3s both}
  #hg-globe .dive-intro img{width:210px;filter:drop-shadow(0 0 60px #1b9cd873) drop-shadow(0 18px 40px #0009)}
  #hg-globe .dive-intro span{width:56px;height:2px;background:linear-gradient(90deg,var(--gold),var(--gold-200))}
  #hg-globe p{color:#ffffffbf;text-align:center;text-transform:uppercase;letter-spacing:.22em;font:500 13px var(--font-sans)}
  #hg-globe .dive-label{position:absolute;inset:auto 0 11%;letter-spacing:.3em;font-size:12px;text-shadow:0 1px 6px #000c;animation:hg-caption 3s both}
  #hg-globe .dive-label:last-child{animation-name:hg-california}
  @keyframes hg-land{0%,83%{visibility:visible;opacity:1}100%{visibility:visible;opacity:0}}
  @keyframes hg-earth{0%,11%{transform:none;opacity:1}48%{opacity:1}60%,100%{transform:translate3d(32.85%,10.07%,0) scale(2.5);opacity:0}}
  @keyframes hg-region{0%,46%{transform:translate3d(-47.78%,-55.4%,0);opacity:0}60%{opacity:1}92%,100%{transform:translate3d(-47.78%,-55.4%,0) scale(1.7);opacity:1}}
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
  const events=['scroll','pointerdown','touchstart','keydown','focusin','pagehide'];
  function finish(){
    globe.remove();
    events.forEach(name=>window.removeEventListener(name,finish,true));
  }
  if(location.pathname!=='/' || new URLSearchParams(location.search).has('go') || scrollY || matchMedia('(prefers-reduced-motion:reduce)').matches) return finish();
  events.forEach(name=>window.addEventListener(name,finish,{capture:true,passive:true}));
  globe.addEventListener('animationend',e=>{if(e.target===globe)finish()});
  setTimeout(finish,3200);
})();
</script>`;
};
