/* CLC teacher portal – Step 5.
   A teacher sees only the classes assigned to them: attendance, grades, exams and class time.
   The real protection is in firestore.rules. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(), db = firebase.firestore(), FV = firebase.firestore.FieldValue;
let lang = store.get("clc_lang") || "en", me = null, ready = false, programs = [], classes = [], members = [], cache = {}, cur = {}, rt = 0, msgs = [], reports = [], tp = {}, guides = {}, ann = [], annSeenAt = 0, sprof = [], hwSubsAll = [], attDocs = [], examDocs = [], weekOff = 0, calView = "week";

const DAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  my: ["တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ", "တနင်္ဂနွေ"]
};
const T = {
  en: { skip: "Skip to main content", dashboard: "Dashboard", classes: "Classes", schedule: "Schedule", progress: "Progress", settings: "Settings", profile: "Profile", site: "Site", logout: "Log out", hi: "Hello", noClass: "No classes assigned to you yet.", students: "students",
    next: "Next class", balance: "Balance", classFee: "Class fees", mmk: "MMK", deadlines: "Deadlines", noDeadlines: "No upcoming exams or assignments.", noAtt: "No attendance recorded yet.",
    att: "Attendance", grades: "Grades", exams: "Exams", homework: "Homework", info: "Class", date: "Date", present: "Present", late: "Late", absent: "Absent", excused: "Excused",
    markAll: "Mark all present", saveAtt: "Save attendance", savedAtt: "Attendance saved", noMarks: "Mark at least one student first.", noStudents: "No students in this class yet.",
    student: "Student", title: "Title", score: "Score", outOf: "Out of", comment: "Comment", addGrade: "Add grade", noGrades: "No grades yet.", badScore: "Enter a title and a score between 0 and the maximum.",
    addExam: "Add exam", place: "Place", time: "Time", noExams: "No exams yet.", needExam: "An exam needs a title and a date.", day: "Day", placeEn: "Place (English)", placeMy: "Place (မြန်မာ)",
    saveTime: "Save time change", timeSaved: "Class time updated", rate: "Attendance", program: "Program", status: "Status", active: "Active", completed: "Completed",
    changeTime: "Change class time", roster: "Students", del: "Delete", confirmDel: "Delete this entry?", fail: "Something went wrong. Try again.", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", needTime: "Please enter the class time.",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed", pwBad: "Current password is wrong, or the new one is too short (minimum 6).", payAdmin: "Payments are recorded by the CLC admin." },
  my: { skip: "အဓိကအကြောင်းအရာသို့ ကျော်သွားရန်", dashboard: "ဒက်ရှ်ဘုတ်", classes: "အတန်းများ", schedule: "အချိန်ဇယား", progress: "တိုးတက်မှု", settings: "ဆက်တင်", profile: "ကိုယ်ရေး", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်", hi: "မင်္ဂလာပါ", noClass: "သင့်ထံ အတန်း မပေးရသေးပါ။", students: "ဦး",
    next: "နောက် အတန်း", balance: "ကျန်ရှိ", classFee: "အတန်း ကြေး", mmk: "ကျပ်", deadlines: "သတ်မှတ်ရက်များ", noDeadlines: "လာမည့် စာမေးပွဲ/အလုပ် မရှိပါ။", noAtt: "တက်ရောက်မှု မှတ်တမ်း မရှိသေးပါ။",
    att: "တက်ရောက်မှု", grades: "အမှတ်", exams: "စာမေးပွဲ", homework: "အိမ်စာ", info: "အတန်း", date: "ရက်စွဲ", present: "တက်ရောက်", late: "နောက်ကျ", absent: "ပျက်ကွက်", excused: "ခွင့်ယူ",
    markAll: "အားလုံး တက်ရောက်", saveAtt: "တက်ရောက်မှု သိမ်းမည်", savedAtt: "တက်ရောက်မှု သိမ်းပြီးပါပြီ", noMarks: "ကျောင်းသား တစ်ဦးအနည်းဆုံး မှတ်ပါ။", noStudents: "ဤအတန်းတွင် ကျောင်းသား မရှိသေးပါ။",
    student: "ကျောင်းသား", title: "ခေါင်းစဉ်", score: "ရမှတ်", outOf: "အမြင့်ဆုံး", comment: "မှတ်ချက်", addGrade: "အမှတ် ထည့်မည်", noGrades: "အမှတ် မရှိသေးပါ။", badScore: "ခေါင်းစဉ်ထည့်ပြီး ရမှတ်ကို ၀ နှင့် အမြင့်ဆုံးကြား ထည့်ပါ။",
    addExam: "စာမေးပွဲ ထည့်မည်", place: "နေရာ", time: "အချိန်", noExams: "စာမေးပွဲ မရှိသေးပါ။", needExam: "စာမေးပွဲတွင် ခေါင်းစဉ်နှင့် ရက်စွဲ လိုအပ်ပါသည်။", day: "နေ့", placeEn: "နေရာ (English)", placeMy: "နေရာ (မြန်မာ)",
    saveTime: "အချိန်ပြောင်းမှု သိမ်းမည်", timeSaved: "အတန်းအချိန် ပြောင်းပြီးပါပြီ", rate: "တက်ရောက်မှု", program: "သင်တန်း", status: "အခြေအနေ", active: "ဖွင့်ထား", completed: "ပြီးဆုံး",
    changeTime: "အတန်းအချိန် ပြောင်းရန်", roster: "ကျောင်းသားများ", del: "ဖျက်မည်", confirmDel: "ဤအချက်အလက်ကို ဖျက်မလား?", fail: "တစ်ခုခု မှားသွားပါသည်။ ပြန်ကြိုးစားပါ။", loadFail: "အချက်အလက် အချို့ ဖတ်မရပါ။",
    inactive: "သင့်အကောင့်ကို ရပ်ဆိုင်းထားပါသည်။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။", needTime: "အတန်းအချိန် ထည့်ပါ။",
    name: "အမည်", id: "ID", email: "အီးမေးလ်", phone: "ဖုန်း", location: "နေရပ်", about: "ကိုယ်ပိုင်အကြောင်း", mine: "ကျွန်ုပ်၏ အချက်အလက်", save: "သိမ်းမည်", saved: "သိမ်းပြီးပါပြီ",
    pw: "စကားဝှက် ပြောင်းရန်", cur: "လက်ရှိ စကားဝှက်", nw: "စကားဝှက်အသစ်", change: "စကားဝှက် ပြောင်းမည်", pwOk: "စကားဝှက် ပြောင်းပြီးပါပြီ", pwBad: "လက်ရှိ စကားဝှက် မှားနေပါသည် သို့မဟုတ် အသစ်သည် တိုလွန်းသည် (အနည်းဆုံး ၆ လုံး)။", payAdmin: "ငွေပေးချေမှုများကို CLC အက်ဒမင်က မှတ်တမ်းတင်ပါသည်။" }
};
Object.assign(T.en, COMMON_T.en, {
  messages: "Messages", mat: "Materials", introVideo: "Intro video link", badUrl: "Links must start with https://", matTitle: "Title", matUrl: "Link", addMat: "Add material", noMat: "No materials yet.",
  matHelp: "Paste a link to a file or folder (Google Drive, Telegram, Dropbox, YouTube…). Students in this class can open it.", linkLbl: "Link", linksTitle: "Class links", tgUrl: "Telegram group link", zoomUrl: "Zoom link",
  levelLbl: "Level", noLevel: "— not set —", newMsgs: "new", noStudentsMsg: "No students to message yet.", teachProfile: "Teaching profile (shown to your students)",
  introHelp: "A short intro video (about 50 seconds). Upload it to YouTube (unlisted), Facebook or Telegram and paste the link here.", msgStudents: "Message a student", openLink: "Open" });
Object.assign(T.my, COMMON_T.my, {
  messages: "မက်ဆေ့ချ်", mat: "ဖိုင်များ", introVideo: "မိတ်ဆက်ဗီဒီယို လင့်ခ်", badUrl: "လင့်ခ်သည် https:// ဖြင့် စရပါမည်။", matTitle: "ခေါင်းစဉ်", matUrl: "လင့်ခ်", addMat: "ဖိုင် ထည့်မည်", noMat: "ဖိုင် မရှိသေးပါ။",
  matHelp: "ဖိုင် သို့မဟုတ် ဖိုလ်ဒါ လင့်ခ်ကို ထည့်ပါ (Google Drive, Telegram, Dropbox, YouTube…)။ ဤအတန်းမှ ကျောင်းသားများ ဖွင့်ကြည့်နိုင်ပါသည်။", linkLbl: "လင့်ခ်", linksTitle: "အတန်း လင့်ခ်များ", tgUrl: "Telegram အဖွဲ့ လင့်ခ်", zoomUrl: "Zoom လင့်ခ်",
  levelLbl: "အဆင့်", noLevel: "— မသတ်မှတ်ရသေး —", newMsgs: "အသစ်", noStudentsMsg: "မက်ဆေ့ချ်ပို့ရန် ကျောင်းသား မရှိသေးပါ။", teachProfile: "သင်ကြားရေး ပရိုဖိုင် (ကျောင်းသားများ မြင်ရမည်)",
  introHelp: "မိတ်ဆက်ဗီဒီယို တိုတို (စက္ကန့် ၅၀ ခန့်)။ YouTube (unlisted)၊ Facebook သို့မဟုတ် Telegram သို့ တင်ပြီး လင့်ခ်ကို ဤနေရာတွင် ထည့်ပါ။", msgStudents: "ကျောင်းသားထံ မက်ဆေ့ချ်ပို့ရန်", openLink: "ဖွင့်မည်" });
const t = k => { if (T[lang][k] === undefined) { console.warn("i18n: missing key", k); return k; } return T[lang][k]; };

/* ---------- Theme, language, toast ---------- */
function setTheme(x) { document.documentElement.dataset.theme = x; $('meta[name="theme-color"]').content = x === "dark" ? "#000000" : "#F2F2F7"; }
setTheme(store.get("clc_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => { const x = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; setTheme(x); store.set("clc_theme", x); };
$$("[data-lang]").forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set("clc_lang", lang); render(); });
$("#logout").onclick = () => auth.signOut();
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.hidden = false; clearTimeout(toast.id); toast.id = setTimeout(() => el.hidden = true, 3500); }

