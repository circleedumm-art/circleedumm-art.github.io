/* =========================================================
   CLC website – public site
   Programs and the schedule now come from the admin dashboard.
   The starter programs live in defaults.js.
   ========================================================= */

const LINKS = {
  fb: "https://www.facebook.com/CLCburmese",
  yt: "https://youtube.com/@circle-edu-mm?si=1MOFKR3IR7KA-s1F",
  tt: "https://www.tiktok.com/@circle.edu.mm"   // paste your TikTok link here; the link stays hidden while this is empty
};

const DATA = {
  programs: DEFAULT_PROGRAMS.slice(),   // replaced by your Programs from the database once you add them
  guides: {}, quotes: [],
  schedule: []                          // filled from classes you mark "Show on website"
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const DAYS = {
  en: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
  my: ["တနင်္လာ","အင်္ဂါ","ဗုဒ္ဓဟူး","ကြာသပတေး","သောကြာ","စနေ","တနင်္ဂနွေ"]
};

const T = {
  en: {
    skip:"Skip to content",
    nav_about:"About", nav_programs:"Programs", nav_schedule:"Schedule", nav_verify:"Certificate check", nav_enrol:"Enrol", login:"Log in",
    hero_title:"Learn together. Grow together.",
    hero_sub:"English and life-skills learning for youths in Myanmar, with volunteer teachers who care.",
    hero_kicker:"English & life skills · Myanmar",
    trust_teachers:"Volunteer teachers", trust_who:"Myanmar youth & adults",
    cta_enrol:"Enrol now", cta_programs:"See programs",
    about_kicker:"Our story",
    about_h:"About CLC",
    about_p:"Circle Learning Centre began as a Facebook page. Since then, volunteer teachers have helped youths and adults who struggle with English to speak with confidence.",
    f1_k:"Founded", f1_v:"2021", f2_k:"Founder", f2_v:"Mr. Peter", f3_k:"Who we serve", f3_v:"Myanmar youths and adults",
    band_k:"Your learning path", band_1:"Learn", band_1_l:"English & life skills in class", band_2:"Practise", band_2_l:"Speak in the conversation club", band_3:"Certify", band_3_l:"Check your CLC certificate online",
    prog_kicker:"What we teach", prog_h:"Programs", prog_p:"English and life-skills programs for youths and adults in Myanmar. Choose a program to start your enrolment.", prog_cta:"View details", sched_kicker:"Open classes", sched_h:"Class schedule", sched_p:"Classes shown on the website appear here with their day, time and place.",
    sched_note:"Times may change – please check before you join.", sched_none:"The schedule will be posted soon.", dashboard:"Dashboard", portal:"My classes",
    verify_kicker:"Certificate check", verify_h:"Verify a certificate", verify_p:"Enter the certificate number to check whether it was issued by Circle Learning Centre.", verify_code:"Certificate number", verify_btn:"Check certificate", alumni_h:"Already a CLC student?", alumni_p:"Sign in to your student portal to apply for another class. We will link your request to your existing student account.", alumni_cta:"Sign in and apply", enrol_kicker:"Join a class", enrol_h:"Enrol in a class",
    enrol_p:"Send your details. A teacher or admin will review them and email you your login ID and password once approved.",
    steps_h:"How enrolment works", step1:"Choose a program", step1_d:"Pick the class that fits you.", step2:"Send your details", step2_d:"Fill in the enrolment form.", step3:"Get your login by email", step3_d:"Once approved, we email your ID and password.",
    f_name:"Full name", f_contact:"Email address", f_course:"Program", f_note:"Note", f_submit:"Send enrolment",
    f_ok_title:"Enrolment received",
    f_ok:"Received. If you are chosen for a CLC class, we will notify you by email.",
    f_next_title:"What happens next",
    f_next_1:"A teacher or admin reviews your details.",
    f_next_2:"If you are chosen, we email your login ID and password.",
    f_next_3:"Sign in to your student portal to see your class.",
    f_ref:"Reference",
    err_name_required:"Please enter your full name.",
    err_email_required:"Please enter your email address.",
    err_verify_required:"Please enter a certificate number.",
    f_email_note:"If you are chosen for a CLC class, we will send the notification to this email. Please use an email you check often.",
    f_bad:"Please enter a valid email address.",
    f_privacy:"Your name and email are used only to process your enrolment and to contact you.",
    guide_h:"How to use this website", guide_p:"Short videos that show you how the website works.", g_guest:"For visitors", g_student:"For students", g_teacher:"For teachers", watch:"Watch video",
    f_schol:"Scholarship (optional)", schol_none:"I do not need a scholarship", schol_half:"Apply for 50% scholarship", schol_full:"Apply for 100% scholarship",
    schol_warn:"Scholarships are limited. Please apply only if you really need support and have a reasonable reason.",
    f_essay:"Describe your situation and why you need a scholarship (30–250 words, or 3–10 sentences if you write in Burmese)",
    essay_words:"words", essay_sentences:"sentences", essay_short:"Please explain a little more (at least 30 words, or 3 sentences in Burmese).", essay_long:"Your answer is too long (250 words, or 10 sentences in Burmese, at most).",
    rev_kicker:"Student reviews", rev_h:"What our students say", rev_p:"Reviews from students who completed a CLC class.", rev_none:"Reviews from our students will appear here soon.", rev_more:"Read more",
    rev_count_one:"student review", rev_count_many:"student reviews", rev_out_of_5:"out of 5 stars", rev_no_rating:"No rating", rev_dot:"Go to review", rev_dots:"Review pages",
    foot_contact:"Contact & social", foot_fb_note:"Questions? Message us on Facebook.", foot_links:"Quick links", foot_lang:"Language & theme", foot_lang_note:"Use the EN / မြန်မာ switch and the moon button in the header to change language and theme.", foot_reviews:"Reviews", foot_top:"Back to top", foot_install:"Install app",
    theme_dark:"Switch to dark mode", theme_light:"Switch to light mode", sound_effects:"Sound effects",
    r_student:"Student", r_teacher:"Teacher", r_admin:"Admin",
    l_id:"ID", l_pw:"Password", l_signin:"Sign in", l_google:"Continue with Google",
    l_soon:"Your ID and password are given by the CLC admin.", close:"Close", logout:"Log out",
    l_bad:"Wrong ID or password.", l_notadmin:"This Google account is not the CLC admin.", l_in:"Signed in.", e_fail:"Could not send. Check your internet and try again.",
    f_sending:"Sending…",
    f_slow:"This is taking a while. Your form is still being sent, so please do not send it again.",
    e_offline:"You appear to be offline. Check your internet and try again.",
    e_denied:"We could not accept this form. Please check your details and try again. If it keeps happening, message us on Facebook."
  },
  my: {
    skip:"အကြောင်းအရာသို့ ကျော်သွားရန်",
    nav_about:"အကြောင်း", nav_programs:"သင်တန်းများ", nav_schedule:"အချိန်ဇယား", nav_verify:"လက်မှတ်စစ်ဆေးရန်", nav_enrol:"စာရင်းသွင်း", login:"ဝင်ရန်",
    hero_title:"အတူလေ့လာသင်ယူရင်း အတူတိုးတက်ကြမယ်",
    hero_sub:"အင်္ဂလိပ်စာ သင်ယူလိုသော မြန်မာနိုင်ငံသားတိုင်း အဖိုးအခ အသက်သာဆုံးနည်းလမ်းဖြင့် အင်္ဂလိပ်စာတတ်ရမည်။",
    hero_kicker:"အင်္ဂလိပ်စာနှင့် ဘဝကျွမ်းကျင်မှု · မြန်မာ",
    trust_teachers:"စေတနာ့ဝန်ထမ် ဆရာများ", trust_who:"မြန်မာ လူငယ်နှင့် လူကြီးများ",
    cta_enrol:"စာရင်းသွင်းမည်", cta_programs:"သင်တန်းများကြည့်မည်",
    about_kicker:"ကျွန်ုပ်တို့၏ ဇာတ်လမ်း",
    about_h:"CLC အကြောင်း",
    about_p:"Circle Learning Centre ကို Facebook စာမျက်နှာအဖြစ် စတင်ခဲ့ပါသည်။ စေတနာ့ဝန်ထမ်း ဆရာများက အင်္ဂလိပ်စာ အခက်အခဲရှိသော လူငယ်နှင့် လူကြီးများ ယုံကြည်မှုရှိရှိ စကားပြောနိုင်လာစေရန် ကူညီခဲ့ကြသည်။",
    f1_k:"စတင်တည်ထောင်ချိန်", f1_v:"၂၀၂၁", f2_k:"တည်ထောင်သူ", f2_v:"ဆရာပီတာ", f3_k:"ဝန်ဆောင်မှုပေးသူများ", f3_v:"မြန်မာလူငယ်နှင့် လူကြီးများ",
    band_k:"သင့် သင်ယူမှု လမ်းကြောင်း", band_1:"သင်ယူ", band_1_l:"အတန်းထဲတွင် အင်္ဂလိပ်စာနှင့် ဘဝကျွမ်းကျင်မှု", band_2:"လေ့ကျင့်", band_2_l:"စကားပြော အဖွဲ့တွင် ပြောဆိုလေ့ကျင့်ပါ", band_3:"လက်မှတ်", band_3_l:"သင့် CLC လက်မှတ်ကို အွန်လိုင်းတွင် စစ်ဆေးပါ",
    prog_kicker:"ကျွန်ုပ်တို့ သင်ကြားပေးသော", prog_h:"သင်တန်းများ", prog_p:"မြန်မာနိုင်ငံရှိ လူငယ်နှင့် လူကြီးများအတွက် အင်္ဂလိပ်စာနှင့် ဘဝကျွမ်းကျင်မှု သင်တန်းများ။ စာရင်းသွင်းရန် သင်တန်းတစ်ခုကို ရွေးပါ။", prog_cta:"အသေးစိတ် ကြည့်ရန်", sched_kicker:"ဖွင့်လှစ်ထားသော အတန်းများ", sched_h:"အတန်း အချိန်ဇယား", sched_p:"ဝက်ဘ်ဆိုက်တွင် ပြသထားသော အတန်းများကို နေ့၊ အချိန်နှင့် နေရာအပါအဝင် ဤနေရာတွင် ကြည့်နိုင်ပါသည်။",
    sched_note:"အချိန်များ ပြောင်းလဲနိုင်ပါသည်။ မတက်ခင် ပြန်လည်စစ်ဆေးပါ။", sched_none:"အချိန်ဇယားကို မကြာမီ ကြေညာပါမည်။", dashboard:"Dashboard", portal:"ကျွန်ုပ်၏ အတန်းများ",
    verify_kicker:"လက်မှတ် စစ်ဆေးခြင်း", verify_h:"သင်တန်းဆင်းလက်မှတ် စစ်ဆေးရန်", verify_p:"Circle Learning Centre မှ ထုတ်ပေးသော လက်မှတ် ဟုတ်မဟုတ် စစ်ဆေးရန် လက်မှတ်နံပါတ် ထည့်ပါ။", verify_code:"လက်မှတ်နံပါတ်", verify_btn:"စစ်ဆေးမည်", alumni_h:"CLC ကျောင်းသားဟောင်းဖြစ်ပါသလား။", alumni_p:"အခြားသင်တန်းသို့ လျှောက်ထားရန် ကျောင်းသားပေါ်တယ်သို့ ဝင်ပါ။ သင့်လျှောက်လွှာကို ရှိပြီးသားအကောင့်နှင့် ချိတ်ဆက်ပေးပါမည်။", alumni_cta:"ဝင်ပြီး လျှောက်ထားမည်", enrol_kicker:"အတန်းတစ်ခုသို့ ဝင်ရောက်ရန်", enrol_h:"သင်တန်း စာရင်းသွင်းရန်",
    enrol_p:"သင့်အချက်အလက်ကို ပေးပို့ပါ။ ဆရာ သို့မဟုတ် အက်ဒမင်က စစ်ဆေးပြီး အတည်ပြုပြီးလျှင် ID နှင့် စကားဝှက်ကို အီးမေးလ်ဖြင့် ပေးပို့ပါမည်။",
    steps_h:"စာရင်းသွင်းပုံ အဆင့်များ", step1:"သင်တန်း ရွေးပါ", step1_d:"သင့်နှင့် ကိုက်ညီသော အတန်းကို ရွေးပါ။", step2:"အချက်အလက် ပေးပို့ပါ", step2_d:"စာရင်းသွင်းပုံစံကို ဖြည့်ပါ။", step3:"အီးမေးလ်ဖြင့် ဝင်ရန် အချက်အလက် ရယူပါ", step3_d:"အတည်ပြုပြီးပါက ID နှင့် စကားဝှက်ကို အီးမေးလ်ဖြင့် ပေးပို့ပါမည်။",
    f_name:"အမည်အပြည့်အစုံ", f_contact:"အီးမေးလ်", f_course:"သင်တန်း", f_note:"မှတ်ချက်", f_submit:"လျှောက်ထားမည်",
    f_ok_title:"စာရင်းသွင်းမှု လက်ခံရရှိပါပြီ",
    f_ok:"လက်ခံရရှိပါပြီ။ CLC သင်တန်းအတွက် ရွေးချယ်ခံရပါက အီးမေးလ်ဖြင့် အကြောင်းကြားပါမည်။",
    f_next_title:"နောက်ထပ် ဖြစ်လာမည့်အရာ",
    f_next_1:"ဆရာ သို့မဟုတ် အက်ဒမင်က သင့်အချက်အလက်ကို စစ်ဆေးပါမည်။",
    f_next_2:"ရွေးချယ်ခံရပါက ID နှင့် စကားဝှက်ကို အီးမေးလ်ဖြင့် ပေးပို့ပါမည်။",
    f_next_3:"သင့်အတန်းကို ကြည့်ရန် ကျောင်းသားပေါ်တယ်သို့ ဝင်ပါ။",
    f_ref:"ကိုးကားနံပါတ်",
    err_name_required:"သင့်အမည် အပြည့်အစုံကို ထည့်ပါ။",
    err_email_required:"သင့်အီးမေးလ်ကို ထည့်ပါ။",
    err_verify_required:"လက်မှတ်နံပါတ်ကို ထည့်ပါ။",
    f_email_note:"CLC သင်တန်းအတွက် ရွေးချယ်ခံရပါက ဤအီးမေးလ်သို့ အကြောင်းကြားပါမည်။ ပုံမှန်ကြည့်ရှုသော အီးမေးလ်ကို အသုံးပြုပါ။",
    f_bad:"မှန်ကန်သော အီးမေးလ်လိပ်စာ ထည့်ပါ။",
    f_privacy:"သင့်အမည်နှင့် အီးမေးလ်ကို စာရင်းသွင်းမှု စီစဉ်ရန်နှင့် ဆက်သွယ်ရန်အတွက်သာ အသုံးပြုပါမည်။",
    guide_h:"ဝက်ဘ်ဆိုက် အသုံးပြုပုံ", guide_p:"ဝက်ဘ်ဆိုက်ကို မည်သို့အသုံးပြုရမည်ကို ဗီဒီယိုတိုများဖြင့် ကြည့်ပါ။", g_guest:"ဧည့်သည်များအတွက်", g_student:"ကျောင်းသားများအတွက်", g_teacher:"ဆရာများအတွက်", watch:"ဗီဒီယို ကြည့်မည်",
    f_schol:"ပညာသင်ဆု (ရွေးချယ်စရာ)", schol_none:"ပညာသင်ဆု မလိုအပ်ပါ", schol_half:"ပညာသင်ဆု ၅၀% လျှောက်မည်", schol_full:"ပညာသင်ဆု ၁၀၀% လျှောက်မည်",
    schol_warn:"ပညာသင်ဆုများမှာ အကန့်အသတ်ရှိပါသည်။ အမှန်တကယ် အကူအညီလိုအပ်ပြီး သင့်လျော်သော အကြောင်းပြချက်ရှိမှသာ လျှောက်ထားပါ။",
    f_essay:"ပညာသင်ဆု လိုအပ်သည့် သင့်အခြေအနေကို ဖော်ပြပါ (အင်္ဂလိပ်လို စကားလုံး ၃၀–၂၅၀၊ မြန်မာလို ဝါကျ ၃–၁၀ ကြောင်း)",
    essay_words:"စကားလုံး", essay_sentences:"ဝါကျ", essay_short:"ပိုမိုအသေးစိတ် ရေးသားပါ (အနည်းဆုံး စကားလုံး ၃၀ သို့မဟုတ် မြန်မာလို ဝါကျ ၃ ကြောင်း)။", essay_long:"ရေးသားချက် ရှည်လွန်းပါသည် (စကားလုံး ၂၅၀ သို့မဟုတ် မြန်မာလို ဝါကျ ၁၀ ကြောင်းအထိ)။",
    rev_kicker:"ကျောင်းသား အမြင်များ", rev_h:"ကျောင်းသားများ၏ အမြင်", rev_p:"CLC အတန်းများ ပြီးဆုံးခဲ့သော ကျောင်းသားများ၏ အမြင်များ။", rev_none:"ကျောင်းသားများ၏ အမြင်များကို ဤနေရာတွင် မကြာမီ ပြသပါမည်။", rev_more:"ဆက်ဖတ်ရန်",
    rev_count_one:"ကျောင်းသား အမြင်", rev_count_many:"ကျောင်းသား အမြင်များ", rev_out_of_5:"ကြယ် ၅ ပွင့်အနက်", rev_no_rating:"အဆင့်သတ်မှတ်ချက် မရှိ", rev_dot:"အမြင်သို့ သွားရန်", rev_dots:"အမြင် စာမျက်နှာများ",
    foot_contact:"ဆက်သွယ်ရန် နှင့် လူမှုကွန်ရက်", foot_fb_note:"မေးခွန်းများရှိပါသလား။ Facebook တွင် ဆက်သွယ်မေးမြန်းပါ။", foot_links:"အမြန်လင့်ခ်များ", foot_lang:"ဘာသာစကား နှင့် အပြင်အဆင်", foot_lang_note:"ဘာသာစကားနှင့် အပြင်အဆင်ကို ပြောင်းရန် ခေါင်းစီးရှိ EN / မြန်မာ နှင့် လခြမ်းခလုတ်ကို အသုံးပြုပါ။", foot_reviews:"အမြင်များ", foot_top:"အပေါ်သို့ ပြန်သွားရန်", foot_install:"အက်ပ် ထည့်သွင်းရန်",
    theme_dark:"အမှောင်မုဒ်သို့ ပြောင်းမည်", theme_light:"အလင်းမုဒ်သို့ ပြောင်းမည်", sound_effects:"အသံများ",
    r_student:"ကျောင်းသား", r_teacher:"ဆရာ", r_admin:"အက်ဒမင်",
    l_id:"ID", l_pw:"စကားဝှက်", l_signin:"ဝင်မည်", l_google:"Google ဖြင့် ဆက်လုပ်မည်",
    l_soon:"ID နှင့် စကားဝှက်ကို CLC အက်ဒမင်က ပေးပါမည်။", close:"ပိတ်မည်", logout:"ထွက်မည်",
    l_bad:"ID သို့မဟုတ် စကားဝှက် မှားနေပါသည်။", l_notadmin:"ဤ Google အကောင့်သည် CLC အက်ဒမင် မဟုတ်ပါ။", l_in:"ဝင်ရောက်ပြီးပါပြီ။", e_fail:"ပို့မရပါ။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။",
    f_sending:"ပို့နေပါသည်…",
    f_slow:"အချိန်ကြာနေပါသည်။ သင့်လျှောက်လွှာကို ပို့နေဆဲဖြစ်သဖြင့် ထပ်မံမပို့ပါနှင့်။",
    e_offline:"အင်တာနက် မရှိဟု ထင်ရပါသည်။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။",
    e_denied:"လျှောက်လွှာကို လက်မခံနိုင်ပါ။ အချက်အလက်များကို စစ်ဆေးပြီး ပြန်ကြိုးစားပါ။ ဆက်ဖြစ်နေပါက Facebook တွင် ဆက်သွယ်ပါ။"
  }
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
};
let lang = store.get("clc_lang") || "en";

/* ---------- Language ---------- */
function renderLang() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => el.textContent = T[lang][el.dataset.i18n]);
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $$("[data-sound-toggle]").forEach(b => b.setAttribute("aria-label", T[lang].sound_effects));
  syncThemeBtn();
  syncTabCapsule();
  /* An error already on screen changes language with the page. */
  $$("[aria-invalid=true]").forEach(el => {
    const box = errorBox(el);
    if (box && el.dataset.errKey) box.textContent = T[lang][el.dataset.errKey];
  });

  $("#programList").innerHTML = DATA.programs.map((p, i) => {
    const meta = p.level ? `<small class="prog-meta">${esc(levelText(p.level, lang))}</small>` : "";
    return `
    <li class="prog">
      <button class="prog-go" type="button" data-course="${i}">
        <span class="dot" aria-hidden="true">${esc(p.icon)}</span>
        <span class="t"><b>${esc(p[lang])}</b><small>${esc(p[lang + "_d"])}</small>${meta}</span>
        <span class="prog-cta">${esc(T[lang].prog_cta)}</span>
      </button>
    </li>`;
  }).join("");

  $("#scheduleList").innerHTML = DATA.schedule.length ? DATA.schedule.slice().sort((x, y) => firstKey(x) - firstKey(y)).map(s => {
    const p = DATA.programs.find(y => y.id === s.programId), dur = durationText(s, lang);
    return `<li class="cls"><div class="c"><b>${esc((p ? p[lang] : "") + (s.label ? " - " + s.label : ""))}</b>
      <span class="when">${esc(whenText(s, DAYS[lang], lang))}</span>
      <small>${esc(s["venue_" + lang] || "")}${s.level ? (s["venue_" + lang] ? " · " : "") + esc(levelText(s.level, lang)) : ""}</small>
      <small>${esc(tzLabel(s.tz || DEFAULT_TZ))}${dur ? " · " + esc(dur) : ""}</small><small>${Number(s.priceMMK || 0) === 0 ? "Free" : Number(s.priceMMK).toLocaleString() + " MMK"}</small></div></li>`; }).join("") : `<li class="empty">${T[lang].sched_none}</li>`;

  const gl = [["guest", "g_guest"], ["student", "g_student"], ["teacher", "g_teacher"]].filter(([k]) => safeUrl(DATA.guides[k]));
  $("#guide").hidden = !gl.length;
  $("#guideList").innerHTML = gl.map(([k, tk]) => `<li class="guide"><b>${T[lang][tk]}</b>${videoBlock(DATA.guides[k], "▶ " + T[lang].watch)}</li>`).join("");

  $("#quoteList").innerHTML = DATA.quotes.length ? DATA.quotes.map((q, i) => {
    const p = DATA.programs.find(x => x.id === q.programId);
    const r = Number(q.rating) || 0;
    const starLabel = r ? `${r} ${T[lang].rev_out_of_5}` : T[lang].rev_no_rating;
    return `<figure class="quote"><div class="stars" role="img" aria-label="${esc(starLabel)}">${stars(r)}</div><blockquote>${esc(q.text)}</blockquote><button class="more" type="button" data-q="${i}" hidden>${T[lang].rev_more}</button><figcaption>${esc(q.name)}${p ? " · " + esc(p[lang]) : ""}</figcaption></figure>`; }).join("")
    : `<p class="note">${T[lang].rev_none}</p>`;
  $(".qnav").hidden = !DATA.quotes.length;

  const ratings = DATA.quotes.map(q => Number(q.rating)).filter(n => Number.isFinite(n) && n > 0);
  const count = DATA.quotes.length;
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
  const summary = $("#revSummary");
  summary.hidden = !count;
  if (count) {
    const label = count === 1 ? T[lang].rev_count_one : T[lang].rev_count_many;
    summary.textContent = ratings.length ? `${avg.toFixed(1)} / 5 · ${count} ${label}` : `${count} ${label}`;
  }

  const dots = $("#qDots");
  dots.setAttribute("aria-label", T[lang].rev_dots);
  dots.hidden = count < 2;
  dots.innerHTML = count > 1 ? DATA.quotes.map((q, i) => `<button type="button" data-qdot="${i}" aria-label="${esc(T[lang].rev_dot)} ${i + 1}"${i === 0 ? ' aria-current="true"' : ""}></button>`).join("") : "";
  markClamped();
  syncQDots();

  const ss = $("#scholSel"), keepS = ss.value || "none";
  ss.innerHTML = [["none", "schol_none"], ["half", "schol_half"], ["full", "schol_full"]].map(([v, k]) => `<option value="${v}">${T[lang][k]}</option>`).join(""); ss.value = keepS;
  updateEssay();

  const sel = $("#courseSelect"), keep = sel.value;
  sel.innerHTML = DATA.programs.map((p, i) => `<option value="${i}">${esc(p[lang])}</option>`).join("");
  if (keep) sel.value = keep;
}
$$("[data-lang]").forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set("clc_lang", lang); renderLang(); });

