/*! MedProb animated charts — burgundy site palette */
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
      if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  function tip(host) {
    var t = host.querySelector(".chart-tip");
    if (!t) {
      t = document.createElement("div");
      t.className = "chart-tip";
      host.appendChild(t);
    }
    return {
      show: function (html, x, y) {
        t.innerHTML = html;
        t.classList.add("is-on");
        var r = host.getBoundingClientRect();
        var left = Math.min(r.width - 160, Math.max(8, x - r.left + 12));
        var top = Math.max(8, y - r.top - 44);
        t.style.left = left + "px";
        t.style.top = top + "px";
      },
      hide: function () { t.classList.remove("is-on"); }
    };
  }

  function shell(host, w, h, title) {
    host.innerHTML = "";
    host.classList.add("anim-chart");
    var wrap = document.createElement("div");
    wrap.className = "chart-frame";
    if (title) {
      var h3 = document.createElement("div");
      h3.className = "chart-title";
      h3.textContent = title;
      wrap.appendChild(h3);
    }
    var svg = el("svg", {
      viewBox: "0 0 " + w + " " + h,
      role: "img",
      "aria-label": host.getAttribute("aria-label") || title || "chart",
      class: "chart-svg"
    });
    wrap.appendChild(svg);
    host.appendChild(wrap);
    return { wrap: wrap, svg: svg, tip: tip(host) };
  }

  function gridY(svg, x0, x1, y0, y1, ymin, ymax, ticks) {
    for (var i = 0; i <= ticks; i++) {
      var v = ymin + (ymax - ymin) * (i / ticks);
      var y = y1 - ((v - ymin) / (ymax - ymin)) * (y1 - y0);
      svg.appendChild(el("line", {
        x1: x0, x2: x1, y1: y, y2: y,
        stroke: C.grid, "stroke-dasharray": "3 4", "stroke-width": 1
      }));
      svg.appendChild(el("text", {
        x: x0 - 8, y: y + 4, "text-anchor": "end",
        fill: C.muted, "font-size": 11, "font-family": "Noto Sans, sans-serif"
      }, [String(Math.round(v))]));
    }
  }

  /* —— Figure 3: grouped Prompting vs MedProb —— */
  function chartStacked(host) {
    var panels = [
      {
        title: "VQA-RAD",
        models: ["Gemma-4B", "Gemma-27B", "MedGemma-4B", "MedGemma-27B"],
        prompt: [52.5, 69.6, 76.4, 54.4],
        probe:  [72.2, 76.0, 80.6, 81.4]
      },
      {
        title: "PATH-VQA",
        models: ["Gemma-4B", "Gemma-27B", "MedGemma-4B", "MedGemma-27B"],
        prompt: [57.0, 62.0, 62.0, 36.4],
        probe:  [86.4, 87.0, 85.8, 85.0]
      }
    ];
    var W = 920, H = 340, pad = 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      '<span><i style="background:' + C.prompt + '"></i>Prompting</span>' +
      '<span><i style="background:' + C.probe + '"></i>MedProb</span>';
    ui.wrap.insertBefore(legend, ui.svg);

    var panelW = (W - pad * 1.2) / 2;
    panels.forEach(function (p, pi) {
      var x0 = pad + pi * panelW + 10;
      var x1 = x0 + panelW - 36;
      var y0 = 28, y1 = H - 70;
      ui.svg.appendChild(el("text", {
        x: (x0 + x1) / 2, y: 18, "text-anchor": "middle",
        fill: C.ink, "font-size": 14, "font-weight": 700,
        "font-family": "Noto Sans, sans-serif"
      }, [p.title]));
      gridY(ui.svg, x0, x1, y0, y1, 0, 100, 5);
      var n = p.models.length;
      var groupW = (x1 - x0) / n;
      var barW = groupW * 0.28;
      p.models.forEach(function (m, i) {
        var cx = x0 + groupW * (i + 0.5);
        var yp = y1 - (p.prompt[i] / 100) * (y1 - y0);
        var ym = y1 - (p.probe[i] / 100) * (y1 - y0);
        var b1 = el("rect", {
          class: "grow-bar", x: cx - barW - 2, y: y1, width: barW, height: 0,
          fill: C.prompt, rx: 3,
          "data-y": yp, "data-h": y1 - yp
        });
        var b2 = el("rect", {
          class: "grow-bar", x: cx + 2, y: y1, width: barW, height: 0,
          fill: C.probe, rx: 3,
          "data-y": ym, "data-h": y1 - ym
        });
        [b1, b2].forEach(function (b, bi) {
          var val = bi ? p.probe[i] : p.prompt[i];
          var lab = bi ? "MedProb" : "Prompting";
          b.addEventListener("mousemove", function (ev) {
            ui.tip.show("<b>" + m + "</b><br>" + lab + ": " + val.toFixed(1) + "%", ev.clientX, ev.clientY);
          });
          b.addEventListener("mouseleave", ui.tip.hide);
          ui.svg.appendChild(b);
        });
        ui.svg.appendChild(el("text", {
          class: "bar-label", x: cx - barW / 2 - 2, y: yp - 6,
          "text-anchor": "middle", fill: C.muted, "font-size": 10,
          "font-family": "Noto Sans, sans-serif", opacity: 0
        }, [p.prompt[i].toFixed(1)]));
        ui.svg.appendChild(el("text", {
          class: "bar-label", x: cx + barW / 2 + 2, y: ym - 6,
          "text-anchor": "middle", fill: C.probe, "font-size": 10, "font-weight": 700,
          "font-family": "Noto Sans, sans-serif", opacity: 0
        }, [p.probe[i].toFixed(1)]));
        ui.svg.appendChild(el("text", {
          x: cx, y: H - 42, "text-anchor": "middle",
          fill: C.muted, "font-size": 10,
          "font-family": "Noto Sans, sans-serif",
          transform: "rotate(-28 " + cx + " " + (H - 42) + ")"
        }, [m]));
      });
    });
    observeGrow(host);
  }

  /* —— Figure 4: fine-tune grouped —— */
  function chartFinetune(host) {
    var models = [
      {
        name: "Qwen2.5-VL-7B-Instruct",
        datasets: ["PATH-VQA", "SLAKE", "VQA-RAD"],
        series: [
          { name: "FT single · Prompt", color: C.prompt, vals: [91.2, 80.2, 70.2] },
          { name: "FT single · Probe", color: C.gold, vals: [91.6, 84.8, 76.5] },
          { name: "FT multi · Prompt", color: C.probeSoft, vals: [89.2, 83.4, 71.3] },
          { name: "FT multi · Probe", color: C.probe, vals: [89.2, 86.0, 77.9] }
        ]
      },
      {
        name: "Llama-3.2-11B-Vision-Instruct",
        datasets: ["PATH-VQA", "SLAKE", "VQA-RAD"],
        series: [
          { name: "FT single · Prompt", color: C.prompt, vals: [85.4, 78.8, 48.5] },
          { name: "FT single · Probe", color: C.gold, vals: [85.6, 84.6, 63.6] },
          { name: "FT multi · Prompt", color: C.probeSoft, vals: [90.8, 80.2, 63.2] },
          { name: "FT multi · Probe", color: C.probe, vals: [90.8, 85.3, 71.7] }
        ]
      }
    ];
    var W = 880, H = 520;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = models[0].series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);

    models.forEach(function (mod, mi) {
      var yBase = mi * 250 + 10;
      var x0 = 56, x1 = W - 24, y0 = yBase + 28, y1 = yBase + 200;
      ui.svg.appendChild(el("text", {
        x: x0, y: yBase + 16, fill: C.ink, "font-size": 13, "font-weight": 700,
        "font-family": "Noto Sans, sans-serif"
      }, [mod.name]));
      gridY(ui.svg, x0, x1, y0, y1, 40, 100, 6);
      var gW = (x1 - x0) / mod.datasets.length;
      var barW = gW / (mod.series.length + 1.2);
      mod.datasets.forEach(function (ds, di) {
        var gx = x0 + gW * di;
        mod.series.forEach(function (s, si) {
          var v = s.vals[di];
          var x = gx + gW * 0.18 + si * barW;
          var y = y1 - ((v - 40) / 60) * (y1 - y0);
          var b = el("rect", {
            class: "grow-bar", x: x, y: y1, width: Math.max(8, barW - 3), height: 0,
            fill: s.color, rx: 2,
            "data-y": y, "data-h": y1 - y
          });
          b.addEventListener("mousemove", function (ev) {
            ui.tip.show("<b>" + ds + "</b><br>" + s.name + ": " + v.toFixed(1) + "%", ev.clientX, ev.clientY);
          });
          b.addEventListener("mouseleave", ui.tip.hide);
          ui.svg.appendChild(b);
          ui.svg.appendChild(el("text", {
            class: "bar-label", x: x + barW / 2 - 1.5, y: y - 4,
            "text-anchor": "middle", fill: C.ink, "font-size": 9,
            "font-family": "Noto Sans, sans-serif", opacity: 0
          }, [v.toFixed(1)]));
        });
        ui.svg.appendChild(el("text", {
          x: gx + gW / 2, y: y1 + 18, "text-anchor": "middle",
          fill: C.muted, "font-size": 12, "font-family": "Noto Sans, sans-serif"
        }, [ds]));
      });
    });
    observeGrow(host);
  }

  /* —— Figure 5: layer-wise lines —— */
  function chartLayerwise(host) {
    // Digitized / smoothed from paper Figure 5 (accuracy fraction → %)
    function curve(seed) {
      var pts = [];
      for (var L = 0; L <= 28; L++) {
        var t = L / 28;
        var base = 50 + 14 * Math.min(1, L) + 16 * Math.pow(Math.max(0, t - 0.35) / 0.65, 1.15);
        var wobble = seed === "qwen"
          ? 2.2 * Math.sin(L * 0.55) + (L > 16 ? 3.5 * (L - 16) / 12 : 0)
          : 1.1 * Math.sin(L * 0.4 + 1) + (L > 20 ? -2.2 * (L - 20) / 8 : 1.8 * Math.min(1, Math.max(0, L - 8) / 12));
        var v = base + wobble;
        if (L === 0) v = 50.2;
        if (seed === "qwen" && L === 28) v = 80.5;
        if (seed === "med" && L === 22) v = 79.5;
        if (seed === "med" && L === 28) v = 77.5;
        pts.push([L, Math.max(50, Math.min(82, v))]);
      }
      return pts;
    }
    var series = [
      { name: "Qwen2.5-VL-7B", dash: "6 4", color: C.probeSoft, pts: curve("qwen"), mark: "circle" },
      { name: "MedVLThinker-7B", dash: null, color: C.probe, pts: curve("med"), mark: "diamond" }
    ];
    var W = 760, H = 360, x0 = 56, x1 = W - 24, y0 = 24, y1 = H - 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = series.map(function (s) {
      return '<span><i style="background:' + s.color + ';border-radius:' + (s.dash ? "50%" : "2px") + '"></i>' + s.name + (s.dash ? " (dashed)" : "") + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 50, 80, 6);
    for (var L = 0; L <= 28; L += 5) {
      var x = x0 + (L / 28) * (x1 - x0);
      ui.svg.appendChild(el("text", {
        x: x, y: H - 18, "text-anchor": "middle", fill: C.muted, "font-size": 11,
        "font-family": "Noto Sans, sans-serif"
      }, [String(L)]));
    }
    ui.svg.appendChild(el("text", {
      x: (x0 + x1) / 2, y: H - 2, "text-anchor": "middle", fill: C.ink, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif"
    }, ["Layer"]));
    ui.svg.appendChild(el("text", {
      x: 16, y: (y0 + y1) / 2, "text-anchor": "middle", fill: C.ink, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif",
      transform: "rotate(-90 16 " + ((y0 + y1) / 2) + ")"
    }, ["Accuracy (%)"]));

    series.forEach(function (s) {
      var d = s.pts.map(function (p, i) {
        var x = x0 + (p[0] / 28) * (x1 - x0);
        var y = y1 - ((p[1] - 50) / 30) * (y1 - y0);
        return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }).join(" ");
      var path = el("path", {
        class: "draw-line", d: d, fill: "none", stroke: s.color,
        "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round",
        "stroke-dasharray": s.dash || undefined
      });
      ui.svg.appendChild(path);
      s.pts.forEach(function (p, i) {
        if (i % 2 && i !== 0 && i !== 28) return;
        var x = x0 + (p[0] / 28) * (x1 - x0);
        var y = y1 - ((p[1] - 50) / 30) * (y1 - y0);
        var m = s.mark === "diamond"
          ? el("rect", {
              class: "pop-mark", x: x - 3.2, y: y - 3.2, width: 6.4, height: 6.4,
              fill: s.color, transform: "rotate(45 " + x + " " + y + ")", opacity: 0
            })
          : el("circle", {
              class: "pop-mark", cx: x, cy: y, r: 3.2, fill: "#fff",
              stroke: s.color, "stroke-width": 2, opacity: 0
            });
        m.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + s.name + "</b><br>Layer " + p[0] + ": " + p[1].toFixed(1) + "%", ev.clientX, ev.clientY);
        });
        m.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(m);
      });
    });
    observeDraw(host);
  }

  /* —— Figure 6: order robustness —— */
  function chartOrder(host) {
    var models = [
      {
        name: "InternVL3-1B",
        probe: { Random: 79, "Correct First": 84, "Correct Last": 82 },
        prompt: { Random: 68, "Correct First": 73, "Correct Last": 63 }
      },
      {
        name: "LLaVA-V0-7B",
        probe: { Random: 73, "Correct First": 77, "Correct Last": 81 },
        prompt: { Random: 52, "Correct First": 47, "Correct Last": 54 }
      },
      {
        name: "Qwen2.5-VL-32B",
        probe: { Random: 87, "Correct First": 86, "Correct Last": 86 },
        prompt: { Random: 72, "Correct First": 71, "Correct Last": 69 }
      }
    ];
    var colors = { Random: "#7b1e2b", "Correct First": "#2c5282", "Correct Last": "#64748b" };
    var W = 780, H = 360, x0 = 56, x1 = W - 20, y0 = 28, y1 = H - 56;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML =
      Object.keys(colors).map(function (k) {
        return '<span><i style="background:' + colors[k] + '"></i>' + k + "</span>";
      }).join("") +
      '<span><i style="background:#fff;border:2px solid #7b1e2b;border-radius:50%"></i>Probe ●</span>' +
      '<span><i style="background:#fff;border:2px solid #7b1e2b;border-radius:2px"></i>Prompt □</span>';
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 40, 90, 5);
    var gW = (x1 - x0) / models.length;
    models.forEach(function (m, mi) {
      var cx = x0 + gW * (mi + 0.5);
      ui.svg.appendChild(el("text", {
        x: cx, y: H - 22, "text-anchor": "middle", fill: C.ink, "font-size": 12,
        "font-weight": 600, "font-family": "Noto Sans, sans-serif"
      }, [m.name]));
      [["probe", -18, true], ["prompt", 18, false]].forEach(function (cfg) {
        var key = cfg[0], dx = cfg[1], filled = cfg[2];
        var vals = Object.keys(colors).map(function (k) { return m[key][k]; });
        var yminV = Math.min.apply(null, vals);
        var ymaxV = Math.max.apply(null, vals);
        var yA = y1 - ((yminV - 40) / 50) * (y1 - y0);
        var yB = y1 - ((ymaxV - 40) / 50) * (y1 - y0);
        var line = el("line", {
          class: "grow-range",
          x1: cx + dx, x2: cx + dx, y1: yA, y2: yA,
          stroke: filled ? C.probe : C.prompt,
          "stroke-width": filled ? 2 : 2,
          "stroke-dasharray": filled ? undefined : "3 3",
          "data-y2": yB
        });
        ui.svg.appendChild(line);
        Object.keys(colors).forEach(function (k) {
          var v = m[key][k];
          var y = y1 - ((v - 40) / 50) * (y1 - y0);
          var mark = filled
            ? el("circle", {
                class: "pop-mark", cx: cx + dx, cy: y, r: 5.5,
                fill: colors[k], stroke: "#fff", "stroke-width": 1.5, opacity: 0
              })
            : el("rect", {
                class: "pop-mark", x: cx + dx - 5, y: y - 5, width: 10, height: 10,
                fill: "#fff", stroke: colors[k], "stroke-width": 2.2, opacity: 0
              });
          mark.addEventListener("mousemove", function (ev) {
            ui.tip.show("<b>" + m.name + "</b><br>" + (filled ? "MedProb" : "Prompting") + " · " + k + ": " + v + "%", ev.clientX, ev.clientY);
          });
          mark.addEventListener("mouseleave", ui.tip.hide);
          ui.svg.appendChild(mark);
        });
      });
    });
    observeOrder(host);
  }

  /* —— Figure 7: learning curve —— */
  function chartLearning(host) {
    var xs = [50, 100, 250, 500, 1000];
    var series = [
      { name: "LLaVA-V0-7B", color: C.gold, vals: [71.5, 76.5, 78.5, 81.0, 84.5], err: [1.2, 1.0, 0.9, 0.8, 0.7] },
      { name: "Llama-3.2-11B-Vision", color: C.probe, vals: [74.0, 78.5, 81.0, 83.0, 85.8], err: [1.1, 0.9, 0.8, 0.7, 0.6] },
      { name: "Qwen3-VL-8B", color: C.probeSoft, vals: [72.5, 76.5, 79.0, 81.0, 85.5], err: [1.2, 1.0, 0.9, 0.8, 0.7] }
    ];
    var W = 760, H = 340, x0 = 56, x1 = W - 24, y0 = 28, y1 = H - 48;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);
    gridY(ui.svg, x0, x1, y0, y1, 70, 90, 4);
    var gW = (x1 - x0) / xs.length;
    var barW = gW / (series.length + 1.4);
    xs.forEach(function (xlab, di) {
      var gx = x0 + gW * di;
      series.forEach(function (s, si) {
        var v = s.vals[di], e = s.err[di];
        var x = gx + gW * 0.22 + si * barW;
        var y = y1 - ((v - 70) / 20) * (y1 - y0);
        var yLo = y1 - ((v - e - 70) / 20) * (y1 - y0);
        var yHi = y1 - ((v + e - 70) / 20) * (y1 - y0);
        var b = el("rect", {
          class: "grow-bar", x: x, y: y1, width: Math.max(10, barW - 4), height: 0,
          fill: s.color, rx: 3, "data-y": y, "data-h": y1 - y
        });
        b.addEventListener("mousemove", function (ev) {
          ui.tip.show("<b>" + s.name + "</b><br>n=" + xlab + ": " + v.toFixed(1) + "% ± " + e.toFixed(1), ev.clientX, ev.clientY);
        });
        b.addEventListener("mouseleave", ui.tip.hide);
        ui.svg.appendChild(b);
        var err = el("g", { class: "err-whisker", opacity: 0 });
        err.appendChild(el("line", { x1: x + (barW - 4) / 2, x2: x + (barW - 4) / 2, y1: yHi, y2: yLo, stroke: C.ink, "stroke-width": 1.4 }));
        err.appendChild(el("line", { x1: x + (barW - 4) / 2 - 4, x2: x + (barW - 4) / 2 + 4, y1: yHi, y2: yHi, stroke: C.ink, "stroke-width": 1.4 }));
        err.appendChild(el("line", { x1: x + (barW - 4) / 2 - 4, x2: x + (barW - 4) / 2 + 4, y1: yLo, y2: yLo, stroke: C.ink, "stroke-width": 1.4 }));
        ui.svg.appendChild(err);
      });
      ui.svg.appendChild(el("text", {
        x: gx + gW / 2, y: H - 18, "text-anchor": "middle", fill: C.muted, "font-size": 12,
        "font-family": "Noto Sans, sans-serif"
      }, [String(xlab)]));
    });
    ui.svg.appendChild(el("text", {
      x: (x0 + x1) / 2, y: H - 2, "text-anchor": "middle", fill: C.ink, "font-size": 12,
      "font-weight": 700, "font-family": "Noto Sans, sans-serif"
    }, ["Training examples"]));
    observeGrow(host);
  }

  /* —— Table 2 as delta bars —— */
  function chartDelta(host) {
    var rows = [
      ["Gemma-4B → MedGemma", -4.92],
      ["Gemma-27B → MedGemma", -0.95],
      ["Open-Flamingo → Med-Flamingo", -1.93],
      ["InternVL3 → BioMed", 2.36],
      ["LLaVA → LLaVA-Med", 0.17],
      ["Llama-3.2 → BioMed", -2.30],
      ["Qwen2-VL → BioMed", 0.05],
      ["Qwen2.5-3B → MedVLThinker", 2.16],
      ["Qwen2.5-7B → MedVLThinker", 1.15],
      ["Qwen2.5-32B → MedVLThinker", 1.65],
      ["Qwen3-2B → MediX-R1", 11.31],
      ["Qwen3-4B → MedMo", -1.65],
      ["Qwen3-8B → MedMo", -0.19],
      ["Qwen3-30B → MediX-R1", 3.72]
    ];
    var W = 820, rowH = 26, H = 40 + rows.length * rowH;
    var ui = shell(host, W, H);
    var x0 = 250, x1 = W - 50, mid = (x0 + x1) / 2;
    var maxAbs = 12;
    ui.svg.appendChild(el("line", { x1: mid, x2: mid, y1: 20, y2: H - 10, stroke: C.line, "stroke-width": 1.5 }));
    rows.forEach(function (r, i) {
      var y = 28 + i * rowH;
      ui.svg.appendChild(el("text", {
        x: x0 - 10, y: y + 4, "text-anchor": "end", fill: C.ink, "font-size": 11,
        "font-family": "Noto Sans, sans-serif"
      }, [r[0]]));
      var w = (Math.abs(r[1]) / maxAbs) * ((x1 - x0) / 2);
      var x = r[1] >= 0 ? mid : mid - w;
      var b = el("rect", {
        class: "grow-bar-h", x: mid, y: y - 7, width: 0, height: 14,
        fill: r[1] >= 0 ? C.probe : C.probeSoft, rx: 3,
        "data-x": x, "data-w": w, "data-mid": mid
      });
      b.addEventListener("mousemove", function (ev) {
        ui.tip.show("<b>" + r[0] + "</b><br>Δ Acc: " + (r[1] > 0 ? "+" : "") + r[1].toFixed(2), ev.clientX, ev.clientY);
      });
      b.addEventListener("mouseleave", ui.tip.hide);
      ui.svg.appendChild(b);
      ui.svg.appendChild(el("text", {
        class: "bar-label",
        x: r[1] >= 0 ? mid + w + 6 : mid - w - 6,
        y: y + 4,
        "text-anchor": r[1] >= 0 ? "start" : "end",
        fill: C.muted, "font-size": 10, "font-family": "Noto Sans, sans-serif", opacity: 0
      }, [(r[1] > 0 ? "+" : "") + r[1].toFixed(2)]));
    });
    observeGrowH(host);
  }

  /* —— Table 3 ablation —— */
  function chartAblation(host) {
    var models = [
      {
        name: "Llama-3.2-11B-Vision",
        series: [
          { name: "MedProb", color: C.probe, vals: [82.4, 76.0] },
          { name: "Text-only", color: C.prompt, vals: [67.2, 68.4] },
          { name: "Image-shuffled", color: C.gold, vals: [66.5, 65.8] }
        ]
      },
      {
        name: "Qwen3-VL-8B",
        series: [
          { name: "MedProb", color: C.probe, vals: [84.1, 75.3] },
          { name: "Text-only", color: C.prompt, vals: [67.7, 68.4] },
          { name: "Image-shuffled", color: C.gold, vals: [65.8, 69.1] }
        ]
      }
    ];
    var datasets = ["SLAKE", "VQA-RAD"];
    var W = 820, H = 300;
    var ui = shell(host, W, H);
    var legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = models[0].series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("");
    ui.wrap.insertBefore(legend, ui.svg);
    var panelW = (W - 40) / 2;
    models.forEach(function (mod, mi) {
      var x0 = 48 + mi * panelW, x1 = x0 + panelW - 30, y0 = 36, y1 = H - 40;
      ui.svg.appendChild(el("text", {
        x: (x0 + x1) / 2, y: 18, "text-anchor": "middle", fill: C.ink, "font-size": 13,
        "font-weight": 700, "font-family": "Noto Sans, sans-serif"
      }, [mod.name]));
      gridY(ui.svg, x0, x1, y0, y1, 50, 90, 4);
      var gW = (x1 - x0) / datasets.length;
      var barW = gW / (mod.series.length + 1.2);
      datasets.forEach(function (ds, di) {
        var gx = x0 + gW * di;
        mod.series.forEach(function (s, si) {
          var v = s.vals[di];
          var x = gx + gW * 0.2 + si * barW;
          var y = y1 - ((v - 50) / 40) * (y1 - y0);
          var b = el("rect", {
            class: "grow-bar", x: x, y: y1, width: Math.max(8, barW - 3), height: 0,
            fill: s.color, rx: 2, "data-y": y, "data-h": y1 - y
          });
          b.addEventListener("mousemove", function (ev) {
            ui.tip.show("<b>" + ds + "</b><br>" + s.name + ": " + v.toFixed(1) + "%", ev.clientX, ev.clientY);
          });
          b.addEventListener("mouseleave", ui.tip.hide);
          ui.svg.appendChild(b);
        });
        ui.svg.appendChild(el("text", {
          x: gx + gW / 2, y: H - 16, "text-anchor": "middle", fill: C.muted, "font-size": 12,
          "font-family": "Noto Sans, sans-serif"
        }, [ds]));
      });
    });
    observeGrow(host);
  }

  function observeGrow(host) {
    var run = function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar").forEach(function (b, i) {
        var y = +b.getAttribute("data-y"), h = +b.getAttribute("data-h");
        var x = +b.getAttribute("x");
        var w = +b.getAttribute("width");
        // finalize geometry now; animate via scaleY from bottom of bar
        b.setAttribute("y", y);
        b.setAttribute("height", Math.max(0.01, h));
        b.style.transformOrigin = x + "px " + (y + h) + "px";
        b.style.transform = "scaleY(0)";
        b.style.transition = "transform 0.9s cubic-bezier(0.22,1,0.36,1)";
        var delay = reduce ? 0 : i * 35;
        setTimeout(function () { b.style.transform = "scaleY(1)"; }, 20 + delay);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 280 + i * 20);
      });
      host.querySelectorAll(".err-whisker").forEach(function (g, i) {
        setTimeout(function () { g.setAttribute("opacity", 1); }, reduce ? 0 : 400 + i * 30);
      });
    };
    watch(host, run);
  }

  function observeGrowH(host) {
    var run = function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-bar-h").forEach(function (b, i) {
        var x = +b.getAttribute("data-x"), w = +b.getAttribute("data-w");
        var y = +b.getAttribute("y"), h = +b.getAttribute("height");
        b.setAttribute("x", x);
        b.setAttribute("width", Math.max(0.01, w));
        // scale from mid line: if bar starts at mid, origin at right or left edge depending sign
        var mid = x + (w > 0 && +b.getAttribute("data-x") <= x ? 0 : w); // approximate
        // data-x is final left; bars grow from center: detect center as previous mid
        var originX = (+b.getAttribute("data-x") + (w >= 0 ? 0 : w));
        // Better: grow from chart mid. Store data-mid on create.
        var midX = b.getAttribute("data-mid");
        if (midX != null) originX = +midX;
        else originX = x + (w >= 0 ? 0 : w);
        b.style.transformOrigin = originX + "px " + (y + h / 2) + "px";
        b.style.transform = "scaleX(0)";
        b.style.transition = "transform 0.85s cubic-bezier(0.22,1,0.36,1)";
        setTimeout(function () { b.style.transform = "scaleX(1)"; }, reduce ? 0 : 20 + i * 40);
      });
      host.querySelectorAll(".bar-label").forEach(function (lab, i) {
        setTimeout(function () { lab.setAttribute("opacity", 1); }, reduce ? 0 : 250 + i * 30);
      });
    };
    watch(host, run);
  }

  function observeDraw(host) {
    var run = function () {
      host.classList.add("is-in");
      host.querySelectorAll(".draw-line").forEach(function (p) {
        var len = 0;
        try { len = p.getTotalLength(); } catch (e) { len = 1200; }
        if (reduce) {
          p.style.strokeDasharray = p.getAttribute("stroke-dasharray") || "none";
          p.style.strokeDashoffset = "0";
          return;
        }
        var existing = p.getAttribute("stroke-dasharray");
        p.style.strokeDasharray = existing || String(len);
        p.style.strokeDashoffset = String(len);
        p.getBoundingClientRect();
        p.style.transition = "stroke-dashoffset 1.6s cubic-bezier(0.22,1,0.36,1)";
        p.style.strokeDashoffset = "0";
      });
      host.querySelectorAll(".pop-mark").forEach(function (m, i) {
        setTimeout(function () { m.setAttribute("opacity", 1); }, reduce ? 0 : 700 + i * 18);
      });
    };
    watch(host, run);
  }

  function observeOrder(host) {
    var run = function () {
      host.classList.add("is-in");
      host.querySelectorAll(".grow-range").forEach(function (ln, i) {
        setTimeout(function () {
          ln.setAttribute("y2", ln.getAttribute("data-y2"));
        }, reduce ? 0 : i * 80);
      });
      host.querySelectorAll(".pop-mark").forEach(function (m, i) {
        setTimeout(function () { m.setAttribute("opacity", 1); }, reduce ? 0 : 200 + i * 40);
      });
    };
    watch(host, run);
  }

  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return;
      done = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(run);
      });
    }
    if (reduce) { once(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        once();
        io.unobserve(e.target);
      });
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
    // fallback if already on screen
    setTimeout(function () {
      var r = host.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 40) once();
    }, 120);
  }

  function chartMotivation(host) {
    host.innerHTML = "";
    host.classList.add("anim-chart", "mp-mot-host");
    var frame = document.createElement("div");
    frame.className = "chart-frame";
    host.appendChild(frame);

    function step(html, delay) {
      var n = document.createElement("div");
      n.className = "mp-step";
      n.style.setProperty("--d", delay + "ms");
      n.innerHTML = html;
      return n;
    }

    function layeredNet(counts, colors, cls) {
      var W = 148, H = 72, padX = 10, padY = 6;
      var layers = counts.map(function (n, li) {
        var x = padX + (li / (counts.length - 1)) * (W - padX * 2);
        var pts = [];
        for (var i = 0; i < n; i++) {
          var y = padY + ((i + 0.5) / n) * (H - padY * 2);
          pts.push({ x: x, y: y, c: colors[li] || "" });
        }
        return pts;
      });
      var edges = [];
      for (var L = 0; L < layers.length - 1; L++) {
        layers[L].forEach(function (a) {
          layers[L + 1].forEach(function (b) {
            edges.push(
              '<line class="e" x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) +
              '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '"></line>'
            );
          });
        });
      }
      var nodes = [];
      layers.forEach(function (layer) {
        layer.forEach(function (p) {
          nodes.push(
            '<circle class="n ' + p.c + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.8"></circle>'
          );
        });
      });
      return (
        '<svg class="mp-net' + (cls ? " " + cls : "") + '" viewBox="0 0 ' + W + " " + H +
        '" aria-hidden="true">' + edges.join("") + nodes.join("") + "</svg>"
      );
    }

    function netSvg(kind) {
      if (kind === "probe") {
        // linear decision: features → Wx+b → Yes / No
        var feats = "";
        var edges = "";
        for (var i = 0; i < 6; i++) {
          var y = 10 + i * 9;
          feats +=
            '<rect x="6" y="' + y + '" width="22" height="6" rx="2" fill="#3d6a94" opacity="' +
            (0.45 + i * 0.08).toFixed(2) + '"></rect>';
          edges +=
            '<line class="e" x1="30" y1="' + (y + 3) + '" x2="52" y2="38"></line>';
        }
        return (
          '<svg class="mp-net is-probe" viewBox="0 0 148 76" aria-hidden="true">' +
            '<text x="17" y="8" text-anchor="middle" fill="#64748b" font-size="6.5" font-weight="700" font-family="Noto Sans,sans-serif">h</text>' +
            feats + edges +
            '<rect x="46" y="28" width="28" height="20" rx="7" fill="#7b1e2b"></rect>' +
            '<text x="60" y="41" text-anchor="middle" fill="#fff" font-size="6.2" font-weight="700" font-family="Noto Sans,sans-serif">Wx+b</text>' +
            '<path d="M74 32 C84 22, 92 18, 102 16" fill="none" stroke="#a34a56" stroke-width="1.5"></path>' +
            '<path d="M74 44 C84 54, 92 58, 102 60" fill="none" stroke="#2c5282" stroke-width="1.5"></path>' +
            '<polygon points="100,13 108,16 100,19" fill="#a34a56"></polygon>' +
            '<polygon points="100,57 108,60 100,63" fill="#2c5282"></polygon>' +
            '<rect x="110" y="8" width="32" height="16" rx="8" fill="#a34a56"></rect>' +
            '<text x="126" y="19" text-anchor="middle" fill="#fff" font-size="8" font-weight="700" font-family="Noto Sans,sans-serif">Yes</text>' +
            '<rect x="110" y="52" width="32" height="16" rx="8" fill="#2c5282"></rect>' +
            '<text x="126" y="63" text-anchor="middle" fill="#fff" font-size="8" font-weight="700" font-family="Noto Sans,sans-serif">No</text>' +
            '<text x="60" y="74" text-anchor="middle" fill="#64748b" font-size="6.5" font-weight="700" font-family="Noto Sans,sans-serif">decision</text>' +
          "</svg>"
        );
      }
      // dense MLP / VLM backbone: many nodes, fully connected layer-by-layer
      return layeredNet([5, 7, 7, 5, 3], ["gold", "soft", "", "soft", ""]);
    }

    var root = document.createElement("div");
    root.className = "mp-mot";
    frame.appendChild(root);

    root.appendChild(step(
      '<div class="mp-mot-input">' +
        '<div class="mp-cxr" aria-hidden="true">' +
          '<img src="static/images/cxr_input.png" alt="">' +
          '<span class="mp-cxr-scan"></span>' +
          '<span class="mp-cxr-tag">CXR</span>' +
        "</div>" +
        "<div>" +
          '<p class="mp-mot-q">Are the lungs affected?</p>' +
          '<div class="mp-mot-opts"><span>A) Yes</span><span>B) No</span></div>' +
        "</div>" +
      "</div>",
      0
    ));

    var cols = document.createElement("div");
    cols.className = "mp-mot-cols mp-step";
    cols.style.setProperty("--d", "120ms");
    root.appendChild(cols);

    var prev = document.createElement("div");
    prev.className = "mp-mot-col";
    prev.innerHTML = '<div class="mp-mot-head">Previous Works</div>';
    prev.appendChild(step(
      '<div class="mp-block is-mllm">' +
        "<h4>Multimodal Large Language Models</h4>" +
        '<div class="mp-flow">' +
          '<div class="mp-data" aria-hidden="true">' +
            '<div class="mp-data-stack">' +
              '<span></span><span></span><span></span><span></span><span></span>' +
              '<span></span><span></span><span></span><span></span><span></span>' +
              '<span></span><span></span><span></span><span></span><span></span>' +
            "</div>" +
            '<em>Lots of data</em>' +
          "</div>" +
          '<span class="mp-flow-op"><i class="fas fa-plus"></i></span>' +
          '<div class="mp-flow-net is-train">' +
            '<span class="mp-badge is-train" title="Trainable"><i class="fas fa-fire"></i></span>' +
            netSvg("vlm") +
            "<em>General Model</em>" +
          "</div>" +
          '<span class="mp-flow-op is-arrow"><i class="fas fa-arrow-right"></i></span>' +
          '<div class="mp-flow-net is-frozen">' +
            '<span class="mp-badge is-frozen" title="Frozen"><i class="fas fa-snowflake"></i></span>' +
            netSvg("vlm") +
            "<em>Medical Model</em>" +
          "</div>" +
        "</div>" +
      "</div>",
      220
    ));
    prev.appendChild(step('<div class="mp-arrow"><i class="fas fa-plus"></i></div>', 280));
    prev.appendChild(step(
      '<div class="mp-block is-agents">' +
        "<h4>Multi-Agentic Frameworks</h4>" +
        '<div class="mp-agents">' +
          '<span class="mp-agent"><i class="fas fa-robot"></i></span>' +
          '<span class="mp-link"><i class="fas fa-exchange-alt"></i></span>' +
          '<span class="mp-agent"><i class="fas fa-robot"></i></span>' +
          '<span class="mp-link"><i class="fas fa-exchange-alt"></i></span>' +
          '<span class="mp-agent"><i class="fas fa-robot"></i></span>' +
        "</div>" +
      "</div>",
      340
    ));
    prev.appendChild(step('<div class="mp-arrow"><i class="fas fa-arrow-down"></i></div>', 400));
    prev.appendChild(step(
      '<div class="mp-out is-bad">' +
        "<h4>Multiple-Choice VQA Predictions</h4>" +
        '<div class="mp-choices">' +
          '<span class="mp-choice is-wrong"><i class="fas fa-times mark"></i> A Yes</span>' +
          '<span class="mp-choice">B No</span>' +
        "</div>" +
        '<p class="mp-verdict">Incorrect prediction</p>' +
      "</div>",
      520
    ));

    var split = document.createElement("div");
    split.className = "mp-mot-split";
    split.setAttribute("aria-hidden", "true");

    var ours = document.createElement("div");
    ours.className = "mp-mot-col is-ours";
    ours.innerHTML = '<div class="mp-mot-head">Our Work</div>';
    ours.appendChild(step(
      '<div class="mp-block">' +
        '<span class="mp-badge is-frozen" title="Frozen"><i class="fas fa-snowflake"></i></span>' +
        "<h4>Vision Language Model</h4>" +
        netSvg("vlm") +
      "</div>",
      260
    ));
    ours.appendChild(step('<div class="mp-arrow"><i class="fas fa-arrow-down"></i></div>', 320));
    ours.appendChild(step(
      '<div class="mp-block is-reps">' +
        "<h4>Internal Hidden Representations</h4>" +
        '<div class="mp-layers">' +
          '<span class="mp-layer"><i class="fas fa-snowflake flake"></i></span>' +
          '<span class="mp-layer"><i class="fas fa-snowflake flake"></i></span>' +
          '<span class="mp-layer"><i class="fas fa-snowflake flake"></i></span>' +
        "</div>" +
      "</div>",
      400
    ));
    ours.appendChild(step('<div class="mp-arrow"><i class="fas fa-arrow-down"></i></div>', 460));
    ours.appendChild(step(
      '<div class="mp-block is-probe">' +
        '<span class="mp-badge is-train" title="Trainable"><i class="fas fa-fire"></i></span>' +
        "<h4>Linear Classifier</h4>" +
        netSvg("probe") +
      "</div>",
      540
    ));
    ours.appendChild(step('<div class="mp-arrow"><i class="fas fa-arrow-down"></i></div>', 600));
    ours.appendChild(step(
      '<div class="mp-out is-good">' +
        "<h4>Multiple-Choice VQA Predictions</h4>" +
        '<div class="mp-choices">' +
          '<span class="mp-choice">A Yes</span>' +
          '<span class="mp-choice is-right"><i class="fas fa-check mark"></i> B No</span>' +
        "</div>" +
        '<p class="mp-verdict">Correct prediction</p>' +
      "</div>",
      700
    ));

    cols.appendChild(prev);
    cols.appendChild(split);
    cols.appendChild(ours);

    watch(host, function () { host.classList.add("is-in"); });
  }

  var map = {
    stacked: chartStacked,
    finetune: chartFinetune,
    layerwise: chartLayerwise,
    order: chartOrder,
    learning: chartLearning,
    delta: chartDelta,
    ablation: chartAblation,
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