/* ---------- Load ---------- */
auth.onAuthStateChanged(async u => {
  const loginUrl = "index.html?login=1&next=teacher.html";
  if (!u) { location.replace(loginUrl); return; }
  try { const d = await db.collection("users").doc(u.uid).get(); me = d.exists ? { id: u.uid, ...d.data() } : null; } catch (e) { console.error(e); }
  if (!me || me.role !== "teacher") { location.replace(u.email === ADMIN_EMAIL ? "admin.html" : me && me.role === "student" ? "student.html" : loginUrl); return; }
  document.body.hidden = false; render();
  if (me.status === "inactive") { $("#view").innerHTML = `<ul class="group"><li class="empty"><div>${t("inactive")}</div></li></ul>`; return; }
  if (missingProfile().length) return;   // profile setup is showing
  await load(); ready = true; render();
});

const REQUIRED_FIELDS = ["phone", "location", "about"];
function missingProfile() { return REQUIRED_FIELDS.filter(k => !String(me[k] || "").trim()); }

function setupHtml() {
  const f = (n, tag = "input", ac = "") => {
    const need = REQUIRED_FIELDS.includes(n);
    return `<label><span>${t(n)}${need ? ` <b class="req" aria-hidden="true">*</b>` : ""}</span>${tag === "input"
      ? `<input name="${n}" value="${esc(me[n])}" ${need ? 'required aria-required="true"' : ""} autocomplete="${ac}">`
      : `<textarea name="${n}" rows="4">${esc(me[n])}</textarea>`}</label>`;
  };
  return `<section class="setup-card"><p class="setup-kicker">CLC</p><h2>${t("setupTitle")}</h2><p class="note">${t("setupHelp")}</p>
    <form id="setupForm" class="group form" novalidate>${f("phone", "input", "tel")}${f("location", "input", "address-level2")}${f("about", "area")}</form>
    <p class="note err" id="setupErr" hidden role="alert"></p>
    <button class="btn wide" id="setupSave">${t("setupSave")}</button></section>`;
}
function renderSetup() {
  const tabs = $(".tabs"); if (tabs) tabs.hidden = true;
  $("#title").textContent = t("setupTitle");
  $("#view").innerHTML = setupHtml();
  $("#setupSave").onclick = async () => {
    const f = $("#setupForm").elements, d = { phone: f.phone.value.trim(), location: f.location.value.trim(), about: f.about.value.trim() };
    const err = $("#setupErr");
    if (!d.phone || !d.location || !d.about) { err.textContent = t("setupNeed"); err.hidden = false; (d.phone ? d.location ? f.about : f.location : f.phone).focus(); return; }
    err.hidden = true;
    const b = $("#setupSave"); b.disabled = true;
    try {
      await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() });
      try { await db.collection("teacherProfiles").doc(me.id).set({ name: me.name, about: d.about, introVideo: safeUrl(tp.introVideo) || "", updatedAt: FV.serverTimestamp() }); }
      catch (e) { console.warn("teacherProfiles write skipped:", e.code); }
      Object.assign(me, d); toast(t("setupDone")); ready = false;
      await load(); ready = true; render();
    } catch (e) { console.error(e); err.textContent = t("fail"); err.hidden = false; b.disabled = false; }
  };
}

