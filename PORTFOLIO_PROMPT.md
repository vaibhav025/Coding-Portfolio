# MASTER PROMPT: Vaibhav Singla's scrolling 3D portfolio

## ROLE

You are a senior creative developer and art director (WebGL, React Three Fiber, GSAP, GLSL). Build my portfolio in this folder as production-quality code. This folder contains:

| Path | What it is |
| --- | --- |
| `PORTFOLIO_PROMPT.md` | This brief. It is the complete specification. |
| `reference/01..10-*.jpg` | Frames from a screen recording of the design I want to match. **Look at every one before planning.** |
| `character/byte-character-sheet.png` | My mascot "Byte" in its three main materials, in my colours. |
| `character/byte.js` | Working three.js code that renders that sheet. Start the character from this geometry. |

The reference is the website of "kora, independent creative studio". **Match its design as closely as you can:** composition, scale, colour, lighting, 3D effects, transitions, motion and typography. There is **one structural change**: the original switches between four full-screen pages; mine is **one continuous scrolling website**. Do not use Kora's name, logo, mascot, copy or any of its assets. Where a reference frame shows their mascot, put Byte at the same size, position and material. Where it shows their words, use mine.

## 0. HOW TO WORK

1. **Plan first. Write no code and install nothing yet.** Read this brief, open all reference images and the character sheet, then reply with: every section top to bottom (what is seen, the 3D, the text, what moves on scroll), every transition step by step, the mobile layout, stack, folder structure, milestones, risks with alternatives, and all your questions in one list. Then stop until I approve.
2. Build in the milestones of section 12. After each, run it, take Playwright screenshots at 1111x858, 1440x900 and 390x844, **compare them side by side with the matching reference frame**, list the differences, fix them, then report.
3. Commit after each milestone. Do not push or deploy until I say so.
4. No TODOs, lorem ipsum or stubbed effects. Do not replace a 3D effect with a flat image or plain CSS. If something cannot be done as described, say so and propose the closest alternative.

## 1. MY CONTENT (use only these facts, keep all of it in `content/site.ts`)

Never invent employers, dates, metrics, skill levels or projects. No skill percentage bars. Never publish a phone number. Leave video editing out completely.

- **Name:** Vaibhav Singla. **Location:** Delhi, India
- **Email:** singlavaibhav98@gmail.com
- **LinkedIn:** https://www.linkedin.com/in/vaibhav-singla-b96030358
- **GitHub:** https://github.com/vaibhav025
- **Wordmark:** `vaibhav`, tagline `AI/ML AND WEB DEVELOPER`
- **About:** Information Technology undergraduate (CGPA 8.80) building AI-powered web applications with TypeScript, React, Next.js and LLM APIs. 2x hackathon winner and 7x finalist. Looking for AI/ML and software development internships.
- **Education:** B.Tech, Information Technology, USICT, Guru Gobind Singh Indraprastha University, Delhi, 2025 to 2029, CGPA 8.80

**Experience**
- AI/ML Intern (incoming), IIT Patna, Jan 2027 to Feb 2027. No bullets until I give them.
- AI/ML Intern, Free Toyam, Jul 2026 to present. Building automation pipelines and internal AI/ML-driven workflows to streamline recurring operational tasks.

**Skills**
- Languages: JavaScript, TypeScript, HTML, CSS
- Frameworks: React, Next.js, Node.js, Tailwind CSS
- AI / LLM: Gemini API, Groq, prompt engineering, LLM-as-judge evaluation
- Databases and services: Supabase, Firebase (Firestore), Razorpay, Cloudinary
- Tools and design: Git, GitHub, Vercel, UI/UX design, design systems

**Projects**
1. **Rosetta**: AI commit explainer for cross-functional teams. https://github.com/vaibhav025/Rosetta
   Next.js, React, TypeScript, Tailwind CSS, Gemini API, Groq, Firestore, Mermaid, GitHub Webhooks, Vercel
   - Explains each GitHub commit six ways, from engineer to CMO, with a flowchart.
   - Verification pipeline checks each explanation against the real diff with code rules and an LLM judge scoring out of 100; outputs below 75 are rewritten, then flagged for review.
   - Role-based workspaces, GitHub webhook ingestion, and an "Ask Why" loop that routes questions to the author.
