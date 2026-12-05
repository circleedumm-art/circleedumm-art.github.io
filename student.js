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
let lang = store.get("clc_lang") || "en", me = null, ready = false, weekOff = 0, calView = "week", setupSkipped = false, accountErrorShown = false;
let ann = [], annSeenAt = 0, programs = [], rows = [], exams = [], grades = [], entries = [], materials = [], tprof = {}, msgs = [], reports = [], reviews = [], guides = {};
let hw = [], hwSubs = [], tasks = [], clsComments = {};

const DAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  my: ["တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ", "တနင်္ဂနွေ"]
};
const T = {
  en: { skip: "Skip to main content", dashboard: "Dashboard", classes: "Classes", schedule: "Schedule", progress: "Progress", messages: "Messages", settings: "Settings", profile: "Profile", site: "Site", logout: "Log out",
    hi: "Hello", enrolled: "Enrolled", completed: "Completed", noClass: "No classes yet. The admin will add you to a class.",
    week: "Weekly timetable", exams: "Exams", noExam: "No exams scheduled.", grades: "Grades", certs: "Certificates", noGrade: "No grades yet.",
    noCert: "No certificates yet. They appear here when you complete a class.", view: "View certificate", print: "Download / Print as PDF",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed",
    pwBad: "Current password is wrong, or the new one is too short (minimum 6).", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", cert: "Certificate of Completion", certify: "This certifies that", done: "has successfully completed",
    setupLater: "Later", accountErrorTitle: "Account problem", accountError: "We couldn't open your account. Please contact the CLC admin.",
    date: "Date", no: "Certificate no.", material: "Material", open: "Open", noAtt: "No attendance recorded yet.", examLink: "Exam link",
    teacherProfile: "Teacher profile", watchIntro: "Watch intro video", noIntro: "No intro video yet.", noAbout: "No introduction yet.",
    msgTeacher: "Message your teacher", noThreads: "You have no teacher to message yet.", newMsgs: "new", lastMsg: "Last", sessions: "sessions",
    sa_explore: "Explore other classes", sa_note: "Already a CLC student? Apply for a class you have not attended.", sa_find: "Find a class",
    sa_apply: "Apply", sa_again: "Apply again", sa_title: "Apply for another class", sa_none: "No additional public classes are available.",
    sa_sent: "Application sent to CLC for review.", sa_loadFail: "Could not load classes. Please try again.", sa_subFail: "Could not submit application. Please try again.",
    sa_sched: "Schedule to be confirmed", sa_free: "Free", sa_mmk: "MMK",
    classFee: "Class fee", paid: "Paid", balance: "Balance", free: "Free", mmk: "MMK",
    today: "Today / Next", next: "Next", deadlines: "Deadlines", streak: "Attendance", noDeadlines: "No upcoming exams or deadlines.",
    notSubmitted: "Not submitted", reviewed: "Reviewed", needs_revision: "Needs revision", completed_in_person: "Completed in person", homework: "Homework", payAdmin: "Payments are recorded by the CLC admin." },
  my: { skip: "အဓိကအကြောင်းအရာသို့ ကျော်သွားရန်", dashboard: "ဒက်ရှ်ဘုတ်", classes: "အတန်းများ", schedule: "အချိန်ဇယား", progress: "တိုးတက်မှု", messages: "မက်ဆေ့ချ်", settings: "ဆက်တင်", profile: "ကိုယ်ရေး", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်",
    hi: "မင်္ဂလာပါ", enrolled: "တက်ရောက်နေသော", completed: "ပြီးဆုံးသော", noClass: "အတန်း မရှိသေးပါ။ အက်ဒမင်က အတန်းထဲ ထည့်ပေးပါမည်။",
    week: "အပတ်စဉ် အချိန်ဇယား", exams: "စာမေးပွဲများ", noExam: "စာမေးပွဲ မရှိသေးပါ။", grades: "အမှတ်များ", certs: "လက်မှတ်များ", noGrade: "အမှတ် မရှိသေးပါ။",
    noCert: "လက်မှတ် မရှိသေးပါ။ အတန်းပြီးဆုံးသောအခါ ဤနေရာတွင် ပေါ်ပါမည်။", view: "လက်မှတ်ကြည့်မည်", print: "PDF သိမ်းရန် / ပရင့်ထုတ်ရန်",
    name: "အမည်", id: "ID", email: "အီးမေးလ်", phone: "ဖုန်း", location: "နေရပ်", about: "ကိုယ်ပိုင်အကြောင်း", mine: "ကျွန်ုပ်၏ အချက်အလက်", save: "သိမ်းမည်", saved: "သိမ်းပြီးပါပြီ",
    pw: "စကားဝှက် ပြောင်းရန်", cur: "လက်ရှိ စကားဝှက်", nw: "စကားဝှက်အသစ်", change: "စကားဝှက် ပြောင်းမည်", pwOk: "စကားဝှက် ပြောင်းပြီးပါပြီ",
    pwBad: "လက်ရှိ စကားဝှက် မှားနေပါသည် သို့မဟုတ် အသစ်သည် တိုလွန်းသည် (အနည်းဆုံး ၆ လုံး)။", loadFail: "အချက်အလက် အချို့ ဖတ်မရပါ။",
    inactive: "သင့်အကောင့်ကို ရပ်ဆိုင်းထားပါသည်။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။", cert: "ပြီးဆုံးကြောင်း လက်မှတ်", certify: "ဤလက်မှတ်ဖြင့် ထောက်ခံပါသည်", done: "သည် အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါသည်",
    setupLater: "နောက်မှ", accountErrorTitle: "အကောင့် ပြဿနာ", accountError: "သင့်အကောင့်ကို ဖွင့်မရပါ။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။",
    date: "ရက်စွဲ", no: "လက်မှတ်အမှတ်", material: "သင်ခန်းစာ ဖိုင်", open: "ဖွင့်မည်", noAtt: "တက်ရောက်မှု မှတ်တမ်း မရှိသေးပါ။", examLink: "စာမေးပွဲ လင့်ခ်",
    teacherProfile: "ဆရာ ပရိုဖိုင်", watchIntro: "မိတ်ဆက်ဗီဒီယို ကြည့်မည်", noIntro: "မိတ်ဆက်ဗီဒီယို မရှိသေးပါ။", noAbout: "မိတ်ဆက် မရှိသေးပါ။",
    msgTeacher: "ဆရာထံ မက်ဆေ့ချ်ပို့ရန်", noThreads: "မက်ဆေ့ချ်ပို့ရန် ဆရာ မရှိသေးပါ။", newMsgs: "အသစ်", lastMsg: "နောက်ဆုံး", sessions: "ကြိမ်",
    sa_explore: "အခြား အတန်းများကြည့်ရန်", sa_note: "CLC ကျောင်းသားဖြစ်ပြီးသလား။ မတက်ရသေးသော အတန်းသို့ လျှောက်ထားပါ။", sa_find: "အတန်း ရှာရန်",
    sa_apply: "လျှောက်မည်", sa_again: "ပြန်လျှောက်မည်", sa_title: "အခြား အတန်းသို့ လျှောက်ထားရန်", sa_none: "ရရှိနိုင်သော အခြား အတန်း မရှိပါ။",
    sa_sent: "လျှောက်လွှာ CLC သို့ ပို့ပြီးပါပြီ၊ စစ်ဆေးနေပါသည်။", sa_loadFail: "အတန်းများ ဖွင့်မရပါ။ ပြန်ကြိုးစားပါ။", sa_subFail: "လျှောက်ထားမရပါ။ ပြန်ကြိုးစားပါ။",
    sa_sched: "အချိန်ဇယား မသတ်မှတ်ရသေးပါ", sa_free: "အခမဲ့", sa_mmk: "ကျပ်",
    classFee: "အတန်းကြေး", paid: "ပေးချေပြီး", balance: "ကျန်ရှိ", free: "အခမဲ့", mmk: "ကျပ်",
    today: "ယနေ့ / နောက်တစ်ခု", next: "နောက်", deadlines: "သတ်မှတ်ရက်များ", streak: "တက်ရောက်မှု", noDeadlines: "လာမည့် စာမေးပွဲ/သတ်မှတ်ရက် မရှိပါ။",
    notSubmitted: "မပို့ရသေး", reviewed: "စစ်ဆေးပြီး", needs_revision: "ပြင်ဆင်ရန် လိုအပ်", completed_in_person: "လူကိုယ်တိုင် ပြီးစီး", homework: "အိမ်စာ", payAdmin: "ငွေပေးချေမှုများကို CLC အက်ဒမင်က မှတ်တမ်းတင်ပါသည်။" }
};
Object.assign(T.en, COMMON_T.en, {
  reviewNeed: "Write a short review of this class to unlock your certificate.", reviewBtn: "Write review", reviewTitle: "Review this class", reviewText: "Your review",
  reviewHint: "What did you learn? What could be better?", allowPublic: "Allow CLC to show my review on the website (first name only)", submitReview: "Submit review",
  reviewThanks: "Thank you! Your certificate is unlocked.", reviewShort: "Please choose a rating and write at least 10 characters.", certHint: "A4 landscape preview. Download the PDF for the full-size certificate.", verifyCert: "Check this certificate online" });
