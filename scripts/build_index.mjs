// Builds index.html from the project list below. Run: node scripts/build_index.mjs
// Static output, no JavaScript on the page, strict CSP.
import { writeFileSync } from 'node:fs'

const GH = 'https://github.com/kevinbenii'
const GH_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>'

const projects = [
  { id: 'stormready', name: 'StormReady SC', kind: 'GIS · Machine learning', live: 'https://kevinbenii.github.io/stormready-sc/', repo: `${GH}/stormready-sc`,
    text: 'County-level hurricane risk map for South Carolina, with storm tracks, a risk model and shelter lookup.',
    metric: ['0.962', 'AUC on leave-states-out validation'], stack: ['Python', 'scikit-learn', 'React', 'Leaflet'] },
  { id: 'pitchperfect', name: 'PitchPerfect', kind: 'Voice AI', live: 'https://kevinbenii.github.io/pitchperfect/', repo: `${GH}/pitchperfect`,
    text: 'Practice sales calls by voice with an AI buyer, then get a scorecard on discovery, objections, listening and closing.',
    metric: ['0.85', 'rubric correlation on synthetic test calls'], stack: ['React', 'Vite', 'Web Speech API', 'LLMs'] },
  { id: 'shoplens', name: 'ShopLens', kind: 'Analytics engineering', live: null, repo: null,
    text: 'Store analytics for small online shops: dbt models, a demand forecast, an SEO audit and product-copy help.',
    metric: ['7 of 8', 'weeks the forecast beats a seasonal baseline'], stack: ['Python', 'dbt', 'DuckDB', 'LightGBM'] },
  { id: 'carematch', name: 'CareMatch', kind: 'Optimization', live: null, repo: null,
    text: 'Weekly caregiver scheduling for home-care agencies, with routing, continuity of care and call-out recovery.',
    metric: ['81.5%', 'visit coverage, up from 76.8%, zero rule violations'], stack: ['Python', 'OR-Tools CP-SAT'] },
  { id: 'twibridge', name: 'Twi Bridge', kind: 'NLP research', live: null, repo: null,
    text: 'An honest English and Twi translation benchmark plus a translation and speech demo for a low-resource language.',
    metric: ['1,500', 'test sentences, every system re-scored with confidence intervals'], stack: ['Python', 'sacreBLEU', 'Gradio'] },
  { id: 'kai', name: 'K-AI', kind: 'Full-stack web', live: 'https://kevinbenii.github.io/k-ai/', repo: `${GH}/k-ai`,
    text: 'One hub for AI tools: a searchable directory by category with a full add, edit and delete workflow.',
    metric: ['12', 'pages, React front end with an Express and MongoDB API'], stack: ['React', 'Express', 'MongoDB'] },
  { id: 'chores', name: 'Chore Planner', kind: 'Algorithms', live: 'https://kevinbenii.github.io/Chore-Chart/', repo: `${GH}/Chore-Chart`,
    text: 'Fair weekly chore plans for a household, built around everyone’s free time and ages.',
    metric: ['18.3 → 0', 'schedule conflicts a week across 200 test households'], stack: ['JavaScript', 'Local search'] },
]

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const card = (p) => `
        <article class="pf-card" id="${p.id}" data-kb-project="${p.id}">
          <div class="pf-card__top">
            <span class="pf-card__kind">${esc(p.kind)}</span>
            ${p.live ? '<span class="kb-pill kb-pill--good">Live</span>' : '<span class="kb-pill kb-pill--neutral">Demo coming soon</span>'}
          </div>
          <h3 class="pf-card__title">${esc(p.name)}</h3>
          <p class="pf-card__text">${esc(p.text)}</p>
          <p class="pf-metric"><strong>${esc(p.metric[0])}</strong> <span>${esc(p.metric[1])}</span></p>
          <ul class="pf-stack" aria-label="Built with">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
          <div class="pf-card__actions">
            ${p.live ? `<a class="kb-btn kb-btn--primary kb-btn--sm" href="${p.live}">Open demo</a>` : ''}
            ${p.repo ? `<a class="kb-btn kb-btn--secondary kb-btn--sm" href="${p.repo}" rel="noopener">${GH_ICON}Code</a>` : ''}
          </div>
        </article>`

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'self'; form-action 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>Kevin Beni · Data, AI and software projects</title>
  <meta name="description" content="Portfolio of Kevin Beni, Computer Information Systems student at the University of South Carolina: data analytics, machine learning, optimization and AI projects.">
  <meta name="theme-color" content="#0b1220">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="preload" href="kb/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="kb/kb.css">
  <link rel="stylesheet" href="site.css">
