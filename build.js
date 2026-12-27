import assert from 'node:assert/strict';

const works = [
  {
    id: 'lotus', title: 'Lotus', duration: '00:28',
    inspiration: { title: 'Roblox VFX: Lotus', url: 'https://youtu.be/0aWTYOV8VtA?si=Oi8fq2CJdMdvxJjA' },
    description: 'Golden orbs converge in a flash of light. A pink lotus rises from the ground and scatters its petals.',
    frames: [
      [248, 'Orbit', 'Golden trails connect the moving orbs. Their paths overlap at the center.'],
      [368, 'Outline', 'A violet outline briefly sketches the flower before the solid petals appear.'],
      [518, 'Bloom', 'The column of light narrows. Dark seams separate the pink petals from the bright base.'],
      [608, 'Release', 'The camera drops to the grass. Smaller flowers and drifting petals carry the motion beyond the main bloom.'],
    ],
  },
  {
    id: 'ice-wings', title: 'Ice Wings', duration: '00:39',
    description: 'A spiral of ice feathers unfolds into wings. Loose shards hang in the air as the wings spread.',
    frames: [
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
    ],
  },
];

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
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${Bun.escapeHTML(description)}">
  ${path === '/write/' ? '<meta name="robots" content="noindex">' : ''}
  <title>${Bun.escapeHTML(title)} — neyfua</title>
  <link rel="stylesheet" href="${await asset('style.css')}">
  <link rel="icon" href="${await asset('icon.png')}" type="image/png">
  ${path === '/write/' ? '' : `<script defer src="${await asset('views.js')}"></script>`}
  ${script ? `<script defer src="${await asset(`${script}.js`)}"></script>` : ''}
  ${endpoint ? `<script defer src="${await asset('presence.js')}" data-endpoint="${Bun.escapeHTML(endpoint)}"></script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <a class="wordmark" href="/" aria-label="neyfua home">neyfua<span>.</span></a>
    <span class="views" role="img" hidden>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
      <span></span>
    </span>
    <nav aria-label="Main">${nav.join(' ')}</nav>
  </header>
  <main id="main">${body}</main>
  <footer>
    <div id="presence" hidden></div>
    <div class="links"><a href="${discord}">Discord ↗</a><a href="${github}">GitHub ↗</a><a href="${spotify}">Spotify ↗</a><a href="https://x.com/neyfua">X ↗</a></div>
  </footer>
</body>
</html>\n`);
}

function clip(work, hidden = false) {
  return `<video muted playsinline controls preload="none" data-duration="${work.duration}" aria-label="${work.title}" src="/media/${work.id}.webm" poster="/media/${work.id}.webp"${hidden ? ' hidden' : ''}></video>`;
}

const notes = [];
for await (const file of new Bun.Glob('notes/*.md').scan()) {
  const [, meta, body] = (await Bun.file(file).text()).match(/^---\n(.*?)\n---\n(.*)$/s) ?? assert.fail(`${file} has no front matter`);
  const { title, description, date } = Bun.YAML.parse(meta);
  notes.push({ title, description, date, body, url: `/blog/${file.slice(6, -3)}/`, minutes: Math.ceil(body.split(/\s+/).length / 210) });
}
notes.sort((a, b) => b.date.localeCompare(a.date));
const stamp = ({ date }) => {
  const day = date.slice(0, 10);
  return `<time datetime="${day}">${new Date(day).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}</time>`;
};
for (const note of notes) {
  await page(note.url, note.title, note.description, `
    <article class="essay">
      <a class="back" href="/blog/">← Blogs</a>
      <h1>${Bun.escapeHTML(note.title)}</h1>
      <p class="meta">${stamp(note)} · ${note.minutes} min read</p>
      <p class="lead">${Bun.escapeHTML(note.description)}</p>
      ${Bun.markdown.html(note.body)}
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
      <div><p class="label">VFX</p><h1>${work.title}</h1>
        <p>${work.description}</p>
        <button class="slow" hidden>Replay at half speed</button>
      </div>
    </div>
    <section class="section"><h2>Frame study</h2>
      <p>Choose a moment to pause the clip there. Frame numbers start at zero, at 60 fps.</p>
      <div class="strip">${frames.join('')}</div>
    </section>`, 'study');
}

