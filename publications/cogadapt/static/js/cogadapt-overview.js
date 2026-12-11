/*! CogAdapt interactive pipeline overview */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LAYERS = 12;

  var SCEN = {
    A: { title: "Frozen encoder", params: "198,950", f1: [0.527, 0.578],
      lr: "Head 5×10⁻³, LeadBridge 3×10⁻⁴; encoder frozen.",
      body: "Only LeadBridge and the head train. Tests whether fixed clinical ECG features suffice after lead adaptation.",
      state: function () { return "frozen"; } },
    B: { title: "Partial fine-tuning", params: "20.2M", f1: [0.557, 0.704],
      lr: "Top K = 2 encoder layers unfrozen; head and adapter rates fall between A and C.",
      body: "Unfreezes the top two encoder layers to adapt high-level features while lower ECG-morphology layers stay fixed.",
      state: function (i) { return i >= LAYERS - 2 ? "train" : "frozen"; } },
    C: { title: "Full fine-tuning", params: "91.08M", f1: [0.626, 0.768],
      lr: "Head 5×10⁻⁴, LeadBridge 5×10⁻⁵; encoder thirds top/middle/bottom 5×10⁻⁶ / 1×10⁻⁶ / 5×10⁻⁷.",
      body: "Updates every parameter with bucketed layer-wise learning rates, so lower layers drift least.",
      state: function () { return "train"; } }
  };
  var BASE = [["ECG-LightCNN", 0.514, 0.607], ["Transformer", 0.496, 0.541], ["HRV-RF", 0.444, 0.533]];

  var LEADS = [
    { k: "I", name: "Lead I", eq: "LA − RA", amp: 0.8, role: "Limb lead. Passes through LeadBridge unchanged." },
    { k: "II", name: "Lead II", eq: "LL − RA", amp: 1.0, role: "Limb lead. Used with I for Einthoven/Goldberger leads and WCT." },
    { k: "Vx", name: "Chest V<sub>x</sub>", eq: "chest vs. right leg", amp: -0.55, role: "Wearable chest lead. WCT re-references it before LeadBridge maps it to V1." }
  ];

  var TWELVE = [
    { k: "I", src: "pass", group: "limb", icon: "fa-arrow-right", eq: "input lead I" },
    { k: "II", src: "pass", group: "limb", icon: "fa-arrow-right", eq: "input lead II" },
    { k: "III", src: "calc", group: "limb", icon: "fa-calculator", eq: "III = II − I" },
    { k: "aVR", src: "calc", group: "aug", icon: "fa-calculator", eq: "aVR = −(I + II) / 2" },
    { k: "aVL", src: "calc", group: "aug", icon: "fa-calculator", eq: "aVL = I − II / 2" },
    { k: "aVF", src: "calc", group: "aug", icon: "fa-calculator", eq: "aVF = II − I / 2" },
    { k: "V1", src: "pass", group: "prec", icon: "fa-dot-circle", eq: "V<sub>x</sub><sup>WCT</sup> (clinically V1)" },
    { k: "V2", src: "learn", group: "prec", icon: "fa-brain", eq: "learned by the Conv1D stage" },
    { k: "V3", src: "learn", group: "prec", icon: "fa-brain", eq: "learned by the Conv1D stage" },
    { k: "V4", src: "learn", group: "prec", icon: "fa-brain", eq: "learned by the Conv1D stage" },
    { k: "V5", src: "learn", group: "prec", icon: "fa-brain", eq: "learned by the Conv1D stage" },
    { k: "V6", src: "learn", group: "prec", icon: "fa-brain", eq: "learned by the Conv1D stage" }
  ];

  var LB = [
    { t: "Conv 1D", d: "3 → 64", info: "Point-wise convolution, kernel size 1: no temporal mixing, each sample uses only the simultaneous 3-lead values." },
    { t: "BatchNorm 1D", d: "64", info: "Normalizes the 64 hidden channels." },
    { t: "ReLU", d: "", act: true, info: "Non-linearity between the point-wise layers." },
    { t: "Conv 1D", d: "64 → 64", info: "Second point-wise layer (W₂ ∈ ℝ⁶⁴ˣ⁶⁴)." },
    { t: "BatchNorm 1D", d: "64", info: "Normalizes the hidden channels again." },
    { t: "ReLU", d: "", act: true, info: "Second non-linearity." },
    { t: "Conv 1D", d: "64 → 5", info: "Outputs the five precordial leads V2–V6 (W₃ ∈ ℝ⁵ˣ⁶⁴)." }
  ];

  var HEAD = [
    { t: "Mean pool", d: "over time", info: "Encoder output is averaged over time into one 768-d vector." },
    { t: "LayerNorm", d: "768", info: "Normalizes the pooled ECG-FM representation." },
    { t: "Linear", d: "768 → 256", info: "First layer of a two-layer MLP, chosen over a linear probe to allow a non-linear decision boundary." },
    { t: "ReLU", d: "+ dropout 0.2", act: true, info: "ReLU followed by dropout with p = 0.2." },
    { t: "Linear", d: "256 → 2", info: "Two logits: low vs. high cognitive load, trained with cross-entropy." }
  ];

  function h(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function f3(v) { return v.toFixed(3); }
  function g(x, mu, sd) { return Math.exp(-((x - mu) * (x - mu)) / (2 * sd * sd)); }
  function beat(p) {
    return 0.12 * g(p, 0.18, 0.025) - 0.12 * g(p, 0.355, 0.008) + 1.0 * g(p, 0.38, 0.011) - 0.25 * g(p, 0.405, 0.01) + 0.3 * g(p, 0.62, 0.045);
  }
  function ecg(W, H, secs, amp, phase) {
    var d = "", n = Math.round(W * 1.5), hr = 1.2, mid = H * 0.6;
    for (var i = 0; i <= n; i++) {
      var t = i / n * secs, p = ((t * hr + (phase || 0)) % 1 + 1) % 1;
      var y = mid - amp * beat(p) * H * 0.5 + Math.sin(i * 1.7) * 0.6;
      d += (i ? "L" : "M") + (i / n * W).toFixed(1) + " " + y.toFixed(1);
    }
    return d;
  }
  function trace(W, H, secs, amp, phase, cls) {
    return '<svg viewBox="0 0 ' + W + " " + H + '" class="ca-ov-ecg ' + (cls || "") + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + ecg(W, H, secs, amp, phase) + '"/></svg>';
  }

  function build(root) {
    var st = { sc: "C", lead: 1, wct: true, mode: "train", win: 3, info: null };

    root.innerHTML =
      '<div class="ca-ov-top">' +
        '<div class="ca-ov-scen"><span class="ca-ov-k">ProFine scenario</span><div class="ca-ov-seg" data-g="sc">' +
          ["A", "B", "C"].map(function (k) { return '<button type="button" data-v="' + k + '"><b>' + k + "</b> " + SCEN[k].title + "</button>"; }).join("") +
        "</div></div>" +
        '<div class="ca-ov-stats"></div>' +
      "</div>" +

      '<div class="ca-ov-panel is-data"><div class="ca-ov-ph"><i class="fas fa-cogs"></i><b>Data processing</b>' +
        '<span class="ca-ov-chips"><em>500 Hz resample</em><em>0.5–40 Hz band-pass</em><em>per-lead z-score per window</em></span></div>' +
        '<div class="ca-ov-data">' +
          '<div class="ca-ov-leads">' +
            '<div class="ca-ov-leadhead"><span class="ca-ov-k">Wearable 3-lead input</span><span class="ca-ov-leadpick"></span></div>' +
            '<div class="ca-ov-leadgrid">' + LEADS.map(function (l, i) {
              return '<button type="button" class="ca-ov-lead" data-l="' + i + '">' +
                '<span class="ca-ov-lbadge">' + l.k.replace("Vx", "V<sub>x</sub>") + "</span>" +
                '<span class="ca-ov-lname">' + l.name + "</span>" +
                trace(220, 42, 4, l.amp, i * 0.05) +
                "<small>" + l.eq + "</small></button>";
            }).join("") + "</div>" +
            '<p class="ca-ov-leadnote"></p>' +
          "</div>" +
          '<div class="ca-ov-ref">' +
            '<div class="ca-ov-refhead">' +
              '<div><span class="ca-ov-k">Step 2 · Wilson Central Terminal</span><b class="ca-ov-reftitle">Re-reference the chest lead</b></div>' +
              '<button type="button" class="ca-ov-wct" aria-pressed="true"></button>' +
            "</div>" +
            '<div class="ca-ov-refbody">' +
              '<div class="ca-ov-eq"></div>' +
              '<div class="ca-ov-out"></div>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="ca-ov-seg-wrap">' +
          '<div class="ca-ov-seg-head"><span class="ca-ov-k">Signal segmentation · 5 s windows</span>' +
            '<div class="ca-ov-seg is-sm" data-g="mode"><button type="button" data-v="train">Training · 50% overlap</button><button type="button" data-v="eval">Evaluation · no overlap</button></div></div>' +
          '<div class="ca-ov-strip">' +
            '<div class="ca-ov-iv is-a"><b>Rating 0–10 s</b><span>Label A</span></div><div class="ca-ov-iv is-b"><b>Rating 10–20 s</b><span>Label B</span></div>' +
            '<div class="ca-ov-ecgrow">' +
              trace(600, 70, 20, 1, 0.1, "is-strip") +
              '<div class="ca-ov-range" aria-hidden="true"></div>' +
            "</div>" +
          "</div>" +
          '<div class="ca-ov-axis"><span>0 s</span><span>5</span><span>10</span><span>15</span><span>20 s</span></div>' +
          '<div class="ca-ov-wins" role="list"></div>' +
          '<p class="ca-ov-wnote"></p>' +
        "</div>" +
      "</div>" +

      '<div class="ca-ov-panel is-feat">' +
        '<div class="ca-ov-ph"><i class="fas fa-project-diagram"></i><b>Feature extraction network</b>' +
          '<span class="ca-ov-chips"><em>LeadBridge · 4,883 params</em><em>PTB-XL pretrained</em></span>' +
          '<span class="ca-ov-st" data-st="lb"></span></div>' +
        '<div class="ca-ov-blocks is-lb">' + LB.map(function (b, i) {
          return '<button type="button" class="ca-ov-blk' + (b.act ? " is-act" : "") + '" data-info="lb' + i + '"><b>' + b.t + "</b>" + (b.d ? "<small>" + b.d + "</small>" : "") + "</button>";
        }).join("") + "</div>" +
        '<div class="ca-ov-12wrap">' +
          '<div class="ca-ov-12row"><span class="ca-ov-12lab">Limb</span><div class="ca-ov-12">' +
            TWELVE.filter(function (l) { return l.group === "limb"; }).map(function (l) {
              var i = TWELVE.indexOf(l);
              return '<button type="button" class="ca-ov-l12 is-' + l.src + '" data-info="tw' + i + '"><i class="fas ' + l.icon + '"></i><b>' + l.k + "</b></button>";
            }).join("") +
          "</div></div>" +
          '<div class="ca-ov-12row"><span class="ca-ov-12lab">Augmented</span><div class="ca-ov-12">' +
            TWELVE.filter(function (l) { return l.group === "aug"; }).map(function (l) {
              var i = TWELVE.indexOf(l);
              return '<button type="button" class="ca-ov-l12 is-' + l.src + '" data-info="tw' + i + '"><i class="fas ' + l.icon + '"></i><b>' + l.k + "</b></button>";
            }).join("") +
          "</div></div>" +
          '<div class="ca-ov-12row"><span class="ca-ov-12lab">Precordial</span><div class="ca-ov-12 is-prec">' +
            TWELVE.filter(function (l) { return l.group === "prec"; }).map(function (l) {
              var i = TWELVE.indexOf(l);
              return '<button type="button" class="ca-ov-l12 is-' + l.src + '" data-info="tw' + i + '"><i class="fas ' + l.icon + '"></i><b>' + l.k + "</b></button>";
            }).join("") +
          "</div></div>" +
        "</div>" +
        '<p class="ca-ov-legend"><span class="is-pass"><i class="fas fa-arrow-right"></i> pass-through</span><span class="is-calc"><i class="fas fa-calculator"></i> analytic + scale/bias</span><span class="is-learn"><i class="fas fa-brain"></i> learned Conv1D</span></p>' +
        '<p class="ca-ov-ldetail"></p>' +
      "</div>" +

      '<div class="ca-ov-row2">' +
        '<div class="ca-ov-panel is-enc">' +
          '<div class="ca-ov-ph"><i class="fas fa-layer-group"></i><b>ECG-FM transformer encoder</b>' +
            '<span class="ca-ov-chips"><em>91.08M params</em><em>12 leads · 768-d</em></span></div>' +
          '<div class="ca-ov-enc"></div>' +
          '<p class="ca-ov-enote"></p>' +
        "</div>" +
        '<div class="ca-ov-panel is-cls">' +
          '<div class="ca-ov-ph"><i class="fas fa-sitemap"></i><b>Cognitive load classification</b><span class="ca-ov-st" data-st="head"></span></div>' +
          '<div class="ca-ov-blocks is-head">' + HEAD.map(function (b, i) {
            return '<button type="button" class="ca-ov-blk' + (b.act ? " is-act" : "") + '" data-info="hd' + i + '"><b>' + b.t + "</b><small>" + b.d + "</small></button>";
          }).join("") + "</div>" +
          '<div class="ca-ov-load"><span class="is-low"><i class="fas fa-brain"></i> Low load</span><span class="is-high"><i class="fas fa-brain"></i> High load</span></div>' +
          '<p class="ca-ov-hdetail"></p>' +
        "</div>" +
      "</div>";

    var $ = function (q) { return root.querySelector(q); };

    function seg(gname, v) {
      root.querySelectorAll('.ca-ov-seg[data-g="' + gname + '"] button').forEach(function (b) { b.classList.toggle("is-on", b.dataset.v === String(v)); });
    }
    function stateTag(train) {
      return train ? '<i class="fas fa-fire"></i> trainable' : '<i class="fas fa-snowflake"></i> frozen';
    }

    function renderScenario() {
      var s = SCEN[st.sc];
      seg("sc", st.sc);
      var rows = BASE.concat([["CogAdapt-" + st.sc, s.f1[0], s.f1[1], true]]);
      $(".ca-ov-stats").innerHTML =
        '<div class="ca-ov-stat"><b>' + s.params + "</b><span>trainable parameters</span></div>" +
        '<div class="ca-ov-mini"><span class="ca-ov-k">LOSO macro-F1</span>' +
          '<div class="ca-ov-mrow is-h"><span></span><em>CLARE</em><em>CL-Drive</em></div>' +
          rows.map(function (r) {
            return '<div class="ca-ov-mrow' + (r[3] ? " is-ours" : "") + '"><span>' + r[0] + "</span>" +
              [r[1], r[2]].map(function (v) { return '<em><i style="--w:' + (v * 100).toFixed(1) + '%"></i>' + f3(v) + "</em>"; }).join("") + "</div>";
          }).join("") + "</div>";
      var enc = "";
      for (var i = LAYERS - 1; i >= 0; i--) {
        var stt = s.state(i), third = i >= 8 ? "top" : i >= 4 ? "mid" : "bot";
        enc += '<div class="ca-ov-layer is-' + stt + (st.sc === "C" ? " is-" + third : "") + '" style="--i:' + (LAYERS - 1 - i) + '">' +
          "<span>Layer " + (i + 1) + "</span><i class=\"fas " + (stt === "train" ? "fa-fire" : "fa-snowflake") + '"></i></div>';
      }
      $(".ca-ov-enc").innerHTML = enc;
      $(".ca-ov-enote").innerHTML = "<b>Scenario " + st.sc + ".</b> " + s.body + " <span>" + s.lr + "</span>";
      root.querySelectorAll('[data-st="lb"], [data-st="head"]').forEach(function (n) { n.innerHTML = stateTag(true); });
      root.classList.remove("is-A", "is-B", "is-C"); root.classList.add("is-" + st.sc);
      var enc2 = $(".ca-ov-enc");
      if (!reduce) { enc2.classList.remove("is-run"); void enc2.getBoundingClientRect(); enc2.classList.add("is-run"); }
    }

    function renderLeads() {
      var L = LEADS[st.lead];
      root.querySelectorAll(".ca-ov-lead").forEach(function (b, i) {
        var on = i === st.lead;
        b.classList.toggle("is-on", on);
        b.classList.toggle("is-dim", !on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      $(".ca-ov-leadpick").innerHTML = "Selected <b>" + L.name + "</b>";
      $(".ca-ov-leadnote").innerHTML = "<b>" + L.name + ".</b> " + L.role;
      var strip = root.querySelector(".ca-ov-strip .ca-ov-ecg");
      if (strip) strip.outerHTML = trace(600, 70, 20, Math.abs(L.amp) || 1, st.lead * 0.07, "is-strip");
      var w = $(".ca-ov-wct");
      w.classList.toggle("is-on", st.wct);
      w.setAttribute("aria-pressed", st.wct ? "true" : "false");
      w.innerHTML = st.wct
        ? '<i class="fas fa-check"></i><span>WCT on</span>'
        : '<i class="fas fa-exchange-alt"></i><span>Apply WCT</span>';
      $(".ca-ov-eq").innerHTML = st.wct
        ? '<div class="ca-ov-math">' +
            '<span class="ca-ov-term is-out">V<sub>x</sub><sup>WCT</sup></span>' +
            '<span class="ca-ov-op">=</span>' +
            '<span class="ca-ov-term">V<sub>x</sub><sup>RL</sup></span>' +
            '<span class="ca-ov-op">+</span>' +
            '<span class="ca-ov-term">(I + II) / 3</span>' +
          "</div>" +
          '<p class="ca-ov-eqnote">Chest lead now matches clinical Wilson Central Terminal (assume RL ≈ RA).</p>'
        : '<div class="ca-ov-math is-raw">' +
            '<span class="ca-ov-term is-rl">V<sub>x</sub><sup>RL</sup></span>' +
            '<span class="ca-ov-badge">wearable raw</span>' +
          "</div>" +
          '<p class="ca-ov-eqnote">Wearable chest lead is right-leg referenced. ECG-FM was pretrained on WCT-referenced chest leads — toggle WCT to align them.</p>';
      $(".ca-ov-out").innerHTML =
        '<span class="ca-ov-k">3-lead tensor → LeadBridge</span>' +
        '<div class="ca-ov-xref">' +
          '<b class="' + (st.lead === 0 ? "is-pick" : "") + '">I</b>' +
          '<b class="' + (st.lead === 1 ? "is-pick" : "") + '">II</b>' +
          '<b class="' + (st.wct ? "is-wct" : "is-rl") + (st.lead === 2 ? " is-pick" : "") + '">V<sub>x</sub><sup>' + (st.wct ? "WCT" : "RL") + "</sup></b>" +
        "</div>";
      root.querySelector(".ca-ov-ref").classList.toggle("is-on", st.wct);
      root.querySelector(".ca-ov-leads").classList.toggle("is-wct", st.wct);
    }

    function renderWins() {
      var step = st.mode === "train" ? 2.5 : 5, n = Math.floor((20 - 5) / step) + 1;
      if (st.win >= n) st.win = n - 1;
      seg("mode", st.mode);
      var html = "";
      for (var i = 0; i < n; i++) {
        var a = i * step, mid = a + 2.5, lab = mid >= 10 ? "B" : "A";
        html += '<button type="button" class="ca-ov-win is-' + lab.toLowerCase() + (i === st.win ? " is-on" : "") + '" data-w="' + i + '" role="listitem" ' +
          'title="' + a + "–" + (a + 5) + ' s"><span class="ca-ov-wlab">' + lab + '</span><em>' + a + "–" + (a + 5) + "s</em></button>";
      }
      var wins = $(".ca-ov-wins");
      wins.innerHTML = html;
      var a0 = st.win * step, m0 = a0 + 2.5, lab0 = m0 >= 10 ? "B" : "A";
      var range = $(".ca-ov-range");
      if (range) {
        range.style.left = (a0 / 20 * 100) + "%";
        range.style.width = (5 / 20 * 100) + "%";
        range.className = "ca-ov-range is-" + lab0.toLowerCase();
      }
      $(".ca-ov-wnote").innerHTML = "Window <b>" + a0 + "–" + (a0 + 5) + " s</b>, midpoint " + m0.toFixed(1) + " s → <b>Label " + lab0 + "</b>. " +
        (st.mode === "train" ? n + " windows with 50% overlap (training subjects only)." : n + " non-overlapping windows for held-out subjects.");
      wins.querySelectorAll(".ca-ov-win").forEach(function (b) {
        b.addEventListener("click", function () { st.win = +b.dataset.w; renderWins(); });
      });
    }

    function info(key) {
      var kind = key.slice(0, 2), i = +key.slice(2), html = "", target = ".ca-ov-ldetail";
      if (kind === "lb") {
        html = "<b>LeadBridge · " + LB[i].t + (LB[i].d ? " (" + LB[i].d + ")" : "") + ".</b> " + LB[i].info;
      } else if (kind === "hd") {
        html = "<b>Head · " + HEAD[i].t + ".</b> " + HEAD[i].info;
        target = ".ca-ov-hdetail";
      } else {
        var l = TWELVE[i];
        html = "<b>Lead " + l.k + " · " + l.src + ".</b> " + l.eq + "." +
          (l.src === "learn" ? " Trained with MSE against PTB-XL precordial leads." :
           l.src === "calc" ? " Analytic, then a learnable per-lead scale and bias." : " Copied from the wearable input.");
      }
      $(".ca-ov-ldetail").innerHTML = "";
      $(".ca-ov-hdetail").innerHTML = "";
      $(target).innerHTML = html;
      root.querySelectorAll("[data-info]").forEach(function (b) { b.classList.toggle("is-on", b.dataset.info === key); });
    }

    root.querySelectorAll(".ca-ov-seg").forEach(function (gr) {
      gr.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          var k = gr.dataset.g; st[k] = b.dataset.v;
          if (k === "sc") renderScenario(); else { st.win = 0; renderWins(); }
        });
      });
    });
    root.querySelectorAll(".ca-ov-lead").forEach(function (b) {
      b.addEventListener("click", function () { st.lead = +b.dataset.l; renderLeads(); });
    });
    $(".ca-ov-wct").addEventListener("click", function () { st.wct = !st.wct; renderLeads(); });
    root.querySelectorAll("[data-info]").forEach(function (b) {
      b.addEventListener("click", function () { info(b.dataset.info); });
    });

    renderScenario(); renderLeads(); renderWins();
  }

  function init() {
    document.querySelectorAll('[data-ca="overview"]').forEach(function (host) {
      host.classList.add("ca-ov");
      build(host);
      if (reduce) { host.classList.add("is-in"); return; }
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { host.classList.add("is-in"); io.disconnect(); } });
      }, { threshold: 0.1 });
      io.observe(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
