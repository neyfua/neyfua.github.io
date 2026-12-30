const endpoint = document.currentScript.dataset.endpoint;
const panel = document.querySelector('#presence');
panel.innerHTML = `
  <a class="track" rel="noreferrer">
    <img class="cover" alt="" width="64" height="64">
    <div class="song"><span class="state"></span><strong></strong><span class="artist"></span></div>
    <div class="timeline">
      <progress aria-label="Song progress"></progress>
      <span class="elapsed"></span><span class="length"></span>
    </div>
    <img class="brand" src="/media/spotify.svg" alt="Spotify" width="96" height="26">
  </a>`;
const link = panel.querySelector('a');
const cover = panel.querySelector('.cover');
const bar = panel.querySelector('progress');
const elapsed = panel.querySelector('.elapsed');
let clock, poll;

function time(ms) {
  return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
}

function playback(data) {
  if (data?.status === 'idle') return { status: 'idle' };
  const { status, id, title, artist, cover, duration, progress, checked } = data;
  if ((status !== 'playing' && status !== 'paused') ||
      typeof id !== 'string' || !/^[a-zA-Z0-9]{1,64}$/.test(id) ||
      typeof title !== 'string' || title.length > 1024 ||
      typeof artist !== 'string' || artist.length > 2048 ||
      !Number.isSafeInteger(duration) || duration <= 0 ||
      !Number.isSafeInteger(progress) || progress < 0 ||
      !Number.isSafeInteger(checked) || checked <= 0) throw new Error('Invalid playback');
  const artwork = typeof cover === 'string' && /^https:\/\/i\.scdn\.co\/image\/[a-zA-Z0-9]{1,128}$/.test(cover);
  return { status, id, title, artist, cover: artwork ? cover : undefined, duration, progress, checked };
}

let currentPlayback;
function render(track, at = Date.now()) {
  currentPlayback = { at, track };
  clearInterval(clock);
  const playing = track.status === 'playing';
  if (!playing && track.status !== 'paused') {
    panel.hidden = true;
    return;
  }
  panel.dataset.status = track.status;
  panel.querySelector('.state').textContent = playing ? 'Playing' : 'Paused';
  link.href = `https://open.spotify.com/track/${encodeURIComponent(track.id)}`;
  const imageId = track.cover?.slice('https://i.scdn.co/image/'.length);
  cover.hidden = !imageId;
  if (imageId) cover.src = `https://i.scdn.co/image/${encodeURIComponent(imageId)}`;
  else cover.removeAttribute('src');
  panel.querySelector('strong').textContent = track.title;
  panel.querySelector('.artist').textContent = track.artist;
  panel.querySelector('.length').textContent = time(track.duration);
  bar.max = track.duration;
  const tick = () => {
    const delta = playing ? Math.max(0, Date.now() - track.checked) : 0;
    bar.value = Math.min(track.duration, track.progress + delta);
    elapsed.textContent = time(bar.value);
  };
  tick();
  if (playing) clock = setInterval(tick, 1000);
  panel.hidden = false;
}

// Carry only the latest playback state across same-tab navigations.
function restorePlayback() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('spotify-now'));
    if (saved && Date.now() - saved.at < 30000) render(playback(saved.track), saved.at);
    else {
      currentPlayback = null;
      panel.hidden = true;
      sessionStorage.removeItem('spotify-now');
    }
  } catch { /* Live updates still work without session storage. */ }
}

function rememberPlayback() {
  if (!currentPlayback || currentPlayback.track.status === 'idle') return;
  try {
    sessionStorage.setItem('spotify-now', JSON.stringify(currentPlayback));
  } catch { /* Storage is optional. */ }
}
// Capture before navigation cancels the live request, including on back/forward.
window.navigation?.addEventListener('navigate', rememberPlayback);
window.addEventListener('pagehide', rememberPlayback);

let connection;
async function watch() {
  connection = new AbortController();
  const { signal } = connection;
  const url = new URL(endpoint);
  try {
    while (!signal.aborted) {
      const response = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]), referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw new Error('Presence unavailable');
      const track = playback(await response.json());
      if (signal.aborted) return;
      render(track);
      if (track.status === 'idle') {
        try { sessionStorage.removeItem('spotify-now'); } catch { /* Storage is optional. */ }
      }
      url.searchParams.set('since', track.checked ?? 'idle');
    }
  } catch {
    if (signal.aborted) return;
    clearInterval(clock);
    panel.hidden = true;
    poll = setTimeout(watch, 60000);
  }
}

document.addEventListener('visibilitychange', () => {
  connection?.abort();
  clearTimeout(poll);
  clearInterval(clock);
  if (!document.hidden) {
    if (currentPlayback && !panel.hidden) render(currentPlayback.track, currentPlayback.at);
    void watch();
  }
});
restorePlayback();
window.addEventListener('pageshow', event => {
  if (event.persisted) restorePlayback();
});
if (!document.hidden) void watch();
