  // The property URL always takes precedence over the last viewed tab.
  const [initial] = React.useState(() => {
    const listing = window.propertyRoutes.get(location.pathname);
    const requested = new URLSearchParams(location.search).get('go');
    const valid = ['home', 'properties-for-sale', 'properties-for-lease', 'properties-closed', 'properties-leased', 'daniel-hirth', 'alex-reyhan', 'about-team', 'about-services', 'about-testimonials', 'contact'];
    let saved;
    try { saved = localStorage.getItem('hirth-kit-page'); } catch {}
    const section = listing ? 'properties-' + (listing.status === 'in-escrow' ? 'for-sale' : listing.status)
      : valid.includes(requested) ? requested : valid.includes(saved) ? saved : 'home';
    return { page: section, listing, search: location.search, url: listing || valid.includes(requested) ? '/' : location.pathname + location.search };
  });
  const [page, setPage] = React.useState(initial.page);
  const [active, setActive] = React.useState(initial.listing);
  const [showFlyer, setShowFlyer] = React.useState(false);
  const isFlyer = active && (showFlyer || flyerOnly(active));
  const selected = isFlyer ? null : active;
  const flyer = isFlyer ? active : null;
  const go = (p) => {
    setActive(null);
    setShowFlyer(false);
    setPage(p);
    history.pushState({ hirth: 1, page: p }, '', '/');
    window.scrollTo({ top: 0 });
  };
  window.HirthOpenListing = (l) => {
    if (!l) return;
    history.pushState({ hirth: 1, page, property: l.path }, '', l.path);
    setShowFlyer(false);
    setActive(l);
  };
  window.HirthOpenFlyer = () => setShowFlyer(true);
  const closeProperty = () => {
    if (showFlyer) { setShowFlyer(false); return; }
    if (history.state?.property) history.back();
    else setActive(null);
  };
  React.useEffect(() => {
    // Seed a direct visit with its listings page so Back and Close agree.
    if (!history.state?.hirth || history.state.property !== initial.listing?.path) {
      history.replaceState({ hirth: 1, page: initial.page }, '', initial.url);
      if (initial.listing) history.pushState({ hirth: 1, page: initial.page, property: initial.listing.path }, '', initial.listing.path + initial.search);
    }
    const onPop = (event) => {
      const state = event.state;
      if (!state?.hirth) return;
      setPage(state.page);
      setActive(window.propertyRoutes.get(location.pathname));
      setShowFlyer(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  React.useEffect(() => {
    try { localStorage.setItem('hirth-kit-page', page); } catch {}
  }, [page]);
  React.useEffect(() => {
    const info = active?.seo;
    document.title = info?.title || 'The Hirth Group';
    document.querySelector('link[rel="canonical"]').href = location.origin + (active?.path || '/');
    document.querySelectorAll('meta[data-property]').forEach(el => el.remove());
    if (info) {
      for (const [name, content] of Object.entries(info.tags)) {
        const tag = document.createElement('meta');
        tag.dataset.property = '';
        tag.setAttribute(name.startsWith('og:') ? 'property' : 'name', name);
        tag.content = content;
        document.head.appendChild(tag);
      }
    }
  }, [active]);
