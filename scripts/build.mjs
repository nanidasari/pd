// Builds the public site from the CMS content files into dist/.
// Uses only Node's built-in modules, so Netlify needs no install step.
import { readFileSync, readdirSync, cpSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const readDir = (d) =>
  readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => read(join(d, f)));

const settings = read("content/settings.json");
const home = read("content/pages/home.json");
const about = read("content/pages/about.json");
const portfolio = readDir("content/portfolio");
const services = readDir("content/services")
  .filter((s) => s.enabled !== false)
  .sort((a, b) => String(a.number).localeCompare(String(b.number)));
const testimonials = readDir("content/testimonials");
const team = readDir("content/team").filter((t) => t.enabled !== false);

const EMAIL = settings.email || "hello@pixcelstudio.com";
const STUDIO = settings.studio_name || "Pixcel Studios";

/* ---------- helpers ---------- */
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Splits text so the last `n` words get the gradient <em> treatment.
const emTail = (text, n, sep = "<br />") => {
  const words = String(text || "").split(" ");
  if (words.length <= n) return `<em>${esc(text)}</em>`;
  return `${esc(words.slice(0, -n).join(" "))}${sep}<em>${esc(words.slice(-n).join(" "))}</em>`;
};

// Minimal markdown: paragraphs and **bold** only (what the CMS produces here).
const md = (body) =>
  String(body || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, " ")}</p>`)
    .join("");

const mailto = `mailto:${EMAIL}`;
// Header wordmark: "Pixcel Studios" -> ["PIXCEL", "STUDIOS"]
const wordmark = [STUDIO.split(" ")[0].toUpperCase(), (STUDIO.split(" ")[1] || "").toUpperCase()];

/* ---------- shared chrome ---------- */
function header(active) {
  const link = (href, label, key) =>
    `<a href="${href}"${active === key ? ' class="active" aria-current="page"' : ""}>${label}</a>`;
  return `
  <header class="nav" id="nav">
    <a href="/" class="logo" aria-label="${esc(STUDIO)} home">
      <img src="/assets/logo/pixcel-logo.png" alt="" width="34" height="48" />
      <span class="wordmark">${esc(wordmark[0])}<span>${esc(wordmark[1])}</span></span>
    </a>
    <button class="menu-btn" id="menuBtn" aria-label="Toggle menu" aria-expanded="false" aria-controls="navLinks">
      <span></span><span></span>
    </button>
    <nav class="nav-links" id="navLinks">
      ${link("/#work", "Work", "work")}
      ${link("/#services", "Services", "services")}
      ${link("/#team", "Team", "team")}
      ${link("/about.html", "About", "about")}
      <a class="nav-cta magnetic" href="${mailto}">Start a project</a>
    </nav>
  </header>`;
}

function footer() {
  return `
  <footer class="footer">
    <div class="footer-top">
      <div>
        <div class="footer-brand">${esc(STUDIO)}</div>
        <p>${esc(settings.footer_line)}</p>
      </div>
      <div class="footer-links">
        ${settings.instagram ? `<a href="${esc(settings.instagram)}" target="_blank" rel="noreferrer">Instagram</a>` : ""}
        ${settings.behance ? `<a href="${esc(settings.behance)}" target="_blank" rel="noreferrer">Behance</a>` : ""}
        ${settings.linkedin ? `<a href="${esc(settings.linkedin)}" target="_blank" rel="noreferrer">LinkedIn</a>` : ""}
        <a href="${mailto}">Email</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span id="year">${new Date().getFullYear()}</span> ${esc(STUDIO)}</span>
      <span>Made with intention.</span>
    </div>
  </footer>

  <dialog class="lightbox" id="lightbox" aria-labelledby="lbTitle">
    <button class="lb-close" id="lbClose" aria-label="Close">×</button>
    <div class="lb-media"><img id="lbImg" alt="" /></div>
    <div class="lb-body">
      <span class="kicker" id="lbCat"></span>
      <h3 id="lbTitle"></h3>
      <div id="lbText"></div>
    </div>
  </dialog>`;
}

// CTA title: first two words plain, the rest in the gradient.
function ctaTitle(text) {
  const words = String(text || "").split(" ");
  return `${esc(words.slice(0, 2).join(" "))} <em>${esc(words.slice(2).join(" "))}</em>`;
}

function cta() {
  return `
    <section class="cta" id="contact">
      <div class="cta-glow" data-speed="-0.2" aria-hidden="true"></div>
      <span class="kicker reveal">HAVE A PROJECT?</span>
      <h2 class="reveal">${ctaTitle(home.cta_title)}</h2>
      <a class="btn primary big magnetic reveal" href="${mailto}">${esc(home.cta_email || EMAIL)} <span aria-hidden="true">↗</span></a>
    </section>`;
}

function page({ title, description, active, body }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="icon" href="${esc(settings.favicon || "/assets/logo/favicon.png")}" type="image/png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/css/styles.css" />
</head>
<body>
  <div class="cursor-dot" aria-hidden="true"></div>
  <div class="cursor-ring" aria-hidden="true"></div>
  <div class="pointer-glow" aria-hidden="true"></div>
${header(active)}
  <main>${body}
  </main>
${footer()}
  <script src="/assets/js/main.js"></script>
</body>
</html>
`;
}

