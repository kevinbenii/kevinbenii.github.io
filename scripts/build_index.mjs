// Builds index.html from the data below. Run: node scripts/build_index.mjs
// Static output: no JavaScript on the page, strict CSP, no external requests.
// The project filter is CSS only (radio buttons + :has()), so it needs no script.
import { writeFileSync } from 'node:fs'

const SITE = 'https://kevinbenii.github.io/'
const GH = 'https://github.com/kevinbenii'
const LINKEDIN = 'https://www.linkedin.com/in/kevinbeni'
const RESUME = 'assets/Kevin-Beni-Resume.pdf'
const DL = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"/><path fill="currentColor" d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"/></svg>'

const GH_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>'
const ARROW = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M8.22 2.97a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06l2.97-2.97H3.75a.75.75 0 0 1 0-1.5h7.44L8.22 4.03a.75.75 0 0 1 0-1.06Z"/></svg>'
const EXT = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A.25.25 0 0 1 10.604 1Z"/></svg>'

// Role tracks. Keys are used in data-roles and in the CSS filter (site.css).
const roles = [
  { key: 'ai', label: 'AI & machine learning', short: 'AI & ML',
    text: 'Trained and evaluated models with honest validation, plus LLM and speech products with guardrails.' },
  { key: 'data', label: 'Data & analytics', short: 'Data & analytics',
    text: 'Pipelines, dbt models, forecasts and dashboards that turn raw data into decisions.' },
  { key: 'swe', label: 'Software engineering', short: 'Software',
    text: 'Tested, deployed web apps with CI, security checks and a shared design system.' },
  { key: 'biz', label: 'Strategy & consulting', short: 'Strategy & consulting',
    text: 'Problems picked from real operations: sales coaching, small shops, home care and storm planning.' },
]

