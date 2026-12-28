// Serve usable links on first paint, including when a browser blocks JS.
const escape = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const nav = '<nav style="height:89px;position:relative;z-index:100;background:rgba(20,36,46,.85);border-bottom:1px solid var(--border-inverse)">'+
  '<div style="max-width:var(--container-max);height:88px;margin:auto;padding:0 var(--container-pad);display:flex;align-items:center;justify-content:space-between">'+
  '<a href="/" style="display:flex"><img src="/assets/logo-hirth-white.png" alt="The Hirth Group" height="68"></a>'+
  '<details style="position:relative"><summary aria-label="Menu" style="list-style:none;cursor:pointer;display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--border-inverse);color:white">'+
  '<svg width="20" height="16" viewBox="0 0 20 16" aria-hidden="true"><path d="M0 1H20M0 8H20M0 15H20" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary>'+
  '<div style="position:absolute;right:0;top:100%;width:230px;background:#14242e;padding:12px;max-height:75vh;overflow:auto">'+
  ['for-sale','for-lease','closed','leased','team','services','testimonials','contact'].map(id=>'<a href="/'+id+'/" style="display:block;padding:10px;color:white;text-decoration:none;text-transform:capitalize">'+id.replace('-',' ')+'</a>').join('')+'</div></details></div></nav>';
exports.home = html => {
  // Take the current headline and copy from the same upload as the React view.
  const block = html.split('<div className="dive-final"')[1]?.split('</script>')[0] || '';
  const copy = tag => block.match(new RegExp('<'+tag+'[^>]*>\\s*([^<]+?)\\s*</'+tag+'>'))?.[1];
  const title=copy('h1'), subtitle=copy('p'), label=copy('DiveEyebrow');
  if (!title || !label || !subtitle) throw Error('Missing homepage copy');
  return nav+'<main class="dive-wrap" style="position:relative;margin-top:-88px">'+
    '<div class="dive-sticky" style="overflow:hidden;background:linear-gradient(#0b141aca,#0b141ae8),url(/assets/maps/la-hero-dark.jpg) center/cover">'+
    '<div class="dive-final" style="display:flex;align-items:center;width:100%"><div class="container" style="display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;padding-top:88px">'+
    '<img fetchpriority="high" src="/assets/logo-hirth-white.png" alt="The Hirth Group" style="height:108px;margin-bottom:30px;filter:drop-shadow(0 12px 32px #0008)">'+
    '<p style="font-size:var(--text-eyebrow);font-weight:500;letter-spacing:var(--tracking-eyebrow);color:var(--blue-400);text-transform:uppercase;margin:0">'+label+'</p>'+
    '<h1 class="hero-h1" style="font-size:clamp(44px,5vw,64px);line-height:1.18;color:white;max-width:820px;margin:20px 0 0;padding-bottom:.12em">'+title+'</h1>'+
    '<div style="width:64px;height:3px;background:linear-gradient(90deg,var(--gold),var(--gold-200));margin:26px 0 0;border-radius:2px"></div>'+
    '<p style="font-size:var(--text-body-lg);line-height:var(--leading-body);color:rgba(244,247,249,.85);max-width:560px;margin:24px 0 40px">'+subtitle+'</p>'+
    '<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">'+
    [['for-sale','View Listings'],['contact','Get in Touch']].map(([id,name])=>'<a href="/'+id+'/" style="display:inline-flex;align-items:center;justify-content:center;font:600 13px/var(--leading-body) var(--font-sans);letter-spacing:var(--tracking-caps);text-transform:uppercase;padding:16px 32px;border-radius:var(--radius-xs);text-decoration:none;white-space:nowrap;color:white;border:1px solid '+(id==='contact'?'#ffffff59':'transparent;background:var(--action-accent)')+'">'+name+'</a>').join('')+
    '</div></div></div></div></main>';
};
exports.section = (url,seo,records,listings) => {
  const status=url.slice(1,-1);
  const links=records.map((r,i)=>{
    const l=listings[i];
    if (l.status!==status && !(status==='for-sale' && l.status==='in-escrow')) return '';
    return '<a style="display:block;padding:14px 0;color:white;border-bottom:1px solid var(--border-inverse)" href="'+escape(r.path)+'">'+escape(l.title)+'</a>';
  }).join('');
  if (!links) return '';
  return nav+'<main class="container" style="padding-block:48px;color:white"><h1>'+escape(seo.title.split(' | ')[0])+'</h1>'+links+'</main>';
};
