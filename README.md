# Pixcel Studios — website with Decap CMS

Pages: `index.html` (home: hero, services, work, statement, kind words, team, contact) and `about.html` (about and founder).
Everything on both pages is filled from the JSON files in `content/`.

## Editing content
Open `/admin/` on the live site and log in with Netlify Identity.
- **Portfolio, Testimonials, Services, Team**: add, edit or delete entries.
- **Pages**: Home page and About page text.
- **Global Settings**: studio name, email, social links, footer, SEO, favicon.

Publish in the CMS. Netlify rebuilds the site (about 1 minute), then the change is live.

## One-time Netlify setup
1. Deploy the repo from GitHub (continuous deployment, not drag-and-drop).
2. Site settings → Identity → **Enable Identity**.
3. Identity → Services → **Enable Git Gateway**.
4. Identity → Invite users (the people who should edit content).

## Local preview
    npm run build
    cd dist && python3 -m http.server 8000
Then open http://localhost:8000 (the CMS needs the live site and Netlify Identity).

## Build
`netlify.toml` and `package.json` run `npm run build` (`scripts/build.mjs`) and publish `dist/`.
The build uses only Node's built-in modules, so it needs no install step.

## Images
Upload images through the CMS; they are stored in `assets/uploads/`.
Existing project, team and logo images are in `assets/work/`, `assets/team/` and `assets/logo/`.
