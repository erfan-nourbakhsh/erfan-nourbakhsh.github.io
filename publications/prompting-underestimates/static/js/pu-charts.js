/*! Prompting-Underestimates animated charts */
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
      svg.appendChild(el("text", { x: x0 - 8, y: y + 4, "text-anchor": "end", fill: C.muted, "font-size": 11, "font-family": "Noto Sans, sans-serif" },
        [fmt ? fmt(v) : v.toFixed(2)]));
    }
  }
  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return; done = true;
      requestAnimationFrame(function () { requestAnimationFrame(run); });
    }
    if (reduce) { once(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { once(); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    io.observe(host);
    var fig = host.closest(".paper-figure, .reveal, .cliff");
    if (fig) {
      var mo = new MutationObserver(function () {
        if (fig.classList.contains("is-in")) { once(); mo.disconnect(); }
      });
      mo.observe(fig, { attributes: true, attributeFilter: ["class"] });
      if (fig.classList.contains("is-in")) once();
    }
    setTimeout(function () {
      var r = host.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 40) once();
    }, 120);
  }
  function observeGrow(host) {
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var y = +b.getAttribute("data-y"), h = +b.getAttribute("data-h");
        var x = +b.getAttribute("x");
        b.setAttribute("y", y); b.setAttribute("height", Math.max(0.01, h));
        b.style.transformOrigin = x + "px " + (y + h) + "px";
        b.style.transform = "scaleY(0)";
        b.style.transition = "transform 0.9s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, reduce ? 0 : 20 + i * 35);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 280 + i * 20);
      });
    });
  }
  function observeDraw(host) {
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".draw-line").forEach(function (p) {
        var len = 0; try { len = p.getTotalLength(); } catch (e) { len = 1400; }
        if (reduce) return;
        var existing = p.getAttribute("stroke-dasharray");
        p.style.strokeDasharray = existing || String(len);
        p.style.strokeDashoffset = String(len);
        p.getBoundingClientRect();
        p.style.transition = "stroke-dashoffset 1.5s cubic-bezier(0.22,1,0.36,1)";
        p.style.strokeDashoffset = "0";
      });
      host.querySelectorAll(".pop-mark").forEach(function (m, i) {
        setTimeout(function () { m.setAttribute("opacity", 1); }, reduce ? 0 : 600 + i * 12);
      });
      host.querySelectorAll(".box-anim").forEach(function (g, i) {
        setTimeout(function () { g.setAttribute("opacity", 1); }, reduce ? 0 : 120 + i * 120);
      });
    });
  }

  /* Results: Prompt (PBC) vs Probe (RP) + SoTA */
  function chartResults(host) {
    var models = [
      { name: "Llama", pbc: 0.150, rp: 0.611 },
      { name: "Mistral", pbc: 0.261, rp: 0.649 },
      { name: "Qwen", pbc: 0.242, rp: 0.672 }
    ];
    var sota = [
      { name: "Attend", v: 0.791 },
      { name: "TS2Vec", v: 0.761 },
      { name: "Moment", v: 0.758 }
    ];
    var W = 880, H = 340, x0 = 52, x1 = W - 24, y0 = 28, y1 = H - 56;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.prompt + '"></i>Prompt (PBC)</span>' +
      '<span><i style="background:' + C.probe + '"></i>Probe (RP)</span>' +
      '<span><i style="background:' + C.gold + '"></i>SoTA TS models</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 0, 1, 5, function (v) { return v.toFixed(1); });
    var groups = models.length + 1;
    var gW = (x1 - x0) / groups;
    models.forEach(function (m, i) {
      var gx = x0 + gW * i, cx = gx + gW / 2, barW = gW * 0.22;
      [[m.pbc, C.prompt, "PBC"], [m.rp, C.probe, "RP"]].forEach(function (pair, bi) {
        var v = pair[0], col = pair[1], lab = pair[2];
        var y = y1 - v * (y1 - y0);
        var x = cx + (bi ? 4 : -barW - 4);
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: barW, height: 0, fill: col, rx: 3,
          "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + m.name + " " + lab + "</b><br>Avg F1: " + v.toFixed(3), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        ui.svg.appendChild(el("text", { class: "bar-label", x: x + barW / 2, y: y - 6, "text-anchor": "middle",
          fill: col === C.probe ? C.probe : C.muted, "font-size": 10, "font-family": "Noto Sans, sans-serif", opacity: 0 },
          [v.toFixed(2)]));
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 22, "text-anchor": "middle", fill: C.ink, "font-size": 12,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [m.name]));
    });
    // SoTA group
    var gx = x0 + gW * models.length;
    var barW = gW / (sota.length + 1.5);
    sota.forEach(function (s, si) {
      var x = gx + gW * 0.18 + si * barW;
      var y = y1 - s.v * (y1 - y0);
      var b = el("rect", { class: "grow-bar", x: x, y: y1, width: Math.max(10, barW - 4), height: 0, fill: C.gold, rx: 3,
        "data-y": y, "data-h": y1 - y });
      b.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + s.name + "</b><br>Avg F1: " + s.v.toFixed(3), ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(b);
      ui.svg.appendChild(el("text", { class: "bar-label", x: x + barW / 2 - 2, y: y - 6, "text-anchor": "middle",
        fill: C.ink, "font-size": 9, "font-family": "Noto Sans, sans-serif", opacity: 0 }, [s.v.toFixed(2)]));
      ui.svg.appendChild(el("text", { x: x + barW / 2 - 2, y: H - 22, "text-anchor": "middle", fill: C.muted,
        "font-size": 9, "font-family": "Noto Sans, sans-serif",
        transform: "rotate(-25 " + (x + barW / 2 - 2) + " " + (H - 22) + ")" }, [s.name]));
    });
    observeGrow(host);
  }

  function synth(n, fn) {
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push([i, fn(i, i / n)]);
    return pts;
  }
  function pathFrom(pts, x0, x1, y0, y1, xmax, ymin, ymax) {
    return pts.map(function (p, i) {
      var x = x0 + (p[0] / xmax) * (x1 - x0);
      var y = y1 - ((p[1] - ymin) / (ymax - ymin)) * (y1 - y0);
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" ");
  }
  function addLine(ui, pts, color, dash, xmax, ymin, ymax, x0, x1, y0, y1, name) {
    var d = pathFrom(pts, x0, x1, y0, y1, xmax, ymin, ymax);
    var path = el("path", { class: "draw-line", d: d, fill: "none", stroke: color, "stroke-width": 2.3,
      "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": dash || undefined });
    ui.svg.appendChild(path);
    // sparse markers
    pts.forEach(function (p, i) {
      if (i % Math.max(1, Math.floor(pts.length / 10)) && i !== pts.length - 1 && i !== 0) return;
      var x = x0 + (p[0] / xmax) * (x1 - x0);
      var y = y1 - ((p[1] - ymin) / (ymax - ymin)) * (y1 - y0);
      var m = el("circle", { class: "pop-mark", cx: x, cy: y, r: 3, fill: "#fff", stroke: color, "stroke-width": 2, opacity: 0 });
      m.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + name + "</b><br>Layer " + p[0] + ": " + p[1].toFixed(2), ev.clientX, ev.clientY);
      });
      m.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(m);
    });
  }

  function chartLayerwise(host) {
    // Mistral 0..40, Qwen 0..64; modalities d / v / d+v
    function mistral(mod) {
      return synth(40, function (L, t) {
        var base = 0.12 + 0.52 * Math.min(1, L / 8);
        if (mod === "d") return Math.max(0.12, base + 0.02 * Math.sin(L * 0.4) - (L > 15 ? 0.08 * Math.min(1, (L - 15) / 15) : 0));
        if (mod === "v") return Math.max(0.12, base + 0.04 + 0.02 * Math.sin(L * 0.35) - (L > 20 ? 0.02 : 0));
        return Math.max(0.12, base + 0.08 + 0.015 * Math.sin(L * 0.3) - (L > 18 ? 0.01 : -0.02));
      });
    }
    function qwen(mod) {
      return synth(64, function (L, t) {
        var base = 0.18 + 0.42 * Math.min(1, L / 4);
        var bump = mod === "dv" ? 0.08 : mod === "v" ? 0.04 : 0.02;
        return Math.min(0.70, base + bump + 0.03 * Math.sin(L * 0.25) + (L > 40 ? 0.03 * (L - 40) / 24 : 0));
      });
    }
    var W = 900, H = 340;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.d + '"></i>d</span>' +
      '<span><i style="background:' + C.v + '"></i>v</span>' +
      '<span><i style="background:' + C.dv + '"></i>d+v</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    [{ title: "Mistral", xmax: 40, series: [["d", C.d, mistral("d")], ["v", C.v, mistral("v")], ["d+v", C.dv, mistral("dv")]] },
     { title: "Qwen", xmax: 64, series: [["d", C.d, qwen("d")], ["v", C.v, qwen("v")], ["d+v", C.dv, qwen("dv")]] }
    ].forEach(function (panel, pi) {
      var x0 = 48 + pi * 450, x1 = x0 + 400, y0 = 30, y1 = H - 42;
      ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: 16, "text-anchor": "middle", fill: C.ink, "font-size": 13,
        "font-weight": 700, "font-family": "Noto Sans, sans-serif" }, [panel.title]));
      gridY(ui.svg, x0, x1, y0, y1, 0.1, 0.8, 7);
      panel.series.forEach(function (s) {
        addLine(ui, s[2], s[1], null, panel.xmax, 0.1, 0.8, x0, x1, y0, y1, panel.title + " " + s[0]);
      });
      ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 8, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif" }, ["Layer"]));
    });
    observeDraw(host);
  }

  function chartRandom(host) {
    function qwen(mod) {
      return synth(64, function (L) {
        var base = 0.18 + 0.38 * Math.min(1, L / 5);
        var late = mod === "dv" ? 0.12 * Math.min(1, Math.max(0, L - 10) / 50) : 0.08 * Math.min(1, Math.max(0, L - 25) / 40);
        return Math.min(0.70, base + late + 0.02 * Math.sin(L * 0.22));
      });
    }
    function qrand(mod) {
      return synth(64, function (L) {
        var base = 0.18 + 0.38 * Math.min(1, L / 5);
        var drift = mod === "dv" ? -0.02 * Math.min(1, Math.max(0, L - 10) / 40) : -0.04 * Math.min(1, Math.max(0, L - 25) / 40);
        return Math.max(0.50, Math.min(0.62, base + drift + 0.015 * Math.sin(L * 0.3)));
      });
    }
    var W = 900, H = 320;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.soft + '"></i>Qwen</span>' +
      '<span><i style="background:' + C.rand + '"></i>Qwen Random</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    [{ title: "d", series: [["Qwen", C.soft, qwen("d")], ["Random", C.rand, qrand("d")]] },
     { title: "d+v", series: [["Qwen", C.soft, qwen("dv")], ["Random", C.rand, qrand("dv")]] }
    ].forEach(function (panel, pi) {
      var x0 = 48 + pi * 450, x1 = x0 + 400, y0 = 28, y1 = H - 40;
      ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: 16, "text-anchor": "middle", fill: C.ink, "font-size": 13,
        "font-weight": 700, "font-family": "Noto Sans, sans-serif" }, [panel.title]));
      gridY(ui.svg, x0, x1, y0, y1, 0.2, 0.7, 5);
      panel.series.forEach(function (s) {
        addLine(ui, s[2], s[1], s[0] === "Random" ? "5 4" : null, 64, 0.2, 0.7, x0, x1, y0, y1, panel.title + " " + s[0]);
      });
      ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 8, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif" }, ["Layer"]));
    });
    observeDraw(host);
  }

  function chartBox(host) {
    // approx quartiles from figure: d, v, d+v
    var boxes = [
      { name: "d", color: C.d, q1: 0.03, med: 0.14, q3: 0.17, lo: 0.00, hi: 0.29, outs: [0.40, 0.43, 0.46, 0.49, 0.51] },
      { name: "v", color: C.soft, q1: 0.09, med: 0.15, q3: 0.17, lo: 0.04, hi: 0.20, outs: [0.36, 0.38, 0.40, 0.42, 0.44] },
      { name: "d+v", color: C.gold, q1: 0.06, med: 0.14, q3: 0.18, lo: 0.02, hi: 0.34, outs: [0.38, 0.40, 0.42, 0.45] }
    ];
    var W = 640, H = 320, x0 = 56, x1 = W - 24, y0 = 24, y1 = H - 48;
    var ui = shell(host, W, H);
    gridY(ui.svg, x0, x1, y0, y1, 0, 0.55, 5);
    var gW = (x1 - x0) / boxes.length;
    boxes.forEach(function (b, i) {
      var cx = x0 + gW * (i + 0.5), bw = 46;
      var y = function (v) { return y1 - (v / 0.55) * (y1 - y0); };
      var g = el("g", { class: "box-anim", opacity: 0 });
      g.appendChild(el("line", { x1: cx, x2: cx, y1: y(b.lo), y2: y(b.hi), stroke: b.color, "stroke-width": 1.6 }));
      g.appendChild(el("line", { x1: cx - 10, x2: cx + 10, y1: y(b.lo), y2: y(b.lo), stroke: b.color, "stroke-width": 1.6 }));
      g.appendChild(el("line", { x1: cx - 10, x2: cx + 10, y1: y(b.hi), y2: y(b.hi), stroke: b.color, "stroke-width": 1.6 }));
      g.appendChild(el("rect", { x: cx - bw / 2, y: y(b.q3), width: bw, height: Math.max(2, y(b.q1) - y(b.q3)),
        fill: b.color, opacity: 0.35, stroke: b.color, "stroke-width": 1.5, rx: 3 }));
      g.appendChild(el("line", { x1: cx - bw / 2, x2: cx + bw / 2, y1: y(b.med), y2: y(b.med), stroke: C.ink, "stroke-width": 2.2 }));
      b.outs.forEach(function (o) {
        g.appendChild(el("circle", { cx: cx, cy: y(o), r: 3.2, fill: "none", stroke: b.color, "stroke-width": 1.4 }));
      });
      g.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>Modality " + b.name + "</b><br>median " + b.med.toFixed(2) + "<br>IQR " + b.q1.toFixed(2) + "-" + b.q3.toFixed(2), ev.clientX, ev.clientY);
      });
      g.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(g);
      ui.svg.appendChild(el("text", { x: cx, y: H - 18, "text-anchor": "middle", fill: C.ink, "font-size": 13,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [b.name]));
    });
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 2, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans, sans-serif" }, ["Modality"]));
    observeDraw(host);
  }

  function chartMotivation(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "pu-mot-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);

    function step(html, delay) {
      var n = document.createElement("div");
      n.className = "pu-step";
      n.style.setProperty("--d", delay + "ms");
      n.innerHTML = html;
      return n;
    }

    function waveSvg() {
      // synthetic overlapping class-A / class-B traces
      function path(amp, phase, color, cls) {
        var d = "";
        for (var i = 0; i <= 60; i++) {
          var x = 8 + (i / 60) * 264;
          var t = i / 60;
          var y = 34 - amp * Math.sin((t * 6.2 + phase) * Math.PI) * Math.exp(-Math.pow((t - 0.45) / 0.55, 2));
          d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
        }
        return '<path class="pu-wave ' + cls + '" d="' + d + '" fill="none" stroke="' + color +
          '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path>';
      }
      return (
        '<div class="pu-wave-wrap" aria-hidden="true">' +
          '<svg viewBox="0 0 280 68" role="img">' +
            '<rect x="0" y="0" width="280" height="68" fill="#fbf8f9"></rect>' +
            '<g stroke="rgba(123,30,43,0.08)" stroke-width="1">' +
              '<line x1="8" y1="17" x2="272" y2="17"></line>' +
              '<line x1="8" y1="34" x2="272" y2="34"></line>' +
              '<line x1="8" y1="51" x2="272" y2="51"></line>' +
            "</g>" +
            path(16, 0.1, "#a34a56", "a") +
            path(13, 0.85, "#2c5282", "b") +
            '<text x="140" y="64" text-anchor="middle" fill="#64748b" font-size="8" font-family="Noto Sans,sans-serif">Time Series Signal</text>' +
          "</svg>" +
        "</div>"
      );
    }

    var root = document.createElement("div");
    root.className = "pu-mot";
    frame.appendChild(root);

    root.appendChild(step(
      '<div class="pu-mot-task">' +
        "<p>Classify this Time Series as <b>A</b> or <b>B</b></p>" +
        "<code>Time Series 1: 0.12, 0.15, 0.14, 0.18, …</code>" +
        waveSvg() +
      "</div>",
      0
    ));

    var cols = document.createElement("div");
    cols.className = "pu-mot-cols pu-step";
    cols.style.setProperty("--d", "140ms");
    root.appendChild(cols);

    var left = document.createElement("div");
    left.className = "pu-mot-col";
    left.innerHTML = '<div class="pu-mot-head">Prompting</div>';
    left.appendChild(step('<div class="pu-arrow"><i class="fas fa-arrow-down"></i></div>', 220));
    left.appendChild(step(
      '<div class="pu-llm">' +
        "<strong>LLM</strong>" +
        '<span class="pu-chip">Prompting Interface</span>' +
      "</div>",
      300
    ));
    left.appendChild(step('<div class="pu-arrow"><i class="fas fa-arrow-down"></i></div>', 380));
    left.appendChild(step(
      '<div class="pu-out is-bad">' +
        '<div class="pu-choice is-bad"><span class="pu-mark"><i class="fas fa-times"></i></span>It is B</div>' +
        '<p class="pu-quality">Low Quality Results</p>' +
      "</div>",
      480
    ));

    var split = document.createElement("div");
    split.className = "pu-mot-split";
    split.setAttribute("aria-hidden", "true");

    var right = document.createElement("div");
    right.className = "pu-mot-col is-probe";
    right.innerHTML = '<div class="pu-mot-head">Linear Probing</div>';
    right.appendChild(step('<div class="pu-arrow"><i class="fas fa-arrow-down"></i></div>', 240));
    right.appendChild(step(
      '<div class="pu-llm">' +
        "<strong>LLM</strong>" +
        '<div class="pu-reps">' +
          '<span class="pu-h">h₁</span>' +
          '<span class="pu-h">h₂</span>' +
          '<span class="pu-h">h₃</span>' +
        "</div>" +
        '<span class="pu-chip">Linear Probe</span>' +
      "</div>",
      320
    ));
    right.appendChild(step('<div class="pu-arrow"><i class="fas fa-arrow-down"></i></div>', 400));
    right.appendChild(step(
      '<div class="pu-out is-good">' +
        '<div class="pu-choice is-good"><span class="pu-mark"><i class="fas fa-check"></i></span>It is A</div>' +
        '<p class="pu-quality">High Quality Results</p>' +
      "</div>",
      520
    ));

    cols.appendChild(left);
    cols.appendChild(split);
    cols.appendChild(right);

    root.appendChild(step('<p class="pu-same">Same LLM</p>', 580));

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
    results: chartResults,
    layerwise: chartLayerwise,
    random: chartRandom,
    box: chartBox,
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