const projects = [
  { id: 'stormready', featured: true, name: 'StormReady SC', kind: 'GIS · Machine learning', img: 'stormready-sc', roles: ['ai', 'data', 'swe'],
    live: 'https://kevinbenii.github.io/stormready-sc/', repo: `${GH}/stormready-sc`,
    text: 'County-level hurricane risk map for South Carolina built on 70+ years of NOAA storm tracks and FEMA disaster history, with a risk model and shelter lookup.',
    metric: ['0.962', 'AUC on leave-states-out validation'], stack: ['Python', 'scikit-learn', 'React', 'Leaflet'] },
  { id: 'pitchperfect', name: 'PitchPerfect', kind: 'Voice AI · Sales enablement', img: 'pitchperfect', roles: ['ai', 'swe', 'biz'],
    live: 'https://kevinbenii.github.io/pitchperfect/', repo: `${GH}/pitchperfect`,
    text: 'Practice sales calls by voice with an AI buyer, then get a weighted scorecard on discovery, objections, listening and closing.',
    metric: ['0.85', 'rubric correlation on synthetic test calls'], stack: ['React', 'Vite', 'Web Speech API', 'LLMs'] },
  { id: 'kai', name: 'K-AI', kind: 'AI search · Answer engine', img: 'k-ai', roles: ['ai', 'swe', 'biz'],
    live: 'https://kevinbenii.github.io/k-ai/', repo: `${GH}/k-ai`,
    text: 'An answer engine for choosing AI tools: ask a question, get a brief with a decision matrix and a numbered source for every claim. Runs in the browser with no server, with an optional Claude mode. Grew out of a USC course project presented to the CSE department.',
    metric: ['97.5%', 'top-1 accuracy on a 40-question retrieval benchmark'], stack: ['React', 'BM25 search', 'Claude API', 'Jest'] },
  { id: 'chores', name: 'Chore Planner', kind: 'Algorithms', img: 'chore-planner', roles: ['swe'],
    live: 'https://kevinbenii.github.io/Chore-Chart/', repo: `${GH}/Chore-Chart`,
    text: 'Fair weekly chore plans for a household, built around everyone’s free time and ages. Used by 70+ people.',
    metric: ['18.3 → 0', 'schedule conflicts a week across 200 test households'], stack: ['JavaScript', 'Local search'] },
  { id: 'relief', featured: true, short: 'Hurricane Relief', team: 'Team of 3 with Jon Luu (design lead) and Max Vogel (dev lead). My role: Scrum Master.', name: 'Hurricane Relief Management System', kind: 'Team project · Java desktop app', img: 'hurricane-relief.svg',
    imgAlt: 'Architecture diagram: families, volunteers and shelter staff use 20 JavaFX screens that call one Server facade, which uses hurricane, shelter, request and user managers, JSON storage and the OpenRouteService API', roles: ['swe', 'biz'],
    live: null, repo: `${GH}/completesystemdesign`, video: 'https://youtu.be/UrnvAgf0Tps', videoLabel: 'Watch walkthrough',
    text: 'A JavaFX app that coordinates hurricane relief: it tracks storms, matches families to shelters with space, and routes volunteers to open requests with live driving directions. Built in Scrum sprints from requirements and UML through a tested release.',
    metric: ['323', 'JUnit tests; I wrote 85 of the team’s 218 commits'], stack: ['Java 21', 'JavaFX', 'JUnit', 'Maven', 'OpenRouteService'] },
  { id: 'shoplens', name: 'ShopLens', kind: 'Analytics engineering', img: 'shoplens', roles: ['data', 'ai', 'biz'],
    live: 'https://kevinbenii.github.io/shoplens/', repo: null,
    text: 'Store analytics for small online shops: dbt models, a demand forecast, customer segments, an SEO audit and product-copy help.',
    metric: ['7 of 8', 'weeks the forecast beats a seasonal baseline'], stack: ['Python', 'SQL', 'dbt', 'DuckDB', 'LightGBM'] },
  { id: 'carematch', name: 'CareMatch', kind: 'Optimization · Operations', img: 'carematch', roles: ['data', 'swe', 'biz'],
    live: 'https://kevinbenii.github.io/carematch/', repo: null,
    text: 'Weekly caregiver scheduling for home-care agencies, with routing, continuity of care and one-second re-planning when someone calls out.',
    metric: ['81.5%', 'visit coverage, up from 76.8%, zero rule violations'], stack: ['Python', 'OR-Tools CP-SAT'] },
  { id: 'twibridge', name: 'Twi Bridge', kind: 'NLP research', img: 'twi-bridge', roles: ['ai', 'data'],
    live: 'https://kevinbenii.github.io/twi-bridge/', repo: null,
    text: 'An honest English and Twi translation benchmark with confidence intervals, plus an in-browser Twi spelling helper for a low-resource language.',
    metric: ['1,500', 'test sentences, every system re-scored with confidence intervals'], stack: ['Python', 'sacreBLEU', 'Gradio'] },
  { id: 'feeline', name: 'FeeLine', kind: 'Sports analytics · Valuation model', img: 'feeline', roles: ['data', 'ai', 'biz'],
    live: 'https://kevinbenii.github.io/feeline/', repo: null,
    text: 'Tracks football’s 50 most expensive transfers, 130 years of world-record fees and the women’s market, with a model that flags over- and under-priced deals. Openly licensed data only.',
    metric: ['20.5%', 'lower error than a median baseline, nested leave-one-out'], stack: ['Python', 'NumPy', 'Ridge regression', 'SVG'] },
]

const experience = [
  { when: 'Sep 2026 – Present', role: 'Web Development Intern', org: 'Blue Safe Homecare LLC', where: 'Conway, SC', tag: 'Internship',
    points: ['Build front-end pages and UI in HTML, CSS and JavaScript for the agency’s website, and test changes before production.',
      'Work with mobile and web developers on a consistent experience across desktop, iOS and Android.'] },
  { when: 'Jan 2026 – Present', role: 'Co-Founder and Web Developer', org: 'Webs by Ward', where: 'Raleigh, NC', tag: 'Business',
    points: ['Launched five Shopify stores for sneaker and resale startups, from requirements and pricing to SEO.',
      'Turn client requirements into business rules, with code reviews, documentation and CI/CD.'] },
  { when: 'Sep 2026 – Present', role: 'Scrum Master and Lead Developer', org: 'Hurricane Relief Management System', where: 'USC', tag: 'Team project', link: '#relief',
    points: ['Lead a 3-person Agile team; closed 27 major issues and drove approval of the database schema.',
      'Top contributor (85 of 218 commits): Java logic for hurricane-radius filtering, shelter check-in and password rules, plus JUnit tests and Javadoc.'] },
  { when: 'Sep 2026 – Present', role: 'Member, voice AI team', org: 'Gamecock AI & Machine Learning Association (GAMA)', where: 'USC', tag: 'AI',
    points: ['One of 8 builders of a voice AI roleplay tool for marketing students: scenario setup, live voice chat, transcript and scored feedback.',
      'Turned a grading rubric into weighted criteria that score AI responses for accuracy, performance and clarity.'] },
]

