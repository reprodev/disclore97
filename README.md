<p align="center">
  <img src="docs/disclore-97-logo.svg" alt="DiscLore '97: 1997 Multimedia Reference &amp; Study Disc" width="760" />
</p>

<p align="center">
  <a href="https://disclore97.reprodev.com"><img src="https://img.shields.io/badge/Live_Demo-disclore97.reprodev.com-0B2E59?style=flat-square" alt="Live Demo" /></a>
  <a href="#how-it-was-built"><img src="https://img.shields.io/badge/Built_with-Kiro_Specs_%26_Hooks-7A1C24?style=flat-square" alt="Built with Kiro" /></a>
  <a href="#getting-started"><img src="https://img.shields.io/badge/Runtime-React_%2B_TypeScript-000080?style=flat-square" alt="React + TypeScript" /></a>
  <a href="#deploying-to-cloudflare-pages"><img src="https://img.shields.io/badge/Hosted_on-Cloudflare_Pages-C89B3C?style=flat-square&amp;labelColor=1F1B16" alt="Cloudflare Pages" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-808080?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#try-it-in-30-seconds">Try It in 30 Seconds</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-was-built">How It Was Built (Kiro)</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Run Locally</a>
</p>

# DiscLore '97

> **Live demo:** [https://disclore97.reprodev.com](https://disclore97.reprodev.com) · **Source:** [github.com/reprodev/disclore97](https://github.com/reprodev/disclore97)
>
> **Kiroween 2026:** [Demo video](https://youtu.be/47q4NwL9X10) · [Devpost submission](https://devpost.com/software/disclore97)

**DiscLore '97** resurrects the look and focus of 1990s CD-ROM multimedia encyclopedias for building your own distraction-free study library. You burn custom CD-ROMs that hold only what you want to learn: a Wikipedia topic, a GitHub repository, a web page, or your own Markdown notes. The result is a shelf of discs that is yours, on your machine.

Studying a subject on the web usually means a dozen tabs, sidebars, pop-ups, and autoplaying video, and nothing you can take with you when you close them. A DiscLore disc holds one subject and nothing else: short articles with Quick Facts and a chronology, an illustrated diagram, flashcards, a guided tour that can read itself aloud, and KeepMaze, a trivia dungeon that quizzes you on what you just read. Discs are compiled in the browser, checked by the same validator as the built-in ones, kept on your machine, and portable as a single `.json` disc image. The shell speaks 12 languages (Arabic right to left), Wikipedia discs can be burned in 14, and the app installs and keeps working offline.

The 4 built-in discs and the 11 [Language Starter Packs](#language-starter-packs) are optional examples to show what a disc can be. Untick **Demo Discs** on the Home shelf to hide the built-in discs and leave only your own. A Starter Pack is never added unless you mount one, and you can eject it like any burned disc.

### Try It in 30 Seconds

Use a desktop browser window of 1280 x 720 or larger. Sound starts after your first click, and the **Sound** button in the taskbar mutes everything.

| Step | Action | Direct Jump |
| --- | --- | --- |
| **1. Burn a Wikipedia topic** | On Home, type `Lighthouse` into **Pinpointer** and pick **Burn CD-R for "Lighthouse" (Wikipedia)...** to compile a full disc with its own diagram, trivia, and dungeon. | [`?topic=Lighthouse`](https://disclore97.reprodev.com/?topic=Lighthouse) |
| **1b. Burn a disc with a video clip** | Burn `Plan 9 from Outer Space` the same way, or press its starter chip. The public-domain 1959 film is embedded in the Wikipedia article as a Wikimedia Commons `.webm` clip, so the disc gets a video in its Multimedia Reel. Open **Gallery** and pick the frame marked **Video** to play it in the Picture Viewer. | [`?topic=Plan 9 from Outer Space`](https://disclore97.reprodev.com/?topic=Plan%209%20from%20Outer%20Space) |
| **1c. Burn a disc with audio clips** | Burn `Common loon`. Its Wikipedia article carries the bird's calls as Wikimedia Commons sound files, so the disc gets two audio clips (the `.mp3` before the `.ogg`, since Safari cannot play Ogg). Open **Gallery** and pick a frame marked **AUDIO**. The Ambience fades out while a clip plays. | [`?topic=Common loon`](https://disclore97.reprodev.com/?topic=Common%20loon) |
| **2. Play KeepMaze** | Press **KeepMaze** in the toolbar, click **Start**, and pick an exit. Answer illuminated **Q** questions (`A`–`D`) as rooms shift from gate to passage, library, tower, and hall. | [`?disc=castles&view=keepmaze`](https://disclore97.reprodev.com/?disc=castles&view=keepmaze) |
| **3. Tour or Flashcards** | Press **Tour → Play Show** for stop-by-stop narration, or **Flashcards** and flip cards with `Space`. | [`Tour`](https://disclore97.reprodev.com/?disc=castles&view=tour) · [`Flashcards`](https://disclore97.reprodev.com/?disc=halloween&view=flashcards) |
| **4. Switch Editions** | Open **Start > Settings** to switch between **Classic '97**, **Haunted Edition**, and **Christmas Edition**. Colours, artwork, lettering, and chimes all change. Tick **Dark Mode** in the same flyout to darken any edition. | *Taskbar → Start* |
| **5. Take the Daily Challenge** | Open a challenge link to start today's seeded KeepMaze run at once. Win it, then press **Copy Challenge Link** on the certificate to dare a friend. | [`?disc=castles&view=keepmaze&daily=1`](https://disclore97.reprodev.com/?disc=castles&view=keepmaze&daily=1) |
| **6. Explore the Start menu** | Press **Start**. **Discs**, **Study Tools**, and **Settings** fly out to the right, as in Windows 95 (to the left in Arabic). Open **Settings > Display Properties...** and press **Test Starfield** for the 3D screensaver; any key brings you back. | *Taskbar → Start* |
| **7. Install and share** | Use **Start > Install DiscLore '97** when your browser offers an install, or press **Share** in a disc window to copy a link or post it to X, LinkedIn, or Bluesky. A topic link can carry its Wikipedia language. | [`?topic=Phare&lang=fr`](https://disclore97.reprodev.com/?topic=Phare&lang=fr) |

The live site needs no account or key. It also works on a phone: the layout stacks, and the Picture Viewer's buttons grow to 40px touch targets (checked at 390 x 844 in English and Arabic).

## Screenshots

Captured at 1280 x 720 from the production build (`npm run build` then `vite preview`) in headless Microsoft Edge. The three Home shots use Showcase Mode (`?demo=1&open=assistant`, plus `&theme=haunted` or `&theme=christmas`), so they show seeded study progress, two burned CD-Rs, the Disc Assistant, and the DEMO strip in the taskbar.

| | |
| --- | --- |
| ![The 1990s CD-ROM encyclopedia style Home window in Classic '97: the DISCLORE 97 masthead with the Study Mastery strip, the Expansion Packs shelf with progress badges and KeepMaze Cleared stamps, Quick Jump Modes, Utilities, and the Disc Assistant, a pixel CD-ROM buddy in a mortarboard cap, saying welcome back](docs/screenshots/home-disclore-97.png) | ![A burned Apollo 11 disc: the article with its pinned title and tool row, the MediaReel picture frame, and Quick Facts](docs/screenshots/article-and-viewer.png) |
| **Home.** The masthead with Study Mastery, the disc shelf with read badges and KeepMaze Cleared stamps, and the mortarboard CD-ROM buddy offering Continue Studying. | **Article and MediaReel.** A disc burned from the Wikipedia topic "Apollo 11", with its pinned header, picture reel, and Quick Facts. |
| ![KeepMaze: the gate room under a night sky, the mini-map, the torch rack and P medallion, and an illuminated Q question with A to D answer strips](docs/screenshots/keepmaze-disclore-97.png) | ![The Haunted Edition of the Home window: midnight indigo chrome, an amber crescent moon over a haunted keep, bat and lantern watermarks, and the Disc Assistant as a glowing pixel ghost in a mortarboard cap](docs/screenshots/haunted-edition.png) |
| **KeepMaze.** The gate room under a starry sky, the mini-map, the torch rack and "P" medallion, and an open "Q" question. | **Haunted Edition.** The same Home window in the Kiroween edition, with the mortarboard ghost. |
| ![The Christmas Edition of the Home window: evergreen chrome, a snowy village in the masthead emblem, star, snowflake, tree, and candle watermarks, and the Disc Assistant as a pixel elf in a mortarboard cap with a holly sprig](docs/screenshots/christmas-edition.png) | |
| **Christmas Edition.** The Home window in evergreen and candle gold, with the mortarboard elf. | |

The article screenshot shows text from the English Wikipedia article [Apollo 11](https://en.wikipedia.org/wiki/Apollo_11), available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so that one image is shared under the same license. Its picture is [*A Man on the Moon*](https://commons.wikimedia.org/wiki/File:A_Man_on_the_Moon,_AS11-40-5903_(cropped).jpg) by Neil A. Armstrong (NASA), in the public domain. The other four screenshots show only this project's original content, including the two burned demo discs, which are compiled from original notes.

## Features

### Read and study

- **A 1997 CD-ROM encyclopedia.** Windows 95 chrome, four original built-in discs, and any number of discs you burn yourself.
- **A window that holds still.** The title bar, menus, toolbar, and article header stay in view. Only the contents sidebar and the article body scroll.
- **Pinpointer search.** Searches every mounted disc, and its last row always offers **Burn CD-R for "<query>" (Wikipedia)...**, so a search never ends in a dead end.
- **Articles.** Quick Facts, a Chronology strip, See Also, inline cross-links between articles, **Find in Article** (`Ctrl+F`), Bookmarks, and a check mark on every article you have read.
- **Interactive diagrams.** Numbered hotspots with hover previews and a Callout Key. Burned discs get an illustrated scene that matches the source: an atlas plate for a topic, a 1997 browser for a web page, a CRT workstation for GitHub, and an open folio for Markdown.
- **Explore History.** A **Timeline** view gathers every dated event on the disc into century columns.
- **Dictionary** (`Ctrl+D`). Finds a word across every mounted disc, and **Look Up** adds a short definition when you are online.
- **Pictures, video, and sound.** A MediaReel frame in each article, a pop-out Picture Viewer with a slideshow, and a Gallery contact sheet. A disc burned from Wikipedia or a web page can also carry up to 3 `.webm` or `.mp4` video clips (with their posters) and 2 `.mp3`, `.wav`, or `.ogg` audio clips, marked **VIDEO** and **AUDIO**. They play in Win95-framed players only when you start them, follow the **Sound** button, and pause the slideshow. Try `Plan 9 from Outer Space` (the whole 1959 film) or `Common loon` (its calls).
- **Read Aloud.** Web Speech narration, one highlighted paragraph at a time, at 1x or 1.2x. A disc burned in another language is read with a voice for that language.
- **Take a Tour.** One stop per article, and **Play Show** narrates each stop and moves on by itself.
- **Flashcards.** A deck built from the disc's trivia and Quick Facts, with Got It and Need Review. Trivia and card passages quote a whole sentence, never a phrase cut off mid-thought. Chinese, Japanese, and Korean characters count double, so a passage in those scripts takes the same room on the card as an English one.
- **Research Notebook.** Per-disc notes with **+ Note** and **+ Quote**, export to `.txt` or `.md`, printing, a desktop icon, and share links that carry the notes.
- **Cite / Print Preview.** Copy a citation or print just the citation sheet.
- **Jewel-Case Booklet.** A second tab in Cite / Print Preview prints a CD booklet for the disc: a front cover with its edition and language badges, and a back tray with the tracklist of articles, Quick Facts, the KeepMaze Personal Best, and today's Daily Challenge result.
- **Study Mastery and Continue Studying.** A strip on Home counts articles read, flashcards mastered, and KeepMaze victories across every disc, and **Continue Studying** reopens the last article. Each disc card on the shelf carries an "X/Y read" badge and a **KeepMaze Cleared** stamp once its maze is won.
- **Study Progress backup.** **Start > Study Tools > Export Study Progress (.json)...** saves every progress key (read articles, bookmarks, mastered cards, victories, Daily Challenge results, wallpaper, and language) to one file. **Import Study Progress (.json)...** restores it after a strict schema check, and a bad file changes nothing.

### KeepMaze

- **A 1990s trivia-castle style dungeon.** A panoramic room stage over a console with the mini-map, torch rack, Score Medallion, and an illuminated **Q** card with A to D answers.
- **Five room scenes.** Gate, passage, library, tower, and hall, each with its own walls, floor, and furniture. At 1280 x 720 a full question fits with no scrolling.
- **Readable questions.** A question quotes a whole sentence from the article (split on Latin, CJK, Arabic, and Devanagari full stops), and long prompts and answers wrap inside the card in every language.
- **Scoring.** Streak bonuses, three torches, a Scholar Rank on the Victory Certificate, and a Personal Best per disc. A wrong answer never locks you out.
- **Always solvable.** Every dungeon is checked by breadth-first search, so the throne room can always be reached and no room is cut off.
- **Daily Challenge.** Tick **Daily Challenge** on the Welcome card for a run seeded by today's date: everyone playing that disc today gets the same questions in the same order. The run is timed, stamped on the certificate, and the day's best is kept.
- **Challenge Link.** `?disc=<id>&view=keepmaze&daily=1` opens straight into today's Daily Challenge. The daily certificate's **Copy Challenge Link** button copies that address, and shows it for copying by hand when the clipboard is not available. Under it, **Share...**, **Share on X**, **Share on LinkedIn**, and **Share on Bluesky** post the link with your score in the text.

### The desktop

- **1990s CD-ROM encyclopedia style Home.** A parchment masthead with engraved watermarks, the disc shelf, Quick Jump Modes, and Utilities.
- **A clean desktop and Display Properties.** The desktop holds only Burn CD-R, Dictionary, ReadMe.txt, pinned notes, and a Recycle Bin, with a right-click menu and a tray clock. **Display Properties / Change Wallpaper...** offers 6 wallpapers: Edition Default, Classic Teal, Midnight Slate, 1997 Crosshatch Tile, Parchment Desk, and Blueprint Grid.
- **12-language shell.** **Start > Settings > Language...** switches every menu, dialog, and label between English, French, German, Spanish, Italian, Portuguese, Dutch, Polish, Japanese, Korean, Chinese, and Arabic, which runs right to left. A disc keeps its own language and direction inside any shell.
- **14-language Wikipedia burns.** The Burn dialog's **Wikipedia Language** list adds Swedish and Turkish to the 12. The compiler writes the generated wording (filler articles, trivia, room names, the diagram title) in the disc's language, while the disc's structure stays the same in every language.
- **Multilingual starters.** In a non-English shell, the Burn dialog's starter chips are Wikipedia topics in that language, and **Language Starter Packs** mounts a short offline study disc in any of the 11 non-English shell languages. See [Language Starter Packs](#language-starter-packs).
- **Disc Buddy, the 1997 Disc Assistant.** A 56 x 56 vector mascot in crisp 256-colour style, drawn in token colours: a smiling CD-ROM with a magnifying glass in Classic '97, a shaded ghost with a glowing lantern in Haunted Edition, and the CD-ROM in a striped scarf with a candy cane in Christmas Edition. All three wear a graduation mortarboard whose gold tassel sways, blink now and then (both stop under reduced motion), and sit above a **Disc Buddy · '97** nameplate in the shell language. On Home he sits inside the Home window under Did You Know, so he covers nothing. In a disc window he floats in the corner, and on a phone he folds into a slim bar above the taskbar. He gives one playful line and one button for the next step: burn a first disc, continue studying, burn a search that found nothing, or open the article a wrong KeepMaze door cited. Hide or restore him four ways: the **×** on the widget, **Start > Settings > Disc Assistant** (works from anywhere, including Home), **Display Properties > Show the Disc Assistant**, or **Help > Disc Assistant** inside a disc window. The choice is saved.
- **Installable and offline.** A Web App Manifest and a small service worker make the site installable. When the browser offers an install, **Start > Install DiscLore '97** shows its prompt, and the item disappears once the app is installed. After one visit the app shell is cached, so built-in discs and discs burned into `localStorage` can be studied with no connection. `/api/*` is never cached.
- **Easter eggs.** A few 1997 secrets hide around the desktop and the Pinpointer, from liner notes to a Starfield screensaver whose stars fly out from the centre in 3D (and stand still under reduced motion). **Display Properties > Test Starfield** runs it on demand.
- **Demo Discs (4 Built-In).** A checkbox on the shelf (also in **View** and **Start > Settings**) hides the built-in discs, so you can study only your own.
- **Start menu, shortcuts, and deep links.** A keyboard-driven, Windows 95-style cascading Start menu: seven rows at most, with **Discs**, **Study Tools** (including **Keyboard Shortcuts...**), and **Settings** flying out beside it on hover, click, tap, or the arrow key. Flyouts open to the right (to the left in Arabic), shift up to stay above the taskbar, scroll when tall, and open inline on phones 480px wide or less. There is also **Help > Shortcuts...**, and links such as `?disc=castles&view=keepmaze` or `?topic=Lighthouse`, with **View > Copy Share Link**. A topic link can name its Wikipedia with an optional `&lang=`, for example `?topic=Phare&lang=fr`. Without it, the topic is burned in the shell's language.
- **Share This Disc.** **View > Share...**, or the **Share** button on the toolbar, opens a Win95 dialog with **Copy Link** ("Copied!"), **Share...** (the browser's own share sheet, where it has one), and **Share on X**, **Share on LinkedIn**, and **Share on Bluesky** links that open in a new tab with no opener or referrer. The link is one the other person can open: a built-in disc reopens the same page, a Wikipedia disc becomes a `?topic=` link (with `&lang=` for other languages), and a disc burned from GitHub, a web page, or Markdown, or mounted from a disc image, links to Home, since it lives only on your computer.
- **Three Editions.** Classic '97, Haunted Edition, and Christmas Edition, each with its own colours, artwork, lettering, and chimes.
- **Dark Mode.** An independent toggle that works with any edition: tick **Dark Mode** in **Start > Settings** or in **Display Properties**. It starts off on a first visit, and the choice is saved under `disclore97.darkMode`. It is one `theme-dark` class on the page, whose token block comes after the editions, so it darkens the chrome, paper, and desktop of every edition while keeping that edition's lettering, square corners, and flat fills. Seven text-role tokens (UI text, muted text, headings, accents, sepia notes, text on dark, and accent text on gold) keep their old colours in light mode and turn light in Dark Mode, so body text and labels read at 7:1 and accents at 4.5:1 or more. A headless Edge scan found no visible text under 4.5:1 at 1280 x 720 or 390 x 844, in English or Arabic. The progress bars get a `--color-progress-fill` role too: navy in light mode, and a sky blue in Dark Mode that reaches 7.83:1 on the dark track.
- **Small hardware touches.** A **Reading disc... 4x** bar whose 16 blocks fill in strict order every time a disc opens, a Drive D: light that flashes on every disc seek, a pixel emblem for each built-in disc, and gentle SVG animations that stop under `prefers-reduced-motion`.
- **Procedural sound.** Every effect, chime, and the optional Ambience is synthesized with WebAudio, with no audio files. Effects play through one quiet bus with a gentle low-pass, so nothing is shrill. The Ambience is a slowly drifting bed of warm pads and low-passed noise, with its own atmosphere for castles, folklore nights, code and lost formats, web pages, and everything else. Each edition adds its own layer: a study hum and soft rain in Classic '97, an eerie pad and wind in Haunted, and a hearth under a warm pad in Christmas. The Ambience fades out while a video or audio clip plays, and comes back when it stops. One **Sound** button mutes everything, narration included.
- **Phones and small windows.** Under 768px wide, the desktop icons fold into a strip, the Home columns and disc sidebar stack, and the taskbar keeps **Start** and **Sound** on one row. On a touch screen the Picture Viewer's **Prev**, **Play**, **Next**, and **Close** grow to 40px. Flashcards, KeepMaze, the Start menu, Display Properties, and the Picture Viewer were all checked at 390 x 844 in English and Arabic with no sideways overflow.
- **No blank screens.** An error boundary turns a crash into a Win95 message box with a restart.

Everything you save (burned discs, bookmarks, notes, progress, best scores, Daily Challenge results, and settings such as the edition, wallpaper, language, and Disc Assistant) stays in your browser's `localStorage` under `disclore97.*` keys. [docs/BUILD-STORY.md](docs/BUILD-STORY.md) explains how each feature was built, measured, and tested.

## How it was built

### Tech Stack & Kiro Summary

| Layer | What it uses |
| --- | --- |
| **UI** | React 19 and TypeScript, as Win95 function components styled from one `tokens.css` (no UI kit or icon library) |
| **Build** | Vite, with a dev-only middleware for the three `/api/*` routes |
| **Hosting** | Cloudflare Pages for the static site, plus three Pages Functions: `/api/extract`, `/api/topic`, and `/api/define` |
| **Sound** | The procedural WebAudio API (no audio files) for effects and Ambience, and Web Speech for Read Aloud |
| **Offline** | A Web App Manifest and a plain-JavaScript service worker (`public/sw.js`), with an install item driven by `beforeinstallprompt` |
| **Tests** | Vitest with Testing Library on jsdom, fast-check property tests, and two static scans of the repository |
| **CI** | GitHub Actions runs lint, build, and the tests on Node 22 for every push and pull request |
| **Kiro** | 2 specs, 2 steering files, 8 hooks, and 6 read-only custom agents |

The project was built with [Kiro](https://kiro.dev) using Spec-Driven Development. Each step feeds the next:

1. `.kiro/steering`: project-wide guidance and conventions. Eight hooks in `.kiro/hooks/` and six read-only custom agents in `.kiro/agents/` enforce them (see below).
2. `requirements.md`: user stories and acceptance criteria.
3. `design.md`: architecture and the correctness properties to test.
4. `tasks.md`: an ordered, dependency-aware implementation plan, executed task by task.

The specs live in `.kiro/specs/`: `disclore-97-core` (the app and the built-in discs) and `dynamic-disc-compiler` (Burn New CD-R Disc). The later multimedia, palette, and Wikipedia work was done as follow-up changes. See [docs/BUILD-STORY.md](docs/BUILD-STORY.md) for the whole story.

### Lessons & surprises

- **The reviewer agent caught what the regex tests could not.** The static tests ban hex values outside `tokens.css`, rounded corners, gradients, and blurred shadows, but a font stack typed out by hand breaks none of those patterns. The read-only `compliance-reviewer` agent reads a diff against the steering files rather than matching regexes. It flagged the same monospace stack repeated in four stylesheets, against the rule that fonts are defined once. It became a `--font-mono` token in `tokens.css`.
- **A feature that worked, reverted on purpose.** A Multi-Source Stitcher burned 2 to 4 sources into one cross-linked disc, and every stitched disc passed `loadDisc` and the BFS solver. In use it diluted rich sources to the thinnest one's paragraph split. The diagram had no single scene to draw, and one KeepMaze dungeon asked about two unrelated subjects. It was reverted in full to keep one source per cohesive disc. Search across discs (Pinpointer, Dictionary) connects subjects instead.
- **A blank screen that would not reproduce.** A report of a bare teal desktop after the boot splash could not be reproduced in headless Edge. The structural cause was that the app had no error boundary, so any render error unmounted everything. `AppErrorBoundary` now turns a crash into a Win95 message box with a restart. The next report showed the real error, `Cannot read properties of undefined (reading 'forEach')`, from a `PixelIcon` map lookup coming back empty. That fits a dev server holding stale modules across an icon-name change. `PixelIcon` now falls back to the CD-ROM icon for any unknown name, the other `.forEach` paths were guarded, and `tests/components/icon-hardening.test.tsx` renders the bad cases.

### Kiro hooks

Eight agent hooks in `.kiro/hooks/` run checks automatically. The file-save matchers accept both `/` and `\` path separators, so they work on Windows too.

| Hook file | Runs when | Command |
| --- | --- | --- |
| `static-rules-on-src-save.json` | a file under `src/` is saved | `npx vitest run tests/static.test.ts tests/dynamic-static.test.ts` |
| `properties-on-model-or-discs-save.json` | a file under `src/model/` or `src/discs/` is saved | `npx vitest run tests/properties/` |
| `api-extract-adapter-guard.json` | a file under `src/extract/`, `functions/api/`, or `src/adapters/` is saved, or `vite.config.ts` | `npx vitest --run tests/extract/ tests/adapters/ tests/dynamic-static.test.ts` |
| `i18n-parity-on-locale-save.json` | a file under `src/i18n/` is saved | `npx vitest --run tests/i18n/` |
| `compiler-template-guard.json` | a file under `src/model/compile/` is saved | `npx vitest --run tests/compiler/localized-templates.test.ts tests/compiler/localized-sections.test.ts` |
| `build-check-on-config-save.json` | `vite.config.ts` or `wrangler.toml` is saved | `npm run build` |
| `web-metadata-on-save.json` | `index.html`, `public/manifest.webmanifest`, or `.github/workflows/ci.yml` is saved | `npx vitest --run tests/pwa.test.ts tests/components/production-polish.test.tsx` |
| `typecheck-lint-gate-on-stop.json` | the agent finishes a turn (`Stop`) | `npx tsc --noEmit && npm run lint` |

### Kiro custom agents

Six read-only custom agents live in `.kiro/agents/`. Each uses only the `read` and `shell` tools, denies every file write, and may run only the checks it needs. Each one replies with a PASS or FAIL verdict and file-and-line findings.

| Agent | Audits |
| --- | --- |
| `compliance-reviewer` | the design-system and architecture steering rules, plus the static, property, type, and lint checks |
| `security-ssrf-reviewer` | `functions/api/*`, `src/extract/*`, the Wikipedia language allowlist, `loadDisc` validation, and the `localStorage` parsers, for SSRF, XSS, and injection |
| `a11y-and-viewport-auditor` | keyboard navigation and focus, ARIA, right-to-left safety, contrast, and the 1280 x 720 and under-768px fit rules |
| `i18n-and-rtl-reviewer` | the 12 shell dictionaries, the 14 compiler template tables, logical CSS for Arabic, and `lang`/`dir` isolation between the shell and a disc |
| `bundle-and-perf-reviewer` | the Vite chunk budgets, `localStorage` payload caps, WebAudio cleanup, and unnecessary re-renders |
| `pwa-and-offline-auditor` | `public/sw.js`, the manifest, `src/pwa.ts`, and Export/Import Study Progress: `/api/*` never cached, content-type checks on every cache write, and offline resilience |

The first and best known is `compliance-reviewer`. `.kiro/agents/compliance-reviewer.md` is a project custom agent in Kiro's Markdown format: front matter for the configuration, and the body as the system prompt. It is a read-only verification specialist. Its tools are `read` and `shell`, and its permissions deny every file write and every command except the checks it needs (`npm test`, `npm run lint`, `npx tsc --noEmit`, `npx vitest --run ...`, and read-only `git status`, `git diff`, and `git log`). It loads both steering files and both static tests as context, audits a change against them, and replies with a PASS or FAIL verdict, findings with the file, line, and exact fix, and the exact result of each check. It audits:

- hex values only in `tokens.css`, `border-radius: 0`, no gradients, no blurred shadows, and no `innerHTML`;
- compiler purity: no React, DOM, network, upward imports, or nondeterminism;
- SSRF, fixed API hosts, safe media addresses, and the three `/api/*` routes staying in sync;
- the static tests, the property tests, the type check, and lint.

Pick it with the agent selector in Kiro (or `/agent` in the CLI) and ask it to "review the current diff".

### Testing

Correctness properties from the design are tested as property-based tests with [Vitest](https://vitest.dev) and [fast-check](https://fast-check.dev). Unit and component tests cover specific examples and edge cases. Two static tests, `tests/static.test.ts` and `tests/dynamic-static.test.ts`, scan the repository for rule violations: hex colors outside `tokens.css`, nonzero `border-radius`, gradients, blurred shadows, `AudioContext` outside `src/audio/`, absolute URLs other than the GitHub ones in `src/`, and more.

At the latest pass, `npm test` ran **153 test files with 2,032 tests**, including 46 property-test files in `tests/properties/`. Run `npm test` for the current numbers, since they grow with the project. `npm run build`, `npm run lint`, and `npx tsc --noEmit` are the other gates.

## Architecture

```mermaid
flowchart LR
  S["Source\n(Wikipedia · GitHub · Web · Markdown)"] --> A["adapters/\nRead & Extract"]
  A --> C["model/compile/\nSeeded Compiler\n(Articles · SVG Scene · Trivia · Maze)"]
  C --> V["model/loadDisc\nValidator & BFS Solver"]
  V --> D["DiscManifest\n(localStorage / .json)"]
  D --> U1["Article + MediaReel + Read Aloud"]
  D --> U2["Interactive Diagram + Timeline"]
  D --> U3["Flashcards + Tour + Notebook"]
  D --> U4["KeepMaze Trivia Dungeon"]
```

```text
src/
  model/       Pure logic: manifest types, validator, BFS solver, KeepMaze reducer,
               media rules, and the seeded disc compiler (model/compile/).
  adapters/    Source readers for Burn New CD-R Disc: github, webpage, topic, markdown, burn.
  extract/     Server-side logic shared by the Pages Functions: SSRF guard, HTML extractor,
               /api/extract, /api/topic and /api/define handlers.
  library/     localStorage persistence (burned discs, bookmarks, notes, settings), and disc image
               (.json) save and mount.
  audio/       The only code that touches AudioContext (effects and ambience), plus Web Speech narration.
  components/  Win95 components: windows, viewers, MediaReel, Picture Viewer, KeepMaze UI.
  discs/       The four built-in discs and the loader.
  packs/       Source notes for the 11 Language Starter Packs. Not imported by the app; npm run packs compiles them.
  i18n/        The 12 shell dictionaries, the key list, and the locale context.
  styles/      CSS, with all colors defined once in tokens.css.
  pwa.ts       Registers the service worker in production builds.
public/        favicon.svg, icon-192.png and icon-512.png (install icons), og-image.png (the 1200 x 630
               social card), manifest.webmanifest, sw.js (the offline app shell), and packs/ (the 11
               Language Starter Pack discs, fetched only on Mount).
functions/api/ Cloudflare Pages Functions: extract.ts, topic.ts and define.ts.
```

The model layer has no React and no DOM. The compiler is pure and seeded, so the same source always gives the same disc, apart from pictures, which never change the seed.

## Pre-Baked Discs

Four original discs ship with the app, so a first visit fills a 2 by 2 grid on the Home shelf. Each is a typed `DiscManifest` object in `src/discs/`, works offline, and passes the same validator and BFS solver as a burned disc.

The built-in discs are on by default, so a first visit has something to explore. Clear **Demo Discs (4 Built-In)** on the Home shelf, or use **View > Demo Discs (Built-In)** or **Start > Settings > Demo Discs (Built-In)**, to hide them from the shelf, Pinpointer, the Dictionary, Did You Know?, Surprise Me!, and **Start > Discs**. Only your burned and mounted discs remain. The choice is saved under `disclore97.demoDiscs`, and a mounted disc image still cannot reuse a built-in disc's ID while they are hidden.

| Disc | Sections | Diagrams / hotspots | Trivia questions | Dungeons |
| --- | --- | --- | --- | --- |
| DiscLore '97: Ancient Castles & Keeps | 5 | 1 diagram, 4 hotspots | 6 | 1 (10 rooms) |
| DiscLore '97: Retro Computing & Dial-Up Era | 7 | 1 diagram, 4 hotspots | 6 | 1 (10 rooms) |
| DiscLore '97: Folklore, Samhain & Halloween | 5 | 1 diagram, 5 hotspots | 8 | 1 (10 rooms) |
| DiscLore '97: Lost Formats & Digital Resurrection | 5 | 1 diagram, 5 hotspots | 8 | 1 (10 rooms) |

- **Castles:** the dungeon is "The Keep of Many Stairs". The diagram is a castle cross-section.
- **Retro:** the dungeon is "The Cursor Catacombs". The diagram is a dial-up home setup.
- **Halloween:** the dungeon is "The Hollow Halls of Hallowtide". The diagram is a haunted hill with a flickering bonfire, castle windows, and a glinting moon. Sections cover Samhain, jack-o'-lanterns, gargoyles and Gothic fiction, Victorian ghost stories, and modern Halloween.
- **Resurrection:** the dungeon is "The Archive of Lost Formats". The diagram is an archive workbench with a blinking CRT cursor and a glinting CD-ROM. Sections cover the CD-ROM, HyperCard, floppy disks, CRT screens, and software preservation.

## Burn New CD-R Disc

Choose **Burn New CD-R Disc**, pick a source, and press Burn. The app fetches or reads the source, compiles it into a `DiscManifest`, runs the same validator and BFS solver as the built-in discs, and opens the result.

Four source kinds are supported:

| Source | How it is read |
| --- | --- |
| **github** | A public repository, read from your browser through the GitHub REST API: description, facts, languages, README text, the owner's avatar, and README images. |
| **webpage** | A public web page, fetched through `/api/extract`. The text and safe `og:image`, `twitter:image`, and `<img>` pictures are extracted. |
| **topic** | A free-text topic, looked up through `/api/topic` on the Wikipedia of the language chosen in the Burn dialog (14 are allowed). The article text, section headings, and pictures become a disc. |
| **markdown** | Markdown text you paste in. |

**When a source cannot be read.** A failed burn never leaves you stuck. A failed GitHub or web-page burn offers **Burn offline from "<name>"**, which builds an offline study outline. A web page that blocks readers or cannot be fetched (`fetch-failed`), or a missing page reader (`unavailable`), also offers **Try as Wikipedia topic: "<subject>"**. It guesses the page's subject from the address with `topicFromUrl` in `src/model/topicGuess.ts`, and burns that subject through `/api/topic`. The guess is the last meaningful path segment, so `.../history/lighthouses-of-maine.html` gives "lighthouses of maine", or else the site's name. The Wikipedia option is not offered when the network itself is down, because a topic lookup would fail too.

**Topic fallback.** If a topic lookup fails (offline, no matching article, a disambiguation page, or no `/api/topic` function), the burn still succeeds. It builds an **offline study outline** that says plainly that it is an outline and not an encyclopedia article.

**Refreshing an outline.** Every offline outline remembers the GitHub address, web page, or topic it stands in for. Opening it shows a yellow banner with **Refresh Full Disc from Source...** (also **File > Refresh Disc from Source...**). When the source can be read, the full disc replaces the outline in the same place on the shelf, under the same disc ID, so its notes, bookmarks, and Personal Best stay. If the source still cannot be read, the outline is left as it was and a message box says why.

**Pictures and clips.** A disc can carry up to 8 media items: pictures, up to 3 video clips (`.webm` or `.mp4`, with an optional poster), and up to 2 audio clips (`.mp3`, `.wav`, `.ogg`, or `.oga`). Clips claim their places first, so pictures never crowd them out. Only public `https` addresses are kept: `safeImageUrl`, `safeVideoUrl`, and `safeAudioUrl` share the SSRF rules and reject `http`, `javascript:`, `data:`, `blob:`, localhost and private addresses, credentials, odd ports, and SVG files, and a picture may never point at a video or sound file. The extractors, the adapters, the compiler, and the validator each check again. Adding media never changes the compile seed.

**Starter topics.** While the box is empty or holds a plain topic, the Burn dialog shows **Try a starter topic:** with one-click chips. A chip fills the box and burns that topic at once. The chips follow the **Wikipedia Language** list, which starts on the shell language. English has five chips (Lighthouse, Apollo 11, Alan Turing, Bioluminescence, and Plan 9 from Outer Space, the video demo). The other 13 Wikipedia languages get three well-known article titles each, for example *Phare, Apollo 11, Marie Curie* in French or *灯台, アポロ11号, 葛飾北斎* in Japanese. Each chip label carries its language's `lang` and `dir`, so Arabic topics read right to left in any shell.

**Sample burns.** While the library has no burned discs, the empty **Burned CD-Rs** tab on the Home shelf offers three quick-start buttons: **Burn Sample: Halloween**, **Burn Sample: Gothic fiction**, and **Burn Sample: CD-ROM**. Each opens the Burn dialog and starts a Wikipedia topic burn for that topic (or the offline outline, if the lookup fails). The topics depend on the active edition: Haunted offers Halloween, Gothic fiction, and Ghostlore, and Christmas offers Christmas, A Christmas Carol, and Christmas tree.

### Save and mount disc images

Any disc can be exported and shared as a plain `.json` file.

- **File > Save Disc Image (.json)** (when a disc is open) downloads the disc's manifest as `<disc_id>.json`.
- **File > Mount Disc Image (.json)...**, or the **Mount Disc Image** card under Utilities on the Home window, opens a file picker. The file goes through `JSON.parse` and then `loadDisc(parsed, false)`, the same validator and BFS solver every burned disc passes, including the safe-media rules. A file that is not JSON, not a disc, too large (over 5 MB), reuses a built-in disc's ID, or fails validation is rejected with a Win95 message box that lists the first problems, and nothing is mounted. A valid disc opens and is added to the `localStorage` library.

Because a disc image is just the manifest, it works offline and can be edited by hand. The validator is the only gatekeeper, so treat images from other people like any other downloaded file.

### Language Starter Packs

The Burn dialog has a **Language Starter Packs** group: pick a language and press **Mount Starter Disc** to add a short, pre-compiled study disc in that language. There is one pack for each non-English shell language (French, German, Spanish, Italian, Portuguese, Dutch, Polish, Japanese, Korean, Chinese, and Arabic), each an original five-article note about lighthouses. A non-English shell starts the list on its own language.

- **Nothing in the first load.** The packs are static files in `public/packs/<code>.json` (about 12 to 15 KB each). The picker is a lazy chunk that loads when the Burn dialog opens, and a pack file is fetched only on Mount, so the 4 built-in discs and the initial bundle are unchanged.
- **Same gate as a disc image.** A pack is fetched from the site itself, refused if the reply is HTML (a missing file), and then goes through `JSON.parse` and `loadDisc(manifest, false)`. It must also be in the language it was asked for. A pack that fails shows a message in the dialog, and nothing is mounted.
- **Offline after one download.** A mounted pack is saved to the `localStorage` library like any burned disc, shows under **Burned CD-Rs**, and carries its language tag (`FR`, `DE`, `AR`, and so on) on the Home shelf.
- **Built from source.** The notes are in `src/packs/sources.ts`, which the app never imports. `npm run packs` compiles each note with `compileDisc(source, { language })` and writes the JSON files. A normal `npm test` fails if a committed pack no longer matches its note, and checks that every paragraph sits under its own heading.

### The server functions

Three optional Cloudflare Pages Functions do the work the browser cannot. The app builds and runs without them. Only the `webpage` and `topic` sources need the first two, and the topic source falls back to the outline. The Dictionary needs `/api/define` only for its online definition and falls back to matches from the mounted discs.

| Route | File | Shared logic | What it does |
| --- | --- | --- | --- |
| `/api/extract?url=...` | `functions/api/extract.ts` | `src/extract/handler.ts` | Fetches a public web page and returns its title, headings, paragraphs, and pictures. |
| `/api/topic?q=...&lang=...` | `functions/api/topic.ts` | `src/extract/topicHandler.ts` | Searches the Wikipedia of one allowlisted language (English by default) and returns the best article's text and pictures. |
| `/api/define?word=...` | `functions/api/define.ts` | `src/extract/defineHandler.ts` | Looks one English word up in the free Dictionary API and returns up to three short meanings. The word must be a single run of letters, and the host is fixed in code. |

`/api/extract` has an SSRF guard. It rejects non-HTTP(S) URLs and private, loopback, and link-local addresses, and it re-checks every redirect. The guard cannot fully prevent DNS rebinding, because the hostname is resolved again when the request is made. Treat it as defense in depth, not a complete barrier. `/api/topic` only ever calls the Wikipedia API of a language in the fixed `WIKI_LANGUAGES` allowlist, the host is built from fixed parts, and the search text is passed as data.

### Limits

- **GitHub rate limit.** GitHub sources are read straight from your browser through the public GitHub REST API, with no token and no server in between. GitHub allows 60 unauthenticated requests per hour per IP address, and a repository burn uses 3 (repository info, languages, and README), so you can burn about 20 repositories an hour. The limit belongs to your address and is not shared by everyone using the site, though people behind one shared address (an office, a school, or a VPN) share it. When it runs out, the burn reports "All lines to the GitHub archive are busy", quotes the wait in minutes when GitHub sends a reset time, and offers **Burn offline**. An outline burned that way can be refreshed into the full disc later.
- **Disc library.** Burned discs are stored in `localStorage` in your browser, up to 10 discs. They never leave your device.

## Showcase Mode for demo recordings

Scripted recordings (for example Playwright) can open the app in a known state. None of this changes a normal visit.

- **`?demo=1`** skips the boot splash and opens the Castles disc. Its storage is seeded with 3 burned CD-Rs (one is a short Arabic study disc, so switching the shell to Arabic shows a real right-to-left article offline), read articles on three discs (one fully read), bookmarks, mastered flashcards, KeepMaze victories and Personal Bests, three days of Daily Challenge results, and a last visit for Continue Studying. The seed lives in the tab's `sessionStorage`, never in `localStorage`, so a demo cannot overwrite real progress. It is written once per tab session. The taskbar gains a DEMO strip with a one-click edition switch and **Reset Demo**, which writes the seed again.
- **`?open=display|language|booklet|keepmaze|assistant|dictionary`** opens Display Properties, the Language dialog, an article's Jewel-Case Booklet, a disc's KeepMaze, Home with the Disc Assistant showing, or the Dictionary. `?open=archivist` is an alias for the Dictionary.
- **`?theme=classic97|haunted|christmas`** starts in an edition for that visit without saving it.
- **Alt+T** switches to the next edition anywhere outside a text field.
- **`data-demo` hooks** on the controls a script needs: `boot-skip`, `start-button`, `start-discs`, `start-study`, and `start-settings` (the three Start menu rows that open a flyout; open the right one before clicking an item inside it), `open-burn` (in Discs), `open-shortcuts` (in Study Tools), `burn-button`, `desktop-burn`, `open-display` and `open-language` (in Settings), `test-starfield` (Display Properties), `language-<code>`, `language-ok` (the Language dialog's OK button, whatever the shell language), `theme-classic97`, `theme-haunted`, `theme-christmas`, `theme-cycle`, `open-keepmaze`, `keepmaze-start`, `open-cite`, `booklet-tab`, `assistant`, `assistant-toggle` (the Disc Assistant checkbox in Start > Settings and in a disc window's Help menu; only one is ever on the page), `display-assistant-toggle`, `assistant-action`, `assistant-close`, `install-app` (Start > Install DiscLore '97, only while the browser offers an install), `open-share` and `share-tool` (View > Share... and the toolbar button), `share-panel`, `share-copy`, `share-native`, `share-x`, `share-linkedin`, `share-bluesky`, `wallpaper-<id>`, `demo-next-edition`, and `demo-reset`.

The parameters compose, for example `?demo=1&open=keepmaze&theme=haunted`. `docs/disclore-97-thumbnail.svg` and `docs/disclore-97-outro.svg` are 1280 x 720 cards for a video thumbnail and end screen.

## Getting started

Requires Node.js and npm.

```bash
npm install        # install dependencies
npm run dev        # start the Vite dev server
npm test           # run the test suite once
npm run lint       # run ESLint
npm run build      # type-check and build to dist/
npm run packs      # rebuild public/packs/*.json from src/packs/sources.ts
```

`npm run dev` also serves `/api/extract`, `/api/topic` and `/api/define`, through a small Vite middleware plugin in `vite.config.ts`. It calls the same handlers as the Pages Functions. It applies only to the dev server (`apply: 'serve'`), so it is not part of `npm run build` or the deployed site. Burning web pages and topics, and Dictionary definitions, work in dev with no extra setup.

To try the real Pages Functions locally:

```bash
npm run build
npx wrangler pages dev dist
```

## Deploying to Cloudflare Pages

The app is a static site plus optional Pages Functions, live at the custom domain [https://disclore97.reprodev.com](https://disclore97.reprodev.com). The Cloudflare Pages project `disclore-97` also answers at its default `disclore-97.pages.dev` address. The source is pushed to the public GitHub repository [reprodev/disclore97](https://github.com/reprodev/disclore97). Use these settings:

- **Build command:** `npm run build`
- **Build output directory:** `dist`

Cloudflare Pages picks up `functions/api/extract.ts`, `functions/api/topic.ts` and `functions/api/define.ts` automatically. No API keys or environment variables are needed.

`public/manifest.webmanifest` and `public/sw.js` are copied into `dist/` as they are. The service worker registers only in a production build. It precaches `index.html`, the hashed files in `/assets/`, `favicon.svg`, and the manifest, and passes every `/api/` request straight to the network.

`index.html` carries Open Graph and Twitter Card tags that point crawlers at `https://disclore97.reprodev.com/og-image.png`, a 1200 x 630 render of `docs/disclore-97-thumbnail.svg`. The manifest lists the SVG favicon and 192 and 512 PNG icons rendered from it.

**Continuous integration.** `.github/workflows/ci.yml` runs `npm ci`, `npm run lint`, `npm run build`, and `npm test` on Node 22 for every push and pull request to `main`. It has no deploy step: Cloudflare Pages deploys from its own Git integration.

### wrangler.toml

The repository root holds a minimal, secret-free `wrangler.toml` with three keys and nothing else:

```toml
name = "disclore-97"
pages_build_output_dir = "dist"
compatibility_date = "2026-11-19"
```

It has no `account_id`, `zone_id`, routes, `vars`, bindings, or secrets. Because it sets `pages_build_output_dir`, Pages treats it as the [source of truth](https://developers.cloudflare.com/pages/functions/wrangler-configuration/#source-of-truth) for the project's configuration. The matching dashboard fields become read-only. Any setting the app ever needs must be added to this file. Secrets, if any are ever needed, belong in the dashboard or `wrangler secret`, never in the repository.

### Privacy audit of the public repository

The public repository [reprodev/disclore97](https://github.com/reprodev/disclore97) was audited across every tracked file and the full history of every ref when the site went live. The findings below describe that audit. Re-run it before relying on it for later commits.

- **Credentials and keys.** No API keys, tokens, private keys, passwords, `account_id`, or `zone_id` were found in any tracked file or in any line ever added. The check covered the common token formats (AWS, GitHub, Slack, Google, OpenAI-style, PEM private keys, and `key = "..."` assignments).
- **Local files.** No `.env`, `.dev.vars`, key, or credential file was ever committed. `.gitignore` excludes `node_modules`, `dist`, `.env`, `.env.*`, `.wrangler`, and `*.tsbuildinfo`. One build cache, `tsconfig.tsbuildinfo`, was committed early and later untracked. It holds only relative paths.
- **Personal data.** No local user paths (such as a home-directory path) appear in the files or the history. The only email addresses are `example.com` and `example.org` test fixtures. Every commit uses the GitHub `users.noreply.github.com` address, so no personal email is exposed.
- **Content.** The built-in discs are original text and art. Wikipedia text and Commons pictures are only fetched at run time into a visitor's own browser, and never committed (see the next section).

## Attribution and Content Licensing

- **Built-in discs.** The text, SVG artwork, and sound are original to this project and are released with it under the MIT License. Sound is generated at runtime.
- **Wikipedia topics.** Topic article text comes from English Wikipedia and is available under the [Creative Commons Attribution-ShareAlike 4.0 license (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/). The first section of each burned topic disc ends with a Source line that names the Wikipedia page it came from. If you redistribute a burned disc, you must keep that attribution and share it under the same license.
- **Wikimedia Commons media.** Topic pictures come from Wikimedia Commons and keep their own licenses. These differ from file to file, and some require attribution or share-alike terms. The app shows each picture's file name as its caption but does not display per-file license details. Check the Commons file page before you reuse an image.
- **Web page and GitHub sources.** Text and pictures from pages and repositories belong to their authors and are used under whatever terms they publish. A burned disc names its source in the first section. These discs are built on your device and stay in your browser, and the project does not redistribute them.
- **Trademarks.** Wikipedia and Wikimedia Commons are projects of the [Wikimedia Foundation](https://wikimediafoundation.org/). DiscLore '97 is not affiliated with or endorsed by the Wikimedia Foundation, GitHub, or any other source. The names of the real CD-ROM products that inspired this project are used only as inspiration.

## License

The code is released under the [MIT License](LICENSE). Content that you burn from other sources keeps the license of that source, as described above.
