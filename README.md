# Vaibhav Singla, portfolio

One scrolling page over a persistent WebGL stage. Built with Next.js, TypeScript, three.js, React Three Fiber, GSAP and Lenis.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start   # as on Cloudflare, with the contact API
```

## Change the content

Everything on the page comes from `content/site.ts`.

To add a client website (team projects go in `projects` instead):

1. Capture its screenshot: `node scripts/capture-site.mjs https://example.com example`
2. Add an entry to `allWebsites` with `image: "/sites/example.jpg"`. Leave `url` out if there is no permanent live link.

To add a project to the Projects chapter:

1. Add an entry to `projects`, with its screenshot as `image`. The counter, the name rail and the ring of tiles follow the list.
2. In `three/faces.ts`, add a glyph and a small interface under the same `id`; in `three/tiles.ts`, add its ornament.

After changing facts, refresh the résumé: `node scripts/make-resume.mjs`. To use your own PDF, replace `public/Vaibhav-Singla-Resume.pdf`.

## How the page starts

The page opens on a black screen where Byte draws himself (`components/Intro.tsx`) while the 3D world loads. Then the screen breaks into tiles (`three/shatter.ts`) and the hero builds itself. "Skip intro" or Escape goes straight to the page. If loading takes more than nine seconds the intro ends by itself.

Behind it is a picture of the hero (`assets/hero-*.avif`), which stands in until the 3D world is ready. There is no intro for links to a section, or for visitors who ask for reduced motion: there the 3D world loads at the first move, touch, scroll or key, or four seconds after loading. Devices without a graphics chip keep the light page. After changing the hero, take the pictures again with the site running: `node scripts/poster.mjs`.

## Projects

A project is one entry in `projects` in `content/site.ts`. On a computer the page scrolls through them; on a phone they lie side by side, to swipe or step through with the arrows, so the page stays the same length however many there are. A new project works at once with a general icon and its four points on the tile. Its own icon, diagram and ornament can be added in `three/faces.ts` and `three/tiles.ts`.

## What Byte knows

`knowledge/` holds the facts for the Ask Byte assistant, which is being built on the `ask-byte` branch. One topic per file, one fact per place. Where a fact is missing, write a line starting with `TODO: `; those lines are never used in answers. After a change run `npm run knowledge`: it checks the headings, refuses phone numbers and keys, and lists the open TODOs.

## Contact form

The form sends through [Resend](https://resend.com). Create a free account with the email address that should receive messages, make an API key, and set `RESEND_API_KEY` as shown under Hosting. Without a key the form says the message was not sent and offers an email link.

## Hosting on Cloudflare

`npm run build` writes the whole site as static files to `out/`. Cloudflare serves those, and a small Worker (`worker/`) answers `/api/*`. The settings are in `wrangler.jsonc`.

```bash
npx wrangler login                        # once
npm run deploy                            # build and publish
npx wrangler secret put RESEND_API_KEY    # once, turns the contact form on
npx wrangler rollback                     # go back to the version before
```

The site's address is `url` in `content/site.ts`; change it if the site moves.

## Where things are

| Path | Contents |
| --- | --- |
| `content/site.ts` | All facts and copy |
| `components/` | Page sections, frame, form |
| `three/` | The stage: Byte, the four worlds, shaders, transitions |
| `three/work.ts` | The Projects chapter: where Byte points, with `pointer.ts` (arm and hand), `tiles.ts`, `faces.ts` and `tunnel.ts` |
| `lib/stage.ts` | Scroll position turned into animation progress |
| `lib/work.ts` | The Projects chapter's steps, taps and soft snapping |
| `worker/` | The API behind the site: the contact form |
| `scripts/` | Screenshots, behaviour checks, résumé, site capture |

`node scripts/check.mjs` tests a running site: keyboard use, links, form, the contact shape, fallbacks and frame rate. `node scripts/check-work.mjs` tests the Projects chapter: all eight reaches, taps, rushed scrolling, phone and fallbacks.
