/* CLC student portal.
   A student sees only their own classes, links, teacher profile, attendance, grades, certificates and messages.
   The real protection is in firestore.rules. Shared helpers live in common.js. */
/* global QRCode, html2pdf */   // loaded via CDN <script> on this page; guarded at runtime

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = _esc;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(), db = firebase.firestore(), FV = firebase.firestore.FieldValue;
let lang = store.get("clc_lang") || "en", me = null, ready = false;
let ann = [], annSeenAt = 0, programs = [], rows = [], exams = [], grades = [], entries = [], materials = [], classSessions = [], tprof = {}, msgs = [], reports = [], reviews = [], guides = {};
let lastKey = "", lastCourse = "";   // route bookkeeping for focus, never for data

const DAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  my: ["တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ", "တနင်္ဂနွေ"]
};
const T = {
  en: { classes: "Classes", schedule: "Schedule", homework: "Homework", progress: "Progress", messages: "Messages", profile: "Profile", site: "Site", logout: "Log out",
    hi: "Hello", enrolled: "Enrolled", completed: "Completed", noClass: "No classes yet. The admin will add you to a class.",
    week: "Weekly timetable", exams: "Exams", noExam: "No exams scheduled.", grades: "Grades", certs: "Certificates", noGrade: "No grades yet.",
    today: "Today", tbc: "Time to be confirmed",
    noCert: "No certificates yet. They appear here when you complete a class.", view: "View certificate", print: "Download / Print as PDF",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed",
    pwBad: "Current password is wrong, or the new one is too short (minimum 6).", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", inactiveShort: "Inactive", cert: "Certificate of Completion", certify: "This certifies that", done: "has successfully completed",
    date: "Date", no: "Certificate no.", material: "Material", open: "Open", noResources: "No class resources yet. Your teacher will add them here.", noAtt: "No attendance recorded yet.", examLink: "Exam link",
    teacherProfile: "Teacher profile", watchIntro: "Watch intro video", noIntro: "No intro video yet.", noAbout: "No introduction yet.",
    msgTeacher: "Message your teacher", noThreads: "You have no teacher to message yet.", noThreadsHint: "Your class conversations will appear here once a teacher is assigned.", newMsgs: "new", lastMsg: "Last", sessions: "sessions",
    msgIntro: "Choose a class to read or send a message to its teacher.",
    annFeed: "Latest announcements", annIntro: "Updates from CLC and your teachers.", annNoneHint: "New announcements will appear here.", annClass: "Class: {name}",
    subEnrolled: "Enrolled: {n}", subClasses: "Classes: {n}", subExams: "Exams: {n}", subGrades: "Grades: {n}",
    subCerts: "Certificates: {n}", subAnn: "Announcements: {n}", subTeachers: "Teachers: {n}", subProfile: "Login ID: {id}",
    subHomework: "Assignments and your submissions",
    continueLearning: "Continue learning", openClass: "Open class", myCourses: "My courses", active: "Active",
    metricEnrolled: "Enrolled classes", avgAttendance: "Average attendance", hwToSubmit: "Homework to submit", certsEarned: "Certificates earned",
    materialsCount: "{n} materials", noActive: "You have no active classes right now.",
    lessons: "Lessons", venue: "Venue", past: "Past", upcoming: "Upcoming", preview: "Preview" },
  my: { classes: "အတန်းများ", schedule: "အချိန်ဇယား", homework: "အိမ်စာ", progress: "တိုးတက်မှု", messages: "မက်ဆေ့ချ်", profile: "ကိုယ်ရေး", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်",
    hi: "မင်္ဂလာပါ", enrolled: "တက်ရောက်နေသော", completed: "ပြီးဆုံးသော", noClass: "အတန်း မရှိသေးပါ။ အက်ဒမင်က အတန်းထဲ ထည့်ပေးပါမည်။",
    week: "အပတ်စဉ် အချိန်ဇယား", exams: "စာမေးပွဲများ", noExam: "စာမေးပွဲ မရှိသေးပါ။", grades: "အမှတ်များ", certs: "လက်မှတ်များ", noGrade: "အမှတ် မရှိသေးပါ။",
    today: "ယနေ့", tbc: "အချိန် မသတ်မှတ်ရသေးပါ",
    noCert: "လက်မှတ် မရှိသေးပါ။ အတန်းပြီးဆုံးသောအခါ ဤနေရာတွင် ပေါ်ပါမည်။", view: "လက်မှတ်ကြည့်မည်", print: "PDF သိမ်းရန် / ပရင့်ထုတ်ရန်",
    name: "အမည်", id: "ID", email: "အီးမေးလ်", phone: "ဖုန်း", location: "နေရပ်", about: "ကိုယ်ပိုင်အကြောင်း", mine: "ကျွန်ုပ်၏ အချက်အလက်", save: "သိမ်းမည်", saved: "သိမ်းပြီးပါပြီ",
    pw: "စကားဝှက် ပြောင်းရန်", cur: "လက်ရှိ စကားဝှက်", nw: "စကားဝှက်အသစ်", change: "စကားဝှက် ပြောင်းမည်", pwOk: "စကားဝှက် ပြောင်းပြီးပါပြီ",
    pwBad: "လက်ရှိ စကားဝှက် မှားနေပါသည် သို့မဟုတ် အသစ်သည် တိုလွန်းသည် (အနည်းဆုံး ၆ လုံး)။", loadFail: "အချက်အလက် အချို့ ဖတ်မရပါ။",
    inactive: "သင့်အကောင့်ကို ရပ်ဆိုင်းထားပါသည်။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။", inactiveShort: "ရပ်ဆိုင်းထား", cert: "ပြီးဆုံးကြောင်း လက်မှတ်", certify: "ဤလက်မှတ်ဖြင့် ထောက်ခံပါသည်", done: "သည် အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါသည်",
    date: "ရက်စွဲ", no: "လက်မှတ်အမှတ်", material: "သင်ခန်းစာ ဖိုင်", open: "ဖွင့်မည်", noResources: "အတန်း သင်ခန်းစာ ဖိုင် မရှိသေးပါ။ ဆရာက ဤနေရာတွင် ထည့်ပေးပါမည်။", noAtt: "တက်ရောက်မှု မှတ်တမ်း မရှိသေးပါ။", examLink: "စာမေးပွဲ လင့်ခ်",
    teacherProfile: "ဆရာ ပရိုဖိုင်", watchIntro: "မိတ်ဆက်ဗီဒီယို ကြည့်မည်", noIntro: "မိတ်ဆက်ဗီဒီယို မရှိသေးပါ။", noAbout: "မိတ်ဆက် မရှိသေးပါ။",
    msgTeacher: "ဆရာထံ မက်ဆေ့ချ်ပို့ရန်", noThreads: "မက်ဆေ့ချ်ပို့ရန် ဆရာ မရှိသေးပါ။", noThreadsHint: "ဆရာတစ်ဦး သတ်မှတ်ထားသော အတန်းများ၏ စကားပြောမှုများကို ဤနေရာတွင် ပြပါမည်။", newMsgs: "အသစ်", lastMsg: "နောက်ဆုံး", sessions: "ကြိမ်",
    msgIntro: "ဆရာနှင့် စကားပြောရန် သို့မဟုတ် မက်ဆေ့ချ်ပို့ရန် အတန်းတစ်ခုကို ရွေးပါ။",
    annFeed: "နောက်ဆုံး ကြေညာချက်များ", annIntro: "CLC နှင့် သင့်ဆရာများထံမှ အကြောင်းကြားချက်များ။", annNoneHint: "ကြေညာချက်အသစ်များကို ဤနေရာတွင် ပြပါမည်။", annClass: "အတန်း- {name}",
    subEnrolled: "တက်ရောက်နေသော အတန်း- {n}", subClasses: "အတန်း- {n}", subExams: "စာမေးပွဲ- {n}", subGrades: "အမှတ်- {n}",
    subCerts: "လက်မှတ်- {n}", subAnn: "ကြေညာချက်- {n}", subTeachers: "ဆရာ- {n}", subProfile: "အကောင့် ID- {id}",
    subHomework: "အိမ်စာများနှင့် တင်သွင်းမှုများ",
    continueLearning: "ဆက်လက်သင်ယူရန်", openClass: "အတန်းဖွင့်ရန်", myCourses: "ကျွန်ုပ်၏ အတန်းများ", active: "လက်ရှိ",
    metricEnrolled: "တက်ရောက်နေသော အတန်း", avgAttendance: "ပျမ်းမျှ တက်ရောက်မှု", hwToSubmit: "ပို့ရန် အိမ်စာ", certsEarned: "ရရှိထားသော လက်မှတ်",
    materialsCount: "သင်ခန်းစာ ဖိုင် {n} ခု", noActive: "လက်ရှိ တက်ရောက်နေသော အတန်း မရှိပါ။",
    lessons: "သင်ခန်းစာများ", venue: "သင်တန်းနေရာ", past: "ပြီးခဲ့သော", upcoming: "လာမည့်", preview: "အကြိုကြည့်မည်" }
};
Object.assign(T.en, COMMON_T.en, {
  reviewNeed: "Write a short review of this class to unlock your certificate.", reviewPending: "Review required", reviewBtn: "Write review", reviewTitle: "Review this class", reviewText: "Your review",
  reviewHint: "What did you learn? What could be better?", allowPublic: "Allow CLC to show my review on the website (first name only)", submitReview: "Submit review",
  reviewThanks: "Thank you! Your certificate is unlocked.", reviewShort: "Please choose a rating and write at least 10 characters.", certHint: "A4 landscape preview. Download the PDF for the full-size certificate.", verifyCert: "Check this certificate online" });
