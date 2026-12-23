/* روتر مبتنی بر Hash — رفرش هر صفحه بی‌خطا، مسیرهای نسبی، سازگار با GitHub Pages */
export function createRouter(routes, { onNotFound } = {}) {
  const parse = () => {
    const raw = location.hash.replace(/^#/, '');
    const [pathPart, query = ''] = raw.split('?');
    const segs = pathPart.split('/').filter(Boolean);
    return { path: '/' + segs.join('/'), segs, params: Object.fromEntries(new URLSearchParams(query)) };
  };
  let current = null;

  function match(segs, params) {
    for (const r of routes) {
      const parts = r.path.split('/').filter(Boolean);
      if (parts.length !== segs.length) continue;
      const p = {};
      let ok = true;
      parts.forEach((part, i) => {
        if (part.startsWith(':')) p[part.slice(1)] = decodeURIComponent(segs[i]);
        else if (part !== segs[i]) ok = false;
      });
      if (ok) return { route: r, params: { ...params, ...p } };
    }
    return null;
  }

  function render() {
    const { segs, params, path } = parse();
    const m = match(segs, params);
    const pathChanged = !current || current.path !== path;
    current = { path, params: m ? m.params : params };
    if (!m) { onNotFound?.(path); return; }
    m.route.view({ params: m.params, pathChanged });
  }

  window.addEventListener('hashchange', render);
  return {
    render,
    navigate(to) {
      if (`#${to}` === location.hash) render();
      else location.hash = to;
    },
    current: () => current,
  };
}
