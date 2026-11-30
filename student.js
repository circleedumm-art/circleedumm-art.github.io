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
let ann = [], annSeenAt = 0, programs = [], rows = [], exams = [], grades = [], entries = [], materials = [], tprof = {}, msgs = [], reports = [], reviews = [], guides = {};

const DAYS = {
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  my: ["တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ", "တနင်္ဂနွေ"]
};
const T = {
  en: { skip: "Skip to main content", classes: "Classes", schedule: "Schedule", progress: "Progress", messages: "Messages", profile: "Profile", quizzes: "Quizzes", site: "Site", logout: "Log out",
    hi: "Hello", enrolled: "Enrolled", completed: "Completed", noClass: "No classes yet. The admin will add you to a class.",
    week: "Weekly timetable", exams: "Exams", noExam: "No exams scheduled.", grades: "Grades", certs: "Certificates", noGrade: "No grades yet.",
    noCert: "No certificates yet. They appear here when you complete a class.", view: "View certificate", print: "Download / Print as PDF",
    name: "Name", id: "Login ID", email: "Email", phone: "Phone", location: "Location", about: "About me", mine: "My details", save: "Save", saved: "Saved",
    pw: "Change password", cur: "Current password", nw: "New password", change: "Change password", pwOk: "Password changed",
    pwBad: "Current password is wrong, or the new one is too short (minimum 6).", loadFail: "Could not load some of your data.",
    inactive: "Your account is inactive. Please contact the CLC admin.", cert: "Certificate of Completion", certify: "This certifies that", done: "has successfully completed",
    date: "Date", no: "Certificate no.", material: "Material", open: "Open", noAtt: "No attendance recorded yet.", examLink: "Exam link",
    teacherProfile: "Teacher profile", watchIntro: "Watch intro video", noIntro: "No intro video yet.", noAbout: "No introduction yet.",
    msgTeacher: "Message your teacher", noThreads: "You have no teacher to message yet.", newMsgs: "new", lastMsg: "Last", sessions: "sessions",
    sa_explore: "Explore other classes", sa_note: "Already a CLC student? Apply for a class you have not attended.", sa_find: "Find a class",
    sa_apply: "Apply", sa_again: "Apply again", sa_title: "Apply for another class", sa_none: "No additional public classes are available.",
    sa_sent: "Application sent to CLC for review.", sa_loadFail: "Could not load classes. Please try again.", sa_subFail: "Could not submit application. Please try again.",
    sa_sched: "Schedule to be confirmed", sa_free: "Free", sa_mmk: "MMK",
    classFee: "Class fee", paid: "Paid", balance: "Balance", free: "Free", mmk: "MMK",
    today: "Today / Next", next: "Next", deadlines: "Deadlines", streak: "Attendance", noDeadlines: "No upcoming exams or deadlines." },
  my: { skip: "အဓိကအကြောင်းအရာသို့ ကျော်သွားရန်", classes: "အတန်းများ", schedule: "အချိန်ဇယား", progress: "တိုးတက်မှု", messages: "မက်ဆေ့ချ်", profile: "ကိုယ်ရေး", quizzes: "ဉာဏ်စမ်းများ", site: "ဝက်ဘ်ဆိုက်", logout: "ထွက်မည်",
    hi: "မင်္ဂလာပါ", enrolled: "တက်ရောက်နေသော", completed: "ပြီးဆုံးသော", noClass: "အတန်း မရှိသေးပါ။ အက်ဒမင်က အတန်းထဲ ထည့်ပေးပါမည်။",
    week: "အပတ်စဉ် အချိန်ဇယား", exams: "စာမေးပွဲများ", noExam: "စာမေးပွဲ မရှိသေးပါ။", grades: "အမှတ်များ", certs: "လက်မှတ်များ", noGrade: "အမှတ် မရှိသေးပါ။",
    noCert: "လက်မှတ် မရှိသေးပါ။ အတန်းပြီးဆုံးသောအခါ ဤနေရာတွင် ပေါ်ပါမည်။", view: "လက်မှတ်ကြည့်မည်", print: "PDF သိမ်းရန် / ပရင့်ထုတ်ရန်",
    name: "အမည်", id: "ID", email: "အီးမေးလ်", phone: "ဖုန်း", location: "နေရပ်", about: "ကိုယ်ပိုင်အကြောင်း", mine: "ကျွန်ုပ်၏ အချက်အလက်", save: "သိမ်းမည်", saved: "သိမ်းပြီးပါပြီ",
    pw: "စကားဝှက် ပြောင်းရန်", cur: "လက်ရှိ စကားဝှက်", nw: "စကားဝှက်အသစ်", change: "စကားဝှက် ပြောင်းမည်", pwOk: "စကားဝှက် ပြောင်းပြီးပါပြီ",
    pwBad: "လက်ရှိ စကားဝှက် မှားနေပါသည် သို့မဟုတ် အသစ်သည် တိုလွန်းသည် (အနည်းဆုံး ၆ လုံး)။", loadFail: "အချက်အလက် အချို့ ဖတ်မရပါ။",
    inactive: "သင့်အကောင့်ကို ရပ်ဆိုင်းထားပါသည်။ CLC အက်ဒမင်ကို ဆက်သွယ်ပါ။", cert: "ပြီးဆုံးကြောင်း လက်မှတ်", certify: "ဤလက်မှတ်ဖြင့် ထောက်ခံပါသည်", done: "သည် အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါသည်",
    date: "ရက်စွဲ", no: "လက်မှတ်အမှတ်", material: "သင်ခန်းစာ ဖိုင်", open: "ဖွင့်မည်", noAtt: "တက်ရောက်မှု မှတ်တမ်း မရှိသေးပါ။", examLink: "စာမေးပွဲ လင့်ခ်",
    teacherProfile: "ဆရာ ပရိုဖိုင်", watchIntro: "မိတ်ဆက်ဗီဒီယို ကြည့်မည်", noIntro: "မိတ်ဆက်ဗီဒီယို မရှိသေးပါ။", noAbout: "မိတ်ဆက် မရှိသေးပါ။",
    msgTeacher: "ဆရာထံ မက်ဆေ့ချ်ပို့ရန်", noThreads: "မက်ဆေ့ချ်ပို့ရန် ဆရာ မရှိသေးပါ။", newMsgs: "အသစ်", lastMsg: "နောက်ဆုံး", sessions: "ကြိမ်",
    sa_explore: "အခြား အတန်းများကြည့်ရန်", sa_note: "CLC ကျောင်းသားဖြစ်ပြီးသလား။ မတက်ရသေးသော အတန်းသို့ လျှောက်ထားပါ။", sa_find: "အတန်း ရှာရန်",
    sa_apply: "လျှောက်မည်", sa_again: "ပြန်လျှောက်မည်", sa_title: "အခြား အတန်းသို့ လျှောက်ထားရန်", sa_none: "ရရှိနိုင်သော အခြား အတန်း မရှိပါ။",
    sa_sent: "လျှောက်လွှာ CLC သို့ ပို့ပြီးပါပြီ၊ စစ်ဆေးနေပါသည်။", sa_loadFail: "အတန်းများ ဖွင့်မရပါ။ ပြန်ကြိုးစားပါ။", sa_subFail: "လျှောက်ထားမရပါ။ ပြန်ကြိုးစားပါ။",
    sa_sched: "အချိန်ဇယား မသတ်မှတ်ရသေးပါ", sa_free: "အခမဲ့", sa_mmk: "ကျပ်",
    classFee: "အတန်းကြေး", paid: "ပေးချေပြီး", balance: "ကျန်ရှိ", free: "အခမဲ့", mmk: "ကျပ်",
    today: "ယနေ့ / နောက်တစ်ခု", next: "နောက်", deadlines: "သတ်မှတ်ရက်များ", streak: "တက်ရောက်မှု", noDeadlines: "လာမည့် စာမေးပွဲ/သတ်မှတ်ရက် မရှိပါ။" }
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
  if (!u) { location.replace("index.html"); return; }
  try { const d = await db.collection("users").doc(u.uid).get(); me = d.exists ? { id: u.uid, ...d.data() } : null; } catch (e) { console.error(e); }
  if (!me || me.role !== "student") { location.replace(u.email === ADMIN_EMAIL ? "admin.html" : me && me.role === "teacher" ? "teacher.html" : "index.html"); return; }
  document.body.hidden = false; render();
  if (me.status === "inactive") { $("#view").innerHTML = `<ul class="group"><li class="empty"><div>${t("inactive")}</div></li></ul>`; return; }
  await load(); ready = true; render();
});

