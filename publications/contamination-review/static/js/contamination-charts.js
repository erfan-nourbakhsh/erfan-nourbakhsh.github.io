/*! Contamination review animated figures */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b", grid: "rgba(123,30,43,0.12)",
    ours: "#7b1e2b", soft: "#a34a56", gold: "#2c5282", gray: "#64748b",
    dark: "#5c1620", peach: "#f6e9eb", fill: "#edd5d9", line: "#a34a56",
    prompt: "#64748b", probe: "#7b1e2b", probeSoft: "#2c5282", blue: "#2c5282",
    d: "#64748b", v: "#2c5282", dv: "#7b1e2b"
  };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, kids) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function tip(host) {
    var t = host.querySelector(".chart-tip");
    if (!t) { t = document.createElement("div"); t.className = "chart-tip"; host.appendChild(t); }
    return {
      show: function (html, x, y) {
        t.innerHTML = html; t.classList.add("is-on");
        var r = host.getBoundingClientRect();
        t.style.left = Math.min(r.width - 160, Math.max(8, x - r.left + 12)) + "px";
        t.style.top = Math.max(8, y - r.top - 44) + "px";
      },
      hide: function () { t.classList.remove("is-on"); }
    };
  }
  function shell(host, w, h) {
    host.innerHTML = ""; host.classList.add("anim-chart");
    var wrap = document.createElement("div"); wrap.className = "chart-frame";
    var svg = el("svg", { viewBox: "0 0 " + w + " " + h, class: "chart-svg", role: "img",
      "aria-label": host.getAttribute("aria-label") || "chart" });
    wrap.appendChild(svg); host.appendChild(wrap);
    return { wrap: wrap, svg: svg, tip: tip(host) };
  }
  function gridY(svg, x0, x1, y0, y1, ymin, ymax, ticks, fmt) {
    for (var i = 0; i <= ticks; i++) {
      var v = ymin + (ymax - ymin) * (i / ticks);
      var y = y1 - ((v - ymin) / (ymax - ymin)) * (y1 - y0);
      svg.appendChild(el("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: C.grid, "stroke-dasharray": "3 4", "stroke-width": 1 }));
      svg.appendChild(el("text", { x: x0 - 8, y: y + 4, "text-anchor": "end", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif" }, [fmt ? fmt(v) : String(Math.round(v))]));
    }
  }
  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return; done = true;
      if (io) io.disconnect();
      window.removeEventListener("scroll", onScroll);
      requestAnimationFrame(function () { requestAnimationFrame(run); });
    }
    function visible() {
      var r = host.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < window.innerHeight * 0.95 && r.bottom > 24;
    }
    function onScroll() { if (visible()) once(); }
    if (reduce) { once(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting || e.intersectionRatio > 0) once(); });
    }, { threshold: [0, 0.01, 0.08], rootMargin: "40px 0px 0px 0px" });
    io.observe(host);
    var fig = host.closest(".paper-figure, .reveal, .cliff, .cr-block");
    if (fig) {
      var mo = new MutationObserver(function () {
        if (fig.classList.contains("is-in")) { once(); mo.disconnect(); }
      });
      mo.observe(fig, { attributes: true, attributeFilter: ["class"] });
      if (fig.classList.contains("is-in")) once();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    setTimeout(onScroll, 80);
    setTimeout(onScroll, 400);
  }
  function observeGrow(host) {
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var y = +b.getAttribute("data-y"), h = +b.getAttribute("data-h"), x = +b.getAttribute("x");
        b.setAttribute("y", y); b.setAttribute("height", Math.max(0.01, h));
        b.style.transformOrigin = x + "px " + (y + h) + "px";
        b.style.transform = "scaleY(0)";
        b.style.transition = "transform 0.9s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, reduce ? 0 : 20 + i * 28);
      });
    });
  }
  function countUp(node) {
    var target = parseFloat(node.getAttribute("data-count"));
    var suffix = node.getAttribute("data-suffix") || "";
    var prefix = node.getAttribute("data-prefix") || "";
    var decimals = +(node.getAttribute("data-decimals") || 0);
    if (isNaN(target)) return;
    function render(v) {
      node.textContent = prefix + Number(v).toFixed(decimals) + suffix;
    }
    render(target);
    watch(node, function () {
      node.classList.add("is-in");
      if (reduce) { render(target); return; }
      var t0 = null, dur = 900;
      function frame(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        render(target * eased);
        if (p < 1) requestAnimationFrame(frame);
        else render(target);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---- Fig 1: Detection Methods tree ---- */
  function chartDetection(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "cr-tree-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);

    var families = [
      {
        name: "String-Matching",
        access: "White-box",
        papers: [
          { t: "Evading Data Contamination Detection… is (too) Easy", a: "Dekoninck et al." }
        ]
      },
      {
        name: "Likelihood-Based",
        access: "Gray-box",
        papers: [
          { t: "Detecting Pretraining Data from Large Language Models", a: "Shi et al." },
          { t: "Min-K%++: Improved Baseline for Pre-Training Data Detection", a: "Zhang et al." },
          { t: "Generalization or Memorization: Data Contamination…", a: "Dong et al." },
          { t: "An Open-Source Data Contamination Report for LLMs", a: "Li et al." },
          { t: "Pretraining Data Detection: Divergence-based Calibration", a: "Zhang et al." }
        ]
      },
      {
        name: "Membership Inference",
        access: "Gray-box",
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
        name: "LLM-Prompted",
        access: "Black-box",
        papers: [
          { t: "Investigating Data Contamination in Modern Benchmarks", a: "Deng et al." },
          { t: "Data Contamination Quiz: Detect and Estimate Contamination", a: "Golchin & Surdeanu" },
          { t: "KIEval: Knowledge-grounded Interactive Evaluation", a: "Yu et al." }
        ]
      },
      {
        name: "Statistical",
        access: "Black / gray",
        papers: [
          { t: "PaCoST: Paired Confidence Significance Testing", a: "Zhang et al." },
          { t: "Proving Test Set Contamination in Black-Box LMs", a: "Oren et al." },
          { t: "ConStat: Performance-Based Contamination Detection", a: "Dekoninck et al." }
        ]
      }
    ];

    var root = document.createElement("div");
    root.className = "cr-tree";
    frame.appendChild(root);

    var head = document.createElement("div");
    head.className = "cr-tree-root cr-step";
    head.style.setProperty("--d", "0ms");
    head.textContent = "Detection Methods";
    root.appendChild(head);

    var branch = document.createElement("div");
    branch.className = "cr-tree-branch cr-step";
    branch.style.setProperty("--d", "80ms");
    branch.setAttribute("aria-hidden", "true");
    branch.innerHTML = '<span class="cr-stem"></span><span class="cr-rail"></span>';
    root.appendChild(branch);

    var cols = document.createElement("div");
    cols.className = "cr-tree-cols";
    root.appendChild(cols);

    families.forEach(function (fam, fi) {
      var col = document.createElement("div");
      col.className = "cr-col cr-step";
      col.style.setProperty("--d", (140 + fi * 70) + "ms");
      col.innerHTML =
        '<div class="cr-col-h">' + fam.name + '</div>' +
        '<div class="cr-col-meta">' + fam.access + " · " + fam.papers.length +
        (fam.papers.length === 1 ? " paper" : " papers") + "</div>";
      var list = document.createElement("div");
      list.className = "cr-papers";
      fam.papers.forEach(function (p, pi) {
        var item = document.createElement("div");
        item.className = "cr-paper";
        item.style.setProperty("--pd", (220 + fi * 70 + pi * 45) + "ms");
        item.innerHTML = "<p>" + p.t + '</p><b>' + p.a + "</b>";
        list.appendChild(item);
      });
      col.appendChild(list);
      cols.appendChild(col);
    });

    function reveal() {
      host.classList.add("is-in");
      var fig = host.closest(".paper-figure");
      if (fig) fig.classList.add("is-in");
    }
    watch(host, reveal);
    function check() {
      var r = host.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 20) reveal();
    }
    window.addEventListener("scroll", check, { passive: true });
    [50, 300, 800, 1600].forEach(function (ms) { setTimeout(check, ms); });
  }

  /* ---- T1-T4 detectability meters ---- */
  function chartTaxonomy(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "cr-tax-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);
    var tiers = [
      { id: "T1", name: "Exact", sev: "Critical", det: 92, tip: "Verbatim / near-verbatim test instances" },
      { id: "T2", name: "Syntactic", sev: "High", det: 62, tip: "Paraphrase, shuffle, retokenization" },
      { id: "T3", name: "Semantic", sev: "Moderate", det: 28, tip: "Same meaning, little lexical overlap" },
      { id: "T4", name: "Task-level", sev: "Variable", det: 12, tip: "Format / reasoning / domain exposure" }
    ];
    var grid = document.createElement("div");
    grid.className = "cr-tax-grid";
    frame.appendChild(grid);
    tiers.forEach(function (t, i) {
      var card = document.createElement("div");
      card.className = "cr-tax-card cr-step";
      card.style.setProperty("--d", (60 + i * 90) + "ms");
      card.innerHTML =
        '<div class="cr-tax-top"><span class="cr-tax-id">' + t.id + "</span>" +
        '<span class="cr-tax-sev">' + t.sev + "</span></div>" +
        "<h4>" + t.name + "</h4>" +
        "<p>" + t.tip + "</p>" +
        '<div class="cr-meter" aria-label="Detectability ' + t.det + '%">' +
          '<span class="cr-meter-fill" style="--w:' + t.det + '%"></span>' +
        "</div>" +
        '<div class="cr-meter-lbl">Detectability</div>';
      grid.appendChild(card);
    });
    function reveal() {
      host.classList.add("is-in");
      var fig = host.closest(".cr-block, .paper-figure, .reveal");
      if (fig) fig.classList.add("is-in");
    }
    watch(host, reveal);
  }

  /* ---- Evidence inflation bars (horizontal) ---- */
  function chartEvidence(host) {
    var rows = [
      { name: "MMLU TS-Guess", v: 57, note: "GPT-4 option guessing (baseline 25%)" },
      { name: "MMLU ITD drop", v: 19, note: "Inference-time decontamination drop" },
      { name: "GSM8K ConStat", v: 33.5, note: "δ̂ ≈ 27–40% InternLM-2-Math-7B (mid)" },
      { name: "HellaSwag ConStat", v: 8.5, note: "δ̂ ≈ 6–11% top-ranked 7B" },
      { name: "Review range", v: 23, note: "Reported inflation band mid (~6–40%)" }
    ];
    var W = 900, H = 300, x0 = 168, x1 = W - 56, y0 = 20, y1 = H - 42;
    var ui = shell(host, W, H);
    var xmax = 60;
    // vertical grid + X-axis % labels only (not on the category side)
    for (var i = 0; i <= 6; i++) {
      var xv = (i / 6) * xmax;
      var x = x0 + (xv / xmax) * (x1 - x0);
      ui.svg.appendChild(el("line", {
        x1: x, x2: x, y1: y0, y2: y1,
        stroke: C.grid, "stroke-dasharray": "3 4", "stroke-width": 1
      }));
      ui.svg.appendChild(el("text", {
        x: x, y: y1 + 18, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif"
      }, [Math.round(xv) + "%"]));
    }
    ui.svg.appendChild(el("line", {
      x1: x0, x2: x1, y1: y1, y2: y1, stroke: "rgba(123,30,43,0.28)", "stroke-width": 1.2
    }));
    ui.svg.appendChild(el("text", {
      x: (x0 + x1) / 2, y: H - 6, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans, sans-serif"
    }, ["Effect size"]));

    var gH = (y1 - y0) / rows.length;
    var barH = Math.min(26, gH * 0.52);
    rows.forEach(function (r, i) {
      var cy = y0 + gH * (i + 0.5);
      var w = (r.v / xmax) * (x1 - x0);
      var y = cy - barH / 2;
      var label = (Number.isInteger(r.v) ? r.v : r.v.toFixed(1)) + "%";
      ui.svg.appendChild(el("text", {
        x: x0 - 12, y: cy + 4, "text-anchor": "end", fill: C.ink,
        "font-size": 12, "font-weight": 700, "font-family": "Noto Sans, sans-serif"
      }, [r.name]));
      var b = el("rect", {
        class: "grow-bar", x: x0, y: y, width: 0, height: barH,
        fill: i === rows.length - 1 ? C.gold : C.ours, rx: 4, "data-w": w
      });
      b.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + r.name + "</b><br>" + r.note + "<br><b>" + label + "</b>",
          ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(b);
      // value always outside bar end — never inside category text
      ui.svg.appendChild(el("text", {
        class: "bar-label", x: x0 + 8, y: cy + 4, "text-anchor": "start",
        fill: C.ink, "font-size": 12, "font-weight": 700,
        "font-family": "Noto Sans, sans-serif", opacity: 0
      }, [label]));
    });
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var w = +b.getAttribute("data-w");
        b.style.transition = "width 0.9s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.setAttribute("width", Math.max(2, w)); }, reduce ? 0 : 40 + i * 60);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        var b = host.querySelectorAll(".grow-bar")[i];
        var w = +b.getAttribute("data-w");
        setTimeout(function () {
          lab.setAttribute("opacity", 1);
          lab.setAttribute("x", x0 + w + 8);
          lab.setAttribute("fill", C.ink);
        }, reduce ? 0 : 320 + i * 60);
      });
    });
  }

  /* ---- Family access spectrum ---- */
  function chartFamilies(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "cr-fam-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);
    var fams = [
      { name: "String-matching", access: "White-box", n: 1, best: "T1 exact audits" },
      { name: "Likelihood-based", access: "Gray-box", n: 5, best: "Open-weight memorization" },
      { name: "Membership inference", access: "Gray-box", n: 7, best: "Document / collection scale" },
      { name: "LLM-prompted", access: "Black-box", n: 3, best: "Proprietary APIs" },
      { name: "Statistical / audit", access: "Black / gray", n: 3, best: "Leaderboards (ConStat)" }
    ];
    var row = document.createElement("div");
    row.className = "cr-fam-row";
    frame.appendChild(row);
    fams.forEach(function (f, i) {
      var card = document.createElement("div");
      card.className = "cr-fam-card cr-step";
      card.style.setProperty("--d", (50 + i * 70) + "ms");
      card.innerHTML =
        '<div class="cr-fam-n">' + f.n + "</div>" +
        "<h4>" + f.name + "</h4>" +
        '<span class="cr-fam-access">' + f.access + "</span>" +
        "<p>" + f.best + "</p>";
      row.appendChild(card);
    });
    function reveal() { host.classList.add("is-in"); }
    watch(host, reveal);
  }

  /* ---- CTC cards ---- */
  function chartCtc(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "cr-ctc-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);
    var dims = [
      { name: "Training Data", body: "Corpus names/versions; cutoff; dedup; token count" },
      { name: "Decontamination", body: "Methods, thresholds, datasets checked, known failures" },
      { name: "Evidence Provided", body: "Overlap / likelihood / ConStat-style audits" },
      { name: "IFT Stage", body: "Fine-tune mix; benchmark inclusion; answer augmentation" },
      { name: "Reproducibility", body: "Prompts, few-shot, scoring, variance, gen params" }
    ];
    var grid = document.createElement("div");
    grid.className = "cr-ctc-grid";
    frame.appendChild(grid);
    dims.forEach(function (d, i) {
      var card = document.createElement("div");
      card.className = "cr-ctc-card cr-step";
      card.style.setProperty("--d", (40 + i * 80) + "ms");
      card.innerHTML = '<span class="cr-ctc-num">' + (i + 1) + "</span><h4>" + d.name + "</h4><p>" + d.body + "</p>";
      grid.appendChild(card);
    });
    function reveal() { host.classList.add("is-in"); }
    watch(host, reveal);
  }

  /* ---- Mitigation ---- */
  function chartMitigation(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "cr-mit-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);
    var items = [
      { name: "Static decontamination", body: "n-gram / semantic filters; clean redesigns (MMLU-CF, Clean-Eval)", cave: "Misses deeper T3/T4 leakage" },
      { name: "Inference-time (ITD)", body: "Detect, rewrite, re-score at eval without retraining", cave: "Rewritten exams hurt comparability" },
      { name: "Dynamic benchmarks", body: "Rolling / post-cutoff novelty (LiveBench, LiveCodeBench)", cave: "Best for T3/T4; continuous cost" }
    ];
    var grid = document.createElement("div");
    grid.className = "cr-mit-grid";
    frame.appendChild(grid);
    items.forEach(function (it, i) {
      var card = document.createElement("div");
      card.className = "cr-mit-card cr-step";
      card.style.setProperty("--d", (50 + i * 90) + "ms");
      card.innerHTML = "<h4>" + it.name + "</h4><p>" + it.body + '</p><em>' + it.cave + "</em>";
      grid.appendChild(card);
    });
    function reveal() { host.classList.add("is-in"); }
    watch(host, reveal);
  }

  var map = {
    detection: chartDetection,
    taxonomy: chartTaxonomy,
    evidence: chartEvidence,
    families: chartFamilies,
    ctc: chartCtc,
    mitigation: chartMitigation
  };
  function init() {
    document.querySelectorAll("[data-chart]").forEach(function (node) {
      var fn = map[node.getAttribute("data-chart")];
      if (fn) fn(node);
    });
    document.querySelectorAll("[data-count]").forEach(countUp);
    var factIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        factIo.unobserve(e.target);
      });
    }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("[data-fact]").forEach(function (el) {
      factIo.observe(el);
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 20) {
        el.classList.add("is-in");
        factIo.unobserve(el);
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
