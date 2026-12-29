// Keep the current frame visible until the selected photo has decoded.
// A stale download cannot replace a more recent tap.
function ListingPhoto({ src, title, shots }) {
  const [shown, setShown] = React.useState(src);
  const [failed, setFailed] = React.useState([]);
  const target = [src, ...shots].find(p => p && !failed.includes(p));
  React.useEffect(() => {
    if (!target || target === shown) return;
    let current = true;
    const img = new Image();
    img.src = target;
    img.decode().then(() => {
      if (current) setShown(target);
    }, () => {
      if (current) setFailed(prev => prev.concat(target));
    });
    return () => { current = false; };
  }, [target, shown]);
  return <img src={shown || 'assets/logo-hirth-white.png'} alt={title}
    onError={() => { if (shown) { setFailed(prev => prev.concat(shown)); setShown(null); } }}
    style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'contain', objectPosition:'center' }} />;
}
