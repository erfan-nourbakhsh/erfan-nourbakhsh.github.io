/*! Contamination review interactive figures */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TIERS = [
    {
      id: "T1", name: "Exact", sev: "Critical", sevKey: "critical",
      det: 92, detLabel: "High",
      mech: "Verbatim or near-verbatim test instances in the training corpus.",
      evidence: ["MMLU 57% option guessing (GPT-4, baseline 25%)", "HumanEval 10-gram collisions"],
      detect: ["string", "likelihood"],
      mitigate: ["static"],
      ex: {
        test: "Which gas do plants absorb for photosynthesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂",
        train: "<mark>Which gas do plants absorb for photosynthesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂</mark>",
        note: "Identical tokens: any n-gram filter catches it."
      }
    },
    {
      id: "T2", name: "Syntactic", sev: "High", sevKey: "high",
      det: 62, detLabel: "Medium",
      mech: "Test data present after surface transformation: paraphrasing, shuffling, or retokenization.",
      evidence: ["GPT-4-level scores from paraphrased fine-tuning (13B)", "MMLU-CF reveals lexical leakage"],
      detect: ["likelihood", "statistical"],
      mitigate: ["static", "itd"],
      ex: {
        test: "Which gas do plants absorb for photosynthesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂",
        train: "Plants <mark>absorb</mark> which <mark>gas</mark> during <mark>photosynthesis</mark>? (A) <mark>CO₂</mark> (B) H₂ (C) <mark>O₂</mark> (D) N₂",
        note: "Paraphrase + shuffled options defeat n-gram filters."
      }
    },
    {
      id: "T3", name: "Semantic", sev: "Moderate", sevKey: "moderate",
      det: 30, detLabel: "Low",
      mech: "Semantically equivalent content without lexical overlap: translations, reformulations, domain transfers.",
      evidence: ["Cross-lingual inflation (DeepContam): translated MMLU / HumanEval"],
      detect: ["statistical", "prompted"],
      mitigate: ["dynamic"],
      ex: {
        test: "Which gas do plants absorb for photosynthesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂",
        train: "¿Qué gas absorben las plantas para la fotosíntesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂",
        note: "Same meaning, almost no shared English tokens."
      }
    },
    {
      id: "T4", name: "Task-level", sev: "Variable", sevKey: "variable",
      det: 12, detLabel: "Very low",
      mech: "Exposure to task format, reasoning pattern, or domain knowledge without specific test instances.",
      evidence: ["GSM1K accuracy drops up to 8% (ρ = 0.60)", "Task contamination on zero-shot benchmarks"],
      detect: ["statistical"],
      mitigate: ["dynamic"],
      ex: {
        test: "Which gas do plants absorb for photosynthesis? (A) O₂ (B) CO₂ (C) N₂ (D) H₂",
        train: "Q: Which gas do animals exhale? (A) … (B) … → Answer: (B)  ·  thousands of same-format items",
        note: "No test item seen; only the format and pattern."
      }
    }
  ];

  var FAMILIES = [
    {
      key: "string", name: "String-Matching", access: "white", accessLabel: "White-box", pos: 6,
      best: "T1 exact audits",
      summary: "Default first-line audit for T1: scalable and interpretable, standard in major model disclosures. Weak under paraphrase; cannot cover T3–T4.",
      papers: [
        { t: "Evading Data Contamination Detection… is (too) Easy", a: "Dekoninck et al." }
      ]
    },
    {
      key: "likelihood", name: "Likelihood-Based", access: "gray", accessLabel: "Gray-box", pos: 34,
      best: "Open-weight memorization",
      summary: "Exploits lower perplexity on memorized content. Strong gray-box family for open-weight models; sensitive to format and probability access.",
      papers: [
        { t: "Detecting Pretraining Data from Large Language Models", a: "Shi et al." },
        { t: "Min-K%++: Improved Baseline for Pre-Training Data Detection", a: "Zhang et al." },
        { t: "Generalization or Memorization: Data Contamination…", a: "Dong et al." },
        { t: "An Open-Source Data Contamination Report for LLMs", a: "Li et al." },
        { t: "Pretraining Data Detection: Divergence-based Calibration", a: "Zhang et al." }
      ]
    },
    {
      key: "mia", name: "Membership Inference", access: "gray", accessLabel: "Gray-box", pos: 50,
      best: "Document / collection scale",
      summary: "Conceptually aligned with contamination, but often near-random per instance. More reliable at document and collection scale.",
      papers: [
        { t: "Extracting Training Data from Large Language Models", a: "Carlini et al." },
        { t: "Context-Aware Membership Inference Attacks…", a: "Chang et al." },
        { t: "LLM dataset inference: did you train on my dataset?", a: "Maini et al." },
        { t: "Did the neurons read your book? Document-level MIA", a: "Meeus et al." },
        { t: "Do Membership Inference Attacks Work on LLMs?", a: "Duan et al." },
        { t: "Membership Inference Attacks via Self-Prompt Calibration", a: "Fu et al." },
        { t: "Scaling Up Membership Inference: When and How…", a: "Puerto et al." }
      ]
    },
    {
      key: "prompted", name: "LLM-Prompted", access: "black", accessLabel: "Black-box", pos: 92,
      best: "Proprietary APIs",
      summary: "TS-Guessing, DCQ, interactive protocols: no weights or log-probs needed. Strong signal but heuristic, gameable, less calibrated.",
      papers: [
        { t: "Investigating Data Contamination in Modern Benchmarks", a: "Deng et al." },
        { t: "Data Contamination Quiz: Detect and Estimate Contamination", a: "Golchin & Surdeanu" },
        { t: "KIEval: Knowledge-grounded Interactive Evaluation", a: "Yu et al." }
      ]
    },
    {
      key: "statistical", name: "Statistical", access: "blackgray", accessLabel: "Black / gray", pos: 74,
      best: "Leaderboards (ConStat)",
      summary: "Reframes contamination as performance validity. ConStat-style tests give calibrated effect sizes; most actionable for closed models and leaderboards.",
      papers: [
        { t: "PaCoST: Paired Confidence Significance Testing", a: "Zhang et al." },
        { t: "Proving Test Set Contamination in Black-Box LMs", a: "Oren et al." },
        { t: "ConStat: Performance-Based Contamination Detection", a: "Dekoninck et al." }
      ]
    }
  ];
  var FAM = {};
  FAMILIES.forEach(function (f) { FAM[f.key] = f; });

  var MITIG = [
    {
      key: "static", name: "Static decontamination", stage: "Before release", icon: "fa-filter",
      body: "n-gram and semantic filters; clean redesigns such as MMLU-CF and Clean-Eval.",
      cave: "Misses deeper T3/T4 leakage; n-gram filters fail under paraphrase.",
      cover: { T1: 2, T2: 2, T3: 1, T4: 0 }
    },
    {
      key: "itd", name: "Inference-time (ITD)", stage: "At evaluation", icon: "fa-sync-alt",
      body: "Detect with Min-K% Prob, rewrite flagged items, re-score. No retraining. −22.9% GSM8K, −19.0% MMLU inflation.",
      cave: "Model-specific rewrites break apples-to-apples leaderboard comparability.",
      cover: { T1: 2, T2: 2, T3: 1, T4: 0 }
    },
    {
      key: "dynamic", name: "Dynamic benchmarks", stage: "Continuous", icon: "fa-stream",
      body: "Rolling, post-cutoff novelty: LiveBench, LiveCodeBench, LatestEval.",
      cave: "Strongest preventive option for T3/T4, yet T4 stays hard to separate from generalization; continuous construction cost.",
      cover: { T1: 2, T2: 2, T3: 2, T4: 1 }
    }
  ];

  var CTC = [
    { key: "train", name: "Training Data", icon: "fa-database", body: "Corpus names and versions; training cutoff; deduplication; total token count.", model: true },
    { key: "decon", name: "Decontamination", icon: "fa-broom", body: "Methods and n-gram thresholds; semantic / retrieval checks; datasets checked; known failure modes.", model: true },
    { key: "evid", name: "Evidence Provided", icon: "fa-microscope", body: "Post-hoc n-gram overlap; likelihood tests; ConStat / TED-style analysis; known contaminated benchmarks.", model: false },
    { key: "ift", name: "IFT Stage", icon: "fa-sliders-h", body: "Fine-tuning mix; whether benchmark items were included; answer augmentation strategy.", model: true },
    { key: "repro", name: "Reproducibility", icon: "fa-redo", body: "Prompt templates; few-shot order and count; scoring; multi-run variance; generation parameters.", model: false }
  ];

  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function onView(node, fn) {
    if (reduce) { fn(); return; }
    var done = false;
    function go() { if (!done) { done = true; fn(); } }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { go(); io.disconnect(); } });
    }, { threshold: 0.12 });
    io.observe(node);
    setTimeout(function () {
      var r = node.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) go();
    }, 150);
  }
  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  function famChip(key) {
    var f = FAM[key];
    return '<button type="button" class="cx-chip acc-' + f.access + '" data-focus-family="' + key + '">' + f.name + "</button>";
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  /* ---- T1–T4 severity ladder ---- */
  function chartTiers(host) {
    host.innerHTML = "";
    host.classList.add("cx-tiers");
    var scale = h("div", "cx-sev-scale",
      '<span class="cx-sev-end"><i class="fas fa-exclamation-triangle"></i> More severe · easier to detect</span>' +
      '<span class="cx-sev-bar" aria-hidden="true"></span>' +
      '<span class="cx-sev-end">Subtler · harder to detect <i class="fas fa-eye-slash"></i></span>');
    host.appendChild(scale);

    var grid = h("div", "cx-tier-grid");
    grid.setAttribute("role", "tablist");
    grid.setAttribute("aria-label", "Contamination tiers");
    host.appendChild(grid);
    var detail = h("div", "cx-tier-detail");
    detail.setAttribute("role", "tabpanel");
    host.appendChild(detail);

    var cards = TIERS.map(function (t, i) {
      var c = h("button", "cx-tier sev-" + t.sevKey);
      c.type = "button";
      c.setAttribute("role", "tab");
      c.setAttribute("aria-selected", "false");
      c.style.setProperty("--i", i);
      c.innerHTML =
        '<span class="cx-tier-top"><span class="cx-tier-id">' + t.id + "</span>" +
        '<span class="cx-sev-pill"><i></i>' + t.sev + "</span></span>" +
        '<span class="cx-tier-name">' + t.name + "</span>" +
        '<span class="cx-tier-mech">' + t.mech + "</span>" +
        '<span class="cx-det"><span class="cx-det-lbl">Detectability <b>' + t.detLabel + "</b></span>" +
        '<span class="cx-det-track"><span class="cx-det-fill" style="--w:' + t.det + '%"></span></span></span>';
      c.addEventListener("click", function () { select(i, true); });
      c.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { select((i + 1) % TIERS.length, true); cards[(i + 1) % TIERS.length].focus(); e.preventDefault(); }
        if (e.key === "ArrowLeft") { var j = (i + TIERS.length - 1) % TIERS.length; select(j, true); cards[j].focus(); e.preventDefault(); }
      });
      grid.appendChild(c);
      return c;
    });

    function select(i, user) {
      var t = TIERS[i];
      cards.forEach(function (c, j) {
        c.classList.toggle("is-active", j === i);
        c.setAttribute("aria-selected", j === i ? "true" : "false");
      });
      detail.className = "cx-tier-detail sev-" + t.sevKey;
      detail.innerHTML =
        '<div class="cx-td-main">' +
          '<div class="cx-td-head"><span class="cx-tier-id">' + t.id + "</span><h4>" + t.name + " contamination</h4>" +
          '<span class="cx-sev-pill"><i></i>' + t.sev + " severity</span></div>" +
          '<div class="cx-ex">' +
            '<div class="cx-ex-row"><span class="cx-ex-tag">Test item</span><code>' + t.ex.test + "</code></div>" +
            '<div class="cx-ex-row is-train"><span class="cx-ex-tag">In training data</span><code>' + t.ex.train + "</code></div>" +
            '<p class="cx-ex-note"><i class="fas fa-info-circle"></i> ' + t.ex.note + " <em>(illustrative example)</em></p>" +
          "</div>" +
        "</div>" +
        '<div class="cx-td-side">' +
          '<div class="cx-td-block"><span class="cx-td-k">Representative evidence</span><ul>' +
            t.evidence.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul></div>" +
          '<div class="cx-td-block"><span class="cx-td-k">Best-fit detectors</span><div class="cx-chips">' +
            t.detect.map(famChip).join("") + "</div></div>" +
          '<div class="cx-td-block"><span class="cx-td-k">Mitigated by</span><div class="cx-chips">' +
            t.mitigate.map(function (k) {
              var m = MITIG.filter(function (x) { return x.key === k; })[0];
              return '<button type="button" class="cx-chip is-mit" data-focus-tier="' + t.id + '">' + m.name + "</button>";
            }).join("") + "</div></div>" +
        "</div>";
      if (!reduce) {
        detail.classList.remove("is-swap"); void detail.offsetWidth; detail.classList.add("is-swap");
      }
      if (user) emit("cx:tier", { tier: t.id, source: "tiers" });
    }
    select(0, false);
    onView(host, function () { host.classList.add("is-in"); });
  }

  /* ---- Detection methods explorer ---- */
  function chartMethods(host) {
    host.innerHTML = "";
    host.classList.add("cx-methods");

    var bar = h("div", "cx-tools");
    bar.innerHTML =
      '<div class="cx-seg" role="group" aria-label="Filter by model access">' +
        '<button type="button" class="is-on" data-acc="all">All</button>' +
        '<button type="button" data-acc="white"><i class="acc-dot acc-white"></i>White-box</button>' +
        '<button type="button" data-acc="gray"><i class="acc-dot acc-gray"></i>Gray-box</button>' +
        '<button type="button" data-acc="black"><i class="acc-dot acc-black"></i>Black-box</button>' +
      "</div>" +
      '<label class="cx-search"><i class="fas fa-search"></i><input type="search" placeholder="Search papers or authors" aria-label="Search papers or authors"></label>';
    host.appendChild(bar);

    var spec = h("div", "cx-spectrum");
    spec.innerHTML =
      '<div class="cx-spec-track"></div>' +
      '<div class="cx-spec-lbls"><span>White-box<small>corpus / weights</small></span><span>Gray-box<small>log-probs</small></span><span>Black-box<small>outputs only</small></span></div>';
    var track = spec.querySelector(".cx-spec-track");
    FAMILIES.forEach(function (f) {
      var m = h("button", "cx-spec-mark acc-" + f.access, "<span>" + f.papers.length + "</span>");
      m.type = "button";
      m.style.left = f.pos + "%";
      m.style.setProperty("--s", 18 + f.papers.length * 3 + "px");
      m.dataset.name = f.name;
      m.setAttribute("aria-label", f.name + " · " + f.accessLabel + " · " + f.papers.length + " papers");
      m.dataset.fam = f.key;
      m.addEventListener("click", function () {
        if (!matchesAcc(f) || query) resetFilters();
        focus(f.key, true);
      });
      track.appendChild(m);
    });
    host.appendChild(spec);

    var cols = h("div", "cx-cols");
    host.appendChild(cols);
    var colEls = {};
    var order = ["string", "likelihood", "mia", "prompted", "statistical"];
    order.forEach(function (key, fi) {
      var f = FAM[key];
      var col = h("div", "cx-col acc-" + f.access);
      col.style.setProperty("--i", fi);
      col.dataset.fam = key;
      var head = h("button", "cx-col-h");
      head.type = "button";
      head.innerHTML = "<span>" + f.name + "</span>" +
        '<small><i class="acc-dot acc-' + f.access + '"></i>' + f.accessLabel + ' · <b class="cx-count">' + f.papers.length + "</b> " +
        (f.papers.length === 1 ? "paper" : "papers") + "</small>";
      head.setAttribute("aria-expanded", "false");
      head.addEventListener("click", function () { focus(focused === key ? null : key, true); });
      col.appendChild(head);
      var list = h("div", "cx-papers");
      f.papers.forEach(function (p, pi) {
        var a = h("a", "cx-paper");
        a.href = "https://scholar.google.com/scholar?q=" + encodeURIComponent(p.t.replace(/…/g, ""));
        a.target = "_blank"; a.rel = "noopener";
        a.style.setProperty("--p", pi);
        a.dataset.text = (p.t + " " + p.a).toLowerCase();
        a.innerHTML = '<span class="cx-pt">' + p.t + '</span><span class="cx-pa">' + p.a +
          ' <i class="fas fa-external-link-alt"></i></span>';
        list.appendChild(a);
      });
      col.appendChild(list);
      cols.appendChild(col);
      colEls[key] = col;
    });

    var info = h("div", "cx-fam-info");
    info.setAttribute("aria-live", "polite");
    host.appendChild(info);

    var acc = "all", query = "", focused = null;
    function matchesAcc(f) {
      if (acc === "all") return true;
      if (f.access === "blackgray") return acc === "black" || acc === "gray";
      return f.access === acc;
    }
    function apply() {
      var re = query ? new RegExp("(" + escapeRe(query) + ")", "ig") : null;
      var total = 0;
      order.forEach(function (key) {
        var f = FAM[key], col = colEls[key];
        var accOk = matchesAcc(f);
        var n = 0;
        col.querySelectorAll(".cx-paper").forEach(function (a, i) {
          var p = f.papers[i];
          var hit = !query || a.dataset.text.indexOf(query.toLowerCase()) !== -1;
          a.classList.toggle("is-miss", !hit);
          a.querySelector(".cx-pt").innerHTML = re ? p.t.replace(re, "<mark>$1</mark>") : p.t;
          a.querySelector(".cx-pa").innerHTML = (re ? p.a.replace(re, "<mark>$1</mark>") : p.a) +
            ' <i class="fas fa-external-link-alt"></i>';
          if (hit) n++;
        });
        col.querySelector(".cx-count").textContent = n;
        var show = accOk && (!focused || focused === key) && (n > 0 || !query);
        col.classList.toggle("is-dim", !show);
        col.classList.toggle("is-focus", focused === key);
        col.querySelector(".cx-col-h").setAttribute("aria-expanded", focused === key ? "true" : "false");
        if (show) total += n;
      });
      spec.querySelectorAll(".cx-spec-mark").forEach(function (m) {
        var f = FAM[m.dataset.fam];
        m.classList.toggle("is-dim", !matchesAcc(f) || (focused && focused !== f.key));
        m.classList.toggle("is-focus", focused === f.key);
      });
      if (focused) {
        var f = FAM[focused];
        info.className = "cx-fam-info is-on acc-" + f.access;
        info.innerHTML = '<b>' + f.name + "</b> · " + f.accessLabel + " · best fit: " + f.best +
          "<p>" + f.summary + "</p>" +
          '<button type="button" class="cx-clear">Show all families</button>';
        info.querySelector(".cx-clear").addEventListener("click", function () { focus(null, true); });
      } else {
        info.className = "cx-fam-info";
        info.innerHTML = '<span class="cx-hint"><i class="fas fa-mouse-pointer"></i> ' + total +
          " papers shown. Click a family or spectrum marker to focus; click a paper to open it in Google Scholar.</span>";
      }
    }
    function focus(key, user) {
      focused = key;
      apply();
      if (user) emit("cx:family", { family: key, source: "methods" });
    }
    bar.querySelectorAll(".cx-seg button").forEach(function (b) {
      b.addEventListener("click", function () {
        bar.querySelectorAll(".cx-seg button").forEach(function (x) { x.classList.remove("is-on"); });
        b.classList.add("is-on");
        acc = b.dataset.acc;
        if (focused && !matchesAcc(FAM[focused])) focused = null;
        apply();
      });
    });
    var input = bar.querySelector("input");
    input.addEventListener("input", function () { query = input.value.trim(); apply(); });
    function resetFilters() {
      acc = "all";
      bar.querySelectorAll(".cx-seg button").forEach(function (x) { x.classList.toggle("is-on", x.dataset.acc === "all"); });
      query = "";
      input.value = "";
    }
    document.addEventListener("cx:family", function (e) {
      if (e.detail.source === "methods") return;
      resetFilters();
      focus(e.detail.family, false);
      host.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    apply();
    onView(host, function () { host.classList.add("is-in"); });
  }

  /* ---- Family synthesis cards ---- */
  function chartSpectrum(host) {
    host.innerHTML = "";
    host.classList.add("cx-famsyn");
    var max = 7;
    var row = h("div", "cx-fam-grid");
    host.appendChild(row);
    ["string", "likelihood", "mia", "statistical", "prompted"].forEach(function (key, i) {
      var f = FAM[key];
      var c = h("button", "cx-fam acc-" + f.access);
      c.type = "button";
      c.style.setProperty("--i", i);
      c.innerHTML =
        '<span class="cx-fam-n" data-n="' + f.papers.length + '">0</span>' +
        '<span class="cx-fam-name">' + f.name + "</span>" +
        '<span class="cx-fam-acc"><i class="acc-dot acc-' + f.access + '"></i>' + f.accessLabel + "</span>" +
        '<span class="cx-fam-bar"><span style="--w:' + (f.papers.length / max * 100) + '%"></span></span>' +
        '<span class="cx-fam-best"><i class="fas fa-bullseye"></i> ' + f.best + "</span>" +
        '<span class="cx-fam-go">View papers <i class="fas fa-arrow-up"></i></span>';
      c.addEventListener("click", function () { emit("cx:family", { family: key, source: "spectrum" }); });
      row.appendChild(c);
    });
    onView(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".cx-fam-n").forEach(function (n, i) {
        var target = +n.dataset.n;
        if (reduce) { n.textContent = target; return; }
        var t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0 - i * 80) / 700);
          n.textContent = Math.max(0, Math.round(target * (p < 0 ? 0 : 1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    });
  }

  /* ---- Mitigation x tier coverage ---- */
  function chartMitig(host) {
    host.innerHTML = "";
    host.classList.add("cx-mitig");
    var bar = h("div", "cx-tools is-center");
    bar.innerHTML = '<span class="cx-tools-lbl">Show coverage for</span><div class="cx-seg cx-tier-seg" role="group" aria-label="Select tier">' +
      '<button type="button" class="is-on" data-tier="all">All tiers</button>' +
      TIERS.map(function (t) {
        return '<button type="button" class="sev-' + t.sevKey + '" data-tier="' + t.id + '"><i class="sev-dot"></i>' + t.id + " " + t.name + "</button>";
      }).join("") + "</div>";
    host.appendChild(bar);
    var grid = h("div", "cx-mit-grid");
    host.appendChild(grid);
    var cards = MITIG.map(function (m, i) {
      var c = h("div", "cx-mit");
      c.style.setProperty("--i", i);
      c.innerHTML =
        '<div class="cx-mit-head"><span class="cx-mit-ic"><i class="fas ' + m.icon + '"></i></span>' +
        "<div><h4>" + m.name + '</h4><span class="cx-mit-stage">' + m.stage + "</span></div></div>" +
        "<p>" + m.body + "</p>" +
        '<div class="cx-cover">' + TIERS.map(function (t) {
          var v = m.cover[t.id];
          var lbl = v === 2 ? "covered" : v === 1 ? "partial" : "not covered";
          return '<span class="cx-cov sev-' + t.sevKey + " lv-" + v + '" data-tier="' + t.id + '" title="' + t.id + " " + t.name + ": " + lbl + '">' +
            t.id + "</span>";
        }).join("") + "</div>" +
        '<div class="cx-cov-legend"><span class="lv-2">covered</span><span class="lv-1">partial</span><span class="lv-0">none</span></div>' +
        '<details class="cx-cave"><summary>Caveat</summary><p>' + m.cave + "</p></details>";
      grid.appendChild(c);
      return c;
    });
    function setTier(id) {
      bar.querySelectorAll(".cx-seg button").forEach(function (b) { b.classList.toggle("is-on", b.dataset.tier === id); });
      cards.forEach(function (c, i) {
        var m = MITIG[i];
        var v = id === "all" ? 2 : m.cover[id];
        c.classList.toggle("is-dim", v === 0);
        c.classList.toggle("is-best", id !== "all" && v === 2);
        c.querySelectorAll(".cx-cov").forEach(function (s) {
          s.classList.toggle("is-hot", id !== "all" && s.dataset.tier === id);
        });
      });
    }
    bar.querySelectorAll(".cx-seg button").forEach(function (b) {
      b.addEventListener("click", function () { setTier(b.dataset.tier); });
    });
    document.addEventListener("cx:tier", function (e) {
      if (e.detail.source === "mitig") return;
      setTier(e.detail.tier);
    });
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-focus-tier]");
      if (t) { setTier(t.dataset.focusTier); host.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }
      var f = e.target.closest && e.target.closest("[data-focus-family]");
      if (f) emit("cx:family", { family: f.dataset.focusFamily, source: "chip" });
    });
    onView(host, function () { host.classList.add("is-in"); });
  }

  /* ---- CTC interactive checklist ---- */
  function chartCard(host) {
    host.innerHTML = "";
    host.classList.add("cx-ctc");
    var top = h("div", "cx-ctc-top");
    top.innerHTML =
      '<div class="cx-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="18"></circle>' +
      '<circle class="fg" cx="22" cy="22" r="18"></circle></svg><span class="cx-ring-n">0/5</span></div>' +
      '<div class="cx-ctc-txt"><b>Build a disclosure card</b><span class="cx-ctc-status">Click each dimension once it is disclosed.</span></div>' +
      '<div class="cx-seg" role="group" aria-label="Release type">' +
        '<button type="button" class="is-on" data-mode="bench">Benchmark release</button>' +
        '<button type="button" data-mode="model">Model report</button>' +
      "</div>";
    host.appendChild(top);
    var grid = h("div", "cx-ctc-grid");
    host.appendChild(grid);
    var state = {};
    var mode = "bench";
    var cards = CTC.map(function (d, i) {
      var c = h("button", "cx-dim");
      c.type = "button";
      c.style.setProperty("--i", i);
      c.setAttribute("aria-pressed", "false");
      c.innerHTML =
        '<span class="cx-dim-top"><span class="cx-dim-ic"><i class="fas ' + d.icon + '"></i></span>' +
        '<span class="cx-dim-req"></span><span class="cx-dim-check"><i class="fas fa-check"></i></span></span>' +
        "<h4>" + d.name + "</h4><p>" + d.body + "</p>";
      c.addEventListener("click", function () {
        state[d.key] = !state[d.key];
        update();
      });
      grid.appendChild(c);
      return c;
    });
    var ring = top.querySelector(".fg");
    var C = 2 * Math.PI * 18;
    ring.style.strokeDasharray = C;
    function update() {
      var req = CTC.filter(function (d) { return mode === "bench" || d.model; });
      var done = req.filter(function (d) { return state[d.key]; }).length;
      cards.forEach(function (c, i) {
        var d = CTC[i];
        var needed = mode === "bench" || d.model;
        c.classList.toggle("is-on", !!state[d.key]);
        c.classList.toggle("is-opt", !needed);
        c.setAttribute("aria-pressed", state[d.key] ? "true" : "false");
        c.querySelector(".cx-dim-req").textContent = mode === "bench" ? "Required" : needed ? "Recommended" : "Optional";
      });
      ring.style.strokeDashoffset = C * (1 - done / req.length);
      top.querySelector(".cx-ring-n").textContent = done + "/" + req.length;
      var st = top.querySelector(".cx-ctc-status");
      if (done === req.length) {
        st.innerHTML = '<i class="fas fa-check-circle"></i> Card complete for a ' + (mode === "bench" ? "benchmark release." : "model technical report.");
        host.classList.add("is-done");
      } else {
        st.textContent = (req.length - done) + (mode === "bench" ? " required " : " recommended ") +
          (req.length - done === 1 ? "dimension" : "dimensions") +
          " left. Click each one once it is disclosed.";
        host.classList.remove("is-done");
      }
    }
    top.querySelectorAll(".cx-seg button").forEach(function (b) {
      b.addEventListener("click", function () {
        top.querySelectorAll(".cx-seg button").forEach(function (x) { x.classList.remove("is-on"); });
        b.classList.add("is-on");
        mode = b.dataset.mode;
        update();
      });
    });
    update();
    onView(host, function () { host.classList.add("is-in"); });
  }

  var map = { tiers: chartTiers, methods: chartMethods, spectrum: chartSpectrum, mitig: chartMitig, card: chartCard };
  function init() {
    document.querySelectorAll("[data-cx]").forEach(function (n) {
      var fn = map[n.getAttribute("data-cx")];
      if (fn) fn(n);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
