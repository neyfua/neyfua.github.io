const repo = 'https://api.github.com/repos/neyfua/neyfua.github.io';
const [login, post] = document.forms;
const status = document.querySelector('#status');
const pictures = new Map();
let token;

async function github(path, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(repo + path, {
    method,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`GitHub said: ${data.message}`);
  return data;
}

async function attempt(form, label, action) {
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = label;
  try {
    status.replaceChildren(...await action());
  } catch (error) {
    status.textContent = error.message;
  }
  button.disabled = false;
}

login.onsubmit = event => {
  event.preventDefault();
  attempt(login, 'Checking…', async () => {
    token = login.token.value.trim();
    const { permissions } = await github('');
    if (!permissions?.push) throw new Error('This account cannot publish here.');
    try {
      localStorage.setItem('portfolio-editor', '1');
    } catch {
      // Blocked storage must not prevent publishing.
    }
    login.hidden = true;
    post.hidden = false;
    post.title.focus();
    return [];
  });
};

post.pictures.onchange = () => attempt(post, 'Adding pictures…', async () => {
  const files = [...post.pictures.files];
  post.pictures.value = '';
  for (const file of files) {
    const image = await createImageBitmap(file).catch(() => {
      throw new Error(`${file.name} is not a picture this browser can read. Try JPEG or PNG.`);
    });
    // Redrawing shrinks the picture and drops metadata such as GPS location.
    // shortcut: animated GIFs become a still, upload originals if posts need animation.
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#191724';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const path = `/media/notes/${crypto.randomUUID()}.jpg`;
    pictures.set(path, canvas.toDataURL('image/jpeg', 0.88).split(',')[1]);
    post.body.setRangeText(`\n\n![](${path})\n\n`, post.body.selectionStart, post.body.selectionEnd, 'end');
  }
  return ['Pictures added to the post.'];
});

async function waitForPublication(slug, title) {
  const path = `/blog/${slug}/`;
  status.textContent = 'Saved to GitHub. Waiting for the post and Blogs list to go live…';
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    // Refresh the actual navigation URLs, not just a cache-busted copy.
    const options = { cache: 'reload', signal: AbortSignal.timeout(8000) };
    try {
      const list = await fetch('/blog/', options);
      if (!list.ok || !(await list.text()).includes(`href="${path}"`)) continue;
      const article = await fetch(path, options);
      if (!article.ok) continue;
      const link = document.createElement('a');
      link.href = path;
      link.textContent = title;
      return ['Published: ', link];
    } catch (error) {
      if (error.name !== 'TimeoutError' && !(error instanceof TypeError)) throw error;
    }
  }

  const workflow = document.createElement('a');
  workflow.href = 'https://github.com/neyfua/neyfua.github.io/actions/workflows/pages.yml';
  workflow.textContent = 'Check the Pages deployment';
  return ['Saved to GitHub, but publication is not confirmed. Don’t submit again. ', workflow];
}

post.onsubmit = event => {
  event.preventDefault();
  attempt(post, 'Publishing…', async () => {
    const title = post.title.value.trim();
    const body = post.body.value.trim();
    const slug = title.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) throw new Error('The title needs at least one letter from a to z or a number.');
    if (!body) throw new Error('The post is empty.');
    const file = `notes/${slug}.md`;

    const { sha: parent, commit } = await github('/commits/main');
    const existing = await github(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (existing.tree.some(entry => entry.path === file)) throw new Error('A post with this title already exists. Change the title.');

    const date = new Date().toLocaleString('sv').replace(' ', 'T');
    const meta = Object.entries({ title, description: post.description.value.trim(), date })
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
    const tree = [{ path: file, mode: '100644', type: 'blob', content: `---\n${meta}\n---\n${body}\n` }];
    for (const [path, content] of pictures) {
      if (!body.includes(path)) continue;
      const { sha } = await github('/git/blobs', { content, encoding: 'base64' });
      tree.push({ path: `docs${path}`, mode: '100644', type: 'blob', sha });
    }
    const { sha: treeSha } = await github('/git/trees', { base_tree: commit.tree.sha, tree });
    const { sha } = await github('/git/commits', { message: `Add blog: ${title}`, tree: treeSha, parents: [parent] });
    await github('/git/refs/heads/main', { sha }, 'PATCH');

    post.reset();
    pictures.clear();
    post.hidden = true;
    try {
      return await waitForPublication(slug, title);
    } finally {
      post.hidden = false;
    }
  });
};

window.onbeforeunload = event => {
  if (post.body.value) event.preventDefault();
};