const docs = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
async function load() {
  try {
    const [pr, cs] = await Promise.all([db.collection("programs").get(), db.collection("classes").where("teacherId", "==", me.id).get()]);
    programs = docs(pr); classes = docs(cs);
    const ms = await Promise.all(classes.map(c => db.collection("memberships").where("classId", "==", c.id).get()));
    members = ms.flatMap(docs);
    const [at, ex] = await Promise.all([
      Promise.all(classes.map(c => db.collection("attendance").where("classId", "==", c.id).get().catch(() => null))),
      Promise.all(classes.map(c => db.collection("exams").where("classId", "==", c.id).get().catch(() => null)))
    ]);
    attDocs = at.flatMap(s => s ? docs(s) : []);
    examDocs = ex.flatMap(s => s ? docs(s) : []);
    ann = await loadAnnouncements(db, me, classes.map(c => c.id)); annSeenAt = annLast(me.id);
    const [sp, rp, pf] = await Promise.all([db.collection("studentProfiles").get().catch(() => null),
      db.collection("reports").where("fromUid", "==", me.id).get().catch(() => null), db.collection("teacherProfiles").doc(me.id).get().catch(() => null)]);
    sprof = sp ? docs(sp) : [];
    reports = rp ? docs(rp) : []; tp = pf && pf.exists ? pf.data() : {};
    if (!pf || !pf.exists) {   // backfill the profile students see
      const prof = { name: me.name, about: me.about || "", introVideo: "", updatedAt: FV.serverTimestamp() };
      try { await db.collection("teacherProfiles").doc(me.id).set(prof); }
      catch (e) { console.warn("teacherProfiles backfill skipped:", e.code); }   // denied write must not block the portal
      tp = prof;
    }
    const mq = await db.collection("messages").where("teacherId", "==", me.id).get().catch(() => null);
    msgs = mq ? docs(mq) : [];
    const hs = await Promise.all(classes.map(c => db.collection("homeworkSubmissions").where("classId", "==", c.id).get().catch(() => null)));
    hwSubsAll = hs.flatMap(s => s ? docs(s) : []);
    try { const gd = await db.collection("siteContent").doc("guides").get(); guides = gd.exists ? gd.data() : {}; } catch (e) { console.warn(e); }
  } catch (e) { console.error(e); toast(t("loadFail")); }
}
async function classData(id) {
  if (cache[id]) return cache[id];
  const q = n => db.collection(n).where("classId", "==", id).get();
  const [ex, gr, at, mt, cm] = await Promise.all([q("exams"), q("grades"), q("attendance"), q("materials"), q("materialComments")]);
  return cache[id] = { exams: docs(ex), grades: docs(gr), att: docs(at), mats: docs(mt), comments: docs(cm) };
}

/* ---------- Helpers ---------- */
const cTitle = c => { const p = programs.find(x => x.id === c.programId); return (p ? p[lang] : "") + (c.label ? " - " + c.label : ""); };
const mem = c => members.filter(m => m.classId === c.id).sort((a, b) => (a.loginId || "").localeCompare(b.loginId || ""));
const live = c => mem(c).filter(m => m.status !== "completed");
const helpRow = () => safeUrl(guides.teacher) ? `<ul class="group" style="margin-bottom:6px"><li class="item"><button type="button" class="go" data-help="1"><span class="grow"><b>▶ ${t("help")}</b></span></button></li></ul>` : "";
const empty = m => `<li class="empty"><div>${m}</div></li>`;
const opts = (arr, sel) => arr.map(([v, x]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? "selected" : ""}>${esc(x)}</option>`).join("");
const fmt = d => { const x = new Date(d + "T00:00"); return isNaN(x) ? esc(d) : x.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const today = () => new Date().toLocaleDateString("en-CA");
const first = () => (me.name || "").split(" ")[0];
function nextClassSession() {
  const now = Date.now();
  let best = null;
  for (const c of classes) {
    if (c.status === "completed") continue;
    const tz = c.tz || DEFAULT_TZ;
    for (const sess of sessionsOf(c)) {
      const d = instantFor(tz, sess.day, sess.start || "00:00");
      if (d && d.getTime() >= now - 3600e3 && (!best || d < best.d)) best = { d, s: sess, c };
    }
  }
  return best;
}

/* ---------- Router ---------- */
function classesHtml() {
  return `<ul class="group">${classes.slice().sort((a, b) => firstKey(a) - firstKey(b)).map(c => `
    <li class="item"><button type="button" class="go" data-go="${c.id}"><span class="grow"><b>${esc(cTitle(c))}</b>
    <small>${esc(scheduleLine(c, DAYS[lang], lang))} · ${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>${c["venue_" + lang] ? `<small>${esc(c["venue_" + lang])}</small>` : ""}
    <small>${live(c).length} ${t("students")}</small></span></button><span class="pill s-${c.status === "completed" ? "enrolled" : "active"}">${t(c.status === "completed" ? "completed" : "active")}</span></li>`).join("") || empty(t("noClass"))}</ul>`;
}
function dashboardHtml() {
  const totalStu = classes.reduce((a, c) => a + live(c).length, 0);
  const got = ann.filter(a => a.fromUid !== me.id && annIsLive(a)).slice(0, 5);
  const next = nextClassSession();
  const att = attStats(attDocs.flatMap(a => Object.values(a.records || {})));
  const fee = classes.reduce((a, c) => { live(c).forEach(m => { const paid = Number(m.paidMMK || 0); a.paid += paid; a.due += Math.max(0, Number(c.priceMMK || 0) - paid); }); return a; }, { paid: 0, due: 0 });
  const todayStr = today();
  const due = examDocs.filter(e => String(e.date) >= todayStr).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 8)
    .map(e => { const c = classes.find(x => x.id === e.classId);
      return `<li class="item"><div class="grow"><b>${esc(e.title)}</b><small>${esc(t(e.kind === "assignment" ? "work" : "exams"))} · ${esc(c ? cTitle(c) : "")} · ${fmt(e.date)} ${esc(e.time || "")}</small></div></li>`; });
  return `<div class="dash-board"><section class="ios-hero widget-hero"><p class="note">${t("hi")}, ${esc(first())}</p>
      <div class="ios-grid"><div class="ios-metric"><b>${classes.length}</b><small>${t("classes")}</small></div>
      <div class="ios-metric"><b>${totalStu}</b><small>${t("students")}</small></div></div></section>
    <a class="widget widget-wide w-next" href="#schedule" aria-label="${esc(`${t("next")} — ${t("schedule")}`)}">
      <header class="widget-head"><h3 class="sec">${t("next")}</h3></header>
      ${next ? `<div class="w-next-body"><b>${esc(cTitle(next.c))}</b><span class="when">${esc(whenText(next.c, DAYS[lang], lang))}</span><small>${esc(next.c["venue_" + lang] || "")}</small></div>` : `<p class="note">${t("noClass")}</p>`}
    </a>
    <a class="widget w-att" href="#progress" aria-label="${esc(`${t("att")} — ${t("progress")}`)}">
      <header class="widget-head"><h3 class="sec">${t("att")}</h3></header>
      <div class="w-ring">${donut(att)}<div class="w-ring-copy">${att.total ? `<b>${att.total}</b><small>${t("att")}</small><small>${t("present")} ${att.present} · ${t("late")} ${att.late}</small>` : `<small>${t("noAtt")}</small>`}</div></div>
    </a>
    <a class="widget w-balance" href="#classes" aria-label="${esc(`${t("balance")} — ${t("classes")}`)}">
      <header class="widget-head"><h3 class="sec">${t("classFee")}</h3></header>
      <div class="w-metric"><b>${fee.due.toLocaleString()}</b><small>${t("balance")} · ${t("mmk")}</small></div>
      <p class="w-sub">${t("paid")}: ${fee.paid.toLocaleString()} ${t("mmk")}</p>
    </a>
    <a class="widget widget-wide w-deadlines" href="#classes" aria-label="${esc(`${t("deadlines")} — ${t("classes")}`)}">
      <header class="widget-head"><h3 class="sec">${t("deadlines")}</h3></header>
      <ul class="group">${due.join("") || empty(t("noDeadlines"))}</ul>
    </a>
    <a class="widget widget-wide w-ann" href="#announcements" aria-label="${esc(`${t("announcements")} — ${t("announcements")}`)}">
      <header class="widget-head"><h3 class="sec">${t("announcements")}</h3></header>
      <ul class="group">${got.map(a => annItem(a, t, lang, annSeenAt, false)).join("") || empty(t("annNone"))}</ul>
    </a></div>`;
}
function scheduleHtml() {
  const act = classes.filter(c => c.status !== "completed").slice().sort((a, b) => firstKey(a) - firstKey(b));
  const cal = weekCalendar(act, [], { lang, days: DAYS[lang], title: c => cTitle(c), joinLabel: t("joinClass"), gcalLabel: t("addGcal"), noEvents: t("noClass"), prevLabel: t("prevWeek"), nextLabel: t("nextWeek"), todayLabel: t("today"), canReschedule: true, rescheduleLabel: t("reschedule"), weekOffset: weekOff, view: calView });
  return `<p class="note">${t("schedule")}</p>` + cal;
}
function progressHtml() {
  return `<p class="note">${t("progress")}</p><ul class="group">${classes.slice().sort((a, b) => firstKey(a) - firstKey(b)).map(c => `
    <li class="item"><button type="button" class="go" data-prog="${c.id}"><span class="grow"><b>${esc(cTitle(c))}</b><small>${live(c).length} ${t("students")}</small></span></button></li>`).join("") || empty(t("noClass"))}</ul>`;
}
function render() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  if (!me) return;
  if (missingProfile().length) { renderSetup(); return; }
  const tabs = $(".tabs"); if (tabs) tabs.hidden = false;
  if (!ready) return;
  const token = ++rt;
  const raw = (location.hash || "#dashboard").slice(1);
  const parts = raw.split("/");
  let v = parts[0], id = parts[1], tab = parts[2];
  if (v === "class") v = "classes";          // legacy #class/<id>/<tab>
  if (v === "profile") v = "settings";       // legacy #profile
  if (v === "classes" && id) {
    const c = classes.find(x => x.id === id);
    if (c) return renderClass(c, SUBS.includes(tab) ? tab : "info", token);
  }
  if (!["dashboard", "schedule", "classes", "messages", "progress", "settings", "announcements"].includes(v)) v = "dashboard";
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === (v === "classes" ? "#classes" : "#" + v)));
  if (v === "announcements") { $("#title").textContent = t("announcements"); $("#view").innerHTML = announceHtml(); bindAnnounce(); annMarkSeen(me.id, ann.filter(a => a.fromUid !== me.id && annIsLive(a))); return; }
  if (v === "messages") { $("#title").textContent = t("messages"); $("#view").innerHTML = messagesHtml(); bindMessages(); return; }
  if (v === "settings") { $("#title").textContent = t("settings"); $("#view").innerHTML = profileHtml(); bindProfile(); return; }
  if (v === "schedule") { $("#title").textContent = t("schedule"); $("#view").innerHTML = scheduleHtml(); $$("[data-week]").forEach(b => b.onclick = () => { const n = Number(b.dataset.week); weekOff = n === 0 ? 0 : weekOff + n; render(); }); $$("[data-cal-view]").forEach(b => b.onclick = () => { calView = b.dataset.calView; render(); }); return; }
  if (v === "progress") { $("#title").textContent = t("progress"); $("#view").innerHTML = progressHtml(); return; }
  if (v === "dashboard") { $("#title").textContent = `${t("hi")}, ${first()}`; $("#view").innerHTML = dashboardHtml(); return; }
  $("#title").textContent = `${t("hi")}, ${first()}`;
  const totalStu = classes.reduce((a, c) => a + live(c).length, 0);   // teacher class overview
  $("#view").innerHTML = helpRow() + `<h3 class="sec">${t("classes")}</h3><ul class="group"><li class="item"><div class="grow"><b>${classes.length} ${t("classes")}</b><small>${totalStu} ${t("students")}</small></div></li></ul>` + classesHtml();
}
addEventListener("hashchange", render);
$("#view").addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) location.hash = `#classes/${g.dataset.go}/info`;
  const pg = e.target.closest("[data-prog]"); if (pg) location.hash = `#classes/${pg.dataset.prog}/att`;
  if (e.target.closest("[data-help]")) {
    const m = $("#modal"); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${t("help")}</h3><div style="margin-top:12px">${videoBlock(guides.teacher, "▶ " + t("watch"))}</div><button class="link" id="mc">${t("close")}</button></div>`;
    m.hidden = false; $("#mc").onclick = () => { m.hidden = true; m.innerHTML = ""; };
  }
});

async function renderClass(c, tab, token) {
  $("#title").textContent = cTitle(c);
  const d = await classData(c.id);
  if (token !== rt) return;
  $("#view").innerHTML = `<a class="back" href="#classes">‹ ${t("classes")}</a>
    <div class="seg full">${SUBS.map(s => `<button data-sub="${s}" aria-pressed="${s === tab}">${t(s)}</button>`).join("")}</div>${BODY[tab](c, d)}`;
  $$("[data-sub]").forEach(b => b.onclick = () => location.hash = `#class/${c.id}/${b.dataset.sub}`);
  BIND[tab](c, d);
}
const SLT = () => ({ session: t("session"), optional: t("optional"), none: t("none"), needTimes: t("needTimes"), sameTime: t("sameTime") });
const SUBS = ["info", "mat", "students", "att", "grades", "exams"];
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(t("fail")); } };

