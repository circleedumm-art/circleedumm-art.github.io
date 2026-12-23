/* Shared helpers for the website, student, teacher and admin pages (loaded before each page's own script). */

const _esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SITE_URL = "https://circleedumm-art.github.io";   // used inside certificate QR codes; change it if you move to your own domain
/* The two browser chrome colours, next to the palette in style.css. A :root
   custom property is not readable from JS before the stylesheet resolves, so
   every page's setTheme() reads this one object instead of repeating a literal. */
const THEME_COLORS = { light: "#E2E6EE", dark: "#171F30" };
/* certificate.html loads this file without app.js, so the toast helper is optional here. */
const _say = msg => { if (typeof window.toast === "function") window.toast(msg); else alert(msg); };

/* ---------- Focus containment for sheets and dialogs ----------
   A sheet is aria-modal, so Tab must not walk into the page behind it. Call
   trapFocus(container) when it opens: the first control gets focus, Tab and
   Shift+Tab wrap inside, and the returned function puts focus back on whatever
   opened the sheet. releaseTrap() is the version close handlers can call. */
function trapFocus(container) {
  if (!container) return () => {};
  /* A second sheet in the same container must not leave the old listener
     wrapping Tab too. The stale opener is usually gone, so this is silent. */
  releaseTrap(container);
  const SEL = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const items = () => [...container.querySelectorAll(SEL)].filter(el => el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  const opener = document.activeElement;
  const first = items()[0];
  if (first) first.focus();
  const onKey = e => {
    if (e.key !== "Tab") return;
    const list = items(); if (!list.length) return;
    const start = list[0], end = list[list.length - 1], here = document.activeElement;
    if (e.shiftKey && (here === start || !container.contains(here))) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && (here === end || !container.contains(here))) { e.preventDefault(); start.focus(); }
  };
  document.addEventListener("keydown", onKey, true);
  const release = () => {
    document.removeEventListener("keydown", onKey, true);
    container.__releaseTrap = null;
    if (opener && opener.isConnected && typeof opener.focus === "function") opener.focus();
  };
  container.__releaseTrap = release;
  return release;
}
function releaseTrap(container) {
  const release = container && container.__releaseTrap;
  if (release) release();
}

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
function videoBlock(url, label) {
  const u = safeUrl(url); if (!u) return "";
  const id = ytId(u);
  return (id ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="video" loading="lazy" allowfullscreen></iframe></div>` : "") + linkBtn(u, label);
}
/* Portal lesson cards: a small ready-to-play preview that opens the theater sheet. */
const LESSON_DOC_ICON = `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M7 3.5h6.5L18 8v12.5H7z"/><path d="M13.5 3.5V8H18"/><path d="M10 12h4M10 15h4"/></svg>`;
const LESSON_SLIDE_ICON = `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M12 16.5v3.5M8 20h8M8 10.5h8M8 13.5h5"/></svg>`;
const LESSON_LINK_ICON = `<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>`;
function resourceMeta(url, L) {
  const u = safeUrl(url), yt = ytId(u), low = u.toLowerCase();
  if (yt) return { kind: "video", label: (L && L.videoLesson) || "Video lesson", badge: "Video", icon: "" };
  if (/\.pdf(?:[?#]|$)/.test(low)) return { kind: "pdf", label: (L && L.pdfDoc) || "PDF", badge: "PDF", icon: LESSON_DOC_ICON };
  if (/docs\.google\.com\/presentation|slides/.test(low)) return { kind: "slides", label: (L && L.slidesDoc) || "Slides", badge: "Slides", icon: LESSON_SLIDE_ICON };
  if (/drive\.google\.com|docs\.google\.com|dropbox\.com/.test(low)) return { kind: "doc", label: (L && L.material) || "Document", badge: "Drive", icon: LESSON_DOC_ICON };
  return { kind: "link", label: (L && L.externalLink) || "Resource link", badge: "Link", icon: LESSON_LINK_ICON };
}
function lessonPreviewHtml(id, url, title, L) {
  const u = safeUrl(url), yt = ytId(u), meta = resourceMeta(u, L);
  return `<button type="button" class="mini-video${yt ? "" : " is-doc"}" data-theater="${_esc(id)}" aria-label="${_esc(yt ? `${L.play}: ${title}` : `${L.material}: ${title}`)}">
    ${yt ? `<img src="https://i.ytimg.com/vi/${yt}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="mini-shade" aria-hidden="true"></span><span class="mini-play" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span><span class="mini-caption">${_esc(L.play)}</span>`
      : `<span class="mini-doc" aria-hidden="true">${meta.icon}</span><span class="mini-caption">${_esc(meta.badge)}</span>`}
  </button>`;
}
function lessonTheaterHtml({ title, url, description, index, total, meta, sessionLabel, date, prevId, nextId, siblings, currentId, L }) {
  const u = safeUrl(url), yt = ytId(u), safeTitle = _esc(title), rMeta = resourceMeta(u, L);
  const eyebrow = sessionLabel ? _esc(sessionLabel) : (total ? _esc(L.sessionOf.replace("{n}", index + 1).replace("{total}", total)) : "");
  const kind = rMeta.label;
  const lines = [meta ? `<small>${_esc(meta)}</small>` : "", date ? `<small>${_esc(L.addedOn.replace("{date}", date))}</small>` : ""].filter(Boolean).join("");
  const stage = yt
    ? `<div class="vid theater-video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1" title="${safeTitle}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
    : `<div class="theater-empty"><span class="theater-doc" aria-hidden="true">${rMeta.icon}</span><b>${safeTitle}</b><small>${_esc(kind)}</small>${linkBtn(u, L.open, "")}</div>`;
  const sibHtml = Array.isArray(siblings) && siblings.length > 1
    ? `<div class="theater-sibs"><p class="sub">${_esc(L.inThisSession || "In this session")}</p><ul class="group theater-sib-list">${siblings.map(s => {
        const sm = resourceMeta(s.url, L), act = s.id === currentId;
        return `<li><button type="button" class="theater-sib${act ? " is-active" : ""}" data-theater-nav="${_esc(s.id)}"${act ? ' aria-current="true"' : ""}><span class="sib-badge">${_esc(sm.badge)}</span><span class="sib-title">${_esc(s.title)}</span></button></li>`;
      }).join("")}</ul></div>`
    : "";
  const navHtml = (prevId || nextId)
    ? `<div class="theater-nav">
        <button type="button" class="btn small ghost" data-theater-nav="${_esc(prevId || "")}"${prevId ? "" : " disabled"}>‹ ${_esc(L.prevLesson || "Previous")}</button>
        ${total ? `<span class="theater-pos">${index + 1} / ${total}</span>` : ""}
        <button type="button" class="btn small" data-theater-nav="${_esc(nextId || "")}"${nextId ? "" : " disabled"}>${_esc(L.nextLesson || "Next")} ›</button>
      </div>`
    : "";
  return `<div class="sheet wide theater" role="dialog" aria-modal="true" aria-labelledby="theaterTitle">
    <div class="grab"></div>
    <div class="theater-head">
      <div class="theater-titlewrap">${eyebrow ? `<p class="session-kicker">${eyebrow}</p>` : ""}<h3 id="theaterTitle">${safeTitle}</h3></div>
      <button type="button" class="icon-btn theater-close" id="theaterClose" aria-label="${_esc(L.close)}">✕</button>
    </div>
    <div class="theater-grid">
      <div class="theater-stage">${stage}${navHtml}</div>
      <aside class="theater-side">
        <p class="sub">${_esc(L.lessonContents)}</p>
        <p class="theater-desc">${_esc(kind)}${description ? " — " + _esc(description) : ""}</p>
        <ul class="group"><li class="item"><div class="grow"><b>${safeTitle}</b>${lines}</div></li></ul>
        <div class="rowlinks theater-actions">${linkBtn(u, L.open, "")}</div>
        ${sibHtml}
      </aside>
    </div>
    <button type="button" class="link" id="mc">${_esc(L.close)}</button>
  </div>`;
}
/* Group class curriculum sessions + materials cleanly (legacy untagged materials go under "general"). */
function sortMats(list) {
  return (list || []).slice().sort((a, b) => {
    const oa = typeof a.order === "number" ? a.order : 999999;
    const ob = typeof b.order === "number" ? b.order : 999999;
    return oa - ob || ts(a.createdAt) - ts(b.createdAt);
  });
}
function buildCurriculum(sessions, mats) {
  const ordered = (sessions || []).slice().sort((a, b) => (Number(a.sessionNumber) || 0) - (Number(b.sessionNumber) || 0) || ts(a.createdAt) - ts(b.createdAt));
  const groups = ordered.map(s => ({ id: s.id, session: s, number: Number(s.sessionNumber) || 1, title: s.title || "", date: s.date || "", description: s.description || "", items: [], isGeneral: false, isVirtual: false }));
  const byId = new Map(groups.map(g => [g.id, g]));
  const byNum = new Map(groups.map(g => [g.number, g]));
  const general = [];
  sortMats(mats).forEach(m => {
    if (m.sessionId && byId.has(m.sessionId)) { byId.get(m.sessionId).items.push(m); return; }
    const sn = Number(m.sessionNumber);
    if (sn > 0) {
      if (byNum.has(sn)) { byNum.get(sn).items.push(m); return; }
      const g = { id: "num-" + sn, session: null, number: sn, title: "", date: "", description: "", items: [m], isGeneral: false, isVirtual: true };
      groups.push(g); byNum.set(sn, g); return;
    }
    general.push(m);
  });
  groups.sort((a, b) => a.number - b.number);
  if (general.length) groups.push({ id: "general", session: null, number: 0, title: "", date: "", description: "", items: general, isGeneral: true, isVirtual: true });
  const flat = groups.flatMap(g => g.items);
  return { groups, flat };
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
  const tot = c.present + c.late + c.absent + c.excused, R = 40, C = 2 * Math.PI * R, col = { present: "#34C759", late: "#FF9500", absent: "#FF3B30", excused: "#8E8E93" };
  let off = 0;
  const segs = tot ? ["present", "late", "absent", "excused"].map(k => {
    const len = c[k] / tot * C; if (!len) return "";
    const s = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${col[k]}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;
    off += len; return s;
  }).join("") : "";
  return `<svg viewBox="0 0 120 120" width="108" height="108" role="img" aria-label="${c.pct ?? 0}%"><circle cx="60" cy="60" r="${R}" fill="none" stroke="rgba(120,120,128,.25)" stroke-width="16"/>${segs}
    <text x="60" y="67" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">${c.pct === null ? "–" : c.pct + "%"}</text></svg>`;
}
const pctBar = (p, label) => `<div class="pbar"${label ? ` role="progressbar" aria-label="${_esc(label)}" aria-valuenow="${p ?? 0}" aria-valuemin="0" aria-valuemax="100"` : ""}><i style="width:${p ?? 0}%"></i></div>`;

/* ---------- Messages (not real time: loaded when opened) ---------- */
const ts = d => d && d.toMillis ? d.toMillis() : (d && d.ms) || 0;
const when2 = d => { const x = new Date(ts(d)); return ts(d) ? x.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; };
const bubbles = (list, me) => list.map(m => `<div class="bub ${m.from === me ? "me" : "them"}">${_esc(m.text)}<small>${when2(m.createdAt)}</small></div>`).join("");
const readKey = k => "clc_read_" + k;
function unread(key, list, me) {
  let last = 0; try { last = Number(localStorage.getItem(readKey(key)) || 0); } catch {}
  return list.filter(m => m.from !== me && ts(m.createdAt) > last).length;
}
function markRead(key, list) { try { localStorage.setItem(readKey(key), String(Math.max(0, ...list.map(x => ts(x.createdAt))))); } catch {} }

function threadSheet(modal, { title, list, me, t, onSend, onClose }) {
  const paint = () => { const box = modal.querySelector(".thread"); box.innerHTML = bubbles(list, me) || `<p class="note center">${_esc(t("noMsgs"))}</p>`; box.scrollTop = box.scrollHeight; };
  modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${_esc(title)}</h3><div class="thread"></div>
    <form class="group form" style="margin-top:10px" onsubmit="return false"><label><textarea name="text" rows="2" maxlength="1000" placeholder="${_esc(t("typeMsg"))}" style="text-align:left"></textarea></label></form>
    <button class="btn wide" id="tsend">${_esc(t("send"))}</button><button class="link" id="tclose">${_esc(t("close"))}</button></div>`;
  modal.hidden = false; paint(); trapFocus(modal);
  modal.querySelector("#tclose").onclick = () => { releaseTrap(modal); modal.hidden = true; modal.innerHTML = ""; if (onClose) onClose(); };
  modal.querySelector("#tsend").onclick = async () => {
    const ta = modal.querySelector("textarea"), text = ta.value.trim(), b = modal.querySelector("#tsend"); if (!text) return;
    b.disabled = true;
    try { list.push(await onSend(text)); ta.value = ""; paint(); } catch (e) { console.error(e); _say(t("fail")); } finally { b.disabled = false; }
  };
}

/* ---------- Logo: use logo-dark-96.png in the dark theme ----------
   Put a light-coloured version of the navbar logo next to logo-96.png and name it logo-dark-96.png.
   If that file is missing, the normal logo stays. Works on every page, whichever script switches the theme. */
(function () {
  let darkOk = false, dir = "";
  /* Keep whatever directory the markup uses ("logo-96.png" at the site root,
     "../../logo-96.png" in a sub-folder preview) and swap only the file name. */
  const swap = (img, dark) => {
    const src = img.getAttribute("src") || dir + "logo-96.png";
    const next = src.replace(/logo(-dark)?-96\.png$/, dark ? "logo-dark-96.png" : "logo-96.png");
    if (next === src) return;
    img.onerror = null;           // an aborted load must not fall back to the CSS dot
    img.setAttribute("src", next);
  };
  const apply = () => {
    const dark = darkOk && document.documentElement.dataset.theme === "dark";
    const ref = document.querySelector("img.logo-img");
    if (ref) dir = ref.getAttribute("src").replace(/logo(-dark)?-96\.png$/, "") || "";
    document.querySelectorAll("img.logo-img").forEach(img => swap(img, dark));
    // An abort may already have swapped in the CSS fallback before the probe
    // finished. Now that the dark file is proven to exist, put the image back.
    if (!darkOk) return;
    document.querySelectorAll(".brand > span.logo").forEach(span => {
      const img = document.createElement("img");
      img.className = "logo-img"; img.alt = ""; img.width = 32; img.height = 32;
      img.onerror = () => img.replaceWith(span);
      img.src = dir + (dark ? "logo-dark-96.png" : "logo-96.png");
      span.replaceWith(img);
    });
  };
  const probe = new Image();
  probe.onload = () => { darkOk = true; apply(); };
  const start = () => {
    const ref = document.querySelector("img.logo-img");
    dir = ref ? ref.getAttribute("src").replace(/logo(-dark)?-96\.png$/, "") : "";
    probe.src = dir + "logo-dark-96.png";
    apply();
  };
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("DOMContentLoaded", start);   // the logo exists once the body is parsed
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
  document.getElementById("rsend").onclick = async () => {
    const f = document.getElementById("rf").elements, text = f.text.value.trim(); if (!text) return;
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
const signatureBlock = lang => `<div class="sign"><img src="signature.png" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'sig-text',textContent:'${SIGNER.short}'}))">
  <div class="line"></div><b>${_esc(SIGNER.name)}</b><span>${_esc(SIGNER.title[lang] || SIGNER.title.en)}</span><span>Circle Learning Centre</span></div>`;

/* ---------- Liquid tab capsule ----------
   One pill slides under the current tab. It is pure decoration: the links keep
   their own [aria-current], so the nav still reads correctly without CSS or
   before this runs. Call syncTabCapsule() whenever aria-current moves. */
function syncTabCapsule() {
  document.querySelectorAll(".tabs").forEach(nav => {
    const cur = nav.querySelector('a[aria-current]:not([aria-current="false"])');
    let cap = nav.querySelector(".tab-capsule");
    if (!cur) { if (cap) cap.style.opacity = "0"; return; }
    if (!cap) {
      cap = document.createElement("span");
      cap.className = "tab-capsule";
      cap.setAttribute("aria-hidden", "true");
      nav.appendChild(cap);
    }
    const nr = nav.getBoundingClientRect(), cr = cur.getBoundingClientRect();
    if (!cr.width || !cr.height) { cap.style.opacity = "0"; return; }
    cap.style.width = `${cr.width}px`;
    cap.style.height = `${cr.height}px`;
    cap.style.transform = `translate(${cr.left - nr.left}px, ${cr.top - nr.top}px)`;
    cap.style.opacity = "1";
    nav.classList.add("has-capsule");
  });
}
addEventListener("resize", syncTabCapsule);
addEventListener("orientationchange", syncTabCapsule);
document.addEventListener("DOMContentLoaded", syncTabCapsule);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTabCapsule);

/* ---------- Strings used by more than one page ---------- */
const COMMON_T = {
  en: { noMsgs: "No messages yet.", skip: "Skip to content", typeMsg: "Write a message…", send: "Send", close: "Close", fail: "Something went wrong. Try again.",
    reportTitle: "Report to admin", reportHelp: "Send a problem, suggestion or question to the CLC admin. This is not instant chat – the admin replies when available.",
    subject: "Subject", message: "Message", sendReport: "Send report", noReports: "No reports yet.", reportSent: "Report sent", adminReply: "Admin reply", resolved: "Resolved", open: "Open",
    session: "Session", optional: "optional", none: "— none —", needTimes: "Each session needs a day, a start time and an end time.", sameTime: "Start and end time cannot be the same.",
    help: "How to use this website", watch: "Watch video", duration: "Course length", tz: "Time zone", yourTime: "Your time", overall: "Overall", gradeLbl: "Grade", tg: "Telegram group", zoom: "Join Zoom", materials: "Class materials", level: "Level", present: "Present", late: "Late", absent: "Absent", excused: "Excused", attendance: "Attendance", teacher: "Teacher",
    outline: "Course outline", sessionOf: "Session {n} of {total}", lessonContents: "Lesson contents", playVideo: "Play video", videoLesson: "Video lesson", materialItem: "Material", addedOn: "Added {date}",
    sessionLabel: "Session {n}", generalResources: "General resources", comingSoon: "Materials coming soon", inThisSession: "In this session",
    prevLesson: "Previous", nextLesson: "Next", pdfDoc: "PDF document", slidesDoc: "Slides", externalLink: "Resource link",
    resourcesCount: "{n} resources", resourceOne: "1 resource", emptyShort: "Upcoming",
    theme_dark: "Switch to dark mode", theme_light: "Switch to light mode", sound_effects: "Sound effects",
    announcements: "Announcements", annNone: "No announcements yet.", annNew: "New", annAdmin: "CLC Admin", annTeacher: "Teacher", annTitleLbl: "Title", annMsgLbl: "Message",
    annWrite: "Write an announcement", annHelp: "Every CLC student will see announcements you send here.", annSend: "Send to all students", annSent: "Announcement sent",
    annMine: "Announcements I sent", annReceived: "From CLC", annDelete: "Delete", annConfirmDel: "Delete this announcement?", annNeed: "Please write a title and a message." },
  my: { noMsgs: "မက်ဆေ့ချ် မရှိသေးပါ။", skip: "အကြောင်းအရာသို့ ကျော်သွားရန်", typeMsg: "မက်ဆေ့ချ် ရေးပါ…", send: "ပို့မည်", close: "ပိတ်မည်", fail: "တစ်ခုခု မှားသွားပါသည်။ ပြန်ကြိုးစားပါ။",
    reportTitle: "အက်ဒမင်သို့ အစီရင်ခံရန်", reportHelp: "ပြဿနာ၊ အကြံပြုချက် သို့မဟုတ် မေးခွန်းကို CLC အက်ဒမင်ထံ ပို့ပါ။ ချက်ချင်း စကားပြောခြင်း မဟုတ်ပါ၊ အက်ဒမင် အားလပ်သည့်အခါ ပြန်ကြားပါမည်။",
    subject: "ခေါင်းစဉ်", message: "စာသား", sendReport: "ပို့မည်", noReports: "ပို့ထားသော အစီရင်ခံစာ မရှိသေးပါ။", reportSent: "ပို့ပြီးပါပြီ", adminReply: "အက်ဒမင် အဖြေ", resolved: "ဖြေရှင်းပြီး", open: "စောင့်ဆိုင်းနေ",
    session: "အတန်းချိန်", optional: "ရွေးချယ်ခွင့်", none: "— မရှိ —", needTimes: "အတန်းချိန်တိုင်းတွင် နေ့၊ စတင်ချိန်နှင့် ပြီးဆုံးချိန် လိုအပ်ပါသည်။", sameTime: "စတင်ချိန်နှင့် ပြီးဆုံးချိန် မတူရပါ။",
    help: "ဝက်ဘ်ဆိုက် အသုံးပြုပုံ", watch: "ဗီဒီယို ကြည့်မည်", duration: "သင်တန်းကာလ", tz: "အချိန်ဇုန်", yourTime: "သင့်ဒေသအချိန်", overall: "စုစုပေါင်း", gradeLbl: "အမှတ်", tg: "Telegram အဖွဲ့", zoom: "Zoom ဝင်ရန်", materials: "သင်ခန်းစာ ဖိုင်များ", level: "အဆင့်", present: "တက်ရောက်", late: "နောက်ကျ", absent: "ပျက်ကွက်", excused: "ခွင့်ယူ", attendance: "တက်ရောက်မှု", teacher: "ဆရာ",
    outline: "သင်ခန်းစာ စာရင်း", sessionOf: "သင်ခန်းစာ {n} / {total}", lessonContents: "သင်ခန်းစာ အကြောင်းအရာ", playVideo: "ဗီဒီယို ဖွင့်မည်", videoLesson: "ဗီဒီယို သင်ခန်းစာ", materialItem: "သင်ခန်းစာ ဖိုင်", addedOn: "ထည့်သည့်ရက် {date}",
    sessionLabel: "သင်ခန်းစာ {n}", generalResources: "အထွေထွေ သင်ခန်းစာ ဖိုင်များ", comingSoon: "သင်ခန်းစာ ဖိုင်များ မကြာမီ ထည့်ပါမည်", inThisSession: "ဤသင်ခန်းစာထဲရှိ ဖိုင်များ",
    prevLesson: "ရှေ့တစ်ခု", nextLesson: "နောက်တစ်ခု", pdfDoc: "PDF စာရွက်စာတမ်း", slidesDoc: "ဆလိုက်များ", externalLink: "လင့်ခ်",
    resourcesCount: "ဖိုင် {n} ခု", resourceOne: "ဖိုင် ၁ ခု", emptyShort: "လာမည့်",
    theme_dark: "အမှောင်မုဒ်သို့ ပြောင်းမည်", theme_light: "အလင်းမုဒ်သို့ ပြောင်းမည်", sound_effects: "အသံများ",
    announcements: "ကြေညာချက်များ", annNone: "ကြေညာချက် မရှိသေးပါ။", annNew: "အသစ်", annAdmin: "CLC အက်ဒမင်", annTeacher: "ဆရာ", annTitleLbl: "ခေါင်းစဉ်", annMsgLbl: "စာသား",
    annWrite: "ကြေညာချက် ရေးရန်", annHelp: "ဤနေရာမှ ပို့သော ကြေညာချက်ကို CLC ကျောင်းသားအားလုံး မြင်ရပါမည်။", annSend: "ကျောင်းသားအားလုံးသို့ ပို့မည်", annSent: "ပို့ပြီးပါပြီ",
    annMine: "ကျွန်ုပ်ပို့ထားသော ကြေညာချက်များ", annReceived: "CLC မှ", annDelete: "ဖျက်မည်", annConfirmDel: "ဤကြေညာချက်ကို ဖျက်မလား။", annNeed: "ခေါင်းစဉ်နှင့် စာသား ရေးပါ။" }
};