Object.assign(T.my, COMMON_T.my, {
  reviewNeed: "လက်မှတ်ကို ဖွင့်ရန် ဤအတန်းအကြောင်း အမြင်တိုတို ရေးပေးပါ။", reviewPending: "အမြင် ရေးရန် လိုအပ်သည်", reviewBtn: "အမြင် ရေးမည်", reviewTitle: "ဤအတန်းကို အကဲဖြတ်ပါ", reviewText: "သင့်အမြင်",
  reviewHint: "ဘာတွေ သင်ယူခဲ့ပါသလဲ။ ဘာတွေ ပိုကောင်းနိုင်မလဲ။", allowPublic: "ကျွန်ုပ်၏ အမြင်ကို ဝက်ဘ်ဆိုက်တွင် ပြသရန် ခွင့်ပြုပါသည် (နာမည်ရှေ့ပိုင်းသာ)", submitReview: "အမြင် ပို့မည်",
  reviewThanks: "ကျေးဇူးတင်ပါသည်။ သင့်လက်မှတ် ဖွင့်ပြီးပါပြီ။", reviewShort: "အဆင့်ရွေးပြီး အက္ခရာ ၁၀ လုံးအနည်းဆုံး ရေးပါ။",  certHint: "A4 အလျားလိုက် နမူနာ ဖြစ်ပါသည်။ အပြည့်အစုံ ကြည့်ရန် PDF ကို သိမ်းပါ။", verifyCert: "အွန်လိုင်းတွင် စစ်ဆေးမည်" });   // strings shared with the teacher page
const t = k => T[lang][k] ?? k;

/* ---------- Theme & language ---------- */
function syncThemeBtn() {
  const b = $("#themeBtn"); if (!b) return;
  const dark = document.documentElement.dataset.theme === "dark";
  const label = t(dark ? "theme_light" : "theme_dark");
  b.setAttribute("aria-label", label);
  b.setAttribute("aria-pressed", String(dark));
  b.title = label;
}
function setTheme(x) { document.documentElement.dataset.theme = x; $('meta[name="theme-color"]').content = THEME_COLORS[x] || THEME_COLORS.light; syncThemeBtn(); }
setTheme(store.get("clc_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => { const x = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; setTheme(x); store.set("clc_theme", x); };
$$("[data-lang]").forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set("clc_lang", lang); render(); });
$("#logout").onclick = () => auth.signOut();
function toast(msg, kind) {
  const el = $("#toast"), isErr = kind === "error";
  el.textContent = msg;
  el.setAttribute("role", isErr ? "alert" : "status");
  el.setAttribute("aria-live", isErr ? "assertive" : "polite");
  el.hidden = false;
  clearTimeout(toast.id);
  toast.id = setTimeout(() => el.hidden = true, isErr ? 8000 : 3500);
  if (isErr && window.clcSound) window.clcSound.error();
}

/* ---------- Load ---------- */
auth.onAuthStateChanged(async u => {
  if (!u) { location.replace("index.html"); return; }
  try { const d = await db.collection("users").doc(u.uid).get(); me = d.exists ? { id: u.uid, ...d.data() } : null; } catch (e) { console.error(e); }
  if (!me || me.role !== "student") { location.replace(u.email === ADMIN_EMAIL ? "admin.html" : me && me.role === "teacher" ? "teacher.html" : "index.html"); return; }
  document.body.hidden = false; render();
  if (me.status === "inactive") { $("#view").innerHTML = emptyState(t("inactive")); return; }
  await load(); ready = true; render();
});

const docs = s => s ? s.docs.map(d => ({ id: d.id, ...d.data() })) : [];
const safe = p => p.catch(e => { console.error(e); return null; });
async function load() {
  const [pr, mm, en, ms, rp] = await Promise.all([
    safe(db.collection("programs").get()), safe(db.collection("memberships").where("studentId", "==", me.id).get()),
    safe(db.collection("attendanceEntries").where("studentId", "==", me.id).get()), safe(db.collection("messages").where("studentId", "==", me.id).get()),
    safe(db.collection("reports").where("fromUid", "==", me.id).get())
  ]);
  programs = docs(pr); entries = docs(en); msgs = docs(ms); reports = docs(rp);
  const [rv, gd] = await Promise.all([safe(db.collection("reviews").where("studentId", "==", me.id).get()), safe(db.collection("siteContent").doc("guides").get())]);
  reviews = docs(rv); guides = gd && gd.exists ? gd.data() : {};
  const mem = docs(mm);
  const cls = await Promise.all(mem.map(m => safe(db.collection("classes").doc(m.classId).get())));
  rows = mem.map((m, i) => ({ m, c: cls[i] && cls[i].exists ? { id: cls[i].id, ...cls[i].data() } : null })).filter(r => r.c);
  const [ex, mt, gr, cs] = await Promise.all([
    Promise.all(rows.map(r => safe(db.collection("exams").where("classId", "==", r.c.id).get()))),
    Promise.all(rows.map(r => safe(db.collection("materials").where("classId", "==", r.c.id).get()))),
    safe(db.collection("grades").where("studentId", "==", me.id).get()),
    Promise.all(rows.map(r => safe(db.collection("classSessions").where("classId", "==", r.c.id).get())))
  ]);
  exams = ex.flatMap(docs); materials = mt.flatMap(docs); grades = docs(gr); classSessions = cs.flatMap(docs);
  ann = await loadAnnouncements(db, me, rows.map(r => r.c.id)); annSeenAt = annLast(me.id);
  const tids = [...new Set(rows.map(r => r.c.teacherId).filter(Boolean))];
  await Promise.all(tids.map(async id => { const d = await safe(db.collection("teacherProfiles").doc(id).get()); if (d && d.exists) tprof[id] = d.data(); }));
}