Object.assign(T.my, COMMON_T.my, {
  reviewNeed: "လက်မှတ်ကို ဖွင့်ရန် ဤအတန်းအကြောင်း အမြင်တိုတို ရေးပေးပါ။", reviewBtn: "အမြင် ရေးမည်", reviewTitle: "ဤအတန်းကို အကဲဖြတ်ပါ", reviewText: "သင့်အမြင်",
  reviewHint: "ဘာတွေ သင်ယူခဲ့ပါသလဲ။ ဘာတွေ ပိုကောင်းနိုင်မလဲ။", allowPublic: "ကျွန်ုပ်၏ အမြင်ကို ဝက်ဘ်ဆိုက်တွင် ပြသရန် ခွင့်ပြုပါသည် (နာမည်ရှေ့ပိုင်းသာ)", submitReview: "အမြင် ပို့မည်",
  reviewThanks: "ကျေးဇူးတင်ပါသည်။ သင့်လက်မှတ် ဖွင့်ပြီးပါပြီ။", reviewShort: "အဆင့်ရွေးပြီး အက္ခရာ ၁၀ လုံးအနည်းဆုံး ရေးပါ။",  certHint: "A4 အလျားလိုက် နမူနာ ဖြစ်ပါသည်။ အပြည့်အစုံ ကြည့်ရန် PDF ကို သိမ်းပါ။", verifyCert: "အွန်လိုင်းတွင် စစ်ဆေးမည်" });   // strings shared with the teacher page
const t = k => { if (T[lang][k] === undefined) { console.warn("i18n: missing key", k); return k; } return T[lang][k]; };

/* ---------- Theme & language ---------- */
function setTheme(x) { document.documentElement.dataset.theme = x; $('meta[name="theme-color"]').content = x === "dark" ? "#000000" : "#F2F2F7"; }
setTheme(store.get("clc_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => { const x = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; setTheme(x); store.set("clc_theme", x); };
$$("[data-lang]").forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set("clc_lang", lang); render(); });
$("#logout").onclick = () => auth.signOut();
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.hidden = false; clearTimeout(toast.id); toast.id = setTimeout(() => el.hidden = true, 3500); }

/* ---------- Load ---------- */
auth.onAuthStateChanged(async u => {
  const loginUrl = "index.html?login=1&next=student.html";
  if (!u) { location.replace(loginUrl); return; }
  try { const d = await db.collection("users").doc(u.uid).get(); me = d.exists ? { id: u.uid, ...d.data() } : null; } catch (e) { console.error(e); me = null; }
  if (!me) {   // the account doc is unreadable or missing: explain it here instead of bouncing to the website
    if (u.email === ADMIN_EMAIL) { location.replace("admin.html"); return; }
    showAccountError(); return;
  }
  if (me.role !== "student") { location.replace(me.role === "teacher" ? "teacher.html" : loginUrl); return; }
  document.body.hidden = false; render();
  if (me.status === "inactive") { $("#view").innerHTML = `<ul class="group"><li class="empty"><div>${t("inactive")}</div></li></ul>`; return; }
  if (!setupSkipped && missingProfile().length) return;   // profile setup is showing
  await load(); ready = true; render();
});

const REQUIRED_FIELDS = ["phone", "location"];
function missingProfile() { return REQUIRED_FIELDS.filter(k => !String(me[k] || "").trim()); }

function showAccountError() {
  accountErrorShown = true;
  document.body.hidden = false;
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  const tabs = $(".tabs"); if (tabs) tabs.hidden = true;
  $("#title").textContent = t("accountErrorTitle");
  $("#view").innerHTML = `<ul class="group"><li class="empty"><div>${t("accountError")}</div></li></ul>`;
}

function setupHtml() {
  const f = (n, tag = "input", ac = "") => {
    const need = REQUIRED_FIELDS.includes(n);
    return `<label><span>${t(n)}${need ? ` <b class="req" aria-hidden="true">*</b>` : ""}</span>${tag === "input"
      ? `<input name="${n}" value="${esc(me[n])}" ${need ? 'required aria-required="true"' : ""} autocomplete="${ac}">`
      : `<textarea name="${n}" rows="3">${esc(me[n])}</textarea>`}</label>`;
  };
  return `<section class="setup-card"><p class="setup-kicker">CLC</p><h2>${t("setupTitle")}</h2><p class="note">${t("setupHelp")}</p>
    <form id="setupForm" class="group form" novalidate>${f("phone", "input", "tel")}${f("location", "input", "address-level2")}${f("about", "area")}</form>
    <p class="note err" id="setupErr" hidden role="alert"></p>
    <button class="btn wide" id="setupSave">${t("setupSave")}</button>
    <button class="btn ghost wide" id="setupLater">${t("setupLater")}</button></section>`;
}
function renderSetup() {
  const tabs = $(".tabs"); if (tabs) tabs.hidden = true;
  $("#title").textContent = t("setupTitle");
  $("#view").innerHTML = setupHtml();
  $("#setupLater").onclick = async () => {   // never trap a student on this card
    setupSkipped = true; ready = false;
    await load(); ready = true; render();
  };
  $("#setupSave").onclick = async () => {
    const f = $("#setupForm").elements, d = { phone: f.phone.value.trim(), location: f.location.value.trim(), about: f.about.value.trim() };
    const err = $("#setupErr");
    if (!d.phone || !d.location) { err.textContent = t("setupNeed"); err.hidden = false; (d.phone ? f.location : f.phone).focus(); return; }
    err.hidden = true;
    const b = $("#setupSave"); b.disabled = true;
    try {
      await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() });
      try { await db.collection("studentProfiles").doc(me.id).set({ name: me.name, ...d, updatedAt: FV.serverTimestamp() }); }
      catch (e) { console.warn("studentProfiles write skipped:", e.code); }
      Object.assign(me, d); toast(t("setupDone")); ready = false;
      await load(); ready = true; render();
    } catch (e) { console.error(e); err.textContent = t("fail"); err.hidden = false; b.disabled = false; }
  };
}

