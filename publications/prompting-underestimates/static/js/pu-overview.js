/*! Prompting-Underestimates interactive overview */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";

  var RAW = [
    [0.12, 0.15, 0.14, 0.18],
    [0.45, 0.47, 0.44, 0.46],
    [1.02, 1.01, 1.03, 1.06],
    [0.90, 0.88, 0.85, 0.83]
  ];

  var DATASETS = [
    { k: "CTU", name: "Computers", desc: "24-hour household electricity use; desktop vs. laptop.", url: "https://www.timeseriesclassification.com/description.php?Dataset=Computers" },
    { k: "EMG", name: "Electromyogram", desc: "Muscle responses: healthy, myopathy, neuropathy.", url: "https://physionet.org/content/emgdb/1.0.0/" },
    { k: "HAD", name: "Human activity (USC-HAD)", desc: "Tri-axis accelerometer and gyroscope activity data.", url: "http://sipi.usc.edu/HAD/" },
    { k: "HAR", name: "Human activity (UCI-HAR)", desc: "Smartphone accelerometer: walking, sitting, stairs.", url: "https://archive.ics.uci.edu/dataset/240/human+activity+recognition+using+smartphones" },
    { k: "RWC", name: "Right whale calls", desc: "Underwater audio; rendered as a spectrogram.", url: "https://www.kaggle.com/competitions/whale-detection-challenge/data", spec: true },
    { k: "TEE", name: "Transient EM events", desc: "FORTE satellite waveforms, e.g. lightning strokes.", url: "https://www.timeseriesclassification.com/description.php?Dataset=Lightning7" },
    { k: "Avg", name: "All datasets", desc: "Mean over the six datasets." }
  ];

  var MODELS = [
    { k: "lla", name: "Llama-3.2-11B-Vision", url: "https://huggingface.co/meta-llama/Llama-3.2-11B-Vision-Instruct" },
    { k: "mis", name: "Mistral-Small-3.1-24B", url: "https://huggingface.co/mistralai/Mistral-Small-3.1-24B-Instruct-2503" },
    { k: "qwen", name: "Qwen2.5-VL-32B", url: "https://huggingface.co/Qwen/Qwen2.5-VL-32B-Instruct" }
  ];

  var MODS = [
    { k: "d", name: "Digits", sub: "d", ts: true, img: false },
    { k: "v", name: "Visual", sub: "v", ts: false, img: true },
    { k: "dv", name: "Digits + Visual", sub: "dv", ts: true, img: true }
  ];

  /* Table 2: macro F1, order CTU EMG HAD HAR RWC TEE Avg */
  var F1 = {
    lla: {
      RP:  { d: [.616, .866, .313, .621, .626, .335, .547], v: [.718, .933, .468, .799, .690, .512, .678], dv: [.654, 1.00, .376, .708, .672, .223, .597] },
      PBC: { d: [.333, .171, .032, .054, .104, .036, .132], v: [.333, .159, .024, .077, .190, .036, .132], dv: [.344, .171, .033, .111, .190, .036, .160] }
    },
    mis: {
      RP:  { d: [.682, .712, .386, .735, .628, .265, .579], v: [.696, .796, .352, .684, .664, .439, .596], dv: [.698, .933, .393, .729, .645, .462, .631] },
      PBC: { d: [.402, .280, .030, .153, .497, .260, .272], v: [.445, .663, .055, .225, .460, .302, .354], dv: [.511, .280, .021, .173, .190, .200, .254] }
    },
    qwen: {
      RP:  { d: [.672, .933, .361, .764, .647, .419, .633], v: [.688, .866, .304, .655, .640, .575, .621], dv: [.676, 1.00, .374, .737, .656, .592, .672] },
      PBC: { d: [.393, .372, .039, .146, .432, .159, .259], v: [.341, .618, .028, .220, .296, .246, .326], dv: [.324, .459, .016, .174, .222, .194, .255] }
    }
  };
  /* Table 1: Attend (SoTA) */
  var ATTEND = [.848, .985, .732, .933, .726, .524, .791];

  /* Table 7: prompt stability [mean F1, wording ΔF1, P@1, ΔP@K]; RWC not reported */
  var STAB = {
    CTU: { d: [.463, .099, .506, .098], v: [.394, .077, .457, .052], dv: [.380, .109, .471, .000] },
    EMG: { d: [.202, .228, .343, .057], v: [.167, .000, .333, .000], dv: [.197, .236, .333, .000] },
    HAD: { d: [.031, .035, .043, .062], v: [.049, .019, .163, .077], dv: [.020, .009, .059, .099] },
    HAR: { d: [.138, .029, .175, .103], v: [.143, .077, .310, .040], dv: [.130, .057, .274, .034] },
    TEE: { d: [.027, .081, .140, .057], v: [.110, .129, .357, .015], dv: [.102, .136, .400, .035] },
    Avg: { d: [.172, .094, .242, .075], v: [.173, .060, .324, .034], dv: [.166, .109, .308, .037] }
  };

  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function s(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function f3(v) { return v.toFixed(3).replace(/^0/, ""); }
  function digits(v) { return v.toFixed(2).replace(".", "").split("").join(" "); }
  function rng(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }

  function linePlot(svg) {
    svg.innerHTML = "";
    var W = 240, H = 92, r = rng(7);
    for (var g = 0; g <= 4; g++) svg.appendChild(s("line", { x1: 18, x2: W - 4, y1: 8 + g * 19, y2: 8 + g * 19, class: "pu-ov-grid" }));
    ["#c53030", "#2c5282"].forEach(function (col, c) {
      var d = "";
      for (var i = 0; i <= 120; i++) {
        var x = 18 + i / 120 * (W - 22);
        var y = 46 - 26 * Math.sin(i / (c ? 9 : 11) + c * 1.7) * (0.75 + 0.25 * Math.sin(i / 23)) + (r() - 0.5) * 6;
        d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
      svg.appendChild(s("path", { d: d, stroke: col, class: "pu-ov-wave", style: "--d:" + (c * 0.25) + "s" }));
    });
  }
  function spectrogram(svg) {
    svg.innerHTML = "";
    var W = 240, cols = 48, rows = 10, cw = (W - 8) / cols, ch = 80 / rows, r = rng(11);
    var pal = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var band = 1 - y / rows, v = Math.min(0.999, Math.max(0, 0.25 + 0.55 * band * band + (r() - 0.5) * 0.35 + (x > 20 && x < 30 && y > 4 && y < 8 ? 0.35 : 0)));
      svg.appendChild(s("rect", { x: 4 + x * cw, y: 6 + y * ch, width: cw + 0.3, height: ch + 0.3, fill: pal[Math.floor(v * pal.length)],
        class: "pu-ov-px", style: "--d:" + (x * 12) + "ms" }));
    }
  }

  function build(root) {
    var st = { mod: "dv", ds: 6, model: "qwen", mode: "RP", fmt: false, variant: 0 };

    root.innerHTML =
      '<div class="pu-ov-bar">' +
        '<div class="pu-ov-ctl"><span class="pu-ov-k">Modality</span><div class="pu-ov-seg" data-g="mod">' +
          MODS.map(function (m) { return '<button type="button" data-v="' + m.k + '"><b>' + m.sub + "</b> " + m.name + "</button>"; }).join("") + "</div></div>" +
        '<div class="pu-ov-ctl"><span class="pu-ov-k">Model</span><div class="pu-ov-seg" data-g="model">' +
          MODELS.map(function (m) { return '<button type="button" data-v="' + m.k + '">' + m.name.split("-").slice(0, 2).join("-").replace("-Small", "") + "</button>"; }).join("") + "</div></div>" +
      "</div>" +
      '<div class="pu-ov-grid3">' +
        /* 1. inputs */
        '<div class="pu-ov-col">' +
          '<div class="pu-ov-card pu-ov-raw"><div class="pu-ov-ch"><span class="pu-ov-n">1</span><b class="pu-ov-fmt-title">Raw time series</b>' +
            '<button type="button" class="pu-ov-btn pu-ov-fmt"><i class="fas fa-exchange-alt"></i> Digit-format</button></div>' +
            '<div class="pu-ov-rows">' + RAW.map(function (row, i) {
              return '<div class="pu-ov-row"><span>Series ' + (i + 1) + "</span><code>" + row.map(function (v, j) {
                return '<em style="--j:' + j + '">' + v.toFixed(2) + "</em>";
              }).join('<i>,</i>') + "</code></div>";
            }).join("") + "</div>" +
            '<p class="pu-ov-note">Digits are spaced, decimals dropped, commas mark time steps, so BPE cannot merge numbers.</p></div>' +
          '<div class="pu-ov-card pu-ov-vis"><div class="pu-ov-ch"><span class="pu-ov-n">2</span><b class="pu-ov-vis-title">Line plot</b><small class="pu-ov-tag"></small></div>' +
            '<svg viewBox="0 0 240 92" class="pu-ov-plot" aria-hidden="true"></svg>' +
            '<p class="pu-ov-note pu-ov-vis-note"></p></div>' +
        "</div>" +
        /* 2. prompt */
        '<div class="pu-ov-col pu-ov-mid">' +
          '<div class="pu-ov-card pu-ov-prompt"><div class="pu-ov-ch"><span class="pu-ov-n">3</span><b>Same prompt, both paradigms</b></div>' +
            '<div class="pu-ov-stack">' +
              '<span class="pu-ov-pb" data-p="sys"><i class="fas fa-cog"></i> System prompt<small>task description τ</small></span><span class="pu-ov-plus">+</span>' +
              '<span class="pu-ov-pb" data-p="q"><i class="fas fa-list-ol"></i> Question<small>multiple choice over all classes</small></span><span class="pu-ov-plus" data-p="ts">+</span>' +
              '<span class="pu-ov-pb" data-p="ts"><i class="fas fa-sort-numeric-down"></i> Time series<small>digit-formatted text (d)</small></span><span class="pu-ov-plus" data-p="img">+</span>' +
              '<span class="pu-ov-pb" data-p="img"><i class="fas fa-image"></i> Image<small>plot or spectrogram (v)</small></span>' +
            "</div>" +
            '<div class="pu-ov-tabs" role="tablist">' +
              '<button type="button" role="tab" data-mode="PBC"><i class="fas fa-comment-dots"></i> Prompting <b>PBC</b></button>' +
              '<button type="button" role="tab" data-mode="RP"><i class="fas fa-microscope"></i> Probing <b>RP</b></button>' +
            "</div>" +
          "</div>" +
        "</div>" +
        /* 3. paradigm */
        '<div class="pu-ov-col"><div class="pu-ov-card pu-ov-para"></div></div>' +
      "</div>" +
      /* results */
      '<div class="pu-ov-res">' +
        '<div class="pu-ov-res-head"><span class="pu-ov-k">Macro F1</span>' +
          '<div class="pu-ov-seg is-ds" data-g="ds">' + DATASETS.map(function (d, i) {
            return '<button type="button" data-v="' + i + '" title="' + d.name + '">' + d.k + "</button>";
          }).join("") + "</div></div>" +
        '<div class="pu-ov-bars"></div>' +
        '<p class="pu-ov-ds-desc"></p>' +
      "</div>";

    var $ = function (q) { return root.querySelector(q); };
    var plot = $(".pu-ov-plot"), para = $(".pu-ov-para"), bars = $(".pu-ov-bars");

    function seg(g, val) {
      root.querySelectorAll('.pu-ov-seg[data-g="' + g + '"] button').forEach(function (b) { b.classList.toggle("is-on", b.dataset.v === String(val)); });
    }

    function renderInputs() {
      var m = MODS.filter(function (x) { return x.k === st.mod; })[0], ds = DATASETS[st.ds];
      $(".pu-ov-raw").classList.toggle("is-off", !m.ts);
      $(".pu-ov-vis").classList.toggle("is-off", !m.img);
      root.querySelectorAll('[data-p="ts"]').forEach(function (n) { n.classList.toggle("is-off", !m.ts); });
      root.querySelectorAll('[data-p="img"]').forEach(function (n) { n.classList.toggle("is-off", !m.img); });
      var spec = !!ds.spec;
      $(".pu-ov-vis-title").textContent = spec ? "Spectrogram" : "Line plot";
      $(".pu-ov-tag").textContent = spec ? "RWC only" : "all other datasets";
      $(".pu-ov-vis-note").textContent = spec
        ? "Whale-call audio is rendered as a spectrogram; every other dataset uses line plots."
        : "Plots carry titles, axis labels, and a legend per channel. Pick RWC to see the spectrogram.";
      (spec ? spectrogram : linePlot)(plot);
      plot.classList.remove("is-draw"); void plot.getBoundingClientRect(); plot.classList.add("is-draw");
    }

    function renderFmt() {
      $(".pu-ov-raw").classList.toggle("is-fmt", st.fmt);
      $(".pu-ov-fmt-title").textContent = st.fmt ? "Digit-formatted (d)" : "Raw time series";
      $(".pu-ov-fmt").innerHTML = st.fmt ? '<i class="fas fa-undo"></i> Show raw' : '<i class="fas fa-exchange-alt"></i> Digit-format';
      root.querySelectorAll(".pu-ov-row").forEach(function (row, i) {
        row.querySelectorAll("em").forEach(function (em, j) { em.textContent = st.fmt ? digits(RAW[i][j]) : RAW[i][j].toFixed(2); });
      });
    }

    function renderPara() {
      var dsk = DATASETS[st.ds].k;
      root.querySelectorAll(".pu-ov-tabs button").forEach(function (b) { b.classList.toggle("is-on", b.dataset.mode === st.mode); });
      if (st.mode === "PBC") {
        var row = STAB[dsk] ? STAB[dsk][st.mod] : null, which = STAB[dsk] ? dsk : "Avg";
        if (!row) row = STAB.Avg[st.mod];
        var p1 = row[2], p20 = Math.min(1, row[2] + row[3]);
        var dots = "";
        for (var z = 0; z < 20; z++) dots += '<i style="--z:' + z + '"></i>';
        var vars = "";
        for (var n = 0; n < 10; n++) vars += '<button type="button" data-n="' + n + '"' + (n === st.variant ? ' class="is-on"' : "") + ">" + (n + 1) + "</button>";
        para.innerHTML =
          '<div class="pu-ov-ch"><span class="pu-ov-n">4</span><b>Prompt robustness</b><small class="pu-ov-tag">text generation</small></div>' +
          '<div class="pu-ov-robust">' +
            '<div class="pu-ov-loop is-n"><span class="pu-ov-x">× N = 10</span><span>meaning-preserving rewrites</span>' +
              '<div class="pu-ov-vars">' + vars + "</div></div>" +
            '<div class="pu-ov-loop is-z"><span class="pu-ov-x">× Z = 20</span><span>samples of the same prompt</span>' +
              '<div class="pu-ov-dots">' + dots + "</div></div>" +
            '<div class="pu-ov-flow"><span class="pu-ov-bot"><i class="fas fa-robot"></i></span><i class="fas fa-long-arrow-alt-right"></i><b>Answer</b></div>' +
          "</div>" +
          '<div class="pu-ov-kpis">' +
            '<div><b>' + f3(row[1]) + "</b><span>F1 spread across the 10 wordings (max − min)</span></div>" +
            '<div><b>' + f3(p1) + " → " + f3(p20) + "</b><span>P@1 → P@20 (ΔP@K " + f3(row[3]) + ")</span></div>" +
          "</div>" +
          '<p class="pu-ov-note">Table 7, ' + (which === "Avg" ? "average over datasets" : which) + ", modality " + st.mod + "." +
            (dsk === "RWC" ? " RWC is not part of the stability study, so the average is shown." : "") + "</p>";
        para.querySelectorAll(".pu-ov-vars button").forEach(function (b) {
          b.addEventListener("click", function () {
            st.variant = +b.dataset.n;
            para.querySelectorAll(".pu-ov-vars button").forEach(function (x) { x.classList.toggle("is-on", x === b); });
            var bot = para.querySelector(".pu-ov-bot");
            bot.classList.remove("is-ping"); void bot.getBoundingClientRect(); bot.classList.add("is-ping");
          });
        });
      } else {
        var layers = "";
        for (var L = 0; L < 8; L++) layers += '<i class="' + (L === 7 ? "is-last" : "") + '" style="--l:' + L + '"></i>';
        para.innerHTML =
          '<div class="pu-ov-ch"><span class="pu-ov-n">4</span><b>Probe &amp; benchmark</b><small class="pu-ov-tag">frozen model</small></div>' +
          '<div class="pu-ov-probe">' +
            '<div class="pu-ov-layers" aria-hidden="true"><span class="pu-ov-bot"><i class="fas fa-robot"></i></span>' + layers + "</div>" +
            '<div class="pu-ov-tok"><i class="fas fa-snowflake"></i> final layer, final-token state <code>h<sup>(L)</sup></code></div>' +
            '<div class="pu-ov-lin"><span class="pu-ov-lin-in"><i></i><i></i><i></i><i></i></span><i class="fas fa-long-arrow-alt-right"></i>' +
              '<span class="pu-ov-lin-box"><i class="fas fa-fire"></i> Linear probe</span><i class="fas fa-long-arrow-alt-right"></i><b>Answer</b></div>' +
          "</div>" +
          '<ul class="pu-ov-facts">' +
            "<li>Same layer the model uses to generate, so probe and prompt compare one-to-one.</li>" +
            "<li>Up to 1,000 training samples; 5-fold CV picks the regularization C.</li>" +
            "<li>Benchmarked against heuristic, random-weight, and SoTA time-series baselines.</li>" +
          "</ul>";
      }
      if (!reduce) { para.classList.remove("is-run"); void para.getBoundingClientRect(); para.classList.add("is-run"); }
    }

    function renderBars() {
      var i = st.ds, m = F1[st.model];
      var rows = [
        { k: "PBC", label: "Prompting (PBC)", v: m.PBC[st.mod][i], cls: "is-pbc" },
        { k: "RP", label: "Probing (RP)", v: m.RP[st.mod][i], cls: "is-rp" },
        { k: "SoTA", label: "Attend (SoTA)", v: ATTEND[i], cls: "is-sota" }
      ];
      bars.innerHTML = rows.map(function (r) {
        return '<div class="pu-ov-brow ' + r.cls + (r.k === st.mode ? " is-cur" : "") + '"><span>' + r.label + '</span>' +
          '<div class="pu-ov-track"><i style="--w:' + (r.v * 100).toFixed(1) + '%"></i></div><b>' + f3(r.v) + "</b></div>";
      }).join("");
      var gap = m.RP[st.mod][i] - m.PBC[st.mod][i], ds = DATASETS[i], md = MODELS.filter(function (x) { return x.k === st.model; })[0];
      $(".pu-ov-ds-desc").innerHTML =
        "<b>" + (ds.url ? '<a href="' + ds.url + '" target="_blank" rel="noopener">' + ds.name + ' <i class="fas fa-external-link-alt"></i></a>' : ds.name) + "</b> " + ds.desc +
        ' <span class="pu-ov-gap">Probe − prompt: <b>' + (gap >= 0 ? "+" : "−") + f3(Math.abs(gap)) + "</b></span>" +
        ' <span class="pu-ov-src"><a href="' + md.url + '" target="_blank" rel="noopener">' + md.name + "</a>, " + st.mod + ", Table 2.</span>";
      if (!reduce) { bars.classList.remove("is-run"); void bars.getBoundingClientRect(); bars.classList.add("is-run"); }
    }

    function all() { seg("mod", st.mod); seg("model", st.model); seg("ds", st.ds); renderInputs(); renderFmt(); renderPara(); renderBars(); }

    root.querySelectorAll(".pu-ov-seg").forEach(function (g) {
      g.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          var k = g.dataset.g;
          st[k] = k === "ds" ? +b.dataset.v : b.dataset.v;
          seg(k, st[k]);
          if (k !== "model") { renderInputs(); renderPara(); }
          renderBars();
        });
      });
    });
    root.querySelectorAll(".pu-ov-tabs button").forEach(function (b) {
      b.addEventListener("click", function () { st.mode = b.dataset.mode; renderPara(); renderBars(); });
    });
    $(".pu-ov-fmt").addEventListener("click", function () { st.fmt = !st.fmt; renderFmt(); });
    all();
  }

  function init() {
    document.querySelectorAll('[data-pu="overview"]').forEach(function (host) {
      host.classList.add("pu-ov");
      build(host);
      if (reduce) { host.classList.add("is-in"); return; }
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { host.classList.add("is-in"); io.disconnect(); } });
      }, { threshold: 0.12 });
      io.observe(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