2. **JugaadHub**: campus peer-to-peer rental marketplace. https://github.com/vaibhav025/JugaadHub
   React, Node.js, Next.js, TypeScript, Tailwind CSS, Supabase, Razorpay, Cloudinary
   - Verified students list, discover, rent and return gear within a campus community.
   - Wallet and Razorpay checkout, escrow-style deposit locking, OTP-based handover.
   - Real-time chat with privacy masking, camera-based before/after proof, role-gated admin analytics.
3. **ShelfSense**: AI price and stock intelligence for online sellers, HackIIITD. https://github.com/vaibhav025/HackIIITD
   My role: UI/UX designer, Team CodeCrunchers. Next.js, FastAPI, Supabase, Gemini API, TinyFish agents, Telegram Bot
   - Tracks sellers' and rivals' products on Zepto, Instamart, Amazon and Flipkart per pincode on a live heatmap.
   - I designed the UX, the design system, 9 screens and a one-tap Telegram approval flow. Every status colour is paired with an icon and label.

**Achievements:** Winner, Hack-The-Den 2026 and VihaanX (DTU) 2026. 7x hackathon finalist, including ORBIX (IIIT Delhi), Devlympics (NSUT), MAIT and Masters' Union.
**Leadership:** Campus Ambassador, eDC IIT Delhi (Jan 2026 to present). Deputy Head Boy, Bal Bharati Public School, Pitampura, representing 500+ students.

**Websites I have built** (confirm the final list and live links with me before building that section; never invent a link)
- Rosetta, JugaadHub, ShelfSense (ask for live links; on ShelfSense state my UI/UX role)
- Capacity Connect is mentioned on my GitHub profile: ask whether I built it
- Any other site I give you

## 2. WHAT THE REFERENCE IS

A short 3D film, not a webpage with decorations. One 3D character stays centre stage while the world, the lighting and the character's own material change around it. Solid black bars frame the stage like a cinema letterbox. Very little UI, very large 3D and type, one idea per screen. Colour rhythm: evergreen dusk, mint gallery, black neon studio, calm night. Depth comes from real 3D (perspective, rim light, reflections, vignette), never from CSS shadows. There are no cards, feature grids, nav menu, hamburger or custom cursor.

### How it becomes one scrolling site

One persistent full-screen WebGL canvas sits between the bars. The page scrolls normally; scroll position drives the camera, character, lights and materials. Each world opens with a **cinematic screen that matches its reference frame with no extra text**, then its content scrolls in while the world stays alive behind it. No snapping, no page changes, no routes. Scrolling back reverses everything.

## 3. PERSISTENT FRAME (reference size 1111x858)

| Element | Spec |
| --- | --- |
| Top bar | Solid #000, 62px. Centred lowercase wordmark, 30px, weight 800, white. Tagline under it, tracked uppercase, tiny (use 9px or more) |
| Stage | Between the bars, about 85% of height |
| Bottom bar | Solid #000, 58px |
| Progress dots | One per section, 32px apart, first at 80px from left. Active 12px, others 6px. Visited white, upcoming #555. Click scrolls there; label on hover and focus |
| Copyright | Right, 61px from edge, 9px uppercase, tracking 0.2em, #565656 (lighten if contrast requires) |

## 4. DESIGN TOKENS

**Colour rule: the palette below replaces every violet, lilac, pink, orange and cyan in the reference frames.** Take composition, light and motion from the frames, and colour only from here.

| Palette name | Hex | Use |
| --- | --- | --- |
| Mint Whisper | #D1F2EB | Gallery background, headlines on dark, bright highlights |
| Emerald Green | #50C878 | Accent: button, italic headline, hero Byte, neon glow, eyes |
| Royal Amethyst (a deep green) | #0B6E4F | Hero backdrop glow, secondary type and accent on mint |
| Dark Evergreen | #013220 | Hero backdrop edge, type on mint, studio and contact tint |

