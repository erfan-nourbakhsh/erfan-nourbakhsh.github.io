/*! Beyond the Hype — interactive Ethical AI Integration story */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STEPS = [
    { k: "mot", title: "Student motivations", icon: "fa-bolt",
      body: "By early 2025, 92% of students use generative AI (up from 66% in 2024). Drivers are pragmatic: 51% cite saving time, 50% improving quality. 88% already use AI in assessments—a bottom-up “shadow pedagogy.”",
      bits: ["92% adoption", "51% save time", "50% improve quality", "88% in assessments"] },
    { k: "gap", title: "Ethics gap", icon: "fa-balance-scale",
      body: "Only 36% receive formal guidance on proper AI use, yet 18% paste AI-generated text into submissions. Just 20% say copying AI output is acceptable—practice outruns stated norms.",
      bits: ["36% guided", "18% paste AI text", "20% say paste OK", "Shadow pedagogy"] },
    { k: "gender", title: "Gendered risk", icon: "fa-venus-mars",
      body: "Female students report higher concern: 53% worry about misconduct (vs 35% male) and 51% about misinformation (vs 30%). Males more often use AI for skill-building (36% vs 22%).",
      bits: ["53% vs 35% misconduct", "51% vs 30% misinfo", "36% vs 22% skills", "Inclusive design"] },
    { k: "model", title: "Ethical AI Integration", icon: "fa-university",
      body: "Faculty trail students: 72% have tried AI, only 14% feel confident. The paper’s model answers with three pillars—literacy training, gender-inclusive policies, and AI-transparent assessment redesign.",
      bits: ["Literacy training", "Gender-inclusive policy", "Assessment redesign", "14% faculty confidence"] }
  ];

  function build(root) {
    var st = { step: 0 };
    root.innerHTML =
      '<div class="bth-seg" data-g="step">' + STEPS.map(function (s, i) {
        return '<button type="button" data-v="' + i + '"><i class="fas ' + s.icon + '"></i> ' + (i + 1) + ". " + s.title.split(" ")[0] + "</button>";
      }).join("") + "</div>" +
      '<div class="bth-rail" data-rail></div>' +
      '<div class="bth-body">' +
        '<div class="bth-viz" aria-hidden="true"></div>' +
        '<div class="bth-copy"><h3></h3><p class="bth-p"></p><div class="bth-chips"></div></div>' +
      "</div>";

    function go(i) { st.step = i; render(); }

    function render() {
      var s = STEPS[st.step];
      root.querySelectorAll(".bth-seg button").forEach(function (b) {
        b.classList.toggle("is-on", +b.dataset.v === st.step);
      });
      root.querySelector("[data-rail]").innerHTML = STEPS.map(function (x, i) {
        return '<button type="button" class="bth-rail-step' + (i === st.step ? " is-on" : (i < st.step ? " is-done" : "")) + '" data-v="' + i + '">' +
          '<span class="bth-rail-num">' + (i + 1) + "</span>" +
          '<span class="bth-rail-lab">' + x.title + "</span></button>" +
          (i < STEPS.length - 1 ? '<span class="bth-rail-arr" aria-hidden="true"></span>' : "");
      }).join("");
      root.querySelectorAll("[data-rail] button").forEach(function (b) {
        b.addEventListener("click", function () { go(+b.dataset.v); });
      });
      root.querySelector(".bth-copy h3").textContent = s.title;
      root.querySelector(".bth-p").textContent = s.body;
      root.querySelector(".bth-chips").innerHTML = s.bits.map(function (t) { return "<em>" + t + "</em>"; }).join("");
      var viz = root.querySelector(".bth-viz");
      viz.className = "bth-viz is-" + st.step;
      viz.innerHTML = draw(st.step);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { viz.classList.add("is-anim"); });
      });
    }

    function draw(step) {
      if (step === 0) return vizMot();
      if (step === 1) return vizGap();
      if (step === 2) return vizGender();
      return vizModel();
    }

    function vizMot() {
      var bars = [
        { l: "AI adoption 2025", v: 92, c: "is-teal" },
        { l: "AI in assessments", v: 88, c: "is-teal" },
        { l: "Save time", v: 51, c: "is-gold" },
        { l: "Improve quality", v: 50, c: "is-gold" }
      ];
      return '<div class="bth-panel">' +
        '<p class="bth-note bth-enter" style="--d:0">Shadow pedagogy · student-driven uptake</p>' +
        '<div class="bth-bars">' + bars.map(function (b, i) {
          return '<div class="bth-bar-row bth-enter" style="--d:' + (i + 1) + '">' +
            '<span class="bth-bar-lab">' + b.l + "</span>" +
            '<div class="bth-bar-track"><i class="bth-bar-fill ' + b.c + '" style="--w:' + b.v + '%"></i></div>' +
            '<strong class="bth-bar-val">' + b.v + "%</strong></div>";
        }).join("") + "</div>" +
        '<div class="bth-callout bth-enter" style="--d:6"><strong>66% → 92%</strong><span>adoption jump from 2024 to early 2025</span></div>' +
      "</div>";
    }

    function vizGap() {
      return '<div class="bth-panel bth-gap">' +
        '<div class="bth-gap-grid">' +
          '<div class="bth-stat bth-enter is-warn" style="--d:0"><strong>92%</strong><span>use AI tools</span></div>' +
          '<div class="bth-stat bth-enter is-ok" style="--d:1"><strong>36%</strong><span>get formal guidance</span></div>' +
          '<div class="bth-stat bth-enter is-bad" style="--d:2"><strong>18%</strong><span>paste AI into work</span></div>' +
          '<div class="bth-stat bth-enter" style="--d:3"><strong>20%</strong><span>say pasting is OK</span></div>' +
        "</div>" +
        '<div class="bth-gap-flow bth-enter" style="--d:4">' +
          '<div class="bth-chip-box">Practice</div><span class="bth-arr"></span>' +
          '<div class="bth-chip-box is-mid">No clear norms</div><span class="bth-arr"></span>' +
          '<div class="bth-chip-box is-bad">Integrity risk</div>' +
        "</div>" +
        '<p class="bth-note bth-enter" style="--d:6">Use outruns policy · ethics gap widens</p>' +
      "</div>";
    }

    function vizGender() {
      var rows = [
        { l: "Misconduct concern", f: 53, m: 35 },
        { l: "Misinfo concern", f: 51, m: 30 },
        { l: "Skill-building use", f: 22, m: 36 }
      ];
      return '<div class="bth-panel">' +
        '<div class="bth-legend bth-enter" style="--d:0"><i class="is-f"></i> Female <i class="is-m"></i> Male</div>' +
        '<div class="bth-gend">' + rows.map(function (r, i) {
          return '<div class="bth-gend-row bth-enter" style="--d:' + (i + 1) + '">' +
            '<span class="bth-bar-lab">' + r.l + "</span>" +
            '<div class="bth-twin">' +
              '<div class="bth-bar-track"><i class="bth-bar-fill is-f" style="--w:' + r.f + '%"></i></div>' +
              '<em>' + r.f + "%</em>" +
              '<div class="bth-bar-track"><i class="bth-bar-fill is-m" style="--w:' + r.m + '%"></i></div>' +
              '<em>' + r.m + "%</em>" +
            "</div></div>";
        }).join("") + "</div>" +
        '<p class="bth-note bth-enter" style="--d:5">Design literacy for caution and confidence</p>' +
      "</div>";
    }

    function vizModel() {
      var pillars = [
        { t: "Literacy training", d: "AI evaluation, bias detection, ethical use · UNESCO-aligned" },
        { t: "Gender-inclusive policies", d: "Support anxiety gaps · fair access to AI competence" },
        { t: "Assessment redesign", d: "AI-transparent tasks · human synthesis required" }
      ];
      return '<div class="bth-panel">' +
        '<div class="bth-pillars">' + pillars.map(function (p, i) {
          return '<div class="bth-pillar bth-enter" style="--d:' + i + '">' +
            '<span class="bth-pillar-num">' + (i + 1) + "</span>" +
            "<strong>" + p.t + "</strong><p>" + p.d + "</p></div>";
        }).join("") + "</div>" +
        '<div class="bth-callout bth-enter" style="--d:4"><strong>72% faculty tried AI</strong><span>only 14% feel confident · close the readiness gap</span></div>' +
      "</div>";
    }

    root.querySelectorAll(".bth-seg button").forEach(function (b) {
      b.addEventListener("click", function () { go(+b.dataset.v); });
    });
    render();
  }

  function init() {
    document.querySelectorAll('[data-bth="overview"]').forEach(function (host) {
      host.classList.add("bth-ov", "is-in");
      build(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
