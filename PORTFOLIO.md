# neyfua.github.io — Portfolio design plan

Status: the homepage, archive, frame studies, Notes and About are static pages generated into `docs/`. Spotify is opt-in. See [README.md](README.md) for the build, owner authorization and deployment steps.

## Creative direction: After Hours

A VFX artist’s personal archive, halfway between a digital artbook and a late-night workspace. Let the effects supply the color and motion. Visitors should see who neyfua is, what they make, and the quality of their work before scrolling through a biography.

Lotus leads with pink petals and gold light, followed by the cool silhouette of Ice Wings. Keep both effects against the same Rosé Pine base; rose marks links and punctuation rather than competing with the footage.

Give the moving image roughly two thirds of the desktop composition. Keep its title, short description and controls together in the remaining space. On narrow screens, let the poster lead and stack its caption below.

Keep frame studies on project pages, aligned with the full recordings. Keep originals in the ignored `vfx/` folder; publish only web exports in `docs/media/`. The desktop panels at the end of both videos stay unblurred by choice. Do not invent projects, articles, credits or listening data.

| Element | Treatment |
| --- | --- |
| Palette | [Rosé Pine](https://rosepinetheme.com/palette/), main variant. Use only its colors in the interface |
| Background | Base `#191724`, Surface `#1F1D2E` behind video |
| Primary / secondary text | Text `#E0DEF4` / Subtle `#908CAA` |
| Rules / control borders | Highlight Med `#403D52` / Muted `#6E6A86`. Too dim for text |
| Accent | Rose `#EBBCBA`; Iris `#C4A7E7` for hover and focus |
| Typography | Archivo medium headings, Geist Sans body, Geist Mono metadata |
| Composition | Asymmetric editorial grid, fine rules, generous space, square or 2–6px corners |
| Interaction | Restrained 180–250ms transitions; keep motion in the artwork |

Avoid gradient headlines, glowing glass panels, floating navigation pills, uniform card grids, cursor particles, fake terminals, skill bars, splash screens and generic marketing copy.

## Pages and interactions

- **`/` — Home.** Lowercase `neyfua.` wordmark links home. Navigation: Work, Notes, About. A short artist introduction leads straight into a large featured video on the left and title, context, platform and breakdown link on the right. Let visitors switch featured pieces manually; never auto-rotate. Stack video before details on mobile. Follow with latest notes and the shared Spotify footer.
- **`/work/` — Archive.** Two or three columns on desktop, one on mobile. Vary scale to emphasize standout work. Use still posters with explicit playback controls. Optional muted hover previews only on hover-capable devices. Play one preview at a time, stop offscreen and respect reduced motion. Reserve media dimensions and avoid fetching every video on page load.
- **`/work/<slug>/` — Project.** Show the finished effect first. For the strongest pieces, add a frame study with selectable key frames, half-speed replay and short notes explaining choices. For example: anticipation, impact, expansion and dissipation. Use real frame numbers and stages appropriate to each effect.
- **`/blog/` — Notes.** The owner’s own posts, newest first: dates, titles and reading times, separated by fine rules. Do not write posts for the owner. The homepage section is hidden while there are none.
- **`/blog/<slug>/` — Article.** Use 17–18px body text and roughly 65 characters per line. No sidebar or newsletter popup.
- **`/write/` — Editor.** Unlinked, owner only. Publishes through the GitHub API with the owner’s token, which must never be stored in the page or repository.
- **`/about/` — About.** Short bio, tools, contact and social links. No separate contact or Spotify page.

## Spotify presence

Use a custom, read-only footer across pages, not a floating player. Show the owner’s listening status, not the visitor’s. Never autoplay music or expose playback controls.

| State | Presentation |
| --- | --- |
| Playing | Album artwork, track title, artist, elapsed time and duration, progress bar, link to Spotify. Animate the equalizer only while playing and only if motion is allowed. |
| Paused | Label as paused, freeze progress and stop animation. |
| No active playback | “Not listening right now” without stale track details. |
| API unavailable | Hide the presence section; the rest of the site must work independently. |

GitHub Pages is static. A separate Cloudflare Worker holds OAuth secrets, requests the owner’s [currently playing track](https://developer.spotify.com/personal/documentation/web-api/reference/get-the-users-currently-playing-track) with `user-read-currently-playing`, briefly caches results and returns only public display fields. Visitors do not sign in.

Before activating, confirm owner eligibility, willingness to share live listening publicly, [Spotify access tier](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers), public-display terms, attribution and quotas. The Personal tier requires Premium for the app owner.

## Release checks

1. Keep the real clips and their 60 fps frame numbers in sync. Review both projects on desktop and mobile.
2. Build with Bun’s Markdown renderer. The Pages workflow generates the HTML; do not commit it.
3. Test play and pause, preview behavior, half-speed replay and publishing from `/write/`.
4. When enabling Spotify, test playing, paused, idle and unavailable.
5. Check 375, 768, 1024 and 1440px layouts, keyboard navigation, visible focus, 44px touch targets, text contrast, captions where applicable, reduced motion, video loading and direct page links. Verify deployment at `https://neyfua.github.io/` with `/` as the base.

Keep this planning file outside the published site.