const leadership = [
  ['Recruitment Advisor (Rho Alpha)', 'USC Interfraternity Council', 'Mentor 35+ of 1,000+ potential new members; trained in ethical recruitment and conflict resolution.'],
  ['Diversity, Equity and Inclusion Chair', 'USC Sigma Phi Epsilon', 'Lead chapter-wide training and peer support with the executive board and campus groups.'],
]

const skills = [
  ['Languages', ['Python', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'HTML/CSS', 'Shell']],
  ['Data & ML', ['scikit-learn', 'LightGBM', 'dbt', 'DuckDB', 'OR-Tools', 'ArcGIS Online', 'Data visualization', 'Model evaluation']],
  ['AI', ['LLM APIs', 'Prompt design', 'Speech-to-text', 'Text-to-speech', 'Claude', 'ChatGPT', 'GitHub Copilot']],
  ['Web', ['React', 'React Router', 'Vite', 'Express', 'MongoDB', 'Leaflet', 'Shopify', 'SEO']],
  ['Practices', ['Agile/Scrum', 'Git & GitHub', 'GitHub Actions CI', 'Automated testing', 'GitHub Pages', 'Render', 'Figma']],
]

const certifications = [
  ['Anthropic', 'Claude Academy: Claude 101', 'Dec 2026'],
  ['Anthropic', 'Claude Academy: AI Fluency, Framework and Foundations', 'Dec 2026'],
  ['Google', 'Google AI Professional Certificate', 'Jul 2026'],
]

const honors = [
  ['2025–2026', 'South Carolina LIFE Scholarship (merit)'],
  ['2024', 'ArcGIS Online Competition, Top 4 in South Carolina'],
  ['High school', 'Computer Science Honor Society, National Honor Society'],
]

const coursework = ['Data Analytics', 'Software Design', 'Linear Algebra', 'Numerical Methods', 'Scientific Computing', 'Networking', 'Embedded Systems', 'Real-Time Software']

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const ext = (href, cls, label) => `<a class="${cls}" href="${href}" rel="noopener noreferrer">${label}</a>`
const roleLabel = (k) => roles.find((r) => r.key === k).short
const liveCount = projects.filter((p) => p.live).length

const card = (p) => `
          <article class="pf-card${p.featured ? ' pf-card--featured' : ''}" id="${p.id}" data-kb-project="${p.id}" data-roles="${p.roles.join(' ')}">
            <div class="pf-card__media">
              <img src="assets/projects/${p.img.includes('.') ? p.img : `${p.img}.webp`}" width="800" height="500" ${p.featured ? '' : 'loading="lazy" '}decoding="async" alt="${esc(p.imgAlt || `Screenshot of the ${p.name} app`)}">
              ${p.live ? '<span class="kb-pill kb-pill--good pf-card__status">Live demo</span>' : p.video ? '<span class="kb-pill kb-pill--neutral pf-card__status">Video demo</span>' : '<span class="kb-pill kb-pill--neutral pf-card__status">Demo coming soon</span>'}
            </div>
            <div class="pf-card__body">
              <span class="pf-card__kind">${esc(p.kind)}</span>
              <h3 class="pf-card__title">${esc(p.name)}</h3>${p.team ? `
              <p class="pf-card__team">${esc(p.team)}</p>` : ''}
              <p class="pf-card__text">${esc(p.text)}</p>
              <p class="pf-metric"><strong>${esc(p.metric[0])}</strong> <span>${esc(p.metric[1])}</span></p>
              <ul class="pf-stack" aria-label="Built with">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
              <p class="pf-card__roles"><span class="pf-visually-hidden">Fits: </span>${p.roles.map((r) => `<span>${esc(roleLabel(r))}</span>`).join('')}</p>
              <div class="pf-card__actions">${p.live ? `
                <a class="kb-btn kb-btn--primary kb-btn--sm" href="${p.live}">Open demo ${ARROW}</a>` : ''}${p.video ? `
                ${ext(p.video, 'kb-btn kb-btn--primary kb-btn--sm', `${esc(p.videoLabel)} ${EXT}`)}` : ''}${p.repo ? `
                ${ext(p.repo, 'kb-btn kb-btn--secondary kb-btn--sm', `${GH_ICON}Code`)}` : ''}
              </div>
            </div>
          </article>`

