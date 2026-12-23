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
  en: { skip: "Skip to content", classes: "Classes", profile: "Profile", site: "Site", logout: "Log out", hi: "Hello", noClass: "No classes assigned to you yet.", students: "students",
    att: "Attendance", grades: "Grades", exams: "Exams", info: "Class", date: "Date", present: "Present", late: "Late", absent: "Absent", excused: "Excused",
    markAll: "Mark all present", saveAtt: "Save attendance", savedAtt: "Attendance saved", noMarks: "Mark at least one student first.", noStudents: "No students in this class yet.",
    student: "Student", title: "Title", score: "Score", outOf: "Out of", comment: "Comment", addGrade: "Add grade", noGrades: "No grades yet.", badScore: "Enter a title and a score between 0 and the maximum.",
    addExam: "Add exam", place: "Place", time: "Time", noExams: "No exams yet.", needExam: "An exam needs a title and a date.", day: "Day", placeEn: "Place (English)", placeMy: "Place (မြန်မာ)",
    saveTime: "Save time change", timeSaved: "Class time updated", rate: "Attendance", program: "Program", status: "Status", active: "Active", completed: "Completed",
    changeTime: "Change class time", roster: "Students", del: "Delete", confirmDel: "Delete this entry?", fail: "Something went wrong. Try again.", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", needTime: "Please enter the class time.",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed", pwBad: "Current password is wrong, or the new one is too short (minimum 6)." },
  my: { skip: "အကြောင်းအရာသို့ ကျော်သွားရန်", classes: "အတန်းများ", profile: "ကိုယ်ရေး", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်", hi: "မင်္ဂလာပါ", noClass: "သင့်ထံ အတန်း မပေးရသေးပါ။", students: "ဦး",
    att: "တက်ရောက်မှု", grades: "အမှတ်", exams: "စာမေးပွဲ", info: "အတန်း", date: "ရက်စွဲ", present: "တက်ရောက်", late: "နောက်ကျ", absent: "ပျက်ကွက်", excused: "ခွင့်ယူ",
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
  messages: "Messages", mat: "Materials", homework: "Homework", introVideo: "Intro video link", badUrl: "Links must start with https://", matTitle: "Title", matUrl: "Link", addMat: "Add material", noMat: "No materials yet.",
  matHelp: "Organize your class session by session. Create sessions, then add videos, PDFs, slides, or links directly inside each session.", linkLbl: "Link", linksTitle: "Class links", tgUrl: "Telegram group link", zoomUrl: "Zoom link",
  levelLbl: "Level", noLevel: "— not set —", newMsgs: "new", noStudentsMsg: "No students to message yet.", teachProfile: "Teaching profile (shown to your students)",
  introHelp: "A short intro video (about 50 seconds). Upload it to YouTube (unlisted), Facebook or Telegram and paste the link here.", msgStudents: "Message a student", openLink: "Open",
  addSession: "+ New session", editSession: "Edit session", sessionNum: "Session #", sessionTitleLbl: "Session title", sessionDateLbl: "Date (optional)", sessionDescLbl: "Notes (optional)",
  saveSession: "Save session", sessionSaved: "Session saved", needSessionTitle: "Please enter a session number (1+) and title.",
  confirmDelSession: "Delete this session? Any resources inside it will be moved to General resources so nothing is lost.",
  addResource: "+ Add resource", editResource: "Edit resource", resDescLbl: "Description (optional)", resSessionLbl: "Session", saveResource: "Save resource", resourceSaved: "Resource saved",
  moveUp: "Move up", moveDown: "Move down", edit: "Edit", cancel: "Cancel", noSessionsYet: "No sessions created yet. Add Session 1 to start building your curriculum.",
  subClasses: "{n} classes", subStudents: "{n} students", subAnn: "{n} announcements", subMessages: "{n} conversations", subProfile: "Login ID: {id}" });
