const readOnlyViews = document.currentScript.hasAttribute('data-read-only');

async function showViews() {
  const key = 'portfolio-visited';
  const returning = readOnlyViews || localStorage.getItem(key) !== null;
  // Mark before sending so navigating away during the request cannot count twice.
  if (!returning) localStorage.setItem(key, '1');
  const url = new URL(returning ? 'https://hitscounter.dev/api/history' : 'https://hitscounter.dev/api/hit?output=json');
  url.searchParams.set('url', location.origin + '/');
  const response = await fetch(url, {
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    keepalive: !returning, signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return;
  const { total_hits: count } = await response.json();
  if (!Number.isSafeInteger(count) || count < 1) return;

  const views = document.querySelector('.views');
  views.title = `${count.toLocaleString('en-US')} site ${count === 1 ? 'visitor' : 'visitors'}`;
  views.setAttribute('aria-label', views.title);
  views.querySelector('span').textContent = count.toLocaleString('en-US', {
    notation: count >= 10000 ? 'compact' : 'standard',
  });
  views.hidden = false;
}

if (location.origin === 'https://neyfua.github.io') {
  const request = navigator.locks ? navigator.locks.request('portfolio-visit', showViews) : showViews();
  request.catch(() => { /* Leave the counter hidden when storage or the service is unavailable. */ });
}
