import { readFileSync } from "node:fs";
import * as espree from "espree";

const keyName = p => p.key.name ?? p.key.value;

// Find a variable declarator by name anywhere in the AST (top-level OR inside an IIFE etc.)
function findDecl(root, name) {
  let found = null;
  (function walk(n) {
    if (found || !n || typeof n !== "object") return;
    if (n.type === "VariableDeclarator" && n.id && n.id.name === name) { found = n; return; }
    for (const k in n) { if (k === "parent") continue; const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === "string") walk(v); }
  })(root);
  return found;
}

function table(file, varName) {
  const ast = espree.parse(readFileSync(file, "utf8"), { ecmaVersion: "latest", sourceType: "script" });
  const d = findDecl(ast, varName);
  if (!d || d.init?.type !== "ObjectExpression") throw new Error(`${varName} not found in ${file}`);
  const lang = l => { const p = d.init.properties.find(p => keyName(p) === l); return p && p.value.type === "ObjectExpression" ? p.value.properties.map(keyName) : []; };
  return { en: new Set(lang("en")), my: new Set(lang("my")) };
}

// every bilingual table that must have identical EN/MY keys
const TABLES = [
  ["app.js", "T"],
  ["common.js", "COMMON_T"],
  ["student.js", "T"],            // NOTE: also Object.assign(T.en/T.my, COMMON_T..., {...}) review keys; those are added symmetrically
  ["teacher.js", "T"],            // NOTE: also Object.assign(T.en/T.my, COMMON_T..., {...}); added symmetrically
  ["teacher.js", "AT"],
  ["student-homework.js", "copy"],
  ["teacher-homework.js", "copy"],
  ["pwa.js", "copy"],
];

let bad = 0;
for (const [file, name] of TABLES) {
  const { en, my } = table(file, name);
  for (const k of en) if (!my.has(k)) { console.error(`${file} ${name}: "${k}" is missing in Burmese (my)`); bad++; }
  for (const k of my) if (!en.has(k)) { console.error(`${file} ${name}: "${k}" is missing in English (en)`); bad++; }
}
if (bad) process.exit(1);
console.log("i18n: English and Burmese keys match (app, common, student, teacher, homework, pwa)");