Object.assign(T.my, COMMON_T.my, {
  messages: "မက်ဆေ့ချ်", mat: "ဖိုင်များ", homework: "အိမ်စာ", introVideo: "မိတ်ဆက်ဗီဒီယို လင့်ခ်", badUrl: "လင့်ခ်သည် https:// ဖြင့် စရပါမည်။", matTitle: "ခေါင်းစဉ်", matUrl: "လင့်ခ်", addMat: "ဖိုင် ထည့်မည်", noMat: "ဖိုင် မရှိသေးပါ။",
  matHelp: "အတန်းသင်ခန်းစာများကို Session အလိုက် စီစဉ်ပါ။ Session အသစ်ဖန်တီးပြီး Session တစ်ခုချင်းစီအတွင်း ဗီဒီယို၊ PDF၊ ဆလိုက်နှင့် လင့်ခ်များ ထည့်သွင်းနိုင်ပါသည်။", linkLbl: "လင့်ခ်", linksTitle: "အတန်း လင့်ခ်များ", tgUrl: "Telegram အဖွဲ့ လင့်ခ်", zoomUrl: "Zoom လင့်ခ်",
  levelLbl: "အဆင့်", noLevel: "— မသတ်မှတ်ရသေး —", newMsgs: "အသစ်", noStudentsMsg: "မက်ဆေ့ချ်ပို့ရန် ကျောင်းသား မရှိသေးပါ။", teachProfile: "သင်ကြားရေး ပရိုဖိုင် (ကျောင်းသားများ မြင်ရမည်)",
  introHelp: "မိတ်ဆက်ဗီဒီယို တိုတို (စက္ကန့် ၅၀ ခန့်)။ YouTube (unlisted)၊ Facebook သို့မဟုတ် Telegram သို့ တင်ပြီး လင့်ခ်ကို ဤနေရာတွင် ထည့်ပါ။", msgStudents: "ကျောင်းသားထံ မက်ဆေ့ချ်ပို့ရန်", openLink: "ဖွင့်မည်",
  addSession: "+ Session အသစ်", editSession: "Session ပြင်ရန်", sessionNum: "Session နံပါတ်", sessionTitleLbl: "Session ခေါင်းစဉ်", sessionDateLbl: "ရက်စွဲ (ရွေးချယ်စရာ)", sessionDescLbl: "မှတ်ချက် (ရွေးချယ်စရာ)",
  saveSession: "Session သိမ်းမည်", sessionSaved: "Session သိမ်းပြီးပါပြီ", needSessionTitle: "Session နံပါတ် (၁ နှင့်အထက်) နှင့် ခေါင်းစဉ် ထည့်ပါ။",
  confirmDelSession: "ဤ Session ကို ဖျက်မလား? အထဲရှိ ဖိုင်များကို မပျောက်စေရန် အထွေထွေ ဖိုင်များထဲသို့ ပြောင်းရွှေ့ပေးပါမည်။",
  addResource: "+ ဖိုင်ထည့်မည်", editResource: "ဖိုင်ပြင်ရန်", resDescLbl: "ဖော်ပြချက် (ရွေးချယ်စရာ)", resSessionLbl: "Session", saveResource: "ဖိုင် သိမ်းမည်", resourceSaved: "ဖိုင် သိမ်းပြီးပါပြီ",
  moveUp: "အပေါ်သို့ ရွှေ့ရန်", moveDown: "အောက်သို့ ရွှေ့ရန်", edit: "ပြင်မည်", cancel: "မလုပ်တော့ပါ", noSessionsYet: "Session မရှိသေးပါ။ သင်ခန်းစာ စတင်စီစဉ်ရန် Session 1 ကို ထည့်ပါ။",
  subClasses: "အတန်း {n} ခု", subStudents: "ကျောင်းသား {n} ဦး", subAnn: "ကြေညာချက် {n} ခု", subMessages: "စကားပြောမှု {n} ခု", subProfile: "အကောင့် ID- {id}" });
const t = k => T[lang][k] ?? k;

/* ---------- Theme, language, toast ---------- */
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
    const [mg, rp, pf] = await Promise.all([db.collection("messages").where("teacherId", "==", me.id).get().catch(() => null),
      db.collection("reports").where("fromUid", "==", me.id).get().catch(() => null), db.collection("teacherProfiles").doc(me.id).get().catch(() => null)]);
    msgs = mg ? docs(mg) : []; reports = rp ? docs(rp) : []; tp = pf && pf.exists ? pf.data() : {};
    try { const gd = await db.collection("siteContent").doc("guides").get(); guides = gd.exists ? gd.data() : {}; } catch (e) { console.warn(e); }
  } catch (e) { console.error(e); toast(t("loadFail"), "error"); }
}
async function classData(id) {
  if (cache[id]) return cache[id];
  const q = n => db.collection(n).where("classId", "==", id).get();
  const [ex, gr, at, mt, cs] = await Promise.all([q("exams"), q("grades"), q("attendance"), q("materials"), q("classSessions").catch(() => ({ docs: [] }))]);
  return cache[id] = { exams: docs(ex), grades: docs(gr), att: docs(at), mats: docs(mt), sessions: docs(cs) };
}
const lessonL = () => ({ play: t("playVideo"), material: t("materialItem"), sessionOf: t("sessionOf"), videoLesson: t("videoLesson"), lessonContents: t("lessonContents"), addedOn: t("addedOn"), open: t("openLink"), close: t("close"), inThisSession: t("inThisSession"), prevLesson: t("prevLesson"), nextLesson: t("nextLesson"), pdfDoc: t("pdfDoc"), slidesDoc: t("slidesDoc"), externalLink: t("externalLink") });
const resCountText = n => n === 1 ? t("resourceOne") : t("resourcesCount").replace("{n}", n);
function closeTeacherModal() { const m = $("#modal"); releaseTrap(m); m.hidden = true; m.innerHTML = ""; }
function openTeacherTheater(id) {
  let mat, d;
  for (const key of Object.keys(cache)) { const mats = cache[key].mats || [], found = mats.find(x => x.id === id); if (found) { mat = found; d = cache[key]; break; } }
  if (!mat || !d) return;
  const cur = buildCurriculum(d.sessions || [], d.mats || []);
  const list = cur.flat, grp = cur.groups.find(g => g.items.some(x => x.id === id));
  const c = classes.find(x => x.id === mat.classId), index = Math.max(0, list.findIndex(x => x.id === id)), m = $("#modal");
  const prevId = index > 0 ? list[index - 1].id : "", nextId = index < list.length - 1 ? list[index + 1].id : "";
  const sessionLabel = grp ? (grp.isGeneral ? t("generalResources") : t("sessionLabel").replace("{n}", grp.number) + (grp.title ? " · " + grp.title : "")) : "";
  m.innerHTML = lessonTheaterHtml({ title: mat.title, url: mat.url, description: mat.description || "", index, total: list.length, meta: c ? cTitle(c) : "", sessionLabel, date: when2(mat.createdAt), prevId, nextId, siblings: grp ? grp.items : [], currentId: mat.id, L: lessonL() });
  m.hidden = false;
  $("#theaterClose").onclick = closeTeacherModal;
  $("#mc").onclick = closeTeacherModal;
  $$("[data-theater-nav]", m).forEach(b => b.onclick = () => { if (b.dataset.theaterNav) openTeacherTheater(b.dataset.theaterNav); });
  trapFocus(m);
}

