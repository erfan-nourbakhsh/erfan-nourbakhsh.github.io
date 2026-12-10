/*! TRACER animated charts */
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
        var y = +b.getAttribute("data-y"), h = +b.getAttribute("data-h"), x = +b.getAttribute("x");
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
        setTimeout(function () { m.setAttribute("opacity", 1); }, reduce ? 0 : 500 + i * 20);
      });
    });
  }

  function chartMain(host) {
    var rows = [
      { name: "Feature threshold", auc: 0.535, f1: 0.286 },
      { name: "logreg", auc: 0.600, f1: 0.351 },
      { name: "Qwen2.5-7B", auc: 0.531, f1: 0.321 },
      { name: "Llama-3.1-8B", auc: 0.492, f1: 0.337 },
      { name: "TRACER (gen)", auc: 0.617, f1: 0.370, ours: true },
      { name: "TRACER (oracle)", auc: 0.741, f1: 0.463, ours: true, best: true }
    ];
    var W = 860, H = 320, x0 = 52, x1 = W - 20, y0 = 36, y1 = H - 70;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.gray + '"></i>AUC-ROC</span>' +
      '<span><i style="background:' + C.ours + '"></i>F1</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    var ymin = 0.2, ymax = 0.8;
    gridY(ui.svg, x0, x1, y0, y1, ymin, ymax, 6);
    var gW = (x1 - x0) / rows.length;
    var barW = gW * 0.28;
    rows.forEach(function (r, i) {
      var cx = x0 + gW * (i + 0.5);
      [[r.auc, C.gray, "AUC"], [r.f1, C.ours, "F1"]].forEach(function (pair, bi) {
        var v = pair[0], col = pair[1];
        var y = y1 - ((v - ymin) / (ymax - ymin)) * (y1 - y0);
        var x = cx + (bi ? 2 : -barW - 2);
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: barW, height: 0, fill: col, rx: 3,
          "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + r.name + "</b><br>" + pair[2] + ": " + v.toFixed(3), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        ui.svg.appendChild(el("text", { class: "bar-label", x: x + barW / 2, y: y - 5, "text-anchor": "middle",
          fill: C.muted, "font-size": 9, "font-family": "Noto Sans, sans-serif", opacity: 0 }, [v.toFixed(2)]));
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 40, "text-anchor": "middle", fill: C.ink, "font-size": 9,
        "font-weight": r.ours ? 700 : 500, "font-family": "Noto Sans, sans-serif",
        transform: "rotate(-28 " + cx + " " + (H - 40) + ")" }, [r.name]));
    });
    observeGrow(host);
  }

  function chartAblation(host) {
    var rows = [
      ["Features only", 0.554, 0.623],
      ["Text only", 0.583, 0.692],
      ["TRACER", 0.617, 0.741]
    ];
    var W = 700, H = 300, x0 = 56, x1 = W - 24, y0 = 36, y1 = H - 50;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.gray + '"></i>Generated belief</span>' +
      '<span><i style="background:' + C.ours + '"></i>Oracle belief</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 0.5, 0.8, 3);
    var gW = (x1 - x0) / rows.length;
    var barW = gW * 0.28;
    rows.forEach(function (r, i) {
      var cx = x0 + gW * (i + 0.5);
      [[r[1], C.gray, "gen"], [r[2], C.ours, "oracle"]].forEach(function (pair, bi) {
        var v = pair[0], col = pair[1];
        var y = y1 - ((v - 0.5) / 0.3) * (y1 - y0);
        var x = cx + (bi ? 3 : -barW - 3);
        var b = el("rect", { class: "grow-bar", x: x, y: y1, width: barW, height: 0, fill: col, rx: 3,
          "data-y": y, "data-h": y1 - y });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + r[0] + "</b><br>" + pair[2] + " AUC: " + v.toFixed(3), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        ui.svg.appendChild(el("text", { class: "bar-label", x: x + barW / 2, y: y - 5, "text-anchor": "middle",
          fill: C.muted, "font-size": 10, "font-family": "Noto Sans, sans-serif", opacity: 0 }, [v.toFixed(2)]));
      });
      ui.svg.appendChild(el("text", { x: cx, y: H - 20, "text-anchor": "middle", fill: C.ink, "font-size": 12,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif" }, [r[0]]));
    });
    observeGrow(host);
  }

  function chartThreshold(host) {
    // digitized approximate curves threshold 0.1..0.9
    function samp(fn) {
      var pts = [];
      for (var i = 0; i <= 16; i++) {
        var t = 0.1 + (0.8 * i) / 16;
        pts.push([t, fn(t)]);
      }
      return pts;
    }
    var series = [
      { name: "EDS", color: C.blue, pts: samp(function (t) { return Math.max(0.12, 0.98 - Math.max(0, t - 0.35) * 1.35); }) },
      { name: "F1", color: C.gold, pts: samp(function (t) { return 0.33 + 0.10 * Math.exp(-Math.pow((t - 0.5) / 0.22, 2)) - Math.max(0, t - 0.55) * 0.35; }) },
      { name: "Detection rate", color: C.green, pts: samp(function (t) { return Math.max(0.2, 0.98 - Math.max(0, t - 0.4) * 1.1); }) },
      { name: "False positive rate", color: C.red, pts: samp(function (t) { return Math.max(0.04, 1.0 - Math.max(0, t - 0.25) * 1.55); }) }
    ];
    var turns = samp(function (t) { return Math.min(4, Math.max(0, (t - 0.28) * 7.2)); });
    var W = 760, H = 340, x0 = 52, x1 = W - 56, y0 = 28, y1 = H - 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("") + '<span><i style="background:' + C.gray + ';border-radius:1px;height:3px;width:14px;vertical-align:2px"></i>Mean det. turn</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 0, 1, 5);
    // right axis labels for turn
    for (var ti = 0; ti <= 4; ti++) {
      var yy = y1 - (ti / 4) * (y1 - y0);
      ui.svg.appendChild(el("text", { x: x1 + 8, y: yy + 4, fill: C.muted, "font-size": 10,
        "font-family": "Noto Sans, sans-serif" }, [String(ti)]));
    }
    function path(pts, ymin, ymax) {
      return pts.map(function (p, i) {
        var x = x0 + ((p[0] - 0.1) / 0.8) * (x1 - x0);
        var y = y1 - ((p[1] - ymin) / (ymax - ymin)) * (y1 - y0);
        return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }).join(" ");
    }
    series.forEach(function (s) {
      ui.svg.appendChild(el("path", { class: "draw-line", d: path(s.pts, 0, 1), fill: "none", stroke: s.color,
        "stroke-width": 2.3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    });
    ui.svg.appendChild(el("path", { class: "draw-line", d: path(turns, 0, 4), fill: "none", stroke: C.gray,
      "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
    // frozen threshold ~0.78
    var fx = x0 + ((0.78 - 0.1) / 0.8) * (x1 - x0);
    ui.svg.appendChild(el("line", { x1: fx, x2: fx, y1: y0, y2: y1, stroke: C.ink, "stroke-width": 1.4, "stroke-dasharray": "3 4" }));
    ui.svg.appendChild(el("text", { x: fx + 4, y: y0 + 12, fill: C.ink, "font-size": 10, "font-weight": 700,
      "font-family": "Noto Sans, sans-serif" }, ["frozen 0.78"]));
    [0.1, 0.3, 0.5, 0.7, 0.9].forEach(function (tv) {
      var x = x0 + ((tv - 0.1) / 0.8) * (x1 - x0);
      ui.svg.appendChild(el("text", { x: x, y: H - 18, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif" }, [tv.toFixed(1)]));
    });
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 2, "text-anchor": "middle", fill: C.ink, "font-size": 11,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif" }, ["Threshold"]));
    observeDraw(host);
  }

  function chartPrefix(host) {
    var xs = [25, 50, 75, 100];
    var series = [
      { name: "TRACER (full)", color: C.ours, vals: [0.66, 0.72, 0.81, 0.82] },
      { name: "Text-only", color: C.blue, vals: [0.64, 0.69, 0.74, 0.76] },
      { name: "Features-only", color: C.gold, vals: [0.54, 0.60, 0.70, 0.71] },
      { name: "Classical logreg", color: C.dark, vals: [0.58, 0.57, 0.63, 0.63] },
      { name: "Turn-level logreg", color: C.soft, vals: [0.59, 0.53, 0.60, 0.58] },
      { name: "Zero-shot Qwen", color: C.gray, vals: [0.52, 0.53, 0.53, 0.56] }
    ];
    var W = 780, H = 340, x0 = 56, x1 = W - 24, y0 = 28, y1 = H - 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 0.50, 0.85, 7);
    series.forEach(function (s) {
      var d = s.vals.map(function (v, i) {
        var x = x0 + (i / 3) * (x1 - x0);
        var y = y1 - ((v - 0.50) / 0.35) * (y1 - y0);
        return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }).join(" ");
      ui.svg.appendChild(el("path", { class: "draw-line", d: d, fill: "none", stroke: s.color,
        "stroke-width": s.name.indexOf("TRACER") === 0 ? 2.8 : 2.1, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      s.vals.forEach(function (v, i) {
        var x = x0 + (i / 3) * (x1 - x0);
        var y = y1 - ((v - 0.50) / 0.35) * (y1 - y0);
        var m = el("circle", { class: "pop-mark", cx: x, cy: y, r: 3.4, fill: "#fff", stroke: s.color, "stroke-width": 2, opacity: 0 });
        m.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + s.name + "</b><br>" + xs[i] + "% prefix: " + v.toFixed(2), ev.clientX, ev.clientY);
        });
        m.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(m);
      });
    });
    xs.forEach(function (lab, i) {
      var x = x0 + (i / 3) * (x1 - x0);
      ui.svg.appendChild(el("text", { x: x, y: H - 18, "text-anchor": "middle", fill: C.muted, "font-size": 12,
        "font-family": "Noto Sans, sans-serif" }, [lab + "%"]));
    });
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 2, "text-anchor": "middle", fill: C.ink, "font-size": 11,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif" }, ["Visible dialogue prefix"]));
    observeDraw(host);
  }

  function chartDialogue(host) {
    var turns = [
      { t: "t1", user: "Please find an expensive restaurant in the centre.",
        bot: "There are many to choose from. What kind of food are you interested in?" },
      { t: "t2", user: "A gastropub sounds great.",
        bot: "I suggest The Slug and Lettuce on Green Street. Would you like me to make a booking?" },
      { t: "t3", user: "Yes, please, I need a table for 8 on Tuesday at 17:45.",
        bot: "I got your table all booked, your reference number is O33823V4. Can I help with anything else today?" },
      { t: "t4", user: "How about a multiple sports place near that restaurant?",
        bot: "Anything in particular you like to do?" },
      { t: "t5", user: "No thanks, I just need the phone number please.",
        bot: "The Cherry Hinton Village Center is in the east. Would you like the address?" },
      { t: "t6", user: "I also need a taxi to go between the 2.",
        bot: "01223576412 is the phone number. What else can I assist you with today?" }
    ];
    var fail = [
      { who: "user", text: "I will need to be picked up by 5." },
      { who: "bot", text: "Sure, where and when would you like to be picked up?" },
      { who: "user", text: "From the Cherry Hinton Village Center, please." },
      { who: "bot", text: "Which place do you want to be picked up from?" }
    ];

    host.innerHTML = "";
    host.classList.add("anim-chart", "dlg-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame dlg-frame";
    host.appendChild(frame);

    function bubble(who, text, extra) {
      var row = document.createElement("div");
      row.className = "dlg-row dlg-" + who + (extra ? " " + extra : "");
      row.innerHTML =
        '<span class="dlg-avatar" aria-hidden="true">' +
          (who === "user"
            ? '<i class="fas fa-user"></i>'
            : who === "tracer"
              ? '<img src="static/images/logo.png" alt="">'
              : '<i class="fas fa-robot"></i>') +
        "</span>" +
        '<div class="dlg-bubble"><p>' + text + "</p></div>";
      return row;
    }

    var goal = document.createElement("div");
    goal.className = "dlg-goal dlg-step";
    goal.style.setProperty("--d", "0ms");
    goal.innerHTML =
      "<strong>User Goal</strong>" +
      "<p>Find an expensive restaurant in the centre. Book a table for 8 people on Tuesday at 17:45. " +
      "Find an attraction near restaurant. Then arrange a taxi between the attraction and the restaurant.</p>";
    frame.appendChild(goal);

    var main = document.createElement("div");
    main.className = "dlg-main";
    var rail = document.createElement("div");
    rail.className = "dlg-rail";
    rail.innerHTML = '<span class="dlg-rail-arrow" aria-hidden="true"></span>';
    var chat = document.createElement("div");
    chat.className = "dlg-chat";
    turns.forEach(function (turn, i) {
      var block = document.createElement("div");
      block.className = "dlg-turn dlg-step";
      block.style.setProperty("--d", (180 + i * 160) + "ms");
      var tag = document.createElement("div");
      tag.className = "dlg-t";
      tag.textContent = turn.t;
      block.appendChild(tag);
      block.appendChild(bubble("user", turn.user));
      block.appendChild(bubble("bot", turn.bot));
      chat.appendChild(block);
    });
    var risk = document.createElement("div");
    risk.className = "dlg-risk dlg-step";
    risk.style.setProperty("--d", (180 + turns.length * 160) + "ms");
    risk.innerHTML =
      '<div class="dlg-risk-track"><div class="dlg-risk-fill"></div></div>' +
      '<span class="dlg-risk-label">Failure Risk</span>';
    main.appendChild(rail);
    main.appendChild(chat);
    main.appendChild(risk);
    frame.appendChild(main);

    var fork = document.createElement("div");
    fork.className = "dlg-fork dlg-step";
    fork.style.setProperty("--d", (220 + turns.length * 160) + "ms");

    var failCol = document.createElement("div");
    failCol.className = "dlg-path dlg-path-fail";
    failCol.innerHTML = '<p class="dlg-path-title">Continued off-task</p>';
    fail.forEach(function (m) { failCol.appendChild(bubble(m.who, m.text, "is-small")); });
    var failEnd = document.createElement("div");
    failEnd.className = "dlg-fail-end";
    failEnd.innerHTML = '<span>Final task failure</span>';
    failCol.appendChild(failEnd);

    var winCol = document.createElement("div");
    winCol.className = "dlg-path dlg-path-win";
    winCol.innerHTML =
      '<p class="dlg-path-title dlg-fired">' +
        '<img src="static/images/logo.png" alt="" class="dlg-mini-logo">' +
        "TRACER Intervention Fired" +
      "</p>" +
      '<div class="dlg-cause">Attraction-Taxi grounding failure</div>';
    winCol.appendChild(bubble(
      "tracer",
      "I want to confirm the taxi details before continuing. Should the taxi go between The Slug and Lettuce and Cherry Hinton Village Center?"
    ));

    fork.appendChild(failCol);
    fork.appendChild(winCol);
    frame.appendChild(fork);

    watch(host, function () {
      host.classList.add("is-in");
    });
  }

  var map = {
    main: chartMain,
    ablation: chartAblation,
    threshold: chartThreshold,
    prefix: chartPrefix,
    dialogue: chartDialogue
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