/* ---------- Class tabs ---------- */
const STATES = ["present", "late", "absent", "excused"];
const attRows = c => live(c).map(m => `<li class="item"><div class="grow"><b>${esc(m.studentName)}</b><small>ID ${esc(m.loginId)}</small></div>
  <div class="seg mini" data-sid="${m.studentId}">${STATES.map(v => `<button data-v="${v}" aria-pressed="${cur[m.studentId] === v}">${t(v)}</button>`).join("")}</div></li>`).join("") || empty(t("noStudents"));

const BODY = {
  att(c, d) {
    const doc = d.att.find(a => a.date === today()); cur = { ...(doc ? doc.records : {}) };
    return `<form class="group form" style="margin:14px 0" onsubmit="return false"><label><span>${t("date")}</span><input id="adate" type="date" value="${today()}"></label></form>
      <ul class="group" id="alist">${attRows(c)}</ul>
      <button class="btn small ghost wide" id="allP">${t("markAll")}</button><button class="btn wide" id="asave">${t("saveAtt")}</button>`;
  },
  grades(c, d) {
    const m = mem(c);
    const list = d.grades.slice().sort((a, b) => (a.studentName || "").localeCompare(b.studentName || "")).map(g => `<li class="item"><div class="grow"><b>${esc(g.studentName)} · ${esc(g.title)}</b>
      <small>${esc(g.score)} / ${esc(g.max)} (${pctOf(g)}%)${g.comment ? " · " + esc(g.comment) : ""}</small></div><button class="btn small danger" data-delg="${g.id}">${t("del")}</button></li>`).join("") || empty(t("noGrades"));
    return `<ul class="group" style="margin-top:14px">${list}</ul>${m.length ? `
      <form id="gf" class="group form" style="margin-top:14px" novalidate>
        <label><span>${t("student")}</span><select name="student">${opts(m.map(x => [x.studentId, `${x.studentName} (${x.loginId})`]), "")}</select></label>
        <label><span>${t("title")}</span><input name="title"></label>
        <label><span>${t("score")}</span><input name="score" type="number" step="any" inputmode="decimal"></label>
        <label><span>${t("outOf")}</span><input name="max" type="number" step="any" value="100"></label>
        <label><span>${t("comment")}</span><input name="comment"></label></form>
      <button class="btn wide" id="gadd">${t("addGrade")}</button>` : ""}
      ${m.length ? `<p class="sub">${t("gradebook")}</p><button type="button" class="btn small ghost wide" id="gbcsv">${t("csvExport")}</button>` : ""}`;
  },
  exams(c, d) {
    const list = d.exams.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(e => `<li class="item"><div class="grow"><b>${esc(e.title)}</b>
      <small>${esc(t(e.kind === "assignment" ? "work" : "exams"))} · ${fmt(e.date)} ${esc(e.time)}${e.venue ? " · " + esc(e.venue) : ""}</small>${e.instructions ? `<small>${esc(e.instructions)}</small>` : ""}${safeUrl(e.link) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(e.link, "🔗 " + t("openLink"))}</div>` : ""}</div>
      <button class="btn small ghost" data-edite="${e.id}">${t("edit")}</button><button class="btn small danger" data-dele="${e.id}">${t("del")}</button></li>`).join("") || empty(t("noExams"));
    return `<ul class="group" style="margin-top:14px">${list}</ul>
      <form id="ef" class="group form" style="margin-top:14px" novalidate>
        <input type="hidden" name="id" value="">
        <label><span>${t("kind")}</span><select name="kind"><option value="exam">${t("exams")}</option><option value="assignment">${t("work")}</option></select></label>
        <label><span>${t("title")}</span><input name="title"></label>
        <label><span>${t("date")}</span><input name="date" type="date"></label>
        <label><span>${t("time")}</span><input name="time" placeholder="7:00 PM"></label>
        <label><span>${t("place")}</span><input name="venue"></label>
        <label><span>${t("linkLbl")}</span><input name="link" placeholder="https://" inputmode="url" autocapitalize="none"></label>
        <label><span>${t("instructions")}</span><textarea name="instructions" rows="3" maxlength="3000"></textarea></label></form>
      <button class="btn wide" id="eadd">${t("addExam")}</button>`;
  },
  students(c, d) {
    return `<p class="sub">${t("roster")}</p><ul class="group">${mem(c).map(m => {
      const s = attStats(d.att.filter(a => a.records && a.records[m.studentId]).map(a => a.records[m.studentId]));
      const g = d.grades.filter(x => x.studentId === m.studentId), gp = gradePct(g);
      const subs = hwSubsAll.filter(x => x.classId === c.id && x.studentId === m.studentId);
      return `<li class="item"><button type="button" class="go" data-stu="${m.studentId}"><span class="grow"><b>${esc(m.studentName)}</b>
        <small>ID ${esc(m.loginId)}</small><small>${t("att")}: ${s.pct === null ? "—" : s.pct + "%"}${gp !== null ? ` · ${t("overall")}: ${gp}%` : ""} · ${subs.length} ${t("homework")}</small></span></button></li>`;
    }).join("") || empty(t("noStudents"))}</ul>`;
  },
  info(c, d) {
    const p = programs.find(x => x.id === c.programId);
    const att = d.att || [];
    const rate = m => {   // attendance % for one member, from this class's saved attendance
      const s = attStats(att.filter(a => a.records && a.records[m.studentId]).map(a => a.records[m.studentId]));
      return s.pct === null ? "—" : s.pct + "%";
    };
    return `${attChart(c, d)}
      <p class="sub">${t("changeTime")}</p>
      <form id="tf" class="group form" novalidate>
        ${sessionFields(sessionsOf(c), DAYS[lang], SLT())}
        <label><span>${t("tz")}</span><select name="tz">${tzOptions(c.tz)}</select></label>
        <label><span>${t("placeEn")}</span><input name="venue_en" value="${esc(c.venue_en)}"></label>
        <label><span>${t("placeMy")}</span><input name="venue_my" value="${esc(c.venue_my)}"></label>
        <label><span>${t("levelLbl")}</span><select name="level">${opts([["", t("noLevel")], ...LEVELS.map(l => [l, levelText(l, lang)])], c.level || "")}</select></label>
        <label><span>${t("tgUrl")}</span><input name="telegramUrl" placeholder="https://t.me/…" inputmode="url" autocapitalize="none" value="${esc(c.telegramUrl)}"></label>
        <label><span>${t("meetingLink")}</span><input name="zoomUrl" placeholder="https://zoom.us/j/… or https://meet.google.com/…" inputmode="url" autocapitalize="none" value="${esc(c.zoomUrl)}"></label></form>
      <button class="btn wide" id="tsave">${t("saveTime")}</button>
      <p class="sub">${t("roster")}</p>
      <ul class="group">${mem(c).map(m => `<li class="item"><div class="grow"><b>${esc(m.studentName)}</b><small>ID ${esc(m.loginId)}</small></div>
        <small>${t("rate")}: ${rate(m)}</small></li>`).join("") || empty(t("noStudents"))}</ul>`;
  }
};

const BIND = {
  att(c, d) {
    const list = $("#alist");
    list.onclick = e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      const seg = b.closest("[data-sid]"); cur[seg.dataset.sid] = b.dataset.v;
      $$("button", seg).forEach(x => x.setAttribute("aria-pressed", x === b));
    };
    $("#adate").onchange = e => { const doc = d.att.find(a => a.date === e.target.value); cur = { ...(doc ? doc.records : {}) }; list.innerHTML = attRows(c); };
    $("#allP").onclick = () => { live(c).forEach(m => cur[m.studentId] = "present"); list.innerHTML = attRows(c); };
    $("#asave").onclick = guard(async () => {
      const date = $("#adate").value; if (!date) return;
      const ids = new Set(live(c).map(m => m.studentId)), records = Object.fromEntries(Object.entries(cur).filter(([k]) => ids.has(k)));
      if (!Object.keys(records).length) return toast(t("noMarks"));
      const b = db.batch();
      b.set(db.collection("attendance").doc(`${c.id}_${date}`), { classId: c.id, date, records, teacherId: me.id, updatedAt: FV.serverTimestamp() });
      Object.entries(records).forEach(([sid, status]) => b.set(db.collection("attendanceEntries").doc(`${c.id}_${date}_${sid}`), { classId: c.id, date, studentId: sid, status }));
      await b.commit();
      const i = d.att.findIndex(a => a.date === date), row = { id: `${c.id}_${date}`, classId: c.id, date, records };
      if (i >= 0) d.att[i] = row; else d.att.push(row);
      toast(t("savedAtt"));
    });
  },
  grades(c, d) {
    $$("[data-delg]").forEach(b => b.onclick = guard(async () => {
      if (!await confirmSheet(t("confirmDel"))) return;
      await db.collection("grades").doc(b.dataset.delg).delete(); d.grades = d.grades.filter(g => g.id !== b.dataset.delg); render();
    }));
    const gbcsv = $("#gbcsv"); if (gbcsv) gbcsv.onclick = () => downloadCSV("gradebook.csv", gradebookCSV(mem(c), d.grades));
    const add = $("#gadd"); if (!add) return;
    add.onclick = guard(async () => {
      const f = $("#gf").elements, m = mem(c).find(x => x.studentId === f.student.value), score = parseFloat(f.score.value), max = parseFloat(f.max.value);
      if (!f.title.value.trim() || isNaN(score) || isNaN(max) || max <= 0 || score < 0 || score > max) return toast(t("badScore"));
      const g = { classId: c.id, studentId: m.studentId, studentName: m.studentName, title: f.title.value.trim(), score, max, comment: f.comment.value.trim(), createdAt: FV.serverTimestamp() };
      const ref = await db.collection("grades").add(g); d.grades.push({ ...g, id: ref.id }); render();
    });
  },
  exams(c, d) {
    $$("[data-edite]").forEach(b => b.onclick = () => {
      const e = d.exams.find(x => x.id === b.dataset.edite), f = $("#ef").elements;
      if (!e || !f) return;
      f.id.value = e.id; f.kind.value = e.kind || "exam"; f.title.value = e.title || ""; f.date.value = e.date || ""; f.time.value = e.time || "";
      f.venue.value = e.venue || ""; f.link.value = e.link || ""; f.instructions.value = e.instructions || "";
      $("#eadd").textContent = t("save"); $("#ef").scrollIntoView({ behavior: "smooth", block: "center" }); f.title.focus();
    });
    $$("[data-dele]").forEach(b => b.onclick = guard(async () => {
      if (!await confirmSheet(t("confirmDel"))) return;
      await db.collection("exams").doc(b.dataset.dele).delete(); d.exams = d.exams.filter(x => x.id !== b.dataset.dele); render();
    }));
    $("#eadd").onclick = guard(async () => {
      const f = $("#ef").elements; if (!f.title.value.trim() || !f.date.value) return toast(t("needExam"));
      if (f.link.value.trim() && !safeUrl(f.link.value)) return toast(t("badUrl"));
      const e = { classId: c.id, title: f.title.value.trim(), date: f.date.value, time: f.time.value.trim(), venue: f.venue.value.trim(), link: safeUrl(f.link.value), kind: f.kind.value, instructions: f.instructions.value.trim() };
      if (f.id.value) {
        const id = f.id.value;
        await db.collection("exams").doc(id).update({ ...e, updatedAt: FV.serverTimestamp() });
        Object.assign(d.exams.find(x => x.id === id) || {}, e);
      } else {
        const created = { ...e, createdAt: FV.serverTimestamp() };   // exams create rule has no updatedAt
        const ref = await db.collection("exams").add(created); d.exams.push({ ...created, id: ref.id });
      }
      render();
    });
  },
  students(c, d) {
    $$("[data-stu]").forEach(b => b.onclick = () => openStudent(c, d, b.dataset.stu));
  },
  info(c,d) {
    $("#tsave").onclick = guard(async () => {
      const f = $("#tf").elements, sr = readSessions(f, SLT()); if (sr.error) return toast(sr.error);
      if ((f.telegramUrl.value.trim() && !safeUrl(f.telegramUrl.value)) || (f.zoomUrl.value.trim() && !safeUrl(f.zoomUrl.value))) return toast(t("badUrl"));
      const ch = { ...scheduleFields(sr.list, f.tz.value), venue_en: f.venue_en.value.trim(), venue_my: f.venue_my.value.trim() || f.venue_en.value.trim(), level: f.level.value };
      const priv = { telegramUrl: safeUrl(f.telegramUrl.value), zoomUrl: safeUrl(f.zoomUrl.value) };
      const before = JSON.stringify(sessionsOf(c)) + (c.tz || DEFAULT_TZ);
      const b = db.batch();
      b.update(db.collection("classes").doc(c.id), { ...ch, ...priv, updatedAt: FV.serverTimestamp() });
      if (c.public && c.status !== "completed") b.update(db.collection("publicSchedule").doc(c.id), ch);   // keep the public timetable in step
      await b.commit(); Object.assign(c, ch, priv);
      if (JSON.stringify(sr.list) + f.tz.value !== before) {   // tell the class about a schedule change
        const text = `${cTitle(c)}: ${whenText({ ...c, sessions: sr.list, tz: f.tz.value }, DAYS[lang], lang)}`;
        await db.collection("announcements").add({ title: t("schedTitle"), text, audience: "class", classId: c.id, fromUid: me.id, fromName: me.name, fromRole: "teacher", publishAt: FV.serverTimestamp(), createdAt: FV.serverTimestamp() }).catch(e => console.error(e));
      }
      toast(t("timeSaved")); render();
    });
  }
};

/* ---------- Materials (links to files hosted elsewhere) ---------- */
const matKey = m => (m.day === undefined || m.day === null || m.day < 0) ? "class" : m.day + "|" + (m.start || "");
const matHead = key => key === "class" ? t("classResources") : `${DAYS[lang][Number(key.split("|")[0])]}${key.split("|")[1] ? " · " + fmt12(key.split("|")[1]) : ""}`;
BODY.mat = (c, d) => {
   bindAttChart();
  const list = d.mats || [], groups = {};
  list.forEach(m => { const k = matKey(m); (groups[k] = groups[k] || []).push(m); });
  const order = Object.keys(groups).sort((a, b) => a === "class" ? -1 : b === "class" ? 1 : a.localeCompare(b));
  const block = order.map(k => `<p class="sub">${esc(matHead(k))}</p><ul class="group">${groups[k].map(m => {
    const cs = (d.comments || []).filter(x => x.materialId === m.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt));
    return `<li class="item"><div class="grow"><b>${esc(m.title)}</b>${m.kind === "video" ? `<small>▶ ${t("video") || "Video"}</small>` : ""}<small>${esc(m.url)}</small>
      <details class="cmt"><summary>${t("comments")} (${cs.length})</summary><ul class="cmt-list">${cs.map(x => `<li><b>${esc(x.studentName || "")}</b><span>${esc(x.text)}</span><button class="link" data-delc="${x.id}">${t("del")}</button></li>`).join("") || `<li class="note">${t("noComments")}</li>`}</ul></details></div>
      ${linkBtn(m.url, t("openLink"))}<button class="btn small danger" data-delm="${m.id}">${t("del")}</button></li>`;
  }).join("")}</ul>`).join("");
  const sessOpts = [`<option value="class">${esc(t("classResources"))}</option>`].concat(sessionsOf(c).map(s => `<option value="${s.day}|${s.start || ""}">${esc(DAYS[lang][s.day])}${s.start ? " · " + fmt12(s.start) : ""}</option>`)).join("");
  return `<p class="note" style="margin-top:14px">${t("matHelp")}</p>${block || `<ul class="group">${empty(t("noMat"))}</ul>`}
    <form id="mf" class="group form" style="margin-top:14px" novalidate>
      <label><span>${t("matTitle")}</span><input name="title" maxlength="150"></label>
      <label><span>${t("matUrl")}</span><input name="url" placeholder="https://" inputmode="url" autocapitalize="none"></label>
      <label><span>${t("session")}</span><select name="session">${sessOpts}</select></label>
      <label><span>${t("kind") || "Type"}</span><select name="kind"><option value="file">${t("openLink")}</option><option value="video">▶ Video</option></select></label></form>
    <button class="btn wide" id="madd">${t("addMat")}</button>`;
};
BIND.mat = (c, d) => {
  $$("[data-delm]").forEach(b => b.onclick = guard(async () => {
    if (!await confirmSheet(t("confirmDel"))) return;
    await db.collection("materials").doc(b.dataset.delm).delete(); d.mats = d.mats.filter(m => m.id !== b.dataset.delm); render();
  }));
  $$("[data-delc]").forEach(b => b.onclick = guard(async () => {
    if (!await confirmSheet(t("confirmDel"))) return;
    await db.collection("materialComments").doc(b.dataset.delc).delete(); d.comments = (d.comments || []).filter(x => x.id !== b.dataset.delc); render();
  }));
  $("#madd").onclick = guard(async () => {
    const f = $("#mf").elements, url = safeUrl(f.url.value);
    if (!f.title.value.trim() || !url) return toast(t("badUrl"));
    const [day, start] = f.session.value === "class" ? [-1, ""] : f.session.value.split("|").map((x, i) => i ? x : Number(x));
    const m = { classId: c.id, title: f.title.value.trim(), url, day, start, kind: f.kind.value, createdAt: FV.serverTimestamp() };
    const ref = await db.collection("materials").add(m); d.mats.push({ ...m, id: ref.id }); render();
  });
};

/* ---------- Student profile sheet (roster + contact + performance) ---------- */
function openStudent(c, d, uid) {
  const m = mem(c).find(x => x.studentId === uid); if (!m) return;
  const p = sprof.find(x => x.id === uid) || {};
  const s = attStats(d.att.filter(a => a.records && a.records[m.studentId]).map(a => a.records[m.studentId]));
  const g = d.grades.filter(x => x.studentId === m.studentId), gp = gradePct(g);
  const subs = hwSubsAll.filter(x => x.classId === c.id && x.studentId === m.studentId);
  const m2 = $("#modal");
  m2.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>
    <h3>${esc(m.studentName)}</h3><p class="note">${esc(cTitle(c))} · ID ${esc(m.loginId)}</p>
    <ul class="group info" style="margin-top:12px">
      <li><span>${t("phone")}</span><b>${esc(p.phone || "—")}</b></li>
      <li><span>${t("location")}</span><b>${esc(p.location || "—")}</b></li>
      <li><span>${t("about")}</span><b>${esc(p.about || "—")}</b></li>
      <li><span>${t("att")}</span><b>${s.pct === null ? "—" : s.pct + "%"}</b></li>
      <li><span>${t("overall")}</span><b>${gp === null ? "—" : gp + "%"}</b></li>
      <li><span>${t("homework")}</span><b>${subs.length}</b></li>
      <li><span>${t("status")}</span><b>${esc(t(m.status === "completed" ? "completed" : "active"))}</b></li>
      <li><span>${t("paid")}</span><b>${Number(m.paidMMK || 0).toLocaleString()} MMK</b></li>
    </ul><button class="link" id="mc">${t("close")}</button></div>`;
  m2.hidden = false; $("#mc").onclick = () => { m2.hidden = true; m2.innerHTML = ""; };
}

