const headers = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
};
const site = 'https://neyfua.github.io';
const publicHeaders = { ...headers, 'Access-Control-Allow-Origin': site };
const message = (text, status = 200) => new Response(text, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol !== 'https:') return message('HTTPS required', 403);
    const path = url.pathname;
    if (!['/connect', '/callback', '/now'].includes(path)) return message('Not found', 404);
    const origin = request.headers.get('Origin');
    if (path === '/now' && origin && origin !== site && origin !== url.origin) return message('Forbidden', 403);
    if (path === '/connect' && request.method === 'POST') {
      if (origin !== url.origin) return message('Forbidden', 403);
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
        return message('Expected form data', 415);
      }
      const length = Number(request.headers.get('Content-Length'));
      if (!(length > 0 && length <= 4096)) return message('Invalid form size', 413);
    } else if (request.method !== 'GET') return message('Method not allowed', 405);

    const limiter = path === '/now' ? env.PUBLIC_LIMIT : env.OWNER_LIMIT;
    const { success } = await limiter.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return new Response('Too many requests', {
      status: 429, headers: { ...headers, 'Retry-After': '60' },
    });
    return env.PLAYER.getByName('owner').fetch(request);
  },
};

// One instance serializes refresh token rotation and shares the quota across visitors.
export class Player {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
    this.nextCheck = 0;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/connect' && request.method === 'GET') {
      return new Response(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Owner settings</title>
        <h1>Spotify presence</h1><p>Connecting makes your current or paused song public at /now. No listening history is saved.</p>
        <form method="post"><label>Owner key <input name="key" type="password" required></label>
        <button name="action" value="connect">Connect Spotify</button>
        <button name="action" value="disconnect">Disconnect and delete tokens</button></form></html>`,
        // no-referrer makes browsers send Origin: null on form POSTs.
        { headers: { ...headers, 'Referrer-Policy': 'same-origin', 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (url.pathname === '/connect' && request.method === 'POST') {
      if (!this.env.OWNER_KEY) return message('Forbidden', 403);
      const form = new URLSearchParams(await request.text());
      if (form.get('key') !== this.env.OWNER_KEY) return message('Forbidden', 403);
      if (this.pending) await this.pending;
      if (form.get('action') === 'disconnect') {
        await this.storage.deleteAll();
        this.snapshot = null;
        return message('Disconnected. You can also revoke access at https://www.spotify.com/account/apps/');
      }
      if (form.get('action') !== 'connect') return message('Unknown action', 400);
      const state = crypto.randomUUID();
      await this.storage.put('login', { state, expires: Date.now() + 600000 });
      const params = new URLSearchParams({ client_id: this.env.SPOTIFY_CLIENT_ID,
        redirect_uri: url.origin + '/callback', response_type: 'code', scope: 'user-read-currently-playing', state });
      return new Response(null, { status: 303, headers: { ...headers,
        Location: `https://accounts.spotify.com/authorize?${params}`,
        'Set-Cookie': `__Host-state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
    }
    if (url.pathname === '/callback') {
      if (this.pending) await this.pending;
      const login = await this.storage.get('login');
      const code = url.searchParams.get('code');
      if (!login || login.expires <= Date.now() || !code || login.state !== url.searchParams.get('state') ||
          !request.headers.get('Cookie')?.split('; ').includes(`__Host-state=${login.state}`) ||
          !await this.storage.delete('login')) {
        return message('Login cancelled or expired. Start again at /connect.', 403);
      }
      // Serialize code redemption with refresh and disconnect so a late token cannot restore access.
      this.pending = this.exchange({ grant_type: 'authorization_code', code, redirect_uri: url.origin + '/callback' })
        .catch(() => null).finally(() => { this.pending = null; });
      const token = await this.pending;
      if (!token) return message('Authorization failed. Start again at /connect.', 502);
      this.snapshot = null;
      this.nextCheck = 0;
      return new Response('Connected. Use /connect to disconnect or renew authorization.', {
        headers: { ...headers, 'Set-Cookie': '__Host-state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' },
      });
    }
    // Plain /now reads immediately. A matching cursor waits for a change or periodic resync.
    const previous = this.snapshot;
    const wait = previous && url.searchParams.get('since') === String(previous.checked ?? 'idle');
    const deadline = Date.now() + 20000;
    while (!request.signal.aborted) {
      await this.refresh();
      const current = this.snapshot;
      if (!wait || !current || Date.now() >= deadline ||
          current.status !== previous.status || current.id !== previous.id) break;
      if (current.status !== 'idle') {
        const elapsed = current.status === 'playing' ? current.checked - previous.checked : 0;
        if (Math.abs(current.progress - previous.progress - elapsed) > 1000) break;
      }
      await new Promise(resolve => setTimeout(resolve, this.nextCheck - Date.now()));
    }
    return Response.json(this.snapshot ?? null, { headers: publicHeaders, status: this.snapshot ? 200 : 503 });
  }

  async refresh() {
    if (Date.now() >= this.nextCheck) {
      this.pending ??= this.update().catch(() => {
        this.snapshot = null;
        this.nextCheck = Date.now() + 60000;
      }).finally(() => { this.pending = null; });
      await this.pending;
    }
  }

  async exchange(fields) {
    const credentials = `${this.env.SPOTIFY_CLIENT_ID}:${this.env.SPOTIFY_CLIENT_SECRET}`;
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST', redirect: 'error', headers: { Authorization: `Basic ${btoa(credentials)}` },
      body: new URLSearchParams(fields), signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    if (!response.ok) {
      if (fields.refresh_token && data.error === 'invalid_grant') await this.storage.delete('token');
      this.backoff(response);
      return null;
    }
    const token = { access: data.access_token, refresh: data.refresh_token ?? fields.refresh_token,
      expires: Date.now() + (data.expires_in - 60) * 1000 };
    await this.storage.put('token', token);
    return token;
  }

  backoff(response) {
    this.nextCheck = Date.now() + 1000 * (Number(response.headers.get('Retry-After')) || 60);
  }

  async update() {
    this.snapshot = null;
    let token = await this.storage.get('token');
    if (!token) {
      this.nextCheck = Date.now() + 60000;
      return;
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt || token.expires <= Date.now()) {
        token = await this.exchange({ grant_type: 'refresh_token', refresh_token: token.refresh });
        if (!token) return;
      }
      const started = Date.now();
      const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
        redirect: 'error', headers: { Authorization: `Bearer ${token.access}` }, signal: AbortSignal.timeout(5000),
      });
      if (response.status === 401 && !attempt) continue;
      if (!response.ok) return this.backoff(response);
      const data = response.status === 204 ? null : await response.json();
      this.snapshot = publicTrack(data);
      this.nextCheck = started + 1000;
      return;
    }
  }
}

export function publicTrack(data) {
  const song = data?.item;
  if (data?.currently_playing_type !== 'track' || !song?.id || song.is_local || song.is_playable === false) {
    return { status: 'idle' };
  }
  const cover = song.album.images.at(-1)?.url;
  return {
    status: data.is_playing ? 'playing' : 'paused', title: song.name,
    artist: song.artists.map(artist => artist.name).join(', '),
    cover: cover?.startsWith('https://i.scdn.co/image/') ? cover : undefined, id: song.id,
    duration: song.duration_ms, progress: data.progress_ms ?? 0, checked: Date.now(),
  };
}
