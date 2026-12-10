/*! MedProb interactive overview */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOGO = "static/images/logos/";
  var HF = "https://huggingface.co/";

  var PAIRS = [
    { gen: "Qwen3-VL", gl: "qwen.svg", g: ["Qwen/Qwen3-VL-2B-Instruct", "Qwen/Qwen3-VL-30B-A3B-Instruct"],
      med: "MediX-R1", m: ["MBZUAI/MediX-R1-2B", "MBZUAI/MediX-R1-30B"],
      d: [["2B", 11.31], ["30B", 3.72]], note: "RL-adapted medical model; largest gain." },
    { gen: "Llama 3.2 Vision", gl: "meta-color.svg", g: ["meta-llama/Llama-3.2-11B-Vision-Instruct"],
      med: "BioMed-Llama-3.2", m: ["AdaptLLM/biomed-Llama-3.2-11B-Vision-Instruct"],
      d: [["11B", -2.30]] },
    { gen: "Qwen2-VL", gl: "qwen.svg", g: ["Qwen/Qwen2-VL-2B-Instruct"],
      med: "BioMed-Qwen2-VL", m: ["AdaptLLM/biomed-Qwen2-VL-2B-Instruct"],
      d: [["2B", 0.05]] },
    { gen: "InternVL3", gl: "internvl.png", g: ["OpenGVLab/InternVL3-1B"],
      med: "BioMed-InternVL3", m: ["AdaptLLM/biomed-InternVL3-1B"],
      d: [["1B", 2.36]] },
    { gen: "OpenFlamingo", ge: "\ud83e\udda9", g: ["openflamingo/OpenFlamingo-9B-deprecated"],
      med: "Med-Flamingo", ml: "med-flamingo.png", m: ["med-flamingo/med-flamingo"],
      d: [["9B", -1.93]] },
    { gen: "Gemma 3", gl: "gemma-color.svg", g: ["google/gemma-3-4b-it", "google/gemma-3-27b-it"],
      med: "MedGemma", m: ["google/medgemma-4b-it", "google/medgemma-27b-it"],
      d: [["4B", -4.92], ["27B", -0.95]] },
    { gen: "Qwen2.5-VL", gl: "qwen.svg", g: ["Qwen/Qwen2.5-VL-3B-Instruct", "Qwen/Qwen2.5-VL-7B-Instruct", "Qwen/Qwen2.5-VL-32B-Instruct"],
      med: "MedVLThinker", m: ["UCSC-VLAA/MedVLThinker-3B-RL_m23k", "UCSC-VLAA/MedVLThinker-7B-RL_m23k", "UCSC-VLAA/MedVLThinker-32B-RL_m23k"],
      d: [["3B", 2.16], ["7B", 1.15], ["32B", 1.65]] },
    { gen: "LLaVA", gl: "llava.png", g: ["https://github.com/haotian-liu/LLaVA/blob/main/docs/MODEL_ZOO.md"],
      med: "LLaVA-Med", ml: "llava-med.png", m: ["microsoft/llava-med-7b-delta"],
      d: [["7B", 0.17]] },
    { gen: "Qwen3-VL", gl: "qwen.svg", g: ["Qwen/Qwen3-VL-4B-Instruct", "Qwen/Qwen3-VL-8B-Instruct"],
      med: "MedMO", m: ["MBZUAI/MedMO-4B-Next", "MBZUAI/MedMO-8B-Next"],
      d: [["4B", -1.65], ["8B", -0.19]] }
  ];

  var MODES = [
    { key: "prompt", name: "Instruction-tuned", sub: "Prompting", icon: "fa-comment-medical", ans: "C",
      stat: ["73.4%", "best average accuracy with prompting"],
      body: "The frozen VLM reads the prompt and generates an answer letter. Whatever it knows must surface through text generation." },
    { key: "probe", name: "MedProb", sub: "Linear probing", icon: "fa-microscope", ans: "B",
      stat: ["84.6%", "best average accuracy with MedProb"],
      body: "The VLM stays frozen. A linear classifier reads one layer's hidden states and predicts the option. Only the probe is trained." },
    { key: "ft", name: "Fine-tuned", sub: "Fine-tune, then prompt", icon: "fa-sliders-h", ans: "D",
      stat: ["70.2 → 76.5", "Qwen2.5-VL-7B on VQA-RAD: prompting vs probe after fine-tuning"],
      body: "The VLM is fine-tuned on medical VQA, then frozen and prompted. The probe still beats prompting, so elicitation stays the bottleneck." }
  ];

  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function sgn(v) { return (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(2); }
  function best(p) { return Math.max.apply(null, p.d.map(function (x) { return x[1]; })); }

  function url(id) { return /^https?:/.test(id) ? id : HF + id; }
  function model(kind, name, role, ids, d, logo) {
    var sizes = ids.map(function (id, i) {
      var hf = !/^https?:/.test(id), gh = /github\.com/.test(id);
      return '<a href="' + url(id) + '" target="_blank" rel="noopener" title="' + (hf ? id : gh ? "GitHub model zoo" : "Paper") + '">' +
        (hf ? '<img src="' + LOGO + 'huggingface-color.svg" alt="" width="11" height="11">'
            : '<i class="' + (gh ? "fab fa-github" : "fas fa-file-alt") + '"></i>') +
        (d[i] ? d[i][0] : "") + "</a>";
    }).join("");
    return '<div class="ov-model ' + kind + '">' + logo +
      '<span class="ov-mname"><a href="' + url(ids[0]) + '" target="_blank" rel="noopener">' + name + "</a><small>" + role + "</small></span>" +
      '<span class="ov-sizes">' + sizes + "</span></div>";
  }

  function zoo(root) {
    var all = [];
    PAIRS.forEach(function (p) { p.d.forEach(function (x) { all.push(x[1]); }); });
    var up = all.filter(function (v) { return v > 0; }).length;
    var wrap = h("div", "ov-zoo");
    wrap.innerHTML =
      '<div class="ov-zoo-head"><div><span class="ov-k">Evaluated VLMs</span>' +
      '<p class="ov-sum">Each general backbone is paired with its medical counterpart. Badges show the change in probe accuracy (medical − general). ' +
      "Medical tuning improves <b>" + up + " of " + all.length + "</b> size pairs.</p></div>" +
      '<div class="ov-seg" role="group" aria-label="Filter pairs">' +
        '<button type="button" class="is-on" data-f="all">All pairs</button>' +
        '<button type="button" data-f="up"><i class="ov-dot is-up"></i>Medical helps</button>' +
        '<button type="button" data-f="down"><i class="ov-dot is-down"></i>Medical hurts</button>' +
      "</div></div>" +
      '<div class="ov-pairs"></div>';
    root.appendChild(wrap);
    var grid = wrap.querySelector(".ov-pairs");
    var max = 11.31;
    var cards = PAIRS.map(function (p, i) {
      var b = best(p);
      var c = h("div", "ov-pair " + (b > 0 ? "is-up" : "is-down"));
      c.style.setProperty("--i", i);
      c.dataset.i = i; c.dataset.b = b;
      c.innerHTML =
        model("is-gen", p.gen, "General", p.g, p.d,
          p.ge ? '<span class="ov-logo is-emoji" aria-hidden="true">' + p.ge + "</span>"
               : '<span class="ov-logo"><img src="' + LOGO + p.gl + '" alt="" width="26" height="26"></span>') +
        '<div class="ov-arrow"><span class="ov-deltas">' + p.d.map(function (x) {
          var w = Math.max(6, Math.abs(x[1]) / max * 100);
          return '<span class="ov-delta ' + (x[1] >= 0 ? "is-up" : "is-down") + '" title="' + (x[0] ? x[0] + ": " : "") + sgn(x[1]) + ' pts">' +
            (x[0] ? "<em>" + x[0] + "</em>" : "") + "<b>" + sgn(x[1]) + "</b>" +
            '<i style="--w:' + w + '%"></i></span>';
        }).join("") + '</span><span class="ov-line"></span></div>' +
        model("is-med", p.med, "Medical", p.m, p.d,
          p.ml ? '<span class="ov-logo is-own"><img src="' + LOGO + p.ml + '" alt="" width="26" height="26"></span>'
               : '<span class="ov-logo is-med"><img src="' + LOGO + p.gl + '" alt="" width="20" height="20"><i class="fas fa-stethoscope"></i></span>') +
        (p.note ? '<span class="ov-note"><i class="fas fa-star"></i> ' + p.note + "</span>" : "");
      grid.appendChild(c);
      return c;
    });
    var mode = "all";
    function apply() {
      var first = cards.map(function (c) { return c.getBoundingClientRect(); });
      cards.forEach(function (c, i) {
        var b = +c.dataset.b;
        c.classList.toggle("is-hide", (mode === "up" && b <= 0) || (mode === "down" && b > 0));
        if (reduce || !c.animate) return;
        var last = c.getBoundingClientRect();
        var dx = first[i].left - last.left, dy = first[i].top - last.top;
        if (dx || dy) c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
      });
    }
    wrap.querySelectorAll(".ov-seg button").forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.dataset.f;
        wrap.querySelectorAll(".ov-seg button").forEach(function (x) { x.classList.toggle("is-on", x === b); });
        apply();
      });
    });
  }

  function flow(root) {
    var wrap = h("div", "ov-flow");
    wrap.innerHTML =
      '<div class="ov-flow-head"><span class="ov-k">Three evaluation settings</span>' +
      '<div class="ov-seg" role="tablist" aria-label="Evaluation setting">' + MODES.map(function (m, i) {
        return '<button type="button" role="tab" data-m="' + i + '"' + (i === 1 ? ' class="is-on"' : "") + '><i class="fas ' + m.icon + '"></i> ' + m.name + "</button>";
      }).join("") + "</div>" +
      '<button type="button" class="ov-btn ov-replay"><i class="fas fa-redo"></i> Replay</button></div>' +
      '<div class="ov-stage">' +
        '<div class="ov-prompt">' +
          '<span class="ov-prompt-t">Prompt</span>' +
          '<span class="ov-pb is-sys" style="--j:0">System prompt</span><span class="ov-plus">+</span>' +
          '<span class="ov-pb is-img" style="--j:1"><img src="static/images/cxr_input.png" alt="Chest X-ray input"><em>Image</em></span><span class="ov-plus">+</span>' +
          '<span class="ov-pb is-q" style="--j:2">Question</span><span class="ov-plus">+</span>' +
          '<span class="ov-pb is-opt" style="--j:3">Options<span class="ov-abcd"><b>A</b><b>B</b><b>C</b><b>D</b></span></span>' +
        "</div>" +
        '<div class="ov-pipe"></div>' +
      "</div>" +
      '<div class="ov-info"></div>';
    root.appendChild(wrap);
    var pipe = wrap.querySelector(".ov-pipe");
    var info = wrap.querySelector(".ov-info");
    var cur = 1, layer = 3;

    function vlm(state, label) {
      var cols = [4, 5, 5, 4];
      var net = cols.map(function (n, ci) {
        var s = "";
        for (var k = 0; k < n; k++) s += "<i style=\"--k:" + (ci * 5 + k) + '"></i>';
        return "<span>" + s + "</span>";
      }).join("");
      return '<div class="ov-box is-vlm is-' + state + '"><span class="ov-box-t">' + (label || "VLM") + "</span>" +
        '<span class="ov-state" title="' + (state === "frozen" ? "Frozen" : "Trainable") + '"><i class="fas ' + (state === "frozen" ? "fa-snowflake" : "fa-fire") + '"></i></span>' +
        '<div class="ov-net">' + net + "</div></div>";
    }
    function arrow(i) { return '<span class="ov-arr" style="--s:' + i + '"><i></i></span>'; }
    function answer(l, i) {
      return '<div class="ov-ans" style="--s:' + i + '"><span>Answer</span><b>' + l + "</b></div>";
    }
    function render() {
      var m = MODES[cur];
      var html = "";
      if (m.key === "prompt") {
        html = arrow(0) + vlm("frozen") + arrow(1) + '<div class="ov-gen" style="--s:1"><span>generates</span><code>"The answer is C"</code></div>' + arrow(2) + answer(m.ans, 3);
      } else if (m.key === "probe") {
        var layers = "";
        for (var L = 0; L < 6; L++) layers += '<button type="button" class="ov-layer' + (L === layer ? " is-on" : "") + '" data-l="' + L + '" title="Layer ' + (L + 1) + '"><span>L' + (L + 1) + "</span></button>";
        html = arrow(0) + vlm("frozen") + arrow(1) +
          '<div class="ov-box is-hs" style="--s:1"><span class="ov-box-t">Hidden states</span>' +
          '<span class="ov-state" title="Frozen"><i class="fas fa-snowflake"></i></span>' +
          '<div class="ov-layers">' + layers + '</div><small>Click a layer to probe</small></div>' +
          arrow(2) +
          '<div class="ov-box is-probe" style="--s:2"><span class="ov-box-t">Linear classifier</span>' +
          '<span class="ov-state is-fire" title="Trainable"><i class="fas fa-fire"></i></span>' +
          '<code>softmax(W·h<sub>L' + (layer + 1) + "</sub> + b)</code>" +
          '<div class="ov-probs">' + ["A", "B", "C", "D"].map(function (o, j) {
            var w = [18, 62, 12, 8][j];
            return '<span class="' + (o === "B" ? "is-top" : "") + '"><em>' + o + '</em><i style="--w:' + w + '%"></i></span>';
          }).join("") + "</div></div>" +
          arrow(3) + answer(m.ans, 4);
      } else {
        html = arrow(0) + vlm("train") + arrow(1) +
          '<div class="ov-ft" style="--s:1"><i class="fas fa-database"></i><span>Medical VQA<br>fine-tuning</span></div>' + arrow(2) +
          vlm("frozen", "Fine-tuned VLM") + arrow(3) +
          '<div class="ov-gen" style="--s:3"><span>prompted</span><code>"The answer is D"</code></div>' + arrow(4) + answer(m.ans, 5);
      }
      pipe.className = "ov-pipe is-" + m.key;
      pipe.innerHTML = html;
      info.innerHTML =
        '<div class="ov-info-main"><b><i class="fas ' + m.icon + '"></i> ' + m.name + "</b> <span>" + m.sub + "</span><p>" + m.body + "</p></div>" +
        '<div class="ov-stat"><b>' + m.stat[0] + "</b><span>" + m.stat[1] + "</span></div>" +
        '<p class="ov-legend"><span><i class="fas fa-snowflake"></i> frozen</span><span><i class="fas fa-fire"></i> trainable</span><span>Answer letters are illustrative.</span></p>';
      pipe.querySelectorAll(".ov-layer").forEach(function (b) {
        b.addEventListener("click", function () { layer = +b.dataset.l; render(); });
      });
      if (!reduce) { pipe.classList.remove("is-run"); void pipe.offsetWidth; pipe.classList.add("is-run"); }
    }
    wrap.querySelectorAll(".ov-seg button[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        wrap.querySelectorAll(".ov-seg button[data-m]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
        cur = +b.dataset.m; render();
      });
    });
    wrap.querySelector(".ov-replay").addEventListener("click", function () {
      wrap.classList.remove("is-in"); void wrap.offsetWidth; wrap.classList.add("is-in"); render();
    });
    render();
  }

  function init() {
    document.querySelectorAll('[data-mp="overview"]').forEach(function (host) {
      host.innerHTML = "";
      host.classList.add("ov");
      flow(host);
      zoo(host);
      if (reduce) { host.classList.add("is-in"); host.querySelector(".ov-flow").classList.add("is-in"); return; }
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            host.classList.add("is-in");
            host.querySelector(".ov-flow").classList.add("is-in");
            io.disconnect();
          }
        });
      }, { threshold: 0.15 });
      io.observe(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
