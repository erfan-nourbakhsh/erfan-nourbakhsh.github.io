/*! ConHGNN-SUM interactive pipeline */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STEPS = [
    { k: "init", title: "Graph initialization", icon: "fa-project-diagram",
      body: "A news document becomes a bipartite graph: word nodes (GloVe) link to sentence nodes (CNN n-grams ⊕ BiLSTM). TF-IDF weights the edges so rare, informative words pull harder on the sentences that use them.",
      bits: ["CNN multi-kernel n-grams", "BiLSTM sentence encoding", "TF-IDF edge weights", "GloVe 300-d words"] },
    { k: "gat", title: "Heterogeneous GAT layer", icon: "fa-share-alt",
      body: "Attention shuttles evidence both ways. Words gather document context from every sentence they appear in; sentences soak up their keyword signals. Residuals + FFN keep the updates stable across iterations.",
      bits: ["8-head GAT", "Edge-aware attention", "FFN after each GAT", "Iterative W ↔ S updates"] },
    { k: "ctx", title: "Contextualized section", icon: "fa-exchange-alt",
      body: "Word nodes drop out. Sentence nodes stay in document order and a BiLSTM reads them left↔right—the ConHGNN twist beyond HETERSUMGRAPH—so local neighbors shape each selection score.",
      bits: ["Sentence sequence", "BiLSTM context", "No trigram blocking", "50 × 64 hidden states"] },
    { k: "sel", title: "Sentence selector", icon: "fa-check-double",
      body: "Each contextualized sentence node is classified summary / non-summary with cross-entropy. The kept sentences are the extractive summary—no decoding, just node labels.",
      bits: ["Node classification", "Cross-entropy loss", "Extractive labels", "CNN/DailyMail"] }
  ];

  function build(root) {
    var st = { step: 0 };
    root.innerHTML =
      '<div class="ch-ov-seg" data-g="step">' + STEPS.map(function (s, i) {
        return '<button type="button" data-v="' + i + '"><i class="fas ' + s.icon + '"></i> ' + (i + 1) + ". " + s.title.split(" ")[0] + "</button>";
      }).join("") + "</div>" +
      '<div class="ch-ov-rail" data-rail></div>' +
      '<div class="ch-ov-body">' +
        '<div class="ch-ov-viz" aria-hidden="true"></div>' +
        '<div class="ch-ov-copy"><h3></h3><p class="ch-ov-p"></p><div class="ch-ov-chips"></div></div>' +
      "</div>";

    function go(i) {
      st.step = ((i % STEPS.length) + STEPS.length) % STEPS.length;
      render();
    }

    function render() {
      var s = STEPS[st.step];
      root.querySelectorAll(".ch-ov-seg button").forEach(function (b) {
        b.classList.toggle("is-on", +b.dataset.v === st.step);
      });
      root.querySelector("[data-rail]").innerHTML = STEPS.map(function (x, i) {
        return '<button type="button" class="ch-rail-step' + (i === st.step ? " is-on" : (i < st.step ? " is-done" : "")) + '" data-v="' + i + '">' +
          '<span class="ch-rail-num">' + (i + 1) + "</span>" +
          '<span class="ch-rail-lab">' + x.title + "</span></button>" +
          (i < STEPS.length - 1 ? '<span class="ch-rail-arr" aria-hidden="true"></span>' : "");
      }).join("");
      root.querySelectorAll("[data-rail] button").forEach(function (b) {
        b.addEventListener("click", function () { go(+b.dataset.v); });
      });
      root.querySelector(".ch-ov-copy h3").textContent = s.title;
      root.querySelector(".ch-ov-p").textContent = s.body;
      root.querySelector(".ch-ov-chips").innerHTML = s.bits.map(function (t) { return "<em>" + t + "</em>"; }).join("");
      var viz = root.querySelector(".ch-ov-viz");
      viz.className = "ch-ov-viz is-" + st.step;
      viz.innerHTML = drawViz(st.step);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          viz.classList.add("is-anim");
          if (st.step === 0) watchInitEdges(viz);
        });
      });
      root.classList.remove("is-0", "is-1", "is-2", "is-3");
      root.classList.add("is-" + st.step);
    }

    var edgeRo = null;
    function watchInitEdges(viz) {
      var host = viz.querySelector(".ch-bipartite");
      if (!host) return;
      if (edgeRo) edgeRo.disconnect();
      edgeRo = new ResizeObserver(function () { wireInitEdges(viz); });
      edgeRo.observe(host);
      wireInitEdges(viz);
      [80, 400, 900, 1400].forEach(function (ms) {
        setTimeout(function () { wireInitEdges(viz); }, ms);
      });
    }

    function nodeAnchor(el, hostRect, where) {
      var r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - hostRect.left,
        y: where === "bottom" ? (r.bottom - hostRect.top) : (r.top - hostRect.top)
      };
    }

    function wireInitEdges(viz) {
      if (!viz) return;
      var host = viz.querySelector(".ch-bipartite");
      var svg = viz.querySelector(".ch-edges");
      if (!host || !svg) return;
      var words = host.querySelectorAll(".ch-row.is-w .ch-node");
      var sents = host.querySelectorAll(".ch-row.is-s .ch-node");
      if (!words.length || !sents.length) return;
      var hr = host.getBoundingClientRect();
      if (hr.width < 8 || hr.height < 8) return;
      var bw = host.clientWidth;
      var bh = host.clientHeight;
      svg.setAttribute("viewBox", "0 0 " + bw + " " + bh);
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      // word i → sentence j (bottom-center → top-center)
      var links = [[0,0],[1,0],[1,1],[2,1],[3,1],[3,2],[4,2]];
      var sx = hr.width / bw;
      var sy = hr.height / bh;
      svg.innerHTML = links.map(function (pair, i) {
        var a = nodeAnchor(words[pair[0]], hr, "bottom");
        var b = nodeAnchor(sents[pair[1]], hr, "top");
        var x1 = a.x / sx, y1 = a.y / sy, x2 = b.x / sx, y2 = b.y / sy;
        var mid = (y1 + y2) / 2;
        return '<path class="ch-dash" style="animation-delay:' + (i * 0.08) + 's" d="M' +
          x1.toFixed(1) + " " + y1.toFixed(1) +
          " C" + x1.toFixed(1) + " " + mid.toFixed(1) + "," +
          x2.toFixed(1) + " " + mid.toFixed(1) + "," +
          x2.toFixed(1) + " " + y2.toFixed(1) + '"/>' +
          '<circle class="ch-end" cx="' + x1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="2.2"/>' +
          '<circle class="ch-end" cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="2.2"/>';
      }).join("");
    }

    function drawViz(step) {
      if (step === 0) return vizInit();
      if (step === 1) return vizGat();
      if (step === 2) return vizCtx();
      return vizSel();
    }

    function vizInit() {
      var words = ["the", "flood", "hit", "town", "hard"];
      var sents = ["S1", "S2", "S3"];
      return '<div class="ch-panel ch-init">' +
        '<div class="ch-card ch-doc ch-enter" style="--d:0">' +
          '<span class="ch-kicker">Document</span>' +
          '<div class="ch-lines"><i></i><i></i><i></i><i></i><i></i></div>' +
        '</div>' +
        '<div class="ch-flow-arr ch-enter" style="--d:1"><span></span></div>' +
        '<div class="ch-card ch-graph ch-enter" style="--d:2">' +
          '<span class="ch-kicker">Word–sentence graph</span>' +
          '<div class="ch-bipartite">' +
            '<svg class="ch-edges" aria-hidden="true"></svg>' +
            '<em class="ch-edge-lab">TF-IDF edges</em>' +
            '<div class="ch-row is-w">' + words.map(function (w, i) {
              return '<span class="ch-node is-w ch-pop" style="--d:' + (3 + i) + '">' + w + "</span>";
            }).join("") + '</div>' +
            '<div class="ch-edge-gap" aria-hidden="true"></div>' +
            '<div class="ch-row is-s">' + sents.map(function (s, i) {
              return '<span class="ch-node is-s ch-pop" style="--d:' + (8 + i) + '">' + s + "</span>";
            }).join("") + '</div>' +
            '<div class="ch-meta"><span>Words · GloVe 300-d</span><span>Sentences · CNN ⊕ BiLSTM</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="ch-flow-arr ch-enter" style="--d:11"><span></span></div>' +
        '<div class="ch-card ch-initers ch-enter" style="--d:12">' +
          '<span class="ch-kicker">Initializers</span>' +
          '<em class="ch-pill ch-pop" style="--d:13">CNN n-grams</em>' +
          '<em class="ch-pill ch-pop" style="--d:14">BiLSTM sent</em>' +
          '<em class="ch-pill is-blue ch-pop" style="--d:15">GloVe · TF-IDF</em>' +
        '</div>' +
      '</div>';
    }

    function vizGat() {
      return '<div class="ch-panel ch-gat">' +
        '<div class="ch-gat-col ch-enter" style="--d:0">' +
          '<span class="ch-kicker">Word nodes</span>' +
          [1,2,3,4].map(function (i) {
            return '<span class="ch-node is-w ch-pop" style="--d:' + i + '">w' + i + "</span>";
          }).join("") +
        '</div>' +
        '<div class="ch-gat-mid ch-enter" style="--d:5">' +
          '<div class="ch-msg is-down"><i></i><i></i><i></i></div>' +
          '<div class="ch-box is-gat ch-pulse">GAT + edge features</div>' +
          '<div class="ch-cycle"><b>W → S</b><span class="ch-swap">⇄</span><b>S → W</b></div>' +
          '<div class="ch-box is-ffn">FFN + residual</div>' +
          '<div class="ch-msg is-up"><i></i><i></i><i></i></div>' +
          '<p class="ch-note">Iterate until sentences are summary-ready</p>' +
        '</div>' +
        '<div class="ch-gat-col ch-enter" style="--d:6">' +
          '<span class="ch-kicker">Sentence nodes</span>' +
          [1,2,3].map(function (i) {
            return '<span class="ch-node is-s ch-pop" style="--d:' + (7 + i) + '">S' + i + "</span>";
          }).join("") +
        '</div>' +
      '</div>';
    }

    function vizCtx() {
      return '<div class="ch-panel ch-ctx">' +
        '<p class="ch-note ch-enter" style="--d:0">Word nodes dropped · document order kept</p>' +
        '<div class="ch-seq ch-enter" style="--d:1">' +
          [1,2,3,4,5].map(function (i) {
            return '<span class="ch-node is-s-soft ch-pop" style="--d:' + (1 + i) + '">S' + i + "</span>" +
              (i < 5 ? '<span class="ch-seq-arr" aria-hidden="true"></span>' : "");
          }).join("") +
        '</div>' +
        '<div class="ch-bilstm ch-enter" style="--d:7">' +
          '<span class="ch-scan" aria-hidden="true"></span>' +
          '<strong>BiLSTM contextual encoder</strong>' +
          '<em>← left context · right context →</em>' +
        '</div>' +
        '<div class="ch-seq ch-enter" style="--d:8">' +
          [1,2,3,4,5].map(function (i) {
            return '<span class="ch-node is-h ch-pop" style="--d:' + (8 + i) + '">h' + i + "</span>";
          }).join("") +
        '</div>' +
        '<p class="ch-note ch-enter" style="--d:14">Contextualized sentence states</p>' +
      '</div>';
    }

    function vizSel() {
      return '<div class="ch-panel ch-sel">' +
        '<p class="ch-note ch-enter" style="--d:0">Node classification → extractive summary</p>' +
        '<div class="ch-picks">' +
          [1,2,3,4,5].map(function (i) {
            var on = i === 1 || i === 3 || i === 5;
            return '<div class="ch-pick' + (on ? " is-on" : "") + ' ch-pop" style="--d:' + i + '">' +
              '<strong>S' + i + "</strong>" +
              '<em>' + (on ? "KEEP" : "skip") + "</em>" +
            "</div>";
          }).join("") +
        '</div>' +
        '<div class="ch-out ch-enter" style="--d:7">' +
          '<strong>Extractive summary</strong>' +
          '<span>S1 · S3 · S5</span>' +
        '</div>' +
        '<p class="ch-note ch-enter" style="--d:9">Cross-entropy on summary / non-summary labels</p>' +
      '</div>';
    }

    root.querySelectorAll(".ch-ov-seg button").forEach(function (b) {
      b.addEventListener("click", function () { go(+b.dataset.v); });
    });
    render();
  }

  function init() {
    document.querySelectorAll('[data-ch="overview"]').forEach(function (host) {
      host.classList.add("ch-ov", "is-in");
      build(host);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
