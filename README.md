# Kevin Beni · Portfolio

**Live site: [kevinbeni.vercel.app](https://kevinbeni.vercel.app/)** (mirror: [kevinbenii.github.io](https://kevinbenii.github.io/))

Personal portfolio of Kevin Beni, Computer Information Systems student (minor in Business Information Management) at the University of South Carolina. It brings together nine projects, including a team project, in machine learning, data analytics, optimization, voice AI and full-stack web, plus experience, skills, education and coursework.

![Portfolio home page](docs/landing.png)

## What's on the site

| Section | Contents |
|---|---|
| Hero | Who I am, what I'm looking for, quick facts |
| What I bring | Four role tracks (AI & ML, data & analytics, software engineering, strategy & consulting), each linked to the projects that show it |
| Projects | Nine project cards with screenshots, one measured result each, stack, live demo and code links. A filter (pure CSS, no JavaScript) narrows them by role |
| Experience | Internship, business, team project and AI club work, plus leadership |
| Skills | Languages, data & ML, AI, web and practices |
| Education | Degree, coursework, honors, and links to CSCE 242 and CSCE 190 class work |
| Contact | Email, resume download (`assets/Kevin-Beni-Resume.pdf`), LinkedIn and GitHub |

## Adding or updating a project

1. Edit `data/projects.json` (one entry per card: name, kind, roles, links, one metric, stack). Set `featured: true` for a full-width card.
2. Put a 800×500 screenshot at `assets/projects/<img>.webp`.
3. Run `node scripts/build_index.mjs` and commit `index.html` with it.

The build checks every entry (required fields, known roles, https links, image present). The hero numbers, filter counts, role tracks and footer list all update from the same file. CI fails if `index.html` is out of date.

## How it's built

- `index.html` is generated. Edit the data in `scripts/build_index.mjs` (projects, experience, skills), then run `node scripts/build_index.mjs`.
- Styles: the shared design system in `kb/` plus `site.css`. Project screenshots live in `assets/projects/` (WebP, about 25 KB each).
- No JavaScript, no cookies, no analytics and no third-party requests. A strict Content Security Policy only allows files from this site. Fonts are self-hosted.

## Hosting

The same files are served from two places, with no build step:

- **Vercel** (main address, `kevinbeni.vercel.app`): every push to `main` deploys. `vercel.json` sets the security headers (Content-Security-Policy per page, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, no framing) and adds a trailing slash to folder addresses. `.vercelignore` keeps repository-only files (README, scripts, docs) off the site.
- **GitHub Pages** (`kevinbenii.github.io`): unchanged. The home page's canonical link points to the Vercel address so search engines treat it as the main one.

Links between pages on this site are root-relative (`/shoplens/`), so visitors stay on whichever address they opened. `404.html` is used by both hosts.

## Repository layout

| Folder | Contents |
|---|---|
| `index.html`, `site.css`, `kb/`, `assets/` | Portfolio home page, design system, images |
| `404.html`, `vercel.json`, `.vercelignore` | Not-found page and Vercel settings |
| `scripts/` | Page generator |
| `shoplens/`, `carematch/`, `twi-bridge/`, `feeline/` | Static live demos for four projects (precomputed results, no backend). Each folder is self-contained, with its own `legal.html` |
| `csce242/` | Web Development: assignments, exercises and the K-AI semester project |
| `csce190/` | User-centered design: problem statement, affinity diagram, app concept sketches |

## Live demos hosted here

ShopLens, CareMatch, Twi Bridge and FeeLine run as static pages from this repository until each gets its own repository:

| Demo | What it shows |
|---|---|
| [ShopLens](https://kevinbeni.vercel.app/shoplens/) | Store analytics, sales by weekday, demand forecast with a reorder planner, customer segments with a win-back planner, SEO audit and product copy, precomputed from the UCI Online Retail dataset (CC BY 4.0) |
| [CareMatch](https://kevinbeni.vercel.app/carematch/) | A week of caregiver schedules from OR-Tools CP-SAT vs a greedy dispatcher, plus a callout re-planning drill. All data is synthetic |
| [Twi Bridge](https://kevinbeni.vercel.app/twi-bridge/) | English and Twi translation benchmark with 95% confidence intervals (results download as CSV), and an in-browser Twi spelling helper that suggests ɛ/ɔ for 52 common words |
| [FeeLine](https://kevinbeni.vercel.app/feeline/) | Football transfer fee tracker: the 50 biggest fees, world-record history since 1893, the women's market and a leave-one-out tested fee model. Data adapted from Wikipedia (CC BY-SA 4.0) |

When a project gets its own repository with GitHub Pages, it is served at the same address, so links keep working; the folder here can then be deleted.

## Legal

© 2026 Kevin Beni. All rights reserved. See [LEGAL.md](LEGAL.md) for third-party licenses.
