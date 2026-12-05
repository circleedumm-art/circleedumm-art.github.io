/* CLC UI sound. Tiny WebAudio cues, no files, no network, muted until the visitor opts in.
   The AudioContext is only created after a real user gesture, so nothing ever autoplays.
   Public API: Sound.tick(), Sound.success(), Sound.error(), Sound.toggle(), Sound.set(flag). */
(function () {
  "use strict";
  var KEY = "clc_sound";
  var LABEL = {
    en: { name: "Sound", on: "Sound on", off: "Sound off" },
    my: { name: "အသံ", on: "အသံ ဖွင့်ထားသည်", off: "အသံ ပိတ်ထားသည်" }
  };
  var on = false;
  try { on = localStorage.getItem(KEY) === "1"; } catch (e) {}

  var ctx = null, master = null;

  function AudioCtor() { return window.AudioContext || window.webkitAudioContext; }
  function ensure() {
    if (!on || !AudioCtor()) return null;
    if (!ctx) {
      try {
        ctx = new (AudioCtor())();
        master = ctx.createGain();
        master.gain.value = 0.06;   // deliberately quiet: UI feedback, not music
        master.connect(ctx.destination);
      } catch (e) { return null; }
    }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
    return master;
  }
  function tone(freq, delay, dur, type, level) {
    var out = ensure(); if (!out) return;
    var start = ctx.currentTime + delay;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level == null ? 0.7 : level, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain); gain.connect(out);
    osc.start(start); osc.stop(start + dur + 0.03);
    osc.onended = function () { try { osc.disconnect(); gain.disconnect(); } catch (e) {} };
  }

  function lang() { return (document.documentElement.lang || "en").indexOf("my") === 0 ? "my" : "en"; }
  function paint() {
    var l = LABEL[lang()];
    var list = document.querySelectorAll("#soundBtn, [data-sound-toggle]");
    for (var i = 0; i < list.length; i++) {
      list[i].setAttribute("aria-pressed", on ? "true" : "false");
      list[i].setAttribute("aria-label", l.name);
      list[i].title = on ? l.on : l.off;
    }
  }
  function store() { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} }

  var Sound = {
    get enabled() { return on; },
    tick: function () { if (on) tone(660, 0, 0.03, "triangle", 0.5); },
    success: function () { if (on) { tone(523.25, 0, 0.09, "sine", 0.55); tone(783.99, 0.08, 0.16, "sine", 0.45); } },
    error: function () { if (on) { tone(165, 0, 0.14, "sine", 0.8); tone(110, 0.025, 0.17, "sine", 0.55); } },
    set: function (flag) {
      if (flag && !on) { on = true; store(); paint(); Sound.tick(); }
      else if (!flag && on) { Sound.tick(); on = false; store(); paint(); }
    },
    toggle: function () { Sound.set(!on); }
  };

  function bind() {
    var list = document.querySelectorAll("#soundBtn, [data-sound-toggle]");
    for (var i = 0; i < list.length; i++) {
      if (list[i].getAttribute("data-sound-bound")) continue;
      list[i].setAttribute("data-sound-bound", "1");
      list[i].addEventListener("click", function (e) { e.preventDefault(); Sound.toggle(); });
    }
    paint();
  }

  // A soft tick on taps of real controls. Typing and secondary clicks stay silent.
  document.addEventListener("pointerdown", function (e) {
    if (!on || !(e.target instanceof Element)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest("#soundBtn, [data-sound-toggle], input, textarea, select, [contenteditable=true]")) return;
    if (e.target.closest("a, button, summary, [role=button], [role=tab]")) Sound.tick();
  }, { passive: true });

  window.Sound = Sound;
  window.CLCSound = Sound;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