/* ---------- home ---------- */
function homeBody() {
  const services_html = services.map((s) => `
        <article class="glass tilt service-card reveal">
          <span class="num">${esc(s.number)}</span>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
          <a href="${mailto}">Explore service <span aria-hidden="true">↗</span></a>
        </article>`).join("");

  const filters = ["All", ...new Set(portfolio.map((p) => p.category).filter(Boolean))];
  const SPANS = [7, 5, 5, 7];
  const projects = portfolio.map((p, i) => `
        <button class="project span-${SPANS[i % 4]} reveal" data-cat="${esc(p.category)}" data-title="${esc(p.title)}" aria-label="View ${esc(p.title)}">
          <div class="project-media"><img data-parallax src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" /></div>
          <div class="project-meta"><div><span class="cat">${esc(p.category)}</span><h3>${esc(p.title)}</h3><small>${esc(p.tag)}</small></div><span class="arrow" aria-hidden="true">↗</span></div>
          <template>${md(p.body)}</template>
        </button>`).join("");

  const quotes = testimonials.map((t) => `
        <blockquote class="glass tilt quote-card reveal">
          <span class="qmark" aria-hidden="true">“</span>
          <p>${esc(String(t.quote || "").replace(/^[“"]|[”"]$/g, ""))}</p>
          <footer><strong>${esc(t.name)}</strong><small>${esc(t.role)}</small></footer>
        </blockquote>`).join("");

  const teamHtml = team.map((m) => `
        <article class="glass tilt team-card reveal">
          <div class="team-media"><img data-parallax src="${esc(m.image)}" alt="${esc(m.name)}" loading="lazy" /></div>
          <div class="team-meta">
            <strong>${esc(m.name)}</strong>
            <small>${esc(m.role)}</small>
            ${m.bio ? `<p>${esc(m.bio)}</p>` : ""}
          </div>
        </article>`).join("");

  const st = String(home.statement || "");
  const cut = st.indexOf(". ");
  const stFirst = cut >= 0 ? st.slice(0, cut + 1) : st;
  const stRest = cut >= 0 ? st.slice(cut + 2) : "";

  return `
    <section class="hero" id="top">
      <canvas class="hero-canvas" id="heroCanvas" aria-hidden="true"></canvas>
      <div class="aurora a1" data-depth="-40"></div>
      <div class="aurora a2" data-depth="34"></div>
      <div class="aurora a3" data-depth="-22"></div>

      <div class="hero-inner">
        <div class="hero-copy" data-speed="-0.06">
          <p class="eyebrow reveal-up"><span class="dot"></span>${esc(home.hero_eyebrow)}</p>
          <h1 class="hero-title reveal-up">${heroTitle(home.hero_title)}</h1>
          <p class="hero-sub reveal-up">${esc(home.hero_description)}</p>
          <div class="hero-actions reveal-up">
            <a class="btn primary magnetic" href="#work">Explore our work <span aria-hidden="true">→</span></a>
            <a class="btn ghost magnetic" href="${mailto}">Tell us your idea</a>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="orbit orbit-a" data-depth="18"></div>
          <div class="orbit orbit-b" data-depth="-14"></div>
          <div class="orb" data-depth="30">
            <img src="/assets/logo/pixcel-logo.png" alt="" />
            <small>CREATIVE<br />SYSTEMS</small>
          </div>
          <span class="chip chip-1" data-depth="-36">BRANDING</span>
          <span class="chip chip-2" data-depth="44">PACKAGING</span>
          <span class="chip chip-3" data-depth="-28">SOCIAL</span>
        </div>
      </div>

      <a class="scroll-cue" href="#marquee" aria-label="Scroll to content">Scroll <span>↓</span></a>
    </section>

    <section class="marquee" id="marquee" aria-hidden="true">
      <div class="marquee-track">
        <span>BRANDING ✦ PACKAGING ✦ SOCIAL ✦ ART DIRECTION ✦ STRATEGY ✦ CAMPAIGNS ✦ DECKS ✦</span>
        <span>BRANDING ✦ PACKAGING ✦ SOCIAL ✦ ART DIRECTION ✦ STRATEGY ✦ CAMPAIGNS ✦ DECKS ✦</span>
      </div>
    </section>

    <section class="section" id="services">
      <div class="section-head reveal">
        <div>
          <span class="kicker">01 / WHAT WE DO</span>
          <h2>Small studio.<br /><em>Big visual energy.</em></h2>
        </div>
        <p>We combine strategy, design and motion-minded thinking to make brands feel unmistakably themselves.</p>
      </div>
      <div class="service-grid">${services_html}
      </div>
    </section>

    <section class="section" id="work">
      <div class="section-head reveal">
        <div>
          <span class="kicker">02 / SELECTED WORK</span>
          <h2>Made to be<br /><em>noticed.</em></h2>
        </div>
        <div class="filters" role="group" aria-label="Filter projects" id="filters">
          ${filters.map((f, i) => `<button class="${i === 0 ? "active" : ""}" data-filter="${esc(f)}">${esc(f)}</button>`).join("")}
        </div>
      </div>
      <div class="work-grid" id="workGrid">${projects}
      </div>
    </section>

    <section class="statement" id="statement">
      <div class="statement-inner">
        <span class="kicker reveal">A POINT OF VIEW</span>
        <h2 class="statement-text" id="statementText">
          <span class="s-line">${esc(stFirst)}</span>
          ${stRest ? `<span class="s-line"><em>${esc(stRest)}</em></span>` : ""}
        </h2>
      </div>
    </section>

    <section class="section" id="kind-words">
      <div class="section-head reveal">
        <div>
          <span class="kicker">03 / KIND WORDS</span>
          <h2>People we’ve<br /><em>worked with.</em></h2>
        </div>
      </div>
      <div class="quote-grid">${quotes}
      </div>
    </section>

    <section class="section" id="team">
      <div class="section-head reveal">
        <div>
          <span class="kicker">THE TEAM</span>
          <h2>People behind<br /><em>the pixels.</em></h2>
        </div>
      </div>
      <div class="team-grid">${teamHtml}
      </div>
    </section>
${cta()}`;
}