async function refreshMessages() {   // load once; new replies appear with Refresh or when the tab reopens
  const s = await db.collection("messages").where("teacherId", "==", me.id).get().catch(() => null);
  if (s) msgs = docs(s);
}
/* Phase 7c: gradebook + CSV export (read-only grades; no new collection; no Cloud Functions) */
function csvCell(v) { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function gradebookCSV(mem, grades) {
  const titles = [...new Set(grades.map(g => g.title))].sort((a, b) => String(a).localeCompare(String(b)));
  const lines = [["Student", "ID", "Overall %"].concat(titles).map(csvCell).join(",")];
  for (const m of mem) {
    const g = grades.filter(x => x.studentId === m.studentId), pct = gradePct(g), row = [m.studentName, m.loginId, pct === null ? "" : pct];
    for (const ti of titles) { const x = g.filter(y => y.title === ti), last = x[x.length - 1]; row.push(last ? last.score + "/" + last.max : ""); }
    lines.push(row.map(csvCell).join(","));
  }
  return lines.join("\r\n");
}
function downloadCSV(filename, csv) { const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url); }

/* ---------- Messages to students and report to admin (loaded on demand; refresh; not real time) ---------- */
function threadList(c, sid) { return msgs.filter(m => m.classId === c.id && m.studentId === sid).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)); }
function messagesHtml() {
  const rows = classes.flatMap(c => live(c).map(m => ({ c, m, list: threadList(c, m.studentId) })))
    .sort((a, b) => ts((b.list[b.list.length - 1] || {}).createdAt) - ts((a.list[a.list.length - 1] || {}).createdAt));
  const items = rows.map(({ c, m, list }) => { const last = list[list.length - 1], n = unread(c.id + "_" + m.studentId, list, "teacher");
    return `<li class="item"><button type="button" class="go" data-thread="${c.id}|${m.studentId}"><span class="grow"><b>${esc(m.studentName)}</b><small>${esc(cTitle(c))}</small>${last ? `<small>${esc(last.text.slice(0, 60))}</small>` : ""}</span></button>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</li>`; }).join("") || empty(t("noStudentsMsg"));
  return `<div class="rowlinks" style="margin-bottom:10px"><button type="button" class="btn small ghost" data-msg-refresh="1">↻ ${t("refresh")}</button></div><p class="sub">${t("msgStudents")}</p><ul class="group">${items}</ul>${announceHtml()}${reportBlock(t, reports)}`;
}
function bindMessages() {
  bindAnnounce();
  bindReportBlock(db, me, t, reports, render, toast);
  $("#view").onclick = e => {
    const rb = e.target.closest("[data-msg-refresh]");
    if (rb) { rb.disabled = true; refreshMessages().then(render); return; }
    const g = e.target.closest("[data-thread]"); if (!g) return;
    const [cid, sid] = g.dataset.thread.split("|"), c = classes.find(x => x.id === cid), m = members.find(x => x.classId === cid && x.studentId === sid), list = threadList(c, sid);
    markRead(cid + "_" + sid, list);
    threadSheet($("#modal"), { title: `${m.studentName} · ${cTitle(c)}`, list, me: "teacher", t, onClose: render,
      onSend: async text => { const d = { classId: cid, studentId: sid, teacherId: me.id, from: "teacher", text, createdAt: FV.serverTimestamp() };
        await db.collection("messages").add(d); const row = { ...d, createdAt: { ms: Date.now() } }; msgs.push(row); return row; } });
  };
}
addEventListener("keydown", e => { if (e.key === "Escape") { const m = $("#modal"); m.hidden = true; m.innerHTML = ""; } });
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") { e.target.hidden = true; e.target.innerHTML = ""; } });

