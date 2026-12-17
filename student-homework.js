/* Homework view and submission flow for the student portal. */
(() => {
  "use strict";
  const copy = {
    en: {
      homework: "Homework", open: "Open", loading: "Loading homework…", due: "Due", noHomework: "No homework has been assigned yet.",
      instructions: "Instructions", response: "Your answer or notes", workLink: "Link to your work (optional)",
      submit: "Submit homework", resubmit: "Resubmit work", submitted: "Submitted", reviewed: "Reviewed",
      needs_revision: "Revision requested", completed_in_person: "Completed in person", notSubmitted: "Not submitted", feedback: "Teacher feedback",
      score: "Score", required: "Write a response or add a link before submitting.",
      badUrl: "Use a link beginning with https://", saved: "Homework submitted.", failed: "Could not submit homework. Please try again.",
      all: "All", todo: "To do", filter: "Filter homework", summary: "{n} assignments · {k} to work on",
      noMatch: "No homework in this filter.", overdue: "Overdue", dueToday: "Due today", dueSoon: "Due soon"
    },
    my: {
      homework: "အိမ်စာ", open: "ဖွင့်မည်", loading: "အိမ်စာများ ဖွင့်နေသည်…", due: "နောက်ဆုံးရက်", noHomework: "အိမ်စာ မပေးရသေးပါ။",
      instructions: "ညွှန်ကြားချက်များ", response: "သင့်အဖြေ သို့မဟုတ် မှတ်ချက်", workLink: "သင့်အလုပ် လင့်ခ် (ရွေးချယ်စရာ)",
      submit: "အိမ်စာ ပို့မည်", resubmit: "ပြန်ပို့မည်", submitted: "ပို့ပြီး", reviewed: "စစ်ဆေးပြီး",
      needs_revision: "ပြင်ဆင်ရန် လိုအပ်", completed_in_person: "လူကိုယ်တိုင် ပြီးစီး", notSubmitted: "မပို့ရသေး", feedback: "ဆရာ၏ အကြံပြုချက်",
      score: "ရမှတ်", required: "မပို့မီ အဖြေရေးပါ သို့မဟုတ် လင့်ခ်ထည့်ပါ။",
      badUrl: "https:// ဖြင့် စသော လင့်ခ်ကို အသုံးပြုပါ။", saved: "အိမ်စာ ပို့ပြီးပါပြီ။", failed: "အိမ်စာ ပို့မရပါ။ ပြန်ကြိုးစားပါ။",
      all: "အားလုံး", todo: "လုပ်ရန်", filter: "အိမ်စာ စစ်ထုတ်ရန်", summary: "အိမ်စာ {n} ခု · လုပ်ရန် {k} ခု",
      noMatch: "ဤစစ်ထုတ်မှုတွင် အိမ်စာ မရှိပါ။", overdue: "သတ်မှတ်ရက် ကျော်လွန်", dueToday: "ယနေ့ နောက်ဆုံးရက်", dueSoon: "မကြာမီ နောက်ဆုံးရက်"
    }
  };
  const text = k => copy[lang === "my" ? "my" : "en"][k];
  let loaded = false, loading = false, assignments = [], submissions = [];
  const nav = document.querySelector("[data-homework-nav]");
  const syncNav = () => { if (nav) nav.textContent = text("homework"); };
  syncNav();
  new MutationObserver(syncNav).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* The filter and which cards are open live in memory only: a reload starts
     clean, and nothing here is written to Firestore or to storage. */
  const DONE = ["reviewed", "completed_in_person"];
  const CHIPS = ["all", "todo", "submitted", "reviewed", "revision"];
  const ui = { filter: "all", open: {} };
  const stateOf = sub => !sub ? "todo" : sub.status === "needs_revision" ? "revision" : DONE.includes(sub.status) ? "reviewed" : "submitted";
  const chipLabel = k => k === "all" ? text("all") : k === "todo" ? text("todo") : text(k === "revision" ? "needs_revision" : k);
  const pillOf = s => s === "notSubmitted" ? "pending" : s === "needs_revision" ? "rejected" : "active";
  const dayNum = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "")); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  const todayNum = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  /* A sent answer is no longer late, so only unfinished work carries the cue.
     The word carries the meaning; the colour only reinforces it. */
  const dueCue = (sub, hw) => {
    const k = stateOf(sub);
    if (k !== "todo" && k !== "revision") return "";
    const due = dayNum(hw.dueDate);
    if (!Number.isFinite(due)) return "";
    const days = Math.round((due - todayNum()) / 864e5);
    if (days < 0) return '<span class="hw-due-tag is-overdue">' + text("overdue") + '</span>';
    if (days === 0) return '<span class="hw-due-tag is-soon">' + text("dueToday") + '</span>';
    if (days <= 3) return '<span class="hw-due-tag is-soon">' + text("dueSoon") + '</span>';
    return "";
  };

  const loadData = async () => {
    const activeRows = rows.filter(r => r.c);
    const snaps = await Promise.all(activeRows.map(r => db.collection("homework").where("classId", "==", r.c.id).get()));
    assignments = snaps.flatMap(s => s.docs.map(d => Object.assign({ id: d.id }, d.data())));
    assignments.sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    const snap = await db.collection("homeworkSubmissions").where("studentId", "==", me.id).get();
    submissions = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    loaded = true;
  };

  /* Read-only summary for the #classes dashboard. It reports null until the
     existing lazy homework load has run, so opening Classes adds no reads. */
  window.clcHomeworkSummary = () => {
    if (!loaded) return null;
    return {
      pending: assignments.filter(hw => {
        const sub = submissions.find(s => s.homeworkId === hw.id);
        return !sub || sub.status === "needs_revision";
      }).length
    };
  };

  /* One card per assignment: title, class, due cue, status, instructions,
     the resource link and any feedback stay visible. Only the submission form
     is folded away, so a list of twelve assignments still scans. */
  const card = (hw, submission) => {
    const row = rows.find(r => r.c.id === hw.classId);
    const status = submission ? submission.status : "notSubmitted";
    const state = stateOf(submission);
    const shown = ui.filter === "all" || ui.filter === state;
    const resource = safeUrl(hw.link) ? '<a class="btn small ghost" href="' + esc(hw.link) + '" target="_blank" rel="noopener">' + text("open") + '</a>' : "";
    const feedback = submission && submission.feedback ? '<p class="hw-fb"><b>' + text("feedback") + '</b>' + esc(submission.feedback) + '</p>' : "";
    const score = submission && submission.score !== undefined && submission.score !== null ? '<p class="hw-score"><b>' + text("score") + '</b> ' + esc(submission.score) + ' / 100</p>' : "";
    return '<li class="hw-card" data-hw-card data-hw-state="' + state + '"' + (shown ? "" : " hidden") + '>' +
      '<div class="hw-card-top"><b class="hw-card-title">' + esc(hw.title) + '</b>' +
      '<span class="pill s-' + pillOf(status) + '">' + esc(text(status)) + '</span></div>' +
      (row ? '<p class="hw-meta">' + esc(cTitle(row.c)) + '</p>' : "") +
      '<p class="hw-due"><span>' + text("due") + ': ' + esc(fmt(hw.dueDate)) + '</span> ' + dueCue(submission, hw) + '</p>' +
      (hw.instructions ? '<p class="hw-copy">' + text("instructions") + ': ' + esc(hw.instructions) + '</p>' : "") +
      (resource ? '<div class="hw-links">' + resource + '</div>' : "") + score + feedback +
      '<details class="hw-sub" data-hw-sub="' + esc(hw.id) + '"' + (ui.open[hw.id] ? " open" : "") + '><summary>' + esc(text(submission ? "resubmit" : "submit")) + '</summary>' +
      '<div class="hw-sub-body">' +
      '<form class="group form" data-hw-form="' + esc(hw.id) + '" novalidate>' +
      '<label class="essay"><span>' + text("response") + '</span><textarea name="response" rows="4" maxlength="3000">' + esc(submission ? submission.response : "") + '</textarea></label>' +
      '<label><span>' + text("workLink") + '</span><input name="url" maxlength="500" inputmode="url" autocapitalize="none" placeholder="https://" value="' + esc(submission ? submission.url : "") + '"></label></form>' +
      '<button class="btn wide" type="button" data-hw-submit="' + esc(hw.id) + '">' + text(submission ? "resubmit" : "submit") + '</button>' +
      '</div></details></li>';
  };

  VIEW.homework = () => {
    syncNav();
    if (!loaded) {
      if (!me || !ready) return emptyState(text("noHomework"));
      if (!loading) {
        loading = true;
        loadData().then(() => { loading = false; if (location.hash === "#homework") render(); })
          .catch(err => { console.error(err); loading = false; toast(text("failed")); });
      }
      return '<p class="hw-summary" role="status" aria-live="polite">' + esc(text("loading")) + '</p>' +
        '<div class="hw-cards hw-load" aria-hidden="true">' +
        '<div class="hw-card"><span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span></div>' +
        '<div class="hw-card"><span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span></div>' +
        '</div>';
    }
    if (!assignments.length) return emptyState(text("noHomework"));
    const subOf = hw => submissions.find(s => s.homeworkId === hw.id);
    const count = k => k === "all" ? assignments.length : assignments.filter(hw => stateOf(subOf(hw)) === k).length;
    const visible = assignments.filter(hw => ui.filter === "all" || stateOf(subOf(hw)) === ui.filter).length;
    return '<p class="hw-summary">' + esc(text("summary").replace("{n}", assignments.length).replace("{k}", count("todo") + count("revision"))) + '</p>' +
      '<div class="hw-chips" role="group" aria-label="' + esc(text("filter")) + '">' +
      CHIPS.map(k => '<button type="button" class="hw-chip" data-hw-filter="' + k + '" aria-pressed="' + (ui.filter === k) + '">' + esc(chipLabel(k)) + ' ' + count(k) + '</button>').join("") +
      '</div><ul class="hw-cards">' + assignments.map(hw => card(hw, subOf(hw))).join("") +
      '<li class="empty hw-none" data-hw-none' + (visible ? " hidden" : "") + '><div class="empty-copy"><b>' + esc(text("noMatch")) + '</b></div></li></ul>';
  };

  /* Switching a filter only shows and hides the cards already rendered, so a
     half-typed answer and an open form survive the switch. */
  const applyFilter = () => {
    let shown = 0;
    document.querySelectorAll("#view [data-hw-card]").forEach(el => {
      const on = ui.filter === "all" || el.dataset.hwState === ui.filter;
      el.hidden = !on;
      if (on) shown++;
    });
    document.querySelectorAll("#view [data-hw-filter]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.hwFilter === ui.filter)));
    const none = document.querySelector("#view [data-hw-none]");
    if (none) none.hidden = shown > 0;
  };

  document.querySelector("#view").addEventListener("click", async event => {
    const chip = event.target.closest("[data-hw-filter]");
    if (chip) { ui.filter = chip.dataset.hwFilter; applyFilter(); return; }
    const button = event.target.closest("[data-hw-submit]");
    if (!button) return;
    const hw = assignments.find(x => x.id === button.dataset.hwSubmit);
    const form = button.parentElement.querySelector("form[data-hw-form]");
    if (!hw || !form) return;
    const response = form.elements.response.value.trim(), urlText = form.elements.url.value.trim();
    if (!response && !urlText) return toast(text("required"));
    const url = urlText ? safeUrl(urlText) : "";
    if (urlText && !url) return toast(text("badUrl"));
    const id = hw.id + "_" + me.id;
    const prior = submissions.find(s => s.homeworkId === hw.id);
    const data = {
      homeworkId: hw.id, classId: hw.classId, studentId: me.id, studentName: me.name,
      response: response, url: url, status: "submitted", submittedAt: FV.serverTimestamp()
    };
    button.disabled = true;
    try {
      await db.collection("homeworkSubmissions").doc(id).set(data, { merge: true });
      if (prior) Object.assign(prior, data);
      else submissions.push(Object.assign({ id: id }, data, { submittedAt: { ms: Date.now() } }));
      ui.open[hw.id] = true;   // the saved answer stays in view after the re-render
      toast(text("saved"));
      render();
    } catch (err) {
      console.error(err);
      toast(text("failed"));
      button.disabled = false;
    }
  });

  /* `toggle` does not bubble, so it is caught on the way down. Without this a
     language switch would close every card the student had opened. */
  document.querySelector("#view").addEventListener("toggle", event => {
    const details = event.target;
    if (details && details.dataset && details.dataset.hwSub) ui.open[details.dataset.hwSub] = details.open;
  }, true);
})();
