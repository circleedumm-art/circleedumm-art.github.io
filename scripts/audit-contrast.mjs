import { readFileSync } from "node:fs";

const css = readFileSync("style.css", "utf8");

function parseBlock(regex) {
  const m = css.match(regex);
  if (!m) return {};
  const map = {};
  for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
    map[d[1]] = d[2].trim();
  }
  return map;
}

const light = parseBlock(/:root\s*\{([\s\S]*?)\}/);
const dark = { ...light, ...parseBlock(/:root\[data-theme=dark\]\s*\{([\s\S]*?)\}/) };

function resolve(tokens, val, depth = 0) {
  if (!val || depth > 8) return val;
  return val.replace(/var\((--[\w-]+)\)/g, (_, k) => resolve(tokens, tokens[k] || "", depth + 1));
}

function parseColor(str) {
  const s = String(str).trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const p = m[1].split(",").map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
}

function blend(fg, bg) {
  const a = fg[3];
  return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
}

function lum(c) {
  const f = v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}

function ratio(fg, bg) {
  const l1 = lum(fg), l2 = lum(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const checks = [
  ["--text", "--bg", 4.5],
  ["--text", "--surface", 4.5],
  ["--sub", "--bg", 4.5],
  ["--sub", "--surface", 4.5],
  ["--placeholder", "--bg", 4.5],
  ["--placeholder", "--surface", 4.5],
  ["--accent-t", "--accent", 4.5],
  ["--on-danger", "--danger-fill", 4.5],
  ["--link", "--bg", 4.5],
  ["--gold-text", "--bg", 4.5],
  ["--gold-text", "--gold-fill", 4.5, "--surface"],
  ["--ok-text", "--bg", 4.5],
  ["--warn-text", "--bg", 4.5],
  ["--bad-text", "--bg", 4.5],
  ["--field-rim", "--bg", 3.0],
  ["--meter", "--sunken", 3.0],
];

let failed = 0;
for (const [mode, tokens] of [["light", light], ["dark", dark]]) {
  for (const [fgK, bgK, min, underK] of checks) {
    const rawFg = parseColor(resolve(tokens, tokens[fgK]));
    const rawBg = parseColor(resolve(tokens, tokens[bgK]));
    const bg = underK ? blend(rawBg, parseColor(resolve(tokens, tokens[underK]))) : (rawBg[3] < 1 ? blend(rawBg, parseColor(resolve(tokens, tokens["--bg"]))) : rawBg);
    const fg = rawFg[3] < 1 ? blend(rawFg, bg) : rawFg;
    const r = ratio(fg, bg);
    if (r < min) {
      console.error(`contrast (${mode}): ${fgK} on ${bgK}${underK ? " over " + underK : ""} = ${r.toFixed(2)}:1 (min ${min}:1)`);
      failed++;
    }
  }
}

if (failed) process.exit(1);
console.log("contrast: all light & dark token pairs pass WCAG AA (1.4.3 / 1.4.11)");