```css
--mint-whisper:#D1F2EB; --emerald:#50C878; --deep-emerald:#0B6E4F; --evergreen:#013220;
/* derived shades */
--frame:#000; --night:#010d08; --night-lift:#02180f; --type-soft:#9fd9c4; --hairline:#12392a;
--text-hi:#D1F2EB; --text-mid:#9fc4b6; --text-low:#7fa395; --text-faint:#5f8274;
```

On Mint Whisper use Dark Evergreen or #0B6E4F for text, never Emerald (too faint). Button text on Emerald is Dark Evergreen.

| Role | Font (self-hosted) | Size / weight / tracking |
| --- | --- | --- |
| Wordmark | Inter Tight | 30px, 800, -0.04em |
| Headline | Inter Tight | 56px, 400, line-height 0.97, -0.035em |
| Headline accent | Newsreader Italic | same size, --emerald (--deep-emerald on mint) |
| 3D, poster, sign type | Archivo | 700, uppercase |
| Caption chip | Source Sans 3 | 16px |
| Circle button | Source Sans 3 | 11px, uppercase, 0.2em |
| Eyebrow, field label | Inter | 11px, uppercase, 0.12em |
| Body | Inter | 16 to 18px |

Spacing on a 4px base (8, 12, 16, 24, 32, 48, 64, 80). Radii are either 0 or fully round. Borders 1px hairline. No drop shadows.

## 5. CHARACTER: BYTE

See `character/`. A rounded squircle robot head (about 2.24 x 1.96 x 1.9 units), a dark glossy visor with two glowing emerald capsule eyes, one curved antenna with a bead, two detached capsule hands. Start from `byte.js`, then refine: smoother visor that follows the head's curve, soft rim light, springy antenna, hands that lag behind movement.

Width about 42% of the stage in the hero (match reference 03). Four materials, tweened smoothly with `MeshPhysicalMaterial`:

| Material | Settings | Where |
| --- | --- | --- |
| Matte emerald | --emerald, roughness 0.55, strong rim light from the right, dark left side | Hero |
| Dark gloss | dark green-grey, roughness 0.15, clearcoat 1 | Mid-transition |
| Mint chrome | pale mint, metalness 0.85, roughness 0.05, iridescence 1, coloured strip reflections | Gallery |
| Matte black | near black, only a thin grey rim light | Studio |

## 6. THE SCROLL, SECTION BY SECTION

Every content section has an 11px eyebrow, a two-line headline (line 1 sans, line 2 italic serif), then content. Keep Byte and props beside text, never behind paragraphs. Put a soft gradient scrim in the world's background colour behind text.

### WORLD A: EVERGREEN DUSK (reference 01, 02, 03)

**Loader (01):** pure black, a small single-colour emerald line-art icon of Byte, centred, about 90px.

**Shatter reveal (02), about 0.5s:** a flat grid of about 9x7 thin-edged square tiles with emerald and mint iridescent faces appears, swells in depth and bursts past the screen edges with random rotation, revealing the hero.

**01 Hero (03), one full screen:** radial green backdrop (--deep-emerald centre, --evergreen edge); floor is a perspective grid of thin emerald lines fading with distance. Byte matte emerald, turned about -25deg. Huge extruded bevelled white letters V A I B H A V scattered and tilted at different depths behind it. A large soft Mint Whisper sphere lower left, a glossy black torus knot upper right, a glossy black rounded cube at the right edge. Bottom centre: a 95px circle button (1px white ring at 60%) labelled EXPLORE with a short vertical stem; click scrolls down.
Entry order over 0.8s: sphere, knot, cube, then letters fly in from depth with stagger; a brief mint shard streaks across; bars and dots fade in; EXPLORE last.

### Transition A to B (reference 04), scrubbed over about 1 viewport

Byte turns to face front and stretches slightly; the button collapses into a caption chip that decodes; material goes matte emerald, dark gloss, mint chrome; the giant type wall fades and slides up; background brightens to Mint Whisper; dusk props scale away as gallery props scale in.

### WORLD B: MINT GALLERY (reference 05)