const docs = s => s ? s.docs.map(d => ({ id: d.id, ...d.data() })) : [];
const safe = p => p.catch(e => { console.error(e); return null; });
async function load() {
  const [pr, mm, en, ms, rp] = await Promise.all([
    safe(db.collection("programs").get()), safe(db.collection("memberships").where("studentId", "==", me.id).get()),
    safe(db.collection("attendanceEntries").where("studentId", "==", me.id).get()), Promise.resolve(null),
    safe(db.collection("reports").where("fromUid", "==", me.id).get())
  ]);
  programs = docs(pr); entries = docs(en); msgs = []; reports = docs(rp);
  subscribeMessages();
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
  ann = await loadAnnouncements(db, me, rows.map(r => r.c.id)); annSeenAt = annLast(me.id);
  const tids = [...new Set(rows.map(r => r.c.teacherId).filter(Boolean))];
  await Promise.all(tids.map(async id => { const d = await safe(db.collection("teacherProfiles").doc(id).get()); if (d && d.exists) tprof[id] = d.data(); }));
}

let _unsubMsgs = null;
function subscribeMessages() {   // Phase 7b: real-time messages via onSnapshot
  if (_unsubMsgs) _unsubMsgs();
  _unsubMsgs = db.collection("messages").where("studentId", "==", me.id).onSnapshot(s => { msgs = docs(s); if (ready) render(); }, e => console.error(e));
  // read receipts: mark messages from teacher as read (additive readAt)
  _unsubMsgsRead = db.collection("messages").where("studentId", "==", me.id).where("from", "==", "teacher").onSnapshot(s => {
    s.docs.forEach(d => { const m = d.data(); if (!m.readAt) d.ref.update({ readAt: FV.serverTimestamp() }).catch(() => {}); }); }, e => console.error(e));
}
let _unsubMsgsRead = null;

