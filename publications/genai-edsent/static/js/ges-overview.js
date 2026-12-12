/*! GenAI-EdSent interactive sentiment lab */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var APPS = [
    { name: "Edu AI", cat: "Homework", pos: 95.9, note: "Speed, step-by-step help, personalization",
      tags: [["accuracy", "pos"], ["speed", "pos"], ["personalization", "pos"]] },
    { name: "Answer.AI", cat: "Homework", pos: 92.7, note: "Fast tutor answers, conceptual support",
      tags: [["tutor help", "pos"], ["concepts", "pos"], ["fast", "pos"]] },
    { name: "Question.AI", cat: "Homework", pos: 87.9, note: "Chatbot + math help; ads mentioned",
      tags: [["math help", "pos"], ["ads", "neg"], ["chatbot", "pos"]] },
    { name: "Blackboard", cat: "LMS", pos: 55.3, note: "Crashes / instability complaints",
      tags: [["crashes", "neg"], ["LMS", "neg"], ["unstable", "neg"]] },
    { name: "Tutor AI", cat: "Companion", pos: 41.7, note: "Outdated AI, thin features",
      tags: [["outdated", "neg"], ["thin features", "neg"]] },
    { name: "Teacher AI", cat: "Language", pos: 21.8, note: "Speech recognition / missing features",
      tags: [["speech fail", "neg"], ["missing features", "neg"]] }
  ];

  var PIPE = [
    { k: "scrape", title: "Scrape Play Store", icon: "fa-cloud-download-alt",
      body: "Pull metadata and reviews for ~20-22 top GenAI ed-apps (ratings, downloads, generative-AI claims). Corpus spans up to Nov 2025, tens of thousands to millions of reviews per app.",
      bits: ["Google Play", "22 apps screened", "20 analyzed", "Metadata + reviews"],
      bubbles: [["review scrape", "pos"], ["metadata", "pos"], ["ratings", "pos"], ["downloads", "pos"]] },
    { k: "roberta", title: "RoBERTa sentiment", icon: "fa-brain",
      body: "Binary positive/negative labels via RoBERTa (TweetNLP-style). Mixed reviews resolve into a clear polarity for ranking.",
      bits: ["Transformer NLP", "Binary labels", "Cross-app %", "Scalable"],
      bubbles: [["positive", "pos"], ["negative", "neg"], ["polarity", "pos"], ["rank", "pos"]] },
    { k: "gpt4o", title: "GPT-4o key points", icon: "fa-list-ul",
      body: "Sentiment-labeled reviews feed GPT-4o to extract concise praise and complaint bullets without drowning in raw text.",
      bits: ["Key-point extract", "Pos + neg", "Per-app", "Frequency-aware"],
      bubbles: [["praise", "pos"], ["complaints", "neg"], ["bullets", "pos"]] },
    { k: "gpt5", title: "GPT-5 themes", icon: "fa-layer-group",
      body: "GPT-5 synthesizes top positive/negative themes per app and category (efficiency vs paywalls, ads, glitches) for the roadmap.",
      bits: ["Theme synthesis", "7 categories", "Developer cues", "Policy cues"],
      bubbles: [["efficiency", "pos"], ["paywalls", "neg"], ["ads", "neg"], ["roadmap", "pos"]] }
  ];

  var CATS = [
    { name: "Homework helpers", pos: 85, tone: "high" },
    { name: "Quiz generators", pos: 75, tone: "mid" },
    { name: "Language / LMS", pos: 55, tone: "low" }
  ];

  function build(root) {
    var st = { pipe: 0, app: 0, timer: null };
    root.innerHTML =
      '<div class="ges-lab">' +
        '<div class="ges-pipe-seg" data-pipe></div>' +
        '<div class="ges-pipe-viz" data-pipe-viz></div>' +
        '<div class="ges-split">' +
          '<div class="ges-rank" data-rank></div>' +
          '<div class="ges-detail" data-detail></div>' +
        '</div>' +
        '<div class="ges-cats" data-cats></div>' +
      '</div>';

    function meter(pos) {
      var neg = Math.max(0, 100 - pos);
      return '<div class="ges-meter" aria-hidden="true">' +
        '<i class="is-pos" style="--w:' + pos + '%"></i>' +
        '<i class="is-neg" style="--w:' + neg + '%"></i>' +
        '</div>';
    }

    function fillMeters(scope) {
      requestAnimationFrame(function () {
        (scope || root).querySelectorAll(".ges-meter i").forEach(function (el) {
          el.style.width = "0";
          requestAnimationFrame(function () {
            el.style.width = getComputedStyle(el).getPropertyValue("--w");
          });
        });
      });
    }

    function renderPipe() {
      var s = PIPE[st.pipe];
      root.querySelector("[data-pipe]").innerHTML = PIPE.map(function (p, i) {
        return '<button type="button" class="' + (i === st.pipe ? "is-on" : "") + '" data-v="' + i + '">' +
          '<i class="fas ' + p.icon + '"></i> ' + (i + 1) + ". " + p.title.split(" ")[0] + "</button>";
      }).join("");
      root.querySelectorAll("[data-pipe] button").forEach(function (b) {
        b.addEventListener("click", function () {
          st.pipe = +b.dataset.v;
          pauseAuto();
          renderPipe();
          startAuto();
        });
      });
      var viz = root.querySelector("[data-pipe-viz]");
      viz.className = "ges-pipe-viz is-" + st.pipe;
      viz.innerHTML =
        '<div class="ges-flow">' +
          PIPE.map(function (p, i) {
            return '<div class="ges-node' + (i === st.pipe ? " is-on" : "") + '">' +
              '<i class="fas ' + p.icon + '"></i><span>' + p.title + "</span></div>" +
              (i < PIPE.length - 1 ? '<span class="ges-flow-arr"></span>' : "");
          }).join("") +
        '</div>' +
        '<div class="ges-bubbles">' +
          (s.bubbles || []).map(function (b) {
            return '<span class="is-' + b[1] + '">' + b[0] + "</span>";
          }).join("") +
        '</div>' +
        '<div class="ges-pipe-copy">' +
          "<h3>" + s.title + "</h3>" +
          '<p>' + s.body + "</p>" +
          '<div class="ges-chips">' + s.bits.map(function (t) { return "<em>" + t + "</em>"; }).join("") + "</div>" +
        "</div>";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { viz.classList.add("is-anim"); });
      });
    }

    function renderApps() {
      root.querySelector("[data-rank]").innerHTML =
        '<div class="ges-rank-head"><span>App sentiment rank</span><span>Click a row</span></div>' +
        APPS.map(function (a, i) {
          return '<button type="button" class="ges-app' + (i === st.app ? " is-on" : "") + '" data-v="' + i + '">' +
            '<strong>' + a.name + "</strong>" +
            '<em>' + a.cat + "</em>" +
            meter(a.pos) +
            '<b>' + a.pos.toFixed(1) + "%</b></button>";
        }).join("");
      root.querySelectorAll(".ges-app").forEach(function (b) {
        b.addEventListener("click", function () {
          st.app = +b.dataset.v;
          renderApps();
          renderDetail();
        });
      });
      fillMeters(root.querySelector("[data-rank]"));
    }

    function renderDetail() {
      var a = APPS[st.app];
      var tone = a.pos >= 80 ? "is-hot" : (a.pos >= 60 ? "is-warm" : "is-cold");
      root.querySelector("[data-detail]").innerHTML =
        '<div class="ges-card ' + tone + '">' +
          '<p class="ges-kicker">' + a.cat + "</p>" +
          "<h3>" + a.name + "</h3>" +
          '<div class="ges-big">' + a.pos.toFixed(1) + "<small>% positive</small></div>" +
          meter(a.pos) +
          '<div class="ges-bubbles">' +
            (a.tags || []).map(function (t) {
              return '<span class="is-' + t[1] + '">' + t[0] + "</span>";
            }).join("") +
          "</div>" +
          "<p>" + a.note + "</p></div>";
      fillMeters(root.querySelector("[data-detail]"));
    }

    function renderCats() {
      root.querySelector("[data-cats]").innerHTML =
        '<div class="ges-cat-head">Category averages (paper trends)</div>' +
        '<div class="ges-cat-row">' + CATS.map(function (c, i) {
          return '<div class="ges-cat ' + c.tone + '" style="--d:' + i + '">' +
            "<strong>" + c.name + "</strong>" +
            '<span>~' + c.pos + "% positive</span>" +
            meter(c.pos) +
          "</div>";
        }).join("") + "</div>";
      root.querySelector("[data-cats]").classList.add("is-anim");
      fillMeters(root.querySelector("[data-cats]"));
    }

    function pauseAuto() {
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
    }
    function startAuto() {
      if (reduce) return;
      pauseAuto();
      st.timer = setInterval(function () {
        st.pipe = (st.pipe + 1) % PIPE.length;
        renderPipe();
      }, 4200);
    }

    renderPipe();
    renderApps();
    renderDetail();
    renderCats();
    startAuto();

    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) startAuto();
        else pauseAuto();
      });
    }, { threshold: 0.15 });
    io.observe(root);
  }

  var TYPES = [
    { name: "Quiz & Question", icon: "fa-question-circle",
      blurb: "Generate quizzes and prompt banks from notes or topics.",
      apps: [
        { n: "AI Questions Generator", o: false },
        { n: "AI Quiz Generator", o: false },
        { n: "Kahoot!", o: false },
        { n: "Quiz AI", o: true },
        { n: "Studocu", o: true }
      ] },
    { name: "Study Companions", icon: "fa-layer-group",
      blurb: "Multi-tool tutors that mix chat, math, and study help.",
      apps: [
        { n: "Academi AI", o: false },
        { n: "Answer.AI", o: false },
        { n: "Nerd AI", o: true },
        { n: "StudyX", o: true },
        { n: "Tutor AI", o: false },
        { n: "Question.AI", o: false },
        { n: "Help AI", o: false }
      ] },
    { name: "Homework Helpers", icon: "fa-book-open",
      blurb: "Instant homework help; strongest positive sentiment band.",
      apps: [
        { n: "Edu AI", o: false },
        { n: "Quizard AI", o: false },
        { n: "Course Hero", o: false },
        { n: "Studocu", o: true },
        { n: "Homework AI", o: true },
        { n: "Gauth", o: true },
        { n: "Brainly", o: true }
      ] },
    { name: "Math Solvers", icon: "fa-square-root-alt",
      blurb: "Equation-first tools for STEM problem solving.",
      apps: [
        { n: "Mathos AI", o: false },
        { n: "Gauth", o: true },
        { n: "Brainly", o: true },
        { n: "Homework AI", o: true }
      ] },
    { name: "Document Tools", icon: "fa-file-alt",
      blurb: "Summaries, document chat, and content digestion.",
      apps: [
        { n: "School Hack", o: false },
        { n: "StudyX", o: true },
        { n: "Nerd AI", o: true }
      ] },
    { name: "LMS", icon: "fa-chalkboard-teacher",
      blurb: "Course shells and class logistics; weaker sentiment.",
      apps: [{ n: "Blackboard", o: false }] },
    { name: "Language", icon: "fa-language",
      blurb: "Language practice apps; lowest positive share in the study.",
      apps: [{ n: "Teacher AI", o: false }] }
  ];

  function buildTypes(root) {
    var st = { i: 2 }; // Homework Helpers as default (strongest story)
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var auto = null;

    function paint() {
      var t = TYPES[st.i];
      var overlapN = t.apps.filter(function (a) { return a.o; }).length;
      root.innerHTML =
        '<div class="ges-orbit" data-orbit>' +
          TYPES.map(function (c, i) {
            return '<button type="button" class="ges-orbit-node' + (i === st.i ? " is-on" : "") +
              '" style="--i:' + i + '" data-v="' + i + '">' +
              '<i class="fas ' + c.icon + '"></i><b>' + c.name + "</b>" +
              (c.apps.some(function (a) { return a.o; }) ? "<small>has overlaps</small>" : "") +
              "</button>";
          }).join("") +
          '<div class="ges-orbit-hub">' +
            '<div class="ges-hub-count">' + t.apps.length + "</div>" +
            "<strong>" + t.name + "</strong>" +
            "<em>" + (st.i + 1) + " of 7 types</em>" +
          "</div>" +
        "</div>" +
        '<div class="ges-types-detail">' +
          "<h3><i class=\"fas " + t.icon + "\"></i> " + t.name + "</h3>" +
          "<p>" + t.blurb + (overlapN ? " (" + overlapN + " overlap" + (overlapN > 1 ? "s" : "") + ")." : ".") + "</p>" +
          '<div class="ges-types-apps">' +
            t.apps.map(function (a) {
              return '<span class="' + (a.o ? "is-overlap" : "") + '">' + a.n + (a.o ? " · multi" : "") + "</span>";
            }).join("") +
          "</div>" +
        "</div>" +
        '<div class="ges-types-legend">' +
          '<span><i class="a"></i>Single-category app</span>' +
          '<span><i class="b"></i>Multifunctional overlap</span>' +
        "</div>";

      root.querySelectorAll(".ges-orbit-node").forEach(function (b) {
        b.addEventListener("click", function () {
          st.i = +b.dataset.v;
          stopAuto();
          paint();
          startAuto();
        });
      });
    }

    function stopAuto() {
      if (auto) { clearInterval(auto); auto = null; }
    }
    function startAuto() {
      if (reduce) return;
      stopAuto();
      auto = setInterval(function () {
        st.i = (st.i + 1) % TYPES.length;
        paint();
      }, 3800);
    }

    paint();
    startAuto();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) startAuto();
        else stopAuto();
      });
    }, { threshold: 0.2 });
    io.observe(root);
  }

  function init() {
    document.querySelectorAll('[data-ges="lab"]').forEach(function (host) {
      host.classList.add("ges-host", "is-in");
      build(host);
    });
    document.querySelectorAll('[data-ges="types"]').forEach(function (host) {
      buildTypes(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
