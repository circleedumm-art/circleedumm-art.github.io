What
Why
Files
How I verified
(State exactly what was NOT verified.)

Manual steps for the owner
(Firebase console, publish rules, hard refresh, etc.)

Risk and rollback
Checklist
firestore.rules unchanged (or called out at the top of this PR)
English and Burmese strings in step
sw.js VERSION bumped if a file in SHELL changed
npm run check passes (or the exact reason it wasn't run)
rules tests npm --prefix tests test pass (Java 21 + Node 22)
no secrets; no weakened rules; no unrelated edits; <300 lines
