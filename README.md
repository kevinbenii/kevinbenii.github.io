# Kevin Beni · Portfolio

**Live site: [kevinbenii.github.io](https://kevinbenii.github.io/)**

Personal portfolio of Kevin Beni, Computer Information Systems student (minor in Business Information Management) at the University of South Carolina. It brings together eight projects, including a team project, in machine learning, data analytics, optimization, voice AI and full-stack web, plus experience, skills, education and coursework.

![Portfolio home page](docs/landing.png)

## What's on the site

| Section | Contents |
|---|---|
| Hero | Who I am, what I'm looking for, quick facts |
| What I bring | Four role tracks (AI & ML, data & analytics, software engineering, strategy & consulting), each linked to the projects that show it |
| Projects | Eight project cards with screenshots, one measured result each, stack, live demo and code links. A filter (pure CSS, no JavaScript) narrows them by role |
| Experience | Internship, business, team project and AI club work, plus leadership |
| Skills | Languages, data & ML, AI, web and practices |
| Education | Degree, coursework, honors, and links to CSCE 242 and CSCE 190 class work |
| Contact | Email, resume download (`assets/Kevin-Beni-Resume.pdf`), LinkedIn and GitHub |

## How it's built

- `index.html` is generated. Edit the data in `scripts/build_index.mjs` (projects, experience, skills), then run `node scripts/build_index.mjs`.
- Styles: the shared design system in `kb/` plus `site.css`. Project screenshots live in `assets/projects/` (WebP, about 25 KB each).
- No JavaScript, no cookies, no analytics and no third-party requests. A strict Content Security Policy only allows files from this site. Fonts are self-hosted.

## Repository layout

| Folder | Contents |
|---|---|
| `index.html`, `site.css`, `kb/`, `assets/` | Portfolio home page, design system, images |
| `scripts/` | Page generator |
| `csce242/` | Web Development: assignments, exercises and the K-AI semester project |
| `csce190/` | User-centered design: problem statement, affinity diagram, app concept sketches |

## Legal

© 2026 Kevin Beni. All rights reserved. See [LEGAL.md](LEGAL.md) for third-party licenses.
