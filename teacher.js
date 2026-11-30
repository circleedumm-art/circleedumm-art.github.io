/* CLC teacher portal – Step 5.
   A teacher sees only the classes assigned to them: attendance, grades, exams and class time.
   The real protection is in firestore.rules. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth(), db = firebase.firestore(), FV = firebase.firestore.FieldValue;
let lang = store.get("clc_lang") || "en", me = null, ready = false, programs = [], classes = [], members = [], cache = {}, cur = {}, rt = 0, msgs = [], reports = [], tp = {}, guides = {}, ann = [], annSeenAt = 0;

const DAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  my: ["တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ", "တနင်္ဂနွေ"]
};
const T = {
  en: { skip: "Skip to main content", classes: "Classes", profile: "Profile", site: "Site", logout: "Log out", hi: "Hello", noClass: "No classes assigned to you yet.", students: "students",
    att: "Attendance", grades: "Grades", exams: "Exams", quiz: "Quizzes", info: "Class", date: "Date", present: "Present", late: "Late", absent: "Absent", excused: "Excused",
    markAll: "Mark all present", saveAtt: "Save attendance", savedAtt: "Attendance saved", noMarks: "Mark at least one student first.", noStudents: "No students in this class yet.",
    student: "Student", title: "Title", score: "Score", outOf: "Out of", comment: "Comment", addGrade: "Add grade", noGrades: "No grades yet.", badScore: "Enter a title and a score between 0 and the maximum.",
    addExam: "Add exam", place: "Place", time: "Time", noExams: "No exams yet.", needExam: "An exam needs a title and a date.", day: "Day", placeEn: "Place (English)", placeMy: "Place (မြန်မာ)",
    saveTime: "Save time change", timeSaved: "Class time updated", rate: "Attendance", program: "Program", status: "Status", active: "Active", completed: "Completed",
    changeTime: "Change class time", roster: "Students", del: "Delete", confirmDel: "Delete this entry?", fail: "Something went wrong. Try again.", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", needTime: "Please enter the class time.",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed", pwBad: "Current password is wrong, or the new one is too short (minimum 6)." },
  my: { skip: "အဓိကအကြောင်းအရာသို့ ကျော်သွားရန်", classes: "အတန်းများ", profile: "ကိုယ်ရေး", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်", hi: "မင်္ဂလာပါ", noClass: "သင့်ထံ အတန်း မပေးရသေးပါ။", students: "ဦး",
    att: "တက်ရောက်မှု", grades: "အမှတ်", exams: "စာမေးပွဲ", quiz: "ဉာဏ်စမ်း", info: "အတန်း", date: "ရက်စွဲ", present: "တက်ရောက်", late: "နောက်ကျ", absent: "ပျက်ကွက်", excused: "ခွင့်ယူ",
    markAll: "အားလုံး တက်ရောက်", saveAtt: "တက်ရောက်မှု သိမ်းမည်", savedAtt: "တက်ရောက်မှု သိမ်းပြီးပါပြီ", noMarks: "ကျောင်းသား တစ်ဦးအနည်းဆုံး မှတ်ပါ။", noStudents: "ဤအတန်းတွင် ကျောင်းသား မရှိသေးပါ။",
    student: "ကျောင်းသား", title: "ခေါင်းစဉ်", score: "ရမှတ်", outOf: "အမြင့်ဆုံး", comment: "မှတ်ချက်", addGrade: "အမှတ် ထည့်မည်", noGrades: "အမှတ် မရှိသေးပါ။", badScore: "ခေါင်းစဉ်ထည့်ပြီး ရမှတ်ကို ၀ နှင့် အမြင့်ဆုံးကြား ထည့်ပါ။",
    addExam: "စာမေးပွဲ ထည့်မည်", place: "နေရာ", time: "အချိန်", noExams: "စာမေးပွဲ မရှိသေးပါ။", needExam: "စာမေးပွဲတွင် ခေါင်းစဉ်နှင့် ရက်စွဲ လိုအပ်ပါသည်။", day: "နေ့", placeEn: "နေရာ (English)", placeMy: "နေရာ (မြန်မာ)",
    saveTime: "အချိန်ပြောင်းမှု သိမ်းမည်", timeSaved: "အတန်းအချိန် ပြောင်းပြီးပါပြီ", rate: "တက်ရောက်မှု", program: "သင်တန်း", status: "အခြေအနေ", active: "ဖွင့်ထား", completed: "ပြီးဆုံး",
    changeTime: "အတန်းအချိန် ပြောင်းရန်", roster: "ကျောင်းသားများ", del: "ဖျက်မည်", confirmDel: "ဤအချက်အလက်ကို ဖျက်မလား?", fail: "တစ်ခုခု မှားသွားပါသည်။ ပြန်ကြိုးစားပါ။", loadFail: "အချက်အလက် အချို့ ဖတ်မရပါ။",
    inactive: "သင့်အကောင့်ကို ရပ်ဆိုင်းထားပါသည်။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။", needTime: "အတန်းအချိန် ထည့်ပါ။",
    name: "အမည်", id: "ID", email: "အီးမေးလ်", phone: "ဖုန်း", location: "နေရပ်", about: "ကိုယ်ပိုင်အကြောင်း", mine: "ကျွန်ုပ်၏ အချက်အလက်", save: "သိမ်းမည်", saved: "သိမ်းပြီးပါပြီ",
    pw: "စကားဝှက် ပြောင်းရန်", cur: "လက်ရှိ စကားဝှက်", nw: "စကားဝှက်အသစ်", change: "စကားဝှက် ပြောင်းမည်", pwOk: "စကားဝှက် ပြောင်းပြီးပါပြီ", pwBad: "လက်ရှိ စကားဝှက် မှားနေပါသည် သို့မဟုတ် အသစ်သည် တိုလွန်းသည် (အနည်းဆုံး ၆ လုံး)။" }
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
  if (!u) { location.replace("index.html"); return; }
  try { const d = await db.collection("users").doc(u.uid).get(); me = d.exists ? { id: u.uid, ...d.data() } : null; } catch (e) { console.error(e); }
  if (!me || me.role !== "teacher") { location.replace(u.email === ADMIN_EMAIL ? "admin.html" : me && me.role === "student" ? "student.html" : "index.html"); return; }
  document.body.hidden = false; render();
  if (me.status === "inactive") { $("#view").innerHTML = `<ul class="group"><li class="empty"><div>${t("inactive")}</div></li></ul>`; return; }
  await load(); ready = true; render();
});

const docs = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
async function load() {
  try {
    const [pr, cs] = await Promise.all([db.collection("programs").get(), db.collection("classes").where("teacherId", "==", me.id).get()]);
    programs = docs(pr); classes = docs(cs);
    const ms = await Promise.all(classes.map(c => db.collection("memberships").where("classId", "==", c.id).get()));
    members = ms.flatMap(docs);
    ann = await loadAnnouncements(db, me, classes.map(c => c.id)); annSeenAt = annLast(me.id);
    const [mg, rp, pf] = await Promise.all([Promise.resolve(null),
      db.collection("reports").where("fromUid", "==", me.id).get().catch(() => null), db.collection("teacherProfiles").doc(me.id).get().catch(() => null)]);
    msgs = []; reports = rp ? docs(rp) : []; tp = pf && pf.exists ? pf.data() : {};
    subscribeMessages();
    try { const gd = await db.collection("siteContent").doc("guides").get(); guides = gd.exists ? gd.data() : {}; } catch (e) { console.warn(e); }
  } catch (e) { console.error(e); toast(t("loadFail")); }
}
async function classData(id) {
  if (cache[id]) return cache[id];
  const q = n => db.collection(n).where("classId", "==", id).get();
  const [ex, gr, at, mt] = await Promise.all([q("exams"), q("grades"), q("attendance"), q("materials")]);
  return cache[id] = { exams: docs(ex), grades: docs(gr), att: docs(at), mats: docs(mt) };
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

/* ---------- Router ---------- */
function render() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  if (!me || !ready) return;
  const token = ++rt, [v, id, tab] = (location.hash || "#classes").slice(1).split("/");
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === (v === "profile" ? "#profile" : v === "messages" ? "#messages" : v === "announcements" ? "#announcements" : "#classes")));
  const got = () => ann.filter(a => a.fromUid !== me.id && annIsLive(a)), nNew = annUnseen(me.id, got()), al = $('.tabs a[href="#announcements"]');
  if (al && nNew && v !== "announcements") { al.innerHTML = esc(al.textContent) + ` <span class="bell-count" role="status" aria-label="${nNew} ${esc(t("annNew"))}">${nNew}</span>`; }
  if (v === "announcements") { $("#title").textContent = t("announcements"); $("#view").innerHTML = announceHtml(); bindAnnounce(); annMarkSeen(me.id, got()); return; }
  if (v === "messages") { $("#title").textContent = t("messages"); $("#view").innerHTML = messagesHtml(); bindMessages(); return; }
  if (v === "profile") { $("#title").textContent = t("profile"); $("#view").innerHTML = profileHtml(); bindProfile(); return; }
  const c = v === "class" && classes.find(x => x.id === id);
  if (c) return renderClass(c, SUBS.includes(tab) ? tab : "att", token);
  $("#title").textContent = `${t("hi")}, ${first()}`;
  const totalStu = classes.reduce((a, c) => a + live(c).length, 0);   // teacher class overview
  $("#view").innerHTML = helpRow() + `<h3 class="sec">${t("classes")}</h3><ul class="group"><li class="item"><div class="grow"><b>${classes.length} ${t("classes")}</b><small>${totalStu} ${t("students")}</small></div></li></ul><ul class="group">${classes.slice().sort((a, b) => firstKey(a) - firstKey(b)).map(c => `
    <li class="item"><button type="button" class="go" data-go="${c.id}"><span class="grow"><b>${esc(cTitle(c))}</b>
    <small>${esc(scheduleLine(c, DAYS[lang], lang))} · ${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>${c["venue_" + lang] ? `<small>${esc(c["venue_" + lang])}</small>` : ""}
    <small>${live(c).length} ${t("students")}</small></span></button><span class="pill s-${c.status === "completed" ? "enrolled" : "active"}">${t(c.status === "completed" ? "completed" : "active")}</span></li>`).join("") || empty(t("noClass"))}</ul>`;
}
addEventListener("hashchange", render);
$("#view").addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) location.hash = `#class/${g.dataset.go}/att`;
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
const SUBS = ["att", "grades", "exams", "mat", "info"];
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
      <small>${fmt(e.date)} ${esc(e.time)}${e.venue ? " · " + esc(e.venue) : ""}</small>${safeUrl(e.link) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(e.link, "🔗 " + t("openLink"))}</div>` : ""}</div><button class="btn small danger" data-dele="${e.id}">${t("del")}</button></li>`).join("") || empty(t("noExams"));
    return `<ul class="group" style="margin-top:14px">${list}</ul>
      <form id="ef" class="group form" style="margin-top:14px" novalidate>
        <label><span>${t("title")}</span><input name="title"></label>
        <label><span>${t("date")}</span><input name="date" type="date"></label>
        <label><span>${t("time")}</span><input name="time" placeholder="7:00 PM"></label>
        <label><span>${t("place")}</span><input name="venue"></label>
        <label><span>${t("linkLbl")}</span><input name="link" placeholder="https://" inputmode="url" autocapitalize="none"></label></form>
      <button class="btn wide" id="eadd">${t("addExam")}</button>`;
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
        <label><span>${t("zoomUrl")}</span><input name="zoomUrl" placeholder="https://zoom.us/j/…" inputmode="url" autocapitalize="none" value="${esc(c.zoomUrl)}"></label></form>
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
    $$("[data-dele]").forEach(b => b.onclick = guard(async () => {
      if (!await confirmSheet(t("confirmDel"))) return;
      await db.collection("exams").doc(b.dataset.dele).delete(); d.exams = d.exams.filter(x => x.id !== b.dataset.dele); render();
    }));
    $("#eadd").onclick = guard(async () => {
      const f = $("#ef").elements; if (!f.title.value.trim() || !f.date.value) return toast(t("needExam"));
      if (f.link.value.trim() && !safeUrl(f.link.value)) return toast(t("badUrl"));
      const e = { classId: c.id, title: f.title.value.trim(), date: f.date.value, time: f.time.value.trim(), venue: f.venue.value.trim(), link: safeUrl(f.link.value) };
      const ref = await db.collection("exams").add(e); d.exams.push({ ...e, id: ref.id }); render();
    });
  },
  info(c,d) {
    $("#tsave").onclick = guard(async () => {
      const f = $("#tf").elements, sr = readSessions(f, SLT()); if (sr.error) return toast(sr.error);
      if ((f.telegramUrl.value.trim() && !safeUrl(f.telegramUrl.value)) || (f.zoomUrl.value.trim() && !safeUrl(f.zoomUrl.value))) return toast(t("badUrl"));
      const ch = { ...scheduleFields(sr.list, f.tz.value), venue_en: f.venue_en.value.trim(), venue_my: f.venue_my.value.trim() || f.venue_en.value.trim(), level: f.level.value };
      const priv = { telegramUrl: safeUrl(f.telegramUrl.value), zoomUrl: safeUrl(f.zoomUrl.value) };
      const b = db.batch();
      b.update(db.collection("classes").doc(c.id), { ...ch, ...priv, updatedAt: FV.serverTimestamp() });
      if (c.public && c.status !== "completed") b.update(db.collection("publicSchedule").doc(c.id), ch);   // keep the public timetable in step
      await b.commit(); Object.assign(c, ch, priv); toast(t("timeSaved")); render();
    });
  }
};

