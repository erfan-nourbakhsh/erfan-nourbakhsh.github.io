/*! CogAdapt animated charts */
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
        "font-family": "Noto Sans, sans-serif" }, [fmt ? fmt(v) : v.toFixed(2)]));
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
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, reduce ? 0 : 20 + i * 30);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 260 + i * 18);
      });
    });
  }

  var MAIN = {
    loso: {
      note: [["CLARE best F1: ", "0.63", ""], ["CL-Drive best F1: ", "0.77", ""], ["Gain vs LightCNN: ", "+16 pts", ""]],
      panels: [
        { title: "CLARE LOSO F1", rows: [
          ["ECG-LightCNN", 0.514], ["Transformer", 0.496], ["HRV-RF", 0.444],
          ["CogAdapt-A", 0.527], ["CogAdapt-B", 0.557], ["CogAdapt-C", 0.626]
        ]},
        { title: "CL-Drive LOSO F1", rows: [
          ["ECG-LightCNN", 0.607], ["Transformer", 0.541], ["HRV-RF", 0.533],
          ["CogAdapt-A", 0.578], ["CogAdapt-B", 0.704], ["CogAdapt-C", 0.768]
        ]}
      ]
    },
    kfold: {
      note: [["CLARE best F1: ", "0.79", ""], ["CL-Drive best F1: ", "0.86", ""], ["CogAdapt-C leads both", "", ""]],
      panels: [
        { title: "CLARE K-Fold F1", rows: [
          ["ECG-LightCNN", 0.726], ["Transformer", 0.643], ["HRV-RF", 0.688],
          ["CogAdapt-A", 0.717], ["CogAdapt-B", 0.736], ["CogAdapt-C", 0.785]
        ]},
        { title: "CL-Drive K-Fold F1", rows: [
          ["ECG-LightCNN", 0.808], ["Transformer", 0.680], ["HRV-RF", 0.758],
          ["CogAdapt-A", 0.821], ["CogAdapt-B", 0.831], ["CogAdapt-C", 0.860]
        ]}
      ]
    }
  };

  function paintMain(host, key, animate) {
    var pack = MAIN[key];
    var noteEl = host.querySelector(".cliffnote");
    if (noteEl) {
      noteEl.innerHTML = pack.note.map(function (n) {
        return "<span>" + n[0] + (n[1] ? "<b" + (n[2] ? ' class="' + n[2] + '"' : "") + ">" + n[1] + "</b>" : "") + "</span>";
      }).join("");
    }
    var mount = host.querySelector("[data-chart-mount]") || host.querySelector("[data-chart=main]");
    var W = 900, H = 320;
    var ui = shell(mount, W, H);
    pack.panels.forEach(function (panel, pi) {
      var x0 = 52 + pi * 450, x1 = x0 + 400, y0 = 28, y1 = H - 70;
      ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: 16, "text-anchor": "middle", fill: C.ink,
        "font-size": 13, "font-weight": 700, "font-family": "Noto Sans, sans-serif" }, [panel.title]));
      gridY(ui.svg, x0, x1, y0, y1, 0.4, 0.9, 5);
      var gW = (x1 - x0) / panel.rows.length;
      var best = Math.max.apply(null, panel.rows.map(function (r) { return r[1]; }));
      panel.rows.forEach(function (r, i) {
        var cx = x0 + gW * (i + 0.5), barW = gW * 0.55;
        var y = y1 - ((r[1] - 0.4) / 0.5) * (y1 - y0);
        var ours = r[0].indexOf("CogAdapt") === 0;
        var col = r[0] === "CogAdapt-C" ? C.ours : ours ? C.soft : C.gray;
        var b = el("rect", { class: "grow-bar", x: cx - barW / 2, y: y1, width: barW, height: 0,
          fill: col, rx: 3, "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + r[0] + "</b><br>F1: " + r[1].toFixed(3), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        ui.svg.appendChild(el("text", { class: "bar-label", x: cx, y: y - 6, "text-anchor": "middle",
          fill: r[1] === best ? C.ours : C.muted, "font-size": 10, "font-weight": r[1] === best ? 700 : 400,
          "font-family": "Noto Sans, sans-serif", opacity: 0 }, [r[1].toFixed(2)]));
        ui.svg.appendChild(el("text", { x: cx, y: H - 42, "text-anchor": "middle", fill: C.muted, "font-size": 9,
          "font-family": "Noto Sans, sans-serif",
          transform: "rotate(-32 " + cx + " " + (H - 42) + ")" }, [r[0].replace("CogAdapt-", "CA-")]));
      });
    });
    if (animate) {
      mount.classList.remove("is-in");
      void mount.offsetWidth;
    }
    observeGrow(mount);
  }

  function chartMain(host) {
    // host is the cliff container with tabs + mount
    if (!host.querySelector("[data-chart-mount]")) return;
    paintMain(host, "loso", false);
    host.querySelectorAll(".dataset-tabs button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        host.querySelectorAll(".dataset-tabs button").forEach(function (b) {
          b.setAttribute("aria-selected", "false");
        });
        btn.setAttribute("aria-selected", "true");
        paintMain(host, btn.dataset.ds, true);
      });
    });
  }

  function chartAblation(host) {
    var rows = [
      ["Zero-padding", 0.380, 0.519],
      ["Random adapter", 0.409, 0.516],
      ["Dower transform", 0.407, 0.508],
      ["LeadBridge", 0.527, 0.578]
    ];
    var W = 720, H = 300, x0 = 56, x1 = W - 24, y0 = 36, y1 = H - 56;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.gray + '"></i>CLARE F1</span>' +
      '<span><i style="background:' + C.ours + '"></i>CL-Drive F1</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 0.3, 0.65, 5);
    var gW = (x1 - x0) / rows.length;
    var barW = gW * 0.28;
    rows.forEach(function (r, i) {
      var cx = x0 + gW * (i + 0.5);
      [[r[1], C.gray, "CLARE"], [r[2], C.ours, "CL-Drive"]].forEach(function (pair, bi) {
        var v = pair[0], col = pair[1];
        var y = y1 - ((v - 0.3) / 0.35) * (y1 - y0);
        var x = cx + (bi ? 3 : -barW - 3);
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: barW, height: 0, fill: col, rx: 3,
          "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + r[0] + "</b><br>" + pair[2] + " F1: " + v.toFixed(3), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        ui.svg.appendChild(el("text", { class: "bar-label", x: x + barW / 2, y: y - 5, "text-anchor": "middle",
          fill: C.muted, "font-size": 10, "font-family": "Noto Sans, sans-serif", opacity: 0 }, [v.toFixed(2)]));
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 22, "text-anchor": "middle", fill: C.ink, "font-size": 11,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [r[0].replace(" transform", "").replace(" adapter", "")]));
    });
    observeGrow(host);
  }

  function chartRecon(host) {
    var leads = ["V2", "V3", "V4", "V5", "V6"];
    var dower = [205.69, 290.39, 270.63, 215.06, 161.40];
    var lin = [195.08, 194.52, 164.72, 143.45, 129.66];
    var lb = [175.61, 189.77, 164.02, 140.76, 135.22];
    var W = 820, H = 320, x0 = 56, x1 = W - 24, y0 = 28, y1 = H - 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.gray + '"></i>Dower</span>' +
      '<span><i style="background:' + C.gold + '"></i>Lin. Reg.</span>' +
      '<span><i style="background:' + C.ours + '"></i>LeadBridge</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 100, 300, 4, function (v) { return String(Math.round(v)); });
    var gW = (x1 - x0) / leads.length;
    var barW = gW / 5;
    leads.forEach(function (lead, i) {
      var gx = x0 + gW * i;
      [[dower[i], C.gray, "Dower"], [lin[i], C.gold, "Lin. Reg."], [lb[i], C.ours, "LeadBridge"]].forEach(function (pair, si) {
        var v = pair[0], col = pair[1];
        var x = gx + gW * 0.2 + si * barW;
        var y = y1 - ((v - 100) / 200) * (y1 - y0);
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: Math.max(8, barW - 3), height: 0,
          fill: col, rx: 2, "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + lead + " · " + pair[2] + "</b><br>RMSE: " + v.toFixed(1) + " µV", ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
      });
      ui.svg.appendChild(el("text", { x: gx + gW / 2, y: H - 18, "text-anchor": "middle", fill: C.ink,
        "font-size": 12, "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [lead]));
    });
    ui.svg.appendChild(el("text", { x: 16, y: (y0 + y1) / 2, "text-anchor": "middle", fill: C.ink, "font-size": 11,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif",
      transform: "rotate(-90 16 " + ((y0 + y1) / 2) + ")" }, ["RMSE (µV)"]));
    observeGrow(host);
  }

  /* ---- Fig 1: sensor gap motivation ---- */
  function chartMotivation(host) {
    var W = 920, H = 440;
    var ui = shell(host, W, H);
    var clin = "#5c1620", clinFill = "#f6e9eb";
    var wear = "#2c5282", wearFill = "#eef4f8", wearSoft = "#d7e4f0";
    var bridge = C.ours;
    var leadNames = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];

    function panel(x, y, w, h, fill, stroke) {
      return el("rect", {
        x: x, y: y, width: w, height: h, rx: 16,
        fill: fill, stroke: stroke, "stroke-width": 1.6, class: "mot-panel"
      });
    }
    function label(x, y, text, fill, fs, weight, anchor) {
      return el("text", {
        x: x, y: y, fill: fill || C.ink, "font-size": fs || 13,
        "font-weight": weight || 700, "font-family": "Noto Sans,sans-serif",
        "text-anchor": anchor || "middle"
      }, [text]);
    }
    function ecgPath(x, y, w, amp, noisy, phase) {
      var pts = [], n = 36, i, t, v, p = phase || 0;
      for (i = 0; i <= n; i++) {
        t = i / n;
        v = Math.sin((t + p) * Math.PI * 5) * 0.12;
        var beat = ((i + Math.round(p * 12)) % 14);
        if (beat === 4) v = 1;
        else if (beat === 5) v = -0.4;
        else if (beat === 6) v = 0.22;
        else if (beat === 3) v = 0.18;
        if (noisy) v += Math.sin((t + p) * 42) * 0.14 + ((i % 4) - 1.5) * 0.04;
        pts.push((x + t * w).toFixed(1) + "," + (y - v * amp).toFixed(1));
      }
      return pts.join(" ");
    }
    function downArrow(g, x, y0, y1) {
      g.appendChild(el("line", {
        x1: x, y1: y0, x2: x, y2: y1 - 10,
        stroke: "#7b1e2b", "stroke-width": 5, "stroke-linecap": "round"
      }));
      g.appendChild(el("polygon", {
        points: (x - 9) + "," + (y1 - 12) + " " + x + "," + y1 + " " + (x + 9) + "," + (y1 - 12),
        fill: "#7b1e2b"
      }));
    }

    /* left: monitor with 12 lead signals only */
    var left = el("g", { class: "mot-hit mot-fade", opacity: 0 });
    left.appendChild(panel(16, 16, 360, 408, clinFill, clin));
    left.appendChild(panel(40, 34, 312, 32, "#fff", clin));
    left.appendChild(label(196, 55, "Clinical 12-Lead Data", clin, 14, 800));

    var mx = 78, my = 82, monW = 236, monH = 228;
    left.appendChild(el("rect", {
      x: mx, y: my, width: monW, height: monH, rx: 12,
      fill: "#243038", stroke: clin, "stroke-width": 1.8
    }));
    left.appendChild(el("rect", {
      x: mx + 8, y: my + 8, width: monW - 16, height: monH - 16, rx: 6, fill: "#0b1216"
    }));
    left.appendChild(el("text", {
      x: mx + 16, y: my + 24, fill: "#a34a56", "font-size": 11,
      "font-weight": 800, "font-family": "Noto Sans,sans-serif"
    }, ["12-LEAD ECG"]));
    leadNames.forEach(function (name, i) {
      var y0 = my + 38 + i * 15.2;
      var color = i < 6 ? "#a34a56" : "#3d6a94";
      left.appendChild(el("text", {
        x: mx + 16, y: y0 + 3.5, fill: color, "font-size": 9,
        "font-weight": 700, "font-family": "Noto Sans,sans-serif"
      }, [name]));
      left.appendChild(el("line", {
        x1: mx + 44, y1: y0, x2: mx + monW - 16, y2: y0,
        stroke: color, "stroke-width": 0.8, opacity: 0.28
      }));
      var qx = mx + 90 + (i % 5) * 10;
      left.appendChild(el("polyline", {
        points: [
          (mx + 44) + "," + y0,
          (qx - 5) + "," + y0,
          (qx - 2) + "," + (y0 - 2),
          qx + "," + (y0 + 4.5),
          (qx + 3) + "," + (y0 - 5.5),
          (qx + 6) + "," + (y0 + 2.5),
          (qx + 10) + "," + y0,
          (mx + monW - 16) + "," + y0
        ].join(" "),
        fill: "none", stroke: color, "stroke-width": 1.45,
        "stroke-linecap": "round", "stroke-linejoin": "round"
      }));
    });
    left.appendChild(label(mx + monW / 2, my + monH + 22, "Hospital-Grade ECG Monitor", clin, 12, 600));

    downArrow(left, 196, 332, 348);

    /* classifier card — red heart-pulse icon (Font Awesome) + text */
    left.appendChild(panel(40, 352, 312, 58, "#fff", clin));
    var nx = 78, ny = 381;
    left.appendChild(el("rect", {
      x: nx - 26, y: ny - 20, width: 52, height: 40, rx: 10,
      fill: "#fff5f5", stroke: "#7b1e2b", "stroke-width": 1.3
    }));
    /* FA heart-pulse, viewBox 0 0 512 512 → scale into ~28×28 */
    var heartPulse = el("g", {
      transform: "translate(" + (nx - 14) + "," + (ny - 14) + ") scale(0.055)"
    });
    heartPulse.appendChild(el("path", {
      d: "M228.3 469.1L47.6 300.4c-4.2-3.9-8.2-8.1-11.9-12.4h87c22.6 0 43-13.6 51.7-34.5l10.5-25.2 49.3 109.5c3.8 8.5 12.1 14 21.4 14.1s17.8-5 22-13.3L320 253.7l1.7 3.4c9.5 19 28.9 31 50.1 31H476.3c-3.7 4.3-7.7 8.5-11.9 12.4L283.7 469.1c-7.5 7-17.4 10.9-27.7 10.9s-20.2-3.9-27.7-10.9zM503.7 240h-132c-3 0-5.8-1.7-7.2-4.4l-23.2-46.3c-4.1-8.1-12.4-13.3-21.5-13.3s-17.4 5.1-21.5 13.3l-41.4 82.8L205.9 158.2c-3.9-8.7-12.7-14.3-22.2-14.1s-18.1 5.9-21.8 14.8l-31.8 76.3c-1.2 3-4.2 4.9-7.4 4.9H16c-2.6 0-5 .4-7.3 1.1C3 225.2 0 208.2 0 190.9v-5.8c0-69.9 50.5-129.5 119.4-141C165 36.5 211.4 51.4 244 84l12 12 12-12c32.6-32.6 79-47.5 124.6-39.9C461.5 55.6 512 115.2 512 185.1v5.8c0 16.9-2.8 33.5-8.3 49.1z",
      fill: "#7b1e2b"
    }));
    left.appendChild(heartPulse);
    left.appendChild(el("text", {
      x: 118, y: 376, "text-anchor": "start", fill: clin,
      "font-size": 13, "font-weight": 800, "font-family": "Noto Sans,sans-serif"
    }, ["Cognitive Load Classifier"]));
    left.appendChild(el("text", {
      x: 118, y: 394, "text-anchor": "start", fill: clin,
      "font-size": 12, "font-weight": 600, "font-family": "Noto Sans,sans-serif", opacity: 0.85
    }, ["ECG-FM  ·  clinical backbone"]));
    left.addEventListener("mousemove", function (ev) {
      ui.tip.show("<b>Clinical source</b><br>12-channel hospital ECG · ECG-FM backbone", ev.clientX, ev.clientY);
    });
    left.addEventListener("mouseleave", ui.tip.hide);
    ui.svg.appendChild(left);

    /* right: standalone watch + 3-lead panel */
    var right = el("g", { class: "mot-hit mot-fade", opacity: 0 });
    right.appendChild(panel(544, 16, 360, 408, wearFill, wear));
    right.appendChild(panel(568, 34, 312, 32, "#fff", wear));
    right.appendChild(label(724, 55, "Wearable Noisy 3-Lead Signals", wear, 13, 800));

    /* polished standalone smartwatch */
    var wx = 640, wy = 175;
    right.appendChild(el("rect", {
      x: wx - 14, y: wy - 78, width: 28, height: 36, rx: 8, fill: "#1c1c1c"
    }));
    right.appendChild(el("rect", {
      x: wx - 14, y: wy + 42, width: 28, height: 36, rx: 8, fill: "#1c1c1c"
    }));
    right.appendChild(el("rect", {
      x: wx - 34, y: wy - 40, width: 68, height: 80, rx: 18,
      fill: "#111", stroke: "#6e6e6e", "stroke-width": 2
    }));
    right.appendChild(el("rect", {
      x: wx - 26, y: wy - 30, width: 52, height: 60, rx: 12, fill: "#050505"
    }));
    right.appendChild(el("circle", {
      cx: wx, cy: wy - 18, r: 3, fill: "#2a2a2a"
    }));
    right.appendChild(el("polyline", {
      points: ecgPath(wx - 18, wy + 4, 36, 12, true, 0.05),
      fill: "none", stroke: "#3d6a94", "stroke-width": 1.7, class: "mot-wave"
    }));
    right.appendChild(el("rect", {
      x: wx + 33, y: wy - 8, width: 6, height: 16, rx: 2, fill: "#777"
    }));
    right.appendChild(el("rect", {
      x: wx + 33, y: wy + 14, width: 5, height: 10, rx: 2, fill: "#666"
    }));
    right.appendChild(label(wx, wy + 92, "SmartWatch", wear, 12, 700));

    right.appendChild(el("rect", {
      x: 710, y: 100, width: 170, height: 148, rx: 12, fill: "#fff", stroke: wear, "stroke-width": 1.6
    }));
    right.appendChild(label(795, 124, "Wearable ECG", wear, 12, 700));
    ["I′", "II′", "Vx′"].forEach(function (lab, i) {
      var yy = 152 + i * 28;
      right.appendChild(el("text", {
        x: 724, y: yy + 3, fill: wear, "font-size": 12, "font-weight": 700,
        "font-family": "Noto Sans,sans-serif"
      }, [lab]));
      right.appendChild(el("polyline", {
        points: ecgPath(754, yy, 110, 9, true, 0.12 * i),
        fill: "none", stroke: wear, "stroke-width": 1.55, class: "mot-wave"
      }));
    });

    downArrow(right, 724, 312, 348);

    right.appendChild(panel(568, 352, 312, 58, "#fff", wear));
    var bx = 608, by = 381;
    right.appendChild(el("rect", {
      x: bx - 26, y: by - 20, width: 52, height: 40, rx: 10,
      fill: "#fff5f5", stroke: "#7b1e2b", "stroke-width": 1.3
    }));
    /* FA solid heart */
    var heart = el("g", {
      transform: "translate(" + (bx - 14) + "," + (by - 14) + ") scale(0.055)"
    });
    heart.appendChild(el("path", {
      d: "M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50.5-129.5-119.4-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.6-39.9C50.5 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z",
      fill: "#7b1e2b"
    }));
    right.appendChild(heart);
    right.appendChild(el("text", {
      x: 646, y: 376, "text-anchor": "start", fill: wear,
      "font-size": 13, "font-weight": 800, "font-family": "Noto Sans,sans-serif"
    }, ["Cognitive Load Classifier"]));
    right.appendChild(el("text", {
      x: 646, y: 394, "text-anchor": "start", fill: wear,
      "font-size": 12, "font-weight": 600, "font-family": "Noto Sans,sans-serif", opacity: 0.85
    }, ["Target task  ·  wearable"]));
    right.addEventListener("mousemove", function (ev) {
      ui.tip.show("<b>Wearable target</b><br>Noisy 3-lead I′ / II′ / Vx′ · cognitive load task", ev.clientX, ev.clientY);
    });
    right.addEventListener("mouseleave", ui.tip.hide);
    ui.svg.appendChild(right);

    /* center bridge */
    var mid = el("g", { class: "mot-hit mot-fade", opacity: 0 });
    mid.appendChild(el("line", {
      x1: 390, y1: 210, x2: 530, y2: 210,
      stroke: bridge, "stroke-width": 5, "stroke-linecap": "round"
    }));
    mid.appendChild(el("polygon", { points: "382,202 368,210 382,218", fill: bridge }));
    mid.appendChild(el("polygon", { points: "538,202 552,210 538,218", fill: bridge }));
    var qg = el("g", { class: "mot-q" });
    qg.appendChild(el("circle", {
      cx: 460, cy: 168, r: 26, fill: "#fff", stroke: bridge, "stroke-width": 3
    }));
    qg.appendChild(el("text", {
      x: 460, y: 177, "text-anchor": "middle", fill: bridge,
      "font-size": 32, "font-weight": 800, "font-family": "Castoro,Georgia,serif"
    }, ["?"]));
    mid.appendChild(qg);
    mid.appendChild(label(460, 248, "Adapting Models?", bridge, 14, 800));
    mid.addEventListener("mousemove", function (ev) {
      ui.tip.show("<b>CogAdapt question</b><br>Can LeadBridge + ProFine transfer clinical ECG-FM to wearable load sensing?", ev.clientX, ev.clientY);
    });
    mid.addEventListener("mouseleave", ui.tip.hide);
    ui.svg.appendChild(mid);

    watch(host, function () {
      host.classList.add("is-in");
      var fig = host.closest(".paper-figure");
      if (fig) fig.classList.add("is-in");
      ui.svg.querySelectorAll(".mot-fade").forEach(function (n, i) {
        n.style.transition = "opacity 0.55s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 80 + i * 120);
      });
    });
  }

  // interactive ProFine diagram
  function chartProfine(host) {
    var scenarios = [
      { name: "A", title: "Frozen encoder", items: [
        { lab: "LeadBridge", train: true }, { lab: "ECG-FM", train: false }, { lab: "Head", train: true }
      ]},
      { name: "B", title: "Top layers", items: [
        { lab: "LeadBridge", train: true }, { lab: "ECG-FM (top)", train: true }, { lab: "ECG-FM (rest)", train: false }, { lab: "Head", train: true }
      ]},
      { name: "C", title: "Full adapt", items: [
        { lab: "LeadBridge", train: true }, { lab: "ECG-FM", train: true }, { lab: "Head", train: true }
      ]}
    ];
    host.innerHTML = "";
    host.classList.add("anim-chart");
    var wrap = document.createElement("div");
    wrap.className = "chart-frame profine-grid";
    scenarios.forEach(function (s, si) {
      var card = document.createElement("div");
      card.className = "profine-card";
      card.style.transitionDelay = (si * 0.08) + "s";
      card.innerHTML = "<div class='profine-tag'>Scenario " + s.name + "</div><h3>" + s.title + "</h3>";
      var row = document.createElement("div");
      row.className = "profine-row";
      s.items.forEach(function (it) {
        var chip = document.createElement("div");
        chip.className = "profine-chip " + (it.train ? "is-train" : "is-frozen");
        chip.innerHTML = it.train
          ? "<i class='fas fa-fire' aria-hidden='true'></i><span>" + it.lab + "</span><small>train</small>"
          : "<i class='fas fa-snowflake' aria-hidden='true'></i><span>" + it.lab + "</span><small>frozen</small>";
        row.appendChild(chip);
      });
      card.appendChild(row);
      wrap.appendChild(card);
    });
    host.appendChild(wrap);
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".profine-card").forEach(function (c) { c.classList.add("is-in"); });
    });
  }

  var map = { main: chartMain, ablation: chartAblation, recon: chartRecon, profine: chartProfine, motivation: chartMotivation };
  function init() {
    // main is special: data-chart on cliff wrapper
    document.querySelectorAll("[data-chart]").forEach(function (node) {
      var fn = map[node.getAttribute("data-chart")];
      if (fn) fn(node);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
