/*! Biomedical RAG animated charts */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b", grid: "rgba(123,30,43,0.12)",
    ours: "#7b1e2b", soft: "#a34a56", gold: "#2c5282", gray: "#64748b",
    dark: "#5c1620", peach: "#f6e9eb", fill: "#edd5d9", line: "#a34a56",
    prompt: "#64748b", probe: "#7b1e2b", probeSoft: "#2c5282", blue: "#2c5282",
    d: "#64748b", v: "#2c5282", dv: "#7b1e2b"
  };
  var MODELS = ["Qwen2.5-7B", "Llama-3.1-8B", "Mistral-7B", "Llama-3.1-70B", "Qwen2.5-72B"];
  var MCOL = ["#7b1e2b", "#2c5282", "#4a5568", "#8b5a2b", "#5c1620"];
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
      window.removeEventListener("resize", onScroll);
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
    var fig = host.closest(".paper-figure, .reveal, .cliff");
    if (fig) {
      var mo = new MutationObserver(function () {
        if (fig.classList.contains("is-in")) { once(); mo.disconnect(); }
      });
      mo.observe(fig, { attributes: true, attributeFilter: ["class"] });
      if (fig.classList.contains("is-in")) once();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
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
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, reduce ? 0 : 20 + i * 22);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 260 + i * 14);
      });
    });
  }

  function legendFor(host, wrap, svg) {
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = MODELS.map(function (m, i) {
      return '<span><i style="background:' + MCOL[i] + '"></i>' + m + "</span>";
    }).join("");
    wrap.insertBefore(legend, svg);
  }

  function groupedBars(host, opts) {
    var xs = opts.xs, series = opts.series, ymin = opts.ymin, ymax = opts.ymax;
    var W = opts.W || 900, H = opts.H || 340;
    var x0 = 52, x1 = W - 20, y0 = 28, y1 = H - 56;
    var ui = shell(host, W, H);
    legendFor(host, ui.wrap, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, ymin, ymax, opts.ticks || 5, opts.fmt);
    var gW = (x1 - x0) / xs.length;
    var barW = Math.min(14, gW / (MODELS.length + 1.6));
    xs.forEach(function (lab, gi) {
      var cx = x0 + gW * (gi + 0.5);
      MODELS.forEach(function (m, mi) {
        var v = series[m][gi];
        var y = y1 - ((v - ymin) / (ymax - ymin)) * (y1 - y0);
        var x = cx - (MODELS.length * barW) / 2 + mi * barW;
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: Math.max(1, barW - 1.5), height: 0,
          fill: MCOL[mi], rx: 2, "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + m + "</b><br>" + opts.xName + " " + lab + ": " +
            (opts.fmt ? opts.fmt(v) : v), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 28, "text-anchor": "middle", fill: C.ink, "font-size": 12,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [String(lab)]));
    });
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 8, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans, sans-serif" }, [opts.xName]));
    observeGrow(host);
  }

  // Table 1 Avg accuracy by corpus
  function chartMain(host) {
    var corpora = ["w/o RAG", "BioASQ", "HCM", "Textbook", "Yahoo"];
    var rows = [
      { name: "LLaMA3.1-8B", vals: [82.8, 80.9, 77.3, 80.5, 79.9] },
      { name: "LLaMA3.1-70B", vals: [86.4, 86.9, 82.3, 83.6, 86.5] },
      { name: "Mistral-7B", vals: [75.7, 68.6, 69.5, 72.3, 71.2] },
      { name: "Qwen2.5-7B", vals: [83.3, 79.7, 79.7, 81.1, 81.4] },
      { name: "Qwen2.5-72B", vals: [85.6, 84.3, 84.6, 84.9, 84.0] }
    ];
    var corpusColors = [C.gray, C.gold, C.soft, C.blue, C.ours];
    var W = 920, H = 360, x0 = 56, x1 = W - 18, y0 = 36, y1 = H - 70;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = corpora.map(function (c, i) {
      return '<span><i style="background:' + corpusColors[i] + '"></i>' + c + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 60, 90, 6);
    var gW = (x1 - x0) / rows.length;
    var barW = gW * 0.12;
    rows.forEach(function (r, i) {
      var cx = x0 + gW * (i + 0.5);
      r.vals.forEach(function (v, ci) {
        var y = y1 - ((v - 60) / 30) * (y1 - y0);
        var x = cx - (corpora.length * barW) / 2 + ci * barW;
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: Math.max(1, barW - 1.2), height: 0,
          fill: corpusColors[ci], rx: 2, "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + r.name + "</b><br>" + corpora[ci] + ": " + v.toFixed(1) + "%", ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 40, "text-anchor": "middle", fill: C.ink, "font-size": 11,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif",
        transform: "rotate(-18 " + cx + " " + (H - 40) + ")" }, [r.name]));
    });
    observeGrow(host);
  }

  function chartCloseShot(host) {
    groupedBars(host, {
      xs: [1, 3, 5, 10],
      xName: "Shot",
      ymin: 0, ymax: 90, ticks: 9,
      fmt: function (v) { return Math.round(v) + "%"; },
      series: {
        "Qwen2.5-7B": [70, 55, 19, 22],
        "Llama-3.1-8B": [83, 62, 11, 10],
        "Mistral-7B": [58, 56, 19, 19],
        "Llama-3.1-70B": [80, 80, 80, 80],
        "Qwen2.5-72B": [76, 76, 76, 76]
      }
    });
  }

  function chartOpenShot(host) {
    groupedBars(host, {
      xs: [1, 3, 5, 10],
      xName: "Shot",
      ymin: 0, ymax: 18, ticks: 6,
      fmt: function (v) { return (+v).toFixed(1); },
      series: {
        "Qwen2.5-7B": [14.0, 17.2, 15.8, 8.5],
        "Llama-3.1-8B": [14.2, 17.1, 15.5, 8.2],
        "Mistral-7B": [15.8, 15.5, 8.8, 7.5],
        "Llama-3.1-70B": [15.0, 15.0, 15.0, 15.0],
        "Qwen2.5-72B": [13.8, 13.8, 13.8, 13.8]
      }
    });
  }

  function chartCloseK(host) {
    groupedBars(host, {
      xs: [1, 3, 5, 10, 25, 50],
      xName: "K",
      ymin: 40, ymax: 85, ticks: 9,
      fmt: function (v) { return Math.round(v) + "%"; },
      W: 940,
      series: {
        "Qwen2.5-7B": [78, 78, 78, 78, 78, 78],
        "Llama-3.1-8B": [71, 72, 72, 68, 62, 62],
        "Mistral-7B": [59, 55, 54, 51, 51, 51],
        "Llama-3.1-70B": [79, 80, 80, 80, 80, 80],
        "Qwen2.5-72B": [75, 76, 76, 76, 76, 76]
      }
    });
  }

  function chartOpenK(host) {
    groupedBars(host, {
      xs: [1, 3, 5, 10, 25, 50],
      xName: "K",
      ymin: 10, ymax: 16, ticks: 6,
      fmt: function (v) { return (+v).toFixed(1); },
      W: 940,
      series: {
        "Qwen2.5-7B": [13.0, 13.0, 13.0, 13.0, 13.0, 13.0],
        "Llama-3.1-8B": [13.1, 13.1, 13.1, 13.1, 13.1, 13.1],
        "Mistral-7B": [14.0, 14.0, 14.0, 14.0, 14.0, 14.0],
        "Llama-3.1-70B": [15.0, 15.0, 15.0, 15.0, 15.0, 15.0],
        "Qwen2.5-72B": [14.0, 14.0, 14.0, 14.0, 14.0, 14.0]
      }
    });
  }

  function chartMotivation(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "br-mot-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);

    function step(html, delay) {
      var n = document.createElement("div");
      n.className = "br-step";
      n.style.setProperty("--d", delay + "ms");
      n.innerHTML = html;
      return n;
    }
    function ico(name) {
      return '<span class="br-ico" aria-hidden="true"><i class="fas fa-' + name + '"></i></span>';
    }
    function tile(icon, label) {
      return '<div class="br-tile">' + ico(icon) + "<span>" + label + "</span></div>";
    }
    function node(icon, label, ok) {
      return '<div class="br-node' + (ok ? " is-ok" : "") + '">' + ico(icon) +
        "<span>" + label + "</span></div>";
    }

    var root = document.createElement("div");
    root.className = "br-mot";
    frame.appendChild(root);

    var cols = document.createElement("div");
    cols.className = "br-mot-cols";
    root.appendChild(cols);

    /* ---- Previous Works ---- */
    var left = document.createElement("div");
    left.className = "br-mot-col";
    left.innerHTML = '<p class="br-mot-head">Previous Works</p>';

    left.appendChild(step(
      '<div class="br-pair">' +
        '<div class="br-card">' +
          '<p class="br-card-h">Gains</p>' +
          '<svg class="br-svg" viewBox="0 0 200 128" role="img" aria-label="Claimed rising RAG gains">' +
            '<defs>' +
              '<linearGradient id="brGainGrad" x1="0" y1="0" x2="0" y2="1">' +
                '<stop offset="0%" stop-color="#5a8f6a" stop-opacity="0.32"/>' +
                '<stop offset="100%" stop-color="#5a8f6a" stop-opacity="0"/>' +
              "</linearGradient>" +
              '<marker id="brGainArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">' +
                '<path d="M0,1.2 L9,5 L0,8.8 Z" fill="#5a8f6a"/>' +
              "</marker>" +
            "</defs>" +
            '<g stroke="rgba(123,30,43,0.09)" stroke-dasharray="2 3" stroke-width="1">' +
              '<line x1="36" y1="28" x2="178" y2="28"/>' +
              '<line x1="36" y1="48" x2="178" y2="48"/>' +
              '<line x1="36" y1="68" x2="178" y2="68"/>' +
            "</g>" +
            '<line x1="36" y1="88" x2="178" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.4"/>' +
            '<line x1="36" y1="18" x2="36" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.4"/>' +
            '<polygon points="36,18 33.2,24 38.8,24" fill="#7b1e2b" fill-opacity="0.45"/>' +
            '<polygon points="178,88 172,85.2 172,90.8" fill="#7b1e2b" fill-opacity="0.45"/>' +
            '<text x="14" y="58" text-anchor="middle" fill="#64748b" font-size="8" font-weight="700" font-family="Noto Sans,sans-serif" transform="rotate(-90 14 58)">Accuracy</text>' +
            '<text x="28" y="91" text-anchor="end" fill="#9a7f86" font-size="7" font-family="Noto Sans,sans-serif">0</text>' +
            '<text x="28" y="31" text-anchor="end" fill="#9a7f86" font-size="7" font-family="Noto Sans,sans-serif">high</text>' +
            '<path class="br-gain-fill" d="M44 78 C70 74, 92 60, 116 42 S150 22, 168 20 L168 88 L44 88 Z" fill="url(#brGainGrad)"/>' +
            '<path class="br-gain-path" d="M44 78 C70 74, 92 60, 116 42 S150 22, 168 20" marker-end="url(#brGainArrow)"/>' +
            '<circle class="br-gain-dot" cx="44" cy="78" r="2.6" fill="#5a8f6a"/>' +
            '<text x="107" y="108" text-anchor="middle" fill="#64748b" font-size="8.5" font-weight="700" font-family="Noto Sans,sans-serif">RAG setup / scale</text>' +
            '<text x="107" y="121" text-anchor="middle" fill="#9a7f86" font-size="7.5" font-family="Noto Sans,sans-serif">Claimed gains rise with more retrieval</text>' +
          "</svg>" +
        "</div>" +
        '<div class="br-card">' +
          '<p class="br-card-h">Many Choices</p>' +
          '<div class="br-many">' +
            '<div class="br-llm-wrap" aria-hidden="true">' +
              '<div class="br-llm">' + ico("robot") + "</div>" +
              '<div class="br-orbit">' +
                '<span>' + ico("file-alt") + "</span>" +
                '<span>' + ico("database") + "</span>" +
                '<span>' + ico("search") + "</span>" +
              "</div>" +
            "</div>" +
            '<p class="br-many-lbl">One LLM, many knobs</p>' +
            '<p class="br-many-sub">Corpora × retrievers × prompts</p>' +
          "</div>" +
        "</div>" +
      "</div>",
      40
    ));

    left.appendChild(step(
      '<div class="br-pair">' +
        '<div class="br-card br-src">' +
          '<p class="br-src-h">Medical Corpus</p>' +
          '<div class="br-tiles">' +
            tile("book", "Textbooks") +
            tile("stethoscope", "Notes") +
            tile("globe", "Web QA") +
          "</div>" +
        "</div>" +
        '<div class="br-card br-src">' +
          '<p class="br-src-h">Retrievers</p>' +
          '<div class="br-tiles">' +
            tile("search", "BM25") +
            tile("database", "Dense") +
            tile("sitemap", "Hybrid") +
          "</div>" +
        "</div>" +
      "</div>",
      160
    ));

    left.appendChild(step('<div class="br-down" aria-hidden="true">' + ico("arrow-down") + "</div>", 240));
    left.appendChild(step(
      '<div class="br-win">' + ico("award") + "<span>Achieve higher QA accuracy</span></div>",
      300
    ));
    cols.appendChild(left);

    /* ---- Our Findings ---- */
    var right = document.createElement("div");
    right.className = "br-mot-col is-ours";
    right.innerHTML = '<p class="br-mot-head">Our Findings</p>';

    right.appendChild(step(
      '<div class="br-pair">' +
        '<div class="br-card">' +
          '<p class="br-card-h">High Retrieval Effort</p>' +
          '<svg class="br-svg" viewBox="0 0 160 122" role="img" aria-label="High retrieval effort">' +
            '<g stroke="rgba(123,30,43,0.09)" stroke-dasharray="2 3">' +
              '<line x1="34" y1="28" x2="142" y2="28"/>' +
              '<line x1="34" y1="48" x2="142" y2="48"/>' +
              '<line x1="34" y1="68" x2="142" y2="68"/>' +
            "</g>" +
            '<line x1="34" y1="88" x2="142" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.3"/>' +
            '<line x1="34" y1="16" x2="34" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.3"/>' +
            '<polygon points="34,16 31.2,22 36.8,22" fill="#7b1e2b" fill-opacity="0.45"/>' +
            '<text x="12" y="56" text-anchor="middle" fill="#64748b" font-size="7.5" font-weight="700" font-family="Noto Sans,sans-serif" transform="rotate(-90 12 56)">Cost</text>' +
            '<rect class="br-grow effort" x="68" y="22" width="34" height="66" rx="5" fill="#7b1e2b"/>' +
            '<text x="88" y="106" text-anchor="middle" fill="#64748b" font-size="8" font-weight="700" font-family="Noto Sans,sans-serif">Retrieval Effort</text>' +
            '<text x="88" y="117" text-anchor="middle" fill="#9a7f86" font-size="7" font-family="Noto Sans,sans-serif">index + search</text>' +
          "</svg>" +
        "</div>" +
        '<div class="br-card">' +
          '<p class="br-card-h">Minimal Boost</p>' +
          '<svg class="br-svg" viewBox="0 0 170 122" role="img" aria-label="Minimal performance boost">' +
            '<defs>' +
              '<marker id="brBoostArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">' +
                '<path d="M0,1.5 L8.5,5 L0,8.5 Z" fill="#7b1e2b"/>' +
              "</marker>" +
            "</defs>" +
            '<g stroke="rgba(123,30,43,0.09)" stroke-dasharray="2 3">' +
              '<line x1="34" y1="28" x2="152" y2="28"/>' +
              '<line x1="34" y1="48" x2="152" y2="48"/>' +
              '<line x1="34" y1="68" x2="152" y2="68"/>' +
            "</g>" +
            '<line x1="34" y1="88" x2="152" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.3"/>' +
            '<line x1="34" y1="16" x2="34" y2="88" stroke="#7b1e2b" stroke-opacity="0.35" stroke-width="1.3"/>' +
            '<polygon points="34,16 31.2,22 36.8,22" fill="#7b1e2b" fill-opacity="0.45"/>' +
            '<text x="12" y="56" text-anchor="middle" fill="#64748b" font-size="7.5" font-weight="700" font-family="Noto Sans,sans-serif" transform="rotate(-90 12 56)">Score</text>' +
            '<rect class="br-grow a" x="48" y="44" width="28" height="44" rx="4" fill="#b59aa0"/>' +
            '<rect class="br-grow b" x="104" y="38" width="28" height="50" rx="4" fill="#7b1e2b"/>' +
            '<path d="M78 52 H100" stroke="#7b1e2b" stroke-width="1.5" marker-end="url(#brBoostArrow)"/>' +
            '<text class="br-boost-lbl" x="128" y="30" text-anchor="middle" font-size="11" font-family="Noto Sans,sans-serif">+2%</text>' +
            '<text x="62" y="106" text-anchor="middle" fill="#64748b" font-size="7.5" font-weight="700" font-family="Noto Sans,sans-serif">w/o RAG</text>' +
            '<text x="118" y="106" text-anchor="middle" fill="#64748b" font-size="7.5" font-weight="700" font-family="Noto Sans,sans-serif">w RAG</text>' +
            '<text x="93" y="117" text-anchor="middle" fill="#9a7f86" font-size="7" font-family="Noto Sans,sans-serif">Performance Gain</text>' +
          "</svg>" +
        "</div>" +
      "</div>",
      80
    ));

    right.appendChild(step(
      '<div class="br-corpus">' +
        '<p class="br-corpus-h">Comparing Corpus Compact</p>' +
        '<div class="br-flow">' +
          node("comments", "Layman Corpus") +
          '<span class="br-flow-arr">' + ico("chevron-right") + "</span>" +
          node("robot", "LLM") +
          '<span class="br-flow-arr">' + ico("chevron-right") + "</span>" +
          node("check-circle", "Simple Answer", true) +
        "</div>" +
        '<div class="br-flow">' +
          node("book", "Expert Corpus") +
          '<span class="br-flow-arr">' + ico("chevron-right") + "</span>" +
          node("robot", "LLM") +
          '<span class="br-flow-arr">' + ico("chevron-right") + "</span>" +
          node("check-circle", "Detailed Answer", true) +
        "</div>" +
        '<div class="br-limit-wrap">' +
          '<span class="br-limit">Model Limitation</span>' +
        "</div>" +
      "</div>",
      220
    ));
    cols.appendChild(right);

    root.appendChild(step(
      '<div class="br-footer">' +
        '<div class="br-foot-item">' +
          '<span class="br-foot-ico is-ok">' + ico("database") + "</span>" +
          "<div>Retrieval Not Limiting<small>Corpora and retrievers are not the bottleneck</small></div>" +
        "</div>" +
        '<div class="br-foot-item">' +
          '<span class="br-foot-ico is-bad">' + ico("robot") + "</span>" +
          "<div>Model Can't Use Evidence<small>Generator fails to exploit retrieved context</small></div>" +
        "</div>" +
      "</div>",
      360
    ));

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

  var map = {
    main: chartMain,
    closeShot: chartCloseShot,
    openShot: chartOpenShot,
    closeK: chartCloseK,
    openK: chartOpenK,
    motivation: chartMotivation
  };
  function init() {
    document.querySelectorAll("[data-chart]").forEach(function (node) {
      var fn = map[node.getAttribute("data-chart")];
      if (fn) fn(node);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
