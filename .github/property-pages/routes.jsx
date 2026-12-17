  // The property URL always takes precedence over the last viewed tab.
  const [initial] = React.useState(() => {
    const listing = window.propertyRoutes.get(location.pathname);
    const requested = new URLSearchParams(location.search).get('go');
    const current = Object.keys(window.sitePages).find(id => window.sitePages[id].path === location.pathname);
    const section = listing ? 'properties-' + (listing.status === 'in-escrow' ? 'for-sale' : listing.status)
      : Object.hasOwn(window.sitePages, requested) ? requested : current || 'home';
    const url = listing || requested ? window.sitePages[section].path : location.pathname + location.search;
    return { page: section, listing, search: location.search, url };
  });
  const [page, setPage] = React.useState(initial.page);
  const [active, setActive] = React.useState(initial.listing);
  const [showFlyer, setShowFlyer] = React.useState(false);
  const isFlyer = active && (showFlyer || flyerOnly(active));
  const selected = isFlyer ? null : active;
  const flyer = isFlyer ? active : null;
  const go = (p, e) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    if (e) e.preventDefault();
    setActive(null);
    setShowFlyer(false);
    setPage(p);
    history.pushState({ hirth: 1, page: p }, '', window.sitePages[p].path);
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
    const info = active?.seo || window.sitePages[page].seo;
    document.title = info?.title || 'The Hirth Group';
    document.querySelector('link[rel="canonical"]').href = location.origin + (active?.path || window.sitePages[page].path);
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
  }, [active, page]);