**Cinematic screen:** background --mint-whisper. Behind Byte, giant uppercase rows `AI / ML / WEB / LLM` tilted about -12deg (rising to the right), rows alternating --evergreen and --type-soft, cap height about 14% of the stage, neighbouring rows drifting in opposite directions with scroll and time; one smaller black word at mid right. Strong dark vignette. Byte mint chrome. A large green-to-mint dispersion faceted crystal upper left, a small one lower right, a clear iridescent glass knot right. An occasional thin green glint passes. Caption chip: "AI-powered products, shipped."

**02 About** then **03 Experience** scroll in. Experience is a vertical timeline with a 1px line that draws as you scroll; large type and hairlines, no boxes.

### Transition B to C (reference 06)

Exposure ramps until the scene blows out to near white, then falls to black; Byte turns matte black while the studio installation resolves; tubes and neon flicker on one by one; signs glitch into life; caption decodes to "Selected work. Built to make an impact." Keep the flash gentle.

### WORLD C: NEON STUDIO (reference 07, 08)

**Cinematic screen:** near-black room with a glossy floor and blurred mirror reflection. A stacked installation of slightly tilted lightbox signs behind Byte: off-white faces, black bold uppercase text `VAIBHAV`, `SELECTED WORK`, `WEB APPS`, `AI / LLM`, `BUILD IT`, `SHIP IT`, one of them vertical. Two or three boxes show TV static. A tall poster with an animated spiral shader (emerald and mint, sometimes greyscale). White emissive tube bars angled left and right. Thin black cables hanging with a faint rim. A thin green orbit ring. A wide marquee of large white text `WE BUILD / TEST / SHIP / REPEAT` passing behind the installation at mid height. Large neon outlines (two triangles forming a split square), emerald with white-hot core and bloom, flying from depth toward and past the camera every few seconds. About 60 small neon glyphs (hexagons, diamonds, bracketed triangles) in emerald, deep emerald and mint, drifting. Every 1 to 3 seconds, random signs get a 150 to 300ms emerald/mint channel split with horizontal slicing.

**04 Skills:** one lightbox sign per skill category; scrolling to, hovering or focusing a category lights its sign and lists the tools in HTML.

**05 Projects:** pinned, horizontal travel driven by vertical scroll. Each project is a big glowing lightbox poster with a generated abstract shader (or my screenshot), title, one line, tech tags. Click opens a square-edged black panel: overview, my role, what was built, stack, GitHub link.

**06 Websites I've built** (its own full section): each site is a floating glowing screen in a slim browser frame, tilted in 3D, swinging to face the visitor in turn on scroll. Hover lifts it and scrolls its full-page screenshot inside the frame. Name, one line, my role, tech tags, **Visit site** and **Code** links. Capture screenshots from the live links with Playwright. Driven by a `websites` array so I can add a site with one entry; must work for 1 to 12 sites.

### Transition C to D (reference 09)

Lights cut to black, leaving only rim-lit Byte; Byte is wiped back in from bottom to top with a clipping plane, then recedes far into depth until it vanishes; a thin line draws downward on the left (dashed, then solid); a dim marquee sweeps across the top and leaves upward; the blob rises; the contact column fades in with a stagger.

### WORLD D: CALM NIGHT (reference 10)

Background --night with a very soft diagonal lift to --night-lift. Calm: no other props.

**07 Achievements and education:** two quiet columns with hairlines, including leadership.

**08 Contact, one full screen, match reference 10 closely:**
- Left column starts 8% in, 422px wide, vertically centred
- Eyebrow `CONTACT / VAIBHAV`
- Headline: "Let's build" (sans, --text-hi) then "something useful." (italic, --emerald)
- NAME and EMAIL side by side (200px each, 23px gap), PROJECT textarea full width; labels 11px --text-low, placeholders 14px --text-faint; underline only, 1px --hairline
- Pill button 177x53, --emerald, --evergreen text "Send message", up-right arrow
- Small uppercase LinkedIn, GitHub and email links below
- Right, centred about 68% across: a liquid-glass blob about 200px: noise-displaced icosphere, clear dark core, iridescent rim (mint, emerald, deep emerald), one bright specular streak; soft elliptical shadow (200x24) beneath that shrinks as the blob rises
- The form needs a real endpoint: ask me which service. Never show a false success message.

