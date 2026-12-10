/*! KD-OCT animated figures */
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
  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return; done = true;
      if (io) io.disconnect();
      window.removeEventListener("scroll", onScroll);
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
    setTimeout(onScroll, 80);
    setTimeout(onScroll, 400);
  }
  function countUp(node) {
    var target = parseFloat(node.getAttribute("data-count"));
    var suffix = node.getAttribute("data-suffix") || "";
    var prefix = node.getAttribute("data-prefix") || "";
    var decimals = +(node.getAttribute("data-decimals") || 0);
    if (isNaN(target)) return;
    function render(v) { node.textContent = prefix + Number(v).toFixed(decimals) + suffix; }
    render(target);
    watch(node, function () {
      if (reduce) { render(target); return; }
      var t0 = null, dur = 900;
      function frame(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        render(target * eased);
        if (p < 1) requestAnimationFrame(frame);
        else render(target);
      }
      requestAnimationFrame(frame);
    });
  }

  var _kdArrN = 0;
  function defsMarkers(svg) {
    _kdArrN += 1;
    var id = "kdArr" + _kdArrN;
    var idDark = "kdArrDark" + _kdArrN;
    var defs = el("defs");
    defs.appendChild(el("marker", {
      id: id, viewBox: "0 0 10 10", refX: 9, refY: 5,
      markerWidth: 8, markerHeight: 8, markerUnits: "userSpaceOnUse", orient: "auto"
    }, [el("path", { d: "M0 0 L10 5 L0 10 z", fill: C.line })]));
    defs.appendChild(el("marker", {
      id: idDark, viewBox: "0 0 10 10", refX: 9, refY: 5,
      markerWidth: 8, markerHeight: 8, markerUnits: "userSpaceOnUse", orient: "auto"
    }, [el("path", { d: "M0 0 L10 5 L0 10 z", fill: C.ours })]));
    svg.appendChild(defs);
    svg._kdArr = id;
    svg._kdArrDark = idDark;
    return { arr: id, dark: idDark };
  }

  /* ---- Fig 1: architecture blocks (SVG, paper-faithful) ---- */
  function chartBlocks(host) {
    var rowH = 118, topPad = 28;
    var rows = [
      {
        title: "Swin Transformer Block",
        dim: "96-d",
        nodes: [
          { t: "LN", soft: 1, w: 42 },
          { t: "1×1, 96×3", w: 78 },
          { t: "MSA, w7×7, H=3", sub: "+ rel. pos. · win. shift", w: 118 },
          { t: "1×1, 96", w: 68 },
          { t: "+", add: 1, w: 28 },
          { t: "LN", soft: 1, w: 42 },
          { t: "1×1, 384", w: 68 },
          { t: "GELU", soft: 1, w: 52 },
          { t: "1×1, 96", w: 68 },
          { t: "+", add: 1, w: 28 }
        ],
        /* residual: from before first LN to first +, and from after first + to second + */
        res: [[0, 4], [4, 9]]
      },
      {
        title: "ResNet Block",
        dim: "256-d",
        nodes: [
          { t: "1×1, 64", w: 62 },
          { t: "BN", soft: 1, w: 40 },
          { t: "ReLU", soft: 1, w: 48 },
          { t: "3×3, 64", w: 62 },
          { t: "BN", soft: 1, w: 40 },
          { t: "ReLU", soft: 1, w: 48 },
          { t: "1×1, 256", w: 68 },
          { t: "BN", soft: 1, w: 40 },
          { t: "+", add: 1, w: 28 },
          { t: "ReLU", soft: 1, w: 48 }
        ],
        res: [[0, 8]]
      },
      {
        title: "ConvNeXt Block",
        dim: "96-d",
        nodes: [
          { t: "d7×7, 96", w: 72 },
          { t: "LN", soft: 1, w: 42 },
          { t: "1×1, 384", w: 68 },
          { t: "GELU", soft: 1, w: 52 },
          { t: "1×1, 96", w: 68 },
          { t: "+", add: 1, w: 28 }
        ],
        res: [[0, 5]]
      },
      {
        title: "ConvNeXtV2 Block",
        dim: "96-d",
        ours: true,
        nodes: [
          { t: "d7×7, 96", w: 72 },
          { t: "LN", soft: 1, w: 42 },
          { t: "1×1, 384", w: 68 },
          { t: "GELU", soft: 1, w: 52 },
          { t: "GRN", soft: 1, ours: 1, w: 52 },
          { t: "1×1, 96", w: 68 },
          { t: "+", add: 1, w: 28 }
        ],
        res: [[0, 6]]
      }
    ];

    var gap = 10, startX = 118, boxH = 40, boxY = 48;
    var maxEnd = 0;
    rows.forEach(function (row) {
      var x = startX;
      row.nodes.forEach(function (n) { x += n.w + gap; });
      maxEnd = Math.max(maxEnd, x - gap + 36);
    });
    var W = maxEnd + 12, H = topPad + rowH * 4 + 8;
    var ui = shell(host, W, H);
    defsMarkers(ui.svg);

    rows.forEach(function (row, ri) {
      var g = el("g", { class: "blk-row", transform: "translate(0," + (topPad + ri * rowH) + ")" });

      /* layout node centers */
      var xs = [], x = startX;
      row.nodes.forEach(function (n) {
        xs.push(x + n.w / 2);
        x += n.w + gap;
      });
      var endX = x - gap;
      var rowW = endX + 40;

      var bg = el("rect", {
        x: 8, y: 4, width: rowW - 8, height: rowH - 10, rx: 14,
        fill: row.ours ? "#fff8f9" : "#fff",
        stroke: row.ours ? "rgba(123,30,43,0.32)" : "rgba(123,30,43,0.10)",
        "stroke-width": row.ours ? 1.6 : 1,
        class: "blk-bg", opacity: 0
      });
      g.appendChild(bg);
      g.appendChild(el("text", {
        x: 22, y: 24, fill: C.ink, "font-size": 13, "font-weight": 700,
        "font-family": "Castoro, Georgia, serif", class: "blk-title", opacity: 0
      }, [row.title]));
      if (row.ours) {
        g.appendChild(el("text", {
          x: rowW - 12, y: 24, "text-anchor": "end", fill: C.ours, "font-size": 11,
          "font-weight": 700, "font-family": "Noto Sans,sans-serif", class: "blk-title", opacity: 0
        }, ["teacher backbone"]));
      }

      /* residual paths first (under boxes) */
      row.res.forEach(function (pair, pi) {
        var i0 = pair[0], i1 = pair[1];
        var x0 = i0 === 0 ? startX - 18 : xs[i0];
        /* for swin second residual start after first add: use add center */
        if (i0 > 0) x0 = xs[i0];
        var x1 = xs[i1];
        var yTop = boxY - 18 - pi * 10;
        var yMid = boxY + boxH / 2;
        var d = "M " + x0 + " " + yMid + " L " + x0 + " " + yTop +
          " L " + x1 + " " + yTop + " L " + x1 + " " + yMid;
        var path = el("path", {
          d: d, fill: "none", stroke: C.line, "stroke-width": 1.7,
          "marker-end": "url(#" + ui.svg._kdArr + ")", class: "blk-res",
          "stroke-dasharray": "6 5", opacity: 0
        });
        g.appendChild(path);
      });

      /* dim label + entry arrow */
      g.appendChild(el("text", {
        x: 48, y: boxY + boxH / 2 + 4, "text-anchor": "middle", fill: C.muted,
        "font-size": 12, "font-weight": 700, "font-family": "Noto Sans,sans-serif",
        class: "blk-title", opacity: 0
      }, [row.dim]));
      g.appendChild(el("line", {
        x1: 72, y1: boxY + boxH / 2, x2: startX - 4, y2: boxY + boxH / 2,
        stroke: C.line, "stroke-width": 1.7, "marker-end": "url(#" + ui.svg._kdArr + ")",
        class: "blk-link", opacity: 0
      }));

      /* main-path links between nodes */
      for (var i = 0; i < row.nodes.length - 1; i++) {
        var xA = xs[i] + row.nodes[i].w / 2;
        var xB = xs[i + 1] - row.nodes[i + 1].w / 2;
        g.appendChild(el("line", {
          x1: xA, y1: boxY + boxH / 2, x2: xB, y2: boxY + boxH / 2,
          stroke: C.line, "stroke-width": 1.7, "marker-end": "url(#" + ui.svg._kdArr + ")",
          class: "blk-link", opacity: 0
        }));
      }
      /* exit arrow */
      g.appendChild(el("line", {
        x1: endX, y1: boxY + boxH / 2, x2: endX + 28, y2: boxY + boxH / 2,
        stroke: C.line, "stroke-width": 1.7, "marker-end": "url(#" + ui.svg._kdArr + ")",
        class: "blk-link", opacity: 0
      }));

      row.nodes.forEach(function (n, ni) {
        var cx = xs[ni], left = cx - n.w / 2;
        var ng = el("g", { class: "blk-node", opacity: 0, transform: "translate(0,8)" });
        var fill = n.ours ? C.ours : (n.add ? "#fff" : C.fill);
        var stroke = n.ours ? C.dark : C.line;
        var dash = n.soft && !n.ours ? "4 3" : null;
        var r = n.add ? 14 : 8;
        if (n.add) {
          ng.appendChild(el("circle", {
            cx: cx, cy: boxY + boxH / 2, r: 13,
            fill: "#fff", stroke: C.ours, "stroke-width": 1.8
          }));
          ng.appendChild(el("text", {
            x: cx, y: boxY + boxH / 2 + 4, "text-anchor": "middle", fill: C.ours,
            "font-size": 16, "font-weight": 700, "font-family": "Noto Sans,sans-serif"
          }, ["+"]));
        } else {
          ng.appendChild(el("rect", {
            x: left, y: boxY, width: n.w, height: boxH, rx: r,
            fill: fill, stroke: stroke, "stroke-width": 1.6,
            "stroke-dasharray": dash
          }));
          var ty = n.sub ? boxY + 16 : boxY + boxH / 2 + 4;
          ng.appendChild(el("text", {
            x: cx, y: ty, "text-anchor": "middle",
            fill: n.ours ? "#fff" : C.ink,
            "font-size": n.ours ? 12 : 11, "font-weight": 700,
            "font-family": "Noto Sans,sans-serif"
          }, [n.t]));
          if (n.sub) {
            ng.appendChild(el("text", {
              x: cx, y: boxY + 30, "text-anchor": "middle", fill: n.ours ? "#f6e9eb" : C.muted,
              "font-size": 8.5, "font-weight": 600, "font-family": "Noto Sans,sans-serif"
            }, [n.sub]));
          }
        }
        g.appendChild(ng);

        /* pulse token along main path for interest */
        if (ni === 0 && !reduce) {
          var pulse = el("circle", {
            r: 4, fill: row.ours ? C.ours : C.gold, class: "blk-pulse", opacity: 0
          });
          var pathPts = xs.map(function (px) { return px + "," + (boxY + boxH / 2); }).join(";");
          pulse.appendChild(el("animateMotion", {
            dur: (2.4 + ri * 0.25) + "s", repeatCount: "indefinite",
            path: "M " + xs.map(function (px, j) {
              return (j ? "L " : "") + px + " " + (boxY + boxH / 2);
            }).join(" ")
          }));
          g.appendChild(pulse);
        }
      });

      ui.svg.appendChild(g);
    });

    watch(host, function () {
      host.classList.add("is-in");
      var fig = host.closest(".paper-figure");
      if (fig) fig.classList.add("is-in");
      ui.svg.querySelectorAll(".blk-bg, .blk-title").forEach(function (n, i) {
        n.style.transition = "opacity 0.45s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 40 + i * 20);
      });
      ui.svg.querySelectorAll(".blk-res, .blk-link").forEach(function (n, i) {
        n.style.transition = "opacity 0.4s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 180 + i * 18);
      });
      ui.svg.querySelectorAll(".blk-node").forEach(function (n, i) {
        n.style.transition = "opacity 0.35s ease, transform 0.35s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () {
          n.setAttribute("opacity", 1);
          n.setAttribute("transform", "translate(0,0)");
        }, reduce ? 0 : 220 + i * 28);
      });
      ui.svg.querySelectorAll(".blk-pulse").forEach(function (n, i) {
        setTimeout(function () { n.setAttribute("opacity", 0.9); }, reduce ? 0 : 900 + i * 120);
      });
    });
  }

  /* ---- Fig 5: KD framework (paper layout + motion) ---- */
  function chartKd(host) {
    var W = 980, H = 420;
    var ui = shell(host, W, H);
    defsMarkers(ui.svg);

    /* Exact MedProb badges: <i class="fas fa-snowflake|fa-fire"> */
    function faIcon(x, y, kind) {
      var frozen = kind === "frozen";
      var fo = el("foreignObject", {
        x: x - 14, y: y - 14, width: 28, height: 28,
        class: "kd-fo-badge",
        style: "overflow:visible;background:transparent;border:none;"
      });
      var root = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
      root.setAttribute("class", "kd-fo-root");
      root.setAttribute("style", "width:28px;height:28px;margin:0;padding:0;background:transparent;display:grid;place-items:center;");
      var badge = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
      badge.setAttribute("class", "mp-badge " + (frozen ? "is-frozen" : "is-train"));
      badge.setAttribute("title", frozen ? "Frozen" : "Trainable");
      badge.innerHTML = frozen
        ? '<i class="fas fa-snowflake" aria-hidden="true"></i>'
        : '<i class="fas fa-fire" aria-hidden="true"></i>';
      root.appendChild(badge);
      fo.appendChild(root);
      if (window.FontAwesome && FontAwesome.dom && FontAwesome.dom.i2svg) {
        try { FontAwesome.dom.i2svg({ node: root }); } catch (e) {}
      }
      return fo;
    }

    /* legend — no panel rect */
    var leg = el("g", { class: "kd-fade", opacity: 0, transform: "translate(340,18)" });
    leg.appendChild(faIcon(22, 18, "frozen"));
    leg.appendChild(el("text", { x: 40, y: 22, fill: C.ink, "font-size": 12, "font-weight": 700,
      "font-family": "Noto Sans,sans-serif" }, ["Frozen"]));
    leg.appendChild(faIcon(148, 18, "train"));
    leg.appendChild(el("text", { x: 166, y: 22, fill: C.ink, "font-size": 12, "font-weight": 700,
      "font-family": "Noto Sans,sans-serif" }, ["Trainable"]));
    ui.svg.appendChild(leg);

    function modelCard(x, y, title, role, frozen) {
      var g = el("g", { class: "kd-fade", opacity: 0, transform: "translate(" + x + "," + y + ")" });
      g.appendChild(el("rect", {
        x: 0, y: 28, width: 220, height: 210, rx: 14,
        fill: frozen ? "#fff" : "#fff8f9",
        stroke: C.ours, "stroke-width": 1.8, "stroke-dasharray": "7 5"
      }));
      g.appendChild(el("rect", {
        x: 24, y: 0, width: 172, height: 36, rx: 8, fill: C.ours
      }));
      g.appendChild(el("text", {
        x: 110, y: 23, "text-anchor": "middle", fill: "#fff", "font-size": 13,
        "font-weight": 700, "font-family": "Noto Sans,sans-serif"
      }, [title]));
      g.appendChild(el("text", {
        x: 28, y: 58, fill: C.ink, "font-size": 13, "font-weight": 700,
        "font-family": "Castoro, Georgia, serif"
      }, [role]));
      g.appendChild(faIcon(188, 54, frozen ? "frozen" : "train"));

      var stages = [
        { t: "Data Preparation", c: "#c9a07a" },
        { t: "Data Augmentation", c: "#9b7bb8" },
        { t: "Model Training", c: "#5b7fa6" }
      ];
      stages.forEach(function (s, i) {
        var sy = 78 + i * 48;
        var sg = el("g", { class: "kd-stage", opacity: 0, transform: "translate(0,10)" });
        sg.appendChild(el("rect", {
          x: 22, y: sy, width: 176, height: 36, rx: 10,
          fill: s.c, opacity: 0.92
        }));
        sg.appendChild(el("text", {
          x: 110, y: sy + 23, "text-anchor": "middle", fill: "#fff",
          "font-size": 12, "font-weight": 700, "font-family": "Noto Sans,sans-serif"
        }, [s.t]));
        g.appendChild(sg);
      });
      return g;
    }

    ui.svg.appendChild(modelCard(40, 70, "ConvNeXtV2-Large", "Teacher Model", true));
    ui.svg.appendChild(modelCard(720, 70, "EfficientNet-B2", "Student Model", false));

    /* knowledge transfer hub */
    var hub = el("g", { class: "kd-fade", opacity: 0, transform: "translate(360,130)" });
    hub.appendChild(el("rect", {
      x: 0, y: 0, width: 260, height: 100, rx: 14,
      fill: "url(#kdGrad)", stroke: C.ours, "stroke-width": 2
    }));
    var defs = ui.svg.querySelector("defs");
    var grad = el("linearGradient", { id: "kdGrad", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": "#5c1620" }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": "#7b1e2b" }));
    defs.appendChild(grad);
    hub.appendChild(el("text", {
      x: 130, y: 42, "text-anchor": "middle", fill: "#fff", "font-size": 16,
      "font-weight": 700, "font-family": "Castoro, Georgia, serif"
    }, ["Knowledge Transfer"]));
    hub.appendChild(el("text", {
      x: 130, y: 68, "text-anchor": "middle", fill: "#f6e9eb", "font-size": 11,
      "font-weight": 600, "font-family": "Noto Sans,sans-serif"
    }, ["KL α=0.7 · T=4  +  CE β=0.3"]));
    ui.svg.appendChild(hub);

    /* Distill / Transfer arrows */
    var a1 = el("path", {
      d: "M 262 180 L 352 180", fill: "none", stroke: C.ours, "stroke-width": 2.4,
      "marker-end": "url(#" + ui.svg._kdArrDark + ")", class: "kd-dash", opacity: 0
    });
    var a2 = el("path", {
      d: "M 628 180 L 718 180", fill: "none", stroke: C.ours, "stroke-width": 2.4,
      "marker-end": "url(#" + ui.svg._kdArrDark + ")", class: "kd-dash", opacity: 0
    });
    ui.svg.appendChild(a1);
    ui.svg.appendChild(a2);
    ui.svg.appendChild(el("text", {
      x: 307, y: 168, "text-anchor": "middle", fill: C.ours, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif", class: "kd-fade", opacity: 0
    }, ["Distill"]));
    ui.svg.appendChild(el("text", {
      x: 673, y: 168, "text-anchor": "middle", fill: C.ours, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif", class: "kd-fade", opacity: 0
    }, ["Transfer"]));

    /* soft-label packets */
    if (!reduce) {
      for (var p = 0; p < 3; p++) {
        var pkt = el("circle", {
          r: 5, fill: p % 2 ? C.gold : C.soft, class: "kd-pkt", opacity: 0
        });
        pkt.appendChild(el("animateMotion", {
          dur: "2.2s", begin: (p * 0.55) + "s", repeatCount: "indefinite",
          path: "M 262 180 L 718 180"
        }));
        ui.svg.appendChild(pkt);
      }
    }

    /* Data feed */
    var data = el("g", { class: "kd-fade", opacity: 0 });
    data.appendChild(el("rect", {
      x: 410, y: 360, width: 160, height: 36, rx: 10,
      fill: "#fff", stroke: C.ours, "stroke-width": 1.6, "stroke-dasharray": "6 4"
    }));
    data.appendChild(el("text", {
      x: 490, y: 383, "text-anchor": "middle", fill: C.ours, "font-size": 13,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif"
    }, ["Data"]));
    data.appendChild(el("path", {
      d: "M 410 378 L 150 378 L 150 282", fill: "none", stroke: C.ours,
      "stroke-width": 1.8, "stroke-dasharray": "5 4", "marker-end": "url(#" + ui.svg._kdArrDark + ")",
      class: "kd-dash"
    }));
    data.appendChild(el("path", {
      d: "M 570 378 L 830 378 L 830 282", fill: "none", stroke: C.ours,
      "stroke-width": 1.8, "stroke-dasharray": "5 4", "marker-end": "url(#" + ui.svg._kdArrDark + ")",
      class: "kd-dash"
    }));
    ui.svg.appendChild(data);

    watch(host, function () {
      host.classList.add("is-in");
      var fig = host.closest(".paper-figure");
      if (fig) fig.classList.add("is-in");
      ui.svg.querySelectorAll(".kd-fade").forEach(function (n, i) {
        n.style.transition = "opacity 0.5s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 60 + i * 70);
      });
      ui.svg.querySelectorAll(".kd-stage").forEach(function (n, i) {
        n.style.transition = "opacity 0.4s ease, transform 0.4s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () {
          n.setAttribute("opacity", 1);
          n.setAttribute("transform", "translate(0,0)");
        }, reduce ? 0 : 280 + i * 90);
      });
      ui.svg.querySelectorAll(".kd-dash").forEach(function (n, i) {
        n.style.transition = "opacity 0.4s ease";
        setTimeout(function () {
          n.setAttribute("opacity", 1);
          if (!reduce) {
            n.style.strokeDashoffset = "0";
            n.style.animation = "kdDash 1.4s linear infinite";
          }
        }, reduce ? 0 : 500 + i * 80);
      });
      ui.svg.querySelectorAll(".kd-pkt").forEach(function (n, i) {
        setTimeout(function () { n.setAttribute("opacity", 0.95); }, reduce ? 0 : 900 + i * 120);
      });
    });
  }

  /* ---- Results accuracy bars ---- */
  function chartResults(host) {
    var rows = [
      { name: "VGG16*", acc: 91.6, sens: 91.4, spec: 95.6, param: 28.3 },
      { name: "ResNet50*", acc: 86.8, sens: 86.4, spec: 93.0, param: 23.6 },
      { name: "DenseNet121*", acc: 90.0, sens: 89.7, spec: 94.7, param: 7.0 },
      { name: "EfficientNetB0*", acc: 85.4, sens: 84.5, spec: 92.1, param: 4.0 },
      { name: "FPN-VGG16*", acc: 92.0, sens: 91.8, spec: 95.8, param: 21.6 },
      { name: "FPN-DenseNet121*", acc: 90.9, sens: 90.5, spec: 95.2, param: 14.3 },
      { name: "SF net", acc: 82.6, sens: 80.4, spec: 96.2, param: 29.2 },
      { name: "MedSigLIP", acc: 84.5, sens: 81.81, spec: 94.42, param: 430.4 },
      { name: "Teacher ConvNeXtV2-L", acc: 92.6, sens: 92.9, spec: 98.1, param: 196.4, ours: true },
      { name: "Student EfficientNet-B2", acc: 92.46, sens: 92.15, spec: 96.04, param: 7.7, ours: true }
    ];
    var W = 920, H = 420, x0 = 200, x1 = W - 70, y0 = 24, y1 = H - 40;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:#94a3b8"></i>Prior / baselines</span>' +
      '<span><i style="background:#7b1e2b"></i>KD-OCT (ours)</span>';
    ui.wrap.insertBefore(legend, ui.svg);

    for (var i = 0; i <= 5; i++) {
      var v = 80 + i * 4;
      var x = x0 + ((v - 80) / 20) * (x1 - x0);
      ui.svg.appendChild(el("line", { x1: x, x2: x, y1: y0, y2: y1, stroke: C.grid, "stroke-dasharray": "3 4" }));
      ui.svg.appendChild(el("text", { x: x, y: y1 + 16, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans,sans-serif" }, [v + "%"]));
    }
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 6, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans,sans-serif" }, ["NEH Accuracy"]));

    var gH = (y1 - y0) / rows.length;
    var barH = Math.min(20, gH * 0.55);
    rows.forEach(function (r, i) {
      var cy = y0 + gH * (i + 0.5);
      var w = ((r.acc - 80) / 20) * (x1 - x0);
      var y = cy - barH / 2;
      ui.svg.appendChild(el("text", { x: x0 - 10, y: cy + 4, "text-anchor": "end", fill: C.ink,
        "font-size": 11, "font-weight": 700, "font-family": "Noto Sans,sans-serif" }, [r.name]));
      var b = el("rect", {
        class: "grow-bar", x: x0, y: y, width: 0, height: barH, rx: 3,
        fill: r.ours ? C.ours : C.gray, "data-w": Math.max(2, w)
      });
      b.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + r.name + "</b><br>Acc " + r.acc.toFixed(2) +
          "% · Sens " + r.sens + "% · Spec " + r.spec + "%<br>Params " + r.param + "M",
          ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(b);
      ui.svg.appendChild(el("text", {
        class: "bar-label", x: x0 + 8, y: cy + 4, fill: C.ink, "font-size": 11,
        "font-weight": 700, "font-family": "Noto Sans,sans-serif", opacity: 0
      }, [r.acc.toFixed(1) + "%"]));
    });

    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var w = +b.getAttribute("data-w");
        b.style.transition = "width 0.85s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.setAttribute("width", w); }, reduce ? 0 : 30 + i * 40);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        var b = host.querySelectorAll(".grow-bar")[i];
        var w = +b.getAttribute("data-w");
        setTimeout(function () {
          lab.setAttribute("opacity", 1);
          lab.setAttribute("x", x0 + w + 8);
        }, reduce ? 0 : 280 + i * 40);
      });
    });
  }

  function chartParams(host) {
    var rows = [
      { name: "MedSigLIP", v: 430.4 },
      { name: "Teacher", v: 196.4, ours: true },
      { name: "VGG16*", v: 28.3 },
      { name: "Student", v: 7.7, ours: true }
    ];
    var W = 720, H = 220, x0 = 100, x1 = W - 60, y0 = 20, y1 = H - 36;
    var ui = shell(host, W, H);
    var xmax = 450;
    for (var i = 0; i <= 5; i++) {
      var xv = (i / 5) * xmax;
      var x = x0 + (xv / xmax) * (x1 - x0);
      ui.svg.appendChild(el("line", { x1: x, x2: x, y1: y0, y2: y1, stroke: C.grid, "stroke-dasharray": "3 4" }));
      ui.svg.appendChild(el("text", { x: x, y: y1 + 16, "text-anchor": "middle", fill: C.muted, "font-size": 10,
        "font-family": "Noto Sans,sans-serif" }, [String(Math.round(xv))]));
    }
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 4, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans,sans-serif" }, ["Parameters (M)"]));
    var gH = (y1 - y0) / rows.length;
    var barH = Math.min(24, gH * 0.5);
    rows.forEach(function (r, i) {
      var cy = y0 + gH * (i + 0.5);
      var w = (r.v / xmax) * (x1 - x0);
      var y = cy - barH / 2;
      ui.svg.appendChild(el("text", { x: x0 - 8, y: cy + 4, "text-anchor": "end", fill: C.ink,
        "font-size": 12, "font-weight": 700, "font-family": "Noto Sans,sans-serif" }, [r.name]));
      var b = el("rect", {
        class: "grow-bar", x: x0, y: y, width: 0, height: barH, rx: 3,
        fill: r.ours ? C.ours : C.gray, "data-w": Math.max(2, w)
      });
      ui.svg.appendChild(b);
      ui.svg.appendChild(el("text", {
        class: "bar-label", x: x0 + 8, y: cy + 4, fill: C.ink, "font-size": 11,
        "font-weight": 700, "font-family": "Noto Sans,sans-serif", opacity: 0
      }, [r.v + "M"]));
    });
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var w = +b.getAttribute("data-w");
        b.style.transition = "width 0.85s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.setAttribute("width", w); }, reduce ? 0 : 40 + i * 70);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        var b = host.querySelectorAll(".grow-bar")[i];
        var w = +b.getAttribute("data-w");
        setTimeout(function () {
          lab.setAttribute("opacity", 1);
          lab.setAttribute("x", x0 + w + 8);
        }, reduce ? 0 : 300 + i * 70);
      });
    });
  }

  function chartUcsd(host) {
    var rows = [
      { name: "Kaymak et al.*", acc: 97.1, sens: 98.4, spec: 99.6 },
      { name: "Hassan et al.*", acc: 98.6, sens: 98.27, spec: 99.6 },
      { name: "FPN-VGG16*", acc: 98.4, sens: 100, spec: 97.4 },
      { name: "KD-OCT Teacher", acc: 98.4, sens: 98.45, spec: 99.47, ours: true },
      { name: "KD-OCT Student", acc: 98.4, sens: 98.40, spec: 99.47, ours: true }
    ];
    var W = 860, H = 250, x0 = 160, x1 = W - 60, y0 = 20, y1 = H - 40;
    var ui = shell(host, W, H);
    var ymin = 96, ymax = 100;
    for (var i = 0; i <= 4; i++) {
      var v = ymin + i;
      var x = x0 + ((v - ymin) / (ymax - ymin)) * (x1 - x0);
      ui.svg.appendChild(el("line", { x1: x, x2: x, y1: y0, y2: y1, stroke: C.grid, "stroke-dasharray": "3 4" }));
      ui.svg.appendChild(el("text", { x: x, y: y1 + 16, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans,sans-serif" }, [v + "%"]));
    }
    ui.svg.appendChild(el("text", { x: (x0 + x1) / 2, y: H - 6, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-family": "Noto Sans,sans-serif" }, ["UCSD Accuracy"]));
    var gH = (y1 - y0) / rows.length;
    var barH = Math.min(22, gH * 0.5);
    rows.forEach(function (r, i) {
      var cy = y0 + gH * (i + 0.5);
      var w = ((r.acc - ymin) / (ymax - ymin)) * (x1 - x0);
      var y = cy - barH / 2;
      ui.svg.appendChild(el("text", { x: x0 - 10, y: cy + 4, "text-anchor": "end", fill: C.ink,
        "font-size": 12, "font-weight": 700, "font-family": "Noto Sans,sans-serif" }, [r.name]));
      var b = el("rect", {
        class: "grow-bar", x: x0, y: y, width: 0, height: barH, rx: 3,
        fill: r.ours ? C.ours : C.gray, "data-w": Math.max(2, w)
      });
      b.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + r.name + "</b><br>Acc " + r.acc.toFixed(1) +
          "% · Sens " + r.sens + "% · Spec " + r.spec + "%", ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(b);
      ui.svg.appendChild(el("text", {
        class: "bar-label", x: x0 + 8, y: cy + 4, fill: C.ink, "font-size": 11,
        "font-weight": 700, "font-family": "Noto Sans,sans-serif", opacity: 0
      }, [r.acc.toFixed(1) + "%"]));
    });
    watch(host, function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var w = +b.getAttribute("data-w");
        b.style.transition = "width 0.85s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.setAttribute("width", w); }, reduce ? 0 : 40 + i * 55);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        var b = host.querySelectorAll(".grow-bar")[i];
        var w = +b.getAttribute("data-w");
        setTimeout(function () {
          lab.setAttribute("opacity", 1);
          lab.setAttribute("x", x0 + w + 8);
        }, reduce ? 0 : 280 + i * 55);
      });
    });
  }

  function revealScene(host, svg) {
    watch(host, function () {
      host.classList.add("is-in");
      var fig = host.closest(".paper-figure");
      if (fig) fig.classList.add("is-in");
      svg.querySelectorAll(".sc-fade").forEach(function (n, i) {
        n.style.transition = "opacity 0.45s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 50 + i * 55);
      });
      svg.querySelectorAll(".sc-stage").forEach(function (n, i) {
        n.style.transition = "opacity 0.4s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 180 + i * 55);
      });
      svg.querySelectorAll(".sc-link").forEach(function (n, i) {
        n.style.transition = "opacity 0.4s ease";
        setTimeout(function () { n.setAttribute("opacity", 1); }, reduce ? 0 : 350 + i * 45);
      });
    });
  }

  var OCT_SRC = "static/images/oct_sample.png?v=4";

  function chip(g, x, y, w, h, label, opts) {
    opts = opts || {};
    var sg = el("g", { class: "sc-stage", opacity: 0 });
    sg.appendChild(el("rect", {
      x: x, y: y, width: w, height: h, rx: opts.rx || 8,
      fill: opts.fill || C.fill, stroke: opts.stroke || C.line, "stroke-width": 1.5,
      "stroke-dasharray": opts.dash || null
    }));
    sg.appendChild(el("text", {
      x: x + w / 2, y: y + h / 2 + 4, "text-anchor": "middle",
      fill: opts.color || C.ink, "font-size": opts.fs || 11, "font-weight": 700,
      "font-family": "Noto Sans,sans-serif"
    }, [label]));
    g.appendChild(sg);
    return { x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
  }

  function octThumb(g, x, y, size, caption) {
    var sg = el("g", { class: "sc-stage", opacity: 0 });
    sg.appendChild(el("rect", {
      x: x - 2, y: y - 2, width: size + 4, height: size + 4, rx: 8,
      fill: "#fff", stroke: C.line, "stroke-width": 1.5
    }));
    var im = el("image", {
      x: x, y: y, width: size, height: size,
      href: OCT_SRC, preserveAspectRatio: "xMidYMid slice"
    });
    im.setAttributeNS("http://www.w3.org/1999/xlink", "href", OCT_SRC);
    sg.appendChild(im);
    if (caption) {
      sg.appendChild(el("text", {
        x: x + size / 2, y: y + size + 15, "text-anchor": "middle", fill: C.muted,
        "font-size": 11, "font-weight": 700, "font-family": "Noto Sans,sans-serif"
      }, [caption]));
    }
    g.appendChild(sg);
    return { x: x, y: y, w: size, h: size, cx: x + size / 2, cy: y + size / 2, r: x + size, b: y + size };
  }

  function arrow(svg, x1, y1, x2, y2) {
    /* keep shaft visible in the gap between rects; tip stops just before target */
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var endTrim = len < 28 ? Math.max(2, len * 0.2) : 8;
    var sx = x1, sy = y1;
    var ex = x2 - ux * endTrim, ey = y2 - uy * endTrim;
    var mid = svg._kdArr || "kdArr";
    svg.appendChild(el("line", {
      x1: sx, y1: sy, x2: ex, y2: ey,
      stroke: C.line, "stroke-width": 2.2, "marker-end": "url(#" + mid + ")",
      class: "sc-link", opacity: 0
    }));
  }

  function arrowPath(svg, d) {
    var mid = svg._kdArr || "kdArr";
    svg.appendChild(el("path", {
      d: d, fill: "none", stroke: C.line, "stroke-width": 2,
      "marker-end": "url(#" + mid + ")", class: "sc-link", opacity: 0
    }));
  }

  /* ---- Fig 2: Data preparation ---- */
  function chartPrep(host) {
    var W = 820, H = 290;
    var ui = shell(host, W, H);
    defsMarkers(ui.svg);

    var frame = el("g", { class: "sc-fade", opacity: 0 });
    frame.appendChild(el("rect", {
      x: 14, y: 14, width: W - 28, height: H - 28, rx: 16,
      fill: "#fff", stroke: C.ours, "stroke-width": 1.6, "stroke-dasharray": "8 6"
    }));
    frame.appendChild(el("text", {
      x: W / 2, y: 42, "text-anchor": "middle", fill: C.ours, "font-size": 18,
      "font-weight": 700, "font-family": "Castoro, Georgia, serif"
    }, ["Data Preparation"]));
    frame.appendChild(el("text", {
      x: W / 2, y: 62, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-weight": 600, "font-family": "Noto Sans,sans-serif"
    }, ["patient-level splits · no leakage"]));
    ui.svg.appendChild(frame);

    var stack = el("g", { class: "sc-stage", opacity: 0 });
    for (var i = 2; i >= 0; i--) {
      var ox = 48 + i * 8, oy = 100 + i * 10;
      stack.appendChild(el("rect", {
        x: ox - 2, y: oy - 2, width: 76, height: 76, rx: 8,
        fill: "#fff", stroke: C.line, "stroke-width": 1.4
      }));
      var im = el("image", {
        x: ox, y: oy, width: 72, height: 72,
        href: OCT_SRC, preserveAspectRatio: "xMidYMid slice"
      });
      im.setAttributeNS("http://www.w3.org/1999/xlink", "href", OCT_SRC);
      stack.appendChild(im);
    }
    stack.appendChild(el("text", {
      x: 92, y: 220, "text-anchor": "middle", fill: C.muted, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif"
    }, ["OCT scans"]));
    ui.svg.appendChild(stack);

    var trainSet = chip(ui.svg, 200, 95, 150, 40, "Training Set", { fill: "#f6e9eb", stroke: C.ours });
    var testSet = chip(ui.svg, 200, 175, 150, 40, "Test Set", { fill: "#f6e9eb", stroke: C.ours });
    arrow(ui.svg, 140, 140, trainSet.x, trainSet.cy);
    arrow(ui.svg, 140, 155, testSet.x, testSet.cy);

    var train = chip(ui.svg, 430, 78, 130, 36, "Train", { fill: "#fff", stroke: C.line, fs: 12 });
    var val = chip(ui.svg, 430, 126, 130, 36, "Validation", { fill: "#fff", stroke: C.line, fs: 12 });
    var test = chip(ui.svg, 430, 175, 130, 36, "Test", { fill: C.ours, color: "#fff", stroke: C.dark, fs: 12 });
    var midX = (trainSet.r + train.x) / 2;
    ui.svg.appendChild(el("line", {
      x1: trainSet.r, y1: trainSet.cy, x2: midX, y2: trainSet.cy,
      stroke: C.line, "stroke-width": 2, class: "sc-link", opacity: 0
    }));
    arrowPath(ui.svg, "M " + midX + " " + trainSet.cy + " L " + midX + " " + train.cy + " L " + train.x + " " + train.cy);
    arrowPath(ui.svg, "M " + midX + " " + trainSet.cy + " L " + midX + " " + val.cy + " L " + val.x + " " + val.cy);
    arrow(ui.svg, testSet.r, testSet.cy, test.x, test.cy);

    revealScene(host, ui.svg);
  }

  /* ---- Fig 3: Augmentation + TTA ---- */
  function chartAugment(host) {
    var W = 980, H = 540;
    var ui = shell(host, W, H);
    defsMarkers(ui.svg);

    var top = el("g", { class: "sc-fade", opacity: 0 });
    top.appendChild(el("rect", {
      x: 14, y: 14, width: W - 28, height: 255, rx: 14,
      fill: "#fff", stroke: C.ours, "stroke-width": 1.5, "stroke-dasharray": "7 5"
    }));
    top.appendChild(el("text", {
      x: W / 2, y: 40, "text-anchor": "middle", fill: C.ours, "font-size": 17,
      "font-weight": 700, "font-family": "Castoro, Georgia, serif"
    }, ["Data Augmentation"]));
    ui.svg.appendChild(top);

    var inImg = octThumb(ui.svg, 28, 58, 52, null);
    var trainBtn = chip(ui.svg, 98, 66, 62, 36, "Train", { fill: C.ours, color: "#fff", stroke: C.dark, fs: 12 });
    arrow(ui.svg, inImg.r, inImg.cy, trainBtn.x, trainBtn.cy);

    var row1 = [
      { t: "Resize 416", w: 78 }, { t: "RandCrop 384", w: 92 }, { t: "RandAugment", w: 90 },
      { t: "Rot ±20°", w: 70 }, { t: "Affine", w: 58 }, { t: "ColorJitter", w: 80 }, { t: "HFlip", w: 52 }
    ];
    var row2 = [
      { t: "VFlip", w: 52 }, { t: "Blur", w: 48 }, { t: "Posterize", w: 72 },
      { t: "ToTensor", w: 70 }, { t: "Erase", w: 54 }, { t: "Normalize", w: 74 }
    ];
    var boxes1 = [], boxes2 = [];
    var tx = 180, gap = 22;
    row1.forEach(function (step) {
      var b = chip(ui.svg, tx, 66, step.w, 32, step.t, {
        fill: step.t === "RandAugment" ? "#edd5d9" : C.fill,
        stroke: step.t === "RandAugment" ? C.ours : C.line, fs: 10
      });
      boxes1.push(b);
      tx += step.w + gap;
    });
    arrow(ui.svg, trainBtn.r, trainBtn.cy, boxes1[0].x, boxes1[0].cy);
    for (var i = 0; i < boxes1.length - 1; i++) {
      arrow(ui.svg, boxes1[i].r, boxes1[i].cy, boxes1[i + 1].x, boxes1[i + 1].cy);
    }

    tx = 180;
    row2.forEach(function (step) {
      var b = chip(ui.svg, tx, 128, step.w, 32, step.t, { fs: 10 });
      boxes2.push(b);
      tx += step.w + gap;
    });
    /* wrap between row1/row2 rects: down from HFlip, across gap, into left of VFlip */
    var last1 = boxes1[boxes1.length - 1];
    var first2 = boxes2[0];
    var wrapMidY = (last1.b + first2.y) / 2;
    var gapX = first2.x - 18;
    arrowPath(ui.svg,
      "M " + last1.cx + " " + last1.b +
      " L " + last1.cx + " " + wrapMidY +
      " L " + gapX + " " + wrapMidY +
      " L " + gapX + " " + first2.cy +
      " L " + first2.x + " " + first2.cy
    );
    for (i = 0; i < boxes2.length - 1; i++) {
      arrow(ui.svg, boxes2[i].r, boxes2[i].cy, boxes2[i + 1].x, boxes2[i + 1].cy);
    }
    var outImg = octThumb(ui.svg, 880, 70, 56, null);
    ui.svg.appendChild(el("text", {
      x: outImg.cx, y: outImg.y - 8, "text-anchor": "middle", fill: C.muted,
      "font-size": 11, "font-weight": 700, "font-family": "Noto Sans,sans-serif",
      class: "sc-fade", opacity: 0
    }, ["384×384"]));
    var last2 = boxes2[boxes2.length - 1];
    arrowPath(ui.svg,
      "M " + last2.r + " " + last2.cy +
      " L " + (outImg.x - 16) + " " + last2.cy +
      " L " + (outImg.x - 16) + " " + outImg.cy +
      " L " + outImg.x + " " + outImg.cy
    );

    var ra = el("g", { class: "sc-stage", opacity: 0 });
    ra.appendChild(el("rect", {
      x: 180, y: 162, width: 560, height: 34, rx: 8,
      fill: "#fbf5f6", stroke: C.line, "stroke-width": 1.2
    }));
    ra.appendChild(el("text", {
      x: 460, y: 184, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-weight": 600, "font-family": "Noto Sans,sans-serif"
    }, ["RandAugment: Brightness · Contrast · Saturation · Sharpness · Rotate · Translate"]));
    ui.svg.appendChild(ra);

    var valBtn = chip(ui.svg, 28, 212, 88, 34, "Validation", { fill: "#fff", stroke: C.line, fs: 11 });
    var resize = chip(ui.svg, 140, 212, 100, 34, "Resize 384", { fs: 11 });
    var toTen = chip(ui.svg, 700, 212, 90, 34, "ToTensor", { fs: 11 });
    var norm = chip(ui.svg, 820, 212, 90, 34, "Normalize", { fs: 11 });
    arrow(ui.svg, valBtn.r, valBtn.cy, resize.x, resize.cy);
    (function () {
      var mid = ui.svg._kdArr || "kdArr";
      var x1 = resize.r + 2, y = resize.cy, x2 = toTen.x - 6;
      ui.svg.appendChild(el("line", {
        x1: x1, y1: y, x2: x2, y2: y,
        stroke: C.line, "stroke-width": 2, "stroke-dasharray": "6 5",
        "marker-end": "url(#" + mid + ")", class: "sc-link", opacity: 0
      }));
    })();
    arrow(ui.svg, toTen.r, toTen.cy, norm.x, norm.cy);
    ui.svg.appendChild(el("text", {
      x: (resize.r + toTen.x) / 2, y: resize.cy - 12, "text-anchor": "middle", fill: C.muted,
      "font-size": 10, "font-weight": 700, "font-family": "Noto Sans,sans-serif",
      class: "sc-fade", opacity: 0
    }, ["skip heavy augs"]));

    /* TTA */
    var bot = el("g", { class: "sc-fade", opacity: 0 });
    bot.appendChild(el("rect", {
      x: 14, y: 288, width: W - 28, height: 232, rx: 14,
      fill: "#fff", stroke: C.ours, "stroke-width": 1.5, "stroke-dasharray": "7 5"
    }));
    bot.appendChild(el("text", {
      x: W / 2, y: 314, "text-anchor": "middle", fill: C.ours, "font-size": 17,
      "font-weight": 700, "font-family": "Castoro, Georgia, serif"
    }, ["Test-Time Augmentation"]));
    ui.svg.appendChild(bot);

    var tIn = octThumb(ui.svg, 36, 350, 52, null);
    var tBtn = chip(ui.svg, 36, 420, 52, 28, "Test", { fill: C.ours, color: "#fff", stroke: C.dark, fs: 11 });

    var tta = [
      "Resize · ToTensor · Normalize",
      "Resize · HFlip · ToTensor · Normalize",
      "Resize · VFlip · ToTensor · Normalize",
      "Resize · CenterCrop · ToTensor · Normalize",
      "Resize · Rot ±5° · ToTensor · Normalize"
    ];
    var tBoxes = [];
    tta.forEach(function (lab, i) {
      var y = 338 + i * 34;
      tBoxes.push(chip(ui.svg, 160, y, 540, 28, lab, { fs: 11, fill: i === 0 ? "#f6e9eb" : "#fff" }));
    });
    var forkX = 130;
    var forkY = (tBoxes[0].cy + tBoxes[tBoxes.length - 1].cy) / 2;
    arrow(ui.svg, tIn.r, tIn.cy, forkX, forkY);
    ui.svg.appendChild(el("line", {
      x1: forkX, y1: tBoxes[0].cy, x2: forkX, y2: tBoxes[tBoxes.length - 1].cy,
      stroke: C.line, "stroke-width": 2, class: "sc-link", opacity: 0
    }));
    tBoxes.forEach(function (b) {
      arrow(ui.svg, forkX, b.cy, b.x, b.cy);
    });
    ui.svg.appendChild(el("text", {
      x: forkX, y: tBoxes[0].cy - 10, "text-anchor": "middle", fill: C.soft,
      "font-size": 10, "font-weight": 800, "font-family": "Noto Sans,sans-serif",
      class: "sc-fade", opacity: 0
    }, ["OR"]));
    var railX = 720;
    tBoxes.forEach(function (b) {
      ui.svg.appendChild(el("line", {
        x1: b.r, y1: b.cy, x2: railX, y2: b.cy,
        stroke: C.line, "stroke-width": 2, class: "sc-link", opacity: 0
      }));
    });
    ui.svg.appendChild(el("line", {
      x1: railX, y1: tBoxes[0].cy, x2: railX, y2: tBoxes[tBoxes.length - 1].cy,
      stroke: C.line, "stroke-width": 2, class: "sc-link", opacity: 0
    }));
    var tOut = octThumb(ui.svg, 780, 368, 68, null);
    arrow(ui.svg, railX, (tBoxes[0].cy + tBoxes[tBoxes.length - 1].cy) / 2, tOut.x, tOut.cy);
    ui.svg.appendChild(el("text", {
      x: tOut.cx, y: tOut.b + 16, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif", class: "sc-fade", opacity: 0
    }, ["384×384 ensemble"]));

    revealScene(host, ui.svg);
  }

  /* ---- Fig 4: Teacher model training ---- */
  function chartTeacher(host) {
    var W = 1000, H = 470;
    var ui = shell(host, W, H);
    defsMarkers(ui.svg);

    var frame = el("g", { class: "sc-fade", opacity: 0 });
    frame.appendChild(el("rect", {
      x: 12, y: 12, width: W - 24, height: H - 24, rx: 16,
      fill: "#fff", stroke: C.ours, "stroke-width": 1.6, "stroke-dasharray": "8 6"
    }));
    frame.appendChild(el("text", {
      x: W / 2, y: 40, "text-anchor": "middle", fill: C.ours, "font-size": 18,
      "font-weight": 700, "font-family": "Castoro, Georgia, serif"
    }, ["Teacher Model Training"]));
    ui.svg.appendChild(frame);

    var tin = octThumb(ui.svg, 28, 78, 68, null);
    ui.svg.appendChild(el("text", {
      x: 62, y: 72, "text-anchor": "middle", fill: C.muted, "font-size": 11,
      "font-weight": 700, "font-family": "Noto Sans,sans-serif", class: "sc-fade", opacity: 0
    }, ["384×384"]));
    var inet = chip(ui.svg, 130, 90, 110, 40, "ImageNet", { fill: "#edd5d9", stroke: C.ours, fs: 12 });
    arrow(ui.svg, tin.r, tin.cy, inet.x, inet.cy);
    ui.svg.appendChild(el("text", {
      x: inet.cx, y: inet.b + 14, "text-anchor": "middle", fill: C.muted, "font-size": 10,
      "font-weight": 600, "font-family": "Noto Sans,sans-serif", class: "sc-fade", opacity: 0
    }, ["FCMAE 22K/1K"]));

    var stages = [
      { name: "Stage 1 · 3×", dim: "96×96×192", exp: "192→768", x: 280, y: 58 },
      { name: "Stage 2 · 3×", dim: "48×48×384", exp: "384→1536", x: 520, y: 58 },
      { name: "Stage 3 · 27×", dim: "24×24×768", exp: "768→3072", x: 280, y: 210 },
      { name: "Stage 4 · 3×", dim: "12×12×1536", exp: "1536→6144", x: 520, y: 210 }
    ];
    var stageBoxes = [];

    stages.forEach(function (s, si) {
      var g = el("g", { class: "sc-stage", opacity: 0 });
      g.appendChild(el("rect", {
        x: s.x, y: s.y, width: 210, height: 128, rx: 12,
        fill: si === 3 ? "#fff8f9" : "#fff",
        stroke: C.ours, "stroke-width": 1.5, "stroke-dasharray": "6 4"
      }));
      g.appendChild(el("text", {
        x: s.x + 105, y: s.y + 20, "text-anchor": "middle", fill: C.ours,
        "font-size": 12, "font-weight": 700, "font-family": "Castoro, Georgia, serif"
      }, [s.name]));
      g.appendChild(el("text", {
        x: s.x + 105, y: s.y + 38, "text-anchor": "middle", fill: C.muted,
        "font-size": 10, "font-weight": 600, "font-family": "Noto Sans,sans-serif"
      }, [s.dim]));

      var ops = ["DW 7×7", "LN", "Linear↑", "GELU", "GRN", "Linear↓"];
      ops.forEach(function (op, oi) {
        var ox = s.x + 12 + (oi % 3) * 62;
        var oy = s.y + 50 + Math.floor(oi / 3) * 32;
        var isGrn = op === "GRN";
        g.appendChild(el("rect", {
          x: ox, y: oy, width: 56, height: 24, rx: 6,
          fill: isGrn ? C.ours : C.fill, stroke: isGrn ? C.dark : C.line, "stroke-width": 1.2
        }));
        g.appendChild(el("text", {
          x: ox + 28, y: oy + 16, "text-anchor": "middle",
          fill: isGrn ? "#fff" : C.ink, "font-size": 9, "font-weight": 700,
          "font-family": "Noto Sans,sans-serif"
        }, [op]));
      });
      g.appendChild(el("text", {
        x: s.x + 105, y: s.y + 120, "text-anchor": "middle", fill: C.muted,
        "font-size": 9, "font-weight": 600, "font-family": "Noto Sans,sans-serif"
      }, [s.exp + " + residual"]));
      ui.svg.appendChild(g);
      stageBoxes.push({ x: s.x, y: s.y, w: 210, h: 128, cx: s.x + 105, cy: s.y + 64, r: s.x + 210, b: s.y + 128 });
    });

    arrow(ui.svg, inet.r, inet.cy, stageBoxes[0].x, stageBoxes[0].cy);
    arrow(ui.svg, stageBoxes[0].r, stageBoxes[0].cy, stageBoxes[1].x, stageBoxes[1].cy);
    arrow(ui.svg, stageBoxes[1].cx, stageBoxes[1].b, stageBoxes[3].cx, stageBoxes[3].y);
    arrow(ui.svg, stageBoxes[3].x, stageBoxes[3].cy, stageBoxes[2].r, stageBoxes[2].cy);
    arrow(ui.svg, stageBoxes[0].cx, stageBoxes[0].b, stageBoxes[2].cx, stageBoxes[2].y);

    var pool = chip(ui.svg, 780, 78, 90, 32, "AvgPool", { fs: 12 });
    var fc = chip(ui.svg, 770, 128, 110, 32, "FC 1536→3", { fs: 11, fill: "#edd5d9", stroke: C.ours });
    arrowPath(ui.svg,
      "M " + stageBoxes[3].r + " " + stageBoxes[3].cy +
      " L " + (stageBoxes[3].r + 20) + " " + stageBoxes[3].cy +
      " L " + (stageBoxes[3].r + 20) + " " + pool.cy +
      " L " + pool.x + " " + pool.cy
    );
    arrow(ui.svg, pool.cx, pool.b, fc.cx, fc.y);

    var classes = ["NORMAL", "DRUSEN", "CNV"].map(function (lab, i) {
      return chip(ui.svg, 910, 70 + i * 42, 70, 34, lab, {
        fill: C.ours, color: "#fff", stroke: C.dark, fs: 10
      });
    });
    classes.forEach(function (c) {
      arrow(ui.svg, fc.r, fc.cy, c.x, c.cy);
    });

    chip(ui.svg, 40, 390, 120, 36, "Focal Loss", { fill: "#edd5d9", stroke: C.ours, fs: 12 });
    chip(ui.svg, 180, 390, 80, 36, "SWA", { fill: "#edd5d9", stroke: C.ours, fs: 12 });
    chip(ui.svg, 280, 390, 160, 36, "Heavy Aug + TTA", { fill: "#edd5d9", stroke: C.ours, fs: 12 });
    ui.svg.appendChild(el("text", {
      x: 520, y: 412, fill: C.muted, "font-size": 11, "font-weight": 600,
      "font-family": "Noto Sans,sans-serif", class: "sc-fade", opacity: 0
    }, ["ConvNeXtV2-Large teacher · frozen later for distill"]));

    revealScene(host, ui.svg);
  }

  var map = {
    blocks: chartBlocks,
    kd: chartKd,
    prep: chartPrep,
    augment: chartAugment,
    teacher: chartTeacher,
    results: chartResults,
    params: chartParams,
    ucsd: chartUcsd
  };
  function init() {
    document.querySelectorAll("[data-chart]").forEach(function (node) {
      var fn = map[node.getAttribute("data-chart")];
      if (fn) fn(node);
    });
    document.querySelectorAll("[data-count]").forEach(countUp);
    var factIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        factIo.unobserve(e.target);
      });
    }, { threshold: 0.2 });
    document.querySelectorAll("[data-fact]").forEach(function (el) {
      factIo.observe(el);
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 20) {
        el.classList.add("is-in");
        factIo.unobserve(el);
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
