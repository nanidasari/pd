# Pixcel Studios — website

A static, dependency-free site (HTML, CSS, vanilla JS). No build step.

## Run locally
Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

## Deploy
Upload the whole folder to any static host (Netlify drop, GitHub Pages, Vercel, etc.).

## Edit content
All copy is written directly in `index.html`:
- Services, work, testimonials, team: the cards in their sections.
- Project details (shown in the lightbox): the `<template>` inside each `.project` button.
- Contact email: search for `pixcelbussiness@gmail.com`.
- Social links: the footer.

## Images
- `assets/work/` project images (`nova-coffee.svg` is the original placeholder graphic)
- `assets/team/` founder and team photos
- `assets/logo/` logo and favicon

## Interactions
- Custom cursor, pointer-follow glow and click ripple (mouse users only)
- Mouse-driven depth on hero layers, orb and frames
- Scroll parallax on images, hero copy and CTA glow
- 3D tilt and spotlight on cards
- Magnetic buttons, pointer-repelled particle field, scrolling statement reveal
- Work filter and lightbox
- Reduced motion: animations are turned off for users who prefer it

## Netlify
netlify.toml and package.json are set to: build command `npm run build`, publish directory `dist`.
`npm run build` copies index.html and assets/ into dist/ with no dependencies to install.
