/*! Beyond the Hype — survey charts */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b", grid: "rgba(123,30,43,0.12)",
    teal: "#7b1e2b", soft: "#a34a56", gold: "#2c5282", gray: "#94a3b8",
    fem: "#7b1e2b", male: "#2c5282"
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
  function grow(rect, w0, delay) {
    if (reduce) { rect.setAttribute("width", w0); return; }
    requestAnimationFrame(function () {
      rect.style.transition = "width 0.7s cubic-bezier(0.22,1,0.36,1) " + delay + "ms";
      rect.setAttribute("width", w0);
    });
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

  function drawUsage(host) {
    var rows = [
      { name: "Generate text", v: 64 },
      { name: "Improve writing", v: 39 },
      { name: "Brainstorm / ideas", v: 28 },
      { name: "Skills development", v: 28 },
      { name: "Interest in AI", v: 15 }
    ];
    var W = 640, H = 280, pad = { l: 150, r: 48, t: 36, b: 28 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var rowH = gH / rows.length;
    svg.appendChild(el("text", { x: W / 2, y: 20, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Generative AI usage patterns (students)"]));
    rows.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      svg.appendChild(el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 12, "font-weight": 600 }, [row.name]));
      var w0 = (row.v / 100) * gW;
      var rect = el("rect", { class: "grow-bar", x: pad.l, y: cy - 8, width: reduce ? w0 : 0, height: 16, rx: 4, fill: C.teal });
      rect.addEventListener("mousemove", function (ev) {
        tip.show("<b>" + row.name + "</b><br>" + row.v + "%", ev.clientX, ev.clientY);
      });
      rect.addEventListener("mouseleave", tip.hide);
      svg.appendChild(rect);
      svg.appendChild(el("text", { x: pad.l + w0 + 8, y: cy + 4, fill: C.muted, "font-size": 11, "font-weight": 700 }, [row.v + "%"]));
      grow(rect, w0, i * 60);
    });
  }

  function drawEthics(host) {
    var rows = [
      { name: "Use AI in assessments", v: 88, c: C.teal },
      { name: "Receive formal guidance", v: 36, c: C.gold },
      { name: "Paste AI into submissions", v: 18, c: C.soft },
      { name: "Say pasting is acceptable", v: 20, c: C.gray }
    ];
    var W = 640, H = 260, pad = { l: 190, r: 48, t: 36, b: 28 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var rowH = gH / rows.length;
    svg.appendChild(el("text", { x: W / 2, y: 20, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Ethics gap: practice vs guidance vs norms"]));
    rows.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      svg.appendChild(el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 12, "font-weight": 600 }, [row.name]));
      var w0 = (row.v / 100) * gW;
      var rect = el("rect", { class: "grow-bar", x: pad.l, y: cy - 8, width: reduce ? w0 : 0, height: 16, rx: 4, fill: row.c });
      rect.addEventListener("mousemove", function (ev) {
        tip.show("<b>" + row.name + "</b><br>" + row.v + "%", ev.clientX, ev.clientY);
      });
      rect.addEventListener("mouseleave", tip.hide);
      svg.appendChild(rect);
      svg.appendChild(el("text", { x: pad.l + w0 + 8, y: cy + 4, fill: C.muted, "font-size": 11, "font-weight": 700 }, [row.v + "%"]));
      grow(rect, w0, i * 70);
    });
  }

  function drawGender(host) {
    var rows = [
      { name: "Misconduct concern", f: 53, m: 35 },
      { name: "Misinfo concern", f: 51, m: 30 },
      { name: "Skill-building use", f: 22, m: 36 },
      { name: "Experimentation", f: 10, m: 20 }
    ];
    var W = 680, H = 280, pad = { l: 150, r: 36, t: 48, b: 28 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var rowH = gH / rows.length;
    svg.appendChild(el("text", { x: W / 2, y: 18, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Gender differences in AI concern and use"]));
    svg.appendChild(el("rect", { x: pad.l, y: 28, width: 10, height: 10, rx: 2, fill: C.fem }));
    svg.appendChild(el("text", { x: pad.l + 16, y: 37, fill: C.muted, "font-size": 11 }, ["Female"]));
    svg.appendChild(el("rect", { x: pad.l + 80, y: 28, width: 10, height: 10, rx: 2, fill: C.male }));
    svg.appendChild(el("text", { x: pad.l + 96, y: 37, fill: C.muted, "font-size": 11 }, ["Male"]));
    rows.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      svg.appendChild(el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 12, "font-weight": 600 }, [row.name]));
      var barH = 8;
      [["f", C.fem, row.f], ["m", C.male, row.m]].forEach(function (m, mi) {
        var y = cy - 10 + mi * 11;
        var w0 = (m[2] / 100) * gW;
        var rect = el("rect", { class: "grow-bar", x: pad.l, y: y, width: reduce ? w0 : 0, height: barH, rx: 2, fill: m[1] });
        rect.addEventListener("mousemove", function (ev) {
          tip.show("<b>" + row.name + "</b><br>" + (mi ? "Male" : "Female") + ": " + m[2] + "%", ev.clientX, ev.clientY);
        });
        rect.addEventListener("mouseleave", tip.hide);
        svg.appendChild(rect);
        grow(rect, w0, i * 50 + mi * 30);
      });
    });
  }

  function drawReady(host) {
    var rows = [
      { name: "Students · adoption", v: 92, c: C.teal },
      { name: "Faculty · experimented", v: 72, c: C.gold },
      { name: "Students · lack skills*", v: 58, c: C.soft },
      { name: "Faculty · no training", v: 45, c: C.soft },
      { name: "Faculty · confident", v: 14, c: C.gray }
    ];
    var W = 660, H = 280, pad = { l: 180, r: 48, t: 40, b: 36 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;
    var rowH = gH / rows.length;
    svg.appendChild(el("text", { x: W / 2, y: 20, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["AI readiness: students vs faculty"]));
    rows.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      svg.appendChild(el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 11, "font-weight": 600 }, [row.name]));
      var w0 = (row.v / 100) * gW;
      var rect = el("rect", { class: "grow-bar", x: pad.l, y: cy - 7, width: reduce ? w0 : 0, height: 14, rx: 3, fill: row.c });
      rect.addEventListener("mousemove", function (ev) {
        tip.show("<b>" + row.name + "</b><br>" + row.v + "%", ev.clientX, ev.clientY);
      });
      rect.addEventListener("mouseleave", tip.hide);
      svg.appendChild(rect);
      svg.appendChild(el("text", { x: pad.l + w0 + 8, y: cy + 4, fill: C.muted, "font-size": 11, "font-weight": 700 }, [row.v + "%"]));
      grow(rect, w0, i * 55);
    });
    svg.appendChild(el("text", { x: pad.l, y: H - 10, fill: C.muted, "font-size": 10 },
      ["* Campus Technology 2024 · other figures from Freeman / Cooper & Ruediger / Microsoft 2025"]));
  }

  function init() {
    document.querySelectorAll("[data-fact] .big[data-count]").forEach(function (n) {
      var fig = n.closest(".hero-shell, .reveal, .facts") || n.parentElement;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          countUp(n); io.disconnect();
        });
      }, { threshold: 0.2 });
      io.observe(fig);
      if (fig.getBoundingClientRect().top < window.innerHeight) countUp(n);
    });
    document.querySelectorAll('[data-chart="usage"]').forEach(drawUsage);
    document.querySelectorAll('[data-chart="ethics"]').forEach(drawEthics);
    document.querySelectorAll('[data-chart="gender"]').forEach(drawGender);
    document.querySelectorAll('[data-chart="ready"]').forEach(drawReady);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
