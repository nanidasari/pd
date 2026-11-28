/* Pixcel Studios — interactions: pointer events, parallax, reveals, work filter + lightbox */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Nav: scrolled state + mobile menu ---------- */
  const nav = $("#nav");
  const menuBtn = $("#menuBtn");
  const navLinks = $("#navLinks");

  const onNavScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onNavScroll, { passive: true });
  onNavScroll();

  menuBtn.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  $$("a", navLinks).forEach((a) =>
    a.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    })
  );

  /* ---------- Custom cursor + pointer glow (fine pointers only) ---------- */
  if (finePointer && !reduceMotion) {
    document.body.classList.add("has-cursor");
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    const glow = $(".pointer-glow");
    const pos = { x: -200, y: -200 };
    const ringPos = { x: -200, y: -200 };
    const glowPos = { x: -200, y: -200 };
    let seen = false;

    window.addEventListener("pointermove", (e) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!seen) { seen = true; ringPos.x = glowPos.x = pos.x; ringPos.y = glowPos.y = pos.y; }
      dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

      const t = e.target;
      const isView = t.closest && t.closest(".project");
      const isHover = t.closest && t.closest("a, button, .magnetic, .filters button");
      document.body.classList.toggle("cursor-view", !!isView);
      document.body.classList.toggle("cursor-hover", !isView && !!isHover);
    }, { passive: true });

    window.addEventListener("pointerdown", () => {
      document.body.classList.add("cursor-down");
    });
    window.addEventListener("pointerup", () => {
      document.body.classList.remove("cursor-down");
    });
    document.addEventListener("pointerleave", () => {
      document.body.classList.remove("cursor-hover", "cursor-view");
    });
  }

  /* Pointer position normalised to -1..1, shared with every [data-depth] layer */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const depthEls = $$("[data-depth]");
  depthEls.forEach((el) => el.style.setProperty("--d", el.dataset.depth));

  /* ---------- Scroll parallax targets ---------- */
  const speedEls = $$("[data-speed]");
  const imgEls = $$("[data-parallax]");

  const measure = () => {
    const vh = window.innerHeight;
    const vc = vh / 2;

    speedEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const center = r.top + r.height / 2 - vc;
      const speed = parseFloat(el.dataset.speed) || 0;
      el.style.transform = `translate3d(0, ${(center * -speed).toFixed(2)}px, 0)`;
    });

    imgEls.forEach((img) => {
      const box = img.parentElement.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) return;
      const center = box.top + box.height / 2 - vc;
      const max = box.height * 0.09;
      const y = clamp(-center * 0.12, -max, max);
      img.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(1.2)`;
    });

    updateStatement(vh);
  };

  /* ---------- Statement: words light up as you scroll ---------- */
  const statement = $("#statement");
  const statementText = $("#statementText");
  const words = [];
  if (statementText) {
    $$(".s-line", statementText).forEach((line) => {
      const text = line.textContent.trim();
      const isEm = !!line.querySelector("em");
      line.innerHTML = "";
      const target = isEm ? document.createElement("em") : line;
      text.split(" ").forEach((w, i, arr) => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = w;
        target.appendChild(span);
        words.push(span);
        if (i < arr.length - 1) target.appendChild(document.createTextNode(" "));
      });
      if (isEm) line.appendChild(target);
    });
  }

  function updateStatement(vh) {
    if (!statement || !words.length) return;
    if (reduceMotion) { words.forEach((w) => w.classList.add("lit")); return; }
    const r = statement.getBoundingClientRect();
    const progress = clamp((vh * 0.85 - r.top) / (r.height * 0.7), 0, 1);
    const lit = Math.round(progress * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < lit));

    const big = $(".statement-text", statement);
    if (big) {
      big.style.transform = `translate3d(${(-(progress - 0.5) * 40).toFixed(1)}px, 0, 0)`;
    }
  }

  let ticking = false;
  const requestMeasure = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { ticking = false; measure(); });
    }
  };
  if (!reduceMotion) window.addEventListener("scroll", requestMeasure, { passive: true });
  window.addEventListener("resize", requestMeasure);
  measure();

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Mouse loop: layered depth, aurora, lerped pointer vars ---------- */
  let rafId = 0;
  const frame = () => {
    mouse.x = lerp(mouse.x, mouse.tx, 0.06);
    mouse.y = lerp(mouse.y, mouse.ty, 0.06);
    root.style.setProperty("--mx", mouse.x.toFixed(4));
    root.style.setProperty("--my", mouse.y.toFixed(4));

    if (finePointer && !reduceMotion) {
      const ring = $(".cursor-ring");
      const glow = $(".pointer-glow");
      const dot = $(".cursor-dot");
      if (dot) {
        // ring + glow follow with easing
        if (ring) {
          const rx = parseFloat(ring.dataset.x || "-200");
          const ry = parseFloat(ring.dataset.y || "-200");
          const nx = lerp(rx, lastPointer.x, 0.2);
          const ny = lerp(ry, lastPointer.y, 0.2);
          ring.dataset.x = nx; ring.dataset.y = ny;
          ring.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
        }
        if (glow) {
          const gx = parseFloat(glow.dataset.x || "-400");
          const gy = parseFloat(glow.dataset.y || "-400");
          const nx = lerp(gx, lastPointer.x, 0.08);
          const ny = lerp(gy, lastPointer.y, 0.08);
          glow.dataset.x = nx; glow.dataset.y = ny;
          glow.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
        }
      }
    }

    particles.step();
    rafId = requestAnimationFrame(frame);
  };
  const lastPointer = { x: -200, y: -200 };
  window.addEventListener("pointermove", (e) => { lastPointer.x = e.clientX; lastPointer.y = e.clientY; }, { passive: true });
  if (!reduceMotion) rafId = requestAnimationFrame(frame);
  else root.style.setProperty("--mx", "0");

  /* ---------- Tilt + spotlight on cards (pointer events) ---------- */
  $$(".tilt").forEach((card) => {
    if (!finePointer) return;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });

  /* Spotlight on the work cards and team cards too */
  $$(".project, .team-card").forEach((card) => {
    if (!finePointer) return;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--gx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    });
  });

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        btn.style.transform = `translate3d(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  /* ---------- Hero particle field, repelled by the pointer ---------- */
  const particles = (() => {
    const canvas = $("#heroCanvas");
    if (!canvas || reduceMotion) return { step() {} };
    const ctx = canvas.getContext("2d");
    const hero = canvas.parentElement;
    const pointer = { x: -9999, y: -9999 };
    let list = [];
    let w = 0, h = 0, dpr = 1;
    const colors = ["#ff70d0", "#8e7cff", "#63e6ff"];

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.floor(w / 18), 26, 70);
      list = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: 0.8 + Math.random() * 1.8, c: colors[i % colors.length], a: 0.25 + Math.random() * 0.5,
      }));
    };
    build();
    window.addEventListener("resize", build);
    window.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    }, { passive: true });
    window.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; });

    return {
      step() {
        if (!w) return;
        ctx.clearRect(0, 0, w, h);
        for (const p of list) {
          const dx = p.x - pointer.x, dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 22000) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / 148) * 0.09;
            p.vx += (dx / d) * f; p.vy += (dy / d) * f;
          }
          p.vx *= 0.985; p.vy *= 0.985;
          p.x += p.vx; p.y += p.vy;
          if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
          ctx.globalAlpha = p.a;
          ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        // faint constellation lines between nearby particles
        ctx.globalAlpha = 0.07;
        ctx.strokeStyle = "#8e7cff";
        ctx.lineWidth = 1;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i], b = list[j];
            const dx = a.x - b.x, dy = a.y - b.y;
            if (dx * dx + dy * dy < 9000) {
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;
      },
    };
  })();

  /* ---------- Click ripple on the cursor ---------- */
  if (finePointer && !reduceMotion) {
    window.addEventListener("pointerdown", (e) => {
      const ripple = document.createElement("span");
      ripple.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;border:1.5px solid #63e6ff;pointer-events:none;z-index:98;transition:transform .7s cubic-bezier(.2,.7,.2,1),opacity .7s;`;
      document.body.appendChild(ripple);
      requestAnimationFrame(() => {
        ripple.style.transform = "scale(9)";
        ripple.style.opacity = "0";
      });
      setTimeout(() => ripple.remove(), 760);
    });
  }

  /* ---------- Work: filter + lightbox ---------- */
  const filterBtns = $$("#filters button");
  const projects = $$(".project");
  filterBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      projects.forEach((p) => {
        const show = f === "All" || p.dataset.cat === f;
        p.classList.toggle("is-hidden", !show);
      });
    })
  );

  const lb = $("#lightbox");
  const lbImg = $("#lbImg");
  const lbCat = $("#lbCat");
  const lbTitle = $("#lbTitle");
  const lbText = $("#lbText");

  projects.forEach((p) => {
    p.addEventListener("click", () => {
      const img = $("img", p);
      lbImg.src = img.getAttribute("src");
      lbImg.alt = img.alt;
      lbCat.textContent = p.dataset.cat;
      lbTitle.textContent = p.dataset.title;
      lbText.innerHTML = "";
      const tpl = $("template", p);
      if (tpl) lbText.appendChild(tpl.content.cloneNode(true));
      if (typeof lb.showModal === "function") lb.showModal();
      else lb.setAttribute("open", "");
    });
  });

  $("#lbClose").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
})();
