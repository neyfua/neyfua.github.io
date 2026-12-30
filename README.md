# neyfua.github.io

Portfolio: https://neyfua.github.io/ · [Public repository](https://github.com/neyfua/neyfua.github.io)

This is a [GitHub Pages user site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Keep the repository public and named `neyfua.github.io` under `neyfua` for free hosting at the root URL. GitHub provides HTTPS. Leave **Custom domain** empty; no domain purchase, DNS changes, or `CNAME` file are needed.

## Build and preview

Edit `home.html`, work details in `works/`, or frame studies and shared templates in `build.js`. Posts are Markdown files in `notes/`. Keep browser scripts, styles, fonts and selected media in `docs/`. The `index.html` files are generated and ignored by Git. Raw recordings in `vfx/` are local only.

```sh
bun build.js
bun test spotify/worker.test.js
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Use Bun 1.5 or newer. No dependency install is needed for the site. Open http://127.0.0.1:8000/ rather than a `file:` URL because links start at the site root. See [PORTFOLIO.md](PORTFOLIO.md) for the visual direction and release checks.

The header shows an estimated visitor count from [Hits Counter](https://hitscounter.dev/). On the first public visit, the site saves a `portfolio-visited` flag in local storage and requests one increment. Return visits and `/write/` read the total without incrementing it. Local previews are excluded. Other browsers, devices and cleared site data count separately. The service sees the site root and visitor IP, not a visitor identifier, cookies or a referrer. The counter is public and can be inflated. A blocked first request can leave a visit uncounted.

Each blog post has its own visitor count keyed by its public URL. Only opening the article counts a visit. The homepage and Blogs list read the totals without incrementing them.

## Add or edit featured work

Unlock `/write/work/` with the same repository token as the blog editor. Either unlock enables the plus (add) and pencil (edit) shortcuts in this browser. The shortcuts are not access controls; GitHub checks write permission.

On Home, use the pencil beside a featured title to edit its details. Unlock, change the fields and choose **Save changes**. The URL, video, cover, frame study and display order stay the same.

Enter the title, description and platform, select a cover and a playable MP4 or WebM up to 50 MiB, and optionally include a breakdown and inspiration credit. Each new piece appears last on Home and Work, with its own detail page. Pull before editing locally; metadata lives in `works/` and media in `docs/media/`.

## Write a post

Open https://neyfua.github.io/write/ directly the first time on each trusted browser. A successful unlock saves only a `portfolio-editor` flag so the plus appears beside **Blogs** on future visits. Clear the flag to hide it. Anyone can open the page or reveal the shortcut; only GitHub write access allows publishing.

1. First time only: [create a GitHub token](https://github.com/settings/personal-access-tokens/new?name=neyfua.github.io%20notes&contents=write). Choose **Only select repositories → neyfua.github.io** and keep **Contents: Read and write** as the only added permission. Store the token in your password manager. The page keeps it in memory only, so unlock again after a reload.
2. Open the editor in its own tab with JavaScript enabled. Fill in the title, description and Markdown text, add pictures, and press **Publish**. Raw HTML displays as text. Use the picture picker for locally hosted images; external blog image hosts are blocked. This commits `notes/<title>.md` and the pictures in `docs/media/notes/` to `main`.
   Wait for **Published** before opening the link. The editor checks that both the article and its entry on Blogs are live. If it cannot confirm within two minutes, check the [Pages workflow](https://github.com/neyfua/neyfua.github.io/actions/workflows/pages.yml) instead of resubmitting the saved post.
3. To edit, open the post and click the pencil beside its title. Unlock, edit the Markdown or add pictures, then choose **Save changes**. The URL and publication date stay the same.
4. To delete a blog post or featured work, open its pencil, unlock, choose **Delete blog post** or **Delete featured work**, and confirm the title. Deployment removes the page and listings. Media files remain public at their direct URLs, and Git retains the history.
5. Run `git pull` before working locally again.

If the token leaks, revoke it in [GitHub settings](https://github.com/settings/personal-access-tokens).

## Publish updates

1. Commit the sources and push to `main`. Never commit secrets.
2. `.github/workflows/pages.yml` builds and deploys the site. In **Settings → Pages**, the source must be **GitHub Actions**.
3. Check the **Actions** tab, then open https://neyfua.github.io/ and verify the changes and links.

## Optional Spotify presence

The site makes no Spotify requests by default. Connecting exposes **your current or paused song publicly**, not just to visitors on this domain. Check [eligibility](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) and [display policy](https://developer.spotify.com/personal/documentation/policy) before enabling it. The Personal tier requires Spotify Premium for the owner. Visitors never sign in.

1. Create a Web API app in the [Spotify Dashboard](https://developer.spotify.com/dashboard). In `spotify/`, run `npx wrangler@4 login` and `npx wrangler@4 deploy` to create the Worker and its single Durable Object. Record the HTTPS `workers.dev` origin. Register that exact origin plus `/callback` as the app redirect URI.
2. Still in `spotify/`, run `npx wrangler@4 secret put SPOTIFY_CLIENT_ID`, `npx wrangler@4 secret put SPOTIFY_CLIENT_SECRET` and `npx wrangler@4 secret put OWNER_KEY`. Enter each value at the prompt. Use a unique password-manager-generated owner key of at least 32 random characters. Never put these values in HTML, URLs or the repository.
3. Visit the Worker’s `/connect` page over HTTPS, enter the owner key and authorize `user-read-currently-playing`. Check `/now` while playing, pausing and stopping a song. It returns display metadata or an idle state, not tokens or playback controls. Visible widgets share one Spotify check per second. The Worker answers waiting browsers when playback changes or after 20 seconds to resync. Spotify latency and rate limits can delay updates. If authorization fails or expires, reconnect via `/connect`.
4. Set the repository variable `PUBLIC_SPOTIFY_ENDPOINT` (**Settings → Secrets and variables → Actions → Variables**) to the Worker’s full public HTTPS `/now` URL, then rerun the Pages workflow. For local previews, put it in an ignored `.env` file. Only this public URL goes into the generated HTML.

Cloudflare limits owner pages to 10 requests and playback to 120 requests per minute per IP at each location. If you receive a 429 response, wait a minute before retrying. The limits are approximate and do not make `/now` private.

The Worker stores the owner’s OAuth tokens and temporary login state. It keeps no listening history. The header widget requests status from Cloudflare and cover art from Spotify’s CDN. To disable sharing, use **Disconnect and delete tokens** on `/connect`, [revoke Spotify access](https://www.spotify.com/account/apps/), remove the endpoint setting, rebuild and republish. Removing the widget alone does not disable the public endpoint.
