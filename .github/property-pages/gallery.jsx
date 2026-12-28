// Keep the current frame visible until the selected photo has decoded.
// A stale download cannot replace a more recent tap.
function ListingPhoto({ src, title, shots }) {
  const [shown, setShown] = React.useState(src);
  const [failed, setFailed] = React.useState([]);
  const target = [src, ...shots].find(p => p && !failed.includes(p));
  const index = shots.findIndex(p => largePhoto(p) === src);
  const next = shots[index+1];
  React.useEffect(() => {
    const net = navigator.connection;
    if (!next || shown !== src || net?.saveData || /2g/.test(net?.effectiveType || '')) return;
    const url = largePhoto(next);
    if (!url.startsWith('/properties/photos/')) return;
    const img = new Image();
    img.fetchPriority = 'low';
    img.src = url;
  }, [shown,src,next]);
  React.useEffect(() => {
    if (!target || target === shown) return;
    let current = true;
    const img = new Image();
    img.fetchPriority = 'high';
    img.src = target;
    img.decode().then(() => {
      if (current) setShown(target);
    }, () => {
      if (current) setFailed(prev => prev.concat(target));
    });
    return () => { current = false; };
  }, [target, shown]);
  const preview = index >= 0 && thumbPhoto(shots[index]);
  const frame = target !== shown && preview && preview !== shots[index] && !failed.includes(preview) ? preview : shown;
  return <img src={frame || 'assets/logo-hirth-white.png'} alt={title}
    onError={() => { if (frame) { setFailed(prev => prev.concat(frame)); if (frame === shown) setShown(null); } }}
    style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'contain', objectPosition:'center' }} />;
}