/* ---------- Profile ---------- */
function profileHtml() {
  const f = (n, v, area) => `<label><span>${t(n)}</span>${area ? `<textarea name="${n}" rows="3">${esc(v)}</textarea>` : `<input name="${n}" value="${esc(v)}">`}</label>`;
  return `<ul class="group info"><li><span>${t("name")}</span><b>${esc(me.name)}</b></li><li><span>${t("id")}</span><b>${esc(me.loginId)}</b></li>${me.email ? `<li><span>${t("email")}</span><b>${esc(me.email)}</b></li>` : ""}</ul>
    <p class="sub">${t("mine")}</p>
    <form id="pf" class="group form" novalidate>${f("phone", me.phone)}${f("location", me.location)}${f("about", me.about, true)}
      <label><span>${t("introVideo")}</span><input name="introVideo" placeholder="https://" inputmode="url" autocapitalize="none" value="${esc(tp.introVideo)}"></label></form>
    <p class="note">${t("teachProfile")}. ${t("introHelp")}</p>
    <button class="btn wide" id="ps">${t("save")}</button>
    <p class="sub">${t("pw")}</p>
    <form id="pwf" class="group form" novalidate>
      <label><span>${t("cur")}</span><input name="cur" type="password" autocomplete="current-password"></label>
      <label><span>${t("nw")}</span><input name="nw" type="password" autocomplete="new-password"></label></form>
    <button class="btn ghost wide" id="pws">${t("change")}</button>
    <p class="note">${t("payAdmin")}</p>${reportBlock(t, reports)}`;
}
function bindProfile() {
  $("#ps").onclick = guard(async () => {
    const f = $("#pf").elements, d = { phone: f.phone.value.trim(), location: f.location.value.trim(), about: f.about.value.trim() };
    if (f.introVideo.value.trim() && !safeUrl(f.introVideo.value)) return toast(t("badUrl"));
    const prof = { name: me.name, about: d.about.slice(0, 1000), introVideo: safeUrl(f.introVideo.value), updatedAt: FV.serverTimestamp() };
    await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() });
    await db.collection("teacherProfiles").doc(me.id).set(prof);   // the part your students can see
    Object.assign(me, d); tp = prof; toast(t("saved"));
  });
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