/* ---------- Helpers ---------- */
const cTitle = c => { const p = programs.find(x => x.id === c.programId); return (p ? p[lang] : "") + (c.label ? " - " + c.label : ""); };
const mem = c => members.filter(m => m.classId === c.id).sort((a, b) => (a.loginId || "").localeCompare(b.loginId || ""));
const live = c => mem(c).filter(m => m.status !== "completed");
const helpRow = () => safeUrl(guides.teacher) ? `<ul class="group" style="margin-bottom:6px"><li class="item go" tabindex="0" data-help="1"><div class="grow"><b>▶ ${t("help")}</b></div></li></ul>` : "";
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
  $$("[data-sound-toggle]").forEach(b => b.setAttribute("aria-label", t("sound_effects")));
  syncThemeBtn();
  if (!me || !ready) return;
  const token = ++rt, [v, id, tab] = (location.hash || "#classes").slice(1).split("/");
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === (v === "profile" ? "#profile" : v === "messages" ? "#messages" : v === "announcements" ? "#announcements" : "#classes")));
  const got = () => ann.filter(a => a.fromUid !== me.id && annIsLive(a)), nNew = annUnseen(me.id, got()), al = $('.tabs a[href="#announcements"]');
  if (al && nNew && v !== "announcements") al.textContent += ` (${nNew})`;
  syncTabCapsule();
  const setSub = txt => { const el = $("#pageSub"); if (el) el.textContent = txt || ""; };
  if (v === "announcements") { $("#title").textContent = t("announcements"); setSub(t("subAnn").replace("{n}", ann.filter(a => annIsLive(a)).length)); $("#view").innerHTML = announceHtml(); bindAnnounce(); annMarkSeen(me.id, got()); return; }
  if (v === "messages") { $("#title").textContent = t("messages"); setSub(t("subMessages").replace("{n}", classes.reduce((s, c) => s + live(c).length, 0))); $("#view").innerHTML = messagesHtml(); bindMessages(); return; }
  if (v === "profile") { $("#title").textContent = t("profile"); setSub(t("subProfile").replace("{id}", me.loginId || "—")); $("#view").innerHTML = profileHtml(); bindProfile(); return; }
  const c = v === "class" && classes.find(x => x.id === id);
  const stuLabel = n => lang === "en" && n === 1 ? "1 student" : `${n} ${t("students")}`;
  if (c) { setSub([scheduleLine(c, DAYS[lang], lang), stuLabel(live(c).length)].filter(Boolean).join(" · ")); return renderClass(c, SUBS.includes(tab) ? tab : "att", token); }
  $("#title").textContent = `${t("hi")}, ${first()}`;
  setSub(t("subClasses").replace("{n}", classes.length) + " · " + t("subStudents").replace("{n}", classes.reduce((s, c) => s + live(c).length, 0)));
  $("#view").innerHTML = helpRow() + `<ul class="group">${classes.slice().sort((a, b) => firstKey(a) - firstKey(b)).map(c => `
    <li class="item go" tabindex="0" data-go="${c.id}"><div class="grow"><b>${esc(cTitle(c))}</b>
    <small>${esc(scheduleLine(c, DAYS[lang], lang))} · ${esc(tzLabel(c.tz || DEFAULT_TZ))}</small>${c["venue_" + lang] ? `<small>${esc(c["venue_" + lang])}</small>` : ""}
    <small>${live(c).length} ${t("students")}</small></div><span class="pill s-${c.status === "completed" ? "enrolled" : "active"}">${t(c.status === "completed" ? "completed" : "active")}</span></li>`).join("") || empty(t("noClass"))}</ul>`;
}
addEventListener("hashchange", render);
$("#view").addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) location.hash = `#class/${g.dataset.go}/att`;
  const gs = e.target.closest("[data-goto-session]"), tv = e.target.closest("[data-theater]");
  if (gs) { $$(".outline-link").forEach(b => b.removeAttribute("aria-current")); gs.setAttribute("aria-current", "true"); const card = document.getElementById("session-" + gs.dataset.gotoSession); if (card) { card.scrollIntoView({ block: "start" }); const p = card.querySelector(".mini-video"); if (p) p.focus({ preventScroll: true }); } return; }
  if (tv) { openTeacherTheater(tv.dataset.theater); return; }
  if (e.target.closest("[data-help]")) {
    const m = $("#modal"); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${t("help")}</h3><div style="margin-top:12px">${videoBlock(guides.teacher, "▶ " + t("watch"))}</div><button class="link" id="mc">${t("close")}</button></div>`;
    m.hidden = false; trapFocus(m); $("#mc").onclick = () => { releaseTrap(m); m.hidden = true; m.innerHTML = ""; };
  }
});
$("#view").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList.contains("go")) e.target.click(); });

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
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(t("fail"), "error"); } };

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
    const list = d.grades.slice().sort((a, b) => (a.studentName || "").localeCompare(b.studentName || "")).map(g => `<li class="item grade-row"><div class="grow"><b>${esc(g.studentName)} · ${esc(g.title)}</b>
      <small>${esc(g.score)} / ${esc(g.max)} (${pctOf(g)}%)${g.comment ? " · " + esc(g.comment) : ""}</small></div><button class="btn small danger" data-delg="${g.id}">${t("del")}</button></li>`).join("") || empty(t("noGrades"));
    return `<ul class="group" style="margin-top:14px">${list}</ul>${m.length ? `
      <form id="gf" class="group form" style="margin-top:14px" novalidate>
        <label><span>${t("student")}</span><select name="student">${opts(m.map(x => [x.studentId, `${x.studentName} (${x.loginId})`]), "")}</select></label>
        <label><span>${t("title")}</span><input name="title"></label>
        <label><span>${t("score")}</span><input name="score" type="number" step="any" inputmode="decimal"></label>
        <label><span>${t("outOf")}</span><input name="max" type="number" step="any" value="100"></label>
        <label><span>${t("comment")}</span><input name="comment"></label></form>
      <button class="btn wide" id="gadd">${t("addGrade")}</button>` : ""}`;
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
      <ul class="group">${mem(c).map(m => `<li class="item roster-row"><div class="grow"><b>${esc(m.studentName)}</b><small>ID ${esc(m.loginId)}</small></div>
        <small class="roster-rate">${t("rate")}: ${rate(m)}</small></li>`).join("") || empty(t("noStudents"))}</ul>`;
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
      if (!Object.keys(records).length) return toast(t("noMarks"), "error");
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
      if (!confirm(t("confirmDel"))) return;
      await db.collection("grades").doc(b.dataset.delg).delete(); d.grades = d.grades.filter(g => g.id !== b.dataset.delg); render();
    }));
    const add = $("#gadd"); if (!add) return;
    add.onclick = guard(async () => {
      const f = $("#gf").elements, m = mem(c).find(x => x.studentId === f.student.value), score = parseFloat(f.score.value), max = parseFloat(f.max.value);
      if (!f.title.value.trim() || isNaN(score) || isNaN(max) || max <= 0 || score < 0 || score > max) return toast(t("badScore"), "error");
      const g = { classId: c.id, studentId: m.studentId, studentName: m.studentName, title: f.title.value.trim(), score, max, comment: f.comment.value.trim(), createdAt: FV.serverTimestamp() };
      const ref = await db.collection("grades").add(g); d.grades.push({ ...g, id: ref.id }); render();
    });
  },
  exams(c, d) {
    $$("[data-dele]").forEach(b => b.onclick = guard(async () => {
      if (!confirm(t("confirmDel"))) return;
      await db.collection("exams").doc(b.dataset.dele).delete(); d.exams = d.exams.filter(x => x.id !== b.dataset.dele); render();
    }));
    $("#eadd").onclick = guard(async () => {
      const f = $("#ef").elements; if (!f.title.value.trim() || !f.date.value) return toast(t("needExam"), "error");
      if (f.link.value.trim() && !safeUrl(f.link.value)) return toast(t("badUrl"), "error");
      const e = { classId: c.id, title: f.title.value.trim(), date: f.date.value, time: f.time.value.trim(), venue: f.venue.value.trim(), link: safeUrl(f.link.value) };
      const ref = await db.collection("exams").add(e); d.exams.push({ ...e, id: ref.id }); render();
    });
  },
  info(c,d) {
    bindAttChart();
    $("#tsave").onclick = guard(async () => {
      const f = $("#tf").elements, sr = readSessions(f, SLT()); if (sr.error) return toast(sr.error, "error");
      if ((f.telegramUrl.value.trim() && !safeUrl(f.telegramUrl.value)) || (f.zoomUrl.value.trim() && !safeUrl(f.zoomUrl.value))) return toast(t("badUrl"), "error");
      const ch = { ...scheduleFields(sr.list, f.tz.value), venue_en: f.venue_en.value.trim(), venue_my: f.venue_my.value.trim() || f.venue_en.value.trim(), level: f.level.value };
      const priv = { telegramUrl: safeUrl(f.telegramUrl.value), zoomUrl: safeUrl(f.zoomUrl.value) };
      const b = db.batch();
      b.update(db.collection("classes").doc(c.id), { ...ch, ...priv, updatedAt: FV.serverTimestamp() });
      if (c.public && c.status !== "completed") b.update(db.collection("publicSchedule").doc(c.id), ch);   // keep the public timetable in step
      await b.commit(); Object.assign(c, ch, priv); toast(t("timeSaved")); render();
    });
  }
};

