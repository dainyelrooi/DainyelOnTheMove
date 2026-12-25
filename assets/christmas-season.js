// A temporary, local decoration. No cookies, network service or publication changes.
export const christmasEnds = Date.parse('2026-12-27T00:00:00+01:00');
const christmasStarts = Date.parse('2026-12-24T00:00:00+01:00');
export function christmasActive(now = Date.now()) {
  return Number.isFinite(now) && now >= christmasStarts && now < christmasEnds;
}
export function christmasBlogKey(doc, pathname) {
  const entry = doc.querySelector('[data-published-entry]');
  if (entry) return /^\/entry\/entry-[a-f0-9]{32}\/?$/.test(pathname) && entry.dataset.entryKind === 'blog' && entry.querySelector('[data-reading-body]') ? pathname : '';
  return doc.body?.hasAttribute('data-story') && doc.querySelector('[data-reading-body]') ? pathname : '';
}

const santa = '<svg viewBox="0 0 80 80" focusable="false" aria-hidden="true"><path fill="#c74342" d="M15 30C18 13 37 5 58 8c-7 5-9 9-6 15l8 9z"/><circle cx="60" cy="11" r="7" fill="#fff7e8"/><rect x="12" y="25" width="51" height="12" rx="6" fill="#fff7e8"/><ellipse cx="38" cy="45" rx="23" ry="21" fill="#edb599"/><path fill="#fff7e8" d="M13 43c3 8 7 10 12 8 7 6 19 6 26 0 6 2 11-1 14-8 2 24-8 34-26 34S12 66 13 43z"/><circle cx="29" cy="42" r="2.2" fill="#133c43"/><circle cx="48" cy="42" r="2.2" fill="#133c43"/><path d="M30 56q9 8 18 0" fill="none" stroke="#9b4140" stroke-width="2.4" stroke-linecap="round"/><path d="M38 49c-8-7-14-4-17 2 7 4 13 3 17-2 4 5 10 6 17 2-3-6-9-9-17-2z" fill="#fff7e8"/><ellipse cx="38" cy="49" rx="5" ry="4" fill="#e6947c"/></svg>';

export function initChristmasSeason() {
  if (/^\/(?:admin(?:\.html)?|studio|website-preview(?:\.html)?)(?:\/|$)/.test(location.pathname) || window.top !== window.self) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  let active = false, stylesReady = false, expiry, scene, sceneTimer, greeting, style;
  const opened = new Set();
  const stopEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function clearScene() {
    clearTimeout(sceneTimer);
    scene?.remove(); scene = null;
    for (const name of stopEvents) window.removeEventListener(name, clearScene);
  }
  function disable() {
    clearTimeout(expiry); clearScene();
    document.documentElement.classList.remove('christmas-season');
    greeting?.remove(); greeting = null;
    style?.remove(); style = null; active = false; stylesReady = false;
  }
  function decorate() {
    if (active) return;
    active = true;
    style = document.createElement('link'); style.rel = 'stylesheet';
    style.href = new URL('./christmas-season.css', import.meta.url).href;
    style.addEventListener('load', () => { if (active) { stylesReady = true; refresh(); } }, {once: true});
    document.head.append(style);
    document.documentElement.classList.add('christmas-season');
    const footer = document.querySelector('.footer-signature');
    if (footer) {
      greeting = document.createElement('p'); greeting.className = 'christmas-footer-greeting';
      const icon = document.createElement('span'); icon.innerHTML = santa; icon.setAttribute('aria-hidden', 'true');
      greeting.append(icon, document.createTextNode('Merry Christmas. Take the scenic route.'));
      footer.append(greeting);
    }
  }
  function celebrate(key) {
    if (opened.has(key)) return;
    opened.add(key); clearScene();
    // Decorative movement ends within five seconds, and stops on any interaction.
    // Reduced motion, forced colours and data saving get the still decorations only.
    if (reduced.matches || forced.matches || navigator.connection?.saveData || document.querySelector('dialog[open],.site-links.is-open,.site-more[open],.nav-updates[open],.site-panel.is-open,[aria-modal="true"]')) return;
    scene = document.createElement('div'); scene.className = 'christmas-scene'; scene.setAttribute('aria-hidden', 'true');
    const hello = document.createElement('div'); hello.className = 'christmas-hello';
    hello.innerHTML = santa + '<span><strong>Merry Christmas</strong><small>from the road, with love</small></span>';
    scene.append(hello);
    const shapes = ['❄', '✦', '🎄', '❄', '🎁', '★', '●'];
    const total = matchMedia('(max-width: 620px)').matches ? 16 : 28;
    for (let i = 0; i < total; i++) {
      const piece = document.createElement('span'); piece.className = 'christmas-confetti';
      piece.textContent = shapes[i % shapes.length];
      piece.style.setProperty('--x', ((i + .5) / total * 100).toFixed(2) + 'vw');
      piece.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (18 + i % 5 * 12)) + 'px');
      piece.style.setProperty('--turn', (i % 2 ? 200 : -200) + 'deg');
      piece.style.setProperty('--delay', (i % 7 * .045) + 's');
      piece.style.setProperty('--duration', (3.25 + i % 4 * .23) + 's');
      piece.style.setProperty('--size', (14 + i % 4 * 4) + 'px');
      scene.append(piece);
    }
    document.body.append(scene);
    sceneTimer = setTimeout(clearScene, 4600);
    for (const name of stopEvents) window.addEventListener(name, clearScene, {passive: true, once: true});
  }
  function refresh() {
    clearTimeout(expiry);
    if (!christmasActive()) { disable(); return; }
    decorate();
    // Also remove decoration in a tab left open across the end of Christmas.
    expiry = setTimeout(refresh, Math.min(christmasEnds - Date.now(), 2147483647));
    if (document.hidden) { clearScene(); return; }
    const key = christmasBlogKey(document, location.pathname);
    if (key && stylesReady) celebrate(key);
    else clearScene();
  }
  function preferenceChanged() { if (reduced.matches || forced.matches) clearScene(); }
  reduced.addEventListener('change', preferenceChanged); forced.addEventListener('change', preferenceChanged);
  window.addEventListener('site:article-rendered', refresh);
  document.addEventListener('site:route-view', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('pagehide', clearScene);
  refresh();
  return () => {
    disable(); reduced.removeEventListener('change', preferenceChanged); forced.removeEventListener('change', preferenceChanged);
    window.removeEventListener('site:article-rendered', refresh); document.removeEventListener('site:route-view', refresh);
    document.removeEventListener('visibilitychange', refresh); window.removeEventListener('pageshow', refresh); window.removeEventListener('pagehide', clearScene);
  };
}
if (typeof document !== 'undefined') initChristmasSeason();