const filterInputs = [{ key: 'all', short: 'All projects' }, ...roles].map((r) => `
          <input type="radio" name="pf-filter" id="f-${r.key}" value="${r.key}"${r.key === 'all' ? ' checked' : ''}>
          <label for="f-${r.key}">${esc(r.short)}<span class="pf-count">${r.key === 'all' ? projects.length : projects.filter((p) => p.roles.includes(r.key)).length}</span></label>`).join('')

const roleCards = roles.map((r) => `
          <li class="pf-role" data-role="${r.key}">
            <h3>${esc(r.label)}</h3>
            <p>${esc(r.text)}</p>
            <p class="pf-role__projects">${projects.filter((p) => p.roles.includes(r.key)).map((p) => `<a href="#${p.id}">${esc(p.short || p.name)}</a>`).join('')}</p>
          </li>`).join('')

const expItems = experience.map((e) => `
          <li class="pf-exp">
            <div class="pf-exp__when"><span>${esc(e.when)}</span><span class="kb-pill kb-pill--neutral">${esc(e.tag)}</span></div>
            <div class="pf-exp__body">
              <h3>${esc(e.role)}</h3>
              <p class="pf-exp__org">${e.link ? `<a href="${e.link}">${esc(e.org)}</a>` : esc(e.org)} · ${esc(e.where)}</p>
              <ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
          </li>`).join('')

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'self'; form-action 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>Kevin Beni · AI, data and software portfolio</title>
  <meta name="description" content="Kevin Beni, Computer Information Systems student at the University of South Carolina. Projects in machine learning, data analytics, optimization and voice AI, with live demos and measured results.">
  <link rel="canonical" href="${SITE}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE}">
  <meta property="og:title" content="Kevin Beni · AI, data and software portfolio">
  <meta property="og:description" content="${projects.length} projects in machine learning, data analytics, optimization and voice AI, with live demos and measured results.">
  <meta property="og:image" content="${SITE}assets/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0b1220">
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="preload" href="kb/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="kb/kb.css">
  <link rel="stylesheet" href="site.css">