/* ---------- Helpers ---------- */
const cTitle = c => { const p = programs.find(x => x.id === c.programId); return (p ? p[lang] : "") + (c.label ? " - " + c.label : ""); };
const fmt = d => { const x = d && d.toDate ? d.toDate() : new Date(String(d).length === 10 ? d + "T00:00" : d); return isNaN(x) ? "" : x.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const li = inner => `<li class="item">${inner}</li>`;
const emptyState = (title, hint) => `<ul class="group"><li class="empty"><div class="empty-copy"><b>${esc(title)}</b>${hint ? `<span>${esc(hint)}</span>` : ""}</div></li></ul>`;
const group = (h, items, e) => `${h ? `<p class="sub">${h}</p>` : ""}${items.length ? `<ul class="group">${items.join("")}</ul>` : emptyState(e)}`;
const byDay = (a, b) => firstKey(a.c) - firstKey(b.c);
// The session in the student's own time zone, shown only when it differs from the class time zone.
const yourTime = (s, c) => { const l = localSession(s, c.tz || DEFAULT_TZ); return l ? `<small>${t("yourTime")}: ${DAYS[lang][l.day]} ${fmt12(l.start)} – ${fmt12(l.end)} (${l.offset})</small>` : ""; };
const statsFor = cid => attStats(entries.filter(x => x.classId === cid).map(x => x.status));
// One dated mark per session. The rules allow only a 10-char date and four
// statuses, so anything else is ignored rather than rendered.
const ST = ["present", "late", "absent", "excused"];
const attSessions = cid => entries
  .filter(x => x.classId === cid && /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) && ST.includes(x.status))
  .sort((a, b) => String(a.date).localeCompare(String(b.date)));
