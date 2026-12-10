/*! RIGEO animated charts */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b", grid: "rgba(123,30,43,0.12)",
    ours: "#7b1e2b", soft: "#a34a56", track: "rgba(123,30,43,0.08)"
  };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FONT = "Noto Sans, sans-serif";

  var LOADS = [200, 300, 400, 500, 600];
  var ALGOS = [
    { key: "GEO", color: "#b8c2cf" },
    { key: "GWO", color: "#8696a9" },
    { key: "WCLA+GA", color: "#3d6a94" },
    { key: "ETFC", color: "#1f3f63" },
    { key: "RIGEO", color: C.ours, ours: true }
  ];

  // Values read from Fig. 4 of the paper (bar heights).
  var METRICS = {
    energy: {
      label: "Energy consumption", unit: "J", max: 120, ticks: 6, dec: 0,
      data: {
        "GEO":     [32, 45, 80, 88, 120],
        "GWO":     [30, 43, 78, 85, 115],
        "WCLA+GA": [28, 40, 70, 78, 105],
        "ETFC":    [29, 42, 72, 80, 110],
        "RIGEO":   [25, 35, 60, 65, 85]
      },
      note: [["RIGEO at 600 tasks: ", "85 J"], ["vs GEO: ", "−29%"], ["vs GWO: ", "−26%"]]
    },
    violation: {
      label: "Deadline violation time", unit: "s", max: 120, ticks: 6, dec: 0,
      data: {
        "GEO":     [0, 0, 0, 5, 19],
        "GWO":     [0, 0, 0, 10, 5],
        "WCLA+GA": [0, 2, 4, 109, 52],
        "ETFC":    [0, 3, 5, 107, 49],
        "RIGEO":   [0, 0, 4, 92, 42]
      },
      note: [["RIGEO at 600 tasks: ", "42 s"], ["vs WCLA+GA: ", "−19%"], ["vs ETFC: ", "−14%"]]
    },
    response: {
      label: "Response time", unit: "s", max: 18, ticks: 6, dec: 1,
      data: {
        "GEO":     [4.1, 5.0, 7.6, 14.5, 17.2],
        "GWO":     [2.7, 3.8, 4.0, 13.2, 12.2],
        "WCLA+GA": [2.1, 5.3, 5.4, 10.2, 10.9],
        "ETFC":    [0.6, 5.2, 7.0, 6.9, 7.7],
        "RIGEO":   [0.1, 1.0, 1.6, 1.7, 2.4]
      },
      note: [["RIGEO at 600 tasks: ", "2.4 s"], ["vs GEO: ", "−86%"], ["vs GWO: ", "−80%"]]
    }
  };

  var GAINS = [
    { metric: "Energy consumption", vs: "GEO", pct: 29 },
    { metric: "Energy consumption", vs: "GWO", pct: 26 },
    { metric: "Response time", vs: "GEO", pct: 86 },
    { metric: "Response time", vs: "GWO", pct: 80 },
    { metric: "Deadline violation", vs: "WCLA+GA", pct: 19 },
    { metric: "Deadline violation", vs: "ETFC", pct: 14 }
  ];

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
  function text(x, y, s, o) {
    o = o || {};
    return el("text", {
      x: x, y: y, "text-anchor": o.anchor || "middle", fill: o.fill || C.muted,
      "font-size": o.size || 11, "font-weight": o.weight || 400, "font-family": FONT,
      class: o.cls, opacity: o.opacity, transform: o.transform
    }, [s]);
  }
  function tip(host) {
    var t = host.querySelector(".chart-tip");
    if (!t) { t = document.createElement("div"); t.className = "chart-tip"; host.appendChild(t); }
    return {
      show: function (html, x, y) {
        t.innerHTML = html; t.classList.add("is-on");
        var r = host.getBoundingClientRect();
        t.style.left = Math.min(r.width - 180, Math.max(8, x - r.left + 12)) + "px";
        t.style.top = Math.max(8, y - r.top - 52) + "px";
      },
      hide: function () { t.classList.remove("is-on"); }
    };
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
    setTimeout(function () {
      var r = host.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 40) once();
    }, 120);
  }
  function grow(host, immediate) {
    function run() {
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var y = +b.getAttribute("data-y"), h = +b.getAttribute("data-h");
        var x = +b.getAttribute("x");
        b.setAttribute("y", y); b.setAttribute("height", Math.max(0.01, h));
        b.style.transformOrigin = x + "px " + (y + h) + "px";
        b.style.transform = "scaleY(0)";
        b.style.transition = "transform 0.8s cubic-bezier(0.22,1,0.36,1), opacity 0.25s ease";
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, reduce ? 0 : 20 + i * 14);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 420 + i * 40);
      });
    }
    if (immediate) requestAnimationFrame(run); else watch(host, run);
  }

  /* Fig. 4: grouped bars, metric tabs, legend toggles */
  function chartResults(host) {
    var mount = host.querySelector("[data-chart-mount]");
    var noteEl = host.querySelector(".cliffnote");
    var legendEl = host.querySelector(".chart-legend");
    if (!mount) return;
    var hidden = {};
    var current = "energy";

    if (legendEl) {
      legendEl.innerHTML = "";
      ALGOS.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "legend-toggle" + (a.ours ? " is-ours" : "");
        b.setAttribute("aria-pressed", "true");
        b.innerHTML = '<i style="background:' + a.color + '"></i>' + a.key;
        b.addEventListener("click", function () {
          hidden[a.key] = !hidden[a.key];
          b.setAttribute("aria-pressed", hidden[a.key] ? "false" : "true");
          paint(current, true);
        });
        legendEl.appendChild(b);
      });
    }

    function paint(key, immediate) {
      current = key;
      var m = METRICS[key];
      if (noteEl) {
        noteEl.innerHTML = m.note.map(function (n) {
          return "<span>" + n[0] + "<b>" + n[1] + "</b></span>";
        }).join("");
      }
      var W = 900, H = 360, x0 = 64, x1 = W - 20, y0 = 20, y1 = H - 58;
      mount.innerHTML = "";
      var wrap = document.createElement("div"); wrap.className = "chart-frame";
      var svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "chart-svg", role: "img",
        "aria-label": m.label + " by number of tasks" });
      wrap.appendChild(svg); mount.appendChild(wrap);
      var tp = tip(mount);

      for (var i = 0; i <= m.ticks; i++) {
        var v = m.max * i / m.ticks;
        var y = y1 - (v / m.max) * (y1 - y0);
        svg.appendChild(el("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: C.grid,
          "stroke-dasharray": i ? "3 4" : null, "stroke-width": 1 }));
        svg.appendChild(text(x0 - 8, y + 4, String(+v.toFixed(m.dec)), { anchor: "end" }));
      }
      svg.appendChild(text(18, (y0 + y1) / 2, m.label + " (" + m.unit + ")", {
        size: 12, weight: 600, fill: C.ink, transform: "rotate(-90 18 " + (y0 + y1) / 2 + ")" }));
      svg.appendChild(text((x0 + x1) / 2, H - 12, "Number of tasks", { size: 12, weight: 600, fill: C.ink }));

      var shown = ALGOS.filter(function (a) { return !hidden[a.key]; });
      var gW = (x1 - x0) / LOADS.length;
      var inner = gW * 0.78;
      var barW = shown.length ? inner / shown.length : 0;

      LOADS.forEach(function (load, li) {
        var gx = x0 + gW * li + (gW - inner) / 2;
        var band = el("rect", { x: x0 + gW * li + 2, y: y0, width: gW - 4, height: y1 - y0,
          fill: "transparent", class: "load-band" });
        svg.appendChild(band);
        svg.appendChild(text(x0 + gW * (li + 0.5), y1 + 20, String(load), { size: 12, weight: 600, fill: C.ink }));

        shown.forEach(function (a, ai) {
          var val = m.data[a.key][li];
          var h = (val / m.max) * (y1 - y0);
          var x = gx + ai * barW + 1;
          var bw = Math.max(2, barW - 2);
          var b = el("rect", { class: "grow-bar" + (a.ours ? " is-ours" : ""), x: x, y: y1, width: bw,
            height: 0, fill: a.color, rx: 2, "data-y": y1 - h, "data-h": h });
          b.addEventListener("mousemove", function (ev) {
            var ours = m.data.RIGEO[li];
            var extra = "";
            if (!a.ours && val > 0) {
              var d = Math.round((1 - ours / val) * 100);
              extra = "<br>RIGEO: " + (d >= 0 ? "−" + d : "+" + (-d)) + "%";
            }
            tp.show("<b>" + a.key + "</b> · " + load + " tasks<br>" + m.label + ": " +
              val.toFixed(m.dec) + " " + m.unit + extra, ev.clientX, ev.clientY);
          });
          b.addEventListener("mouseleave", tp.hide);
          svg.appendChild(b);
          if (a.ours) {
            svg.appendChild(text(x + bw / 2, y1 - h - 6, val.toFixed(m.dec), {
              cls: "bar-label", size: 10, weight: 700, fill: C.ours, opacity: 0 }));
          }
        });
      });
      grow(mount, immediate);
    }

    paint("energy", false);
    host.querySelectorAll(".dataset-tabs button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        host.querySelectorAll(".dataset-tabs button").forEach(function (b) {
          b.setAttribute("aria-selected", "false");
        });
        btn.setAttribute("aria-selected", "true");
        paint(btn.dataset.metric, true);
      });
    });
  }

  /* Table IV: horizontal gain bars at 600 tasks */
  function chartGains(host) {
    var W = 760, rowH = 40, top = 14, H = top + GAINS.length * rowH + 30;
    var x0 = 250, x1 = W - 60;
    host.innerHTML = "";
    var wrap = document.createElement("div"); wrap.className = "chart-frame";
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "chart-svg", role: "img",
      "aria-label": host.getAttribute("aria-label") || "RIGEO improvements" });
    wrap.appendChild(svg); host.appendChild(wrap);
    var tp = tip(host);

    [0, 25, 50, 75, 100].forEach(function (v) {
      var x = x0 + (v / 100) * (x1 - x0);
      svg.appendChild(el("line", { x1: x, x2: x, y1: top - 4, y2: H - 26, stroke: C.grid,
        "stroke-dasharray": v ? "3 4" : null }));
      svg.appendChild(text(x, H - 10, v + "%", { size: 10 }));
    });

    var bars = [];
    GAINS.forEach(function (g, i) {
      var y = top + i * rowH;
      var w = (g.pct / 100) * (x1 - x0);
      svg.appendChild(text(x0 - 12, y + 16, g.metric, { anchor: "end", size: 12, weight: 600, fill: C.ink }));
      svg.appendChild(text(x0 - 12, y + 30, "vs " + g.vs, { anchor: "end", size: 10.5 }));
      svg.appendChild(el("rect", { x: x0, y: y + 6, width: x1 - x0, height: 24, rx: 6, fill: C.track }));
      var b = el("rect", { x: x0, y: y + 6, width: 0, height: 24, rx: 6,
        fill: i % 2 ? C.soft : C.ours, class: "gain-bar" });
      var lab = text(x0 + 8, y + 22, "0%", { anchor: "start", size: 12, weight: 700, fill: C.ours });
      b.addEventListener("mousemove", function (ev) {
        tp.show("<b>" + g.metric + "</b><br>RIGEO " + g.pct + "% better than " + g.vs + " at 600 tasks",
          ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", tp.hide);
      svg.appendChild(b); svg.appendChild(lab);
      bars.push({ b: b, lab: lab, w: w, pct: g.pct });
    });

    watch(host, function () {
      bars.forEach(function (o, i) {
        var start = null, dur = reduce ? 1 : 900, delay = reduce ? 0 : i * 90;
        setTimeout(function () {
          function step(ts) {
            if (start == null) start = ts;
            var p = Math.min(1, (ts - start) / dur);
            var e = 1 - Math.pow(1 - p, 3);
            o.b.setAttribute("width", o.w * e);
            o.lab.setAttribute("x", x0 + o.w * e + 8);
            o.lab.textContent = Math.round(o.pct * e) + "%";
            if (p < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        }, delay);
      });
    });
  }

  /* Fig. 1: live IoT-Fog-Cloud architecture */
  function chartArch(host) {
    var W = 920, H = 540;
    var A = {
      cloud: "#2c5282", cloudFill: "#eef4f8",
      fog: "#7b1e2b", fogFill: "#f6e9eb",
      iot: "#3f6f52", iotFill: "#eef5f0",
      igeo: "#c9822e", rl: "#3d6a94", sync: "#8a7075"
    };
    host.innerHTML = ""; host.classList.add("anim-chart");
    var wrap = document.createElement("div"); wrap.className = "chart-frame arch-frame";

    var bar = document.createElement("div"); bar.className = "arch-bar";
    bar.innerHTML =
      '<div class="dataset-tabs" role="tablist" aria-label="Task class">' +
        '<button type="button" role="tab" aria-selected="true" data-mode="all">Live scheduling</button>' +
        '<button type="button" role="tab" aria-selected="false" data-mode="short">Short deadline · IGEO</button>' +
        '<button type="button" role="tab" aria-selected="false" data-mode="long">Long deadline · RL</button>' +
      '</div>' +
      '<button type="button" class="arch-pause" aria-pressed="false"><i class="fas fa-pause"></i> <span>Pause</span></button>';
    wrap.appendChild(bar);

    var stats = document.createElement("div"); stats.className = "arch-stats";
    stats.innerHTML =
      '<span><i style="background:' + A.igeo + '"></i>IGEO tasks <b data-k="igeo">0</b></span>' +
      '<span><i style="background:' + A.rl + '"></i>RL tasks <b data-k="rl">0</b></span>' +
      '<span><i style="background:' + A.sync + '"></i>Cloud sync <b data-k="sync">0</b></span>';
    wrap.appendChild(stats);

    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "chart-svg arch-svg", role: "img",
      "aria-label": host.getAttribute("aria-label") || "IoT-Fog-Cloud architecture" });
    wrap.appendChild(svg); host.appendChild(wrap);
    var tp = tip(host);

    function hover(node, html) {
      node.addEventListener("mousemove", function (ev) { tp.show(html, ev.clientX, ev.clientY); });
      node.addEventListener("mouseleave", tp.hide);
    }
    function layer(x, y, w, h, fill, stroke, title, cls) {
      var g = el("g", { class: "arch-layer " + cls });
      g.appendChild(el("rect", { x: x, y: y, width: w, height: h, rx: 18, fill: fill,
        stroke: stroke, "stroke-width": 1.4, "stroke-opacity": 0.45 }));
      g.appendChild(text(x + w / 2, y + 26, title, { size: 15, weight: 800, fill: stroke }));
      return g;
    }

    /* links between layers */
    var links = el("g", { class: "arch-links" });
    links.appendChild(el("line", { x1: 460, y1: 136, x2: 460, y2: 172, stroke: "#7b5aa6",
      "stroke-width": 3, class: "arch-flow", "stroke-linecap": "round" }));
    links.appendChild(el("line", { x1: 460, y1: 330, x2: 460, y2: 366, stroke: "#7b5aa6",
      "stroke-width": 3, class: "arch-flow", "stroke-linecap": "round" }));
    [[460, 136, -1], [460, 172, 1], [460, 330, -1], [460, 366, 1]].forEach(function (a) {
      var x = a[0], y = a[1], d = a[2];
      links.appendChild(el("polygon", { fill: "#7b5aa6",
        points: (x - 6) + "," + (y - d * 8) + " " + x + "," + y + " " + (x + 6) + "," + (y - d * 8) }));
    });

    /* cloud */
    var cloud = layer(250, 14, 420, 122, A.cloudFill, A.cloud, "Cloud Data Center", "is-cloud");
    [330, 460, 590].forEach(function (cx) {
      for (var k = 0; k < 3; k++) {
        var yy = 52 + k * 20;
        cloud.appendChild(el("rect", { x: cx - 34, y: yy, width: 68, height: 16, rx: 4,
          fill: "#d7e4f0", stroke: A.cloud, "stroke-width": 1.4 }));
        cloud.appendChild(el("line", { x1: cx - 26, x2: cx + 6, y1: yy + 8, y2: yy + 8,
          stroke: A.cloud, "stroke-width": 1.6, "stroke-linecap": "round" }));
        cloud.appendChild(el("circle", { cx: cx + 22, cy: yy + 8, r: 3, fill: "none",
          stroke: A.cloud, "stroke-width": 1.4 }));
      }
      cloud.appendChild(el("line", { x1: cx, x2: cx, y1: 112, y2: 120, stroke: A.cloud, "stroke-width": 1.4 }));
      cloud.appendChild(el("line", { x1: cx - 24, x2: cx + 24, y1: 122, y2: 122, stroke: A.cloud, "stroke-width": 1.4 }));
      cloud.appendChild(el("circle", { cx: cx, cy: 122, r: 3, fill: "#fff", stroke: A.cloud, "stroke-width": 1.4 }));
    });
    hover(cloud, "<b>Cloud Data Center</b><br>Large-scale compute and storage. Farther from devices, higher latency.");

    /* fog */
    var fog = layer(110, 172, 700, 158, A.fogFill, A.fog, "Fog Layer", "is-fog");
    var traffic = [34, 78, 45, 86, 22];
    var sorted = traffic.slice().sort(function (a, b) { return a - b; });
    var median = sorted[2];
    var nodes = [];
    var fogX = [210, 335, 460, 585, 710];
    fogX.forEach(function (cx, i) {
      var high = traffic[i] > median;
      var g = el("g", { class: "fog-node " + (high ? "is-high" : "is-low") });
      g.appendChild(el("rect", { class: "fog-halo", x: cx - 46, y: 206, width: 92, height: 114, rx: 12,
        fill: high ? A.rl : A.igeo, opacity: 0 }));
      var shades = ["#8f6fc0", "#4f4a7a", "#8f6fc0", "#4f4a7a"];
      for (var k = 0; k < 4; k++) {
        var yy = 212 + k * 17;
        g.appendChild(el("rect", { x: cx - 34, y: yy, width: 68, height: 14, rx: 7, fill: shades[k] }));
        g.appendChild(el("line", { x1: cx - 24, x2: cx + 10, y1: yy + 7, y2: yy + 7,
          stroke: "#e8e2f5", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.85 }));
        g.appendChild(el("circle", { cx: cx + 22, cy: yy + 7, r: 2.6, fill: "#f26d6d", class: "fog-led" }));
      }
      g.appendChild(el("rect", { x: cx - 34, y: 288, width: 68, height: 7, rx: 3.5, fill: "rgba(26,15,18,0.08)" }));
      var meter = el("rect", { x: cx - 34, y: 288, width: 68 * traffic[i] / 100, height: 7, rx: 3.5,
        fill: high ? A.rl : A.igeo });
      g.appendChild(meter);
      g.appendChild(text(cx, 312, (high ? "High" : "Low") + " traffic · " + traffic[i], {
        size: 10.5, weight: 700, fill: high ? A.rl : A.igeo }));
      hover(g, "<b>Fog node f<sub>" + (i + 1) + "</sub></b><br>Mean traffic " + traffic[i] +
        " / 100 (median " + median + ")<br>" + (high
          ? "High-traffic: long-deadline tasks via RL"
          : "Low-traffic: short-deadline tasks via IGEO"));
      fog.appendChild(g);
      nodes.push({ g: g, x: cx, high: high, halo: g.querySelector(".fog-halo"), meter: meter, load: traffic[i] });
    });
    var ctrl = el("g", { class: "fog-ctrl" });
    ctrl.appendChild(el("rect", { x: 126, y: 184, width: 104, height: 24, rx: 12, fill: "#fff",
      stroke: A.fog, "stroke-width": 1.2 }));
    ctrl.appendChild(text(178, 200, "Controller", { size: 11, weight: 700, fill: A.fog }));
    hover(ctrl, "<b>Fog controller</b><br>Splits nodes at median traffic and tasks at the 25th-percentile deadline.");
    fog.appendChild(ctrl);

    /* IoT devices */
    var iot = layer(14, 366, 892, 162, A.iotFill, A.iot, "IoT Layer", "is-iot");
    var devX = [86, 210, 334, 460, 586, 710, 834];
    var devY = 446;
    var dk = "#2f3440", scr = "#6fb3f2", scr2 = "#9fd0f7";
    var draw = [
      function (g, x, y) { /* tablet */
        g.appendChild(el("rect", { x: x - 20, y: y - 30, width: 40, height: 60, rx: 5, fill: dk }));
        g.appendChild(el("rect", { x: x - 16, y: y - 25, width: 32, height: 46, rx: 2, fill: scr }));
        g.appendChild(el("circle", { cx: x, cy: y + 25, r: 2, fill: "#9aa3b2" }));
      },
      function (g, x, y) { /* laptop */
        g.appendChild(el("rect", { x: x - 28, y: y - 26, width: 56, height: 38, rx: 4, fill: dk }));
        g.appendChild(el("rect", { x: x - 24, y: y - 22, width: 48, height: 30, rx: 2, fill: scr }));
        g.appendChild(el("path", { d: "M" + (x - 36) + "," + (y + 14) + " L" + (x + 36) + "," + (y + 14) +
          " L" + (x + 30) + "," + (y + 22) + " L" + (x - 30) + "," + (y + 22) + " Z", fill: "#9aa3b2" }));
      },
      function (g, x, y) { /* gateway / switch */
        g.appendChild(el("rect", { x: x - 32, y: y - 18, width: 64, height: 36, rx: 6, fill: "#e9edf3", stroke: dk, "stroke-width": 2 }));
        for (var k = 0; k < 4; k++) g.appendChild(el("rect", { x: x - 24 + k * 13, y: y - 12, width: 9, height: 8, rx: 1.5, fill: "#4d6fa8" }));
        for (var j = 0; j < 5; j++) g.appendChild(el("rect", { x: x - 24 + j * 9, y: y + 4, width: 5, height: 7, rx: 1, fill: dk }));
        g.appendChild(el("circle", { cx: x + 22, cy: y + 8, r: 4, fill: "#e05a5a", class: "dev-blink" }));
      },
      function (g, x, y) { /* camera */
        g.appendChild(el("rect", { x: x - 32, y: y - 26, width: 64, height: 10, rx: 3, fill: dk }));
        g.appendChild(el("path", { d: "M" + (x - 26) + "," + (y - 16) + " A26,26 0 0 0 " + (x + 26) + "," + (y - 16) + " Z", fill: "#3fb8d4", stroke: dk, "stroke-width": 2 }));
        g.appendChild(el("circle", { cx: x, cy: y - 2, r: 10, fill: "#f3efe6", stroke: dk, "stroke-width": 2 }));
        g.appendChild(el("circle", { cx: x, cy: y - 2, r: 4.5, fill: dk, class: "dev-lens" }));
      },
      function (g, x, y) { /* phone */
        g.appendChild(el("rect", { x: x - 15, y: y - 30, width: 30, height: 58, rx: 6, fill: dk }));
        g.appendChild(el("rect", { x: x - 12, y: y - 24, width: 24, height: 42, rx: 2, fill: scr2 }));
        g.appendChild(el("circle", { cx: x, cy: y + 23, r: 2, fill: "#9aa3b2" }));
      },
      function (g, x, y) { /* drone */
        g.appendChild(el("line", { x1: x - 30, y1: y - 10, x2: x + 30, y2: y - 10, stroke: dk, "stroke-width": 3 }));
        [-30, 30].forEach(function (dx) {
          g.appendChild(el("ellipse", { cx: x + dx, cy: y - 16, rx: 12, ry: 3, fill: "#7f8896", class: "dev-rotor" }));
          g.appendChild(el("line", { x1: x + dx, y1: y - 16, x2: x + dx, y2: y - 10, stroke: dk, "stroke-width": 2 }));
        });
        g.appendChild(el("ellipse", { cx: x, cy: y - 2, rx: 18, ry: 11, fill: "#5aa6e6", stroke: dk, "stroke-width": 2 }));
        g.appendChild(el("circle", { cx: x, cy: y + 14, r: 4, fill: "#f3efe6", stroke: dk, "stroke-width": 1.6 }));
        g.appendChild(el("path", { d: "M" + (x - 8) + "," + (y - 26) + " Q" + x + "," + (y - 34) + " " + (x + 8) + "," + (y - 26),
          fill: "none", stroke: dk, "stroke-width": 1.8, "stroke-linecap": "round", class: "dev-wifi" }));
      },
      function (g, x, y) { /* tablet 2 */
        g.appendChild(el("rect", { x: x - 24, y: y - 30, width: 48, height: 60, rx: 7, fill: "#2b3a55" }));
        g.appendChild(el("rect", { x: x - 19, y: y - 25, width: 38, height: 44, rx: 3, fill: "#5fd2f0" }));
        g.appendChild(el("line", { x1: x - 8, x2: x + 8, y1: y + 25, y2: y + 25, stroke: "#9aa3b2", "stroke-width": 2, "stroke-linecap": "round" }));
      }
    ];
    var names = ["Health tablet", "Laptop", "IoT gateway", "Smart camera", "Smartphone", "Drone", "Smart tablet"];
    var devices = [];
    devX.forEach(function (x, i) {
      var g = el("g", { class: "iot-dev" });
      g.appendChild(el("rect", { class: "dev-halo", x: x - 46, y: devY - 44, width: 92, height: 92, rx: 14, fill: "#fff", opacity: 0 }));
      draw[i](g, x, devY);
      g.appendChild(text(x, devY + 54, names[i], { size: 10.5, weight: 600, fill: A.iot }));
      hover(g, "<b>" + names[i] + "</b><br>Emits time-sensitive tasks with deadlines.<br>Short: IGEO · Long: RL");
      iot.appendChild(g);
      devices.push({ g: g, x: x, halo: g.querySelector(".dev-halo") });
    });

    svg.appendChild(links);
    svg.appendChild(cloud); svg.appendChild(fog); svg.appendChild(iot);
    var packetsG = el("g", { class: "arch-packets" });
    svg.appendChild(packetsG);

    /* simulation */
    var mode = "all", paused = false, running = false, visible = false;
    var count = { igeo: 0, rl: 0, sync: 0 };
    var packets = [];
    var lastSpawn = 0, lastSync = 0;
    var statEls = {};
    stats.querySelectorAll("b[data-k]").forEach(function (b) { statEls[b.getAttribute("data-k")] = b; });

    function setMode(m) {
      mode = m;
      nodes.forEach(function (n) {
        var dim = (m === "short" && n.high) || (m === "long" && !n.high);
        n.g.classList.toggle("is-dim", dim);
      });
    }
    function flash(halo, peak) {
      halo.setAttribute("opacity", peak);
      halo.style.transition = "none";
      requestAnimationFrame(function () {
        halo.style.transition = "opacity 0.6s ease";
        halo.setAttribute("opacity", 0);
      });
    }
    function spawn() {
      var short = mode === "short" ? true : mode === "long" ? false : Math.random() < 0.45;
      var pool = nodes.filter(function (n) { return n.high === !short; });
      var target = pool[Math.floor(Math.random() * pool.length)];
      var dev = devices[Math.floor(Math.random() * devices.length)];
      flash(dev.halo, 0.9);
      var c = el("circle", { r: short ? 6 : 7, fill: short ? A.igeo : A.rl, stroke: "#fff", "stroke-width": 2 });
      packetsG.appendChild(c);
      packets.push({ el: c, t: 0, speed: short ? 1 / 900 : 1 / 1500,
        p0: [dev.x, devY - 40], p1: [(dev.x + target.x) / 2, 350], p2: [target.x, 300],
        target: target, kind: short ? "igeo" : "rl" });
    }
    function spawnSync() {
      var from = nodes[Math.floor(Math.random() * nodes.length)];
      var c = el("circle", { r: 4.5, fill: A.sync, stroke: "#fff", "stroke-width": 1.5, opacity: 0.9 });
      packetsG.appendChild(c);
      packets.push({ el: c, t: 0, speed: 1 / 1400,
        p0: [from.x, 208], p1: [(from.x + 460) / 2, 150], p2: [460 + (Math.random() * 160 - 80), 120],
        target: null, kind: "sync" });
    }
    function q(p, t) {
      var u = 1 - t;
      return [u * u * p.p0[0] + 2 * u * t * p.p1[0] + t * t * p.p2[0],
              u * u * p.p0[1] + 2 * u * t * p.p1[1] + t * t * p.p2[1]];
    }
    var last = 0;
    function frame(ts) {
      if (!running) return;
      var dt = last ? Math.min(60, ts - last) : 16; last = ts;
      if (!paused && visible) {
        if (ts - lastSpawn > 520) { spawn(); lastSpawn = ts; }
        if (ts - lastSync > 2600) { spawnSync(); lastSync = ts; }
        for (var i = packets.length - 1; i >= 0; i--) {
          var p = packets[i];
          p.t += dt * p.speed;
          if (p.t >= 1) {
            p.el.remove(); packets.splice(i, 1);
            count[p.kind]++; statEls[p.kind].textContent = count[p.kind];
            if (p.target) flash(p.target.halo, 0.28);
            continue;
          }
          var pt = q(p, p.t);
          p.el.setAttribute("cx", pt[0].toFixed(1)); p.el.setAttribute("cy", pt[1].toFixed(1));
        }
      }
      requestAnimationFrame(frame);
    }
    function start() {
      if (running) return; running = true; last = 0;
      requestAnimationFrame(frame);
    }

    bar.querySelectorAll(".dataset-tabs button").forEach(function (b) {
      b.addEventListener("click", function () {
        bar.querySelectorAll(".dataset-tabs button").forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        b.setAttribute("aria-selected", "true");
        setMode(b.dataset.mode);
      });
    });
    var pauseBtn = bar.querySelector(".arch-pause");
    function setPaused(v) {
      paused = v;
      pauseBtn.setAttribute("aria-pressed", v ? "true" : "false");
      pauseBtn.innerHTML = v ? '<i class="fas fa-play"></i> <span>Play</span>' : '<i class="fas fa-pause"></i> <span>Pause</span>';
      host.classList.toggle("is-paused", v);
    }
    pauseBtn.addEventListener("click", function () { setPaused(!paused); });

    if (reduce) { setPaused(true); }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible = e.isIntersecting; if (visible) start(); });
    }, { threshold: 0.15 });
    io.observe(host);
    host.classList.add("is-in");
  }

  function init() {
    document.querySelectorAll("[data-chart=arch]").forEach(chartArch);
    document.querySelectorAll("[data-chart=results]").forEach(chartResults);
    document.querySelectorAll("[data-chart=gains]").forEach(chartGains);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
