# neyfua.github.io

Portfolio: https://neyfua.github.io/ · [Public repository](https://github.com/neyfua/neyfua.github.io)

This is a [GitHub Pages user site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Keep the repository public and named `neyfua.github.io` under `neyfua` for free hosting at the root URL. GitHub provides HTTPS. Leave **Custom domain** empty; no domain purchase, DNS changes, or `CNAME` file are needed.

## Build and preview

Edit `home.html`, the work data and shared templates in `build.js`, or articles in `notes/`. Keep browser scripts, styles, fonts and selected media in `docs/`. The generated `index.html` files are published as-is; do not edit them by hand. Raw recordings in `vfx/` are local only.

```sh
bun build.js
bun test spotify/worker.test.js
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Use Bun 1.5 or newer. No dependency install is needed for the site. Open http://127.0.0.1:8000/ rather than a `file:` URL because links start at the site root. See [PORTFOLIO.md](PORTFOLIO.md) for the visual direction and release checks.

## Publish updates

1. Rebuild, then include the sources and generated `docs/` output in the same commit. Never commit secrets.
2. Push to `main`. In **Settings → Pages**, the source should be **Deploy from a branch → main → /docs**. No custom workflow is needed.
3. Check **Actions → pages build and deployment**, then open https://neyfua.github.io/ and verify the changes and links.

## Optional Spotify presence

The site makes no Spotify requests by default. Connecting exposes **your current or paused song publicly**, not just to visitors on this domain. Check [eligibility](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) and [display policy](https://developer.spotify.com/personal/documentation/policy) before enabling it. The Personal tier requires Spotify Premium for the owner. Visitors never sign in.

1. Create a Web API app in the [Spotify Dashboard](https://developer.spotify.com/dashboard). In `spotify/`, run `npx wrangler@4 login` and `npx wrangler@4 deploy` to create the Worker and its single Durable Object. Record the HTTPS `workers.dev` origin. Register that exact origin plus `/callback` as the app redirect URI.
2. Still in `spotify/`, run `npx wrangler@4 secret put SPOTIFY_CLIENT_ID`, `npx wrangler@4 secret put SPOTIFY_CLIENT_SECRET` and `npx wrangler@4 secret put OWNER_KEY`. Enter each value at the prompt. Use a unique password-manager-generated owner key of at least 32 random characters. Never put these values in HTML, URLs or the repository.
3. Visit the Worker’s `/connect` page over HTTPS, enter the owner key and authorize `user-read-currently-playing`. Check `/now` while playing, pausing and stopping a song. It returns display metadata or an idle state, not tokens or playback controls. Updates are shared for 20 seconds. If authorization fails or expires, reconnect via `/connect`.
4. In the project root set `PUBLIC_SPOTIFY_ENDPOINT` in an ignored `.env` file to the Worker’s full public HTTPS `/now` URL. Rebuild and publish the site. Only this public URL goes into the generated HTML.

The Worker stores the owner’s OAuth tokens and temporary login state. It keeps no listening history. The footer requests status from Cloudflare and cover art from Spotify’s CDN. To disable sharing, use **Disconnect and delete tokens** on `/connect`, [revoke Spotify access](https://www.spotify.com/account/apps/), remove the endpoint setting, rebuild and republish. Removing the footer alone does not disable the public endpoint.