/* ---------- Helpers ---------- */
const cTitle = c => { const p = programs.find(x => x.id === c.programId); return (p ? p[lang] : "") + (c.label ? " - " + c.label : ""); };
const fmt = d => { const x = d && d.toDate ? d.toDate() : new Date(String(d).length === 10 ? d + "T00:00" : d); return isNaN(x) ? "" : x.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const li = inner => `<li class="item">${inner}</li>`;
const group = (h, items, e) => `${h ? `<p class="sub">${h}</p>` : ""}<ul class="group">${items.length ? items.join("") : `<li class="empty"><div>${e}</div></li>`}</ul>`;
const byDay = (a, b) => firstKey(a.c) - firstKey(b.c);
// The session in the student's own time zone, shown only when it differs from the class time zone.
const yourTime = (s, c) => { const l = localSession(s, c.tz || DEFAULT_TZ); return l ? `<small>${t("yourTime")}: ${DAYS[lang][l.day]} ${fmt12(l.start)} – ${fmt12(l.end)} (${l.offset})</small>` : ""; };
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
const VIEW = {
  today() {   // "Today / Next" home
    const active = rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed");
    const next = nextSession(active), todayStr = new Date().toLocaleDateString("en-CA");
    const nextRow = next ? [li(`<div class="grow"><b>${esc(cTitle(next.r.c))}</b><span class="when">${esc(whenText(next.r.c, DAYS[lang], lang))}</span><small>${esc(next.r.c["venue_" + lang] || "")}</small></div>`)] : [];
    const due = exams.slice().filter(e => String(e.date) >= todayStr).sort((a, b) => String(a.date).localeCompare(String(b.date))).map(e =>
      li(`<div class="grow"><b>${esc(e.title)}</b><small>${fmt(e.date)} ${esc(e.time || "")}</small></div>`));
    return `<h3 class="sec">${t("next")}</h3>` + group("", nextRow, t("noClass")) +
      `<h3 class="sec">${t("deadlines")}</h3>` + group("", due, t("noDeadlines")) +
      `<h3 class="sec">${t("streak")}</h3><ul class="group">${active.map(r => { const st = statsFor(r.c.id);
        return li(`<div class="grow"><b>${esc(cTitle(r.c))}</b>${pctBar(st.pct)}</div><b>${st.pct === null ? "–" : st.pct + "%"}</b>`); }).join("") || `<li class="empty"><div>${t("noClass")}</div></li>`}</ul>`;
  },
  classes() {
    const card = r => {
      const c = r.c, done = r.m.status === "completed", lv = levelText(c.level, lang), mats = materials.filter(x => x.classId === c.id);
      return `<p class="sub">${esc(cTitle(c))}</p><ul class="group">
        ${li(`<div class="grow"><small>${esc(scheduleLine(c, DAYS[lang], lang))}</small><small>${esc(tzLabel(c.tz || DEFAULT_TZ))}</small><small>${t("classFee")}: ${Number(c.priceMMK || 0) === 0 ? t("free") : Number(c.priceMMK).toLocaleString() + " " + t("mmk")} · ${t("paid")}: ${Number(r.m.paidMMK || 0).toLocaleString()} ${t("mmk")} · ${t("balance")}: ${Math.max(0, Number(c.priceMMK || 0) - Number(r.m.paidMMK || 0)).toLocaleString()} ${t("mmk")}</small>${c.startDate ? `<small>${esc(durationText(c, lang))}</small>` : ""}${sessionsOf(c).map(x => yourTime(x, c)).join("")}${c["venue_" + lang] ? `<small>${esc(c["venue_" + lang])}</small>` : ""}${done ? `<small>${t("completed")}: ${fmt(r.m.completedAt)}</small>` : ""}</div>${lv ? `<span class="pill s-enrolled">${esc(lv)}</span>` : ""}`)}
        ${c.teacherId ? `<li class="item"><button type="button" class="go" data-teacher="${c.teacherId}"><span class="grow"><small>${t("teacher")}</small><b>${esc(c.teacherName || "")}</b></span></button></li>` : ""}
        ${!done && (safeUrl(c.telegramUrl) || safeUrl(c.zoomUrl)) ? li(`<div class="rowlinks">${linkBtn(c.telegramUrl, "✈️ " + t("tg"), "")}${linkBtn(c.zoomUrl, "🎥 " + t("zoom"), "")}</div>`) : ""}
        ${mats.map(m => li(`<div class="grow"><small>📎 ${t("material")}</small><b>${esc(m.title)}</b></div>${linkBtn(m.url, t("open"))}`)).join("")}</ul>`;
    };
    const en = rows.filter(r => r.m.status !== "completed").sort(byDay), co = rows.filter(r => r.m.status === "completed");
    return helpRow() + (en.length ? `<h3 class="sec">${t("enrolled")}</h3>` + en.map(card).join("") : group("", [], t("noClass"))) + (co.length ? `<h3 class="sec">${t("completed")}</h3>` + co.map(card).join("") : "");
  },
  schedule() {
    const act = rows.filter(r => r.m.status !== "completed" && r.c.status !== "completed").sort(byDay);
    const wk = act.map(r => `<li class="cls"><div class="c"><b>${esc(cTitle(r.c))}</b><span class="when">${esc(whenText(r.c, DAYS[lang], lang))}</span>
      <small>${esc(r.c["venue_" + lang] || "")}</small><small>${esc(tzLabel(r.c.tz || DEFAULT_TZ))}</small>${sessionsOf(r.c).map(x => yourTime(x, r.c)).join("")}
      ${safeUrl(r.c.zoomUrl) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(r.c.zoomUrl, "🎥 " + t("zoom"), "")}</div>` : ""}</div></li>`);
    const today = new Date().toLocaleDateString("en-CA");
    const ex = exams.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(e => {
      const r = rows.find(x => x.c.id === e.classId);
      return li(`<div class="grow"><b>${esc(e.title)}</b><small>${esc(r ? cTitle(r.c) : "")}</small><small>${fmt(e.date)} ${esc(e.time || "")}${e.venue ? " · " + esc(e.venue) : ""}</small>
        ${safeUrl(e.link) ? `<div class="rowlinks" style="margin-top:6px">${linkBtn(e.link, "🔗 " + t("examLink"), "")}</div>` : ""}</div>${e.date < today ? `<span class="pill">✓</span>` : ""}`);
    });
    return group(t("week"), wk, t("noClass")) + group(t("exams"), ex, t("noExam"));
  },
  progress() {
    const att = rows.map(r => {
      const s = statsFor(r.c.id);
      return `<li class="att">${donut(s)}<div class="grow"><b>${esc(cTitle(r.c))}</b>${pctBar(s.pct)}
        ${s.total ? `<small>${t("present")} ${s.present} · ${t("late")} ${s.late} · ${t("absent")} ${s.absent} · ${t("excused")} ${s.excused}</small>` : `<small>${t("noAtt")}</small>`}</div></li>`;
    });
    const gb = rows.map(r => {
      const g = grades.filter(x => x.classId === r.c.id);
      return g.length ? group(esc(cTitle(r.c)), [li(`<div class="grow"><b>${t("overall")}</b>${pctBar(gradePct(g))}</div><b>${gradePct(g)}%</b>`), ...g.map(x => li(`<div class="grow"><b>${esc(x.title)}</b>${x.comment ? `<small>${esc(x.comment)}</small>` : ""}</div>
        <b>${esc(x.score)} / ${esc(x.max)}</b><span class="pill">${pctOf(x)}%</span>`))], "") : "";
    }).join("");
    const certs = rows.filter(r => r.m.status === "completed").map(r => { const rv = reviews.some(x => x.classId === r.c.id);
      return li(`<div class="grow"><b>${esc(cTitle(r.c))}</b><small>${fmt(r.m.completedAt)}</small>${rv ? "" : `<small>${t("reviewNeed")}</small>`}</div>
        ${rv ? `<button class="btn small" data-cert="${r.m.id}">${t("view")}</button>` : `<button class="btn small" data-review="${r.c.id}">${t("reviewBtn")}</button>`}`); });
    // Phase 7e: attendance history + progress trend (existing attendanceEntries; no new collection; no rules)
    const hist = entries.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 30).map(e => {
      const r = rows.find(x => x.c.id === e.classId); return li(`<div class="grow"><b>${fmt(e.date)}</b><small>${esc(r ? cTitle(r.c) : "")}</small></div><span class="pill att-s-${esc(e.status)}">${esc(t(e.status))}</span>`); });
    const overall = attStats(entries.map(e => e.status));
    return `<h3 class="sec">${t("attendance")}</h3>${group("", att, t("noClass"))}
      <p class="sub">${t("streak")}</p><ul class="group"><li class="item"><div class="grow"><b>${t("overall")}</b>${pctBar(overall.pct)}</div><b>${overall.pct === null ? "–" : overall.pct + "%"}</b></li></ul>
      <p class="sub">${t("history")}</p>${group("", hist, t("noAtt"))}
      <h3 class="sec">${t("grades")}</h3>${gb || group("", [], t("noGrade"))}<h3 class="sec">${t("certs")}</h3>${group("", certs, t("noCert"))}`;
  },
  announcements() {
    const live = ann.filter(a => annIsLive(a));
    return group("", live.map(a => annItem(a, t, lang, annSeenAt, false)), t("annNone"));
  },
  messages() {
    const th = rows.filter(r => r.c.teacherId).map(r => {
      const list = msgs.filter(m => m.classId === r.c.id).sort((a, b) => ts(a.createdAt) - ts(b.createdAt)), last = list[list.length - 1], n = unread(r.c.id, list, "student");
      return `<li class="item"><button type="button" class="go" data-thread="${r.c.id}"><span class="grow"><b>${esc(r.c.teacherName || t("teacher"))}</b><small>${esc(cTitle(r.c))}</small>${last ? `<small>${esc(last.text.slice(0, 60))}</small>` : ""}</span></button>${n ? `<span class="pill s-pending">${n} ${t("newMsgs")}</span>` : ""}</li>`;
    });
    return `${group(t("msgTeacher"), th, t("noThreads"))}${reportBlock(t, reports)}`;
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
      <button class="btn ghost wide" id="pws">${t("change")}</button>`;
  }
};

function render() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  if (!me || !ready) return;
  const h = (location.hash || "#classes").slice(1), v = VIEW[h] ? h : "classes";
  $$(".tabs a").forEach(a => a.setAttribute("aria-current", a.hash === "#" + v));
  const nNew = annUnseen(me.id, ann.filter(a => annIsLive(a))), al = $('.tabs a[href="#announcements"]');
  if (al && nNew && v !== "announcements") { al.innerHTML = esc(al.textContent) + ` <span class="bell-count" role="status" aria-label="${nNew} ${esc(t("annNew"))}">${nNew}</span>`; }
  $("#title").textContent = v === "classes" ? `${t("hi")}, ${me.name.split(" ")[0]}` : t(v);
  const view = $("#view"); view.setAttribute("aria-busy", "true"); view.innerHTML = VIEW[v](); view.setAttribute("aria-busy", "false");
  if (v === "announcements") annMarkSeen(me.id, ann.filter(a => annIsLive(a)));
  if (v === "profile") bindProfile();
  if (v === "messages") bindReportBlock(db, me, t, reports, render, toast);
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
  const tb = e.target.closest("[data-teacher]"), th = e.target.closest("[data-thread]"), cb = e.target.closest("[data-cert]"), hb = e.target.closest("[data-help]"), rb = e.target.closest("[data-review]");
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
    try { await db.collection("users").doc(me.id).update({ ...d, updatedAt: FV.serverTimestamp() }); Object.assign(me, d); toast(t("saved")); }
    catch (e) { console.error(e); toast(t("fail")); }
  };
  $("#pws").onclick = async () => {
    const f = $("#pwf").elements, u = auth.currentUser;
    if (f.nw.value.length < 6) return toast(t("pwBad"));
    try {
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, f.cur.value));
      await u.updatePassword(f.nw.value); $("#pwf").reset(); toast(t("pwOk"));
    } catch (e) { console.error(e); toast(t("pwBad")); }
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
    if (!rating || text.length < 10) return toast(t("reviewShort"));
    const d = { classId: cid, programId: r.c.programId || "", studentId: me.id, studentName: me.name, rating, text, allowPublic: $("#rvp").checked, status: "pending", createdAt: FV.serverTimestamp() };
    try { await db.collection("reviews").doc(`${cid}_${me.id}`).set(d); reviews.push({ ...d, createdAt: { ms: Date.now() } }); closeModal(); toast(t("reviewThanks")); render(); }
    catch (e) { console.error(e); toast(t("fail")); }
  };
}
