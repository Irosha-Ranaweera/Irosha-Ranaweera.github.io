# Irosha-Ranaweera.github.io

Source for my portfolio site: **https://irosha-ranaweera.github.io**

Plain HTML, CSS and JavaScript with no framework or build step. GitHub Pages serves the files in `main` as they are.

## Structure

| Path | What it is |
|---|---|
| `index.html` | Home page: hero, projects, experience, skills, education, about, contact |
| `projects/*.html` | One case-study page per project |
| `assets/css/style.css` | Design system: colour tokens (dark and light), components, layouts |
| `assets/js/main.js` | Theme switch, menu, scroll reveal, filters, stepper, charts, optional files |
| `assets/audio/` | Audio samples for the SpeechT5 project |
| `assets/docs/` | Project report PDFs. Links appear automatically when a file exists. The CV is shared on request by email |
| `404.html` | Not-found page |

## Adding a project

1. Copy an existing page in `projects/` and change the text. Each page follows the same order: summary, key results, how it works, results, contribution, limitations, technical details.
2. Add a card to the `project-grid` in `index.html` (or a `<details class="disclosure">` under "More projects"). Set `data-cats` to one or more of `ml`, `genai`, `cv`, `industry` so the filters include it.
3. Update the "projects" count in the stats strip.

## Components (no JavaScript needed per page)

- **Charts:** a `.chart` element with `data-chart="bars"`, `"dumbbell"`, `"segbar"` or `"cm"` and the data in a child `<script type="application/json">`. See the existing pages for the format.
- **Stepper:** `data-stepper` with `role="tab"` buttons and matching `role="tabpanel"` panels.
- **Optional files:** `data-optional-file="path.pdf"`. The link is hidden, or switched to `data-fallback-href`, when the file is missing.
- **Fade-in:** add the class `reveal` (and optionally `d1`–`d3` for a small delay).

## Preview locally

Run `python -m http.server` in this folder and open http://localhost:8000.

## After changing the CSS or JavaScript

Every page loads `style.css?v=...` and `main.js?v=...`. Change the `v=` value on all pages whenever you edit those files, so browsers fetch the new version instead of a cached copy (GitHub Pages lets browsers cache files for 10 minutes).
