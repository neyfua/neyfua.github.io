const endpoint = document.currentScript.dataset.endpoint;
const panel = document.querySelector('#presence');
panel.innerHTML = `
  <p class="idle">Not listening right now</p>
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

function render(track) {
  clearInterval(clock);
  panel.dataset.status = track.status;
  const idle = track.status === 'idle';
  link.hidden = idle;
  panel.querySelector('.idle').hidden = !idle;
  if (idle) {
    panel.hidden = false;
    return;
  }
  const playing = track.status === 'playing';
  link.href = `https://open.spotify.com/track/${encodeURIComponent(track.id)}`;
  cover.hidden = !track.cover;
  if (track.cover) cover.src = track.cover;
  panel.querySelector('.state').textContent = playing ? 'Listening now' : 'Paused';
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

let fetching = false;
async function refresh() {
  if (fetching) return;
  fetching = true;
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(12000), referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('Presence unavailable');
    const track = await response.json();
    if (!document.hidden) render(track);
  } catch {
    clearInterval(clock);
    panel.hidden = true;
  }
  fetching = false;
  if (!document.hidden) poll = setTimeout(refresh, panel.hidden ? 60000 : 20000);
}

document.addEventListener('visibilitychange', () => {
  clearTimeout(poll);
  clearInterval(clock);
  if (!document.hidden) refresh();
});
if (!document.hidden) refresh();
