/*! GenAI-EdSent charts — fill bars when scrolled into view */
(function () {
  "use strict";
  var C = {
    ink: "#1a1a1a", muted: "#64748b",
    pos: "#2f855a", neg: "#7b1e2b", gold: "#2c5282", soft: "#a34a56"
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
        t.style.left = Math.min(r.width - 170, Math.max(8, x - r.left + 12)) + "px";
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
    return { svg: svg, tip: tip(host) };
  }

  /** Run grow only after host (or parent figure) enters view — same pattern as other project pages */
  function watch(host, run) {
    var done = false;
    function once() {
      if (done) return;
      done = true;
      requestAnimationFrame(function () { requestAnimationFrame(run); });
    }
    if (reduce) { once(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { once(); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    io.observe(host);
    var fig = host.closest(".paper-figure, .reveal");
    if (fig) {
      var mo = new MutationObserver(function () {
        if (fig.classList.contains("is-in")) { once(); mo.disconnect(); }
      });
      mo.observe(fig, { attributes: true, attributeFilter: ["class"] });
      if (fig.classList.contains("is-in")) once();
    }
    function sweep() {
      var r = host.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      if (r.top < vh * 0.88 && r.bottom > 60) once();
    }
    window.addEventListener("scroll", sweep, { passive: true });
    setTimeout(sweep, 80);
  }

  function growW(rect, w0, delay) {
    if (reduce) { rect.setAttribute("width", w0); return; }
    rect.setAttribute("width", 0);
    requestAnimationFrame(function () {
      rect.style.transition = "width 0.85s cubic-bezier(0.22,1,0.36,1) " + delay + "ms";
      rect.setAttribute("width", w0);
    });
  }
  function growX(rect, x0, w0, delay) {
    if (reduce) {
      rect.setAttribute("x", x0);
      rect.setAttribute("width", w0);
      return;
    }
    rect.setAttribute("width", 0);
    requestAnimationFrame(function () {
      rect.style.transition = "width 0.85s cubic-bezier(0.22,1,0.36,1) " + delay + "ms, x 0.85s cubic-bezier(0.22,1,0.36,1) " + delay + "ms";
      rect.setAttribute("x", x0);
      rect.setAttribute("width", w0);
    });
  }

  function countUp(node) {
    if (node.getAttribute("data-counted") === "1") return;
    node.setAttribute("data-counted", "1");
    var target = parseFloat(node.getAttribute("data-count"));
    var suffix = node.getAttribute("data-suffix") || "";
    var decimals = +(node.getAttribute("data-decimals") || 0);
    if (isNaN(target)) return;
    var finalText = target.toFixed(decimals) + suffix;
    if (reduce) { node.textContent = finalText; return; }
    var t0 = null, dur = 900, done = false;
    function finish() {
      if (done) return;
      done = true;
      node.textContent = finalText;
    }
    function frame(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      node.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(frame);
      else finish();
    }
    requestAnimationFrame(frame);
    setTimeout(finish, dur + 250);
  }

  function drawRank(host) {
    var rows = [
      { name: "Edu AI", pos: 95.9 },
      { name: "Answer.AI", pos: 92.7 },
      { name: "Question.AI", pos: 87.9 },
      { name: "Blackboard", pos: 55.3 },
      { name: "Tutor AI", pos: 41.7 },
      { name: "Teacher AI", pos: 21.8 }
    ];
    var W = 700, H = 320, pad = { l: 168, r: 18, t: 44, b: 24 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b, rowH = gH / rows.length;
    var pending = [];
    svg.appendChild(el("text", { x: W / 2, y: 24, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Positive vs negative review share (selected apps)"]));
    rows.forEach(function (row, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      var pw = (row.pos / 100) * gW;
      var nw = gW - pw;
      svg.appendChild(el("text", { x: 8, y: cy + 4, "text-anchor": "start", fill: C.ink, "font-size": 12, "font-weight": 700 }, [row.name]));
      svg.appendChild(el("text", { x: pad.l - 10, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 11, "font-weight": 800 }, [row.pos.toFixed(1) + "%"]));
      var track = el("rect", { x: pad.l, y: cy - 9, width: gW, height: 18, rx: 4, fill: "rgba(15,23,42,0.05)" });
      var pos = el("rect", { class: "grow-bar", x: pad.l, y: cy - 9, width: 0, height: 18, rx: 4, fill: C.pos });
      var neg = el("rect", { class: "grow-bar", x: pad.l, y: cy - 9, width: 0, height: 18, rx: 4, fill: C.neg, opacity: 0.9 });
      function tipFn(ev) {
        tip.show("<b>" + row.name + "</b><br>Positive " + row.pos.toFixed(1) + "% · Negative " + (100 - row.pos).toFixed(1) + "%", ev.clientX, ev.clientY);
      }
      [track, pos, neg].forEach(function (n) {
        n.addEventListener("mousemove", tipFn);
        n.addEventListener("mouseleave", tip.hide);
      });
      svg.appendChild(track); svg.appendChild(pos); svg.appendChild(neg);
      pending.push({ kind: "w", rect: pos, w: pw, d: i * 55 });
      pending.push({ kind: "xw", rect: neg, x: pad.l + pw, w: nw, d: i * 55 + 40 });
    });
    watch(host, function () {
      pending.forEach(function (p) {
        if (p.kind === "w") growW(p.rect, p.w, p.d);
        else growX(p.rect, p.x, p.w, p.d);
      });
    });
  }

  function drawUse(host) {
    var stud = [
      ["Brainstorming", 37], ["Summarizing", 33], ["Quick answers", 33], ["Feedback", 32], ["Study help", 30]
    ];
    var edu = [
      ["Lesson ideas", 31], ["Lesson plans", 29], ["Simplify topics", 24], ["Differentiate", 23], ["Time-saving", 21]
    ];
    var W = 740, H = 310, pad = { t: 52, b: 20 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var mid = W / 2;
    var pending = [];
    svg.appendChild(el("text", { x: W / 2, y: 22, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Primary AI use cases (Microsoft Education 2025)"]));
    svg.appendChild(el("text", { x: mid / 2, y: 42, "text-anchor": "middle", fill: C.pos, "font-size": 11, "font-weight": 800 }, ["Students"]));
    svg.appendChild(el("text", { x: mid + mid / 2, y: 42, "text-anchor": "middle", fill: C.gold, "font-size": 11, "font-weight": 800 }, ["Educators"]));
    function col(rows, labelX, barX, endX, col) {
      var max = 40, gH = H - pad.t - pad.b, rowH = gH / rows.length, gW = endX - barX;
      rows.forEach(function (r, i) {
        var cy = pad.t + i * rowH + rowH / 2;
        var w0 = (r[1] / max) * gW;
        svg.appendChild(el("text", { x: labelX, y: cy + 4, "text-anchor": "end", fill: C.ink, "font-size": 11, "font-weight": 600 }, [r[0]]));
        svg.appendChild(el("text", { x: barX - 8, y: cy + 4, "text-anchor": "end", fill: C.muted, "font-size": 10, "font-weight": 700 }, [r[1] + "%"]));
        var track = el("rect", { x: barX, y: cy - 7, width: gW, height: 14, rx: 3, fill: "rgba(15,23,42,0.05)" });
        var rect = el("rect", { class: "grow-bar", x: barX, y: cy - 7, width: 0, height: 14, rx: 3, fill: col });
        rect.addEventListener("mousemove", function (ev) {
          tip.show("<b>" + r[0] + "</b><br>" + r[1] + "%", ev.clientX, ev.clientY);
        });
        rect.addEventListener("mouseleave", tip.hide);
        svg.appendChild(track); svg.appendChild(rect);
        pending.push({ rect: rect, w: w0, d: i * 45 });
      });
    }
    col(stud, 108, 148, mid - 24, C.pos);
    col(edu, mid + 108, mid + 148, W - 20, C.gold);
    watch(host, function () {
      pending.forEach(function (p) { growW(p.rect, p.w, p.d); });
    });
  }

  function drawTeachers(host) {
    var parts = [
      { name: "Aware, unused in teaching", v: 44, c: C.soft },
      { name: "Use outside teaching", v: 13, c: "#c9a0a7" },
      { name: "Unaware", v: 9, c: "#94a3b8" },
      { name: "Sporadic triers", v: 15, c: C.gold },
      { name: "Proactive seekers", v: 8, c: "#3d6a94" },
      { name: "Regular / recommend", v: 11, c: C.pos }
    ];
    var W = 700, H = 300, pad = { l: 210, r: 20, t: 42, b: 20 };
    var s = shell(host, W, H), svg = s.svg, tip = s.tip;
    var gW = W - pad.l - pad.r, gH = H - pad.t - pad.b, rowH = gH / parts.length;
    var pending = [];
    svg.appendChild(el("text", { x: W / 2, y: 24, "text-anchor": "middle", fill: C.ink, "font-size": 13, "font-weight": 700 },
      ["Teacher AI engagement (RAND) · 66% non-users"]));
    parts.forEach(function (p, i) {
      var cy = pad.t + i * rowH + rowH / 2;
      var w0 = (p.v / 50) * gW;
      svg.appendChild(el("text", { x: 8, y: cy + 4, "text-anchor": "start", fill: C.ink, "font-size": 11, "font-weight": 600 }, [p.name]));
      svg.appendChild(el("text", { x: pad.l - 8, y: cy + 4, "text-anchor": "end", fill: C.muted, "font-size": 11, "font-weight": 700 }, [p.v + "%"]));
      var track = el("rect", { x: pad.l, y: cy - 7, width: gW, height: 14, rx: 3, fill: "rgba(15,23,42,0.05)" });
      var rect = el("rect", { class: "grow-bar", x: pad.l, y: cy - 7, width: 0, height: 14, rx: 3, fill: p.c });
      rect.addEventListener("mousemove", function (ev) {
        tip.show("<b>" + p.name + "</b><br>" + p.v + "%", ev.clientX, ev.clientY);
      });
      rect.addEventListener("mouseleave", tip.hide);
      svg.appendChild(track); svg.appendChild(rect);
      pending.push({ rect: rect, w: w0, d: i * 50 });
    });
    watch(host, function () {
      pending.forEach(function (p) { growW(p.rect, p.w, p.d); });
    });
  }

  function init() {
    document.querySelectorAll(".fact .big[data-count], [data-fact] .big[data-count]").forEach(function (n) {
      var fig = n.closest(".hero-shell, .reveal, .facts, .fact") || n.parentElement;
      watch(fig, function () { countUp(n); });
    });
    document.querySelectorAll('[data-chart="rank"]').forEach(drawRank);
    document.querySelectorAll('[data-chart="use"]').forEach(drawUse);
    document.querySelectorAll('[data-chart="teachers"]').forEach(drawTeachers);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
