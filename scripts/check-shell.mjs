import { existsSync, readFileSync } from "node:fs";
import * as espree from "espree";

const code = readFileSync("sw.js", "utf8");
const ast = espree.parse(code, { ecmaVersion: "latest", sourceType: "script" });

let version = null;
let shell = null;
for (const stmt of ast.body) {
  if (stmt.type !== "VariableDeclaration") continue;
  for (const d of stmt.declarations) {
    if (d.id?.name === "VERSION" && d.init?.type === "Literal") version = d.init.value;
    if (d.id?.name === "SHELL" && d.init?.type === "ArrayExpression") {
      shell = d.init.elements.map(el => el?.type === "Literal" ? el.value : null);
    }
  }
}

const errors = [];
if (!version || typeof version !== "string") errors.push("sw.js: VERSION string not found");
if (!Array.isArray(shell) || !shell.length) errors.push("sw.js: SHELL array missing or empty");
else {
  const seen = new Set();
  for (const entry of shell) {
    if (typeof entry !== "string" || !entry.trim()) { errors.push("sw.js: empty or non-string SHELL entry"); continue; }
    if (/^\/|^https?:|\.\./.test(entry)) errors.push(`sw.js: SHELL entry must be repo-relative: ${entry}`);
    if (seen.has(entry)) errors.push(`sw.js: duplicate SHELL entry: ${entry}`);
    seen.add(entry);
    if (!existsSync(entry)) errors.push(`sw.js: SHELL file does not exist: ${entry}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`shell: ${version} lists ${shell.length} valid repo-relative files`);