const docs = s => s ? s.docs.map(d => ({ id: d.id, ...d.data() })) : [];
const safe = p => p.catch(e => { console.error(e); return null; });
async function load() {
  const [pr, mm, en, ms, rp] = await Promise.all([
    safe(db.collection("programs").get()), safe(db.collection("memberships").where("studentId", "==", me.id).get()),
    safe(db.collection("attendanceEntries").where("studentId", "==", me.id).get()), Promise.resolve(null),
    safe(db.collection("reports").where("fromUid", "==", me.id).get())
  ]);
  programs = docs(pr); entries = docs(en); reports = docs(rp);
  const mq = await safe(db.collection("messages").where("studentId", "==", me.id).get());
  msgs = docs(mq);
  const [rv, gd] = await Promise.all([safe(db.collection("reviews").where("studentId", "==", me.id).get()), safe(db.collection("siteContent").doc("guides").get())]);
  reviews = docs(rv); guides = gd && gd.exists ? gd.data() : {};
  const mem = docs(mm);
  const cls = await Promise.all(mem.map(m => safe(db.collection("classes").doc(m.classId).get())));
  rows = mem.map((m, i) => ({ m, c: cls[i] && cls[i].exists ? { id: cls[i].id, ...cls[i].data() } : null })).filter(r => r.c);
  const [ex, mt, gr] = await Promise.all([
    Promise.all(rows.map(r => safe(db.collection("exams").where("classId", "==", r.c.id).get()))),
    Promise.all(rows.map(r => safe(db.collection("materials").where("classId", "==", r.c.id).get()))),
    safe(db.collection("grades").where("studentId", "==", me.id).get())
  ]);
  exams = ex.flatMap(docs); materials = mt.flatMap(docs); grades = docs(gr);
  const [hwq, subq, tq] = await Promise.all([
    Promise.all(rows.map(r => safe(db.collection("homework").where("classId", "==", r.c.id).get()))),
    safe(db.collection("homeworkSubmissions").where("studentId", "==", me.id).get()),
    safe(db.collection("taskCompletions").where("studentId", "==", me.id).get())
  ]);
  hw = hwq.flatMap(docs); hwSubs = docs(subq); tasks = docs(tq);
  ann = await loadAnnouncements(db, me, rows.map(r => r.c.id)); annSeenAt = annLast(me.id);
  const tids = [...new Set(rows.map(r => r.c.teacherId).filter(Boolean))];
  await Promise.all(tids.map(async id => { const d = await safe(db.collection("teacherProfiles").doc(id).get()); if (d && d.exists) tprof[id] = d.data(); }));
  // Backfill the teacher-visible contact profile for students who joined before it existed.
  const sp = await safe(db.collection("studentProfiles").doc(me.id).get());
  if (sp && !sp.exists) {
    try { await db.collection("studentProfiles").doc(me.id).set({ name: me.name, phone: me.phone || "", location: me.location || "", about: me.about || "", updatedAt: FV.serverTimestamp() }); }
    catch (e) { console.warn("studentProfiles backfill skipped:", e.code); }   // denied write must not block the portal
  }
}

async function refreshMessages() {   // load once; new replies appear with Refresh or when the tab reopens
  const s = await safe(db.collection("messages").where("studentId", "==", me.id).get());
  if (s) msgs = docs(s);
}

