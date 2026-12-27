import assert from 'node:assert/strict';

const works = [
  {
    id: 'lotus', title: 'Lotus', duration: '00:28',
    inspiration: { title: 'Roblox VFX: Lotus', url: 'https://youtu.be/0aWTYOV8VtA?si=Oi8fq2CJdMdvxJjA' },
    description: 'Golden orbs converge in a flash of light. A pink lotus rises from the ground and scatters its petals.',
    note: 'from-orbit-to-bloom', date: '2026-12-27',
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
    note: 'the-space-between-feathers', date: '2026-12-27',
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
  const nav = [['work', 'Work'], ['blog', 'Notes'], ['about', 'About']].map(([dir, label]) => {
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
  <title>${Bun.escapeHTML(title)} — neyfua</title>
  <link rel="stylesheet" href="${await asset('style.css')}">
  <link rel="icon" href="${await asset('icon.png')}" type="image/png">
  ${script ? `<script defer src="${await asset(`${script}.js`)}"></script>` : ''}
  ${endpoint ? `<script defer src="${await asset('presence.js')}" data-endpoint="${Bun.escapeHTML(endpoint)}"></script>` : ''}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <a class="wordmark" href="/" aria-label="neyfua home">neyfua<span>.</span></a>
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
for (const work of works) {
  const markdown = await Bun.file(`notes/${work.note}.md`).text();
  const [heading, ...lines] = markdown.trim().split('\n');
  assert(heading.startsWith('# '));
  const title = Bun.escapeHTML(heading.slice(2));
  const minutes = Math.ceil(markdown.replace(/<[^>]+>/g, '').trim().split(/\s+/).length / 210);
  const date = new Date(work.date).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
  const stamp = `<time datetime="${work.date}">${date}</time>`;
  const noteURL = `/blog/${work.note}/`;
  const workURL = `/work/${work.id}/`;
  notes.push(`<a href="${noteURL}">${stamp}<strong>${title}</strong><span>${minutes} min →</span></a>`);
  await page(noteURL, heading.slice(2), lines.find(line => line.trim()), `
    <article class="essay">
      <a class="back" href="/blog/">← Notes</a>
      <h1>${title}</h1>
      <p class="meta">${stamp} · ${minutes} min read</p>
      ${Bun.markdown.html(lines.join('\n')).replace('<!-- clip -->', clip(work))}
      <a class="action" href="${workURL}">Explore ${work.title} frame by frame →</a>
    </article>`);

  const frames = work.frames.map(([number, label, text]) => `
    <button data-frame="${number}" aria-pressed="false">
      <img src="/media/frames/${work.id}-${number}.webp" width="640" height="400" alt="">
      <span>Frame ${String(number).padStart(3, '0')}</span>
      <strong>${label}</strong>${text}
    </button>`);
  await page(workURL, work.title, work.description, `
    <a class="back" href="/work/">← All work</a>
    <div class="study">
      ${clip(work)}
      <div><p class="label">VFX</p><h1>${work.title}</h1>
        <p>${work.description}</p>
        <button class="slow" hidden>Replay at half speed</button>
        <a class="action" href="${noteURL}">Read the note →</a>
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

const list = `<div class="notes">${notes.join('')}</div>`;
await page('/blog/', 'Notes', 'Short studies of shape, color and timing in Roblox VFX.', `
  <h1>Notes<span>.</span></h1>${list}`);
await page('/about/', 'About', 'About neyfua, a Roblox visual effects artist.', `
  <section class="about">
    <div><p class="label">About</p><h1>I’m neyfua<span>.</span></h1>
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
  .replace('{{notes}}', `<section class="section"><h2>Latest notes</h2>${list}</section>`);
await page('/', 'Home', 'Real-time Roblox VFX by neyfua. Watch Ice Wings and Lotus and inspect individual frames.', homepage, 'gallery');