/* ---------- Theme (follows the phone/computer until you choose) ---------- */
function syncThemeBtn() {
  const b = $("#themeBtn"); if (!b) return;
  const dark = document.documentElement.dataset.theme === "dark";
  const label = T[lang][dark ? "theme_light" : "theme_dark"];
  b.setAttribute("aria-label", label);
  b.setAttribute("aria-pressed", String(dark));
  b.title = label;
}
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]').content = THEME_COLORS[t] || THEME_COLORS.light;
  syncThemeBtn();
}
setTheme(store.get("clc_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeBtn").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(t); store.set("clc_theme", t);
};

/* ---------- Section scrollspy: only the section crossing the middle counts ----------
   Hero, reviews and the footer sit outside the tracked sections, so the active
   pill clears there instead of pointing at a destination that is not on screen. */
(() => {
  const ids = ["about", "programs", "schedule", "verify", "enrol"];
  const links = new Map(ids.map(id => [id, $(`.tabs a[href="#${id}"]`)]));
  const sections = ids.map(id => document.getElementById(id)).filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;
  let current = "";
  const set = id => {
    if (id === current) return;
    current = id;
    links.forEach((a, key) => {
      if (!a) return;
      if (key === id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    syncTabCapsule();
  };
  const ratios = new Map();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => ratios.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
    let best = "", top = 0;
    ratios.forEach((r, id) => { if (r > top) { top = r; best = id; } });
    set(best);
  }, { rootMargin: "-45% 0px -45% 0px", threshold: [0, .01, .2, .5, .75, 1] });
  sections.forEach(s => io.observe(s));
  links.forEach((a, id) => a && a.addEventListener("click", () => set(id)));
  syncTabCapsule();
})();

/* ---------- Scholarship essay (shown only when applying) ---------- */
function updateEssay() {
  const on = $("#scholSel").value !== "none";
  $("#essayLbl").hidden = !on; $("#scholNote").hidden = !on;
  const st = essayStats($("#essay").value), cnt = $("#essayCount");
  cnt.hidden = !on;
  cnt.textContent = `${st.n} / ${st.max} ${T[lang]["essay_" + st.unit]}`;
  cnt.className = "note" + (st.n > st.max ? " bad" : "");
}
$("#scholSel").onchange = updateEssay; $("#essay").oninput = updateEssay;

/* ---------- Tap a program → jump to enrol with it selected ---------- */
$("#programList").addEventListener("click", e => {
  const li = e.target.closest("[data-course]"); if (!li) return;
  $("#courseSelect").value = li.dataset.course;
  $("#enrol").scrollIntoView({ behavior: "smooth" });
});

/* ---------- Enrol form ---------- */
const enrolBtn = $("#enrolBtn");
function setSending(on) {
  enrolBtn.disabled = on;
  enrolBtn.setAttribute("aria-busy", String(on));
  enrolBtn.dataset.i18n = on ? "f_sending" : "f_submit";   // keeps the right language if the page re-renders
  enrolBtn.textContent = T[lang][enrolBtn.dataset.i18n];
}
function errorBox(input) {
  const id = input.getAttribute("aria-describedby");
  return id ? document.getElementById(id) : null;
}
function setFieldError(input, key) {
  input.setAttribute("aria-invalid", "true");
  input.dataset.errKey = key;
  const box = errorBox(input);
  if (box) { box.textContent = T[lang][key]; box.hidden = false; }
  return input;
}
function clearFieldError(input) {
  input.removeAttribute("aria-invalid");
  delete input.dataset.errKey;
  const box = errorBox(input);
  if (box) { box.hidden = true; box.textContent = ""; }
}
function showEnrolSuccess(ref) {
  const ok = $("#enrolOk");
  $("#enrolRef").hidden = !ref;
  if (ref) $("#enrolRefId").textContent = ref;
  ok.hidden = false;
  ok.focus();
  if (window.clcSound) window.clcSound.success();
}
["input", "change"].forEach(ev => $("#enrolForm").addEventListener(ev, e => {
  $("#enrolOk").hidden = true;
  if (e.target.matches("[aria-invalid]")) clearFieldError(e.target);
}));
$("#enrolForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (enrolBtn.disabled) return;   // already sending
  const f = e.target;
  if (f.website && f.website.value) { f.reset(); showEnrolSuccess(""); return; }   // honeypot: bots fill this hidden field
  const marks = [];
  if (!f.name.value.trim()) marks.push([f.name, "err_name_required"]);
  if (!f.contact.value.trim()) marks.push([f.contact, "err_email_required"]);
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contact.value.trim())) marks.push([f.contact, "f_bad"]);
  const schol = f.scholarship.value, essay = schol === "none" ? "" : f.essay.value.trim(), st = essayStats(essay);
  if (schol !== "none" && st.n < st.min) marks.push([f.essay, "essay_short"]);
  else if (schol !== "none" && st.n > st.max) marks.push([f.essay, "essay_long"]);
  if (marks.length) {
    marks.forEach(([input, key]) => setFieldError(input, key));
    if (window.clcSound) window.clcSound.error();
    toast(T[lang][marks[0][1]], "error");
    marks[0][0].focus();
    return;
  }
  const entry = { scholarship: schol, essay, name: f.name.value.trim(), email: f.contact.value.trim(),
                  course: DATA.programs[f.course.value].en, note: f.note.value.trim(), status: "pending" };
  if (navigator.onLine === false) { toast(T[lang].e_offline, "error"); return; }
  $("#enrolOk").hidden = true; setSending(true);
  const slow = setTimeout(() => toast(T[lang].f_slow), 15000);
  try {
    if (!db) throw new Error("Firebase is not configured");
    const ref = await db.collection("enrolments").add({ ...entry, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    f.reset(); updateEssay(); showEnrolSuccess(ref.id);
  } catch (err) {
    console.error(err);
    toast(T[lang][err.code === "permission-denied" ? "e_denied" : err.code === "unavailable" ? "e_offline" : "e_fail"], "error");
  } finally { clearTimeout(slow); setSending(false); }

});

