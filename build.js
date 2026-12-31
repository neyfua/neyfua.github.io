import assert from 'node:assert/strict';

const studies = new Map([
  ['thunder-dragon', [
      [66, 'First strike', 'The tiles lift at the edges. White light pours through the gaps, outlining each slab against the dark scales.'],
      [186, 'The arch', 'The dragon bridges two pools of light. A fork of lightning cuts across its back and touches down between them.'],
      [255, 'Flash', 'For a beat, violet gives way to lime green. Two bright loops wrap around a column so bright that the dragon disappears inside it.'],
      [546, 'Low angle', 'The camera drops to the floor. A bolt bends over the player’s head, framed by vertical blue streaks and black tendrils.'],
      [690, 'Next landing', 'The glowing head reaches the ground on the left while the tail still touches down on the right. The last crater fills the foreground.'],
      [846, 'Afterglow', 'The column fades into the sky. One last spark crawls along the floor beneath a faint blue ring.'],
  ]],
  ['origami', [
      [468, 'Pleats', 'Two rows of pointed folds open like a book. The narrow gap between them keeps the two halves distinct.'],
      [888, 'Screens', 'Black frames hold the paper upright around the figure. The lines on the ground trace the corners of the enclosure.'],
      [1068, 'Impact', 'Long spikes lean away from an empty center. Small red tips pick out the inner edge of the ring.'],
      [1848, 'Stag', 'The scene goes dark. Orange lights at the ends of the antlers draw the eye up from the white folds at the feet.'],
      [2928, 'Takeoff', 'The wings spread above a bright arc. Their dark tips echo the points still sticking out of the ground on the left.'],
      [4188, 'Fan', 'A single red stripe connects the pleats. Follow it around the rim to see how far the fan opens.'],
      [4908, 'Shell', 'The screens now close around the airborne figure. A thin circle expands well beyond the black frame.'],
      [4968, 'Breakaway', 'A second later, the panels turn edge-on as they fly apart. White scraps linger where the shell held together.'],
  ]],
  ['lotus', [
      [248, 'Orbit', 'Golden trails connect the moving orbs. Their paths overlap at the center.'],
      [368, 'Outline', 'A violet outline briefly sketches the flower before the solid petals appear.'],
      [518, 'Bloom', 'The column of light narrows. Dark seams separate the pink petals from the bright base.'],
      [608, 'Release', 'The camera drops to the grass. Smaller flowers and drifting petals carry the motion beyond the main bloom.'],
  ]],
  ['ice-wings', [
      [138, 'Lift', 'A thin ring crosses the ground. Dark blue tips lift on the right before the figure leaves the floor.'],
      [198, 'Orbit', 'The feathers trace a circle around the figure, leaving a clear space in the middle.'],
      [228, 'Flash', 'The circle collapses into a bright core. For an instant the individual feathers disappear.'],
      [318, 'Spread', 'Two long arcs pull the eye out toward the wing tips. The loose feathers below still follow the original circle.'],
      [696, 'Strike', 'Ice bursts out of the ground ahead of the figure. A pale ring marks the edge of the hit.'],
      [744, 'Dash', 'Thin trails stretch behind the wings and show the turn. The wings stay small so the lines carry the speed.'],
      [984, 'Impact', 'The dive lands in a white burst. A few black spikes keep its outline sharp against the glow.'],
      [1056, 'Crystal', 'The burst settles into a crown of ice. Blue cracks run outward and link it to the smaller shards.'],
      [1248, 'Cross', 'Both wings swing in and meet in front of the figure. Their white edges draw one shape across the frame.'],
      [1416, 'Sweep', 'A single wing fills the frame. Feathers trail behind the bright edge, so the direction still reads up close.'],
      [2184, 'Fold', 'The wings close into a ring behind the figure. Loose feathers break away along the outside.'],
      [2232, 'Snowflake', 'One large snowflake replaces the ring, then fades as the figure returns to normal.'],
  ]],
]);

const works = [];
for await (const file of new Bun.Glob('works/*.json').scan()) {
  const work = await Bun.file(file).json();
  const id = file.slice(6, -5);
  assert.match(id, /^[a-z0-9-]+$/);
  assert(Number.isSafeInteger(work.updated ?? 0));
  assert.match(work.cover ?? 'jpg', /^(jpg|webp)$/);
  assert.match(work.extension, /^(mp4|webm)$/);
  assert.match(work.duration, /^\d+:[0-5]\d$/);
  if (work.inspiration) assert.equal(new URL(work.inspiration.url).protocol, 'https:');
  works.push({ ...work, id, frames: studies.get(id) ?? [] });
}
works.sort((a, b) => a.created - b.created);

