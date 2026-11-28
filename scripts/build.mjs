// Copies the static site into dist/ for Netlify (no dependencies needed).
import { cpSync, rmSync, mkdirSync } from "node:fs";

const out = "dist";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync("index.html", `${out}/index.html`);
cpSync("assets", `${out}/assets`, { recursive: true });
console.log("Built static site into dist/");
