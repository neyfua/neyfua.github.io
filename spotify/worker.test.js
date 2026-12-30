import { test, expect, afterEach, spyOn } from 'bun:test';
import { Player, publicTrack } from './worker.js';

const item = { id: 'abc', name: 'Example', duration_ms: 20000, artists: [{name: 'A'}, {name: 'B'}],
  album: { images: [{ url: 'https://i.scdn.co/image/cover' }] } };
const playing = { currently_playing_type: 'track', item, is_playing: true, progress_ms: 3000, context: { uri: 'private playlist' } };

test('only catalog music and public display fields leave the worker', () => {
  for (const data of [null, {...playing, item: null}, {...playing, currently_playing_type: 'episode'},
    {...playing, item: {...item, is_local: true}}, {...playing, item: {...item, is_playable: false}}]) {
    expect(publicTrack(data)).toEqual({status: 'idle'});
  }
  expect(publicTrack(playing)).toEqual({status: 'playing', title: 'Example', artist: 'A, B', duration: 20000,
    progress: 3000, id: 'abc', cover: 'https://i.scdn.co/image/cover', checked: expect.any(Number)});
  expect(publicTrack({...playing, is_playing: false}).status).toBe('paused');
});

const now = new Request('https://worker.test/now');
function player() {
  const store = new Map([['token', {access: 'expired', refresh: 'old', expires: Date.now() + 60000}]]);
  const storage = { get: key => store.get(key), put: (key, value) => store.set(key, value), delete: key => store.delete(key) };
  return new Player({storage}, {});
}
let upstream;
afterEach(() => upstream?.mockRestore());

test('owner form preserves its origin and rejects foreign origins and wrong keys', async () => {
  const owner = player();
  owner.env.OWNER_KEY = 'test-key';
  const url = new URL('/connect', now.url);
  const form = await owner.fetch(new Request(url));
  expect(form.headers.get('Referrer-Policy')).toBe('same-origin');
  const submit = (origin, key) => owner.fetch(new Request(url, {
    method: 'POST', headers: {Origin: origin}, body: new URLSearchParams({key, action: 'connect'}),
  }));
  for (const origin of ['null', 'https://other.test']) {
    expect((await submit(origin, 'test-key')).status).toBe(403);
  }
  expect((await submit(url.origin, 'wrong')).status).toBe(403);
  const response = await submit(url.origin, 'test-key');
  expect(response.status).toBe(303);
  expect(new URL(response.headers.get('Location')).origin).toBe('https://accounts.spotify.com');
});

test('two visitors share a single refresh after 401 and persist the replacement token', async () => {
  const owner = player();
  upstream = spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, {status: 401}))
    .mockResolvedValueOnce(Response.json({access_token: 'new', refresh_token: 'rotated', expires_in: 3600}))
    .mockResolvedValueOnce(Response.json(playing));
  const results = await Promise.all([owner.fetch(now), owner.fetch(now), owner.fetch(now)]);
  for (const result of results) expect((await result.json()).artist).toBe('A, B');
  expect(owner.storage.get('token').refresh).toBe('rotated');
  expect(upstream).toHaveBeenCalledTimes(3);
});

test('respect Retry-After without displaying stale music', async () => {
  const owner = player();
  upstream = spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, {status: 429, headers: {'Retry-After': '180'}}));
  expect((await owner.fetch(now)).status).toBe(503);
  expect((await owner.fetch(now)).status).toBe(503);
  expect(upstream).toHaveBeenCalledTimes(1);
  expect(owner.nextCheck).toBeGreaterThan(Date.now() + 170000);
});

test('a skip reaches both waiting viewers on the next shared Spotify check', async () => {
  const owner = player();
  upstream = spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json(playing))
    .mockResolvedValueOnce(Response.json({...playing, item: {...item, id: 'next'}}));
  const first = await (await owner.fetch(now)).json();
  const watch = () => owner.fetch(new Request(`${now.url}?since=${first.checked}`)).then(r => r.json());
  const viewers = [watch(), watch()];
  expect(upstream).toHaveBeenCalledTimes(1);
  for (const track of await Promise.all(viewers)) expect(track.id).toBe('next');
  expect(upstream).toHaveBeenCalledTimes(2);
}, 3000);