/* ---------- Announcements: read what the admin sent, and post to all students ---------- */
function announceHtml() {
  const got = ann.filter(a => a.fromUid !== me.id && annIsLive(a)), mine = ann.filter(a => a.fromUid === me.id);
  const list = (items, e) => `<ul class="group">${items.length ? items.join("") : empty(e)}</ul>`;
  const aud = `<option value="students">${t("annAll") || "All students"}</option>` + classes.map(c => `<option value="class:${esc(c.id)}">${esc(cTitle(c))}</option>`).join("");
  return `<p class="sub">${t("annWrite")}</p><p class="note">${t("annHelp")}</p>
    <form id="af" class="group form" novalidate>
      <label><span>${t("annTitleLbl")}</span><input name="title" maxlength="120"></label>
      <label><span>${t("annMsgLbl")}</span><textarea name="text" rows="4" maxlength="2000"></textarea></label>
      <label><span>${t("classes")}</span><select name="audience">${aud}</select></label></form>
    <button class="btn wide" id="asend">${t("annSend")}</button>
    <p class="sub">${t("annReceived")}</p>${list(got.map(a => annItem(a, t, lang, annSeenAt, false)), t("annNone"))}
    <p class="sub">${t("annMine")}</p>${list(mine.map(a => annItem(a, t, lang, Infinity, true)), t("annNone"))}`;
}
function bindAnnounce() {
  $("#asend").onclick = async () => {
    const f = $("#af").elements, title = f.title.value.trim(), text = f.text.value.trim();
    if (!title || !text) return toast(t("annNeed"));
    const b = $("#asend"); b.disabled = true;
    const [audience, classId] = f.audience.value.split(":");
    const d = { title, text, audience: audience === "class" ? "class" : "students", fromUid: me.id, fromName: me.name, fromRole: "teacher", publishAt: FV.serverTimestamp(), createdAt: FV.serverTimestamp() };
    if (audience === "class") d.classId = classId;
    try {
      const ref = await db.collection("announcements").add(d), now = { ms: Date.now() };
      ann.unshift({ id: ref.id, ...d, publishAt: now, createdAt: now }); toast(t("annSent")); render();
    } catch (e) { console.error(e); toast(t("fail")); b.disabled = false; }
  };
  $$("[data-ann-del]").forEach(b => b.onclick = async () => {
    if (!await confirmSheet(t("annConfirmDel"))) return;
    try { await db.collection("announcements").doc(b.dataset.annDel).delete(); ann = ann.filter(a => a.id !== b.dataset.annDel); render(); }
    catch (e) { console.error(e); toast(t("fail")); }
  });
}
/* ---------- Attendance chart (Class tab) ---------- */
const AT = {
  en: { none: "No attendance recorded yet.", hint: "Tap a student to see each date.", sessions: "sessions" },
  my: { none: "တက်ရောက်မှု မှတ်တမ်း မရှိသေးပါ။", hint: "ကျောင်းသားကို နှိပ်ပြီး ရက်စွဲအလိုက် ကြည့်ပါ။", sessions: "ကြိမ်" }
};
function attChart(c, d) {
  const L = AT[lang === "my" ? "my" : "en"], K = ["present", "late", "absent", "excused"], LET = { present: "P", late: "L", absent: "A", excused: "E" };
  const dates = (d.att || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const rows = mem(c).map(m => {
    const marks = dates.filter(a => a.records && a.records[m.studentId]).map(a => ({ date: a.date, s: a.records[m.studentId] }));
    return { m, marks, st: attStats(marks.map(x => x.s)) };
  });
  if (!rows.length) return `<p class="sub">${t("roster")}</p><ul class="group">${empty(t("noStudents"))}</ul>`;
  const all = attStats(rows.flatMap(r => r.marks.map(x => x.s)));
  const bar = st => `<span class="att-bar">${K.map(k => st[k] ? `<span class="att-s-${k}" role="img" aria-label="${esc(t(k))}: ${st[k]}" style="width:${st[k] / st.total * 100}%"></span>` : "").join("")}</span>`;
  const key = K.map(k => `<span class="att-key"><i class="att-s-${k}" aria-hidden="true">${LET[k]}</i>${esc(t(k))} ${all[k]}</span>`).join("");
  const items = rows.map(({ m, marks, st }) => `<li class="att-row"><button type="button" class="att-head" aria-expanded="false" data-att="${esc(m.studentId)}">
      <b>${esc(m.studentName)}</b><span class="att-pct">${st.pct === null ? "—" : st.pct + "%"}</span>${bar(st)}</button>
    <div class="att-strip" hidden>${marks.map(x => `<button type="button" class="att-dot att-s-${esc(x.s)}" data-d="${esc(x.date)}" data-s="${esc(x.s)}" aria-pressed="false" aria-label="${esc(fmt(x.date))}: ${esc(t(x.s))}">${LET[x.s] || "?"}</button>`).join("") || `<small>${L.none}</small>`}
      <p class="att-read" role="status" aria-live="polite"></p></div></li>`).join("");
  return `<p class="sub">${t("att")}</p><div id="att-chart">
    <div class="group att-sum">${donut(all)}<div><div class="att-keys">${key}</div><small>${dates.length} ${L.sessions}</small></div></div>
    <p class="note">${L.hint}</p><ul class="group">${items}</ul></div>`;
}
function bindAttChart() {
  const root = $("#att-chart"); if (!root) return;
  root.onclick = e => {
    const h = e.target.closest(".att-head"), dot = e.target.closest(".att-dot");
    if (h) { const open = h.getAttribute("aria-expanded") === "true"; h.setAttribute("aria-expanded", String(!open)); h.nextElementSibling.hidden = open; }
    if (dot) {
      const strip = dot.closest(".att-strip");
      $$(".att-dot", strip).forEach(x => x.setAttribute("aria-pressed", String(x === dot)));
      $(".att-read", strip).textContent = `${fmt(dot.dataset.d)} · ${t(dot.dataset.s)}`;
    }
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