await page('/work/', 'Work', 'Selected real-time Roblox effects by neyfua.', `
  <h1>Work<span>.</span></h1>
  <div class="archive">${works.map(work => `
    <article>
      ${clip(work)}
      <a href="/work/${work.id}/"><h2>${work.title}</h2><span>Breakdown →</span></a>
      <p>VFX · Roblox · ${work.duration}</p>
    </article>`).join('')}
  </div>`, 'archive');

const list = `<div class="notes">${notes.map(note =>
  `<a href="${note.url}">${stamp(note)}<strong>${Bun.escapeHTML(note.title)}</strong><span>${note.minutes} min →</span></a>`).join('')}</div>`;
await page('/blog/', 'Blogs', 'Blogs by neyfua.', `
  <div class="blog-heading">
    <h1>Blogs<span>.</span></h1>
    <a hidden href="/write/" aria-label="Write a new blog post" title="Write a new blog post">
      <svg aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8"/>
        <path d="m17 3 1-1a2.12 2.12 0 0 1 3 3L11 15l-4 1 1-4 9-9 3 3"/>
      </svg>
    </a>
  </div>
  ${notes.length ? list : '<p>Nothing here yet.</p>'}`, 'blog');
// Public shell only: GitHub rejects every publish without the owner's token.
await page('/write/', 'Write', 'Write a blog.', `
  <h1>Write<span>.</span></h1>
  <form class="compose">
    <input type="text" name="username" value="neyfua" autocomplete="username" hidden>
    <label>GitHub token <input type="password" name="token" autocomplete="current-password" required></label>
    <button class="slow">Unlock</button>
    <p>Owner only. <a href="https://github.com/settings/personal-access-tokens/new?name=neyfua.github.io%20notes&contents=write">Create a token</a> limited to the neyfua.github.io repository.</p>
  </form>
  <form class="compose" hidden>
    <label>Title <input type="text" name="title" required></label>
    <label>Description <input type="text" name="description" required></label>
    <label>Pictures <input type="file" name="pictures" accept="image/*" multiple></label>
    <label>Post <textarea name="body" rows="18" aria-describedby="format" required></textarea></label>
    <p id="format">Markdown works: ## Heading, **bold**, [link](https://…). Pictures go in at the cursor; add a description between the [ ] if you want one.</p>
    <button class="slow">Publish</button>
  </form>
  <p id="status" role="status"></p>`, 'write');
await page('/about/', 'About', 'About neyfua, a Roblox visual effects artist.', `
  <h1>About<span>.</span></h1>
  <section class="about">
    <div><h3>I’m neyfua<span>.</span></h3>
      <p>I make slop VFX in Roblox. Check out <a href="/work/">my work</a>. Outside of that, I love contributing to open source projects, and I’m also a Daniel Caesar listener.</p>
      <p>I use <a href="https://www.opensuse.org/">openSUSE</a> as my main Linux distribution, <a href="https://github.com/rustudio-org/rustudio/">rustudio</a> for Roblox development and <a href="https://claude.ai/">Claude</a> for making VFX.</p>
      <a class="action" href="${discord}">Contact on Discord ↗</a>
    </div>
    <img src="/media/neyfua-pfp.jpg" width="720" height="735" alt="">
  </section>`);

const homepage = (await Bun.file('home.html').text())
  .replace('{{clips}}', works.map((work, index) => clip(work, index > 0)).join('\n'))
  .replace('{{descriptions}}', works.map((work, index) => `
    <article${index ? ' hidden' : ''}>
      <h2>${work.title}</h2><p>${work.description}</p>
      <dl><dt>Platform</dt><dd>Roblox</dd>${work.inspiration ? `<dt>Inspired by</dt><dd><a href="${work.inspiration.url}">${work.inspiration.title}</a></dd>` : ''}</dl>
      <a class="action" href="/work/${work.id}/">View breakdown →</a>
    </article>`).join(''))
  .replace('{{notes}}', () => notes.length ? `<section class="section"><h2>Latest blogs</h2>${list}</section>` : '');
await page('/', 'Home', 'Real-time Roblox VFX by neyfua. Watch Ice Wings and Lotus and inspect individual frames.', homepage, 'gallery');
