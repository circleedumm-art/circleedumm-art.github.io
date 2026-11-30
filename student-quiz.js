/* Quizzes: student answers short-answer quizzes and sees the result. */
(() => {
  "use strict";
  const copy = {
    en: {
      nav: "Quizzes", title: "Quizzes", loading: "Loading quizzes…", noQuizzes: "No quizzes yet.",
      due: "Due", instructions: "Instructions", submit: "Submit quiz", submitted: "Submitted", reviewed: "Reviewed", needs_revision: "Needs revision",
      awaiting: "Awaiting review", score: "Score", yourAnswers: "Your answers", required: "Answer every question before submitting.",
      saved: "Quiz submitted.", failed: "Could not submit the quiz. Please try again.",
      oneTry: "You can submit once. Ask your teacher if you need to revise.", noQuestions: "This quiz has no questions yet."
    },
    my: {
      nav: "ဉာဏ်စမ်း", title: "ဉာဏ်စမ်းများ", loading: "ဉာဏ်စမ်းများ ဖွင့်နေသည်…", noQuizzes: "ဉာဏ်စမ်း မရှိသေးပါ။",
      due: "နောက်ဆုံးရက်", instructions: "ညွှန်ကြားချက်များ", submit: "ဉာဏ်စမ်း ပို့မည်", submitted: "ပို့ပြီး", reviewed: "စစ်ဆေးပြီး", needs_revision: "ပြင်ဆင်ရန်",
      awaiting: "စစ်ဆေးရန် စောင့်နေသည်", score: "ရမှတ်", yourAnswers: "သင့်အဖြေများ", required: "မပို့မီ မေးခွန်းအားလုံးကို ဖြေပါ။",
      saved: "ဉာဏ်စမ်း ပို့ပြီးပါပြီ။", failed: "ဉာဏ်စမ်း ပို့မရပါ။ ပြန်ကြိုးစားပါ။",
      oneTry: "တစ်ကြိမ်သာ ပို့နိုင်ပါသည်။ ပြင်ဆင်လိုပါက ဆရာကို ပြောပါ။", noQuestions: "ဤဉာဏ်စမ်းတွင် မေးခွန်း မရှိသေးပါ။"
    }
  };
  const text = k => copy[lang === "my" ? "my" : "en"][k] || k;
  const nav = document.querySelector("[data-quiz-nav]");
  const syncNav = () => { if (nav) { nav.textContent = text("nav"); nav.setAttribute("aria-label", text("title")); } };
  syncNav();
  new MutationObserver(syncNav).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  let loaded = false, loading = false, quizzes = [], attempts = [], drafts = {};
  const questionsOf = q => Array.isArray(q.questions) ? q.questions : [];
  const attemptOf = id => attempts.find(a => a.quizId === id);
  const pClass = s => s === "reviewed" ? "s-approved" : s === "needs_revision" ? "s-rejected" : "s-pending";
  const statusText = s => text(s === "reviewed" ? "reviewed" : s === "needs_revision" ? "needs_revision" : "submitted");
  const answersHtml = (quiz, attempt) => `<ol class="qz-answers">${questionsOf(quiz).map((q, i) =>
    `<li><small>${esc(q)}</small><span>${esc((attempt.answers || [])[i] || "—")}</span></li>`).join("")}</ol>`;

  const loadData = async () => {
    const snaps = await Promise.all(rows.filter(r => r.c).map(r => db.collection("quizzes").where("classId", "==", r.c.id).get()));
    quizzes = snaps.flatMap(s => s.docs.map(d => Object.assign({ id: d.id }, d.data())));
    quizzes.sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    const snap = await db.collection("attempts").where("studentId", "==", me.id).get();
    attempts = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    loaded = true;
  };

  VIEW.quizzes = () => {
    syncNav();
    if (!loaded) {
      if (!loading && me && ready) {
        loading = true;
        loadData().then(() => { loading = false; if (location.hash === "#quizzes") render(); })
          .catch(err => { console.error(err); loading = false; toast(text("failed")); });
      }
      return `<ul class="group"><li class="empty"><div>${text(me && ready ? "loading" : "noQuizzes")}</div></li></ul>`;
    }
    if (!quizzes.length) return `<ul class="group"><li class="empty"><div>${text("noQuizzes")}</div></li></ul>`;
    return `<ul class="group">${quizzes.map(quiz => {
      const attempt = attemptOf(quiz.id), row = rows.find(r => r.c.id === quiz.classId), questions = questionsOf(quiz);
      const meta = `<small>${esc(row ? cTitle(row.c) : "")} · ${text("due")}: ${esc(fmt(quiz.dueDate) || "—")}</small>`;
      const head = `<div class="grow"><b>${esc(quiz.title)}</b>${meta}${quiz.instructions ? `<small class="hw-copy">${text("instructions")}: ${esc(quiz.instructions)}</small>` : ""}${attempt ? `<span class="pill ${pClass(attempt.status)}">${statusText(attempt.status)}</span>` : ""}</div>`;
      if (attempt) {
        const note = attempt.status === "reviewed" ? `${text("score")}: <b>${esc(attempt.score)} / 100</b>` : text(attempt.status === "needs_revision" ? "needs_revision" : "awaiting");
        return `<li class="item">${head}<div class="qz-take"><p class="note">${note}</p><details class="qz-attempt"><summary>${text("yourAnswers")}</summary>${answersHtml(quiz, attempt)}</details></div></li>`;
      }
      if (!questions.length) return `<li class="item">${head}<div class="qz-take"><p class="note">${text("noQuestions")}</p></div></li>`;
      return `<li class="item">${head}<div class="qz-take"><form class="group form" data-quiz-form="${esc(quiz.id)}" novalidate>${questions.map((q, i) =>
        `<label class="essay"><span>${i + 1}. ${esc(q)}</span><textarea name="q${i}" rows="3" maxlength="3000">${esc((drafts[quiz.id] || [])[i] || "")}</textarea></label>`).join("")}</form>
        <button class="btn wide" type="button" data-quiz-submit="${esc(quiz.id)}">${text("submit")}</button><p class="note">${text("oneTry")}</p></div></li>`;
    }).join("")}</ul>`;
  };

  document.querySelector("#view").addEventListener("input", event => {
    const form = event.target.closest("[data-quiz-form]");
    if (form) drafts[form.dataset.quizForm] = [...form.querySelectorAll("textarea")].map(t => t.value);
  });

  document.querySelector("#view").addEventListener("click", async event => {
    const button = event.target.closest("[data-quiz-submit]");
    if (!button) return;
    const quiz = quizzes.find(x => x.id === button.dataset.quizSubmit);
    const form = button.parentElement.querySelector("form[data-quiz-form]");
    if (!quiz || !form) return;
    const questions = questionsOf(quiz);
    const answers = questions.map((_, i) => (form.elements["q" + i].value || "").trim());
    if (answers.some(a => !a)) return toast(text("required"));
    const id = quiz.id + "_" + me.id;
    const data = { quizId: quiz.id, classId: quiz.classId, studentId: me.id, answers, score: 0, status: "submitted", submittedAt: FV.serverTimestamp() };
    button.disabled = true;
    try {
      await db.collection("attempts").doc(id).set(data);
      attempts.push(Object.assign({ id: id }, data, { submittedAt: { ms: Date.now() } }));
      delete drafts[quiz.id];
      toast(text("saved")); render();
    } catch (err) {
      console.error(err); toast(text("failed")); button.disabled = false;
    }
  });
})();