/* ---------- Helpers ---------- */
const cTitle = c => { const p = programs.find(x => x.id === c.programId); return (p ? p[lang] : "") + (c.label ? " - " + c.label : ""); };
const fmt = d => { const x = d && d.toDate ? d.toDate() : new Date(String(d).length === 10 ? d + "T00:00" : d); return isNaN(x) ? "" : x.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const li = inner => `<li class="item">${inner}</li>`;
const group = (h, items, e) => `${h ? `<p class="sub">${h}</p>` : ""}<ul class="group">${items.length ? items.join("") : `<li class="empty"><div>${e}</div></li>`}</ul>`;
const byDay = (a, b) => firstKey(a.c) - firstKey(b.c);
// The session in the student's own time zone, shown only when it differs from the class time zone.
const yourTime = (s, c) => { const l = localSession(s, c.tz || DEFAULT_TZ); return l ? `<b class="class-ytime">${DAYS[lang][l.day]} · ${fmt12(l.start)} – ${fmt12(l.end)} <small>${l.offset}</small></b>` : ""; };
const initialsOf = name => String(name || "").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
const statsFor = cid => attStats(entries.filter(x => x.classId === cid).map(x => x.status));
const helpRow = () => safeUrl(guides.student) ? `<ul class="group" style="margin-bottom:6px"><li class="item"><button type="button" class="go" data-help="1"><span class="grow"><b>▶ ${t("help")}</b></span></button></li></ul>` : "";
const modal = $("#modal");
const closeModal = () => { modal.hidden = true; modal.innerHTML = ""; };
const showSheet = html => { modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}<button class="link" id="mc">${t("close")}</button></div>`; modal.hidden = false; $("#mc").onclick = closeModal; };
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function nextSession(list) {   // soonest upcoming session across active classes
  const now = Date.now(); let best = null;
  for (const r of list) { const tz = r.c.tz || DEFAULT_TZ;
    for (const sess of sessionsOf(r.c)) { const d = instantFor(tz, sess.day, sess.start || "00:00");
      if (d && d.getTime() >= now - 3600e3 && (!best || d < best.d)) best = { d, s: sess, r }; } }
  return best;
}
/* ---------- Views ---------- */
function notifications(todayStr) {   // upcoming exams + homework due + (announcements are separate); reuse existing data
  const out = [];
  exams.filter(e => String(e.date) >= todayStr).forEach(e => {
    const r = rows.find(x => x.c.id === e.classId), kind = e.kind === "assignment" ? t("work") : t("exams");
    out.push({ when: String(e.date), html: li(`<div class="grow"><b>${esc(e.title)}</b><small>${esc(kind)} · ${esc(r ? cTitle(r.c) : "")} · ${fmt(e.date)} ${esc(e.time || "")}</small></div>`) });
  });
  hw.filter(h => String(h.dueDate) >= todayStr).forEach(h => {
    const r = rows.find(x => x.c.id === h.classId), sub = hwSubs.find(s => s.homeworkId === h.id), done = !!sub;
    out.push({ when: String(h.dueDate), html: li(`<div class="grow"><b>${esc(h.title)}</b><small>${t("homework")} · ${esc(r ? cTitle(r.c) : "")} · ${t("dueDate")} ${fmt(h.dueDate)}</small></div><span class="pill s-${done ? "active" : "pending"}">${done ? t("submitted") : t("notSubmitted")}</span>`) });
  });
  return out.sort((a, b) => a.when.localeCompare(b.when)).slice(0, 8).map(x => x.html);
}
const VIEW = {
  dashboard() {
    const active = rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed");
    const next = nextSession(active), live = ann.filter(a => annIsLive(a));
    const todayStr = new Date().toLocaleDateString("en-CA");
    const due = notifications(todayStr);
    const activeIds = new Set(active.map(r => r.c.id));
    const att = attStats(entries.filter(e => activeIds.has(e.classId)).map(e => e.status));
    const fee = active.reduce((a, r) => { const paid = Number(r.m.paidMMK || 0); a.paid += paid; a.due += Math.max(0, Number(r.c.priceMMK || 0) - paid); return a; }, { paid: 0, due: 0 });
    return `<div class="dash-board"><section class="ios-hero widget-hero"><p class="note">${t("hi")}, ${esc(me.name.split(" ")[0])}</p>
        <div class="ios-grid"><div class="ios-metric"><b>${active.length}</b><small>${t("enrolled")}</small></div>
        <div class="ios-metric"><b>${rows.filter(r => r.m.status === "completed").length}</b><small>${t("completed")}</small></div></div></section>
      <a class="widget widget-wide w-next" href="#schedule" aria-label="${esc(`${t("next")} — ${t("schedule")}`)}">
        <header class="widget-head"><h3 class="sec">${t("next")}</h3></header>
        ${next ? `<div class="w-next-body"><b>${esc(cTitle(next.r.c))}</b><span class="when">${esc(whenText(next.r.c, DAYS[lang], lang))}</span><small>${esc(next.r.c["venue_" + lang] || "")}</small></div>` : `<p class="note">${t("noClass")}</p>`}
      </a>
      <a class="widget w-att" href="#progress" aria-label="${esc(`${t("streak")} — ${t("progress")}`)}">
        <header class="widget-head"><h3 class="sec">${t("streak")}</h3></header>
        <div class="w-ring">${donut(att)}<div class="w-ring-copy">${att.total ? `<b>${att.total}</b><small>${t("sessions")}</small><small>${t("present")} ${att.present} · ${t("late")} ${att.late}</small>` : `<small>${t("noAtt")}</small>`}</div></div>
      </a>
      <a class="widget w-balance" href="#settings" aria-label="${esc(`${t("balance")} — ${t("settings")}`)}">
        <header class="widget-head"><h3 class="sec">${t("classFee")}</h3></header>
        <div class="w-metric"><b>${fee.due.toLocaleString()}</b><small>${t("balance")} · ${t("mmk")}</small></div>
        <p class="w-sub">${t("paid")}: ${fee.paid.toLocaleString()} ${t("mmk")}</p>
      </a>
      <a class="widget widget-wide w-deadlines" href="#schedule" aria-label="${esc(`${t("deadlines")} — ${t("schedule")}`)}">
        <header class="widget-head"><h3 class="sec">${t("deadlines")}</h3></header>
        ${group("", due, t("noDeadlines"))}
      </a>
      <a class="widget widget-wide w-ann" href="#announcements" aria-label="${esc(`${t("announcements")} — ${t("announcements")}`)}">
        <header class="widget-head"><h3 class="sec">${t("announcements")}</h3></header>
        ${group("", live.slice(0, 5).map(a => annItem(a, t, lang, annSeenAt, false)), t("annNone"))}
      </a></div>`;
  },
  classes() { return classPicker("classes"); },
  schedule() {
    const act = rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed").sort(byDay);
    const cls = act.map(r => r.c);
    const cal = weekCalendar(cls, exams, { lang, days: DAYS[lang], title: c => cTitle(c), joinLabel: t("joinClass"), gcalLabel: t("addGcal"), examLinkLabel: t("examLink"), noEvents: t("noClass"), prevLabel: t("prevWeek"), nextLabel: t("nextWeek"), todayLabel: t("today"), weekOffset: weekOff, view: calView });
    return `<div class="rowlinks" style="margin-bottom:10px"><button type="button" class="btn small ghost" id="icsBtn">${t("downloadIcs")}</button></div>` + cal;
  },
  progress() { return classPicker("progress"); },
  announcements() {
    const live = ann.filter(a => annIsLive(a));
    return group("", live.map(a => annItem(a, t, lang, annSeenAt, false)), t("annNone"));
  },
  messages() {
    const th = rows.filter(r => r.c.teacherId).map(r => {
      const list = msgs.filter(m => m.classId === r.c.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)), last = list[list.length - 1], n = unread(r.c.id, list, "student");
      return `<li class="item"><button type="button" class="go" data-thread="${r.c.id}"><span class="grow"><b>${esc(r.c.teacherName || t("teacher"))}</b><small>${esc(cTitle(r.c))}</small>${last ? `<small>${esc(last.text.slice(0, 60))}</small>` : ""}</span></button>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</li>`;
    });
    return `<button type="button" class="btn small ghost" data-msg-refresh="1" style="margin-bottom:10px">↻ ${t("refresh")}</button>${group(t("msgTeacher"), th, t("noThreads"))}${reportBlock(t, reports)}`;
  },
  profile() {
    const f = (n, v, tag = "input") => `<label><span>${t(n)}</span>${tag === "input" ? `<input name="${n}" value="${esc(v)}">` : `<textarea name="${n}" rows="3">${esc(v)}</textarea>`}</label>`;
    return `<ul class="group info"><li><span>${t("name")}</span><b>${esc(me.name)}</b></li><li><span>${t("id")}</span><b>${esc(me.loginId)}</b></li>${me.email ? `<li><span>${t("email")}</span><b>${esc(me.email)}</b></li>` : ""}</ul>
      <p class="sub">${t("mine")}</p>
      <form id="pf" class="group form" novalidate>${f("phone", me.phone)}${f("location", me.location)}${f("about", me.about, "area")}</form>
      <button class="btn wide" id="ps">${t("save")}</button>
      <p class="sub">${t("pw")}</p>
      <form id="pwf" class="group form" novalidate>
        <label><span>${t("cur")}</span><input name="cur" type="password" autocomplete="current-password"></label>
        <label><span>${t("nw")}</span><input name="nw" type="password" autocomplete="new-password"></label></form>
      <button class="btn ghost wide" id="pws">${t("change")}</button>
      <p class="sub">${t("classFee")}</p>
      <ul class="group">${(() => { let paid = 0, bal = 0; rows.forEach(r => { paid += Number(r.m.paidMMK || 0); bal += Math.max(0, Number(r.c.priceMMK || 0) - Number(r.m.paidMMK || 0)); });
        return li(`<div class="grow"><b>${t("paid")}</b></div><b>${paid.toLocaleString()} ${t("mmk")}</b>`) + li(`<div class="grow"><b>${t("balance")}</b></div><b>${bal.toLocaleString()} ${t("mmk")}</b>`); })()}</ul>
      <p class="note">${t("payAdmin")}</p>${reportBlock(t, reports)}`;
  },
  settings() { return VIEW.profile(); }
};

/* ---------- Class pickers and class detail (iOS-style: choose a class first) ---------- */
function gcalLink(c) {
  const s = sessionsOf(c).find(x => x.start);
  if (!s) return "";
  const url = gcalSessionUrl({ ...c, programName: cTitle(c) }, s, lang);
  return url ? `<a class="btn small ghost" href="${esc(url)}" target="_blank" rel="noopener">${t("addGcal")}</a>` : "";
}
function classPicker(base) {
  const item = r => {
    const st = statsFor(r.c.id), gp = gradePct(grades.filter(g => g.classId === r.c.id)), done = r.m.status === "completed";
    const sub = base === "progress" ? (gp !== null ? `${t("overall")}: ${gp}%` : t("noGrade")) : scheduleLine(r.c, DAYS[lang], lang);
    return li(`<button type="button" class="go" data-class="${esc(r.c.id)}" data-base="${base}"><span class="grow"><b>${esc(cTitle(r.c))}</b>
      <small>${esc(sub)}</small>${base === "classes" && st.pct !== null ? pctBar(st.pct) : ""}</span>
      ${done ? `<span class="pill s-enrolled">${t("completed")}</span>` : gp !== null && base === "classes" ? `<span class="pill">${gp}%</span>` : ""}</button>`);
  };
  const en = rows.filter(r => r.m.status !== "completed").sort(byDay), co = rows.filter(r => r.m.status === "completed");
  return helpRow() + `<h3 class="sec">${base === "progress" ? t("chooseClass") : t("enrolled")}</h3>` +
    group("", en.map(item), t("noClass")) + (co.length ? `<h3 class="sec">${t("completed")}</h3>` + group("", co.map(item), "") : "");
}
function classMaterials(c) { return materials.filter(m => m.classId === c.id); }
function classHomework(c) { return hw.filter(h => h.classId === c.id).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate))); }
function classExams(c) { return exams.filter(e => e.classId === c.id).sort((a, b) => String(a.date).localeCompare(String(b.date))); }
function classTasks(c) { return tasks.filter(t => t.classId === c.id); }
function classSubs(c) { return hwSubs.filter(s => s.classId === c.id); }
function classGrades(c) { return grades.filter(g => g.classId === c.id); }
function isTaskDone(c, kind, id) { return classTasks(c).some(x => x.taskKind === kind && x.taskId === id); }
function gradeFor(c, e) { const g = classGrades(c); return g.find(x => x.refId === e.id) || g.find(x => x.title === e.title && x.kind === (e.kind || "exam")); }
function hwStatus(sub) { return sub ? sub.status : "notSubmitted"; }
const hwStatusText = s => t(s === "notSubmitted" ? "notSubmitted" : s);

const CLASS_TABS = ["overview", "lessons", "work", "messages"];
const CLASS_BODY = {
  overview(c) {
    const r = rows.find(x => x.c.id === c.id) || { m: {} }, mats = classMaterials(c).filter(m => m.day === undefined || m.day === null || m.day < 0);
    const fee = Number(c.priceMMK || 0), paid = Number(r.m.paidMMK || 0), balance = Math.max(0, fee - paid), pct = fee ? Math.min(100, Math.round(paid / fee * 100)) : 100;
    const links = [c.telegramUrl ? linkBtn(c.telegramUrl, "✈️ " + t("tg"), "") : "", c.zoomUrl ? linkBtn(c.zoomUrl, "🎥 " + t("zoom"), "") : "", gcalLink(c)].filter(Boolean).join("");
    const info = courseInfo(c);
    const times = sessionsOf(c).map(x => yourTime(x, c)).join("");
    const venue = c["venue_" + lang];
    const teacher = c.teacherId ? `<button type="button" class="widget widget-wide class-teacher go" data-teacher="${esc(c.teacherId)}">
      <span class="class-avatar" aria-hidden="true">${esc(initialsOf(c.teacherName))}</span>
      <span class="grow"><small>${t("teacher")}</small><b>${esc(c.teacherName || t("teacher"))}</b><small>${t("teacherProfile")}</small></span></button>` : "";
    return `<section class="ios-hero class-hero">
        <p class="note">${t("schedule")}</p>
        <b class="class-when">${esc(whenText(c, DAYS[lang], lang) || "—")}</b>
        <small class="class-tz">${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>
        ${times ? `<div class="class-yourtimes"><span>${t("yourTime")}</span><span class="class-ytimes">${times}</span></div>` : ""}
      </section>
      <div class="dash-board class-board">
        ${venue ? `<section class="widget"><header class="widget-head"><h3 class="sec">${t("place")}</h3></header><div class="w-metric"><b>${esc(venue)}</b></div></section>` : ""}
        ${info ? `<section class="widget"><header class="widget-head"><h3 class="sec">${t("duration")}</h3></header><p class="w-sub">${durationText(c, lang).split(" · ").map(esc).join("<br>")}</p></section>` : ""}
        <section class="widget widget-wide" aria-label="${esc(t("classFee"))}">
          <header class="widget-head"><h3 class="sec">${t("classFee")}</h3></header>
          <div class="class-pay-grid">
            <div><small>${t("classFee")}</small><b>${fee ? fee.toLocaleString() : t("free")}</b></div>
            <div><small>${t("paid")}</small><b>${paid.toLocaleString()}</b></div>
            <div><small>${t("balance")}</small><b>${balance.toLocaleString()}</b></div>
          </div>
          ${fee ? pctBar(pct) + `<p class="w-sub">${t("mmk")}</p>` : ""}
        </section>
        ${teacher}
      </div>
      ${links ? `<p class="sub">${t("linksTitle")}</p><div class="class-links">${links}</div>` : ""}
      ${mats.length ? `<p class="sub">${t("classResources")}</p><ul class="group">${mats.map(m => li(`<div class="grow"><b>${esc(m.title)}</b></div>${linkBtn(m.url, t("open"))}`)).join("")}</ul>` : ""}`;
  },
  lessons(c) {
    const list = classMaterials(c);
    if (!list.length) return `<ul class="group">${li(`<div>${t("noLessons")}</div>`)}</ul>`;
    const groups = {};
    list.forEach(m => { const key = (m.day === undefined || m.day === null || m.day < 0) ? "class" : String(m.day) + "|" + (m.start || ""); (groups[key] = groups[key] || []).push(m); });
    return Object.entries(groups).sort((a, b) => a[0] === "class" ? -1 : b[0] === "class" ? 1 : a[0].localeCompare(b[0])).map(([key, items]) => {
      const [day, start] = key.split("|");
      const head = key === "class" ? t("classResources") : `${DAYS[lang][Number(day)]}${start ? " · " + fmt12(start) : ""}`;
      return `<p class="sub">${esc(head)}</p><ul class="group">${items.map(m => {
        const cs = (clsComments[c.id] || []).filter(x => x.materialId === m.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt));
        return li(`<div class="grow"><b>${esc(m.title)}</b>${m.kind === "video" ? `<div style="margin-top:8px">${videoBlock(m.url, "▶ " + t("watch"))}</div>` : `<div class="rowlinks" style="margin-top:6px">${linkBtn(m.url, t("open"))}</div>`}
          <details class="cmt"><summary>${t("comments")} (${cs.length})</summary>
            <ul class="cmt-list">${cs.map(x => `<li><b>${esc(x.studentName || "")}</b><span>${esc(x.text)}</span>${x.studentId === me.id ? `<button class="link" data-delc="${x.id}">${t("del")}</button>` : ""}</li>`).join("") || `<li class="note">${t("noComments")}</li>`}</ul>
            <form class="group form" data-comment="${m.id}" novalidate><label><span>${t("comment")}</span><input name="text" maxlength="1000"></label></form>
            <button class="btn small" type="button" data-addc="${m.id}">${t("addComment")}</button></details></div>`);
      }).join("")}</ul>`;
    }).join("");
  },
  work(c) {
    const hwList = classHomework(c), subs = classSubs(c), exList = classExams(c);
    const hwHtml = hwList.map(h => {
      const sub = subs.find(s => s.homeworkId === h.id), st = hwStatus(sub), link = safeUrl(h.link);
      return `<details class="hw-item"><summary><span class="hw-title">${esc(h.title)}</span><span class="hw-meta">${t("dueDate")} ${esc(fmt(h.dueDate))} · ${esc(hwStatusText(st))}</span></summary>
        <div class="hw-body"><p class="hw-copy">${esc(h.instructions || "")}</p>${link ? `<div class="rowlinks">${linkBtn(h.link, t("open"))}</div>` : ""}
        <form class="group form" data-submit-hw="${h.id}" style="margin-top:10px" novalidate>
          <label><span>${t("submitWork")}</span><textarea name="response" rows="3" maxlength="3000">${esc(sub ? sub.response : "")}</textarea></label>
          <label><span>${t("workLink")}</span><input name="url" maxlength="500" inputmode="url" autocapitalize="none" placeholder="https://" value="${esc(sub ? sub.url : "")}"></label></form>
        <div class="rowlinks"><button class="btn small" type="button" data-hw-send="${h.id}">${t(sub ? "resubmit" : "submit")}</button></div>
        ${sub && sub.feedback ? `<p class="note">${t("feedback")}: ${esc(sub.feedback)}</p>` : ""}${sub && sub.score !== null && sub.score !== undefined ? `<p class="note">${t("score")}: ${esc(sub.score)} / 100</p>` : ""}</div></details>`;
    }).join("");
    const exHtml = exList.map(e => {
      const kind = e.kind || "exam", g = gradeFor(c, e), done = isTaskDone(c, kind, e.id);
      return `<li class="item"><div class="grow"><b>${esc(e.title)}</b><small>${esc(t(kind === "assignment" ? "work" : "exams"))} · ${fmt(e.date)} ${esc(e.time || "")}${e.venue ? " · " + esc(e.venue) : ""}</small>
        ${e.instructions ? `<small>${esc(e.instructions)}</small>` : ""}
        ${safeUrl(e.link) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(e.link, "🔗 " + t("open"))}${done ? "" : `<button class="btn small ghost" type="button" data-task="${kind}|${e.id}">${t("markDone")}</button>`}</div>` : ""}
        ${done ? `<span class="pill s-active">✓ ${t("done")}</span>` : ""}${g ? `<span class="pill">${esc(g.score)} / ${esc(g.max)} · ${pctOf(g)}%</span>` : ""}</div></li>`;
    }).join("");
    return `<p class="sub">${t("homework")}</p>${hwHtml ? `<div>${hwHtml}</div>` : `<ul class="group">${li(`<div>${t("noWork")}</div>`)}</ul>`}
      <p class="sub">${t("work")}</p><ul class="group">${exHtml || li(`<div>${t("noWork")}</div>`)}</ul>`;
  },
  messages(c) {
    const list = msgs.filter(m => m.classId === c.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)), n = unread(c.id, list, "student"), last = list[list.length - 1];
    return `<button type="button" class="btn small ghost" data-msg-refresh="${c.id}" style="margin-bottom:10px">↻ ${t("refresh")}</button>
      <ul class="group"><li class="item"><button type="button" class="go" data-thread="${c.id}"><span class="grow"><b>${esc(c.teacherName || t("teacher"))}</b>
      <small>${esc(last ? last.text.slice(0, 70) : t("noMsgs"))}</small></span>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</button></li></ul>${reportBlock(t, reports)}`;
  }
};
const CLASS_BIND = {
  overview() {},
  lessons(c) {
    $$("[data-addc]").forEach(b => b.onclick = async () => {
      const id = b.dataset.addc, form = b.closest("details").querySelector(`[data-comment="${id}"]`);
      const text = form.elements.text.value.trim(); if (!text) return;
      b.disabled = true;
      try {
        const d = { classId: c.id, materialId: id, studentId: me.id, studentName: me.name, text, createdAt: FV.serverTimestamp() };
        const ref = await db.collection("materialComments").add(d);
        (clsComments[c.id] = clsComments[c.id] || []).push({ ...d, id: ref.id, createdAt: { ms: Date.now() } });
        toast(t("saved")); window.Sound && window.Sound.success(); render();
      } catch (e) { console.error(e); toast(t("fail")); window.Sound && window.Sound.error(); b.disabled = false; }
    });
    $$("[data-delc]").forEach(b => b.onclick = async () => {
      if (!await confirmSheet(t("confirmDel"))) return;
      try { await db.collection("materialComments").doc(b.dataset.delc).delete(); clsComments[c.id] = (clsComments[c.id] || []).filter(x => x.id !== b.dataset.delc); window.Sound && window.Sound.success(); render(); }
      catch (e) { console.error(e); toast(t("fail")); window.Sound && window.Sound.error(); }
    });
  },
  work(c) {
    $$("[data-hw-send]").forEach(b => b.onclick = async () => {
      const id = b.dataset.hwSend, h = hw.find(x => x.id === id), form = b.closest(".hw-body").querySelector(`[data-submit-hw="${id}"]`);
      if (!h || !form) return;
      const response = form.elements.response.value.trim(), urlText = form.elements.url.value.trim();
      if (!response && !urlText) return toast(t("setupNeed"));
      const url = urlText ? safeUrl(urlText) : "";
      if (urlText && !url) return toast(t("badUrl"));
      b.disabled = true;
      try {
        const data = { homeworkId: id, classId: h.classId, studentId: me.id, studentName: me.name, response, url, urls: url ? [url] : [], status: "submitted", submittedAt: FV.serverTimestamp() };
        await db.collection("homeworkSubmissions").doc(id + "_" + me.id).set(data, { merge: true });
        const prior = hwSubs.find(s => s.homeworkId === id); if (prior) Object.assign(prior, data); else hwSubs.push({ ...data, id: id + "_" + me.id, submittedAt: { ms: Date.now() } });
        toast(t("saved")); window.Sound && window.Sound.success(); render();
      } catch (e) { console.error(e); toast(t("fail")); window.Sound && window.Sound.error(); b.disabled = false; }
    });
    $$("[data-task]").forEach(b => b.onclick = async () => {
      const [kind, id] = b.dataset.task.split("|"); b.disabled = true;
      try {
        await db.collection("taskCompletions").doc(`${kind}_${id}_${me.id}`).set({ classId: c.id, taskId: id, taskKind: kind, studentId: me.id, status: "done", updatedAt: FV.serverTimestamp() });
        tasks.push({ id: `${kind}_${id}_${me.id}`, classId: c.id, taskId: id, taskKind: kind, studentId: me.id, status: "done" });
        toast(t("taskDone")); window.Sound && window.Sound.success(); render();
      } catch (e) { console.error(e); toast(t("fail")); window.Sound && window.Sound.error(); b.disabled = false; }
    });
  },
  messages(c) {
    const rb = $("[data-msg-refresh]");
    if (rb) rb.onclick = async () => { rb.disabled = true; await refreshMessages(); render(); };
    bindReportBlock(db, me, t, reports, render, toast);
  }
};

