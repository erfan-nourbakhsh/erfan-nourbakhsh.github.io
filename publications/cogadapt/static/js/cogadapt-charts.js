/*! CogAdapt animated charts */
(function () {
  "use strict";
  var C = {
    ink: "#1a0f12", muted: "#6b555a", grid: "rgba(123,30,43,0.10)",
    ours: "#7b1e2b", soft: "#c45c6a", gold: "#c48978", gray: "#a88990",
    deep: "#5c1520", mid: "#8a4a55"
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

  var map = { main: chartMain, ablation: chartAblation, recon: chartRecon, profine: chartProfine };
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