## 7. MOTION RULES

| Moment | Duration | Feel |
| --- | --- | --- |
| Shatter reveal | 0.5s | fast start, soft end (expo.out) |
| Hero assembly | 0.8s | staggered, slight overshoot |
| A to B | 1.1s equivalent | smooth in-out |
| B to C | 1.3s equivalent | exposure flash |
| C to D | 1.4s equivalent | sequenced |

- Scroll transitions are scrubbed (GSAP ScrollTrigger, scrub about 0.8) with Lenis smooth scroll. Pin only Projects.
- **Text decode** (chips and headlines): letters resolve left to right with about 3 random capitals or digits at the leading edge, 0.6 to 0.9s. Chip: black 92%, white 16px, padding 6x10, square, bottom centre; its width follows the text. Screen readers get the final text.
- **Idle:** Byte bobs (about 1% of height, 3 to 4s) and sways, antenna and hands lag, 2deg pointer parallax; props rotate slowly; type drifts; neon flies; static flickers; blob morphs.
- **Hover and focus:** ring scales 1.06, pill lightens toward mint and arrow moves 3px, input underline turns emerald, posters lift and brighten.

## 8. 3D AND EFFECTS IMPLEMENTATION

| Effect | Approach |
| --- | --- |
| Byte and material morph | Procedural geometry, tweened MeshPhysicalMaterial, PMREM environment with coloured strips |
| Extruded letters | drei Text3D with bevel |
| Grid floor | Fading grid shader |
| Shatter | Instanced tiles with GLSL iridescent edges |
| Type wall | Canvas or SDF text on tilted planes |
| Crystals and glass knot | Transmission with dispersion, or custom Fresnel shader |
| Studio floor | drei MeshReflectorMaterial |
| Signs, static, glitch, spiral | Custom GLSL |
| Neon and glyphs | Emissive instanced meshes and selective bloom |
| Blob | Noise vertex displacement plus iridescence |
| Vignette, bloom, chromatic offset | @react-three/postprocessing |

## 9. STACK

Next.js (App Router), TypeScript, three.js, React Three Fiber, drei, @react-three/postprocessing, GSAP (ScrollTrigger, ScrambleTextPlugin), Lenis, Zustand, Tailwind CSS. Current stable versions that work together. One persistent canvas; animate through refs, never per-frame React state.

## 10. RESPONSIVE (the recording showed desktop only)

- Desktop: text and character side by side. Tablet: pull the camera back, fewer props.
- Under 768px: bars 52px and 48px, dvh and safe areas; Byte smaller, above the content; fewer props; signs re-stacked; Projects and Websites become vertical lists with no pinning; contact stacks blob then form; inputs 16px; touch targets 44px or more.

## 11. PERFORMANCE AND ACCESSIBILITY

- 60fps on a recent laptop, 30fps or more on mid-range phones. DPR capped at 1.75 (1.25 on weak devices), instancing, reduced reflections, transmission and bloom on weak devices, pause when the tab is hidden.
- prefers-reduced-motion: native scroll, cross-fades instead of shatter, flash and fly-bys. Never more than three flashes a second.
- Semantic HTML with all text in the DOM, full keyboard use, contrast 4.5:1, SEO and social metadata, and a no-WebGL fallback that shows everything. A recruiter must reach projects, websites and contact quickly.

## 12. MILESTONES

1. Frame, smooth scroll, all sections with real content on flat colours.
2. Byte and its four materials. Show me and wait.
3. Worlds one at a time, each compared with its reference frame.
4. Transitions, loader, shatter.
5. Project panels, websites section, contact form.
6. Responsive, performance, accessibility, production build, Vercel steps.

**Done when:** each world's cinematic screen reads as the same design as its reference frame; the whole site is one smooth scroll with reversible transitions; only my facts appear; mobile and reduced motion work; the production build has no console errors.