async function ensureComments(cid) {
  if (!cid || clsComments[cid]) return;
  const q = await safe(db.collection("materialComments").where("classId", "==", cid).get());
  clsComments[cid] = docs(q);
}
async function renderClass(c, tab) {
  const view = $("#view"), title = cTitle(c); view.setAttribute("aria-busy", "true");
  try {
    await ensureComments(c.id);
    $("#title").textContent = title;
    view.innerHTML = `<a class="back" href="#classes">‹ ${t("classes")}</a>
      <div class="seg full">${CLASS_TABS.map(s => `<button type="button" data-sub="${s}" aria-pressed="${s === tab}">${t(s)}</button>`).join("")}</div>${CLASS_BODY[tab](c)}`;
    $$("[data-sub]").forEach(b => b.onclick = () => location.hash = `#classes/${c.id}/${b.dataset.sub}`);
    CLASS_BIND[tab](c);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<a class="back" href="#classes">‹ ${t("classes")}</a><ul class="group"><li class="empty"><div>${esc(t("loadFail"))}</div></li></ul>`;
  } finally { view.setAttribute("aria-busy", "false"); }
}
function renderProgress(c) {
  const view = $("#view"); view.setAttribute("aria-busy", "true");
  try {
    const r = rows.find(x => x.c.id === c.id) || { m: {} }, st = statsFor(c.id), g = classGrades(c), gp = gradePct(g), rv = reviews.some(x => x.classId === c.id);
    const hist = entries.filter(e => e.classId === c.id).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 30).map(e =>
      li(`<div class="grow"><b>${fmt(e.date)}</b></div><span class="pill att-s-${esc(e.status)}">${esc(t(e.status))}</span>`));
    const gHtml = g.length ? [li(`<div class="grow"><b>${t("overall")}</b>${pctBar(gp)}</div><b>${gp}%</b>`), ...g.map(x => li(`<div class="grow"><b>${esc(x.title)}</b>${x.comment ? `<small>${esc(x.comment)}</small>` : ""}</div><b>${esc(x.score)} / ${esc(x.max)}</b><span class="pill">${pctOf(x)}%</span>`))] : [];
    const done = r.m.status === "completed";
    $("#title").textContent = cTitle(c);
    view.innerHTML = `<a class="back" href="#progress">‹ ${t("progress")}</a>
      <div class="group att-sum">${donut(st)}<div class="grow"><b>${esc(cTitle(c))}</b>${pctBar(st.pct)}
        ${st.total ? `<small>${t("present")} ${st.present} · ${t("late")} ${st.late} · ${t("absent")} ${st.absent} · ${t("excused")} ${st.excused}</small>` : `<small>${t("noAtt")}</small>`}</div></div>
      <p class="sub">${t("history")}</p>${group("", hist, t("noAtt"))}
      <h3 class="sec">${t("scores")}</h3>${group("", gHtml, t("noGrade"))}
      <h3 class="sec">${t("homework")}</h3>${group("", classSubs(c).filter(s => s.score !== null && s.score !== undefined).map(s => li(`<div class="grow"><b>${esc((hw.find(x => x.id === s.homeworkId) || {}).title || t("homework"))}</b>${s.feedback ? `<small>${esc(s.feedback)}</small>` : ""}</div><b>${esc(s.score)} / 100</b><span class="pill">${esc(s.score)}%</span>`)), t("noGrade"))}
      <h3 class="sec">${t("certs")}</h3><ul class="group">${done ? li(`<div class="grow"><b>${esc(cTitle(c))}</b><small>${fmt(r.m.completedAt)}</small>${rv ? "" : `<small>${t("reviewNeed")}</small>`}</div>
        ${rv ? `<button class="btn small" data-cert="${r.m.id}">${t("view")}</button>` : `<button class="btn small" data-review="${c.id}">${t("reviewBtn")}</button>`}`) : `<li class="empty"><div>${t("noCert")}</div></li>`}</ul>`;
  } catch (e) {
    console.error(e); view.innerHTML = `<a class="back" href="#progress">‹ ${t("progress")}</a><ul class="group"><li class="empty"><div>${esc(t("loadFail"))}</div></li></ul>`;
  } finally { view.setAttribute("aria-busy", "false"); }
}

function render() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  if (!me) { if (accountErrorShown) showAccountError(); return; }
  if (!setupSkipped && missingProfile().length) { renderSetup(); return; }
  const tabs = $(".tabs"); if (tabs) tabs.hidden = false;
  if (!ready) return;
  const raw = (location.hash || "#dashboard").slice(1);
  const parts = raw.split("/");
  let v = parts[0] === "today" ? "dashboard" : parts[0] === "profile" ? "settings" : parts[0];
  const id = parts[1], tab = parts[2];
  if (v === "classes" && id) {
    const r = rows.find(x => x.c.id === id);
    if (r) { $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#classes")); return renderClass(r.c, CLASS_TABS.includes(tab) ? tab : "overview"); }
  }
  if (v === "progress" && id) {
    const r = rows.find(x => x.c.id === id);
    if (r) { $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#progress")); return renderProgress(r.c); }
  }
  const view = VIEW[v] ? v : "dashboard";
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#" + view));
  $("#title").textContent = (view === "dashboard" || view === "classes") ? `${t("hi")}, ${me.name.split(" ")[0]}` : t(view);
  const el = $("#view"); el.setAttribute("aria-busy", "true"); el.innerHTML = VIEW[view](); el.setAttribute("aria-busy", "false");
  if (view === "announcements") annMarkSeen(me.id, ann.filter(a => annIsLive(a)));
  if (view === "profile" || view === "settings") bindProfile();
  if (view === "messages") {
    const rb = $("[data-msg-refresh]");
    if (rb) rb.onclick = async () => { rb.disabled = true; await refreshMessages(); render(); };
    bindReportBlock(db, me, t, reports, render, toast);
  }
  if (view === "schedule") {
    const ib = $("#icsBtn");
    if (ib) ib.onclick = () => downloadText("clc-timetable.ics", timetableICS());
    $$("[data-week]").forEach(b => b.onclick = () => { const n = Number(b.dataset.week); weekOff = n === 0 ? 0 : weekOff + n; render(); });
    $$("[data-cal-view]").forEach(b => b.onclick = () => { calView = b.dataset.calView; render(); });
  }
}
function timetableICS() {
  const events = [];
  rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed").forEach(r => {
    sessionsOf(r.c).forEach(s => {
      if (!s.start) return;
      const start = instantFor(r.c.tz || DEFAULT_TZ, s.day, s.start); if (!start) return;
      const [h1, m1] = String(s.start).split(":").map(Number), [h2, m2] = String(s.end || s.start).split(":").map(Number);
      let dur = (h2 * 60 + m2) - (h1 * 60 + m1); if (!(dur > 0)) dur = 60;
      const end = new Date(start.getTime() + dur * 60000);
      events.push(icsEvent({ uid: "clc-" + r.c.id + "-" + s.day + "-" + s.start + "@circlelearningcentre", title: cTitle(r.c) + " · CLC", description: "Circle Learning Centre", location: r.c["venue_" + lang] || "", start, end }));
    });
  });
  return icsCalendar(events);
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
    <div class="cd-head"><img src="logo.png" alt="" width="60" height="60" decoding="async" onerror="this.remove()"><div><b>CIRCLE LEARNING CENTRE</b><span>Myanmar · Est. 2021</span></div></div>
    <h1>Certificate of Completion</h1><p class="cd-my" lang="my">${esc(T.my.cert)}</p>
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
let _qrLoading = null;
function loadQR() {   // dynamic-import the QRCode UMD on demand (not a blocking CDN <script>)
  if (window.QRCode) return Promise.resolve();
  if (!_qrLoading) _qrLoading = import("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js").then(() => {}, () => { _qrLoading = null; });
  return _qrLoading;
}
async function drawCertQr(root, m) {
  const box = root && root.querySelector(".cd-qr"); if (!box || !(m.certNo || m.certificateId)) return;
  await loadQR(); if (!window.QRCode) return;
  box.innerHTML = "";
  new window.QRCode(box, { text: certVerifyUrl(m), width: 132, height: 132, colorDark: "#0F1B2D", colorLight: "#FFFFFF", correctLevel: window.QRCode.CorrectLevel.M });
}
const fitCert = () => { const w = $(".cd-wrap"), s = $(".cd-scale"); if (w && s) { const k = w.clientWidth / 1122; s.style.transform = `scale(${k})`; w.style.height = `${793 * k}px`; } };
addEventListener("resize", fitCert);
/* ---------- Clicks: teacher profile, message thread, certificate ---------- */
$("#view").addEventListener("click", e => {
  const tb = e.target.closest("[data-teacher]"), th = e.target.closest("[data-thread]"), cb = e.target.closest("[data-cert]"), hb = e.target.closest("[data-help]"), rb = e.target.closest("[data-review]"), cb2 = e.target.closest("[data-class]");
  if (cb2) { e.preventDefault(); const base = cb2.dataset.base || "classes"; location.hash = base === "progress" ? `#progress/${cb2.dataset.class}` : `#classes/${cb2.dataset.class}/overview`; return; }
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
    let _pdfLoading = null;
    const loadPDF = () => {   // dynamic-import html2pdf UMD on demand (not a blocking CDN <script>)
      if (window.html2pdf) return Promise.resolve();
      if (!_pdfLoading) _pdfLoading = import("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js").then(() => {}, () => { _pdfLoading = null; });
      return _pdfLoading;
    };
    $("#prt").onclick = async () => {
      await loadPDF(); if (!window.html2pdf) return print();
      window.html2pdf().set({ margin: 0, filename: (r.m.certNo || "CLC-certificate") + ".pdf", image: { type: "jpeg", quality: .98 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "a4", orientation: "landscape" }, pagebreak: { mode: "avoid-all" } }).from($(".certdoc")).save().then(() => {}, e => { console.error(e); toast(t("fail")); });
    };
  }
});