const discord = 'https://discord.com/users/461151815111671809';
const github = 'https://github.com/neyfua';
const spotify = 'https://open.spotify.com/user/1lrr3glnl1r8jtitkxs15a3r6?si=43b0062ad6124cfc';
const endpoint = process.env.PUBLIC_SPOTIFY_ENDPOINT;
if (endpoint) {
  const url = new URL(endpoint);
  assert.equal(url.protocol, 'https:');
  assert.equal(endpoint, url.origin + '/now', 'Use the public /now URL only');
}

// GitHub Pages lets browsers cache files; a content hash makes updates show immediately.
const asset = async name => `/${name}?v=${Bun.hash(await Bun.file(`docs/${name}`).bytes()).toString(36)}`;

const counter = (post = false) => `<span class="views" role="img" ${post ? 'aria-label="Post views unavailable"' : 'hidden'}>
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
  <span>${post ? '—' : ''}</span>
</span>`;

const publicScripts = (await Promise.all(['pencil', 'gallery', 'archive', 'study', 'navigation'].map(
  async name => `<script defer src="${await asset(`${name}.js`)}"></script>`,
))).join('\n  ');

async function page(path, title, description, body, script) {
  const nav = [['work', 'Work'], ['blog', 'Blogs'], ['about', 'About']].map(([dir, label]) => {
    const href = `/${dir}/`;
    const current = path === href ? 'page' : 'location';
    return `<a href="${href}"${path.startsWith(href) ? ` aria-current="${current}"` : ''}>${label}</a>`;
  });
  await Bun.write(`docs${path}index.html`, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; img-src 'self' https://i.scdn.co; media-src 'self'${script === 'write' ? ' blob:' : ''}; connect-src 'self' https://hitscounter.dev${endpoint ? ` ${Bun.escapeHTML(endpoint)}` : ''}${script === 'write' ? ' https://api.github.com' : ''}">
  <meta name="referrer" content="no-referrer">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${Bun.escapeHTML(description)}">
  ${script === 'write' ? '<meta name="robots" content="noindex">' : ''}
  <title>${Bun.escapeHTML(title)} — neyfua</title>
  <link rel="stylesheet" href="${await asset('style.css')}">
  <link rel="icon" href="${await asset('icon.png')}" type="image/png">
  <script defer blocking="render" src="${await asset('views.js')}"${script === 'write' ? ' data-read-only' : ''}></script>
  ${endpoint ? `<script defer blocking="render" src="${await asset('presence.js')}" data-endpoint="${Bun.escapeHTML(endpoint)}"></script>` : ''}
  ${script === 'write' ? `<script defer src="${await asset('write.js')}"></script>` : publicScripts}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <a class="wordmark" href="/" aria-label="neyfua home">neyfua<span>.</span></a>
    ${counter()}
    <div id="presence" hidden></div>
    <nav aria-label="Main">${nav.join(' ')}</nav>
  </header>
  <main id="main" data-page="${script ?? 'article'}">${body}</main>
  <footer>
    <div class="links"><a href="${discord}">Discord ↗</a><a href="${github}">GitHub ↗</a><a href="${spotify}">Spotify ↗</a><a href="https://x.com/neyfua">X ↗</a><a href="https://ko-fi.com/neyfua">Ko-fi ↗</a></div>
  </footer>
</body>
</html>\n`);
}

function clip(work, hidden = false) {
  return `<video muted playsinline controls preload="none" data-work="${work.id}:${work.updated ?? 0}" data-duration="${work.duration}" aria-label="${Bun.escapeHTML(work.title)}" src="/media/${work.id}.${work.extension}" poster="/media/${work.id}.${work.cover ?? 'jpg'}"${hidden ? ' hidden' : ''}></video>`;
}

const notes = [];
for await (const file of new Bun.Glob('notes/*.md').scan()) {
  const [, meta, body] = (await Bun.file(file).text()).match(/^---\n(.*?)\n---\n(.*)$/s) ?? assert.fail(`${file} has no front matter`);
  const { title, description, date, updated = 0 } = Bun.YAML.parse(meta);
  assert.match(date, /^\d{4}-\d{2}-\d{2}(?:T|$)/);
  assert(Number.isSafeInteger(updated));
  const slug = file.slice(6, -3);
  assert.match(slug, /^[a-z0-9-]+$/);
  notes.push({ title, description, date, body, slug, marker: `data-post="${slug}:${updated}"`, url: `/blog/${slug}/`, minutes: Math.ceil(body.split(/\s+/).length / 210) });
}
notes.sort((a, b) => b.date.localeCompare(a.date));
const stamp = ({ date }) => {
  const day = date.slice(0, 10);
  return `<time datetime="${day}">${new Date(day).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}</time>`;
};
const postLinks = new HTMLRewriter().on('a[href]', {
  element(link) {
    const url = URL.parse(link.getAttribute('href'), 'https://neyfua.github.io');
    if (!url || !['https:', 'http:', 'mailto:'].includes(url.protocol)) link.removeAttribute('href');
  },
});

for (const note of notes) {
  await page(note.url, note.title, note.description, `
    <article class="essay" ${note.marker}>
      <a class="back" href="/blog/">← Blogs</a>
      ${editorHeading(`<h1>${Bun.escapeHTML(note.title)}</h1>`, `/write/?edit=${note.slug}`, 'Edit blog post')}
      <p class="meta">${stamp(note)} · ${note.minutes} min read ${counter(true)}</p>
      <p class="lead">${Bun.escapeHTML(note.description)}</p>
      ${postLinks.transform(Bun.markdown.html(note.body, { noHtmlBlocks: true, noHtmlSpans: true }))}
    </article>`);
}

for (const work of works) {
  const frames = work.frames.map(([number, label, text]) => `
    <button data-frame="${number}" aria-pressed="false">
      <img src="/media/frames/${work.id}-${number}.webp" width="640" height="400" alt="">
      <span>Frame ${String(number).padStart(3, '0')}</span>
      <strong>${label}</strong>${text}
    </button>`);
  await page(`/work/${work.id}/`, work.title, work.description, `
    <a class="back" href="/work/">← All work</a>
    <div class="study">
      ${clip(work)}
      <div><p class="label">VFX</p><h1>${Bun.escapeHTML(work.title)}</h1>
        <p>${Bun.escapeHTML(work.description)}</p>
        ${work.breakdown ? `<p>${Bun.escapeHTML(work.breakdown)}</p>` : ''}
        <button class="slow" hidden>Replay at half speed</button>
      </div>
    </div>
    ${frames.length ? `<section class="section"><h2>Frame study</h2>
      <p>Choose a moment to pause the clip there. Frame numbers start at zero, at 60 fps.</p>
      <div class="strip">${frames.join('')}</div>
    </section>` : ''}`, 'study');
}

await page('/work/', 'Work', 'Selected real-time Roblox effects by neyfua.', `
  <h1>Work<span>.</span></h1>
  ${works.length ? '' : '<p>Nothing here yet.</p>'}
  <div class="archive">${works.map(work => `
    <article>
      ${clip(work)}
      <a href="/work/${work.id}/"><h2>${Bun.escapeHTML(work.title)}</h2><span>Breakdown →</span></a>
      <p>VFX · ${Bun.escapeHTML(work.platform ?? 'Roblox')} · ${work.duration}</p>
    </article>`).join('')}
  </div>`, 'archive');

const list = `<div class="notes">${notes.map(note =>
  `<a href="${note.url}" ${note.marker}>${stamp(note)}<strong>${Bun.escapeHTML(note.title)}</strong><span class="reading">${counter(true)}${note.minutes} min →</span></a>`).join('')}</div>`;
function editorHeading(heading, href, label) {
  return `<div class="editor-heading">
    ${heading}
    <a hidden href="${href}" aria-label="${label}" title="${label}">
      <svg aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="${href.includes('?edit=') ? 'M16 4l4 4M3 21l5-1L21 7a2.83 2.83 0 0 0-4-4L4 16z' : 'M12 4v16M4 12h16'}"/>
      </svg>
    </a>
  </div>`;
}
await page('/blog/', 'Blogs', 'Blogs by neyfua.', `
  ${editorHeading('<h1>Blogs<span>.</span></h1>', '/write/', 'Write a new blog post')}
  ${notes.length ? list : '<p>Nothing here yet.</p>'}`);
// Public shell only: GitHub rejects every publish without the owner's token.
for (const work of [false, true]) {
  const heading = work ? 'New work' : 'Write';
  await page(work ? '/write/work/' : '/write/', heading, work ? 'Add featured work.' : 'Write a blog.', `
  <h1>${heading}<span>.</span></h1>
  <form class="compose" method="post" hidden>
    <input type="text" name="username" value="neyfua" autocomplete="username" hidden>
    <label>GitHub token <input type="password" id="token" autocomplete="current-password" required></label>
    <button class="slow">Unlock</button>
  </form>
  <form class="compose" hidden>
    <label>Title <input type="text" name="title" required></label>
    <label>Description <input type="text" name="description" required></label>
    ${work ? `
    <label>Platform <input name="platform" value="Roblox" required></label>
    <fieldset class="media">
    <label>Video (MP4 or WebM, up to 50 MiB) <input type="file" name="video" accept="video/mp4,video/webm" required></label>
    <label>Cover image <input type="file" name="cover" accept="image/*" required></label>
    <p>The original video will be public, including audio and metadata. Check it before publishing.</p>
    </fieldset>
    <label>Inspired by (optional title) <input name="sourceTitle"></label>
    <label>Inspiration link (optional HTTPS URL) <input type="url" name="sourceUrl" pattern="https://.+"></label>
    <label>Breakdown (optional) <textarea name="breakdown" rows="5"></textarea></label>
    ` : `
    <label>Pictures <input type="file" name="pictures" accept="image/*" multiple></label>
    <label>Post <textarea name="body" rows="18" aria-describedby="format" required></textarea></label>
    <p id="format">Markdown works: ## Heading, **bold**, [link](https://…). Pictures go in at the cursor; add a description between the [ ] if you want one.</p>
    `}
    <button class="slow">Publish</button>
  </form>
  <p id="status" role="status">Open the editor in its own tab with JavaScript enabled.</p>`, 'write');
}
await page('/about/', 'About', 'About neyfua, a Roblox visual effects artist.', `
  <h1>About<span>.</span></h1>
  <section class="about">
    <div><h3>I’m neyfua<span>.</span></h3>
      <p>I make slop VFX in Roblox. Check out <a href="/work/">my work</a>. Outside of that, I love contributing to open source projects, and I’m also a Daniel Caesar listener.</p>
      <p>I use <a href="https://www.opensuse.org/">openSUSE</a> as my main Linux distribution, <a href="https://github.com/rustudio-org/rustudio/">rustudio</a> for Roblox development and <a href="https://claude.ai/">Claude</a> for making VFX.</p>
      <p>Love my work? Support me on <a href="https://ko-fi.com/neyfua">Ko-fi ↗</a></p>
      <p>Looking for a commission? All my VFX are AI-generated. Please only DM me on <a href="${discord}">Discord ↗</a> if you’re completely comfortable using AI-generated effects in your game.</p>
    </div>
    <img src="/media/neyfua-pfp.jpg" width="720" height="735" alt="">
  </section>`);

const homepage = (await Bun.file('home.html').text())
  .replace('{{visibility}}', works.length ? '' : ' hidden')
  .replace('{{heading}}', editorHeading('<h1>VFX Prompter<span>.</span></h1>', '/write/work/', 'Add featured work'))
  .replace('{{total}}', String(works.length).padStart(2, '0'))
  .replace('{{clips}}', () => works.map((work, index) => clip(work, index > 0)).join('\n'))
  .replace('{{descriptions}}', () => works.map((work, index) => `
    <article${index ? ' hidden' : ''}>
      ${editorHeading(`<h2>${Bun.escapeHTML(work.title)}</h2>`, `/write/work/?edit=${work.id}`, `Edit ${Bun.escapeHTML(work.title)}`)}
      <p>${Bun.escapeHTML(work.description)}</p>
      <dl><dt>Platform</dt><dd>${Bun.escapeHTML(work.platform ?? 'Roblox')}</dd>${work.inspiration ? `<dt>Inspired by</dt><dd><a href="${Bun.escapeHTML(work.inspiration.url)}">${Bun.escapeHTML(work.inspiration.title)}</a></dd>` : ''}</dl>
      <a class="action" href="/work/${work.id}/">View breakdown →</a>
    </article>`).join(''))
  .replace('{{notes}}', () => notes.length ? `<section class="section"><h2>Latest blogs</h2>${list}</section>` : '');
await page('/', 'Home', 'Real-time Roblox VFX by neyfua.', homepage, works.length ? 'gallery' : undefined);
