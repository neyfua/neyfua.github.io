const repo = 'https://api.github.com/repos/neyfua/neyfua.github.io';
const [login, post] = document.forms;
const status = document.querySelector('#status');
const pictures = new Map();
let token;

async function github(path, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(repo + path, {
    method,
    cache: 'no-store',
    redirect: 'error',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`GitHub said: ${data.message}`);
  return data;
}

async function attempt(form, label, action) {
  const buttons = form.querySelectorAll('button');
  if (buttons[0].disabled) return;
  for (const button of buttons) button.disabled = true;
  status.textContent = label;
  try {
    status.replaceChildren(...await action());
  } catch (error) {
    status.textContent = error.message;
    if (form === login) token = undefined;
  }
  for (const button of buttons) button.disabled = false;
}

login.onsubmit = event => {
  event.preventDefault();
  void attempt(login, 'Checking…', async () => {
    token = login.token.value.trim();
    login.token.value = '';
    const { permissions } = await github('');
    if (!permissions?.push) throw new Error('This account cannot publish here.');
    if (edit !== null) {
      if (!/^[a-z0-9-]+$/.test(edit)) throw new Error('Invalid edit link.');
      const file = await github(`/contents/${sourcePath(edit)}?ref=main`);
      const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0));
      const source = new TextDecoder().decode(bytes);
      let fields;
      if (isWork) {
        original = JSON.parse(source);
        fields = { ...original, sourceTitle: original.inspiration?.title, sourceUrl: original.inspiration?.url };
      } else {
        // Only rewrite the JSON-quoted front matter produced by this editor.
        const match = source.match(/^---\ntitle: (.+)\ndescription: (.+)\ndate: (.+)\n(?:updated: \d+\n)?---\n([\s\S]*)$/);
        if (!match) throw new Error('Unsupported post format. Edit the Markdown file on GitHub.');
        original = { title: JSON.parse(match[1]), description: JSON.parse(match[2]), date: JSON.parse(match[3]) };
        fields = { ...original, body: match[4] };
      }
      originalSha = file.sha;
      for (const field of post.querySelectorAll('input:not([type=file]), textarea')) {
        field.value = field.defaultValue = fields[field.name] ?? '';
      }
    }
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

const isWork = Boolean(post.video);
const sourcePath = slug => isWork ? `works/${slug}.json` : `notes/${slug}.md`;
const edit = new URLSearchParams(location.search).get('edit');
let original, originalSha;
if (edit !== null) {
  const heading = isWork ? 'Edit work' : 'Edit blog post';
  document.title = `${heading} — neyfua`;
  document.querySelector('h1').firstChild.textContent = heading;
  const media = post.querySelector('.media');
  if (media) media.disabled = media.hidden = true;
  post.querySelector('button').textContent = 'Save changes';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'slow';
  remove.textContent = isWork ? 'Delete featured work' : 'Delete blog post';
  remove.onclick = () => {
    if (!confirm(`Delete “${original.title}” from the site? Unsaved changes will be lost. Media files will remain public.`)) return;
    void attempt(post, 'Deleting…', async () => {
      await github(`/contents/${sourcePath(edit)}`, {
        message: `Delete ${isWork ? 'work' : 'blog'}: ${original.title}`,
        sha: originalSha,
        branch: 'main',
      }, 'DELETE');
      post.reset();
      pictures.clear();
      post.hidden = true;
      return ['Deleted from GitHub. The page will disappear after the next deployment.'];
    });
  };
  post.append(remove);
}

async function jpeg(file) {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} is not a readable image. Try JPEG or PNG.`);
  });
  // Redrawing strips metadata such as GPS location and flattens animations.
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#191724';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
}

if (!isWork) post.pictures.onchange = () => attempt(post, 'Adding pictures…', async () => {
  const files = [...post.pictures.files];
  post.pictures.value = '';
  for (const file of files) {
    const path = `/media/notes/${crypto.randomUUID()}.jpg`;
    pictures.set(path, await jpeg(file));
    post.body.setRangeText(`\n\n![](${path})\n\n`, post.body.selectionStart, post.body.selectionEnd, 'end');
  }
  return ['Pictures added to the post.'];
});

async function waitForPublication(slug, title, updated) {
  const path = `/${isWork ? 'work' : 'blog'}/${slug}/`;
  const marker = updated ? `data-${isWork ? 'work' : 'post'}="${slug}:${updated}"` : `href="${path}"`;
  status.textContent = 'Saved to GitHub. Waiting for the site to update…';
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    // Refresh the actual navigation URLs, not just a cache-busted copy.
    const options = { cache: 'reload', signal: AbortSignal.timeout(8000) };
    try {
      const list = await fetch(isWork ? '/' : '/blog/', options);
      if (!list.ok || !(await list.text()).includes(marker)) continue;
      const article = await fetch(path, options);
      if (!article.ok || (updated && !(await article.text()).includes(marker))) continue;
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

async function upload(path, content) {
  const { sha } = await github('/git/blobs', { content, encoding: 'base64' });
  return { path: `docs${path}`, mode: '100644', type: 'blob', sha };
}

async function workFiles(slug, metadata) {
  metadata.platform = post.platform.value.trim();
  if (!metadata.platform || !metadata.description) throw new Error('Enter a platform and description.');
  metadata.breakdown = post.breakdown.value.trim();
  const title = post.sourceTitle.value.trim();
  const url = post.sourceUrl.value.trim();
  delete metadata.inspiration;
  if (title || url) {
    if (!title || !URL.canParse(url) || new URL(url).protocol !== 'https:') {
      throw new Error('Include both an inspiration title and an HTTPS link, or leave both blank.');
    }
    metadata.inspiration = { title, url };
  }
  if (original) {
    metadata.updated = Date.now();
    return [];
  }
  const file = post.video.files[0];
  const extension = file.name.split('.').pop().toLowerCase();
  if (!['webm', 'mp4'].includes(extension) || file.size > 50 * 1024 ** 2) {
    throw new Error('Choose an MP4 or WebM up to 50 MiB.');
  }
  const video = document.createElement('video');
  video.muted = true;
  video.src = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(new Error('This browser cannot play the selected video.'));
    });
    if (!video.videoWidth || !Number.isFinite(video.duration)) throw new Error('Choose a video with a readable duration.');
    const seconds = Math.ceil(video.duration);
    metadata.duration = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  } finally {
    URL.revokeObjectURL(video.src);
  }
  metadata.extension = extension;
  metadata.created = Date.now();
  const cover = await jpeg(post.cover.files[0]);
  const content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return [
    await upload(`/media/${slug}.${extension}`, content),
    await upload(`/media/${slug}.jpg`, cover),
  ];
}

post.onsubmit = event => {
  event.preventDefault();
  void attempt(post, 'Publishing…', async () => {
    const title = post.title.value.trim();
    const body = post.body?.value.trim();
    const slug = edit ?? title.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!title || !slug) throw new Error('The title needs at least one letter from a to z or a number.');
    if (!isWork && !body) throw new Error('The post is empty.');
    const file = sourcePath(slug);
    const metadata = { ...original, title, description: post.description.value.trim() };

    const { sha: parent, commit } = await github('/commits/main');
    const existing = await github(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (existing.truncated) throw new Error('GitHub could not check all existing files.');
    if (original) {
      if (existing.tree.find(entry => entry.path === file)?.sha !== originalSha) {
        throw new Error('The file changed on GitHub. Copy your edits and reload before saving.');
      }
    } else if (existing.tree.some(entry => entry.path === file || (isWork && entry.path.startsWith(`docs/media/${slug}.`)))) {
      throw new Error('This title is already in use. Change the title.');
    }

    const tree = [];
    let content;
    if (isWork) {
      tree.push(...await workFiles(slug, metadata));
      content = JSON.stringify(metadata, null, 2) + '\n';
    } else {
      metadata.date ??= new Date().toLocaleString('sv').replace(' ', 'T');
      if (original) metadata.updated = Date.now();
      const meta = Object.entries(metadata).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
      content = `---\n${meta}\n---\n${body}\n`;
      for (const [path, picture] of pictures) {
        if (body.includes(path)) tree.push(await upload(path, picture));
      }
    }
    tree.push({ path: file, mode: '100644', type: 'blob', content });
    const { sha: treeSha } = await github('/git/trees', { base_tree: commit.tree.sha, tree });
    const { sha } = await github('/git/commits', { message: `${original ? 'Edit' : 'Add'} ${isWork ? 'work' : 'blog'}: ${title}`, tree: treeSha, parents: [parent] });
    await github('/git/refs/heads/main', { sha }, 'PATCH');

    post.reset();
    pictures.clear();
    post.hidden = true;
    try {
      return await waitForPublication(slug, title, metadata.updated);
    } finally {
      if (!original) post.hidden = false;
    }
  });
};

if (window.top === window.self) {
  status.textContent = '';
  login.hidden = false;
}

window.onbeforeunload = event => {
  if (original) {
    if ([...post.elements].some(field => field.name && field.value !== field.defaultValue)) event.preventDefault();
    return;
  }
  if (post.title.value || post.body?.value || post.video?.files.length) event.preventDefault();
};