/* ---------- Materials (links to files hosted elsewhere) ---------- */
BODY.mat = (c, d) => {
   bindAttChart();
  const list = (d.mats || []).map(m => `<li class="item"><div class="grow"><b>${esc(m.title)}</b><small>${esc(m.url)}</small></div>${linkBtn(m.url, t("openLink"))}<button class="btn small danger" data-delm="${m.id}">${t("del")}</button></li>`).join("") || empty(t("noMat"));
  return `<p class="note" style="margin-top:14px">${t("matHelp")}</p><ul class="group">${list}</ul>
    <form id="mf" class="group form" style="margin-top:14px" novalidate>
      <label><span>${t("matTitle")}</span><input name="title" maxlength="150"></label>
      <label><span>${t("matUrl")}</span><input name="url" placeholder="https://" inputmode="url" autocapitalize="none"></label></form>
    <button class="btn wide" id="madd">${t("addMat")}</button>`;
};
BIND.mat = (c, d) => {
  $$("[data-delm]").forEach(b => b.onclick = guard(async () => {
    if (!await confirmSheet(t("confirmDel"))) return;
    await db.collection("materials").doc(b.dataset.delm).delete(); d.mats = d.mats.filter(m => m.id !== b.dataset.delm); render();
  }));
  $("#madd").onclick = guard(async () => {
    const f = $("#mf").elements, url = safeUrl(f.url.value);
    if (!f.title.value.trim() || !url) return toast(t("badUrl"));
    const m = { classId: c.id, title: f.title.value.trim(), url, createdAt: FV.serverTimestamp() };
    const ref = await db.collection("materials").add(m); d.mats.push({ ...m, id: ref.id }); render();
  });
};