// Hero title: last two words get the gradient, each part on its own line.
function heroTitle(text) {
  const words = String(text || "").split(" ");
  const head = words.slice(0, -2).join(" ");
  const tail = words.slice(-2).join(" ");
  return `<span class="line">${esc(head)}</span><span class="line"><em>${esc(tail)}</em></span>`;
}

/* ---------- about ---------- */
function aboutBody() {
  return `
    <section class="section about" id="about">
      <div class="about-head reveal">
        <span class="kicker">${esc(about.eyebrow)}</span>
        <h2>${emTail(about.title, 3)}</h2>
        <p class="lead">${esc(about.intro)}</p>
      </div>

      <div class="about-layout">
        <div class="about-media reveal">
          <div class="frame" data-depth="-10">
            <img data-parallax src="${esc(about.founder_photo)}" alt="${esc(about.founder_name)}, ${esc(STUDIO)} founder" loading="lazy" />
          </div>
          <div class="glass badge" data-depth="26">
            <strong>${esc(about.founder_name)}</strong>
            <small>${esc(about.founder_role)}</small>
          </div>
        </div>

        <div class="about-copy reveal">
          <span class="kicker">THE STUDIO</span>
          <h3>${esc(about.studio_heading)}</h3>
          <p>${esc(about.paragraph_1)}</p>
          <p>${esc(about.paragraph_2)}</p>
          <a class="btn primary magnetic" href="${mailto}">Start a conversation <span aria-hidden="true">→</span></a>
        </div>
      </div>

      <div class="founder glass reveal">
        <div>
          <span class="kicker">THE FOUNDER</span>
          <h3>${esc(about.founder_name)}</h3>
          <p>${esc(about.founder_bio)}</p>
        </div>
        <div class="founder-role">
          <strong>${esc(about.founder_role)}</strong>
        </div>
      </div>
    </section>
${cta()}`;
}

/* ---------- build ---------- */
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });

writeFileSync(
  "dist/index.html",
  page({
    title: settings.seo_title || STUDIO,
    description: settings.seo_description || "",
    active: "home",
    body: homeBody(),
  })
);
writeFileSync(
  "dist/about.html",
  page({
    title: `About — ${STUDIO}`,
    description: about.intro || settings.seo_description || "",
    active: "about",
    body: aboutBody(),
  })
);

cpSync("assets", "dist/assets", { recursive: true });
cpSync("admin", "dist/admin", { recursive: true });
console.log("Built dist/index.html, dist/about.html, assets and admin.");
