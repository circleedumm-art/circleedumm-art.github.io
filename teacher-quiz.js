/* Quizzes: teacher creates short-answer quizzes and grades submissions. */
(() => {
  "use strict";
  const copy = {
    en: {
      title: "Quiz title", instructions: "Instructions (optional)", due: "Due date",
      questions: "Questions (one per line)", questionsHelp: "Students answer in writing; you grade each submission.",
      newQuiz: "+ New quiz", save: "Save quiz", saveEdit: "Save changes", cancel: "Cancel",
      saved: "Quiz saved.", updated: "Quiz updated.", need: "Add a title, a due date and at least one question.",
      tooMany: "Use 100 questions or fewer.", tooLong: "Keep each question under 1,000 characters.",
      loading: "Loading quizzes…", noQuizzes: "No quizzes yet. Create one to get started.",
      submittedWord: "submitted", attempts: "Submissions", noAttempts: "No submissions yet.",
      status: "Status", score: "Score /100", saveGrade: "Save grade", graded: "Grade saved.",
      badScore: "Enter a score between 0 and 100.", submitted: "Submitted", reviewed: "Reviewed", needs_revision: "Needs revision",
      edit: "Edit", delete: "Delete", confirmDelete: "Delete this quiz and its submissions?",
      deleted: "Quiz deleted.", fail: "Could not save. Please try again.", questionOne: "question", questionMany: "questions"
    },
    my: {
      title: "ဉာဏ်စမ်း ခေါင်းစဉ်", instructions: "ညွှန်ကြားချက် (ရွေးချယ်စရာ)", due: "နောက်ဆုံးရက်",
      questions: "မေးခွန်းများ (တစ်ကြောင်းလျှင် တစ်ခု)", questionsHelp: "ကျောင်းသားများ စာဖြင့် ဖြေပါမည်။ သင်က အမှတ်ပေးပါ။",
      newQuiz: "+ ဉာဏ်စမ်း အသစ်", save: "ဉာဏ်စမ်း သိမ်းမည်", saveEdit: "ပြင်ဆင်မှု သိမ်းမည်", cancel: "မလုပ်တော့ပါ",
      saved: "ဉာဏ်စမ်း သိမ်းပြီးပါပြီ။", updated: "ဉာဏ်စမ်း ပြင်ပြီးပါပြီ။", need: "ခေါင်းစဉ်၊ နောက်ဆုံးရက်နှင့် မေးခွန်း အနည်းဆုံး တစ်ခု ထည့်ပါ။",
      tooMany: "မေးခွန်း ၁၀၀ ခု သို့မဟုတ် ထိုထက်နည်းသာ ထည့်ပါ။", tooLong: "မေးခွန်းတစ်ခုလျှင် စာလုံး ၁,၀၀၀ အောက် ထားပါ။",
      loading: "ဉာဏ်စမ်းများ ဖွင့်နေသည်…", noQuizzes: "ဉာဏ်စမ်း မရှိသေးပါ။ အသစ်တစ်ခု ဖန်တီးပါ။",
      submittedWord: "ပို့ပြီး", attempts: "တင်သွင်းမှုများ", noAttempts: "တင်သွင်းမှု မရှိသေးပါ။",
      status: "အခြေအနေ", score: "ရမှတ် /၁၀၀", saveGrade: "အမှတ် သိမ်းမည်", graded: "အမှတ် သိမ်းပြီးပါပြီ။",
      badScore: "ရမှတ်ကို ၀ နှင့် ၁၀၀ ကြား ထည့်ပါ။", submitted: "ပို့ပြီး", reviewed: "စစ်ဆေးပြီး", needs_revision: "ပြင်ဆင်ရန်",
      edit: "ပြင်မည်", delete: "ဖျက်မည်", confirmDelete: "ဤဉာဏ်စမ်းနှင့် တင်သွင်းမှုများကို ဖျက်မလား။",
      deleted: "ဉာဏ်စမ်း ဖျက်ပြီးပါပြီ။", fail: "သိမ်းမရပါ။ ပြန်ကြိုးစားပါ။", questionOne: "မေးခွန်း", questionMany: "မေးခွန်း"
    }
  };
  const text = k => copy[lang === "my" ? "my" : "en"][k] || k;
  SUBS.push("quiz");

  const ui = { form: null, open: {}, draft: null };
  const quizzes = d => d.quizzes || [];
  const attemptsOf = (d, id) => (d.quizAttempts || []).filter(a => a.quizId === id);
  const nameOf = id => (members.find(m => m.studentId === id) || {}).studentName || id;
  const questionsOf = q => Array.isArray(q.questions) ? q.questions : [];
  const pClass = s => s === "reviewed" ? "s-approved" : s === "needs_revision" ? "s-rejected" : "s-pending";
  const statusText = s => text(s === "reviewed" ? "reviewed" : s === "needs_revision" ? "needs_revision" : "submitted");
  const qCount = n => `${n} ${text(n === 1 ? "questionOne" : "questionMany")}`;

  const formHtml = d => {
    const quiz = ui.form ? quizzes(d).find(x => x.id === ui.form) : null;
    const draft = ui.draft && ui.draft.key === ui.form ? ui.draft : null;
    const value = k => esc(draft ? draft[k] : quiz ? quiz[k] || "" : "");
    const questions = draft ? draft.questions : quiz ? questionsOf(quiz).join("\n") : "";
    return `<form id="qz-form" class="group form" style="margin-top:14px" novalidate>
      <label><span>${text("title")}</span><input name="title" maxlength="150" value="${value("title")}"></label>
      <label class="essay"><span>${text("instructions")}</span><textarea name="instructions" rows="3" maxlength="3000">${value("instructions")}</textarea></label>
      <label><span>${text("due")}</span><input name="dueDate" type="date" value="${value("dueDate")}"></label>
      <label class="essay"><span>${text("questions")}</span><textarea name="questions" rows="7" placeholder="${esc(text("questionsHelp"))}">${esc(questions)}</textarea></label>
    </form>
    <button class="btn wide" id="qz-save" type="button">${text(quiz ? "saveEdit" : "save")}</button>
    <button class="link" id="qz-cancel" type="button">${text("cancel")}</button>`;
  };

  const attemptHtml = (quiz, attempt) => {
    const status = attempt.status || "submitted";
    const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
    return `<details class="qz-stu"><summary><b>${esc(nameOf(attempt.studentId))}</b>
      <span class="pill ${pClass(status)}">${statusText(status)}</span>
      <span class="qz-score">${status === "reviewed" ? esc(attempt.score) + " / 100" : "—"}</span></summary>
      <div class="qz-stu-body"><ol class="qz-answers">${questionsOf(quiz).map((q, i) =>
        `<li><small>${esc(q)}</small><span>${esc(answers[i] || "—")}</span></li>`).join("")}</ol>
      <form class="group form" data-qz-grade="${esc(attempt.id)}" novalidate>
        <label><span>${text("status")}</span><select name="status">${opts([["reviewed", text("reviewed")], ["needs_revision", text("needs_revision")]], status === "needs_revision" ? "needs_revision" : "reviewed")}</select></label>
        <label><span>${text("score")}</span><input name="score" type="number" min="0" max="100" step="1" inputmode="numeric" value="${Number.isFinite(Number(attempt.score)) ? Number(attempt.score) : 0}"></label>
      </form>
      <button class="btn small wide" type="button" data-qz-grade-save="${esc(attempt.id)}">${text("saveGrade")}</button></div></details>`;
  };

  const quizHtml = (d, quiz) => {
    const list = attemptsOf(d, quiz.id).sort((a, b) => nameOf(a.studentId).localeCompare(nameOf(b.studentId)));
    return `<details class="qz-card" data-qz-id="${esc(quiz.id)}"${ui.open[quiz.id] ? " open" : ""}><summary>
      <span class="qz-title">${esc(quiz.title)}</span>
      <span class="qz-meta">${text("due")} ${esc(quiz.dueDate ? fmt(quiz.dueDate) : "—")} · ${qCount(questionsOf(quiz).length)} · ${list.length} ${text("submittedWord")}</span></summary>
      <div class="qz-body">${quiz.instructions ? `<p class="qz-copy">${esc(quiz.instructions)}</p>` : ""}
      <ol class="qz-q">${questionsOf(quiz).map(q => `<li>${esc(q)}</li>`).join("")}</ol>
      <div class="acts"><button class="btn small ghost" type="button" data-qz-edit="${esc(quiz.id)}">${text("edit")}</button>
      <button class="btn small danger" type="button" data-qz-del="${esc(quiz.id)}">${text("delete")}</button></div>
      <p class="sub">${text("attempts")}</p><div class="qz-students">${list.map(a => attemptHtml(quiz, a)).join("") || `<p class="note">${text("noAttempts")}</p>`}</div></div></details>`;
  };

  BODY.quiz = (c, d) => {
    if (!d.quizLoaded) return `<p class="note" style="margin-top:14px">${text("loading")}</p>`;
    const list = quizzes(d).slice().sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    return (ui.form !== null ? formHtml(d) : `<button class="btn wide" id="qz-new" type="button">${text("newQuiz")}</button>`) +
      (list.length ? list.map(q => quizHtml(d, q)).join("") : `<ul class="group" style="margin-top:14px"><li class="empty"><div>${text("noQuizzes")}</div></li></ul>`);
  };

  BIND.quiz = (c, d) => {
    if (!d.quizLoaded) {
      if (!d.quizLoading) {
        d.quizLoading = true;
        Promise.all([db.collection("quizzes").where("classId", "==", c.id).get(), db.collection("attempts").where("classId", "==", c.id).get()])
          .then(([qz, at]) => {
            d.quizzes = qz.docs.map(x => Object.assign({ id: x.id }, x.data()));
            d.quizAttempts = at.docs.map(x => Object.assign({ id: x.id }, x.data()));
            d.quizLoaded = true; render();
          }).catch(err => { console.error(err); d.quizLoading = false; toast(text("fail")); });
      }
      return;
    }
    $$("details[data-qz-id]").forEach(el => el.ontoggle = () => { ui.open[el.dataset.qzId] = el.open; });
    const form = $("#qz-form");
    if (form) {
      form.addEventListener("input", () => {
        const f = form.elements;
        ui.draft = { key: ui.form, title: f.title.value, instructions: f.instructions.value, dueDate: f.dueDate.value, questions: f.questions.value };
      });
      $("#qz-save").onclick = guard(async () => {
        const f = form.elements, title = f.title.value.trim(), instructions = f.instructions.value.trim(), dueDate = f.dueDate.value;
        const questions = f.questions.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
        if (!title || title.length > 150 || !dueDate || instructions.length > 3000 || !questions.length) return toast(text("need"));
        if (questions.length > 100) return toast(text("tooMany"));
        if (questions.some(q => q.length > 1000)) return toast(text("tooLong"));
        const editing = ui.form ? quizzes(d).find(x => x.id === ui.form) : null;
        const data = { title, instructions, dueDate, questions };
        if (editing) {
          data.updatedAt = FV.serverTimestamp();
          await db.collection("quizzes").doc(editing.id).update(data);
          Object.assign(editing, data);
          toast(text("updated"));
        } else {
          data.classId = c.id; data.teacherId = me.id; data.createdAt = FV.serverTimestamp();
          const ref = await db.collection("quizzes").add(data);
          (d.quizzes = d.quizzes || []).push(Object.assign({ id: ref.id }, data, { createdAt: { ms: Date.now() } }));
          toast(text("saved"));
        }
        ui.form = null; ui.draft = null; render();
      });
      $("#qz-cancel").onclick = () => { ui.form = null; ui.draft = null; render(); };
    }
    const newBtn = $("#qz-new");
    if (newBtn) newBtn.onclick = () => { ui.form = ""; ui.draft = null; render(); };
    $$("[data-qz-edit]").forEach(b => b.onclick = () => { ui.form = b.dataset.qzEdit; ui.draft = null; render(); });
    $$("[data-qz-del]").forEach(b => b.onclick = guard(async () => {
      const quiz = quizzes(d).find(x => x.id === b.dataset.qzDel);
      if (!quiz || !confirm(text("confirmDelete"))) return;
      await Promise.all(attemptsOf(d, quiz.id).map(a => db.collection("attempts").doc(a.id).delete()));
      await db.collection("quizzes").doc(quiz.id).delete();
      d.quizzes = quizzes(d).filter(x => x.id !== quiz.id);
      d.quizAttempts = (d.quizAttempts || []).filter(x => x.quizId !== quiz.id);
      toast(text("deleted")); render();
    }));
    $$("[data-qz-grade-save]").forEach(b => b.onclick = guard(async () => {
      const attempt = (d.quizAttempts || []).find(x => x.id === b.dataset.qzGradeSave);
      const f = b.parentElement.querySelector("form[data-qz-grade]");
      if (!attempt || !f) return;
      const score = Number(f.elements.score.value), status = f.elements.status.value;
      if (!Number.isFinite(score) || score < 0 || score > 100 || !["reviewed", "needs_revision"].includes(status)) return toast(text("badScore"));
      const patch = { status, score, reviewedAt: FV.serverTimestamp() };
      await db.collection("attempts").doc(attempt.id).update(patch);
      Object.assign(attempt, patch);
      const card = b.closest("details[data-qz-id]"); if (card) ui.open[card.dataset.qzId] = true;
      toast(text("graded")); render();
    }));
  };
})();