/* ---------- Certificate check ---------- */
const verifyForm = $("#verifyForm");
verifyForm.addEventListener("submit", e => {
  const input = verifyForm.elements.code;
  if (input.value.trim()) { clearFieldError(input); return; }
  e.preventDefault();
  setFieldError(input, "err_verify_required");
  if (window.clcSound) window.clcSound.error();
  toast(T[lang].err_verify_required, "error");
  input.focus();
});
verifyForm.addEventListener("input", () => clearFieldError(verifyForm.elements.code));

/* ---------- Login sheet ---------- */
const scrim = $("#scrim");
const openSheet = () => { scrim.hidden = false; trapFocus(scrim); };
/* ---------- Reviews: equal-size cards that scroll sideways; "Read more" shows the whole review ---------- */
// Show "Read more" only on cards whose text is cut off.
function markClamped() {
  $$("#quoteList .quote").forEach(f => { const b = f.querySelector("blockquote"), m = f.querySelector(".more"); m.hidden = true; m.hidden = !(b.scrollHeight > b.clientHeight + 1); });
}
addEventListener("resize", () => { markClamped(); syncQDots(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { markClamped(); syncQDots(); });
const qStep = () => { const c = $("#quoteList .quote"); return c ? c.offsetWidth + 14 : 300; };
let qDotFrame = 0;
function syncQDots() {
  const list = $("#quoteList"), dots = $("#qDots");
  if (!list || !dots || dots.hidden) return;
  const step = qStep();
  const idx = step ? Math.max(0, Math.min(DATA.quotes.length - 1, Math.round(list.scrollLeft / step))) : 0;
  $$("[data-qdot]", dots).forEach((b, i) => {
    if (i === idx) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
}
$("#quoteList").addEventListener("scroll", () => {
  cancelAnimationFrame(qDotFrame);
  qDotFrame = requestAnimationFrame(syncQDots);
}, { passive: true });
$("#qDots").addEventListener("click", e => {
  const b = e.target.closest("[data-qdot]"); if (!b) return;
  $("#quoteList").scrollTo({ left: Number(b.dataset.qdot) * qStep(), behavior: "smooth" });
});
$("#qDots").addEventListener("keydown", e => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const btns = $$("[data-qdot]", $("#qDots")), i = btns.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const next = btns[(i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
  next.focus(); next.click();
});
$("#qPrev").onclick = () => $("#quoteList").scrollBy({ left: -qStep(), behavior: "smooth" });
$("#qNext").onclick = () => $("#quoteList").scrollBy({ left: qStep(), behavior: "smooth" });
const revScrim = $("#revScrim"), closeReview = () => { releaseTrap(revScrim); revScrim.hidden = true; };
$("#quoteList").addEventListener("click", e => {
  const b = e.target.closest(".more"), q = b && DATA.quotes[Number(b.dataset.q)]; if (!q) return;
  const p = DATA.programs.find(x => x.id === q.programId);
  const r = Number(q.rating) || 0;
  const starLabel = r ? `${r} ${T[lang].rev_out_of_5}` : T[lang].rev_no_rating;
  $("#revBody").innerHTML = `<div class="stars" role="img" aria-label="${esc(starLabel)}">${stars(r)}</div><blockquote>${esc(q.text)}</blockquote><p class="note">${esc(q.name)}${p ? " · " + esc(p[lang]) : ""}</p>`;
  revScrim.hidden = false; trapFocus(revScrim);
});
revScrim.addEventListener("click", e => { if (e.target === revScrim || e.target.closest("[data-close-rev]")) closeReview(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !revScrim.hidden) closeReview(); });

const closeSheet = () => { releaseTrap(scrim); scrim.hidden = true; $("#loginBtn").focus(); };
$("#loginBtn").onclick = openSheet; $("#closeSheet").onclick = closeSheet;
scrim.addEventListener("click", e => { if (e.target === scrim) closeSheet(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !scrim.hidden) closeSheet(); });
$$("#roleSeg button").forEach(b => b.onclick = () => {
  $$("#roleSeg button").forEach(x => x.setAttribute("aria-pressed", x === b));
  const admin = b.dataset.role === "admin";
  $("#loginForm").hidden = admin; $("#signIn").hidden = admin; $("#googleBtn").hidden = !admin;
});

/* ---------- Firebase ---------- */
const live = typeof firebase !== "undefined" && typeof firebaseConfig !== "undefined";
let auth = null, db = null;
if (live) { firebase.initializeApp(firebaseConfig); auth = firebase.auth(); db = firebase.firestore(); }

async function loadContent() {
  if (!db) return;
  try {
    const [pr, sc, gd, tm] = await Promise.all([db.collection("programs").orderBy("order").get(), db.collection("publicSchedule").get(),
      db.collection("siteContent").doc("guides").get().catch(() => null), db.collection("testimonials").orderBy("createdAt", "desc").limit(12).get().catch(() => null)]);
    if (!pr.empty) DATA.programs = pr.docs.map(d => ({ id: d.id, ...d.data() }));
    DATA.schedule = sc.docs.map(d => d.data());
    DATA.guides = gd && gd.exists ? gd.data() : {}; DATA.quotes = tm ? tm.docs.map(d => d.data()) : [];
    renderLang();
  } catch (e) { console.warn("Could not load site content:", e); }
}
loadContent();

function toast(msg, kind) {
  const t = $("#toast"), isErr = kind === "error";
  t.textContent = msg;
  t.setAttribute("role", isErr ? "alert" : "status");
  t.setAttribute("aria-live", isErr ? "assertive" : "polite");
  t.hidden = false;
  clearTimeout(toast.id);
  toast.id = setTimeout(() => t.hidden = true, isErr ? 8000 : 4000);
}
function loginErr(msg) { const p = $("#loginErr"); p.textContent = msg || ""; p.hidden = !msg; }

let goPortal = false;
$("#signIn").onclick = async () => {
  loginErr();
  if (!auth) return loginErr("Firebase is not set up yet.");
  const id = $("#loginForm").elements.id.value.trim().toLowerCase(), pw = $("#loginForm").elements.pw.value;
  if (!id || !pw) return;
  try { goPortal = true; await auth.signInWithEmailAndPassword(`${id}@${ID_DOMAIN}`, pw); }
  catch (err) { goPortal = false; loginErr(T[lang].l_bad); }
};
$("#googleBtn").onclick = async () => {
  loginErr();
  if (!auth) return loginErr("Firebase is not set up yet.");
  try {
    const { user } = await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    if (user.email !== ADMIN_EMAIL) { await auth.signOut(); loginErr(T[lang].l_notadmin); } else location.href = "admin.html";
  } catch (err) { console.error(err); }
};
if (auth) auth.onAuthStateChanged(async user => {
  const admin = !!user && user.email === ADMIN_EMAIL;
  let portal = null;
  if (user && !admin) {
    try { const d = await db.collection("users").doc(user.uid).get(); if (d.exists && d.data().role === "student") portal = "student.html"; else if (d.exists && d.data().role === "teacher") portal = "teacher.html"; } catch (e) { console.warn(e); }
  }
  $("#loginBtn").dataset.i18n = admin ? "dashboard" : portal ? "portal" : user ? "logout" : "login";
  $("#loginBtn").onclick = admin ? () => location.href = "admin.html" : portal ? () => location.href = portal : user ? () => auth.signOut() : openSheet;
  $("#logoutLink").hidden = !user;
  if (user) { closeSheet(); if (portal && goPortal) location.href = portal; else if (!admin && !portal) toast(T[lang].l_in); }
  renderLang();
});
$("#logoutLink").onclick = e => { e.preventDefault(); if (auth) auth.signOut(); };

/* ---------- Footer ---------- */
[["fb", "fb"], ["yt", "yt"], ["tt", "tt"]].forEach(([id, k]) => {
  const a = $("#" + id);
  if (LINKS[k]) { a.href = LINKS[k]; a.target = "_blank"; a.rel = "noopener"; } else a.hidden = true;
});
$("#footFbNote").hidden = !LINKS.fb;
$("#yr").textContent = new Date().getFullYear();
renderLang();

/* ---------- Gentle reveal as sections scroll into view ---------- */
(function () {
  const els = $$("main section.wrap, footer.wrap");
  document.documentElement.classList.add("js");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.05 });
  els.forEach(e => { e.classList.add("reveal"); io.observe(e); });
})();
