const readOnlyViews = document.currentScript.hasAttribute('data-read-only');

async function showViews(views, path, readOnly) {
  const key = path === '/' ? 'portfolio-visited' : `portfolio-visited:${path}`;
  const returning = readOnly || localStorage.getItem(key) !== null;
  // Mark before sending so navigating away during the request cannot count twice.
  if (!returning) localStorage.setItem(key, '1');
  const url = new URL(returning ? 'https://hitscounter.dev/api/history' : 'https://hitscounter.dev/api/hit?output=json');
  url.searchParams.set('url', location.origin + path);
  const response = await fetch(url, {
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    keepalive: !returning, signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return;
  const { total_hits: count } = await response.json();
  if (!Number.isSafeInteger(count) || count < 0) return;
  displayViews(views, path, count);
  if (path === '/') sessionStorage.setItem('site-views', String(count));
}

function displayViews(views, path, count) {
  const scope = path === '/' ? 'site' : 'post';
  views.title = `${count.toLocaleString('en-US')} ${scope} ${count === 1 ? 'visitor' : 'visitors'}`;
  views.setAttribute('aria-label', views.title);
  views.querySelector('span').textContent = count.toLocaleString('en-US', {
    notation: count >= 10000 ? 'compact' : 'standard',
  });
  views.hidden = false;
}

if (location.origin === 'https://neyfua.github.io') {
  try {
    const count = JSON.parse(sessionStorage.getItem('site-views'));
    if (Number.isSafeInteger(count) && count >= 0) displayViews(document.querySelector('header .views'), '/', count);
  } catch { /* Storage may be disabled. */ }

  function loadCounter(views) {
    const link = views.closest('.notes a');
    const path = link?.pathname ?? (views.closest('.meta') ? location.pathname.replace(/index\.html$/, '') : '/');
    const readOnly = readOnlyViews || Boolean(link);
    const load = () => showViews(views, path, readOnly);
    const request = navigator.locks ? navigator.locks.request(`visit:${path}`, load) : load();
    request.catch(() => { /* Keep the previous count if the service is unavailable. */ });
  }

  document.querySelectorAll('.views').forEach(loadCounter);
  document.addEventListener('pagechange', () => document.querySelectorAll('.views').forEach(loadCounter));
  window.addEventListener('pageshow', event => {
    if (event.persisted) document.querySelectorAll('.notes .views').forEach(loadCounter);
  });
}
