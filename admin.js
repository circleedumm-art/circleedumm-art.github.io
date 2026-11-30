/* CLC admin dashboard – Step 3a: enrolments, students, teachers.
   The page hides itself unless the signed-in Google account is ADMIN_EMAIL.
   Real protection comes from firestore.rules, not from this file. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(), db = firebase.firestore();
const FV = firebase.firestore.FieldValue;
let enrols = [], users = [], programs = [], classes = [], members = [], reports = [], anns = [], applications = [], started = false;

/* ---------- Theme ---------- */
function setTheme(t) { document.documentElement.dataset.theme = t; $('meta[name="theme-color"]').content = t === "dark" ? "#000000" : "#F2F2F7"; }
setTheme(store.get("clc_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; setTheme(t); store.set("clc_theme", t); };

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.id); toast.id = setTimeout(() => t.hidden = true, 3500); }

/* ---------- Gate ---------- */
auth.onAuthStateChanged(u => {
  if (!u || u.email !== ADMIN_EMAIL) { location.replace("index.html"); return; }
  document.body.hidden = false;
  start();
});
$("#logout").onclick = () => auth.signOut();

function start() {
  if (started) return; started = true;
  const fail = e => { console.error(e); toast("Could not load data. Check your Firestore rules."); };
  db.collection("enrolments").orderBy("createdAt", "desc").onSnapshot(s => { enrols = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("users").onSnapshot(s => { users = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("programs").orderBy("order").onSnapshot(s => { programs = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("classes").onSnapshot(s => { classes = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("reviews").onSnapshot(s => { reviews = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("siteContent").doc("guides").onSnapshot(d => { guides = d.exists ? d.data() : {}; render(); }, fail);
  db.collection("announcements").onSnapshot(s => { anns = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("reports").onSnapshot(s => { reports = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("memberships").onSnapshot(s => { members = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
  db.collection("classApplications").onSnapshot(s => { applications = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, fail);
}

/* ---------- Views ---------- */
const mail = (to, subject, body) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const when = x => x && x.toDate ? x.toDate().toLocaleDateString() : "";
const payDate = x => { const d = new Date(x); return isNaN(d) ? "—" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const payAmount = n => { const v = Number(n) || 0; return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 })} MMK`; };
const payBy = id => (users.find(u => u.id === id) || {}).name || "Admin";

const SESS_L = { session: "Session", optional: "optional", none: "— none —", needTimes: "Each session needs a day, a start time and an end time.", sameTime: "Start and end time cannot be the same." };
const VIEWS = { enrolments: "Enrolments", students: "Students", teachers: "Teachers", classes: "Classes", announcements: "Announcements", site: "Site", reports: "Reports", applications: "Class applications", settings: "Settings" };
const ADD = { students: "Add student", teachers: "Add teacher", classes: "Add class", announcements: "Add announcement", site: "Add program" };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let siteTab = "programs", guides = {}, reviews = [];
const view = () => { let v = (location.hash || "#enrolments").slice(1); if (v === "programs") v = "site"; return VIEWS[v] ? v : "enrolments"; };
const progName = id => (programs.find(p => p.id === id) || {}).en || "Program";
const initialsOf = name => String(name || "").trim().split(/\s+/).filter(Boolean).map(part => Array.from(part)[0].toLocaleUpperCase()).join(". ") + ".";
const certBackfill = { running: false, text: "" };
const certBackfillRow = () => `<li class="item"><div class="grow"><b>Certificate backfill</b><small>${esc(certBackfill.text || "Gives completed students who have no certificate a number, and repairs missing lookup records. Safe to run more than once.")}</small></div><button class="btn small" data-act="backfillCerts" ${certBackfill.running ? "disabled" : ""}>${certBackfill.running ? "Working…" : "Run once"}</button></li>`;
async function backfillCertificates() {
  if (certBackfill.running) return;
  const say = text => { certBackfill.text = text; render(); };
  certBackfill.running = true; say("Starting…");
  let issued = 0, repaired = 0;
  try {
    const pending = members.filter(m => m.status === "completed" && !m.certificateId && classes.some(c => c.id === m.classId));
    for (const [i, m] of pending.entries()) {
      say(`Issuing certificates… ${i + 1}/${pending.length}`);
      const c = classes.find(x => x.id === m.classId);
      const certNo = `CLC-${new Date().getFullYear()}-${db.collection("certificateVerifications").doc().id.toUpperCase()}`, b = db.batch();
      b.update(db.collection("memberships").doc(m.id), { certNo, certificateId: certNo });
      b.set(db.collection("certificateVerifications").doc(certNo), { certificateNo: certNo, classTitle: progName(c.programId), studentInitials: initialsOf(m.studentName), issuedAt: FV.serverTimestamp(), valid: true });
      await b.commit();
      Object.assign(m, { certNo, certificateId: certNo });
      issued++;
    }
    const done = members.filter(m => m.status === "completed" && m.certificateId && m.certNo);
    for (let i = 0; i < done.length; i += 10) {
      say(`Checking lookup records… ${Math.min(i + 10, done.length)}/${done.length}`);
      const b = db.batch(); let n = 0;
      await Promise.all(done.slice(i, i + 10).map(async m => {
        const idx = db.collection("certificateNumberIndex").doc(String(m.certNo).trim().toUpperCase()), ver = db.collection("certificateVerifications").doc(m.certificateId);
        const [ix, vr] = await Promise.all([idx.get(), ver.get()]);
        if (!ix.exists) { b.set(idx, { verificationId: m.certificateId }); n++; }
        if (vr.exists && !vr.data().studentInitials) { b.update(ver, { studentInitials: initialsOf(m.studentName) }); n++; }
      }));
      if (n) { await b.commit(); repaired += n; }
    }
    say(`Done. ${issued} certificate(s) issued, ${repaired} lookup record(s) repaired.`);
  } catch (err) { console.error("Certificate backfill failed", err); say("Stopped because of an error. Nothing was lost; you can run it again."); }
  finally { certBackfill.running = false; render(); }
}

function render() {
  const v = view();
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#" + v));
  $("#title").textContent = VIEWS[v];
  const sub = $("#subseg"); sub.hidden = v !== "site";
  if (v === "site") sub.innerHTML = [["programs", "Programs"], ["videos", "Videos"], ["reviews", "Reviews"]].map(([k, l]) => `<button data-sub="${k}" aria-pressed="${k === siteTab}">${l}</button>`).join("");
  const add = $("#addBtn"); add.hidden = !ADD[v] || (v === "site" && siteTab !== "programs"); if (ADD[v]) add.textContent = ADD[v];
  const q = $("#q").value.trim().toLowerCase();
  const hit = o => !q || [o.name, o.email, o.course, o.loginId].join(" ").toLowerCase().includes(q);
  let html = "", empty = "";

  if (v === "settings") { openSettings(); return; }
  if (v === "enrolments") {
    empty = "No enrolments yet. New ones from the website appear here instantly.";
    html = enrols.filter(hit).map(e => {
      const st = e.status || "pending";
      const oldStudent = users.find(u => u.role === "student" && (u.email || "").trim().toLowerCase() === (e.email || "").trim().toLowerCase());
      const btn = (act, label, cls = "ghost") => `<button class="btn small ${cls}" data-act="${act}" data-id="${e.id}">${label}</button>`;
      const chosen = mail(e.email, "Circle Learning Centre – you have been chosen",
        `Hello ${e.name},\n\nGood news! You have been chosen for ${e.course} at Circle Learning Centre. Your login details will follow shortly.\n\nCircle Learning Centre`);
      const acts = [
        st === "pending" || st === "rejected" ? (oldStudent ? btn("recognizeAlumni", "Link existing student", "") : btn("approve", "Approve", "")) : "",
        st === "approved" ? btn("create", "Create account", "") + `<a class="btn small ghost" href="${chosen}">Email</a>` : "",
        st !== "rejected" && st !== "enrolled" ? btn("reject", "Reject") : "",
        e.scholarship && e.scholarship !== "none" ? btn("essay", "Scholarship", "") : "",
        btn("delEnrol", "Delete", "danger")
      ].join("");
      return `<li class="item"><div class="grow"><b>${esc(e.name)}</b><small>${esc(e.email)} · ${esc(e.course)}</small>
        ${oldStudent ? `<small class="pill s-active">Existing student · ${esc(oldStudent.loginId || oldStudent.name)}</small>` : ""}${e.note ? `<small>“${esc(e.note)}”</small>` : ""}${e.scholarship && e.scholarship !== "none" ? `<small>🎓 ${e.scholarship === "full" ? "100%" : "50%"} scholarship requested${e.scholarshipDecision ? " · decision: " + esc(e.scholarshipDecision) : " · not decided yet"}</small>` : ""}<small>${when(e.createdAt)}</small></div>
        <span class="pill s-${esc(st)}">${esc(st)}</span><div class="acts">${acts}</div></li>`;
    }).join("");
  } else if (v === "students" || v === "teachers") {
    const role = v === "teachers" ? "teacher" : "student";
    empty = `No ${role}s yet. Tap “Add ${role}” to create the first account.`;
    html = users.filter(u => u.role === role).filter(hit).sort((a, b) => (a.loginId || "").localeCompare(b.loginId || "")).map(u => {
      const st = u.status || "active";
      return `<li class="item"><div class="grow"><b>${esc(u.name)}</b><small>ID: ${esc(u.loginId)}${u.email ? " · " + esc(u.email) : ""}</small></div>
        <span class="pill s-${esc(st)}">${esc(st)}</span>
        <div class="acts"><button class="btn small" data-act="preview" data-id="${u.id}">Preview</button>${u.email ? `<a class="btn small ghost" href="mailto:${encodeURIComponent(u.email)}">Email</a>` : ""}
        <button class="btn small ghost" data-act="toggle" data-id="${u.id}">${st === "active" ? "Deactivate" : "Activate"}</button></div></li>`;
    }).join("");
  } else if (v === "classes") {
    empty = programs.length ? "No classes yet. Tap “Add class” to create one." : "Add at least one program first (Programs tab), then create classes.";
    html = classes.filter(c => hit({ name: progName(c.programId) + " " + (c.label || ""), email: c.teacherName }))
      .sort((a, b) => firstKey(a) - firstKey(b)).map(c => {
        const n = members.filter(m => m.classId === c.id).length, st = c.status || "active";
        const btn = (act, label, cls = "ghost") => `<button class="btn small ${cls}" data-act="${act}" data-id="${c.id}">${label}</button>`;
        return `<li class="item"><div class="grow"><b>${esc(progName(c.programId))}${c.label ? " · " + esc(c.label) : ""}</b>
          <small>${esc(scheduleLine(c, DAYS))} · ${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>${c.startDate ? `<small>${esc(durationText(c, "en"))}</small>` : ""}
          <small>${esc(c.teacherName || "No teacher yet")}${c.level ? " · " + esc(levelText(c.level, "en")) : ""}</small>
          <small>${safeUrl(c.zoomUrl) ? "Zoom ✓" : "Zoom –"} · ${safeUrl(c.telegramUrl) ? "Telegram ✓" : "Telegram –"}</small>
          <small>${n} student${n === 1 ? "" : "s"}${c.public ? " · shown on website" : " · not on website"}</small></div>
          <span class="pill s-${st === "completed" ? "enrolled" : "active"}">${esc(st)}</span>
          <div class="acts">${btn("members", "Students & payments")}${btn("records", "Exams & grades")}${btn("editClass", "Edit")}${btn("delClass", "Delete", "danger")}</div></li>`;
      }).join("") + (classes.length ? certBackfillRow() : "");
  } else if (v === "announcements") {
    empty = "No announcements yet. Tap “Add announcement” to write one.";
    const now = Date.now();
    html = anns.slice().sort((a, b) => ts(b.publishAt) - ts(a.publishAt)).filter(a => hit({ name: a.title, email: a.text, course: a.fromName })).map(a => {
      const live = !ts(a.publishAt) || ts(a.publishAt) <= now, own = a.fromRole === "admin";
      return `<li class="item"><div class="grow"><b>${esc(a.title)}</b><small>${esc(audLabel(a))} · ${own ? "Admin" : esc(a.fromName || "Teacher") + " (teacher)"}</small>
        <small style="color:var(--text);white-space:pre-wrap">${esc(a.text)}</small><small>${live ? "Published" : "Scheduled for"} ${esc(annTimeText(ts(a.publishAt), "en"))}</small></div>
        <span class="pill s-${live ? "active" : "pending"}">${live ? "live" : "scheduled"}</span>
        <div class="acts">${own ? `<button class="btn small ghost" data-act="editAnn" data-id="${a.id}">Edit</button>` : ""}<button class="btn small danger" data-act="delAnn" data-id="${a.id}">Delete</button></div></li>`;
    }).join("");
  } else if (v === "applications") {
    empty = "No class applications yet.";
    html = applications.slice().sort((a,b)=>ts(b.createdAt)-ts(a.createdAt)).map(a=>{const c=classes.find(x=>x.id===a.classId),u=users.find(x=>x.id===a.studentId);return `<li class="item"><div class="grow"><b>${esc(u?.name||a.studentName||"Student")}</b><small>${esc(progName(a.programId))}${c?.label?" · "+esc(c.label):""} · ${esc(a.status)}</small></div>${a.status==="pending"?`<div class="acts"><button class="btn small" data-act="approveApplication" data-id="${a.id}">Approve</button><button class="btn small danger" data-act="rejectApplication" data-id="${a.id}">Reject</button></div>`:""}</li>`}).join("");
  } else if (v === "reports") {
    empty = "No reports yet. Reports from students and teachers appear here.";
    html = reports.slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt)).filter(r => hit({ name: r.fromName + " " + (r.subject || ""), email: r.text, loginId: r.loginId })).map(r => `<li class="item"><div class="grow">
      <b>${esc(r.subject || "(no subject)")}</b><small>${esc(r.fromName)} · ${esc(r.fromRole)} · ID ${esc(r.loginId)} · ${when2(r.createdAt)}</small>
      <small style="color:var(--text)">${esc(r.text)}</small>${r.adminReply ? `<small class="reply">Your reply: ${esc(r.adminReply)}</small>` : ""}</div>
      <span class="pill s-${r.status === "resolved" ? "active" : "pending"}">${esc(r.status === "resolved" ? "resolved" : "new")}</span>
      <div class="acts"><button class="btn small" data-act="reply" data-id="${r.id}">Reply</button>
      <button class="btn small ghost" data-act="toggleReport" data-id="${r.id}">${r.status === "resolved" ? "Reopen" : "Mark resolved"}</button>
      <button class="btn small danger" data-act="delReport" data-id="${r.id}">Delete</button></div></li>`).join("");
  } else if (v === "site" && siteTab === "videos") {
    html = [["guest", "Visitors (shown on the public page)"], ["student", "Students (shown in the student portal)"], ["teacher", "Teachers (shown in the teacher portal)"]]
      .map(([k, l]) => `<li class="item"><div class="grow"><b>${l}</b><small>${safeUrl(guides[k]) ? esc(guides[k]) : "No video yet"}</small></div></li>`).join("")
      + `<li class="item"><button class="btn small" data-act="editGuides">Edit video links</button></li>`;
  } else if (v === "site" && siteTab === "reviews") {
    empty = "No reviews yet. Students write one when they complete a class.";
    html = reviews.slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt)).filter(r => hit({ name: r.studentName, email: r.text })).map(r => `<li class="item"><div class="grow">
      <b><span class="stars">${stars(r.rating)}</span> ${esc(r.studentName)}</b><small>${esc(progName(r.programId))}</small>
      <small style="color:var(--text)">${esc(r.text)}</small><small>${r.allowPublic ? "Allowed to be shown on the website" : "Did not allow public display"} · ${when(r.createdAt)}</small></div>
      <span class="pill s-${r.status === "approved" ? "active" : "pending"}">${r.status === "approved" ? "published" : "private"}</span>
      <div class="acts">${r.status === "approved" ? `<button class="btn small ghost" data-act="unpublish" data-id="${r.id}">Unpublish</button>` : r.allowPublic ? `<button class="btn small" data-act="publish" data-id="${r.id}">Publish</button>` : ""}
      <button class="btn small danger" data-act="delReview" data-id="${r.id}">Delete</button></div></li>`).join("");
  } else {
    empty = `No programs yet. <br><br><button class="btn small" data-act="seed">Load starter programs</button>`;
    html = programs.filter(p => hit({ name: p.en + " " + p.my })).map(p => `<li class="item"><span class="dot" aria-hidden="true">${esc(p.icon)}</span>
      <div class="grow"><b>${esc(p.en)}</b><small>${esc(p.my)}</small><small>${esc(p.en_d)}</small></div>
      <div class="acts"><button class="btn small ghost" data-act="editProg" data-id="${p.id}">Edit</button>
      <button class="btn small danger" data-act="delProg" data-id="${p.id}">Delete</button></div></li>`).join("");
  }
  const list = $("#list"); if (list) list.setAttribute("aria-busy", "false");
  $("#list").innerHTML = html || `<li class="empty"><div>${empty}</div></li>`;
}
addEventListener("hashchange", render);
$("#q").addEventListener("input", render);

/* ---------- Row actions ---------- */
$("#list").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const { act, id } = b.dataset, en = enrols.find(x => x.id === id), us = users.find(x => x.id === id);
  try {
    if (act === "approveApplication") { const ap=applications.find(x=>x.id===id); if(ap){const b=db.batch(); b.set(db.collection("memberships").doc(`${ap.classId}_${ap.studentId}`),{classId:ap.classId,studentId:ap.studentId,studentName:ap.studentName||users.find(x=>x.id===ap.studentId)?.name||"Student",loginId:users.find(x=>x.id===ap.studentId)?.loginId||"",status:"enrolled",paidMMK:0,createdAt:FV.serverTimestamp()});b.update(db.collection("classApplications").doc(id),{status:"approved",reviewedAt:FV.serverTimestamp()});await b.commit();}}
    if (act === "rejectApplication") await db.collection("classApplications").doc(id).update({status:"rejected",reviewedAt:FV.serverTimestamp()});
    if (act === "recognizeAlumni" && en) { const alumni = users.find(u => u.role === "student" && (u.email || "").trim().toLowerCase() === (en.email || "").trim().toLowerCase()); if (alumni) await db.collection("enrolments").doc(id).update({ status:"enrolled", matchedStudentId:alumni.id, matchedAt:firebase.firestore.FieldValue.serverTimestamp() }); }
    if (act === "approve") { await db.collection("enrolments").doc(id).update({ status: "approved" }); openCreate({ role: "student", name: en.name, email: en.email, enrolId: id }); }
    if (act === "create") openCreate({ role: "student", name: en.name, email: en.email, enrolId: id });
    if (act === "reject") await db.collection("enrolments").doc(id).update({ status: "rejected" });
    if (act === "delEnrol" && await confirmSheet(`Delete the enrolment from ${en.name}?`)) await db.collection("enrolments").doc(id).delete();
    if (act === "toggle") await db.collection("users").doc(id).update({ status: us.status === "inactive" ? "active" : "inactive" });
    if (act === "seed") { const b = db.batch(); DEFAULT_PROGRAMS.forEach((p, i) => b.set(db.collection("programs").doc(), { ...p, order: i + 1 })); await b.commit(); }
    if (act === "editProg") openProgram(programs.find(x => x.id === id));
    if (act === "delProg" && await confirmSheet("Delete this program? Existing classes keep working but will show “Program”.")) await db.collection("programs").doc(id).delete();
    if (act === "editClass") openClass(classes.find(x => x.id === id));
    if (act === "members") openMembers(classes.find(x => x.id === id));
    if (act === "records") openRecords(classes.find(x => x.id === id));
    if (act === "preview") openPreview(us);
    if (act === "reply") openReply(reports.find(x => x.id === id));
    if (act === "toggleReport") { const r = reports.find(x => x.id === id); await db.collection("reports").doc(id).update({ status: r.status === "resolved" ? "new" : "resolved" }); }
    if (act === "delReport" && await confirmSheet("Delete this report?")) await db.collection("reports").doc(id).delete();
    if (act === "editAnn") openAnnouncement(anns.find(x => x.id === id));
    if (act === "delAnn" && await confirmSheet("Delete this announcement?")) await db.collection("announcements").doc(id).delete();
    if (act === "essay") openEssay(en);
    if (act === "editGuides") openGuides();
    if (act === "publish") await publishReview(reviews.find(x => x.id === id));
    if (act === "unpublish") { const b = db.batch(); b.delete(db.collection("testimonials").doc(id)); b.update(db.collection("reviews").doc(id), { status: "pending" }); await b.commit(); toast("Unpublished"); }
    if (act === "delReview" && await confirmSheet("Delete this review?")) { const b = db.batch(); b.delete(db.collection("testimonials").doc(id)); b.delete(db.collection("reviews").doc(id)); await b.commit(); }
    if (act === "delClass") await deleteClass(classes.find(x => x.id === id));
    if (act === "backfillCerts") await backfillCertificates();
  } catch (err) { console.error(err); toast("Something went wrong. Try again."); }
});

/* ---------- Create account ---------- */
const cScrim = $("#cScrim"), dScrim = $("#dScrim"), cForm = $("#cForm"), F = n => cForm.elements[n];
let enrolId = null, idTouched = false;

function suggestId(role) {
  const p = role === "teacher" ? "T" : "S";
  const nums = users.filter(u => u.role === role).map(u => parseInt((u.loginId || "").replace(/\D/g, ""), 10) || 0);
  return p + String(Math.max(0, ...nums) + 1).padStart(3, "0");
}
function genPw() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789", a = new Uint32Array(8);
  crypto.getRandomValues(a); return [...a].map(n => chars[n % chars.length]).join("");
}
function openCreate({ role = "student", name = "", email = "", enrolId: eid = null } = {}) {
  enrolId = eid; idTouched = false; cForm.reset();
  F("role").value = role; F("name").value = name; F("email").value = email;
  F("loginId").value = suggestId(role); F("password").value = genPw();
  $("#cErr").hidden = true; cScrim.hidden = false; F("name").focus();
}
$("#addBtn").onclick = () => { const v = view(); if (v === "classes") openClass(); else if (v === "announcements") openAnnouncement(); else if (v === "site") openProgram(); else openCreate({ role: v === "teachers" ? "teacher" : "student" }); };
F("role").onchange = () => { if (!idTouched) F("loginId").value = suggestId(F("role").value); };
F("loginId").oninput = () => idTouched = true;
$("#genPw").onclick = () => F("password").value = genPw();
$$("[data-close]").forEach(b => b.onclick = () => { cScrim.hidden = true; dScrim.hidden = true; });
[cScrim, dScrim].forEach(s => s.addEventListener("click", e => { if (e.target === s) s.hidden = true; }));
addEventListener("keydown", e => { if (e.key === "Escape") { cScrim.hidden = true; dScrim.hidden = true; } });

$("#cSave").onclick = async () => {
  const err = m => { $("#cErr").textContent = m; $("#cErr").hidden = false; const s = $("#cSave"); if (s) s.setAttribute("aria-describedby", "cErr"); };
  const role = F("role").value, loginId = F("loginId").value.trim().toLowerCase(), name = F("name").value.trim(),
        email = F("email").value.trim(), password = F("password").value;
  if (!/^[a-z0-9]{3,20}$/.test(loginId)) return err("Login ID: 3–20 letters or numbers, no spaces.");
  if (!name) return err("Please enter the full name.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("That email address does not look right.");
  if (password.length < 6) return err("Password needs at least 6 characters.");
  const btn = $("#cSave"); btn.disabled = true;
  try {
    // A second Firebase "app" creates the login, so the admin stays signed in.
    const sec = firebase.apps.find(a => a.name === "creator") || firebase.initializeApp(firebaseConfig, "creator");
    const cred = await sec.auth().createUserWithEmailAndPassword(`${loginId}@${ID_DOMAIN}`, password);
    await sec.auth().signOut();
    await db.collection("users").doc(cred.user.uid).set({ role, loginId, name, email, status: "active", createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    if (enrolId) await db.collection("enrolments").doc(enrolId).update({ status: "enrolled" });
    cScrim.hidden = true; showDone({ role, loginId, name, email, password });
  } catch (e) {
    console.error(e);
    err(e.code === "auth/email-already-in-use" ? "That Login ID is already taken. Try another." : e.code === "auth/weak-password" ? "Password is too weak." : "Could not create the account. Try again.");
  } finally { btn.disabled = false; }
};

function showDone({ role, loginId, name, email, password }) {
  const url = new URL("index.html", location.href).href;
  const msg = `Hello ${name},\n\nYour Circle Learning Centre ${role} account is ready.\n\nWebsite: ${url}\nLogin ID: ${loginId}\nPassword: ${password}\n\nPlease log in and complete your profile.\n\nCircle Learning Centre`;
  $("#dId").textContent = loginId; $("#dPw").textContent = password;
  const m = $("#dMail"); m.hidden = !email; m.href = email ? mail(email, "Your Circle Learning Centre login", msg) : "#";
  $("#dCopy").onclick = async () => { try { await navigator.clipboard.writeText(msg); toast("Message copied"); } catch { toast("Copy failed – select the text instead"); } };
  dScrim.hidden = false;
}

/* ---------- Generic sheet for programs / classes / members ---------- */
const modal = $("#modal");
function sheet(title, body, closeLabel = "Cancel") {
  modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${esc(title)}</h3>${body}
    <p class="note center err" id="mErr" hidden role="alert" aria-live="assertive"></p><button class="link" data-mclose>${closeLabel}</button></div>`;
  modal.hidden = false;
  $("[data-mclose]", modal).onclick = closeModal;
}
function closeModal() { modal.hidden = true; modal.innerHTML = ""; }
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
const mErr = m => { const p = $("#mErr"); p.textContent = m; p.hidden = false; const b = $("#mSave", $("#modal") || document); if (b) b.setAttribute("aria-describedby", "mErr"); };
const opts = (arr, sel) => arr.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? "selected" : ""}>${esc(t)}</option>`).join("");

/* ---------- Programs ---------- */
function openProgram(p = {}) {
  sheet(p.id ? "Edit program" : "New program", `
    <form id="mForm" class="group form" style="margin-top:14px" novalidate>
      <label><span>Icon</span><input name="icon" value="${esc(p.icon || "📘")}" maxlength="4"></label>
      <label><span>Title (English)</span><input name="en" value="${esc(p.en)}"></label>
      <label><span>Title (မြန်မာ)</span><input name="my" value="${esc(p.my)}"></label>
      <label><span>Text (English)</span><textarea name="en_d" rows="2">${esc(p.en_d)}</textarea></label>
      <label><span>Text (မြန်မာ)</span><textarea name="my_d" rows="2">${esc(p.my_d)}</textarea></label>
      <label><span>Order</span><input name="order" type="number" value="${esc(p.order ?? programs.length + 1)}"></label>
    </form><button class="btn wide" id="mSave">Save</button>`);
  $("#mSave").onclick = async () => {
    const f = $("#mForm").elements;
    const d = { icon: f.icon.value.trim() || "📘", en: f.en.value.trim(), my: f.my.value.trim(), en_d: f.en_d.value.trim(), my_d: f.my_d.value.trim(), order: Number(f.order.value) || 0 };
    if (!d.en) return mErr("Please enter the English title.");
    if (!d.my) d.my = d.en;
    try {
      if (p.id) await db.collection("programs").doc(p.id).set(d); else await db.collection("programs").add(d);
      closeModal(); toast("Program saved");
    } catch (e) { console.error(e); mErr("Could not save. Try again."); }
  };
}

/* ---------- Classes ---------- */
function openClass(c = {}) {
  if (!programs.length) { toast("Add a program first (Programs tab)."); return; }
  const teachers = users.filter(u => u.role === "teacher" && (u.status !== "inactive" || u.id === c.teacherId));
  sheet(c.id ? "Edit class" : "New class", `
    <form id="mForm" class="group form" style="margin-top:14px" novalidate>
      <label><span>Program</span><select name="programId">${opts(programs.map(p => [p.id, p.en]), c.programId)}</select></label>
      <label><span>Group name</span><input name="label" placeholder="e.g. Evening A" value="${esc(c.label)}"></label>
      <label><span>Teacher</span><select name="teacherId">${opts([["", "— none yet —"], ...teachers.map(t => [t.id, `${t.name} (${t.loginId})`])], c.teacherId)}</select></label>
      ${sessionFields(sessionsOf(c), DAYS, SESS_L)}
      <label><span>Time zone</span><select name="tz">${tzOptions(c.tz)}</select></label>
      <label><span>Start date</span><input type="date" name="startDate" value="${esc(c.startDate)}"></label>
      <label><span>Class price (MMK)</span><input name="priceMMK" type="number" min="0" step="1" value="${esc(c.priceMMK ?? 0)}"></label>
      <label><span>Duration</span><select name="durationMonths">${opts([["", "— not set —"], ...Array.from({ length: 12 }, (_, i) => [i + 1, `${i + 1} month${i ? "s" : ""}`])], c.durationMonths || "")}</select></label>
      <label><span>Place (English)</span><input name="venue_en" placeholder="Online via Zoom" value="${esc(c.venue_en)}"></label>
      <label><span>Place (မြန်မာ)</span><input name="venue_my" value="${esc(c.venue_my)}"></label>
      <label><span>Level</span><select name="level">${opts([["", "— not set —"], ...LEVELS.map(l => [l, levelText(l, "en") + " · " + LEVEL_NAME.my[l]])], c.level || "")}</select></label>
      <label><span>Telegram link</span><input name="telegramUrl" placeholder="https://t.me/…" autocapitalize="none" value="${esc(c.telegramUrl)}"></label>
      <label><span>Zoom link</span><input name="zoomUrl" placeholder="https://zoom.us/j/…" autocapitalize="none" value="${esc(c.zoomUrl)}"></label>
      <label><span>Status</span><select name="status">${opts([["active", "Active"], ["completed", "Completed"]], c.status || "active")}</select></label>
      <label><span>On website</span><select name="public">${opts([["yes", "Show on public schedule"], ["no", "Keep private"]], c.public === false ? "no" : "yes")}</select></label>
    </form><p class="note center" id="durNote" aria-live="polite"></p><button class="btn wide" id="mSave">Save</button>`);
  const updDur = () => {   // live preview of the end date and number of sessions
    const f = $("#mForm").elements, sr = readSessions(f, SESS_L);
    const i = courseInfo({ startDate: f.startDate.value, durationMonths: f.durationMonths.value, sessions: sr.list || [] });
    $("#durNote").textContent = !i ? "" : sr.error ? sr.error : `Ends ${fmtDate(i.end, "en")} · ${i.total} sessions in total`;
  };
  $("#mForm").addEventListener("input", updDur); $("#mForm").addEventListener("change", updDur); updDur();
  $("#mSave").onclick = async () => {
    const f = $("#mForm").elements, t = users.find(u => u.id === f.teacherId.value);
    if (!Number.isInteger(Number(f.priceMMK.value)) || Number(f.priceMMK.value) < 0) return mErr("Enter a whole-number MMK class price.");
    if (!!f.startDate.value !== !!f.durationMonths.value) return mErr("Set both the start date and the duration, or leave both empty.");
    const sr = readSessions(f, SESS_L); if (sr.error) return mErr(sr.error);
    const d = { programId: f.programId.value, label: f.label.value.trim(), teacherId: f.teacherId.value, teacherName: t ? t.name : "",
      ...scheduleFields(sr.list, f.tz.value), venue_en: f.venue_en.value.trim(), venue_my: f.venue_my.value.trim() || f.venue_en.value.trim(),
      status: f.status.value, public: f.public.value === "yes", level: f.level.value, priceMMK: Number(f.priceMMK.value), startDate: f.startDate.value, durationMonths: f.durationMonths.value ? Number(f.durationMonths.value) : "", telegramUrl: safeUrl(f.telegramUrl.value), zoomUrl: safeUrl(f.zoomUrl.value) };
    if ((f.telegramUrl.value.trim() && !d.telegramUrl) || (f.zoomUrl.value.trim() && !d.zoomUrl)) return mErr("Links must start with https://");
    const ref = c.id ? db.collection("classes").doc(c.id) : db.collection("classes").doc(), pub = db.collection("publicSchedule").doc(ref.id);
    const b = db.batch();
    b.set(ref, { ...d, ...(c.id ? {} : { createdAt: firebase.firestore.FieldValue.serverTimestamp() }) }, { merge: true });
    // Only non-sensitive fields go to the public schedule (no teacher or student information).
    if (d.public && d.status === "active") b.set(pub, { programId: d.programId, label: d.label, day: d.day, time: d.time, sessions: d.sessions, tz: d.tz, venue_en: d.venue_en, venue_my: d.venue_my, level: d.level, startDate: d.startDate, durationMonths: d.durationMonths, priceMMK: d.priceMMK });
    else b.delete(pub);
    try { await b.commit(); closeModal(); toast("Class saved"); } catch (e) { console.error(e); mErr("Could not save. Try again."); }
  };
}

async function deleteClass(c) {
  if (!c || !await confirmSheet("Delete this class and remove its students from it?")) return;
  const b = db.batch();
  b.delete(db.collection("classes").doc(c.id)); b.delete(db.collection("publicSchedule").doc(c.id));
  members.filter(m => m.classId === c.id).forEach(m => b.delete(db.collection("memberships").doc(m.id)));
  const snaps = await Promise.all(["exams", "grades", "attendance", "attendanceEntries", "materials", "messages", "reviews"].map(n => db.collection(n).where("classId", "==", c.id).get()));
  const refs = snaps.flatMap(s => s.docs.map(d => d.ref));
  await b.commit();
  for (let i = 0; i < refs.length; i += 400) { const bb = db.batch(); refs.slice(i, i + 400).forEach(r => bb.delete(r)); await bb.commit(); }
  toast("Class deleted");
}

/* ---------- Students in a class ---------- */
function openMembers(c) {
  const cur = new Set(members.filter(m => m.classId === c.id).map(m => m.studentId));
  const stu = users.filter(u => u.role === "student" && (u.status !== "inactive" || cur.has(u.id))).sort((a, b) => (a.loginId || "").localeCompare(b.loginId || ""));
  const memberOf = uid => members.find(m => m.classId === c.id && m.studentId === uid);
  const historyFor = m => {
    const h = Array.isArray(m?.paymentHistory) ? m.paymentHistory.slice().sort((a, b) => String(b.recordedAt || "").localeCompare(String(a.recordedAt || ""))) : [];
    if (!h.length) return "";
    return `<details class="pay-hist"><summary>Payment history · ${h.length} record${h.length === 1 ? "" : "s"}</summary><ul>${h.map(p => `<li><span>${esc(payDate(p.recordedAt))}</span><b>${esc(payAmount(p.amountMMK))}</b><small>${esc(payBy(p.recordedBy))}</small></li>`).join("")}</ul></details>`;
  };
  sheet(`Students & payments · ${progName(c.programId)}`, `
    <ul class="group" style="margin-top:14px">${stu.map(u => {
      const m = memberOf(u.id);
      return `<li class="pay-row"><label class="chk"><input type="checkbox" value="${u.id}" ${cur.has(u.id) ? "checked" : ""}>
      <span><b>${esc(u.name)}</b><small>ID: ${esc(u.loginId)}</small><small>Paid / payment total (MMK): <input type="number" min="0" step="1" data-paid="${u.id}" value="${Number(m?.paidMMK || 0)}"></small></span></label>${historyFor(m)}</li>`;
    }).join("") || `<li class="empty"><div>No students yet. Create student accounts first.</div></li>`}</ul>
    <button class="btn wide" id="mSave">Save</button>`);
  $("#mSave").onclick = async () => {
    const now = new Set($$('#modal input[type=checkbox]:checked').map(i => i.value)), b = db.batch();
     for (const uid of now) { const paid = Number($(`#modal [data-paid="${uid}"]`)?.value || 0); if (!Number.isInteger(paid) || paid < 0) return mErr("Payment must be a non-negative whole number."); }
     now.forEach(uid => { const paidInput = $(`#modal [data-paid="${uid}"]`), paidMMK = Number(paidInput?.value || 0); if (!cur.has(uid)) { const u = stu.find(x => x.id === uid);
      b.set(db.collection("memberships").doc(`${c.id}_${uid}`), { classId: c.id, studentId: uid, studentName: u.name, loginId: u.loginId, status: "enrolled", paidMMK, paymentHistory: paidMMK ? [{ amountMMK: paidMMK, recordedAt: new Date().toISOString(), recordedBy: auth.currentUser.uid }] : [], createdAt: firebase.firestore.FieldValue.serverTimestamp() }); } else { const m=members.find(x=>x.classId===c.id&&x.studentId===uid); if(m && paidMMK!==Number(m.paidMMK||0)) b.update(db.collection("memberships").doc(m.id),{paidMMK,paymentHistory:firebase.firestore.FieldValue.arrayUnion({amountMMK:paidMMK-Number(m.paidMMK||0),recordedAt:new Date().toISOString(),recordedBy:auth.currentUser.uid})}); } });
    cur.forEach(uid => { if (!now.has(uid)) b.delete(db.collection("memberships").doc(`${c.id}_${uid}`)); });
    try { await b.commit(); closeModal(); toast("Class students updated"); } catch (e) { console.error(e); mErr("Could not save. Try again."); }
  };
}

/* ---------- Exams, grades and completion for one class ---------- */
async function openRecords(c) {
  const keep = $(".sheet", modal) ? $(".sheet", modal).scrollTop : 0;
  const [ex, gr] = await Promise.all([db.collection("exams").where("classId", "==", c.id).get(), db.collection("grades").where("classId", "==", c.id).get()]);
  const exams = ex.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const grades = gr.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.studentName || "").localeCompare(b.studentName || ""));
  const mem = members.filter(m => m.classId === c.id).sort((a, b) => (a.loginId || "").localeCompare(b.loginId || ""));
  const rowBtn = (a, id, label, cls = "danger") => `<button class="btn small ${cls}" data-r="${a}" data-id="${id}">${label}</button>`;
  const none = m => `<li class="empty"><div>${m}</div></li>`;

  sheet(`Records · ${progName(c.programId)}`, `
    <p class="sub">Exams</p>
    <ul class="group">${exams.map(e => `<li class="item"><div class="grow"><b>${esc(e.title)}</b><small>${esc(e.date)} ${esc(e.time)} ${e.venue ? "· " + esc(e.venue) : ""}${safeUrl(e.link) ? " · link ✓" : ""}</small></div>${rowBtn("delExam", e.id, "Delete")}</li>`).join("") || none("No exams yet.")}</ul>
    <form id="exForm" class="group form" style="margin-top:10px" novalidate>
      <label><span>Title</span><input name="title" placeholder="Midterm exam"></label>
      <label><span>Date</span><input name="date" type="date"></label>
      <label><span>Time</span><input name="time" placeholder="7:00 PM"></label>
      <label><span>Place</span><input name="venue" placeholder="Online"></label>
      <label><span>Zoom / exam link</span><input name="link" placeholder="https://" autocapitalize="none"></label></form>
    <button class="btn small wide" data-r="addExam">Add exam</button>

    <p class="sub">Students · completion</p>
    <ul class="group">${mem.map(m => `<li class="item"><div class="grow"><b>${esc(m.studentName)}</b><small>ID: ${esc(m.loginId)}${m.certNo ? " · " + esc(m.certNo) : ""}</small></div>
      <span class="pill s-${m.status === "completed" ? "enrolled" : "active"}">${esc(m.status || "enrolled")}</span>
      ${m.status === "completed" ? rowBtn("reopen", m.id, "Reopen", "ghost") : rowBtn("complete", m.id, "Mark completed", "")}</li>`).join("") || none("No students in this class yet.")}</ul>

    <p class="sub">Grades</p>
    <ul class="group">${grades.map(g => `<li class="item"><div class="grow"><b>${esc(g.studentName)} · ${esc(g.title)}</b><small>${esc(g.score)} / ${esc(g.max)} (${pctOf(g)}%)${g.comment ? " · " + esc(g.comment) : ""}</small></div>${rowBtn("delGrade", g.id, "Delete")}</li>`).join("") || none("No grades yet.")}</ul>
    ${mem.length ? `<form id="grForm" class="group form" style="margin-top:10px" novalidate>
      <label><span>Student</span><select name="student">${opts(mem.map(m => [m.studentId, `${m.studentName} (${m.loginId})`]), "")}</select></label>
      <label><span>Title</span><input name="title" placeholder="Midterm exam"></label>
      <label><span>Score</span><input name="score" type="number" step="any" inputmode="decimal"></label>
      <label><span>Out of</span><input name="max" type="number" step="any" value="100"></label>
      <label><span>Comment</span><input name="comment"></label></form>
    <button class="btn small wide" data-r="addGrade">Add grade</button>` : ""}`, "Close");
  const root = $(".sheet", modal); root.scrollTop = keep;

  root.onclick = async e => {
    const b = e.target.closest("[data-r]"); if (!b) return;
    const a = b.dataset.r, id = b.dataset.id;
     try {
      if (a === "addExam") {
        const f = $("#exForm").elements;
        if (!f.title.value.trim() || !f.date.value) return mErr("Exam needs a title and a date.");
        if (f.link.value.trim() && !safeUrl(f.link.value)) return mErr("Links must start with https://");
        await db.collection("exams").add({ classId: c.id, title: f.title.value.trim(), date: f.date.value, time: f.time.value.trim(), venue: f.venue.value.trim(), link: safeUrl(f.link.value) });
      }
      if (a === "delExam") await db.collection("exams").doc(id).delete();
      if (a === "addGrade") {
        const f = $("#grForm").elements, m = mem.find(x => x.studentId === f.student.value), score = parseFloat(f.score.value), max = parseFloat(f.max.value);
        if (!f.title.value.trim() || isNaN(score) || isNaN(max) || max <= 0 || score < 0 || score > max) return mErr("Enter a title and a score between 0 and the maximum.");
        await db.collection("grades").add({ classId: c.id, studentId: m.studentId, studentName: m.studentName, title: f.title.value.trim(), score, max, comment: f.comment.value.trim(), createdAt: FV.serverTimestamp() });
      }
      if (a === "delGrade") await db.collection("grades").doc(id).delete();
      if (a === "complete") {
        const serial = db.collection("certificateVerifications").doc().id.toUpperCase(), certNo = `CLC-${new Date().getFullYear()}-${serial}`, certRef = db.collection("certificateVerifications").doc(certNo), now = FV.serverTimestamp(), b = db.batch();
        b.update(db.collection("memberships").doc(id), { status: "completed", completedAt: now, certNo, certificateId: certNo });
        const member=members.find(m=>m.id===id);
        b.set(certRef, { certificateNo: certNo, classTitle: progName(c.programId), studentInitials: initialsOf(member?.studentName), issuedAt: now, valid: true });
         await b.commit();
        Object.assign(members.find(m => m.id === id), { status: "completed", certNo, certificateId: certNo });
      }
      if (a === "reopen") {
        const row = members.find(m => m.id === id), b = db.batch();
        b.update(db.collection("memberships").doc(id), { status: "enrolled", completedAt: FV.delete(), certNo: FV.delete(), certificateId: FV.delete() });
        if (row?.certificateId) { b.delete(db.collection("certificateVerifications").doc(row.certificateId)); if(row.certNo) b.delete(db.collection("certificateNumberIndex").doc(row.certNo)); }
        await b.commit(); Object.assign(row || {}, { status: "enrolled", certNo: "", certificateId: "" });
      }
      openRecords(c);
    } catch (err) { console.error(err); mErr("Could not save. Try again."); }
  };
}

/* ---------- Preview a student or teacher profile ---------- */
async function openPreview(u) {
  if (!u) return;
  const row = (k, v) => v ? `<li><span>${k}</span><b>${esc(v)}</b></li>` : "";
  const info = `<ul class="group info" style="margin-top:14px">${row("Name", u.name)}${row("Login ID", u.loginId)}${row("Email", u.email)}${row("Phone", u.phone)}${row("Location", u.location)}${row("Status", u.status || "active")}${row("Joined", when(u.createdAt))}</ul>
    ${u.about ? `<p class="sub">About</p><p class="body">${esc(u.about).replace(/\n/g, "<br>")}</p>` : ""}`;
  let extra = "";
  if (u.role === "student") {
    const en = await db.collection("attendanceEntries").where("studentId", "==", u.id).get();
    const entries = en.docs.map(d => d.data());
    const mine = members.filter(m => m.studentId === u.id).map(m => ({ m, c: classes.find(x => x.id === m.classId) })).filter(r => r.c);
    extra = `<p class="sub">Classes</p><ul class="group">${mine.map(({ m, c }) => { const s = attStats(entries.filter(x => x.classId === c.id).map(x => x.status));
      return `<li class="item"><div class="grow"><b>${esc(progName(c.programId))}${c.label ? " · " + esc(c.label) : ""}</b><small>${esc(scheduleLine(c, DAYS))} · ${esc(c.teacherName || "No teacher")}</small>
        <small>Attendance: ${s.pct === null ? "no records yet" : s.pct + "% (" + s.present + " present, " + s.late + " late, " + s.absent + " absent, " + s.excused + " excused)"}</small></div>
        <span class="pill s-${m.status === "completed" ? "enrolled" : "active"}">${esc(m.status || "enrolled")}</span></li>`; }).join("") || `<li class="empty"><div>Not in any class yet.</div></li>`}</ul>`;
  } else {
    const pf = await db.collection("teacherProfiles").doc(u.id).get();
    const p = pf.exists ? pf.data() : {};
    const mine = classes.filter(c => c.teacherId === u.id);
    extra = `<p class="sub">Intro video</p>${safeUrl(p.introVideo) ? videoBlock(p.introVideo, "▶ Open video") : `<p class="note">No intro video yet.</p>`}
      <p class="sub">Classes taught</p><ul class="group">${mine.map(c => { const n = members.filter(m => m.classId === c.id).length;
      return `<li class="item"><div class="grow"><b>${esc(progName(c.programId))}${c.label ? " · " + esc(c.label) : ""}</b><small>${esc(scheduleLine(c, DAYS))}${c.level ? " · " + esc(levelText(c.level, "en")) : ""}</small><small>${n} student${n === 1 ? "" : "s"}</small></div></li>`; }).join("") || `<li class="empty"><div>No classes assigned.</div></li>`}</ul>`;
  }
  sheet(`${u.role === "teacher" ? "Teacher" : "Student"} profile`, info + extra, "Close");
}

/* ---------- Reply to a report ---------- */
function openReply(r) {
  if (!r) return;
  sheet("Reply to report", `<p class="note center">${esc(r.fromName)} · ${esc(r.subject || "")}</p><p class="body" style="margin-top:8px">${esc(r.text)}</p>
    <form id="rpf" class="group form" novalidate><label><textarea name="reply" rows="4" maxlength="1000" style="text-align:left" placeholder="Your reply">${esc(r.adminReply)}</textarea></label></form>
    <button class="btn wide" id="mSave">Save reply and mark resolved</button>`);
  $("#mSave").onclick = async () => {
    const reply = $("#rpf").elements.reply.value.trim(); if (!reply) return mErr("Write a reply first.");
    try { await db.collection("reports").doc(r.id).update({ adminReply: reply, status: "resolved", repliedAt: firebase.firestore.FieldValue.serverTimestamp() }); closeModal(); toast("Reply saved"); }
    catch (e) { console.error(e); mErr("Could not save. Try again."); }
  };
}

/* ---------- Step 8: Admin Settings + website maintenance mode (additive siteContent/settings; CLIENT-SIDE ONLY) ---------- */
async function openSettings() {
  const ref = db.collection("siteContent").doc("settings");
  let cur = {}; try { const d = await ref.get(); cur = d.exists ? d.data() : {}; } catch {}
  $("#list").innerHTML = `<li class="item"><div class="grow" style="width:100%">
    <p class="sub">Website maintenance</p>
    <form id="setForm" class="group form" novalidate>
      <label class="chk top"><input type="checkbox" name="maintenance" ${cur.maintenance ? "checked" : ""}><span><b>Maintenance mode</b><small>Show maintenance page to visitors. Admin can still bypass. Client-side only; data still protected by firestore.rules; not a security boundary.</small></span></label>
      <label><span>Message</span><input name="maintenanceMessage" maxlength="500" value="${esc(cur.maintenanceMessage || "")}" placeholder="We'll be back soon"></label>
      <label><span>Expected back</span><input name="maintenanceUntil" maxlength="100" value="${esc(cur.maintenanceUntil || "")}" placeholder="e.g. 2026-12-01 09:00"></label>
      <label><span>Scope</span><select name="maintenanceScope"><option value="public" ${cur.maintenanceScope !== "all" ? "selected" : ""}>Public site</option><option value="all" ${cur.maintenanceScope === "all" ? "selected" : ""}>Everything (public + portals)</option></select></label>
      <label class="chk top"><input type="checkbox" name="allowAdminBypass" ${cur.allowAdminBypass !== false ? "checked" : ""}><span><b>Allow admin bypass</b><small>Admin can still access to turn it off.</small></span></label>
    </form>
    <button class="btn wide" id="setSave" style="margin-top:12px">Save settings</button>
    <p class="note" id="setMsg" aria-live="polite" hidden></p>
  </div></li>`;
  $("#setSave").onclick = async () => {
    const f = $("#setForm").elements, b = $("#setSave"); b.disabled = true;
    const d = { maintenance: !!f.maintenance.checked, maintenanceMessage: f.maintenanceMessage.value.trim(), maintenanceUntil: f.maintenanceUntil.value.trim(), maintenanceScope: f.maintenanceScope.value, allowAdminBypass: !!f.allowAdminBypass.checked, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    try { await ref.set(d, { merge: true }); const m = $("#setMsg"); m.textContent = "Saved"; m.hidden = false; }
    catch (e) { console.error(e); const m = $("#setMsg"); m.textContent = "Could not save. Try again."; m.hidden = false; }
    finally { b.disabled = false; }
  };
}

/* ---------- Switch between Programs / Videos / Reviews on the Site tab ---------- */
$("#subseg").addEventListener("click", e => { const b = e.target.closest("[data-sub]"); if (b) { siteTab = b.dataset.sub; render(); } });

/* ---------- Scholarship request: read the essay and record your decision ---------- */
function openEssay(e) {
  if (!e) return;
  sheet("Scholarship request", `<p class="note center">${esc(e.name)} · ${e.scholarship === "full" ? "100%" : "50%"} requested · ${esc(e.course)}</p>
    <p class="body" style="white-space:pre-wrap;margin-top:12px;color:var(--text)">${esc(e.essay)}</p>
    <p class="note">This is private. Only you can read it.</p>
    <div class="acts" style="justify-content:center;margin-top:10px">
      <button class="btn small" data-d="full">Grant 100%</button><button class="btn small" data-d="half">Grant 50%</button>
      <button class="btn small danger" data-d="declined">Decline</button><button class="btn small ghost" data-d="">Clear</button></div>`, "Close");
  $$("[data-d]", modal).forEach(b => b.onclick = async () => {
    try { await db.collection("enrolments").doc(e.id).update({ scholarshipDecision: b.dataset.d }); closeModal(); toast("Decision saved"); }
    catch (err) { console.error(err); mErr("Could not save. Try again."); }
  });
}

/* ---------- "How to use" video links ---------- */
function openGuides() {
  sheet("How-to video links", `<p class="note center">Paste a link to a short tutorial video for each group (YouTube, Facebook, Telegram…). Leave empty to hide it.</p>
    <form id="mForm" class="group form" style="margin-top:12px" novalidate>
      <label><span>Visitors</span><input name="guest" placeholder="https://" autocapitalize="none" value="${esc(guides.guest)}"></label>
      <label><span>Students</span><input name="student" placeholder="https://" autocapitalize="none" value="${esc(guides.student)}"></label>
      <label><span>Teachers</span><input name="teacher" placeholder="https://" autocapitalize="none" value="${esc(guides.teacher)}"></label></form>
    <button class="btn wide" id="mSave">Save</button>`);
  $("#mSave").onclick = async () => {
    const f = $("#mForm").elements, d = {};
    for (const k of ["guest", "student", "teacher"]) { const v = f[k].value.trim(); if (v && !safeUrl(v)) return mErr("Links must start with https://"); d[k] = v ? safeUrl(v) : ""; }
    try { await db.collection("siteContent").doc("guides").set({ ...d, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }); closeModal(); toast("Saved"); }
    catch (e) { console.error(e); mErr("Could not save. Try again."); }
  };
}

/* ---------- Publish a student review as a testimonial (first name only) ---------- */
async function publishReview(r) {
  if (!r) return;
  const name = await promptSheet("Name to show on the website (first name is best):", (r.studentName || "").split(" ")[0]);
  if (name === null) return;
  const b = db.batch();
  b.set(db.collection("testimonials").doc(r.id), { name: name.trim() || "A CLC student", programId: r.programId || "", rating: r.rating, text: r.text, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
  b.update(db.collection("reviews").doc(r.id), { status: "approved" });
  await b.commit(); toast("Published on the website");
}

/* ---------- Announcements (write now or schedule; everyone, students, teachers, or one class) ---------- */
const className = id => { const c = classes.find(x => x.id === id); return c ? progName(c.programId) + (c.label ? " · " + c.label : "") : "(deleted class)"; };
const audLabel = a => a.audience === "all" ? "Everyone (students & teachers)" : a.audience === "students" ? "All students" : a.audience === "teachers" ? "All teachers" : "Class: " + className(a.classId);
const toLocalInput = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function openAnnouncement(a = {}) {
  const scheduled = !!a.id && ts(a.publishAt) > Date.now();
  sheet(a.id ? "Edit announcement" : "New announcement", `
    <form id="mForm" class="group form" style="margin-top:14px" novalidate>
      <label><span>Title</span><input name="title" maxlength="120" value="${esc(a.title)}"></label>
      <label><span>Message</span><textarea name="text" rows="5" maxlength="2000">${esc(a.text)}</textarea></label>
      <label><span>Send to</span><select name="audience">${opts([["all", "Everyone (students & teachers)"], ["students", "All students"], ["teachers", "All teachers"], ["class", "One class (its students and teacher)"]], a.audience || "all")}</select></label>
      <label id="clsRow" hidden><span>Class</span><select name="classId">${opts(classes.map(c => [c.id, className(c.id)]), a.classId)}</select></label>
      <label><span>Publish</span><select name="when">${opts([["now", "Now"], ["later", "Schedule for later"]], scheduled ? "later" : "now")}</select></label>
      <label id="atRow" hidden><span>Date &amp; time</span><input type="datetime-local" name="at" value="${scheduled ? toLocalInput(ts(a.publishAt)) : ""}"></label>
    </form><p class="note center">Scheduled times use this device’s time zone. People see the announcement from that moment on.</p>
    <button class="btn wide" id="mSave">${a.id ? "Save" : "Publish"}</button>`);
  const f = $("#mForm").elements, sync = () => { $("#clsRow").hidden = f.audience.value !== "class"; $("#atRow").hidden = f.when.value !== "later"; };
  $("#mForm").addEventListener("change", sync); sync();
  $("#mSave").onclick = async () => {
    const title = f.title.value.trim(), text = f.text.value.trim(), audience = f.audience.value, SV = firebase.firestore.FieldValue.serverTimestamp();
    if (!title || !text) return mErr("Please write a title and a message.");
    if (audience === "class" && !f.classId.value) return mErr("Choose a class (add a class first if the list is empty).");
    let publishAt;
    if (f.when.value === "later") {
      const ms = new Date(f.at.value).getTime();
      if (!f.at.value || isNaN(ms)) return mErr("Choose the date and time.");
      publishAt = firebase.firestore.Timestamp.fromMillis(ms);
    } else publishAt = a.id && !scheduled ? a.publishAt : SV;   // editing a live one keeps its original time
    const btn = $("#mSave"); btn.disabled = true;
    try {
      if (a.id) await db.collection("announcements").doc(a.id).update({ title, text, audience, publishAt, classId: audience === "class" ? f.classId.value : firebase.firestore.FieldValue.delete(), updatedAt: SV });
      else await db.collection("announcements").add({ title, text, audience, publishAt, ...(audience === "class" ? { classId: f.classId.value } : {}), fromUid: auth.currentUser.uid, fromName: "CLC Admin", fromRole: "admin", createdAt: SV });
      closeModal(); toast(f.when.value === "later" ? "Announcement scheduled" : "Announcement published");
    } catch (e) { console.error(e); mErr("Could not save. Try again."); btn.disabled = false; }
  };
}
