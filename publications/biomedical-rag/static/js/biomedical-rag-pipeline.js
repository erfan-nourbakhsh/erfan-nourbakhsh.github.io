/*! Biomedical RAG interactive pipeline */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOGO = "static/images/logos/";

  var DATASETS = [
    { name: "MeQSum", grp: "layman", fmt: "open", ev: 500, pool: 500, src: "U.S. National Library of Medicine consumer questions",
      url: "https://aclanthology.org/P19-1215/", cite: "Ben Abacha & Demner-Fushman, ACL 2019" },
    { name: "MedRedQA", grp: "layman", fmt: "open", ev: 1000, pool: 45892, src: "Reddit /r/AskDocs question–physician answer pairs",
      url: "https://aclanthology.org/2023.ijcnlp-main.42/", cite: "Nguyen et al., IJCNLP-AACL 2023" },
    { name: "MedicationQA", grp: "layman", fmt: "open", ev: 500, pool: 189, src: "Real consumer medication questions",
      url: "https://doi.org/10.3233/shti190176", cite: "Ben Abacha et al., MEDINFO 2019" },
    { name: "MASH-QA", grp: "layman", fmt: "open", ev: 1000, pool: 19989, src: "WebMD-derived healthcare Q&A",
      url: "https://aclanthology.org/2020.findings-emnlp.342/", cite: "Zhu et al., Findings of EMNLP 2020" },
    { name: "ChatDoctor-iCliniq", grp: "layman", fmt: "open", ev: 1000, pool: 6321, src: "Patient–physician conversations from iCliniq.com",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10364849/", cite: "Li et al., Cureus 2023" },
    { name: "BioASQ Task B", grp: "expert", fmt: "open", ev: 80, pool: 1283, src: "Task 13B summary questions grounded in PubMed",
      url: "https://doi.org/10.1038/s41597-023-02068-4", cite: "Krithara et al., Sci Data 2023" },
    { name: "MedQuAD", grp: "expert", fmt: "open", ev: 1000, pool: 15407, src: "Q&A pairs from 12 NIH websites",
      url: "https://doi.org/10.1186/s12859-019-3119-4", cite: "Ben Abacha & Demner-Fushman, BMC Bioinf. 2019" },
    { name: "MedQA-USMLE", grp: "expert", fmt: "mcq", ev: 1273, pool: 10178, src: "USMLE clinical vignette MCQs",
      url: "https://www.mdpi.com/2076-3417/11/14/6421", cite: "Jin et al., Applied Sciences 2021" },
    { name: "MedMCQA", grp: "expert", fmt: "mcq", ev: 1000, pool: 182822, src: "AIIMS & NEET PG entrance exam MCQs",
      url: "https://proceedings.mlr.press/v174/pal22a.html", cite: "Pal et al., CHIL 2022" },
    { name: "MMLU Medical", grp: "expert", fmt: "mcq", ev: 600, pool: 642, src: "Six medical subjects of MMLU",
      url: "https://arxiv.org/abs/2009.03300", cite: "Hendrycks et al., ICLR 2021" }
  ];

  var CORPORA = [
    { name: "BioASQ / PubMed", grp: "expert", icon: "fa-book-medical", size: 16200000, sizeLbl: "16.2M abstracts",
      body: "PubMed abstracts with human-assigned MeSH annotations; primary expert knowledge base.",
      url: "https://doi.org/10.1038/s41597-023-02068-4", cite: "Krithara et al., 2023" },
    { name: "Medical Textbooks", grp: "expert", icon: "fa-book", size: 125847, sizeLbl: "125,847 chunks",
      body: "Chunks of at most 1,000 characters from 18 biomedical textbooks (anatomy to clinical medicine).",
      url: "https://aclanthology.org/2024.findings-acl.372/", cite: "Xiong et al., 2024 (MedRAG)" },
    { name: "Yahoo Answers", grp: "layman", icon: "fa-yahoo", brand: true, size: 1238506, sizeLbl: "1,238,506 records",
      body: "Open-domain community Q&A, filtered from 1.4M records (short answers removed).",
      url: "http://infolab.stanford.edu/~ullman/mining/2009/YahooData.pdf", cite: "Yahoo! Webscope, 2009" },
    { name: "HealthCareMagic", grp: "layman", icon: "fa-user-md", size: 112165, sizeLbl: "112,165 dialogues",
      body: "Real patient symptom queries with physician responses across 10+ specialties.",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10364849/", cite: "Li et al., 2023 (ChatDoctor)" }
  ];

  var RETRIEVERS = [
    { name: "BM25", kind: "Sparse", icon: "fa-search", params: "k₁ = 0.9 · b = 0.4 · title boost ×2",
      body: "Probabilistic bag-of-words ranking with term-frequency saturation and length normalisation.",
      url: "https://doi.org/10.1561/1500000019", cite: "Robertson & Zaragoza, 2009" },
    { name: "TF-IDF", kind: "Sparse", icon: "fa-font", params: "50k-feature vocabulary · cosine similarity",
      body: "Term-specificity weighting without saturation or length penalty; a simple lexical lower bound.",
      url: "https://doi.org/10.1108/eb026526", cite: "Spärck Jones, 1972" },
    { name: "MedCPT", kind: "Dense", icon: "fa-brain", params: "Query + article encoders · max inner product",
      body: "Biomedical bi-encoder trained contrastively on large-scale PubMed search logs.",
      url: "https://doi.org/10.1093/bioinformatics/btad651", cite: "Jin et al., Bioinformatics 2023" },
    { name: "Hybrid (RRF)", kind: "Fusion", icon: "fa-code-branch", params: "BM25 + MedCPT · score = Σ 1/(60 + r)",
      body: "Reciprocal Rank Fusion of the sparse and dense ranked lists; parameter-light.",
      url: "https://doi.org/10.1145/1571941.1572114", cite: "Cormack et al., SIGIR 2009" }
  ];

  var MODELS = [
    { name: "Qwen2.5-7B-Instruct", short: "Qwen2.5-7B", logo: "qwen.svg", org: "Alibaba Qwen", b: 7, base: 83.3, best: 81.4,
      hf: "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct", paper: "https://arxiv.org/abs/2412.15115" },
    { name: "Llama-3.1-8B-Instruct", short: "Llama-3.1-8B", logo: "meta-color.svg", org: "Meta", b: 8, base: 82.8, best: 80.9,
      hf: "https://huggingface.co/meta-llama/Llama-3.1-8B-Instruct", paper: "https://arxiv.org/abs/2407.21783" },
    { name: "Mistral-7B-Instruct-v0.3", short: "Mistral-7B", logo: "mistral-color.svg", org: "Mistral AI", b: 7, base: 75.7, best: 72.3,
      hf: "https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3", paper: "https://arxiv.org/abs/2310.06825" },
    { name: "Llama-3.1-70B-Instruct", short: "Llama-3.1-70B", logo: "meta-color.svg", org: "Meta", b: 70, base: 86.4, best: 86.9,
      hf: "https://huggingface.co/meta-llama/Llama-3.1-70B-Instruct", paper: "https://arxiv.org/abs/2407.21783" },
    { name: "Qwen2.5-72B-Instruct", short: "Qwen2.5-72B", logo: "qwen.svg", org: "Alibaba Qwen", b: 72, base: 85.6, best: 84.9,
      hf: "https://huggingface.co/Qwen/Qwen2.5-72B-Instruct", paper: "https://arxiv.org/abs/2412.15115" }
  ];

  var METRICS = [
    { name: "ROUGE-1", kind: "open", body: "Unigram overlap with the reference answer.", url: "https://aclanthology.org/W04-1013/" },
    { name: "ROUGE-2", kind: "open", body: "Bigram overlap with the reference answer.", url: "https://aclanthology.org/W04-1013/" },
    { name: "ROUGE-L", kind: "open", primary: true, body: "Longest common subsequence; primary open-ended metric.", url: "https://aclanthology.org/W04-1013/" },
    { name: "BLEU", kind: "open", body: "n-gram precision with brevity penalty.", url: "https://aclanthology.org/P02-1040/" },
    { name: "METEOR", kind: "open", body: "Unigram matching with stems and synonyms.", url: "https://aclanthology.org/W05-0909/" },
    { name: "BERTScore", kind: "open", body: "Contextual-embedding similarity of tokens.", url: "https://arxiv.org/abs/1904.09675" },
    { name: "Accuracy", kind: "mcq", primary: true, body: "Exact option match for MedQA, MedMCQA, MMLU Medical.", url: null }
  ];

  var STAGES = [
    { key: "data", name: "Data", icon: "fa-database", meta: "10 datasets · 4 corpora" },
    { key: "retrieval", name: "Retrieval", icon: "fa-search", meta: "4 retrievers + no-RAG" },
    { key: "prompt", name: "Prompt", icon: "fa-terminal", meta: "zero / few-shot · top-k" },
    { key: "llm", name: "Generation", icon: "fa-robot", meta: "5 LLMs · 7B–72B" },
    { key: "eval", name: "Evaluation", icon: "fa-chart-bar", meta: "6 open-ended + accuracy" }
  ];

  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function fmt(n) { return n.toLocaleString("en-US"); }
  function ext(url, label) {
    return url ? '<a class="rp-link" href="' + url + '" target="_blank" rel="noopener">' + (label || "Paper") +
      ' <i class="fas fa-external-link-alt"></i></a>' : "";
  }
  function seg(items, on, attr) {
    return '<div class="rp-seg" role="group">' + items.map(function (it) {
      return '<button type="button" data-' + attr + '="' + it[0] + '"' + (it[0] === on ? ' class="is-on"' : "") + ">" + it[1] + "</button>";
    }).join("") + "</div>";
  }
  function bindSeg(root, attr, fn) {
    var btns = root.querySelectorAll(".rp-seg button[data-" + attr + "]");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.classList.toggle("is-on", x === b); });
        fn(b.getAttribute("data-" + attr));
      });
    });
  }

  /* ---- Data ---- */
  function panelData(p) {
    p.innerHTML =
      '<div class="rp-sub">' + seg([["datasets", '<i class="fas fa-question-circle"></i> QA datasets'], ["corpora", '<i class="fas fa-layer-group"></i> Retrieval corpora']], "datasets", "sub") + "</div>" +
      '<div class="rp-subpane" data-pane="datasets">' +
        '<div class="rp-tools">' + seg([["all", "All 10"], ["layman", "Layman"], ["expert", "Expert"]], "all", "grp") +
        seg([["all", "Any format"], ["open", "Open-ended"], ["mcq", "Multiple choice"]], "all", "fmt") +
        '<span class="rp-ds-count">10 of 10 datasets</span></div>' +
        '<div class="rp-ds-grid"></div>' +
        '<p class="rp-empty" hidden><i class="fas fa-filter"></i> No dataset matches this combination: all layman datasets are open-ended.</p>' +
        '<p class="rp-note"><i class="fas fa-random"></i> Each dataset is split into a <b>test set</b> (evaluated) and a <b>query pool</b> (few-shot examples).</p>' +
      "</div>" +
      '<div class="rp-subpane" data-pane="corpora" hidden>' +
        '<div class="rp-corp-grid"></div>' +
        '<div class="rp-clean"><span class="rp-k">Data cleaning</span>' +
          '<span class="rp-step"><i class="fas fa-code"></i> HTML cleaning</span><i class="fas fa-chevron-right rp-arrow"></i>' +
          '<span class="rp-step"><i class="fas fa-ruler-horizontal"></i> Length filtering</span><i class="fas fa-chevron-right rp-arrow"></i>' +
          '<span class="rp-step"><i class="fas fa-text-width"></i> Whitespace normalisation</span>' +
        "</div>" +
      "</div>";

    var grid = p.querySelector(".rp-ds-grid");
    var maxPool = Math.log10(182822);
    DATASETS.forEach(function (d, i) {
      var c = h("a", "rp-ds is-" + d.grp);
      c.href = d.url; c.target = "_blank"; c.rel = "noopener";
      c.style.setProperty("--i", i);
      c.dataset.grp = d.grp; c.dataset.fmt = d.fmt;
      c.innerHTML =
        '<span class="rp-ds-top"><span class="rp-badge is-' + d.grp + '">' + (d.grp === "layman" ? "Layman" : "Expert") + "</span>" +
        '<span class="rp-badge is-fmt">' + (d.fmt === "open" ? "Open-ended" : "MCQ") + "</span></span>" +
        '<span class="rp-ds-name">' + d.name + ' <i class="fas fa-external-link-alt"></i></span>' +
        '<span class="rp-ds-src">' + d.src + "</span>" +
        '<span class="rp-split"><span class="rp-split-row"><em>Test</em><span class="rp-bar"><span style="--w:' + (Math.log10(d.ev) / maxPool * 100) + '%"></span></span><b>' + fmt(d.ev) + "</b></span>" +
        '<span class="rp-split-row is-pool"><em>Pool</em><span class="rp-bar"><span style="--w:' + (Math.log10(d.pool) / maxPool * 100) + '%"></span></span><b>' + fmt(d.pool) + "</b></span></span>" +
        '<span class="rp-cite">' + d.cite + "</span>";
      grid.appendChild(c);
    });
    var f = { grp: "all", fmt: "all" };
    var allBtn = p.querySelector('.rp-seg button[data-grp="all"]');
    function apply() {
      var n = 0;
      grid.querySelectorAll(".rp-ds").forEach(function (c) {
        var ok = (f.grp === "all" || c.dataset.grp === f.grp) && (f.fmt === "all" || c.dataset.fmt === f.fmt);
        c.classList.toggle("is-hide", !ok);
        if (ok) n++;
      });
      p.querySelector(".rp-empty").hidden = n > 0;
      allBtn.textContent = f.grp === "all" && f.fmt === "all" ? "All 10" : "All";
      p.querySelector(".rp-ds-count").textContent = n + " of 10 datasets";
    }
    bindSeg(p, "grp", function (v) { f.grp = v; apply(); });
    bindSeg(p, "fmt", function (v) { f.fmt = v; apply(); });

    var cg = p.querySelector(".rp-corp-grid");
    var maxC = Math.log10(16200000);
    CORPORA.forEach(function (c, i) {
      var n = h("a", "rp-corp is-" + c.grp);
      n.href = c.url; n.target = "_blank"; n.rel = "noopener";
      n.style.setProperty("--i", i);
      n.innerHTML =
        '<span class="rp-corp-ic"><i class="' + (c.brand ? "fab " : "fas ") + c.icon + '"></i></span>' +
        '<span class="rp-badge is-' + c.grp + '">' + (c.grp === "layman" ? "Layman" : "Expert") + "</span>" +
        '<span class="rp-ds-name">' + c.name + ' <i class="fas fa-external-link-alt"></i></span>' +
        '<span class="rp-corp-size">' + c.sizeLbl + "</span>" +
        '<span class="rp-bar is-lg"><span style="--w:' + (Math.log10(c.size) / maxC * 100) + '%"></span></span>' +
        '<span class="rp-ds-src">' + c.body + "</span>" +
        '<span class="rp-cite">' + c.cite + "</span>";
      cg.appendChild(n);
    });
    bindSeg(p, "sub", function (v) {
      p.querySelectorAll(".rp-subpane").forEach(function (s) { s.hidden = s.dataset.pane !== v; });
    });
  }

  /* ---- Retrieval ---- */
  function panelRetrieval(p) {
    p.innerHTML =
      '<div class="rp-ret-grid"></div>' +
      '<div class="rp-rrf">' +
        '<div class="rp-rrf-head"><span class="rp-k">How Hybrid RRF fuses rankings</span>' +
        '<span class="rp-rrf-hint">Hover a document · click <b>Shuffle</b> for new ranks</span>' +
        '<button type="button" class="rp-btn"><i class="fas fa-random"></i> Shuffle</button></div>' +
        '<div class="rp-rrf-cols">' +
          '<div class="rp-rrf-col" data-col="bm25"><span class="rp-rrf-t">BM25 ranks</span></div>' +
          '<div class="rp-rrf-col" data-col="dense"><span class="rp-rrf-t">MedCPT ranks</span></div>' +
          '<div class="rp-rrf-col is-fused" data-col="fused"><span class="rp-rrf-t">RRF fused (k = 60)</span></div>' +
        "</div>" +
      "</div>";
    var g = p.querySelector(".rp-ret-grid");
    RETRIEVERS.forEach(function (r, i) {
      var c = h("div", "rp-ret is-" + r.kind.toLowerCase());
      c.style.setProperty("--i", i);
      c.innerHTML =
        '<span class="rp-ret-top"><span class="rp-ret-ic"><i class="fas ' + r.icon + '"></i></span>' +
        '<span class="rp-badge is-kind">' + r.kind + "</span></span>" +
        '<span class="rp-ds-name">' + r.name + "</span>" +
        '<span class="rp-ds-src">' + r.body + "</span>" +
        '<code class="rp-param">' + r.params + "</code>" +
        '<span class="rp-cite">' + r.cite + " " + ext(r.url) + "</span>";
      g.appendChild(c);
    });

    var DOCS = ["PMID 3112", "PMID 4471", "PMID 0285", "PMID 7720", "PMID 5639"];
    var bm = [0, 1, 2, 3, 4], de = [2, 0, 4, 1, 3];
    function shuffle(a) {
      a = a.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    function render() {
      var score = DOCS.map(function (_, d) { return 1 / (60 + bm.indexOf(d) + 1) + 1 / (60 + de.indexOf(d) + 1); });
      var fused = DOCS.map(function (_, d) { return d; }).sort(function (a, b) { return score[b] - score[a]; });
      [["bm25", bm, null], ["dense", de, null], ["fused", fused, score]].forEach(function (x) {
        var col = p.querySelector('[data-col="' + x[0] + '"]');
        col.querySelectorAll(".rp-doc").forEach(function (n) { n.remove(); });
        x[1].forEach(function (d, r) {
          var n = h("span", "rp-doc d" + d,
            "<b>" + (r + 1) + "</b><span>" + DOCS[d] + "</span>" +
            (x[2] ? "<em>" + x[2][d].toFixed(4) + "</em>" : "<em>1/(60+" + (r + 1) + ")</em>"));
          n.dataset.doc = d;
          col.appendChild(n);
        });
      });
      p.querySelectorAll(".rp-doc").forEach(function (n) {
        n.addEventListener("mouseenter", function () {
          p.querySelectorAll(".rp-doc").forEach(function (m) { m.classList.toggle("is-hl", m.dataset.doc === n.dataset.doc); });
          p.querySelector(".rp-rrf").classList.add("is-hover");
        });
        n.addEventListener("mouseleave", function () {
          p.querySelectorAll(".rp-doc").forEach(function (m) { m.classList.remove("is-hl"); });
          p.querySelector(".rp-rrf").classList.remove("is-hover");
        });
      });
    }
    p.querySelector(".rp-btn").addEventListener("click", function () { bm = shuffle(bm); de = shuffle(de); render(); });
    render();
  }

  /* ---- Prompt ---- */
  function panelPrompt(p) {
    var Q = {
      expert: "A 45-year-old presents with polyuria and polydipsia. Which test best confirms type 2 diabetes?",
      layman: "I keep feeling thirsty and peeing a lot. Should I get checked for diabetes?"
    };
    p.innerHTML =
      '<div class="rp-tools">' +
        '<label class="rp-ctl"><span>Query</span>' + seg([["expert", "Expert"], ["layman", "Layman"]], "expert", "q") + "</label>" +
        '<label class="rp-ctl"><span>Few-shot samples</span>' + seg([["0", "0"], ["1", "1"], ["3", "3"], ["5", "5"], ["10", "10"]], "0", "shot") + "</label>" +
        '<label class="rp-ctl"><span>Top-k documents</span>' + seg([["0", "none"], ["1", "1"], ["3", "3"], ["5", "5"], ["10", "10"], ["25", "25"], ["50", "50"]], "5", "k") + "</label>" +
      "</div>" +
      '<div class="rp-prompt-wrap">' +
        '<div class="rp-prompt"><span class="rp-prompt-t"><i class="fas fa-terminal"></i> Prompt</span><div class="rp-blocks"></div></div>' +
        '<div class="rp-insight"><span class="rp-k">Context load</span>' +
          '<div class="rp-gauge"><span></span></div><span class="rp-gauge-lbl"></span>' +
          '<div class="rp-find"></div></div>' +
      "</div>";
    var st = { q: "expert", shot: 0, k: 5 };
    var blocks = p.querySelector(".rp-blocks");
    function render() {
      var html = '<div class="rp-blk is-sys"><b>System prompt</b><span>You are a medical assistant. Answer using the evidence when helpful.</span></div>';
      if (st.shot > 0) {
        html += '<div class="rp-blk-group is-shot"><b>Few-shot samples · ' + st.shot + " from the query pool</b><div class=\"rp-chips\">";
        for (var i = 0; i < st.shot; i++) html += '<span class="rp-mini" style="--j:' + i + '">Q/A ' + (i + 1) + "</span>";
        html += "</div></div>";
      }
      if (st.k > 0) {
        html += '<div class="rp-blk-group is-docs"><b>Retrieved docs · top-' + st.k + "</b><div class=\"rp-chips\">";
        var show = Math.min(st.k, 12);
        for (var j = 0; j < show; j++) html += '<span class="rp-mini" style="--j:' + j + '">Doc ' + (j + 1) + "</span>";
        if (st.k > show) html += '<span class="rp-mini is-more">+' + (st.k - show) + " more</span>";
        html += "</div></div>";
      }
      html += '<div class="rp-blk is-q"><b>Question · ' + (st.q === "expert" ? "expert" : "layman") + "</b><span>" + Q[st.q] + "</span></div>";
      html += '<div class="rp-blk is-a"><b>Answer?</b><span class="rp-caret"></span></div>';
      blocks.innerHTML = html;

      var load = Math.min(100, 6 + st.shot * 6 + st.k * 1.6);
      var g = p.querySelector(".rp-gauge span");
      g.style.width = load + "%";
      g.className = load > 60 ? "is-hi" : load > 30 ? "is-mid" : "";
      p.querySelector(".rp-gauge-lbl").textContent = (st.shot === 0 ? "Zero-shot" : st.shot + "-shot") + " · " + (st.k ? "top-" + st.k : "no retrieval") + " (illustrative length)";
      var f = [];
      if (st.k === 0) f.push(["fa-balance-scale", "No-retrieval baseline: retrieval beats it by only ~1–2 points at best."]);
      if (st.k > 5) f.push(["fa-chart-line", "Beyond k = 5, extra documents add little for open-ended QA."]);
      if (st.shot === 3) f.push(["fa-star", "3-shot is the ROUGE-L sweet spot: Llama-3.1-8B 14.29 → 17.19, Qwen2.5-7B reaches 17.22."]);
      if (st.shot >= 5) f.push(["fa-exclamation-triangle", "Small models collapse at long few-shot contexts: Llama-3.1-8B accuracy 82.89% (1-shot) → 10.06% (10-shot)."]);
      if (st.shot === 1) f.push(["fa-check", "70B-scale models are essentially unaffected by shot count."]);
      if (!f.length) f.push(["fa-info-circle", "Ablations use BM25 retrieval from BioASQ on a stratified test subset."]);
      p.querySelector(".rp-find").innerHTML = f.map(function (x) {
        return '<p class="' + (x[0] === "fa-exclamation-triangle" ? "is-warn" : "") + '"><i class="fas ' + x[0] + '"></i> ' + x[1] + "</p>";
      }).join("") + '<a class="rp-link" href="#ablations">See ablation charts <i class="fas fa-arrow-down"></i></a>';
    }
    bindSeg(p, "q", function (v) { st.q = v; render(); });
    bindSeg(p, "shot", function (v) { st.shot = +v; render(); });
    bindSeg(p, "k", function (v) { st.k = +v; render(); });
    render();
  }

  /* ---- Generation ---- */
  function panelLLM(p) {
    p.innerHTML =
      '<div class="rp-tools">' + seg([["order", "Paper order"], ["size", "By size"], ["delta", "By RAG effect"]], "order", "sort") +
      '<span class="rp-legend"><i class="is-base"></i>No retrieval <i class="is-best"></i>Best corpus (avg accuracy)</span></div>' +
      '<div class="rp-llm-grid"></div>';
    var g = p.querySelector(".rp-llm-grid");
    var cards = MODELS.map(function (m, i) {
      var d = +(m.best - m.base).toFixed(1);
      var c = h("div", "rp-llm");
      c.dataset.i = i; c.dataset.b = m.b; c.dataset.d = d;
      c.innerHTML =
        '<span class="rp-llm-top"><img src="' + LOGO + m.logo + '" alt="' + m.org + ' logo" width="34" height="34">' +
        '<span class="rp-llm-org">' + m.org + '</span><span class="rp-size">' + m.b + "B</span></span>" +
        '<span class="rp-ds-name">' + m.short + "</span>" +
        '<span class="rp-scale"><span style="--w:' + (Math.sqrt(m.b / 72) * 100) + '%"></span></span>' +
        '<span class="rp-acc"><span class="rp-acc-row"><em>No RAG</em><span class="rp-bar is-base"><span style="--w:' + ((m.base - 60) / 30 * 100) + '%"></span></span><b>' + m.base.toFixed(1) + "</b></span>" +
        '<span class="rp-acc-row"><em>Best RAG</em><span class="rp-bar is-best"><span style="--w:' + ((m.best - 60) / 30 * 100) + '%"></span></span><b>' + m.best.toFixed(1) + "</b></span></span>" +
        '<span class="rp-delta ' + (d >= 0 ? "is-up" : "is-down") + '">' + (d >= 0 ? "+" : "") + d.toFixed(1) + " pts with retrieval</span>" +
        '<span class="rp-llm-links">' + ext(m.hf, '<i class="fas fa-cube"></i> Model') + ext(m.paper, "Paper") + "</span>";
      g.appendChild(c);
      return c;
    });
    bindSeg(p, "sort", function (v) {
      var arr = cards.slice();
      if (v === "size") arr.sort(function (a, b) { return a.dataset.b - b.dataset.b; });
      if (v === "delta") arr.sort(function (a, b) { return b.dataset.d - a.dataset.d; });
      if (v === "order") arr.sort(function (a, b) { return a.dataset.i - b.dataset.i; });
      var first = cards.map(function (c) { return c.getBoundingClientRect(); });
      arr.forEach(function (c) { g.appendChild(c); });
      if (reduce) return;
      cards.forEach(function (c, i) {
        var last = c.getBoundingClientRect();
        var dx = first[i].left - last.left, dy = first[i].top - last.top;
        c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
      });
    });
  }

  /* ---- Evaluation ---- */
  function panelEval(p) {
    p.innerHTML =
      '<div class="rp-eval">' +
        '<div class="rp-eval-col"><span class="rp-k"><i class="fas fa-align-left"></i> Open-ended QA · 7 datasets</span><div class="rp-met-grid" data-kind="open"></div></div>' +
        '<div class="rp-eval-col is-mcq"><span class="rp-k"><i class="fas fa-list-ol"></i> Multiple-choice QA · 3 datasets</span><div class="rp-met-grid" data-kind="mcq"></div>' +
          '<div class="rp-abl"><span class="rp-k"><i class="fas fa-flask"></i> Ablation study</span>' +
          '<p><b>Top-k</b> ∈ {1, 3, 5, 10, 25, 50}</p><p><b>Few-shot</b> ∈ {1, 3, 5, 10}</p>' +
          '<a class="rp-link" href="#ablations">Explore ablations <i class="fas fa-arrow-down"></i></a></div>' +
        "</div>" +
      "</div>";
    METRICS.forEach(function (m) {
      var tag = m.url ? "a" : "div";
      var c = h(tag, "rp-met" + (m.primary ? " is-primary" : ""));
      if (m.url) { c.href = m.url; c.target = "_blank"; c.rel = "noopener"; }
      c.innerHTML = "<b>" + m.name + (m.url ? ' <i class="fas fa-external-link-alt"></i>' : "") + "</b>" +
        (m.primary ? '<span class="rp-badge is-primary">Primary</span>' : "") + "<span>" + m.body + "</span>";
      p.querySelector('[data-kind="' + m.kind + '"]').appendChild(c);
    });
  }

  var PANELS = { data: panelData, retrieval: panelRetrieval, prompt: panelPrompt, llm: panelLLM, eval: panelEval };

  function pipeline(host) {
    host.innerHTML = "";
    host.classList.add("rp");
    var top = h("div", "rp-headline",
      '<span><b class="rp-num" data-n="5">5</b> LLMs</span><i>×</i>' +
      '<span><b class="rp-num" data-n="10">10</b> datasets</span><i>×</i>' +
      '<span><b class="rp-num" data-n="17">17</b> retrieval conditions <small>(4 retrievers × 4 corpora + no-RAG)</small></span><i>=</i>' +
      '<span class="is-total"><b class="rp-num" data-n="850">850</b> evaluated configurations</span>' +
      '<button type="button" class="rp-btn rp-play"><i class="fas fa-play"></i> Walk through</button>');
    host.appendChild(top);

    var rail = h("div", "rp-rail");
    rail.setAttribute("role", "tablist");
    host.appendChild(rail);
    var nodes = STAGES.map(function (s, i) {
      if (i) rail.appendChild(h("span", "rp-conn", "<i></i>"));
      var b = h("button", "rp-node");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.style.setProperty("--i", i);
      b.innerHTML = '<span class="rp-node-ic"><i class="fas ' + s.icon + '"></i></span>' +
        '<span class="rp-node-n">' + (i + 1) + ". " + s.name + "</span><small>" + s.meta + "</small>";
      b.addEventListener("click", function () { stop(); select(i); });
      rail.appendChild(b);
      return b;
    });
    var panel = h("div", "rp-panel");
    panel.setAttribute("role", "tabpanel");
    host.appendChild(panel);

    var cur = -1;
    function select(i) {
      if (i === cur) return;
      cur = i;
      nodes.forEach(function (n, j) {
        n.classList.toggle("is-on", j === i);
        n.classList.toggle("is-past", j < i);
        n.setAttribute("aria-selected", j === i ? "true" : "false");
      });
      rail.querySelectorAll(".rp-conn").forEach(function (c, j) { c.classList.toggle("is-past", j < i); });
      panel.innerHTML = "";
      var inner = h("div", "rp-panel-in");
      panel.appendChild(inner);
      PANELS[STAGES[i].key](inner);
      if (!reduce) { inner.classList.add("is-swap"); }
    }
    var timer = null;
    var playBtn = top.querySelector(".rp-play");
    function stop() {
      if (!timer) return;
      clearInterval(timer); timer = null;
      playBtn.innerHTML = '<i class="fas fa-play"></i> Walk through';
    }
    playBtn.addEventListener("click", function () {
      if (timer) { stop(); return; }
      select(0);
      playBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
      timer = setInterval(function () {
        if (cur >= STAGES.length - 1) { stop(); return; }
        select(cur + 1);
      }, 4200);
    });
    select(0);

    function reveal() {
      host.classList.add("is-in");
      if (reduce) return;
      host.querySelectorAll(".rp-num").forEach(function (n) {
        var target = +n.dataset.n, t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 900);
          n.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }
    if (reduce) { reveal(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(); io.disconnect(); } });
    }, { threshold: 0.15 });
    io.observe(host);
  }

  function init() {
    document.querySelectorAll('[data-rag="pipeline"]').forEach(pipeline);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
