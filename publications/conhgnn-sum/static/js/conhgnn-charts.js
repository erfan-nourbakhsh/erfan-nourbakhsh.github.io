/*! ConHGNN-SUM charts */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b", grid: "rgba(123,30,43,0.12)",
    ours: "#7b1e2b", soft: "#a34a56", gold: "#2c5282", gray: "#94a3b8",
    dark: "#5c1620", fill: "#edd5d9", r1: "#7b1e2b", r2: "#2c5282", rl: "#a34a56"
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
  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return; done = true;
      if (io) io.disconnect();
      requestAnimationFrame(function () { requestAnimationFrame(run); });
    }
    var target = host.closest(".paper-figure, .reveal") || host;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) once(); });
    }, { threshold: 0.01, rootMargin: "80px 0px" });
    io.observe(target);
    if (target.classList.contains("is-in")) once();
    if (reduce) once();
    // Empty chart hosts have 0 height — also fire when parent enters view via scroll
    function onScroll() {
      var r = target.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) once();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  function countUp(node) {
    var target = parseFloat(node.getAttribute("data-count"));
    var suffix = node.getAttribute("data-suffix") || "";
    var prefix = node.getAttribute("data-prefix") || "";
    var decimals = +(node.getAttribute("data-decimals") || 0);
    if (isNaN(target)) return;
    if (reduce) { node.textContent = prefix + target.toFixed(decimals) + suffix; return; }
    var t0 = null, dur = 900;
    function frame(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      node.textContent = prefix + (target * e).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* CNN/DM ROUGE grouped bars — key models */
  var ROWS = [
    { name: "LEAD-3", r1: 40.30, r2: 17.70, rl: 36.57, base: true },
    { name: "REFRESH", r1: 40.00, r2: 18.20, rl: 36.60, base: true },
    { name: "NeuSUM", r1: 41.59, r2: 19.01, rl: 37.98 },
    { name: "Ext-BiLSTM", r1: 41.59, r2: 19.03, rl: 38.04 },
    { name: "Ext-Transformer", r1: 41.33, r2: 18.83, rl: 37.65 },
    { name: "HSG", r1: 42.31, r2: 19.51, rl: 38.74 },
    { name: "MGH-Sum", r1: 42.96, r2: 19.81, rl: 39.12 },
    { name: "ConHGNN-SUM", r1: 43.15, r2: 19.10, rl: 39.24, ours: true }
  ];

  function drawMain(host) {
    var W = 760, H = 360, pad = { l: 118, r: 24, t: 36, b: 48 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var n = ROWS.length, rowH = gH / n;
    var xmax = 55, xmin = 30;
    function xScale(v) { return pad.l + ((v - xmin) / (xmax - xmin)) * gW; }

    svg.appendChild(el("text", { x: W / 2, y: 18, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["CNN/DailyMail ROUGE (non-BERT comparison)"]));

    // legend
    [["R-1", C.r1], ["R-2", C.r2], ["R-L", C.rl]].forEach(function (L, i) {
      var x = pad.l + i * 70;
      svg.appendChild(el("rect", { x: x, y: 24, width: 10, height: 10, rx: 2, fill: L[1] }));
      svg.appendChild(el("text", { x: x + 14, y: 33, fill: C.muted, "font-size": 11 }, [L[0]]));
    });

    for (var tick = 30; tick <= 55; tick += 5) {
      var x = xScale(tick);
      svg.appendChild(el("line", { x1: x, x2: x, y1: pad.t, y2: pad.t + gH, stroke: C.grid, "stroke-width": 1 }));
      svg.appendChild(el("text", { x: x, y: H - 18, "text-anchor": "middle", fill: C.muted, "font-size": 10 }, [String(tick)]));
    }

    var metrics = [["r1", C.r1], ["r2", C.r2], ["rl", C.rl]];
    ROWS.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      var lab = el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: row.ours ? C.ours : C.ink,
        "font-size": row.ours ? 12 : 11, "font-weight": row.ours ? 800 : 600 }, [row.name]);
      svg.appendChild(lab);
      var barH = Math.min(8, rowH * 0.22);
      metrics.forEach(function (m, mi) {
        var y = cy - barH * 1.5 + mi * (barH + 1.5);
        var val = row[m[0]];
        var w0 = xScale(val) - pad.l;
        var rect = el("rect", { class: "grow-bar", x: pad.l, y: y, width: reduce ? w0 : 0, height: barH, rx: 2, fill: m[1],
          opacity: row.ours ? 1 : 0.78 });
        rect.addEventListener("mousemove", function (ev) {
          tip.show("<b>" + row.name + "</b><br>" + m[0].toUpperCase() + ": " + val.toFixed(2), ev.clientX, ev.clientY);
        });
        rect.addEventListener("mouseleave", tip.hide);
        svg.appendChild(rect);
        if (!reduce) {
          (function (r, w) {
            requestAnimationFrame(function () {
              r.style.transition = "width 0.7s cubic-bezier(0.22,1,0.36,1) " + (i * 40 + mi * 30) + "ms";
              r.setAttribute("width", w);
            });
          })(rect, w0);
        }
      });
      if (row.ours) {
        svg.appendChild(el("text", { x: xScale(row.r1) + 6, y: cy + 4, fill: C.ours, "font-size": 11, "font-weight": 800 },
          [row.r1.toFixed(2)]));
      }
    });
  }

  function drawGain(host) {
    var W = 640, H = 240, pad = { l: 140, r: 48, t: 28, b: 36 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var pairs = [
      { name: "vs Ext-BiLSTM", r1: 1.56, r2: 0.07, rl: 1.20 },
      { name: "vs Ext-Transformer", r1: 1.82, r2: 0.27, rl: 1.59 },
      { name: "vs HSG", r1: 0.84, r2: -0.41, rl: 0.50 }
    ];
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var xmax = 2.2, xmin = -0.6;
    function xs(v) { return pad.l + ((v - xmin) / (xmax - xmin)) * gW; }
    svg.appendChild(el("text", { x: W / 2, y: 16, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["ConHGNN-SUM gain (Δ ROUGE)"]));
    var zero = xs(0);
    svg.appendChild(el("line", { x1: zero, x2: zero, y1: pad.t, y2: pad.t + gH, stroke: C.muted, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
    var rowH = gH / pairs.length;
    pairs.forEach(function (p, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      svg.appendChild(el("text", { x: pad.l - 8, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 12, "font-weight": 700 }, [p.name]));
      [["r1", C.r1, p.r1], ["r2", C.r2, p.r2], ["rl", C.rl, p.rl]].forEach(function (m, mi) {
        var barH = 8;
        var y = cy - 14 + mi * 10;
        var x0 = m[2] >= 0 ? zero : xs(m[2]);
        var w = Math.abs(xs(m[2]) - zero);
        var rect = el("rect", { class: "grow-bar", x: reduce ? x0 : zero, y: y, width: reduce ? w : 0, height: barH, rx: 2, fill: m[1] });
        rect.addEventListener("mousemove", function (ev) {
          tip.show("<b>" + p.name + "</b><br>Δ" + m[0].toUpperCase() + ": " + (m[2] >= 0 ? "+" : "") + m[2].toFixed(2), ev.clientX, ev.clientY);
        });
        rect.addEventListener("mouseleave", tip.hide);
        svg.appendChild(rect);
        if (!reduce) {
          (function (r, x, ww) {
            requestAnimationFrame(function () {
              r.style.transition = "all 0.65s cubic-bezier(0.22,1,0.36,1) " + (i * 60 + mi * 40) + "ms";
              r.setAttribute("x", x); r.setAttribute("width", ww);
            });
          })(rect, x0, w);
        }
      });
    });
  }

  function init() {
    document.querySelectorAll("[data-fact] .big[data-count]").forEach(function (n) {
      var fig = n.closest(".hero-shell, .reveal, .facts");
      watch(fig || n.parentElement, function () { countUp(n); });
    });
    // Draw charts on load — empty hosts are height-0 so IntersectionObserver alone can miss them
    document.querySelectorAll('[data-chart="main"]').forEach(function (h) { drawMain(h); });
    document.querySelectorAll('[data-chart="gain"]').forEach(function (h) { drawGain(h); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