const helpRow = () => safeUrl(guides.student) ? `<ul class="group" style="margin-bottom:6px"><li class="item go" tabindex="0" data-help="1"><div class="grow"><b>▶ ${t("help")}</b></div></li></ul>` : "";
// The next real meeting for a class, or null when it has no timed session.
const nextSessionAt = c => {
  let best = null;
  sessionsOf(c).forEach(s => {
    if (!s.start || !Number.isInteger(s.day)) return;
    let at = instantFor(c.tz || DEFAULT_TZ, s.day, s.start);
    if (!at) return;
    if (at.getTime() < Date.now()) at = new Date(at.getTime() + 6048e5);   // already passed this week
    if (!best || at < best) best = at;
  });
  return best;
};
// Nearest upcoming session wins; otherwise the first active class by schedule.
const continueRow = list => {
  if (!list.length) return null;
  const timed = list.map(r => ({ r, at: nextSessionAt(r.c) })).filter(x => x.at)
    .sort((a, b) => a.at - b.at || byDay(a.r, b.r));
  return (timed[0] || { r: list.slice().sort(byDay)[0] }).r;
};
const modal = $("#modal");
const closeModal = () => { releaseTrap(modal); modal.hidden = true; modal.innerHTML = ""; };
const showSheet = html => { modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}<button class="link" id="mc">${t("close")}</button></div>`; modal.hidden = false; $("#mc").onclick = closeModal; trapFocus(modal); };
const lessonL = () => ({ play: t("playVideo"), material: t("materialItem"), sessionOf: t("sessionOf"), videoLesson: t("videoLesson"), lessonContents: t("lessonContents"), addedOn: t("addedOn"), open: t("open"), close: t("close"), inThisSession: t("inThisSession"), prevLesson: t("prevLesson"), nextLesson: t("nextLesson"), pdfDoc: t("pdfDoc"), slidesDoc: t("slidesDoc"), externalLink: t("externalLink") });
const resCountText = n => n === 1 ? t("resourceOne") : t("resourcesCount").replace("{n}", n);
function openLessonTheater(id) {
  const m = materials.find(x => x.id === id); if (!m) return;
  const cur = buildCurriculum(classSessions.filter(x => x.classId === m.classId), materials.filter(x => x.classId === m.classId));
  const list = cur.flat;
  const grp = cur.groups.find(g => g.items.some(x => x.id === id));
  const index = Math.max(0, list.findIndex(x => x.id === id)), row = rows.find(x => x.c.id === m.classId);
  const prevId = index > 0 ? list[index - 1].id : "", nextId = index < list.length - 1 ? list[index + 1].id : "";
  const sessionLabel = grp ? (grp.isGeneral ? t("generalResources") : t("sessionLabel").replace("{n}", grp.number) + (grp.title ? " · " + grp.title : "")) : "";
  modal.innerHTML = lessonTheaterHtml({ title: m.title, url: m.url, description: m.description || "", index, total: list.length, meta: row ? cTitle(row.c) : "", sessionLabel, date: fmt(m.createdAt), prevId, nextId, siblings: grp ? grp.items : [], currentId: m.id, L: lessonL() });
  modal.hidden = false;
  $("#theaterClose").onclick = closeModal;
  $("#mc").onclick = closeModal;
  $$("[data-theater-nav]", modal).forEach(b => b.onclick = () => { if (b.dataset.theaterNav) openLessonTheater(b.dataset.theaterNav); });
  trapFocus(modal);
}
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ---------- Views ---------- */
const VIEW = {
  classes() {
    const active = rows.filter(r => r.m.status !== "completed").sort(byDay), done = rows.filter(r => r.m.status === "completed");
    const pcts = rows.map(r => statsFor(r.c.id).pct).filter(p => p !== null);
    const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
    const hw = typeof window.clcHomeworkSummary === "function" ? window.clcHomeworkSummary() : null;
    const metric = (v, l) => `<div class="ios-metric"><b>${v}</b><small>${l}</small></div>`;
    const metrics = `<div class="ios-grid">${metric(active.length, t("metricEnrolled"))}${metric(avg === null ? "—" : avg + "%", t("avgAttendance"))}${hw ? metric(hw.pending, t("hwToSubmit")) : ""}${metric(done.length, t("certsEarned"))}</div>`;
    const hero = r => {
      if (!r) return `<section class="ios-hero">${metrics}</section>`;
      const s = statsFor(r.c.id), when = whenText(r.c, DAYS[lang], lang);
      return `<section class="ios-hero" aria-labelledby="continueTitle">
        <p class="note">${t("continueLearning")}</p>
        <h3 class="ios-title" id="continueTitle">${esc(cTitle(r.c))}</h3>
        ${r.c.teacherName ? `<p class="ios-sub">${esc(r.c.teacherName)}</p>` : ""}
        ${when ? `<p class="ios-sub">${esc(when)}</p>` : ""}
        <p class="ios-line"><span>${t("attendance")}</span><b>${s.pct === null ? "—" : s.pct + "%"}</b></p>
        <button class="btn ghost wide" type="button" data-open-class="${esc(r.c.id)}">${t("openClass")}</button>
        ${metrics}
      </section>`;
    };
    /* A course card is one link to the class workspace. The lesson path, exams
       and attendance now live there, so the card keeps only what helps the
       student pick a class: schedule, teacher, material count and attendance. */
    const card = r => {
      const c = r.c, s = statsFor(c.id), isDone = r.m.status === "completed";
      const n = materials.filter(x => x.classId === c.id).length;
      const bar = s.pct === null ? `<small>${t("noAtt")}</small>` : `<span class="course-att">
        <span class="pbar" role="progressbar" aria-label="${esc(t("attendance"))}" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${s.pct}%"></i></span><span>${s.pct}%</span></span>`;
      const when = whenText(c, DAYS[lang], lang);
      return `<a class="course-card neu-extruded" id="course-${esc(c.id)}" href="#classes/${esc(c.id)}" data-course="${esc(c.id)}">
        <span class="course-main"><span class="course-top"><b>${esc(cTitle(c))}</b><span class="pill ${isDone ? "s-approved" : "s-enrolled"}">${t(isDone ? "completed" : "active")}</span></span>
          ${c.teacherName ? `<small>${t("teacher")}: ${esc(c.teacherName)}</small>` : ""}
          ${when ? `<small>${esc(when)}</small>` : ""}
          <small>${esc([classSessions.filter(x => x.classId === c.id).length ? classSessions.filter(x => x.classId === c.id).length + " " + t("sessions") : "", t("materialsCount").replace("{n}", n)].filter(Boolean).join(" · "))}</small>${bar}</span></a>`;
    };
    const live = active.filter(r => r.c.status !== "completed");
    const courses = `<h3 class="sec">${t("myCourses")}</h3>${active.length ? `<div class="course-list">${active.map(card).join("")}</div>` : group("", [], done.length ? t("noActive") : t("noClass"))}${done.length ? `<h3 class="sec">${t("completed")}</h3><div class="course-list">${done.map(card).join("")}</div>` : ""}`;
    if (!rows.length) return helpRow() + group("", [], t("noClass"));
    return hero(continueRow(live.length ? live : active)) + helpRow() + courses;
  },
  /* One enrolled class, opened from a course card (hash #classes/<classId>).
     Every fact here is already loaded for the Classes tab, so the workspace
     costs no extra reads: lessons, this class's exams, attendance and the
     certificate all come from the same data. */
  course(r) {
    const c = r.c, isDone = r.m.status === "completed", s = statsFor(c.id), doneOn = fmt(r.m.completedAt);
    const today = new Date().toLocaleDateString("en-CA"), when = whenText(c, DAYS[lang], lang), venue = c["venue_" + lang] || "";
    const facts = [
      c.teacherId ? `<li class="item go" tabindex="0" data-teacher="${esc(c.teacherId)}"><div class="grow"><small>${t("teacher")}</small><b>${esc(c.teacherName || "")}</b></div></li>`
        : c.teacherName ? li(`<div class="grow"><small>${t("teacher")}</small><b>${esc(c.teacherName)}</b></div>`) : "",
      venue ? li(`<div class="grow"><small>${t("venue")}</small><b>${esc(venue)}</b></div>`) : "",
      when ? `<li class="item"><div class="grow"><small>${t("schedule")}</small><b>${esc(when)}</b>${sessionsOf(c).map(x => yourTime(x, c)).join("")}</div></li>` : "",
      safeUrl(c.zoomUrl) ? li(`<div class="rowlinks">${linkBtn(c.zoomUrl, "🎥 " + t("zoom"), "")}</div>`) : ""
    ].filter(Boolean).join("");

    const cSessions = classSessions.filter(x => x.classId === c.id);
    const cMats = materials.filter(x => x.classId === c.id);
    const curriculum = buildCurriculum(cSessions, cMats);
    const lessonLabels = lessonL();
    const resItemHtml = m => {
      const rMeta = resourceMeta(m.url, lessonLabels);
      return `<div class="session-res">
        ${lessonPreviewHtml(m.id, m.url, m.title, lessonLabels)}
        <div class="session-info">
          <div class="session-facts">
            <span class="res-type-pill">${esc(rMeta.badge)}</span>
            <h5 class="res-title">${esc(m.title)}</h5>
            ${m.description ? `<p class="res-desc">${esc(m.description)}</p>` : ""}
            <small class="session-meta">${esc([fmt(m.createdAt), rMeta.label].filter(Boolean).join(" · "))}</small>
          </div>
          <div class="rowlinks">
            <button type="button" class="btn small" data-theater="${esc(m.id)}">${esc(rMeta.kind === "video" ? t("playVideo") : t("preview"))}</button>
            ${linkBtn(m.url, t("open"), "ghost")}
          </div>
        </div>
      </div>`;
    };
    const sessionCard = g => {
      const kicker = g.isGeneral ? t("generalResources") : t("sessionLabel").replace("{n}", g.number);
      const heading = g.title || (g.isGeneral ? t("generalResources") : kicker);
      const countBadge = g.items.length
        ? `<span class="pill s-enrolled">${esc(resCountText(g.items.length))}</span>`
        : `<span class="pill">${esc(t("emptyShort"))}</span>`;
      const body = g.items.length
        ? `<div class="session-resources">${g.items.map(resItemHtml).join("")}</div>`
        : `<div class="session-empty"><p>${esc(t("comingSoon"))}</p></div>`;
      return `<article class="session-card" id="session-${esc(g.id)}" data-session-card>
        <div class="session-head">
          <span class="res-n" aria-hidden="true">${g.isGeneral ? "•" : g.number}</span>
          <div class="grow">
            <p class="session-kicker">${esc(kicker)}</p>
            <h4 class="session-title">${esc(heading)}</h4>
            ${g.date ? `<small class="session-meta">${esc(fmt(g.date))}</small>` : ""}
            ${g.description ? `<p class="session-desc">${esc(g.description)}</p>` : ""}
          </div>
          ${countBadge}
        </div>
        ${body}
      </article>`;
    };
    const outline = `<aside class="course-outline" aria-label="${esc(t("outline"))}">
      <details class="outline-fold" open>
        <summary><span class="outline-sum">${esc(t("outline"))}<span class="pill outline-count">${curriculum.groups.length}</span></span><span class="outline-caret" aria-hidden="true">▾</span></summary>
        <ol class="outline-list">${curriculum.groups.map(g => {
          const label = g.isGeneral ? t("generalResources") : (g.title || t("sessionLabel").replace("{n}", g.number));
          return `<li><button type="button" class="outline-link" data-goto-session="${esc(g.id)}">
            <span class="res-n" aria-hidden="true">${g.isGeneral ? "•" : g.number}</span>
            <span class="outline-text"><span class="outline-title">${esc(label)}</span>${g.date ? `<small class="outline-date">${esc(fmt(g.date))}</small>` : ""}</span>
            <span class="outline-meta">${g.items.length || "—"}</span>
          </button></li>`;
        }).join("")}</ol>
      </details>
    </aside>`;
    const lessons = curriculum.groups.length
      ? `<div class="course-workspace">${outline}<div class="course-column"><div class="session-list">${curriculum.groups.map(sessionCard).join("")}</div></div></div>`
      : `<ul class="group res-steps"><li class="empty"><div class="empty-copy"><b>${t("noResources")}</b></div></li></ul>`;

    const ex = exams.filter(e => e.classId === c.id).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const examList = `<ul class="group">${ex.map(e => `<li class="item"><div class="grow"><b>${esc(e.title)}</b>
        <small>${esc(fmt(e.date))}${e.time ? " · " + esc(e.time) : ""}${e.venue ? " · " + esc(e.venue) : ""}</small>
        ${safeUrl(e.link) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(e.link, "🔗 " + t("examLink"), "")}</div>` : ""}</div>
        <span class="pill${String(e.date) < today ? "" : " s-pending"}">${t(String(e.date) < today ? "past" : "upcoming")}</span></li>`).join("") || `<li class="empty"><div class="empty-copy"><b>${t("noExam")}</b></div></li>`}</ul>`;

    const marks = attSessions(c.id);
    const strip = marks.length ? `<ul class="course-sess">${marks.map(x => `<li><span>${esc(fmt(x.date))}</span><i class="course-dot att-s-${x.status}" aria-hidden="true"></i> ${t(x.status)}</li>`).join("")}</ul>` : "";

    const rv = reviews.some(x => x.classId === c.id);
    const cert = isDone ? `<ul class="group"><li class="item course-cert"><div class="grow"><b>${t("cert")}</b><small>${esc(doneOn)}</small>${rv ? "" : `<small>${t("reviewNeed")}</small>`}</div>
        ${rv ? `<button class="btn small" data-cert="${esc(r.m.id)}">${t("view")}</button>` : `<button class="btn small" data-review="${esc(c.id)}">${t("reviewBtn")}</button>`}</li></ul>` : group("", [], t("noCert"));

    return `<div class="course-detail">
      <a class="back" href="#classes">‹ ${t("classes")}</a>
      <div class="course-topline"><span class="pill ${isDone ? "s-approved" : "s-enrolled"}">${t(isDone ? "completed" : "active")}</span>${isDone ? `<small>${esc(doneOn)}</small>` : ""}</div>
      <ul class="group">${facts}</ul>
      <h3 class="sec" id="course-lessons">${t("lessons")}</h3>${lessons}
      <h3 class="sec" id="course-exams">${t("exams")}</h3>${examList}
      <h3 class="sec" id="course-att">${t("attendance")}</h3>${group("", [`<li class="att">${donut(s)}<div class="grow">${pctBar(s.pct)}
        ${s.total ? `<small>${t("present")} ${s.present} · ${t("late")} ${s.late} · ${t("absent")} ${s.absent} · ${t("excused")} ${s.excused}</small>` : `<small>${t("noAtt")}</small>`}</div></li>`], t("noAtt"))}${strip}
      <h3 class="sec" id="course-certs">${t("certs")}</h3>${cert}
    </div>`;
  },
  /* The weekly timetable is one block per weekday that actually has a session.
     A class with two days appears under both, because that is what the week
     looks like. Times are the class's own times (sessionsOf/sessionTime), and
     "today" is read in the class time zone with the same helper the session
     conversion uses, so the cue never disagrees with the schedule. */
  schedule() {
    const act = rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed").sort(byDay);
    const now = new Date();
    const dayNow = c => { try { return wdIndex(c.tz || DEFAULT_TZ, now); } catch { return -1; } };
    const slot = (r, s) => {
      const c = r.c, venue = c["venue_" + lang] || "";
      const when = s.day >= 0 ? [DAYS[lang][s.day], sessionTime(s, lang)].filter(Boolean).join(" · ") : "";
      return `<li class="cls sch-slot"><div class="c"><b>${esc(cTitle(c))}</b>
        ${when ? `<span class="when">${esc(when)}</span>` : ""}
        ${venue ? `<small>${esc(venue)}</small>` : ""}<small>${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>${yourTime(s, c)}
        ${safeUrl(c.zoomUrl) ? `<div class="rowlinks">${linkBtn(c.zoomUrl, "🎥 " + t("zoom"), "")}</div>` : ""}</div></li>`;
    };
    const timed = act.filter(r => sessionsOf(r.c).length), noTime = act.filter(r => !sessionsOf(r.c).length);
    const dayBlock = (d, i, items) => {
      const isToday = items.some(x => dayNow(x.r.c) === i);
      return `<section class="sch-day${isToday ? " is-today" : ""}" aria-labelledby="sch-d${i}">
        <div class="sch-dayhead"><h4 class="sch-dayname" id="sch-d${i}">${esc(d)}</h4>${isToday ? `<span class="pill sch-today">${t("today")}</span>` : ""}</div>
        <ul class="group sch-list">${items.map(x => slot(x.r, x.s)).join("")}</ul></section>`;
    };
    const days = DAYS[lang].map((d, i) => {
      const items = timed.flatMap(r => sessionsOf(r.c).filter(s => s.day === i).map(s => ({ r, s })))
        .sort((a, b) => String(a.s.start || "").localeCompare(String(b.s.start || "")) || byDay(a.r, b.r));
      return items.length ? dayBlock(d, i, items) : "";
    }).join("");
    // A class with no session at all keeps its card instead of disappearing.
    const noTimeBlock = noTime.length ? `<section class="sch-day" aria-labelledby="sch-dtbc">
      <div class="sch-dayhead"><h4 class="sch-dayname" id="sch-dtbc">${t("tbc")}</h4></div>
      <ul class="group sch-list">${noTime.map(r => slot(r, { day: -1 })).join("")}</ul></section>` : "";
    const week = `<h3 class="sec">${t("week")}</h3>` + (days + noTimeBlock
      ? `<div class="sch-days">${days}${noTimeBlock}</div>` : group("", [], t("noClass")));

    // Exams read as a timeline: soonest upcoming first, then the most recent
    // past ones. The comparison is the same 10-char date comparison as before.
    const today = now.toLocaleDateString("en-CA");
    // A missing or malformed date is neither past nor "today": it sorts last
    // among the upcoming exams instead of being called done.
    const dateKey = e => /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || "")) ? String(e.date) : "9999-12-31";
    const isPast = e => dateKey(e) < today;
    const ex = exams.slice().sort((a, b) => isPast(a) === isPast(b)
      ? (isPast(a) ? dateKey(b).localeCompare(dateKey(a)) : dateKey(a).localeCompare(dateKey(b)))
      : (isPast(a) ? 1 : -1)).map(e => {
      const r = rows.find(x => x.c.id === e.classId), d = new Date(String(e.date).length === 10 ? e.date + "T00:00" : e.date);
      const valid = !isNaN(d), loc = lang === "my" ? "my-MM" : "en-GB";
      return `<li class="item sch-exam">${valid ? `<span class="sch-date" aria-hidden="true"><b>${esc(d.toLocaleDateString(loc, { day: "numeric" }))}</b><small>${esc(d.toLocaleDateString(loc, { month: "short" }))}</small></span>` : ""}
        <div class="grow"><div class="sch-exam-top"><b>${esc(e.title)}</b>
          <span class="pill${isPast(e) ? "" : " s-pending"}">${isPast(e) ? "✓ " + t("past") : t("upcoming")}</span></div>
        ${r ? `<small>${esc(cTitle(r.c))}</small>` : ""}
        <small>${esc([fmt(e.date), e.time, e.venue].filter(Boolean).join(" · "))}</small>
        ${safeUrl(e.link) ? `<div class="rowlinks">${linkBtn(e.link, "🔗 " + t("examLink"), "")}</div>` : ""}</div></li>`;
    });
    return week + `<h3 class="sec">${t("exams")}</h3>${group("", ex, t("noExam"))}`;
  },
  progress() {
    const KEYS = ["present", "late", "absent", "excused"], LET = { present: "P", late: "L", absent: "A", excused: "E" };
    const att = rows.map(r => {
      const s = statsFor(r.c.id);
      const keys = KEYS.map(k => `<span class="att-key"><i class="att-s-${k}" aria-hidden="true">${LET[k]}</i>${t(k)} <b>${s[k]}</b></span>`).join("");
      return `<article class="pg-card">
        <h4 class="pg-title">${esc(cTitle(r.c))}</h4>
        <div class="pg-att">
          <div class="att pg-donut">${donut(s)}</div>
          <div class="pg-grow">${s.pct !== null ? `<p class="pg-line"><span>${t("attendance")}</span><b>${s.pct}%</b></p>${pctBar(s.pct, t("attendance"))}` : ""}
            ${s.total ? `<div class="att-keys">${keys}</div>` : `<p class="pg-note">${t("noAtt")}</p>`}</div>
        </div>
      </article>`;
    }).join("");
    const gb = rows.map(r => {
      const g = grades.filter(x => x.classId === r.c.id);
      if (!g.length) return "";
      const gp = gradePct(g);
      const items = g.map(x => `<li class="pg-row"><div class="pg-grow"><b>${esc(x.title)}</b>${x.comment ? `<small>${esc(x.comment)}</small>` : ""}</div>
        <span class="pg-score">${esc(x.score)} / ${esc(x.max)}</span><span class="pill">${pctOf(x)}%</span></li>`).join("");
      return `<article class="pg-card">
        <h4 class="pg-title">${esc(cTitle(r.c))}</h4>
        <p class="pg-line"><span>${t("overall")}</span><b>${gp === null ? "—" : gp + "%"}</b></p>
        ${gp === null ? "" : pctBar(gp, t("overall"))}
        <ul class="pg-rows">${items}</ul>
      </article>`;
    }).join("");
    const certs = rows.filter(r => r.m.status === "completed").map(r => {
      const rv = reviews.some(x => x.classId === r.c.id);
      return `<article class="pg-card pg-cert">
        <div class="pg-head"><h4 class="pg-title">${esc(cTitle(r.c))}</h4><span class="pill ${rv ? "s-approved" : "s-pending"}">${t(rv ? "completed" : "reviewPending")}</span></div>
        ${rv ? `<p class="pg-line"><span>${t("date")}</span><b>${esc(fmt(r.m.completedAt))}</b></p><button class="btn small" data-cert="${esc(r.m.id)}">${t("view")}</button>`
          : `<p class="pg-note">${t("reviewNeed")}</p><button class="btn small" data-review="${esc(r.c.id)}">${t("reviewBtn")}</button>`}
      </article>`;
    }).join("");
    return `<h3 class="sec">${t("attendance")}</h3>${att ? `<div class="pg-list">${att}</div>` : group("", [], t("noClass"))}
      <h3 class="sec">${t("grades")}</h3>${gb ? `<div class="pg-list">${gb}</div>` : group("", [], t("noGrade"))}
      <h3 class="sec">${t("certs")}</h3>${certs ? `<div class="pg-list">${certs}</div>` : group("", [], t("noCert"))}`;
  },
  announcements() {
    const live = ann.filter(a => annIsLive(a));
    const head = `<h3 class="sec">${t("annFeed")}</h3><p class="view-note">${t("annIntro")}</p>`;
    if (!live.length) return head + emptyState(t("annNone"), t("annNoneHint"));
    const cards = live.map(a => {
      const who = a.fromRole === "admin" ? t("annAdmin") : (a.fromName || t("annTeacher"));
      const when = annTimeText(ts(a.publishAt), lang);
      const cls = a.audience === "class" ? rows.find(r => r.c.id === a.classId) : null;
      const aud = a.audience === "class" ? t("annClass").replace("{name}", cls ? cTitle(cls.c) : "—") : "";
      const isNew = ts(a.publishAt) > annSeenAt;
      return `<li class="ann-card${isNew ? " is-new" : ""}">
        <div class="ann-top"><h4 class="ann-title">${esc(a.title)}</h4>${isNew ? `<span class="pill s-pending">${esc(t("annNew"))}</span>` : ""}</div>
        <p class="ann-meta">${[who, when, aud].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("")}</p>
        <p class="ann-body">${esc(a.text)}</p></li>`;
    }).join("");
    return `${head}<ul class="ann-list" role="list">${cards}</ul>`;
  },
  messages() {
    const th = rows.filter(r => r.c.teacherId).map(r => {
      const list = msgs.filter(m => m.classId === r.c.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)), last = list[list.length - 1], n = unread(r.c.id, list, "student");
      const who = r.c.teacherName || t("teacher");
      return `<li class="msg-row"><button class="msg-card" type="button" data-thread="${esc(r.c.id)}">
        <span class="msg-ava" aria-hidden="true">${esc(who.trim().charAt(0) || "?")}</span>
        <span class="msg-main">
          <span class="msg-top"><span class="msg-who">${esc(who)}</span>${n ? `<span class="pill s-pending">${n} ${esc(t("newMsgs"))}</span>` : ""}</span>
          <span class="msg-class">${esc(cTitle(r.c))}</span>
          <span class="msg-prev">${last ? esc(last.text.slice(0, 60)) : esc(t("noMsgs"))}</span>
          ${last ? `<span class="msg-time">${esc(when2(last.createdAt))}</span>` : ""}
        </span><span class="msg-go" aria-hidden="true">›</span></button></li>`;
    }).join("");
    const body = th ? `<ul class="msg-list" role="list">${th}</ul>` : emptyState(t("noThreads"), t("noThreadsHint"));
    return `<h3 class="sec">${t("msgTeacher")}</h3><p class="view-note">${esc(t("msgIntro"))}</p>${body}${reportBlock(t, reports)}`;
  },
  profile() {
    const f = (n, v, tag = "input") => `<label><span>${t(n)}</span>${tag === "input" ? `<input name="${n}" value="${esc(v)}">` : `<textarea name="${n}" rows="3">${esc(v)}</textarea>`}</label>`;
    const initials = String(me.name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2)
      .map(w => Array.from(w)[0] || "").join("").toUpperCase() || "?";
    const st = me.status === "inactive" ? `<span class="pill s-inactive">${esc(t("inactiveShort"))}</span>`
      : me.status === "active" ? `<span class="pill s-active">${esc(t("active"))}</span>` : "";
    return `<section class="pf-card" aria-labelledby="pfName">
        <span class="pf-ava" aria-hidden="true">${esc(initials)}</span>
        <div class="pf-main"><h3 class="pf-name" id="pfName">${esc(me.name)}</h3></div>${st}
      </section>
      <ul class="group info"><li><span>${t("name")}</span><b>${esc(me.name)}</b></li><li><span>${t("id")}</span><b>${esc(me.loginId)}</b></li>${me.email ? `<li><span>${t("email")}</span><b>${esc(me.email)}</b></li>` : ""}</ul>
      <h3 class="sec">${t("mine")}</h3>
      <form id="pf" class="group form" novalidate>${f("phone", me.phone)}${f("location", me.location)}${f("about", me.about, "area")}</form>
      <button class="btn wide" id="ps">${t("save")}</button>
      <h3 class="sec">${t("pw")}</h3>
      <form id="pwf" class="group form" novalidate>
        <label><span>${t("cur")}</span><input name="cur" type="password" autocomplete="current-password"></label>
        <label><span>${t("nw")}</span><input name="nw" type="password" autocomplete="new-password"></label></form>
      <button class="btn ghost wide" id="pws">${t("change")}</button>`;
  }
};

function studentToday() {
  try { return new Date().toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { weekday: "long", day: "numeric", month: "long" }); }
  catch { return ""; }
}
function studentSubtitle(v) {
  const active = rows.filter(r => r.m.status !== "completed");
  const done = rows.filter(r => r.m.status === "completed");
  const fill = (key, n) => t(key).replace("{n}", n);
  if (v === "classes") return [studentToday(), fill("subEnrolled", active.length)].filter(Boolean).join(" · ");
  if (v === "schedule") {
    const act = active.filter(r => r.c.status !== "completed").length;
    return fill("subClasses", act) + " · " + fill("subExams", exams.length);
  }
  if (v === "progress") return fill("subGrades", grades.length) + " · " + fill("subCerts", done.length);
  if (v === "announcements") return fill("subAnn", ann.filter(a => annIsLive(a)).length);
  if (v === "messages") return fill("subTeachers", new Set(rows.map(r => r.c.teacherId).filter(Boolean)).size);
  if (v === "profile") return t("subProfile").replace("{id}", me.loginId || "—");
  if (v === "homework") return t("subHomework");
  return "";
}
function render() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $$("[data-sound-toggle]").forEach(b => b.setAttribute("aria-label", t("sound_effects")));
  syncThemeBtn();
  if (!me || !ready) return;
  /* #classes/<classId> opens one class; every other hash is a tab. A class id
     that is not in the student's own rows falls back to the list, without
     leaving a dead entry in the history. */
  const [hash, raw] = (location.hash || "#classes").slice(1).split("/");
  const v = VIEW[hash] ? hash : "classes";
  let cid = "";
  if (v === "classes" && raw) { try { cid = decodeURIComponent(raw); } catch { cid = raw; } }
  const course = cid ? rows.find(r => r.c.id === cid) : null;
  if (cid && !course) { cid = ""; history.replaceState(null, "", "#classes"); }
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#" + v));
  const nNew = annUnseen(me.id, ann.filter(a => annIsLive(a))), al = $('.tabs a[href="#announcements"]');
  if (al && nNew && v !== "announcements") al.textContent += ` (${nNew})`;
  syncTabCapsule();
  $("#title").textContent = course ? cTitle(course.c) : v === "classes" ? `${t("hi")}, ${me.name.split(" ")[0]}` : t(v);
  const sub = $("#pageSub"); if (sub) sub.textContent = course ? "" : studentSubtitle(v);
  $("#view").innerHTML = course ? VIEW.course(course) : VIEW[v]();
  document.title = course ? `${cTitle(course.c)} – CLC` : "CLC – My portal";
  if (v === "announcements") { annMarkSeen(me.id, ann.filter(a => annIsLive(a))); annSeenAt = annLast(me.id); }
  if (v === "profile") bindProfile();
  if (v === "messages") bindReportBlock(db, me, t, reports, render, toast);
  /* Moving into a class moves focus to the page heading, so a screen reader
     hears the class instead of staying on the card that was clicked. Coming
     back lands on that same card, not the top of the page. */
  const key = v + "/" + cid;
  if (key !== lastKey) {
    if (course) $("#title").focus();
    else if (lastKey === "classes/" + lastCourse) { const card = document.getElementById("course-" + lastCourse); if (card) card.focus(); }
    if (course) lastCourse = cid;
    lastKey = key;
  }
}
addEventListener("hashchange", render);
/* ---------- Certificate of Completion (A4 landscape) ---------- */
const certNoText = no => { const m = /^(CLC-\d{4}-)([A-Z0-9]{20})$/.exec(String(no || "")); return m ? m[1] + m[2].match(/.{5}/g).join(" ") : String(no || "—"); };
const fmtLong = d => { const x = d && d.toDate ? d.toDate() : new Date(d); return isNaN(x) ? "" : x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };
const certVerifyUrl = m => m.certNo ? `${SITE_URL}/certificate.html?code=${encodeURIComponent(m.certNo)}` : `${SITE_URL}/certificate.html?id=${encodeURIComponent(m.certificateId || "")}`;
function certificateHTML(r) {
  const c = r.c, p = programs.find(x => x.id === c.programId) || {}, s = statsFor(c.id), gp = gradePct(grades.filter(x => x.classId === c.id));
  const info = courseInfo(c), lv = levelText(c.level, "en");
  const facts = [lv && `Level ${lv}`, info && `${info.months} month${info.months === 1 ? "" : "s"} · ${info.total} sessions`, s.pct !== null && `Attendance ${s.pct}%`, gp !== null && `Final grade ${gp}%`].filter(Boolean);
  return `<div class="certdoc"><div class="cd-border"><div class="cd-in">
    <div class="cd-head"><img src="logo.png" alt="" onerror="this.remove()"><div><b>CIRCLE LEARNING CENTRE</b><span>Myanmar · Est. 2021</span></div></div>
    <h1>Certificate of Completion</h1><p class="cd-my">${esc(T.my.cert)}</p>
    <p class="cd-lead">This is to certify that</p>
    <h2 class="cd-name${me.name.length > 26 ? " long" : ""}">${esc(me.name)}</h2>
    <p class="cd-lead">has successfully completed the course</p>
    <h3 class="cd-course">${esc(p.en || cTitle(c))}</h3>${p.my ? `<p class="cd-my sm">${esc(p.my)}</p>` : ""}${c.label ? `<p class="cd-lead sm">${esc(c.label)}</p>` : ""}
    ${facts.length ? `<p class="cd-facts">${facts.map(esc).join(" · ")}</p>` : ""}
    <div class="cd-foot">
      <div class="cd-meta"><span>Date of issue</span><b>${esc(fmtLong(r.m.completedAt))}</b><span>Certificate No.</span><b class="mono">${esc(certNoText(r.m.certNo || r.m.certificateId))}</b></div>
      ${signatureBlock("en")}
      <div class="cd-verify"><div class="cd-qr"></div><small>Scan to verify authenticity</small><small class="mono">${esc(SITE_URL.replace("https://", ""))}/certificate.html</small></div>
    </div></div></div></div>`;
}
function drawCertQr(root, m) {
  const box = root && root.querySelector(".cd-qr"); if (!box || !window.QRCode || !(m.certNo || m.certificateId)) return;
  box.innerHTML = "";
  new QRCode(box, { text: certVerifyUrl(m), width: 132, height: 132, colorDark: "#0F1B2D", colorLight: "#FFFFFF", correctLevel: QRCode.CorrectLevel.M });
}
const fitCert = () => { const w = $(".cd-wrap"), s = $(".cd-scale"); if (w && s) { const k = w.clientWidth / 1122; s.style.transform = `scale(${k})`; w.style.height = `${793 * k}px`; } };
addEventListener("resize", fitCert);
/* ---------- Clicks: teacher profile, message thread, certificate ---------- */
$("#view").addEventListener("click", e => {
  const tb = e.target.closest("[data-teacher]"), th = e.target.closest("[data-thread]"), cb = e.target.closest("[data-cert]"), hb = e.target.closest("[data-help]"), rb = e.target.closest("[data-review]"), oc = e.target.closest("[data-open-class]");
  const gs = e.target.closest("[data-goto-session]"), tv = e.target.closest("[data-theater]");
  if (gs) { $$(".outline-link").forEach(b => b.removeAttribute("aria-current")); gs.setAttribute("aria-current", "true"); const card = document.getElementById("session-" + gs.dataset.gotoSession); if (card) { card.scrollIntoView({ block: "start" }); const p = card.querySelector(".mini-video"); if (p) p.focus({ preventScroll: true }); } return; }
  if (tv) { openLessonTheater(tv.dataset.theater); return; }
  if (oc) { location.hash = "#classes/" + oc.dataset.openClass; return; }
  if (hb) showSheet(`<h3>${t("help")}</h3><div style="margin-top:12px">${videoBlock(guides.student, "▶ " + t("watch"))}</div>`);
  if (rb) openReview(rb.dataset.review);
  if (tb) {
    const id = tb.dataset.teacher, p = tprof[id] || {}, c = rows.find(r => r.c.teacherId === id).c;
    showSheet(`<h3>${esc(p.name || c.teacherName)}</h3><p class="note center">${t("teacherProfile")}</p>
      <p class="body" style="margin-top:14px">${p.about ? esc(p.about).replace(/\n/g, "<br>") : t("noAbout")}</p>
      ${safeUrl(p.introVideo) ? videoBlock(p.introVideo, "▶ " + t("watchIntro")) : `<p class="note">${t("noIntro")}</p>`}`);
  }
  if (th) {
    const r = rows.find(x => x.c.id === th.dataset.thread), cid = r.c.id;
    const list = msgs.filter(m => m.classId === cid).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)); markRead(cid, list);
    threadSheet(modal, { title: `${r.c.teacherName || t("teacher")} · ${cTitle(r.c)}`, list, me: "student", t, onClose: render,
      onSend: async text => {
        const d = { classId: cid, studentId: me.id, teacherId: r.c.teacherId, from: "student", text, createdAt: FV.serverTimestamp() };
        await db.collection("messages").add(d); const row = { ...d, createdAt: { ms: Date.now() } }; msgs.push(row); return row;
      } });
  }
  if (cb) {
    const r = rows.find(x => x.m.id === cb.dataset.cert); if (!r) return;
    if (!reviews.some(x => x.classId === r.c.id)) return openReview(r.c.id);   // a review unlocks the certificate
    showSheet(`<div class="cd-wrap"><div class="cd-scale">${certificateHTML(r)}</div></div><p class="note center">${t("certHint")}</p>
      <button class="btn wide" id="prt">${t("print")}</button>
      <a class="btn ghost wide" href="${esc(certVerifyUrl(r.m))}" target="_blank" rel="noopener">${t("verifyCert")}</a>`);
    modal.firstElementChild.classList.add("wide"); fitCert(); drawCertQr($(".certdoc"), r.m);
    $("#prt").onclick = async () => {
      if (!window.html2pdf) return print();
      try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        // A4 landscape is one page. "avoid-all" inserted a blank first page, so page breaks are off.
        await html2pdf().set({ margin: 0, filename: (r.m.certNo || "CLC-certificate") + ".pdf",
          image: { type: "jpeg", quality: .98 },
          html2canvas: { scale: 3, useCORS: true, backgroundColor: "#ffffff", width: 1122, height: 793, windowWidth: 1122, windowHeight: 793, scrollX: 0, scrollY: 0 },
          jsPDF: { unit: "mm", format: [297, 210], orientation: "landscape" }, pagebreak: { mode: [] } }).from($(".certdoc")).save();
      } catch (e) { console.error(e); toast(t("fail"), "error"); }
    };
  }
});
$("#view").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList.contains("go")) e.target.click(); });

/* ---------- Profile ---------- */
function bindProfile() {
  $("#ps").onclick = async () => {
    const f = $("#pf").elements, d = { phone: f.phone.value.trim(), location: f.location.value.trim(), about: f.about.value.trim() };
    try { await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() }); Object.assign(me, d); toast(t("saved")); }
    catch (e) { console.error(e); toast(t("fail"), "error"); }
  };
  $("#pws").onclick = async () => {
    const f = $("#pwf").elements, u = auth.currentUser;
    if (f.nw.value.length < 6) return toast(t("pwBad"), "error");
    try {
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, f.cur.value));
      await u.updatePassword(f.nw.value); $("#pwf").reset(); toast(t("pwOk"));
    } catch (e) { console.error(e); toast(t("pwBad"), "error"); }
  };
}

/* ---------- Review a completed class (unlocks the certificate) ---------- */
function openReview(cid) {
  const r = rows.find(x => x.c.id === cid); if (!r) return;
  let rating = 0;
  showSheet(`<h3>${t("reviewTitle")}</h3><p class="note center">${esc(cTitle(r.c))}</p>
    <div class="starpick" id="sp">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n}">★</button>`).join("")}</div>
    <form id="rvf" class="group form" novalidate><label class="essay"><span>${t("reviewText")}</span><textarea name="text" rows="5" maxlength="1000" placeholder="${esc(t("reviewHint"))}"></textarea></label></form>
    <label class="chk top"><input type="checkbox" id="rvp"><span>${t("allowPublic")}</span></label>
    <button class="btn wide" id="rvs">${t("submitReview")}</button>`);
  $$("#sp button").forEach(b => b.onclick = () => { rating = Number(b.dataset.n); $$("#sp button").forEach(x => x.classList.toggle("on", Number(x.dataset.n) <= rating)); });
  $("#rvs").onclick = async () => {
    const text = $("#rvf").elements.text.value.trim();
    if (!rating || text.length < 10) return toast(t("reviewShort"), "error");
    const d = { classId: cid, programId: r.c.programId || "", studentId: me.id, studentName: me.name, rating, text, allowPublic: $("#rvp").checked, status: "pending", createdAt: FV.serverTimestamp() };
    try { await db.collection("reviews").doc(`${cid}_${me.id}`).set(d); reviews.push({ ...d, createdAt: { ms: Date.now() } }); closeModal(); toast(t("reviewThanks")); render(); }
    catch (e) { console.error(e); toast(t("fail"), "error"); }
  };
}