</head>
<body class="kb">
  <a class="kb-skip" href="#main">Skip to content</a>
  <header class="kb-header kb-header--static">
    <div class="kb-header__inner">
      <a class="kb-brand" href="./"><span class="kb-mark" aria-hidden="true">KB</span><span class="kb-brand__name">Kevin Beni</span></a>
      <nav class="kb-nav" aria-label="Main">
        <a href="#projects">Projects</a>
        <a href="#coursework">Coursework</a>
        <a class="kb-nav__cta" href="${GH}" rel="noopener">${GH_ICON}GitHub</a>
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="pf-hero">
      <div class="kb-container">
        <p class="kb-eyebrow">Computer Information Systems · University of South Carolina</p>
        <h1 class="pf-hero__title">I build data and AI products that solve <span>real problems</span>.</h1>
        <p class="pf-hero__lede">Seven projects across machine learning, analytics engineering, optimization and voice AI. Each one ships with a live demo or a reproducible benchmark, tests, and honest metrics.</p>
        <div class="pf-hero__actions">
          <a class="kb-btn kb-btn--primary" href="#projects">See the projects</a>
          <a class="kb-btn kb-btn--secondary" href="${GH}" rel="noopener">${GH_ICON}GitHub profile</a>
        </div>
        <dl class="pf-facts">
          <div><dt>Projects</dt><dd>7</dd></div>
          <div><dt>Live demos</dt><dd>${projects.filter((p) => p.live).length}</dd></div>
          <div><dt>Looking for</dt><dd>Internships</dd></div>
        </dl>
      </div>
    </section>

    <section class="kb-container pf-section" id="projects" aria-labelledby="projects-title">
      <p class="kb-eyebrow">Selected work</p>
      <h2 class="pf-section__title" id="projects-title">Projects</h2>
      <p class="pf-section__lede">Interested in AI strategy, technology consulting, data analytics and software engineering.</p>
      <div class="pf-grid">${projects.map(card).join('')}
      </div>
    </section>

    <section class="kb-container pf-section" id="coursework" aria-labelledby="coursework-title">
      <p class="kb-eyebrow">Classes</p>
      <h2 class="pf-section__title" id="coursework-title">Coursework</h2>
      <div class="pf-course">
        <a class="kb-card pf-course__item" href="csce242/">
          <strong>CSCE 242 · Web Development</strong>
          <span>HTML, CSS, Flexbox and JavaScript assignments, exercises, and the K-AI semester project from wireframes to build.</span>
        </a>
        <a class="kb-card pf-course__item" href="csce190/">
          <strong>CSCE 190 · User-centered design</strong>
          <span>User-centered design: problem statement, affinity diagram, app concept sketches and a resume page.</span>
        </a>
      </div>
    </section>
  </main>

  <footer class="kb-footer">
    <div class="kb-footer__bar">
      <div>
        <span>© ${new Date().getFullYear()} Kevin Beni</span>
        <nav aria-label="Footer">
          <a href="${GH}" rel="noopener noreferrer">GitHub</a>
          <a href="#projects">Projects</a>
          <a href="${GH}/kevinbenii.github.io/blob/main/LEGAL.md" rel="noopener noreferrer">Licenses</a>
        </nav>
      </div>
    </div>
  </footer>
</body>
</html>
`
writeFileSync(new URL('../index.html', import.meta.url), html)
console.log('wrote index.html')
