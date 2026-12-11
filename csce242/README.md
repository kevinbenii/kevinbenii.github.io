# CSCE 242 · Web Applications

Kevin Beni's course portfolio for CSCE 242 at the University of South Carolina (Fall 2026).

**Live page:** https://kevinbenii.github.io/csce242/

The course covers front-end and back-end web development: HTML, CSS, JavaScript and JSON, then React, Node.js, Express and MongoDB.

## Semester project: K-AI

A directory of AI tools, built in 14 parts. It started as a proposal and Figma wireframes, became a static HTML and CSS site, and ended as a React app with an Express API and MongoDB database supporting full CRUD.

| | |
|---|---|
| Live site | https://kevinbenii.github.io/k-ai/ |
| API (Render) | https://setup-qe5y.onrender.com/ |
| Front-end code | https://github.com/kevinbenii/k-ai |
| Back-end code | https://github.com/kevinbenii/setup |

Parts 1 to 7 (proposal, wireframes and the HTML/CSS/JavaScript site) live in [`projects/`](projects/). Parts 8 to 14 (React, Express and MongoDB) live in the two repositories above.

## What's in this folder

| Folder | Contents |
|---|---|
| [`assignments/`](assignments/) | Weekly assignments: HTML, CSS, page layout, flexbox, and JavaScript buttons, conditionals, loops, arrays and classes |
| [`exercises/`](exercises/) | In-class exercises: HTML, CSS, flexbox and JavaScript |
| [`projects/`](projects/) | K-AI parts 1 to 7 |
| [`images/`](images/) | Screenshots used on the course page |
| `index.html`, `styles.css` | The course portfolio page |

## Run it locally

No build step. Serve the repository root and open `/csce242/`:

```
python -m http.server 8000
```

Then visit http://localhost:8000/csce242/.