/* ---------- Profile ---------- */
function bindProfile() {
  $("#ps").onclick = async () => {
    const f = $("#pf").elements, d = { phone: f.phone.value.trim(), location: f.location.value.trim(), about: f.about.value.trim() };
    if (!d.phone || !d.location) return toast(t("setupNeed"));
    try {
      await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() });
      await db.collection("studentProfiles").doc(me.id).set({ name: me.name, ...d, updatedAt: FV.serverTimestamp() });
      Object.assign(me, d); toast(t("saved"));
    } catch (e) { console.error(e); toast(t("fail")); }
  };
  $("#pws").onclick = async () => {
    const f = $("#pwf").elements, u = auth.currentUser;
    if (f.nw.value.length < 6) return toast(t("pwBad"));
    try {
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, f.cur.value));
      await u.updatePassword(f.nw.value); $("#pwf").reset(); toast(t("pwOk"));
    } catch (e) { console.error(e); toast(t("pwBad")); }
  };
  bindReportBlock(db, me, t, reports, render, toast);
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
    if (!rating || text.length < 10) return toast(t("reviewShort"));
    const d = { classId: cid, programId: r.c.programId || "", studentId: me.id, studentName: me.name, rating, text, allowPublic: $("#rvp").checked, status: "pending", createdAt: FV.serverTimestamp() };
    try { await db.collection("reviews").doc(`${cid}_${me.id}`).set(d); reviews.push({ ...d, createdAt: { ms: Date.now() } }); closeModal(); toast(t("reviewThanks")); render(); }
    catch (e) { console.error(e); toast(t("fail")); }
  };
}

/* ---------- Light press ripple: one delegated pointerdown handler ---------- */
const rippleTarget = ".btn,.go,.tabs a,.seg button";
document.addEventListener("pointerdown", e => {
  if ((e.pointerType === "mouse" && e.button !== 0) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = e.target.closest(rippleTarget);
  if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
  const box = el.getBoundingClientRect();
  const size = Math.max(box.width, box.height) * 2;
  const wave = document.createElement("span");
  wave.className = "ripple";
  wave.setAttribute("aria-hidden", "true");
  wave.style.width = wave.style.height = `${size}px`;
  wave.style.left = `${e.clientX - box.left - size / 2}px`;
  wave.style.top = `${e.clientY - box.top - size / 2}px`;
  el.appendChild(wave);
  wave.addEventListener("animationend", () => wave.remove(), { once: true });
  setTimeout(() => wave.remove(), 700);   // safety net if the animation never ends (hidden tab, motion switched off mid-press)
}, { passive: true });