</head>
<body class="kb">
  <a class="kb-skip" href="#main">Skip to content</a>
  <header class="kb-header pf-header">
    <div class="kb-header__inner">
      <a class="kb-brand" href="./"><span class="kb-mark" aria-hidden="true">KB</span><span class="kb-brand__name">Kevin Beni</span></a>
      <nav class="kb-nav pf-nav" aria-label="Main">
        <a href="#work">Work</a>
        <a href="#experience">Experience</a>
        <a class="pf-nav__wide" href="#skills">Skills</a>
        <a class="pf-nav__wide" href="#education">Education</a>
        ${ext(LINKEDIN, 'pf-nav__wide', 'LinkedIn')}
        <a class="kb-nav__cta" href="#contact">Contact</a>
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="pf-hero" aria-labelledby="hero-title">
      <div class="kb-container pf-hero__grid">
        <div>
          <p class="pf-hero__eyebrow"><span class="pf-hero__dot" aria-hidden="true"></span>Open to internships</p>
          <h1 class="pf-hero__title" id="hero-title">Kevin Beni</h1>
          <p class="pf-hero__tagline">I build data and AI products that solve <span>real problems</span>.</p>
          <p class="pf-hero__lede">Computer Information Systems student at the University of South Carolina, aiming at AI strategy, technology consulting, data analytics and software engineering. Every project below comes with a live demo, a video or a reproducible benchmark, plus tests and honest metrics.</p>
          <div class="pf-hero__actions">
            <a class="kb-btn kb-btn--primary" href="#work">See my work ${ARROW}</a>
            <a class="kb-btn kb-btn--secondary" href="${RESUME}" download type="application/pdf">${DL}Resume (PDF)</a>
            ${ext(LINKEDIN, 'kb-btn kb-btn--secondary', `LinkedIn ${EXT}`)}
            ${ext(GH, 'kb-btn kb-btn--secondary', `${GH_ICON}GitHub`)}
          </div>
        </div>
        <aside class="pf-snapshot" aria-label="At a glance">
          <div class="pf-profile">
            <img class="pf-profile__photo" src="assets/kevin-beni.webp" width="480" height="480" decoding="async" alt="Headshot of Kevin Beni in a navy suit and red tie">
            <div>
              <p class="pf-profile__name">Kevin Beni</p>
              <p class="pf-profile__role">B.S. Computer Information Systems · University of South Carolina</p>
              ${ext(LINKEDIN, 'pf-profile__link', `linkedin.com/in/kevinbeni ${EXT}`)}
            </div>
          </div>
          <dl class="pf-facts">
            <div><dt>Projects</dt><dd>${projects.length}</dd></div>
            <div><dt>Live demos</dt><dd>${liveCount}</dd></div>
            <div><dt>GPA</dt><dd>3.5</dd></div>
            <div><dt>Graduating</dt><dd>May 2029</dd></div>
          </dl>
          <ul class="pf-snapshot__list">
            <li><strong>Now</strong> Web Development Intern, Blue Safe Homecare</li>
            <li><strong>Founder</strong> Webs by Ward, 5 Shopify stores launched</li>
            <li><strong>Award</strong> ArcGIS Online Competition, Top 4 in SC</li>
            <li><strong>Certified</strong> Google AI Professional · Anthropic AI Fluency</li>
          </ul>
        </aside>
      </div>
    </section>

    <section class="pf-results" aria-label="Results at a glance">
      <div class="kb-container">
        <ul class="pf-results__list">
          <li><strong>0.962</strong><span>AUC, hurricane risk model on held-out states</span></li>
          <li><strong>+4.7 pts</strong><span>visit coverage from CareMatch’s optimizer</span></li>
          <li><strong>323</strong><span>JUnit tests on the team relief app</span></li>
          <li><strong>5</strong><span>Shopify stores launched for clients</span></li>
        </ul>
      </div>
    </section>

    <section class="kb-container pf-section" id="focus" aria-labelledby="focus-title">
      <p class="kb-eyebrow">What I bring</p>
      <h2 class="pf-section__title" id="focus-title">Four ways I can help a team</h2>
      <ul class="pf-roles">${roleCards}
      </ul>
    </section>

    <section class="pf-band" id="work" aria-labelledby="work-title">
      <div class="kb-container pf-section">
        <div class="pf-section__head">
          <div>
            <p class="kb-eyebrow">Selected work</p>
            <h2 class="pf-section__title" id="work-title">Projects</h2>
            <p class="pf-section__lede">Each project has a measured result. Filter by the kind of role you are hiring for.</p>
          </div>
        </div>
        <div class="pf-work">
          <fieldset class="pf-filter">
            <legend class="pf-visually-hidden">Filter projects by focus</legend>${filterInputs}
          </fieldset>
          <div class="pf-grid">${projects.map(card).join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="kb-container pf-section" id="experience" aria-labelledby="experience-title">
      <p class="kb-eyebrow">Experience</p>
      <h2 class="pf-section__title" id="experience-title">Work, teams and leadership</h2>
      <ol class="pf-timeline">${expItems}
      </ol>
      <h3 class="pf-subhead">Leadership</h3>
      <ul class="pf-lead">${leadership.map(([r, o, t]) => `
        <li class="kb-card kb-card--flat"><strong>${esc(r)}</strong><span class="pf-lead__org">${esc(o)}</span><span>${esc(t)}</span></li>`).join('')}
      </ul>
    </section>

    <section class="pf-band" id="skills" aria-labelledby="skills-title">
      <div class="kb-container pf-section">
        <p class="kb-eyebrow">Toolkit</p>
        <h2 class="pf-section__title" id="skills-title">Skills</h2>
        <div class="pf-skills">${skills.map(([g, items]) => `
          <div class="pf-skills__group">
            <h3>${esc(g)}</h3>
            <ul class="pf-stack">${items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="kb-container pf-section" id="education" aria-labelledby="education-title">
      <p class="kb-eyebrow">Education</p>
      <h2 class="pf-section__title" id="education-title">Education, certifications and honors</h2>
      <div class="pf-edu">
        <div class="pf-edu__main">
        <div class="kb-card pf-edu__school">
          <h3>University of South Carolina</h3>
          <p class="pf-exp__org">Molinaroli College of Engineering and Computing · Columbia, SC</p>
          <p><strong>B.S. Computer Information Systems</strong>, minor in Business Information Management</p>
          <p class="pf-edu__meta"><span>Expected May 2029</span><span>GPA 3.5 / 4.0</span></p>
          <h4>Relevant coursework</h4>
          <ul class="pf-stack">${coursework.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
        </div>
          <div class="pf-course">
            <a class="kb-card pf-course__item" href="csce242/">
              <strong>CSCE 242 · Web Development ${ARROW}</strong>
              <span>Assignments, exercises and the K-AI semester project, from wireframes to build.</span>
            </a>
            <a class="kb-card pf-course__item" href="csce190/">
              <strong>CSCE 190 · User-centered design ${ARROW}</strong>
              <span>Problem statement, affinity diagram and app concept sketches.</span>
            </a>
          </div>
        </div>
        <div class="pf-edu__side">
          <div class="kb-card">
            <h3>Certifications</h3>
            <ul class="pf-certs">${certifications.map(([org, t, d]) => `<li><strong>${esc(t)}</strong><span>${esc(org)}${d ? ` · ${esc(d)}` : ''}</span></li>`).join('')}</ul>
            ${ext(`${LINKEDIN}/details/certifications/`, 'pf-textlink', `Verify on LinkedIn ${EXT}`)}
            <h3 class="pf-edu__h3">Honors</h3>
            <ul class="pf-honors">${honors.map(([y, t]) => `<li><span>${esc(y)}</span>${esc(t)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>
    </section>

    <section class="pf-contact" id="contact" aria-labelledby="contact-title">
      <div class="kb-container">
        <h2 id="contact-title">Hiring for an internship?</h2>
        <p>I am looking for roles in AI strategy, technology consulting, data analytics and software engineering. Email me or message me on LinkedIn.</p>
        <div class="pf-hero__actions">
          <a class="kb-btn kb-btn--primary" href="mailto:kevinbeni326@gmail.com">Email me</a>
          <a class="kb-btn kb-btn--secondary" href="${RESUME}" download type="application/pdf">${DL}Download resume</a>
          ${ext(LINKEDIN, 'kb-btn kb-btn--secondary', `LinkedIn ${EXT}`)}
          ${ext(GH, 'kb-btn kb-btn--secondary', `${GH_ICON}See the code`)}
        </div>
      </div>
    </section>
  </main>

  <footer class="kb-footer">
    <div class="kb-footer__inner">
      <div>
        <h2>Kevin Beni</h2>
        <p>Computer Information Systems at the University of South Carolina. Building data and AI products for AI strategy, consulting, analytics and engineering teams.</p>
      </div>
      <div class="pf-footer__cols">
        <nav aria-label="Projects">
          <h2>Projects</h2>
          <ul class="kb-footer__projects">${projects.map((p) => `<li><i class="kb-dot kb-dot--${p.id}" aria-hidden="true"></i><a href="#${p.id}">${esc(p.short || p.name)}</a></li>`).join('')}</ul>
        </nav>
        <nav aria-label="Contact">
          <h2>Contact</h2>
          <ul class="pf-footer__list">
            <li><a href="mailto:kevinbeni326@gmail.com">Email</a></li>
            <li>${ext(LINKEDIN, '', 'LinkedIn')}</li>
            <li>${ext(GH, '', 'GitHub')}</li>
            <li><a href="${RESUME}">Resume (PDF)</a></li>
          </ul>
        </nav>
      </div>
    </div>
    <div class="kb-footer__bar">
      <div>
        <span>© ${new Date().getFullYear()} Kevin Beni. All rights reserved.</span>
        <nav aria-label="Footer">
          <a href="#main">Back to top</a>
          ${ext(`${GH}/kevinbenii.github.io/blob/main/LEGAL.md`, '', 'Licenses')}
        </nav>
      </div>
    </div>
  </footer>
</body>
</html>
`
writeFileSync(new URL('../index.html', import.meta.url), html.replace(/ class=""/g, ''))
console.log('wrote index.html')
