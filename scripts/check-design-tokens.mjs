import { readFileSync } from "node:fs";

const css = readFileSync("style.css", "utf8");
const errors = [];

// Strip comments while preserving line numbers
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
const lines = stripped.split("\n");

let inPrint = false;
let braceDepth = 0;
let printDepth = -1;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  if (/@media\s+print\b/.test(line)) {
    inPrint = true;
    printDepth = braceDepth;
  }

  // Check for background: #fff / #ffffff outside certificate / print
  if (/background(?:-color)?\s*:\s*#(?:fff|ffffff)\b/i.test(line)) {
    const isCert = /\.cert|\.cd-/.test(line);
    if (!inPrint && !isCert) {
      errors.push(`style.css:${lineNo}: hard-coded white background outside .cert/.cd-/@media print`);
    }
  }

  // Check for hex literal inside box-shadow
  for (const m of line.matchAll(/box-shadow\s*:\s*([^;}{]+)/gi)) {
    if (/#[0-9a-f]{3,8}\b/i.test(m[1])) {
      errors.push(`style.css:${lineNo}: hex literal inside box-shadow: ${m[1].trim()}`);
    }
  }

  for (const ch of line) {
    if (ch === "{") braceDepth++;
    else if (ch === "}") {
      braceDepth--;
      if (inPrint && braceDepth <= printDepth) {
        inPrint = false;
        printDepth = -1;
      }
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("design: no forbidden hard-coded white backgrounds or hex box-shadows");