let _unsubMsgs = null;
function subscribeMessages() {   // Phase 7b: real-time messages via onSnapshot
  if (_unsubMsgs) _unsubMsgs();
  _unsubMsgs = db.collection("messages").where("teacherId", "==", me.id).onSnapshot(s => { msgs = docs(s); if (ready) render(); }, e => console.error(e));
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

/* ---------- Messages to students and report to admin (real-time via onSnapshot; 7b) ---------- */
function threadList(c, sid) { return msgs.filter(m => m.classId === c.id && m.studentId === sid).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)); }
function messagesHtml() {
  const rows = classes.flatMap(c => live(c).map(m => ({ c, m, list: threadList(c, m.studentId) })))
    .sort((a, b) => ts((b.list[b.list.length - 1] || {}).createdAt) - ts((a.list[a.list.length - 1] || {}).createdAt));
  const items = rows.map(({ c, m, list }) => { const last = list[list.length - 1], n = unread(c.id + "_" + m.studentId, list, "teacher");
    return `<li class="item"><button type="button" class="go" data-thread="${c.id}|${m.studentId}"><span class="grow"><b>${esc(m.studentName)}</b><small>${esc(cTitle(c))}</small>${last ? `<small>${esc(last.text.slice(0, 60))}</small>` : ""}</span></button>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</li>`; }).join("") || empty(t("noStudentsMsg"));
  return `<p class="sub">${t("msgStudents")}</p><ul class="group">${items}</ul>${reportBlock(t, reports)}`;
}
function bindMessages() {
  bindReportBlock(db, me, t, reports, render, toast);
  $("#view").onclick = e => {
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
    <button class="btn ghost wide" id="pws">${t("change")}</button>`;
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
}

/* ---------- Announcements: read what the admin sent, and post to all students ---------- */
function announceHtml() {
  const got = ann.filter(a => a.fromUid !== me.id && annIsLive(a)), mine = ann.filter(a => a.fromUid === me.id);
  const list = (items, e) => `<ul class="group">${items.length ? items.join("") : empty(e)}</ul>`;
  return `<p class="sub">${t("annWrite")}</p><p class="note">${t("annHelp")}</p>
    <form id="af" class="group form" novalidate>
      <label><span>${t("annTitleLbl")}</span><input name="title" maxlength="120"></label>
      <label><span>${t("annMsgLbl")}</span><textarea name="text" rows="4" maxlength="2000"></textarea></label></form>
    <button class="btn wide" id="asend">${t("annSend")}</button>
    <p class="sub">${t("annReceived")}</p>${list(got.map(a => annItem(a, t, lang, annSeenAt, false)), t("annNone"))}
    <p class="sub">${t("annMine")}</p>${list(mine.map(a => annItem(a, t, lang, Infinity, true)), t("annNone"))}`;
}
function bindAnnounce() {
  $("#asend").onclick = async () => {
    const f = $("#af").elements, title = f.title.value.trim(), text = f.text.value.trim();
    if (!title || !text) return toast(t("annNeed"));
    const b = $("#asend"); b.disabled = true;
    const d = { title, text, audience: "students", fromUid: me.id, fromName: me.name, fromRole: "teacher", publishAt: FV.serverTimestamp(), createdAt: FV.serverTimestamp() };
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
