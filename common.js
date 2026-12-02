/* Shared helpers for the website, student, teacher and admin pages (loaded before each page's own script). */

const _esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SITE_URL = "https://circleedumm-art.github.io";   // used inside certificate QR codes; change it if you move to your own domain

/* ---------- Course levels (A1–C2 with Burmese names, beginner → proficient) ---------- */
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LEVEL_NAME = {
  en: { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper-intermediate", C1: "Advanced", C2: "Proficient" },
  my: { A1: "အခြေခံ", A2: "အခြေခံအထက်", B1: "အလယ်အလတ်", B2: "အလယ်အလတ်အထက်", C1: "အဆင့်မြင့်", C2: "ကျွမ်းကျင်" }
};
const levelText = (code, lang) => code && LEVEL_NAME[lang][code] ? `${code} · ${LEVEL_NAME[lang][code]}` : "";

/* ---------- Links: only https links are ever shown or opened ---------- */
const safeUrl = u => { u = String(u || "").trim(); return /^https:\/\/[^\s"'<>]{3,500}$/i.test(u) ? u : ""; };
const linkBtn = (url, label, cls = "ghost") => { const u = safeUrl(url); return u ? `<a class="btn small ${cls}" href="${_esc(u)}" target="_blank" rel="noopener noreferrer">${_esc(label)}</a>` : ""; };
const ytId = u => { const m = String(u).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ""; };
function videoBlock(url, label, opts = {}) {   // Phase 7d: restrained, captioned, privacy; safe https only; no Storage
  const u = safeUrl(url); if (!u) return "";
  const id = ytId(u);
  const title = _esc(opts.title || label || "video");
  // YouTube no-cookie + ask player to show captions; no invented <track> file (captions from YouTube if present)
  const params = "cc_load_policy=1&rel=0" + (opts.lang === "my" ? "&cc_lang_pref=my&hl=my" : opts.lang ? "&cc_lang_pref=" + encodeURIComponent(opts.lang) : "");
  const vid = id ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?${params}" title="${title}" loading="lazy" allowfullscreen allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"></iframe></div>` : "";
  return vid + linkBtn(u, label);
}

/* ---------- Attendance maths and charts ---------- */
// Present + Late count as attended. Excused sessions are left out of the percentage.
function attStats(list) {
  const c = { present: 0, late: 0, absent: 0, excused: 0 };
  list.forEach(s => { if (s in c) c[s]++; });
  const attended = c.present + c.late, counted = attended + c.absent;
  return { ...c, total: list.length, pct: counted ? Math.round(attended / counted * 100) : null };
}
function donut(c) {
  const tot = c.present + c.late + c.absent + c.excused, R = 40, C = 2 * Math.PI * R, col = { present: "var(--ok)", late: "var(--warn)", absent: "var(--bad)", excused: "var(--sub)" };
  let off = 0;
  const segs = tot ? ["present", "late", "absent", "excused"].map(k => {
    const len = c[k] / tot * C; if (!len) return "";
    const s = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${col[k]}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;
    off += len; return s;
  }).join("") : "";
  return `<svg viewBox="0 0 120 120" width="108" height="108" role="img" aria-label="${c.pct ?? 0}%"><circle cx="60" cy="60" r="${R}" fill="none" stroke="rgba(120,120,128,.25)" stroke-width="16"/>${segs}
    <text x="60" y="67" text-anchor="middle" font-size="22" font-weight="500" fill="currentColor">${c.pct === null ? "–" : c.pct + "%"}</text></svg>`;
}
const pctBar = p => `<div class="pbar"><i style="width:${p ?? 0}%"></i></div>`;

/* ---------- Messages (not real time: loaded when opened) ---------- */
const ts = d => d && d.toMillis ? d.toMillis() : (d && d.ms) || 0;
const when2 = d => { const x = new Date(ts(d)); return ts(d) ? x.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; };
const bubbles = (list, me) => list.map(m => `<div class="bub ${m.from === me ? "me" : "them"}">${_esc(m.text)}<small>${when2(m.createdAt)}</small></div>`).join("");
const readKey = k => "clc_read_" + k;
function unread(key, list, me) {
  let last = 0; try { last = Number(localStorage.getItem(readKey(key)) || 0); } catch {}
  return list.filter(m => m.from !== me && !m.readAt && ts(m.createdAt) > last).length;
}
function markRead(key, list) { try { localStorage.setItem(readKey(key), String(Math.max(0, ...list.map(x => ts(x.createdAt))))); } catch {} }

function threadSheet(modal, { title, list, me, t, onSend, onClose }) {
  const paint = () => { const box = modal.querySelector(".thread"); box.innerHTML = bubbles(list, me) || `<p class="note center">${_esc(t("noMsgs"))}</p>`; box.scrollTop = box.scrollHeight; };
  modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${_esc(title)}</h3><div class="thread"></div>
    <form class="group form" style="margin-top:10px" onsubmit="return false"><label><textarea name="text" rows="2" maxlength="1000" placeholder="${_esc(t("typeMsg"))}" style="text-align:left"></textarea></label></form>
    <button class="btn wide" id="tsend">${_esc(t("send"))}</button><button class="link" id="tclose">${_esc(t("close"))}</button></div>`;
  modal.hidden = false; paint();
  modal.querySelector("#tclose").onclick = () => { modal.hidden = true; modal.innerHTML = ""; if (onClose) onClose(); };
  modal.querySelector("#tsend").onclick = async () => {
    const ta = modal.querySelector("textarea"), text = ta.value.trim(), b = modal.querySelector("#tsend"); if (!text) return;
    b.disabled = true;
    try { list.push(await onSend(text)); ta.value = ""; paint(); } catch (e) { console.error(e); typeof toast === "function" ? toast(t("fail")) : alert(t("fail")); } finally { b.disabled = false; }
  };
}

/* ---------- Logo: use logo-dark.png in the dark theme ----------
   Put a light-coloured version of the logo next to logo.png and name it logo-dark.png.
   If that file is missing, the normal logo stays. Works on every page, whichever script switches the theme. */
(function () {
  let darkOk = false;
  const apply = () => {
    const want = darkOk && document.documentElement.dataset.theme === "dark" ? "logo-dark.png" : "logo.png";
    document.querySelectorAll("img.logo-img").forEach(img => { if (img.getAttribute("src") !== want) img.setAttribute("src", want); });
  };
  const probe = new Image();
  probe.onload = () => { darkOk = true; apply(); };
  probe.src = "logo-dark.png";
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();

/* ---------- Announcements ----------
   audience: "all" | "students" | "teachers" | "class" (with classId). publishAt lets the admin schedule one for later:
   people only see an announcement once publishAt has passed. */
const annTimeText = (ms, lang) => ms ? new Date(ms).toLocaleString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const annIsLive = (a, now = Date.now()) => !ts(a.publishAt) || ts(a.publishAt) <= now;
const annKey = uid => "clc_ann_seen_" + uid;
const annLast = uid => { try { return Number(localStorage.getItem(annKey(uid)) || 0); } catch { return 0; } };
const annUnseen = (uid, list) => { const last = annLast(uid); return list.filter(a => ts(a.publishAt) > last).length; };
const annMarkSeen = (uid, list) => { try { localStorage.setItem(annKey(uid), String(Math.max(0, ...list.map(a => ts(a.publishAt))))); } catch {} };
// Everything this student/teacher is allowed to see, newest first. One simple query per audience (the rules check each one).
async function loadAnnouncements(db, me, classIds) {
  const col = db.collection("announcements");
  const qs = [col.where("audience", "==", "all"), col.where("audience", "==", me.role === "teacher" ? "teachers" : "students")];
  (classIds || []).forEach(id => qs.push(col.where("audience", "==", "class").where("classId", "==", id)));
  if (me.role === "teacher") qs.push(col.where("fromUid", "==", me.id));   // the teacher's own posts
  const snaps = await Promise.all(qs.map(q => q.get().catch(e => { console.error(e); return null; })));
  const map = new Map();
  snaps.forEach(s => s && s.docs.forEach(d => map.set(d.id, { id: d.id, ...d.data() })));
  return [...map.values()].sort((a, b) => ts(b.publishAt) - ts(a.publishAt));
}
function annItem(a, t, lang, seenAt, canDelete) {
  const who = a.fromRole === "admin" ? t("annAdmin") : (a.fromName || t("annTeacher"));
  return `<li class="item"><div class="grow"><b>${_esc(a.title)}</b><small>${_esc(who)} · ${_esc(annTimeText(ts(a.publishAt), lang))}</small>
    <small style="color:var(--text);white-space:pre-wrap">${_esc(a.text)}</small></div>
    ${ts(a.publishAt) > seenAt ? `<span class="pill s-pending">${_esc(t("annNew"))}</span>` : ""}
    ${canDelete ? `<button class="btn small danger" data-ann-del="${_esc(a.id)}">${_esc(t("annDelete"))}</button>` : ""}</li>`;
}

/* ---------- Report to admin ---------- */
function reportBlock(t, reports) {
  const rows = reports.slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt)).map(r => `<li class="item"><div class="grow"><b>${_esc(r.subject || "—")}</b><small>${_esc(r.text)}</small>
    ${r.adminReply ? `<small class="reply">${_esc(t("adminReply"))}: ${_esc(r.adminReply)}</small>` : ""}</div>
    <span class="pill s-${r.status === "resolved" ? "active" : "pending"}">${_esc(t(r.status === "resolved" ? "resolved" : "open"))}</span></li>`).join("");
  return `<p class="sub">${t("reportTitle")}</p><p class="note">${t("reportHelp")}</p>
    <form id="rf" class="group form" novalidate><label><span>${t("subject")}</span><input name="subject" maxlength="100"></label>
    <label><span>${t("message")}</span><textarea name="text" rows="3" maxlength="2000"></textarea></label></form>
    <button class="btn wide" id="rsend">${t("sendReport")}</button>
    <ul class="group" style="margin-top:14px">${rows || `<li class="empty"><div>${t("noReports")}</div></li>`}</ul>`;
}
function bindReportBlock(db, me, t, reports, redraw, toast) {
  $("#rsend").onclick = async () => {
    const f = $("#rf").elements, text = f.text.value.trim(); if (!text) return;
    const d = { fromUid: me.id, fromName: me.name, fromRole: me.role, loginId: me.loginId, subject: f.subject.value.trim(), text, status: "new", createdAt: firebase.firestore.FieldValue.serverTimestamp() };
    try { await db.collection("reports").add(d); reports.push({ ...d, createdAt: { ms: Date.now() } }); toast(t("reportSent")); redraw(); }
    catch (e) { console.error(e); toast(t("fail")); }
  };
}

/* ---------- Schedule: up to 3 weekly sessions per class, plus a time zone ---------- */
const DEFAULT_TZ = "Asia/Yangon";   // classes saved before time zones existed are treated as Myanmar Time
const TZ_LIST = [["Asia/Yangon", "Myanmar Time"], ["Asia/Bangkok", "Thailand"], ["Asia/Jakarta", "Indonesia (WIB)"], ["Asia/Singapore", "Singapore / Malaysia"],
  ["Asia/Kolkata", "India"], ["Europe/Prague", "Central Europe"], ["Europe/London", "United Kingdom"], ["America/New_York", "US Eastern"], ["UTC", "Universal Time"]];
const fmt12 = hm => { const [h, m] = String(hm).split(":").map(Number); return isNaN(h) ? "" : `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };
// Old classes have a single `day` and `time` text; new ones have `sessions` [{day, start, end}].
function sessionsOf(c) {
  const list = Array.isArray(c.sessions) ? c.sessions.filter(s => Number.isInteger(s.day) && s.day >= 0 && s.day <= 6) : [];
  if (list.length) return list.slice().sort((a, b) => a.day - b.day || String(a.start || "").localeCompare(String(b.start || "")));
  return Number.isInteger(c.day) ? [{ day: c.day, time: c.time }] : [];
}
const sessionTime = (s, lang) => s.start && s.end ? `${fmt12(s.start)} ${lang === "en" ? "to" : "–"} ${fmt12(s.end)}` : (s.time || "");
const firstKey = c => { const s = sessionsOf(c)[0]; return s ? s.day * 10000 + (parseInt(String(s.start || "0:0").replace(":", ""), 10) || 0) : 99999; };
// One line per class: sessions with the same time are joined, e.g. "Tuesday & Thursday 8:00 PM to 9:45 PM".
function whenText(c, days, lang) {
  const groups = [];
  sessionsOf(c).forEach(s => { const key = sessionTime(s, lang), g = groups.find(x => x.key === key); if (g) g.days.push(s.day); else groups.push({ key, days: [s.day] }); });
  const join = d => d.length < 2 ? d[0] : lang === "my" ? d.join(" နှင့် ") : d.slice(0, -1).join(", ") + " & " + d[d.length - 1];
  return groups.map(g => `${join(g.days.map(d => days[d]))} ${g.key}`.trim()).join(" · ");
}
const scheduleLine = (c, days, lang) => whenText(c, days, lang || "en");

/* ---------- Course duration: start date + months -> end date and number of sessions ---------- */
const isoToUTC = iso => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d); };
const utcToISO = ms => new Date(ms).toISOString().slice(0, 10);
function addMonthsISO(iso, n) {
  const [y, m, d] = iso.split("-").map(Number), total = (m - 1) + n, ny = y + Math.floor(total / 12), nm = total % 12;
  return utcToISO(Date.UTC(ny, nm, Math.min(d, new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate())));
}
function courseInfo(c) {
  if (!c.startDate || !c.durationMonths) return null;
  const months = Number(c.durationMonths), end = utcToISO(isoToUTC(addMonthsISO(c.startDate, months)) - 864e5);
  const days = new Set(sessionsOf(c).map(s => s.day)); let total = 0;
  for (let t = isoToUTC(c.startDate); t <= isoToUTC(end); t += 864e5) if (days.has((new Date(t).getUTCDay() + 6) % 7)) total++;
  return { start: c.startDate, end, months, total };
}
const fmtDate = (iso, lang) => new Date(isoToUTC(iso)).toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
function durationText(c, lang) {
  const i = courseInfo(c); if (!i) return "";
  return lang === "my" ? `${i.months} လ · ${i.total} ကြိမ် · ${fmtDate(i.start, lang)} – ${fmtDate(i.end, lang)}`
    : `${i.months} month${i.months === 1 ? "" : "s"} · ${i.total} sessions · ${fmtDate(i.start, lang)} – ${fmtDate(i.end, lang)}`;
}

/* ---------- Scholarship essay: 250 words, or 10 sentences when written in Burmese ---------- */
function essayStats(text) {
  const letters = (text.match(/\p{L}/gu) || []).length, my = (text.match(/[\u1000-\u109F]/g) || []).length;
  if (letters && my / letters > 0.3) return { unit: "sentences", n: text.split(/[။.!?\n]+/).map(x => x.trim()).filter(Boolean).length, min: 3, max: 10 };
  return { unit: "words", n: text.trim() ? text.trim().split(/\s+/).length : 0, min: 30, max: 250 };
}
const stars = n => "★".repeat(n) + "☆".repeat(5 - n);


function offsetMin(tz, d) {   // minutes that `tz` is ahead of UTC at instant d
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
    .formatToParts(d).filter(x => x.type !== "literal").map(x => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
}
const offsetText = m => { const a = Math.abs(m), h = Math.floor(a / 60), mi = a % 60; return "UTC" + (m === 0 ? "" : (m < 0 ? "-" : "+") + h + (mi ? ":" + String(mi).padStart(2, "0") : "")); };
const tzLabel = tz => { const n = (TZ_LIST.find(x => x[0] === tz) || [tz, tz])[1]; try { return `${n} (${offsetText(offsetMin(tz, new Date()))})`; } catch { return n; } };
const tzOptions = sel => TZ_LIST.map(([v]) => `<option value="${v}" ${v === (sel || DEFAULT_TZ) ? "selected" : ""}>${_esc(tzLabel(v))}</option>`).join("");

const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const wdIndex = (tz, d) => WD.indexOf(new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" }).format(d));
function instantFor(tz, day, hm) {   // the next real moment when `day` + `hm` happens in `tz`
  const [H, M] = hm.split(":").map(Number), now = new Date();
  for (let k = 0; k < 8; k++) {
    const probe = new Date(now.getTime() + k * 864e5); if (wdIndex(tz, probe) !== day) continue;
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(probe).filter(x => x.type !== "literal").map(x => [x.type, +x.value]));
    const base = Date.UTC(p.year, p.month - 1, p.day, H, M);
    let t = base - offsetMin(tz, new Date(base)) * 60000; t = base - offsetMin(tz, new Date(t)) * 60000;
    return new Date(t);
  }
  return null;
}
// The same session in the viewer's own time zone, or null when it would look the same.
function localSession(s, tz, myTz) {
  try {
    myTz = myTz || Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!s.start || !s.end || !myTz || myTz === tz) return null;
    const st = instantFor(tz, s.day, s.start); if (!st || offsetMin(tz, st) === offsetMin(myTz, st)) return null;
    const [h1, m1] = s.start.split(":").map(Number), [h2, m2] = s.end.split(":").map(Number);
    let dur = (h2 * 60 + m2) - (h1 * 60 + m1); if (dur <= 0) dur += 1440;
    const hm = d => new Intl.DateTimeFormat("en-GB", { timeZone: myTz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
    return { day: wdIndex(myTz, st), start: hm(st), end: hm(new Date(st.getTime() + dur * 60000)), tz: myTz, offset: offsetText(offsetMin(myTz, st)) };
  } catch { return null; }
}

// Form fields for up to three sessions, and reading them back.
function sessionFields(sessions, days, L) {
  return [0, 1, 2].map(i => {
    const s = sessions[i] || {};
    const options = (i ? `<option value="">${_esc(L.none)}</option>` : "") + days.map((d, k) => `<option value="${k}" ${s.day === k || (i === 0 && s.day === undefined && k === 0) ? "selected" : ""}>${_esc(d)}</option>`).join("");
    return `<label class="sess"><span>${_esc(L.session)} ${i + 1}${i ? ` (${_esc(L.optional)})` : ""}</span><select name="sd${i}">${options}</select>
      <input type="time" name="ss${i}" value="${_esc(s.start || "")}"><input type="time" name="se${i}" value="${_esc(s.end || "")}"></label>`;
  }).join("");
}
function readSessions(f, L) {
  const list = [];
  for (let i = 0; i < 3; i++) {
    const d = f["sd" + i].value, s = f["ss" + i].value, e = f["se" + i].value;
    if (i > 0 && d === "") continue;
    if (d === "" || !s || !e) return { error: `${L.needTimes} (${L.session || "#"} ${i + 1})` };
    if (s === e) return { error: L.sameTime };
    list.push({ day: Number(d), start: s, end: e });
  }
  list.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  return { list };
}
// When a 2nd or 3rd session gets a day, copy session 1's times into it if its times are still empty (most classes meet at the same time).
document.addEventListener("change", e => {
  const el = e.target, m = el && el.name && /^sd([12])$/.exec(el.name);
  if (!m || !el.value || !el.form) return;
  const f = el.form.elements, i = m[1];
  if (!f["ss" + i].value && !f["se" + i].value && f.ss0 && f.se0) { f["ss" + i].value = f.ss0.value; f["se" + i].value = f.se0.value; }
});
// Saved with the class; day/time keep the first session for older code.
const scheduleFields = (list, tz) => ({ sessions: list, tz, day: list[0].day, time: sessionTime(list[0]) });

/* ---------- Grades as percentages ---------- */
const pctOf = g => g.max ? Math.round(g.score / g.max * 100) : 0;
const gradePct = list => { const m = list.reduce((a, g) => a + (Number(g.max) || 0), 0), s = list.reduce((a, g) => a + (Number(g.score) || 0), 0); return m > 0 ? Math.round(s / m * 100) : null; };

/* ---------- Certificate signature ---------- */
const SIGNER = { name: "Min Khant Kyaw @ Peter", short: "Min Khant Kyaw", title: { en: "Founder & Academic Head", my: "တည်ထောင်သူနှင့် ပညာရေးဆိုင်ရာ ဦးဆောင်သူ" } };
const signatureBlock = lang => `<div class="sign"><img src="signature.png" alt="" width="160" height="56" decoding="async" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'sig-text',textContent:'${SIGNER.short}'}))">
  <div class="line"></div><b>${_esc(SIGNER.name)}</b><span>${_esc(SIGNER.title[lang] || SIGNER.title.en)}</span><span>Circle Learning Centre</span></div>`;

/* ---------- Strings used by more than one page ---------- */
const COMMON_T = {
  en: { noMsgs: "No messages yet.", typeMsg: "Write a message…", send: "Send", close: "Close", cancel: "Cancel", ok: "OK", confirm: "Confirm", fail: "Something went wrong. Try again.", refresh: "Refresh",
    reportTitle: "Report to admin", reportHelp: "Send a problem, suggestion or question to the CLC admin. This is not instant chat – the admin replies when available.",
    subject: "Subject", message: "Message", sendReport: "Send report", noReports: "No reports yet.", reportSent: "Report sent", adminReply: "Admin reply", resolved: "Resolved", open: "Open",
    session: "Session", optional: "optional", none: "— none —", needTimes: "Each session needs a day, a start time and an end time.", sameTime: "Start and end time cannot be the same.",
    help: "How to use this website", watch: "Watch video", duration: "Course length", tz: "Time zone", yourTime: "Your time", overall: "Overall", gradeLbl: "Grade", tg: "Telegram group", zoom: "Join Zoom", materials: "Class materials", level: "Level", present: "Present", late: "Late", absent: "Absent", excused: "Excused", attendance: "Attendance", teacher: "Teacher",
    announcements: "Announcements", annNone: "No announcements yet.", annNew: "New", annAdmin: "CLC Admin", annTeacher: "Teacher", annTitleLbl: "Title", annMsgLbl: "Message",
    annWrite: "Write an announcement", annHelp: "Every CLC student will see announcements you send here.", annSend: "Send to all students", annSent: "Announcement sent",
    annMine: "Announcements I sent", annReceived: "From CLC", annDelete: "Delete", annConfirmDel: "Delete this announcement?", annNeed: "Please write a title and a message.",
    setupTitle: "Complete your profile", setupHelp: "Please fill in these details once. You can change them later in Settings.", setupNeed: "Please fill in the required details.", setupSave: "Save and continue", setupDone: "Profile saved.", requiredField: "Required",
    history: "History", gradebook: "Gradebook", csvExport: "Download CSV", addGcal: "Add to Google Calendar", downloadIcs: "Download timetable (.ics)",
    noComments: "No comments yet.", comment: "Comment", addComment: "Post comment", comments: "Comments", markDone: "Mark done", done: "Done", taskDone: "Marked as done.",
    overview: "Overview", lessons: "Lessons", work: "Assignments", submitWork: "Your answer or notes", workLink: "Link to your work", submit: "Submit", resubmit: "Resubmit", submitted: "Submitted",
    score: "Score", feedback: "Teacher feedback", dueDate: "Due", noWork: "No assignments yet.", noLessons: "No lesson files yet.", attendance: "Attendance", scores: "Scores",
    classResources: "Class resources", sessionResources: "Lesson resources", thisWeek: "This week", today: "Today", allStudents: "All my students", chooseClass: "Choose a class", linksTitle: "Class links", place: "Place", months: "months", del: "Delete", confirmDel: "Delete this?", badUrl: "Links must start with https://", video: "Video", kind: "Type", paid: "Paid", edit: "Edit", instructions: "Instructions", schedTitle: "Class time changed", annAll: "All students", annClass: "One class", joinClass: "Join class", prevWeek: "Previous week", nextWeek: "Next week", reschedule: "Reschedule", meetingLink: "Class meeting link (Zoom or Google Meet)", viewTemplate: "Calendar template", viewWeek: "Week", viewList: "List", viewAgenda: "Agenda" },
  my: { noMsgs: "မက်ဆေ့ချ် မရှိသေးပါ။", typeMsg: "မက်ဆေ့ချ် ရေးပါ…", send: "ပို့မည်", close: "ပိတ်မည်", cancel: "မလုပ်တော့ပါ", ok: "အိုကေ", confirm: "အတည်ပြုမည်", fail: "တစ်ခုခု မှားသွားပါသည်။ ပြန်ကြိုးစားပါ။", refresh: "ပြန်လည်ရယူရန်",
    reportTitle: "အက်ဒမင်သို့ အစီရင်ခံရန်", reportHelp: "ပြဿနာ၊ အကြံပြုချက် သို့မဟုတ် မေးခွန်းကို CLC အက်ဒမင်ထံ ပို့ပါ။ ချက်ချင်း စကားပြောခြင်း မဟုတ်ပါ၊ အက်ဒမင် အားလပ်သည့်အခါ ပြန်ကြားပါမည်။",
    subject: "ခေါင်းစဉ်", message: "စာသား", sendReport: "ပို့မည်", noReports: "ပို့ထားသော အစီရင်ခံစာ မရှိသေးပါ။", reportSent: "ပို့ပြီးပါပြီ", adminReply: "အက်ဒမင် အဖြေ", resolved: "ဖြေရှင်းပြီး", open: "စောင့်ဆိုင်းနေ",
    session: "အတန်းချိန်", optional: "ရွေးချယ်ခွင့်", none: "— မရှိ —", needTimes: "အတန်းချိန်တိုင်းတွင် နေ့၊ စတင်ချိန်နှင့် ပြီးဆုံးချိန် လိုအပ်ပါသည်။", sameTime: "စတင်ချိန်နှင့် ပြီးဆုံးချိန် မတူရပါ။",
    help: "ဝက်ဘ်ဆိုက် အသုံးပြုပုံ", watch: "ဗီဒီယို ကြည့်မည်", duration: "သင်တန်းကာလ", tz: "အချိန်ဇုန်", yourTime: "သင့်ဒေသအချိန်", overall: "စုစုပေါင်း", gradeLbl: "အမှတ်", tg: "Telegram အဖွဲ့", zoom: "Zoom ဝင်ရန်", materials: "သင်ခန်းစာ ဖိုင်များ", level: "အဆင့်", present: "တက်ရောက်", late: "နောက်ကျ", absent: "ပျက်ကွက်", excused: "ခွင့်ယူ", attendance: "တက်ရောက်မှု", teacher: "ဆရာ",
    announcements: "ကြေညာချက်များ", annNone: "ကြေညာချက် မရှိသေးပါ။", annNew: "အသစ်", annAdmin: "CLC အက်ဒမင်", annTeacher: "ဆရာ", annTitleLbl: "ခေါင်းစဉ်", annMsgLbl: "စာသား",
    annWrite: "ကြေညာချက် ရေးရန်", annHelp: "ဤနေရာမှ ပို့သော ကြေညာချက်ကို CLC ကျောင်းသားအားလုံး မြင်ရပါမည်။", annSend: "ကျောင်းသားအားလုံးသို့ ပို့မည်", annSent: "ပို့ပြီးပါပြီ",
    annMine: "ကျွန်ုပ်ပို့ထားသော ကြေညာချက်များ", annReceived: "CLC မှ", annDelete: "ဖျက်မည်", annConfirmDel: "ဤကြေညာချက်ကို ဖျက်မလား။", annNeed: "ခေါင်းစဉ်နှင့် စာသား ရေးပါ။",
    setupTitle: "သင့်ကိုယ်ရေးအချက်အလက် ဖြည့်ပါ", setupHelp: "ဤအချက်အလက်များကို တစ်ကြိမ် ဖြည့်ပေးပါ။ နောက်ပိုင်း ဆက်တင်တွင် ပြင်နိုင်ပါသည်။", setupNeed: "လိုအပ်သော အချက်အလက်များကို ဖြည့်ပါ။", setupSave: "သိမ်းပြီး ဆက်လုပ်မည်", setupDone: "ကိုယ်ရေးအချက်အလက် သိမ်းပြီးပါပြီ။", requiredField: "လိုအပ်သည်",
    history: "မှတ်တမ်း", gradebook: "အမှတ်စာအုပ်", csvExport: "CSV ရယူရန်", addGcal: "Google Calendar သို့ ထည့်ရန်", downloadIcs: "အချိန်ဇယား (.ics) ရယူရန်",
    noComments: "မှတ်ချက် မရှိသေးပါ။", comment: "မှတ်ချက်", addComment: "မှတ်ချက် ရေးမည်", comments: "မှတ်ချက်များ", markDone: "ပြီးစီးကြောင်း မှတ်မည်", done: "ပြီးစီး", taskDone: "ပြီးစီးကြောင်း မှတ်ပြီးပါပြီ။",
    overview: "ခြုံငုံ", lessons: "သင်ခန်းစာများ", work: "အလုပ်များ", submitWork: "သင့်အဖြေ သို့မဟုတ် မှတ်ချက်", workLink: "သင့်အလုပ် လင့်ခ်", submit: "ပို့မည်", resubmit: "ပြန်ပို့မည်", submitted: "ပို့ပြီး",
    score: "ရမှတ်", feedback: "ဆရာ၏ အကြံပြုချက်", dueDate: "နောက်ဆုံးရက်", noWork: "အလုပ် မရှိသေးပါ။", noLessons: "သင်ခန်းစာ ဖိုင် မရှိသေးပါ။", attendance: "တက်ရောက်မှု", scores: "ရမှတ်များ",
    classResources: "အတန်း ဖိုင်များ", sessionResources: "သင်ခန်းစာ ဖိုင်များ", thisWeek: "ဤအပတ်", today: "ယနေ့", allStudents: "ကျောင်းသားအားလုံး", chooseClass: "အတန်း ရွေးပါ", linksTitle: "အတန်း လင့်ခ်များ", place: "နေရာ", months: "လ", del: "ဖျက်မည်", confirmDel: "ဖျက်မလား။", badUrl: "လင့်ခ်သည် https:// ဖြင့် စရပါမည်။", video: "ဗီဒီယို", kind: "အမျိုးအစား", paid: "ပေးချေပြီး", edit: "ပြင်မည်", instructions: "ညွှန်ကြားချက်များ", schedTitle: "အတန်းချိန် ပြောင်းလဲခြင်း", annAll: "ကျောင်းသားအားလုံး", annClass: "အတန်းတစ်ခု", joinClass: "အတန်း ဝင်ရန်", prevWeek: "ပြီးခဲ့သည့် အပတ်", nextWeek: "လာမည့် အပတ်", reschedule: "အချိန် ပြန်ပြင်", meetingLink: "အတန်း အစည်းအဝေး လင့်ခ် (Zoom သို့မဟုတ် Google Meet)", viewTemplate: "ပြက္ခဒိန် ပုံစံ", viewWeek: "အပတ်", viewList: "စာရင်း", viewAgenda: "အစီအစဉ်" }
};

/* ---------- Accessible, non-blocking confirmation / prompt sheets (replace native confirm()/prompt()) ---------- */
function _clcSheetDialog(inner, opts, resolve, kind) {
  const my = document.documentElement.lang === "my", L = COMMON_T[my ? "my" : "en"];
  const prev = document.activeElement;
  const scrim = document.createElement("div");
  scrim.className = "scrim clc-confirm";
  scrim.setAttribute("role", kind === "prompt" ? "dialog" : "alertdialog");
  scrim.setAttribute("aria-modal", "true");
  scrim.setAttribute("aria-labelledby", "clc-confirm-title");
  scrim.setAttribute("aria-describedby", "clc-confirm-msg");
  scrim.innerHTML = `<div class="sheet" role="document"><div class="grab" aria-hidden="true"></div>
    <h3 id="clc-confirm-title">${_esc(opts.title || (my ? "အတည်ပြုမည်" : "Confirm"))}</h3>
    <p id="clc-confirm-msg" class="body" style="white-space:pre-wrap">${_esc(inner)}</p>${kind === "prompt" ? `<input id="clc-confirm-input" type="text" class="search" aria-label="${_esc(inner)}" value="${_esc(opts.value || "")}">` : ""}
    <div class="acts" style="justify-content:flex-end;margin-top:14px;display:flex;gap:8px">
      <button type="button" class="btn ghost" data-cc="cancel">${_esc(L.cancel)}</button>
      <button type="button" class="btn ${opts.danger ? "danger" : ""}" data-cc="ok">${_esc(opts.ok || L.ok)}</button>
    </div></div>`;
  document.body.appendChild(scrim);
  const inerted = [...document.body.children].filter(el => el !== scrim);
  inerted.forEach(el => el.setAttribute("inert", ""));
  const ok = scrim.querySelector("[data-cc=ok]"), cancel = scrim.querySelector("[data-cc=cancel]"), input = scrim.querySelector("#clc-confirm-input");
  const close = result => {
    document.removeEventListener("keydown", onKey);
    inerted.forEach(el => el.removeAttribute("inert"));
    scrim.remove();
    if (prev && prev.focus) prev.focus();
    resolve(result);
  };
  const onKey = e => {
    if (e.key === "Escape") { e.preventDefault(); close(kind === "prompt" ? null : false); return; }
    if (e.key === "Tab") {  // simple focus trap
      const f = [...scrim.querySelectorAll("button,[href],input,select,textarea,[tabindex]:not([tabindex='-1'])")].filter(x => !x.disabled);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener("keydown", onKey);
  ok.onclick = () => close(kind === "prompt" ? (input ? input.value : true) : true);
  cancel.onclick = () => close(kind === "prompt" ? null : false);
  scrim.addEventListener("click", e => { if (e.target === scrim) close(kind === "prompt" ? null : false); });
  if (input) { input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ok.click(); } }); }
  requestAnimationFrame(() => (kind === "prompt" && input ? input : cancel).focus());   // safe default focus for dangerous actions
}
function confirmSheet(message, opts = {}) { return new Promise(resolve => _clcSheetDialog(String(message ?? ""), { danger: opts.danger !== false, ...opts }, resolve, "confirm")); }
function promptSheet(message, value = "", opts = {}) { return new Promise(resolve => _clcSheetDialog(String(message ?? ""), { value, ok: opts.ok, title: opts.title }, resolve, "prompt")); }

/* ---------- Weekly calendar, Google Calendar and .ics export (one-way, no OAuth) ---------- */
function weekStart(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));   // Monday
  return x;
}
function weekDates(d = new Date()) {
  const s = weekStart(d);
  return [0, 1, 2, 3, 4, 5, 6].map(i => new Date(s.getTime() + i * 864e5));
}
const isoDay = d => d.toLocaleDateString("en-CA");
const sameDay = (a, b) => isoDay(a) === isoDay(b);
const icsDate = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEsc = s => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
function icsEvent({ uid, title, description, location, start, end }) {
  return ["BEGIN:VEVENT", `UID:${icsEsc(uid)}`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEsc(title)}`, description ? `DESCRIPTION:${icsEsc(description)}` : "", location ? `LOCATION:${icsEsc(location)}` : "", "END:VEVENT"].filter(Boolean).join("\r\n");
}
function icsCalendar(events, name = "CLC timetable") { return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CLC//Timetable//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${icsEsc(name)}`, ...events, "END:VCALENDAR"].join("\r\n"); }
function downloadText(filename, text, type = "text/calendar;charset=utf-8") { const blob = new Blob([text], { type }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url); }
// One "Add to Google Calendar" link for the next occurrence of a weekly session.
function gcalSessionUrl(c, s, lang) {
  const start = instantFor(c.tz || DEFAULT_TZ, s.day, s.start || "00:00");
  if (!start) return "";
  const [h1, m1] = String(s.start || "0:0").split(":").map(Number), [h2, m2] = String(s.end || s.start || "0:0").split(":").map(Number);
  let dur = (h2 * 60 + m2) - (h1 * 60 + m1); if (!(dur > 0)) dur = 60;
  const end = new Date(start.getTime() + dur * 60000);
  const title = `${cTitleSafe(c, lang)} · CLC`;
  const p = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${icsDate(start)}/${icsDate(end)}`, details: "Circle Learning Centre", recur: "RRULE:FREQ=WEEKLY" });
  if (c["venue_" + lang]) p.set("location", c["venue_" + lang]);
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
const cTitleSafe = (c, lang) => (c.programName || c.label || c.title || "CLC class");

/* Google-Calendar-style weekly grid. Weekly classes repeat; exams land on their real date.
   Reuses sessionsOf/instantFor/localSession. `classes` are class docs; `exams` have {date,time,title,link,venue}. */
function weekCalendar(classes, exams, opts = {}) {
  const lang = opts.lang || "en", days = opts.days || WD;
  const titleFn = opts.title || (c => cTitleSafe(c, lang));
  const joinLabel = opts.joinLabel || "Join class", gcalLabel = opts.gcalLabel || "Add to Google Calendar";
  const examLinkLabel = opts.examLinkLabel || "Exam link", noEvents = opts.noEvents || "No classes this week.";
  const prevLabel = opts.prevLabel || "Previous week", nextLabel = opts.nextLabel || "Next week", todayLabel = opts.todayLabel || "Today";
  const rescheduleLabel = opts.rescheduleLabel || "", canReschedule = !!opts.canReschedule;
  const weekOffset = opts.weekOffset || 0, base = new Date(); base.setDate(base.getDate() + weekOffset * 7);
  const wk = weekDates(base), todayISO = isoDay(new Date()), firstISO = isoDay(wk[0]), lastISO = isoDay(wk[6]);
  const cells = wk.map(() => []);
  (classes || []).forEach(c => {
    const tz = c.tz || DEFAULT_TZ, title = titleFn(c);
    sessionsOf(c).forEach(s => {
      if (s.day == null) return;
      const tm = sessionTime(s, lang), loc = s.start ? localSession(s, tz) : null, venue = c["venue_" + lang] || "";
      const gcal = s.start ? gcalSessionUrl({ ...c, programName: title }, s, lang) : "";
      const meeting = safeUrl(c.zoomUrl);
      const join = meeting ? `<a class="btn small cal-join" href="${_esc(meeting)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">🎥 ${_esc(joinLabel)}</a>` : "";
      cells[s.day].push(`<details class="cal-ev"><summary><span class="cal-ev-title">${_esc(title)}</span>${tm ? `<span class="cal-time">${_esc(tm)}</span>` : ""}${join}</summary>
        <div class="cal-detail">${venue ? `<small>${_esc(venue)}</small>` : ""}<small>${_esc(tzLabel(tz))}</small>
        ${loc ? `<small>${_esc(COMMON_T[lang === "my" ? "my" : "en"].yourTime)}: ${_esc(days[loc.day] || "")} ${_esc(fmt12(loc.start))} – ${_esc(fmt12(loc.end))}</small>` : ""}
        <div class="cal-acts">${meeting ? join : ""}${gcal ? `<a class="btn small ghost" href="${_esc(gcal)}" target="_blank" rel="noopener">${_esc(gcalLabel)}</a>` : ""}${canReschedule && c.id ? `<a class="btn small ghost" href="#classes/${_esc(c.id)}/info">${_esc(rescheduleLabel)}</a>` : ""}</div></div></details>`);
    });
  });
  (exams || []).forEach(e => {
    const iso = String(e.date || "").slice(0, 10); if (!iso || iso < firstISO || iso > lastISO) return;
    const idx = wk.findIndex(d => isoDay(d) === iso); if (idx < 0) return;
    cells[idx].push(`<details class="cal-ev cal-exam"><summary><span class="cal-ev-title">📝 ${_esc(e.title || "")}</span>${e.time ? `<span class="cal-time">${_esc(e.time)}</span>` : ""}</summary>
      <div class="cal-detail">${e.venue ? `<small>${_esc(e.venue)}</small>` : ""}<div class="cal-acts">${safeUrl(e.link) ? linkBtn(e.link, "🔗 " + examLinkLabel, "") : ""}</div></div></details>`);
  });
  const view = opts.view || "week", L = COMMON_T[lang === "my" ? "my" : "en"];
  const head = wk.map((d, i) => `<div class="cal-day${isoDay(d) === todayISO ? " today" : ""}${cells[i].length ? " has-ev" : ""}"><div class="cal-dh"><b>${_esc(days[i])}</b><small>${_esc(d.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short" }))}</small></div>
    <div class="cal-cell">${cells[i].join("") || `<span class="cal-empty">·</span>`}</div></div>`).join("");
  return `<div class="cal" data-view="${_esc(view)}"><div class="cal-nav"><button type="button" class="btn small ghost" data-week="-1" aria-label="${_esc(prevLabel)}">‹</button>
      <button type="button" class="btn small ghost" data-week="0">${_esc(todayLabel)}</button><span class="cal-range">${_esc(wk[0].toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short" }))} – ${_esc(wk[6].toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric" }))}</span>
      <button type="button" class="btn small ghost" data-week="1" aria-label="${_esc(nextLabel)}">›</button></div>
    <div class="cal-views" role="group" aria-label="${_esc(L.viewTemplate || "Calendar template")}"><button type="button" class="btn small ${view === "week" ? "" : "ghost"}" data-cal-view="week">${_esc(L.viewWeek || "Week")}</button><button type="button" class="btn small ${view === "list" ? "" : "ghost"}" data-cal-view="list">${_esc(L.viewList || "List")}</button><button type="button" class="btn small ${view === "agenda" ? "" : "ghost"}" data-cal-view="agenda">${_esc(L.viewAgenda || "Agenda")}</button></div>
    <div class="cal-grid" data-empty="${_esc(noEvents)}">${head}</div></div>`;
}