/* ---------- Materials: true session-by-session curriculum builder ---------- */
const matUI = { sessionForm: null, resForm: null };   // sessionForm: null | "new" | sessionId ; resForm: null | { mode:"new"|"edit", sessionId, sessionNumber, matId }
BODY.mat = (c, d) => {
  const sessions = d.sessions || [], mats = d.mats || [], labels = lessonL();
  const curriculum = buildCurriculum(sessions, mats);
  const nextNum = sessions.length ? Math.max(...sessions.map(s => Number(s.sessionNumber) || 0)) + 1 : 1;

  const sessionFormHtml = () => {
    if (!matUI.sessionForm) return "";
    const editing = matUI.sessionForm !== "new" ? sessions.find(s => s.id === matUI.sessionForm) : null;
    return `<form id="sf" class="group form cur-form" novalidate>
      <div class="cur-form-head"><b>${esc(editing ? t("editSession") : t("addSession").replace("+ ", ""))}</b></div>
      <label><span>${esc(t("sessionNum"))}</span><input name="sessionNumber" type="number" min="1" max="200" step="1" value="${esc(editing ? editing.sessionNumber : nextNum)}"></label>
      <label><span>${esc(t("sessionTitleLbl"))}</span><input name="title" maxlength="150" value="${esc(editing ? editing.title : "")}"></label>
      <label><span>${esc(t("sessionDateLbl"))}</span><input name="date" type="date" value="${esc(editing ? editing.date || "" : "")}"></label>
      <label><span>${esc(t("sessionDescLbl"))}</span><textarea name="description" rows="2" maxlength="1000">${esc(editing ? editing.description || "" : "")}</textarea></label>
      <div class="cur-form-acts"><button type="button" class="btn small" id="ssave">${esc(t("saveSession"))}</button><button type="button" class="btn small ghost" id="scancel">${esc(t("cancel"))}</button></div>
    </form>`;
  };

  const resFormHtml = targetGroup => {
    const rf = matUI.resForm;
    if (!rf) return "";
    if (rf.mode === "new" && rf.groupKey !== targetGroup.id) return "";
    const editing = rf.mode === "edit" ? mats.find(m => m.id === rf.matId) : null;
    if (rf.mode === "edit" && (!editing || !targetGroup.items.some(x => x.id === editing.id))) return "";
    const sessOpts = [["", t("generalResources")], ...sessions.slice().sort((a, b) => (Number(a.sessionNumber) || 0) - (Number(b.sessionNumber) || 0)).map(s => [s.id, `${t("sessionLabel").replace("{n}", s.sessionNumber)} · ${s.title}`])];
    return `<form id="mf" class="group form cur-form" novalidate>
      <div class="cur-form-head"><b>${esc(editing ? t("editResource") : t("addResource").replace("+ ", ""))}</b></div>
      <label><span>${esc(t("matTitle"))}</span><input name="title" maxlength="150" value="${esc(editing ? editing.title : "")}"></label>
      <label><span>${esc(t("matUrl"))}</span><input name="url" placeholder="https://" inputmode="url" autocapitalize="none" value="${esc(editing ? editing.url : "")}"></label>
      <label><span>${esc(t("resDescLbl"))}</span><textarea name="description" rows="2" maxlength="500">${esc(editing ? editing.description || "" : "")}</textarea></label>
      ${sessions.length ? `<label><span>${esc(t("resSessionLbl"))}</span><select name="sessionId">${opts(sessOpts, editing ? (editing.sessionId || "") : (targetGroup.session ? targetGroup.session.id : ""))}</select></label>` : ""}
      <div class="cur-form-acts"><button type="button" class="btn small" id="madd">${esc(t("saveResource"))}</button><button type="button" class="btn small ghost" id="mcancel">${esc(t("cancel"))}</button></div>
    </form>`;
  };

  const resItemHtml = (m, i, total, groupKey) => {
    const rMeta = resourceMeta(m.url, labels);
    return `<div class="session-res">
      ${lessonPreviewHtml(m.id, m.url, m.title, labels)}
      <div class="session-info">
        <div class="session-facts">
          <span class="res-type-pill">${esc(rMeta.badge)}</span>
          <h5 class="res-title">${esc(m.title)}</h5>
          ${m.description ? `<p class="res-desc">${esc(m.description)}</p>` : ""}
          <small class="session-url">${esc(m.url)}</small>
        </div>
        <div class="rowlinks cur-res-acts">
          ${linkBtn(m.url, t("openLink"), "ghost")}
          <button type="button" class="btn small ghost" data-editm="${esc(m.id)}">${esc(t("edit"))}</button>
          ${total > 1 ? `<button type="button" class="icon-btn cur-move" data-movem="${esc(m.id)}" data-dir="-1" data-grp="${esc(groupKey)}" aria-label="${esc(t("moveUp"))}"${i === 0 ? " disabled" : ""}>↑</button><button type="button" class="icon-btn cur-move" data-movem="${esc(m.id)}" data-dir="1" data-grp="${esc(groupKey)}" aria-label="${esc(t("moveDown"))}"${i === total - 1 ? " disabled" : ""}>↓</button>` : ""}
          <button type="button" class="btn small danger" data-delm="${esc(m.id)}">${esc(t("del"))}</button>
        </div>
      </div>
    </div>`;
  };

  const sessionCard = g => {
    const kicker = g.isGeneral ? t("generalResources") : t("sessionLabel").replace("{n}", g.number);
    const heading = g.title || (g.isGeneral ? t("generalResources") : kicker);
    const headActs = g.session
      ? `<div class="cur-head-acts">
          <button type="button" class="btn small ghost" data-editsess="${esc(g.session.id)}">${esc(t("edit"))}</button>
          <button type="button" class="btn small danger" data-delsess="${esc(g.session.id)}">${esc(t("del"))}</button>
        </div>`
      : "";
    const addBtn = g.isGeneral && !g.session ? "" : `<button type="button" class="btn small" data-newres="${esc(g.id)}" data-snum="${esc(g.number)}" data-sid="${esc(g.session ? g.session.id : "")}">${esc(t("addResource"))}</button>`;
    const showNewForm = matUI.resForm && matUI.resForm.mode === "new" && matUI.resForm.groupKey === g.id;
    const body = g.items.length
      ? `<div class="session-resources">${g.items.map((m, i) => resItemHtml(m, i, g.items.length, g.id)).join("")}</div>`
      : `<div class="session-empty"><p>${esc(t("noMat"))}</p></div>`;
    return `<article class="session-card" id="session-${esc(g.id)}" data-session-card>
      <div class="session-head">
        <span class="res-n" aria-hidden="true">${g.isGeneral ? "•" : g.number}</span>
        <div class="grow">
          <p class="session-kicker">${esc(kicker)}</p>
          <h3 class="session-title">${esc(heading)}</h3>
          ${g.date ? `<small class="session-meta">${esc(fmt(g.date))}</small>` : ""}
          ${g.description ? `<p class="session-desc">${esc(g.description)}</p>` : ""}
        </div>
        ${headActs}
      </div>
      ${body}
      ${resFormHtml(g)}
      ${addBtn && !showNewForm ? `<div class="cur-sess-foot">${addBtn}</div>` : ""}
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
          <span class="outline-meta">${g.items.length || "0"}</span>
        </button></li>`;
      }).join("")}</ol>
      <div class="outline-actions"><button type="button" class="btn small wide" id="snew">${esc(t("addSession"))}</button></div>
    </details>
  </aside>`;

  const quickNewCard = !curriculum.groups.length
    ? `<ul class="group"><li class="empty"><div class="empty-copy"><b>${esc(t("noSessionsYet"))}</b></div></li></ul>
       ${matUI.resForm && matUI.resForm.mode === "new" && matUI.resForm.groupKey === "general" ? resFormHtml({ id: "general", session: null, items: [] }) : `<div class="cur-top-acts"><button type="button" class="btn small" id="snew2">${esc(t("addSession"))}</button><button type="button" class="btn small ghost" data-newres="general" data-snum="0" data-sid="">${esc(t("addResource"))}</button></div>`}`
    : `<div class="session-list">${curriculum.groups.map(sessionCard).join("")}</div>`;

  return `<div class="course-detail mat-detail">
    <p class="note" style="margin-top:14px">${esc(t("matHelp"))}</p>
    ${sessionFormHtml()}
    <div class="course-workspace">${outline}<div class="course-column">${quickNewCard}</div></div>
  </div>`;
};
BIND.mat = (c, d) => {
  d.sessions = d.sessions || [];
  d.mats = d.mats || [];
  const openNewSess = () => { matUI.sessionForm = "new"; matUI.resForm = null; render(); const f = $("#sf"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.elements.title.focus(); } };
  const snew = $("#snew"), snew2 = $("#snew2");
  if (snew) snew.onclick = openNewSess;
  if (snew2) snew2.onclick = openNewSess;

  const scancel = $("#scancel");
  if (scancel) scancel.onclick = () => { matUI.sessionForm = null; render(); };
  const ssave = $("#ssave");
  if (ssave) ssave.onclick = guard(async () => {
    const f = $("#sf").elements;
    const sessionNumber = parseInt(f.sessionNumber.value, 10);
    const title = f.title.value.trim();
    const date = f.date.value || "";
    const description = f.description.value.trim();
    if (!Number.isInteger(sessionNumber) || sessionNumber < 1 || sessionNumber > 200 || !title) return toast(t("needSessionTitle"), "error");
    if (matUI.sessionForm === "new") {
      const payload = { classId: c.id, sessionNumber, title, date, description, order: sessionNumber, createdAt: FV.serverTimestamp() };
      const ref = await db.collection("classSessions").add(payload);
      d.sessions.push({ ...payload, id: ref.id, createdAt: { ms: Date.now() } });
    } else {
      const sid = matUI.sessionForm;
      const patch = { sessionNumber, title, date, description, order: sessionNumber, updatedAt: FV.serverTimestamp() };
      await db.collection("classSessions").doc(sid).update(patch);
      const target = d.sessions.find(x => x.id === sid);
      if (target) Object.assign(target, patch);
    }
    matUI.sessionForm = null;
    toast(t("sessionSaved"));
    render();
  });

  $$("[data-editsess]").forEach(b => b.onclick = () => {
    matUI.sessionForm = b.dataset.editsess; matUI.resForm = null; render();
    const f = $("#sf"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.elements.title.focus(); }
  });
  $$("[data-delsess]").forEach(b => b.onclick = guard(async () => {
    if (!confirm(t("confirmDelSession"))) return;
    const sid = b.dataset.delsess;
    const batch = db.batch();
    batch.delete(db.collection("classSessions").doc(sid));
    d.mats.filter(m => m.sessionId === sid).forEach(m => {
      batch.update(db.collection("materials").doc(m.id), { sessionId: "", sessionNumber: 0, updatedAt: FV.serverTimestamp() });
      m.sessionId = ""; m.sessionNumber = 0;
    });
    await batch.commit();
    d.sessions = d.sessions.filter(s => s.id !== sid);
    render();
  }));

  $$("[data-newres]").forEach(b => b.onclick = () => {
    matUI.sessionForm = null;
    matUI.resForm = { mode: "new", groupKey: b.dataset.newres, sessionId: b.dataset.sid || "", sessionNumber: Number(b.dataset.snum) || 0 };
    render();
    const f = $("#mf"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.elements.title.focus(); }
  });
  $$("[data-editm]").forEach(b => b.onclick = () => {
    matUI.sessionForm = null;
    matUI.resForm = { mode: "edit", matId: b.dataset.editm };
    render();
    const f = $("#mf"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.elements.title.focus(); }
  });
  const mcancel = $("#mcancel");
  if (mcancel) mcancel.onclick = () => { matUI.resForm = null; render(); };

  const madd = $("#madd");
  if (madd) madd.onclick = guard(async () => {
    const f = $("#mf").elements, url = safeUrl(f.url.value), title = f.title.value.trim(), description = (f.description ? f.description.value.trim() : "");
    if (!title || !url) return toast(t("badUrl"), "error");
    const rf = matUI.resForm;
    const chosenSid = f.sessionId ? f.sessionId.value : (rf.sessionId || "");
    const chosenSess = chosenSid ? d.sessions.find(s => s.id === chosenSid) : null;
    const sNum = chosenSess ? Number(chosenSess.sessionNumber) || 0 : (rf.mode === "new" ? (Number(rf.sessionNumber) || 0) : 0);
    if (rf.mode === "edit") {
      const patch = { title, url, description, sessionId: chosenSid, sessionNumber: sNum, updatedAt: FV.serverTimestamp() };
      await db.collection("materials").doc(rf.matId).update(patch);
      const target = d.mats.find(m => m.id === rf.matId);
      if (target) Object.assign(target, patch);
    } else {
      const siblings = d.mats.filter(m => (chosenSid ? m.sessionId === chosenSid : (!m.sessionId && (Number(m.sessionNumber) || 0) === sNum)));
      const nextOrder = siblings.length ? Math.max(...siblings.map(x => typeof x.order === "number" ? x.order : 0)) + 1 : 0;
      const m = { classId: c.id, title, url, description, sessionId: chosenSid, sessionNumber: sNum, order: nextOrder, createdAt: FV.serverTimestamp() };
      const ref = await db.collection("materials").add(m);
      d.mats.push({ ...m, id: ref.id, createdAt: { ms: Date.now() } });
    }
    matUI.resForm = null;
    toast(t("resourceSaved"));
    render();
  });

  $$("[data-movem]").forEach(b => b.onclick = guard(async () => {
    const id = b.dataset.movem, dir = Number(b.dataset.dir), gKey = b.dataset.grp;
    const cur = buildCurriculum(d.sessions, d.mats);
    const grp = cur.groups.find(g => g.id === gKey); if (!grp) return;
    const list = grp.items.slice(), idx = list.findIndex(x => x.id === id), swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    const tmp = list[idx]; list[idx] = list[swapIdx]; list[swapIdx] = tmp;
    const batch = db.batch();
    list.forEach((m, i) => {
      batch.update(db.collection("materials").doc(m.id), { order: i, updatedAt: FV.serverTimestamp() });
      m.order = i;
    });
    await batch.commit();
    render();
  }));

  $$("[data-delm]").forEach(b => b.onclick = guard(async () => {
    if (!confirm(t("confirmDel"))) return;
    await db.collection("materials").doc(b.dataset.delm).delete(); d.mats = d.mats.filter(m => m.id !== b.dataset.delm); render();
  }));
};

/* ---------- Messages to students and report to admin (not real time) ---------- */
function threadList(c, sid) { return msgs.filter(m => m.classId === c.id && m.studentId === sid).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)); }
function messagesHtml() {
  const rows = classes.flatMap(c => live(c).map(m => ({ c, m, list: threadList(c, m.studentId) })))
    .sort((a, b) => ts((b.list[b.list.length - 1] || {}).createdAt) - ts((a.list[a.list.length - 1] || {}).createdAt));
  const items = rows.map(({ c, m, list }) => { const last = list[list.length - 1], n = unread(c.id + "_" + m.studentId, list, "teacher");
    return `<li class="item go" tabindex="0" data-thread="${c.id}|${m.studentId}"><div class="grow"><b>${esc(m.studentName)}</b><small>${esc(cTitle(c))}</small>${last ? `<small>${esc(last.text.slice(0, 60))}</small>` : ""}</div>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</li>`; }).join("") || empty(t("noStudentsMsg"));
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
addEventListener("keydown", e => { if (e.key === "Escape") { const m = $("#modal"); releaseTrap(m); m.hidden = true; m.innerHTML = ""; } });
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") { releaseTrap(e.target); e.target.hidden = true; e.target.innerHTML = ""; } });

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
    if (f.introVideo.value.trim() && !safeUrl(f.introVideo.value)) return toast(t("badUrl"), "error");
    const prof = { name: me.name, about: d.about.slice(0, 1000), introVideo: safeUrl(f.introVideo.value), updatedAt: FV.serverTimestamp() };
    await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() });
    await db.collection("teacherProfiles").doc(me.id).set(prof);   // the part your students can see
    Object.assign(me, d); tp = prof; toast(t("saved"));
  });
  $("#pws").onclick = async () => {
    const f = $("#pwf").elements, u = auth.currentUser;
    if (f.nw.value.length < 6) return toast(t("pwBad"), "error");
    try {
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, f.cur.value));
      await u.updatePassword(f.nw.value); $("#pwf").reset(); toast(t("pwOk"));
    } catch (e) { console.error(e); toast(t("pwBad"), "error"); }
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
    if (!title || !text) return toast(t("annNeed"), "error");
    const b = $("#asend"); b.disabled = true;
    const d = { title, text, audience: "students", fromUid: me.id, fromName: me.name, fromRole: "teacher", publishAt: FV.serverTimestamp(), createdAt: FV.serverTimestamp() };
    try {
      const ref = await db.collection("announcements").add(d), now = { ms: Date.now() };
      ann.unshift({ id: ref.id, ...d, publishAt: now, createdAt: now }); toast(t("annSent")); render();
    } catch (e) { console.error(e); toast(t("fail"), "error"); b.disabled = false; }
  };
  $$("[data-ann-del]").forEach(b => b.onclick = async () => {
    if (!confirm(t("annConfirmDel"))) return;
    try { await db.collection("announcements").doc(b.dataset.annDel).delete(); ann = ann.filter(a => a.id !== b.dataset.annDel); render(); }
    catch (e) { console.error(e); toast(t("fail"), "error"); }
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
