/* Systems Lab interactive runner — Brief -> Build -> Predict -> Run -> Debrief */
(function () {
  "use strict";

  const GAMES = [
    { id: "cache-lab", name: "Cache Lab", icon: "layers", domain: "back-end", domainLabel: "Back End · 35%", tag: "Core", desc: "Attach cache tags, contexts, and max-age to Drupal blocks. Run simulated traffic and edits to catch stale content, leaks, and low hit rates." },
    { id: "access-gate", name: "Access Gate", icon: "lock", domain: "back-end", domainLabel: "Back End · 35%", tag: "Core", desc: "Combine role permissions and hook_entity_access() with AccessResult::orIf() and andIf() (forbidden > allowed > neutral) across a live user × content matrix." },
    { id: "template-target", name: "Template Target", icon: "code", domain: "front-end", domainLabel: "Front End · 25%", tag: "Core", desc: "Match exact Drupal 11 core Twig theme suggestion specificity for nodes, pages, fields, and blocks without collateral overrides." },
    { id: "model-works", name: "Model Works", icon: "db", domain: "site-building", domainLabel: "Site Building · 30%", tag: "Core", desc: "Design bundles, entity references, Media, Taxonomy, View Modes, and cardinality from client briefs — then survive Phase 2 change requests." },
    { id: "release-train", name: "Release Train", icon: "terminal", domain: "back-end", domainLabel: "Back End · 35%", tag: "Core", desc: "Sequence drush deploy steps (updatedb → config:import → cache:rebuild → deploy:hook) and diagnose real UUID, timing, and dependency failures." },
    { id: "on-call", name: "On-Call", icon: "bolt", domain: "back-end", domainLabel: "Mixed · Triage", tag: "Core", desc: "Production incident lab where Xdebug and watchdog reveal clues, drush cr only masks missing tags, and you must deploy the real root-cause fix." },
    { id: "views-bench", name: "Views Query Bench", icon: "db", domain: "site-building", domainLabel: "Site Building · 30%", tag: "Blueprint+", desc: "Configure Views relationships (LEFT vs INNER JOIN), contextual URL filters, and Distinct deduplication against live sample datasets." },
    { id: "service-wire", name: "Service Wire", icon: "layers", domain: "back-end", domainLabel: "Back End · 35%", tag: "Blueprint+", desc: "Wire *.services.yml dependency injection, Drupal 11 autowire, EventSubscriber priorities (higher runs first!), and OO #[Hook] attributes." },
    { id: "security-shield", name: "Security Shield", icon: "shield", domain: "front-end", domainLabel: "Front End / Back End", tag: "Blueprint+", desc: "Fire live XSS, SQL Injection, and CSRF attack payloads against Twig escaping, Database API queries, t() placeholders, and route tokens." },
    { id: "storage-router", name: "Storage Router", icon: "db", domain: "web-fundamentals", domainLabel: "Fundamentals · Site Building", tag: "Blueprint+", desc: "Route data across Config, State, Content, TempStore, Cache, Drupal 11 Recipes, Git, and CSS specificity under simulated deploys." }
  ];

  const STEPS = [
    { id: "brief", n: 1, label: "Brief" },
    { id: "build", n: 2, label: "Build" },
    { id: "predict", n: 3, label: "Predict" },
    { id: "run", n: 4, label: "Run" },
    { id: "debrief", n: 5, label: "Debrief" }
  ];

  const ENGINES = Object.assign({}, window.LabCoreEngines || {}, window.LabExtraEngines || {});
  const ALL_LEVELS = []
    .concat(window.LAB_LEVELS_CORE_A || [])
    .concat(window.LAB_LEVELS_CORE_B || [])
    .concat(window.LAB_LEVELS_EXTRA || []);

  const rootEl = document.getElementById("app");
  const chromeMeta = document.getElementById("chromeMeta");

  let view = "hub"; // "hub" | "level"
  let domainFilter = "all";
  let currentLevel = null;
  let step = "brief"; // "brief" | "build" | "predict" | "run" | "debrief"
  let state = null;
  let selectedBlockId = null;
  let predictionId = null;
  let lastResult = null;
  let attempts = 0;
  let usedHint = false;
  let hintIndex = 0;
  let diagnosisId = null;
  let diagnosisAccepted = false;
  let examChoice = null;
  let examFeedback = null;
  let levelMasteryAward = null;
  let dragPayload = null;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function icon(name, cls) {
    return '<svg class="i ' + (cls || "") + '" aria-hidden="true"><use href="#ic-' + esc(name) + '"/></svg>';
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function gameMeta(gameId) {
    return GAMES.find(function (g) { return g.id === gameId; }) || GAMES[0];
  }

  function levelsForGame(gameId) {
    return ALL_LEVELS.filter(function (l) { return l.game === gameId; }).sort(function (a, b) { return a.number - b.number; });
  }

  function updateChrome() {
    const snap = window.LabMastery.snapshot(ALL_LEVELS);
    chromeMeta.textContent = "Drupal 11 · " + snap.completed + "/" + snap.total + " solved · " + snap.xp + " XP" + (snap.due ? " · " + snap.due + " due" : "");
  }

  function openHub() {
    view = "hub";
    currentLevel = null;
    if (location.hash) history.replaceState(null, "", location.pathname);
    render();
  }

  function openLevel(levelId) {
    const lv = ALL_LEVELS.find(function (l) { return l.id === levelId; });
    if (!lv) return openHub();
    view = "level";
    currentLevel = lv;
    step = "build";
    state = clone(lv.initialState || {});
    selectedBlockId = lv.blocks && lv.blocks[0] ? lv.blocks[0].id : null;
    predictionId = null;
    lastResult = null;
    attempts = 0;
    usedHint = false;
    hintIndex = 0;
    diagnosisId = null;
    diagnosisAccepted = false;
    examChoice = null;
    examFeedback = null;
    levelMasteryAward = null;
    history.replaceState(null, "", "#" + lv.game + "/" + lv.id);
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function render() {
    updateChrome();
    if (view === "hub") {
      renderHub();
    } else {
      renderLevel();
    }
  }

  /* =========================================================================
   * HUB VIEW
   * ========================================================================= */
  function renderHub() {
    const snap = window.LabMastery.snapshot(ALL_LEVELS);
    const dueIds = window.LabMastery.dueLevelIds();
    const filtered = domainFilter === "all"
      ? GAMES
      : GAMES.filter(function (g) { return g.domain === domainFilter; });

    let html = '<main class="hub-wrap">';
    html += '<div class="hub-head">';
    html += '<div>';
    html += '<div class="hub-kicker">Acquia Certified Developer · Drupal 11</div>';
    html += '<h1>Systems Lab</h1>';
    html += '<p class="hub-lede">Playable Drupal 11 simulation labs — not trivia wrappers. Build real cache metadata, access matrices, Twig suggestions, content models, deploy pipelines, Views joins, DI containers, and security patches, predict what your build will do, then run the rule engine.</p>';
    html += '</div>';
    html += '<div class="row">';
    if (dueIds.length > 0) {
      html += '<button type="button" class="btn" data-open-level="' + esc(dueIds[0]) + '">' + icon("bolt") + ' Review Due (' + dueIds.length + ')</button>';
    }
    html += '<a class="btn sec" href="../games/">Study Arcade</a>';
    html += '</div>';
    html += '</div>';

    // Stats strip
    html += '<div class="stat-strip">';
    html += '<div class="stat-box"><div class="big">' + snap.completed + '<span class="mut">/' + snap.total + '</span></div><small>Levels Solved</small></div>';
    html += '<div class="stat-box"><div class="big">' + snap.firstTryCount + '</div><small>First-Try Unaided</small></div>';
    html += '<div class="stat-box"><div class="big">' + snap.xp + '</div><small>Lab XP (Namespaced)</small></div>';
    html += '<div class="stat-box"><div class="big">' + snap.due + '</div><small>Due Today (1/3/7d)</small></div>';
    html += '</div>';

    // Domain filter bar
    const filters = [
      { id: "all", label: "All 10 Labs (" + ALL_LEVELS.length + " levels)" },
      { id: "back-end", label: "Back End (35%)" },
      { id: "site-building", label: "Site Building (30%)" },
      { id: "front-end", label: "Front End (25%)" },
      { id: "web-fundamentals", label: "Fundamentals (10%)" }
    ];
    html += '<div class="filter-bar" role="tablist" aria-label="Filter labs by exam domain">';
    filters.forEach(function (f) {
      html += '<button type="button" role="tab" aria-selected="' + (domainFilter === f.id) + '" class="pill-btn' + (domainFilter === f.id ? " on" : "") + '" data-filter="' + f.id + '">' + esc(f.label) + '</button>';
    });
    html += '</div>';

    // Game cards grid
    html += '<div class="lab-grid">';
    filtered.forEach(function (g) {
      const lvs = levelsForGame(g.id);
      const prog = snap.perGame[g.id] || { done: 0, total: lvs.length };
      const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
      const nextLv = lvs.find(function (l) { return !snap.levels[l.id]; }) || lvs[0];
      html += '<article class="lab-card">';
      html += '<div class="lab-card-head">';
      html += '<div class="row"><div class="lab-icon">' + icon(g.icon) + '</div><div><h2>' + esc(g.name) + '</h2><div class="mono dim" style="font-size:11.5px">' + esc(g.domainLabel) + '</div></div></div>';
      html += '<span class="badge ' + (g.tag === "Core" ? "b-act" : "b-n") + '">' + esc(g.tag) + '</span>';
      html += '</div>';
      html += '<p>' + esc(g.desc) + '</p>';
      html += '<div class="meter" aria-label="Progress ' + pct + '%"><i style="width:' + pct + '%"></i></div>';
      html += '<div class="lab-card-foot">';
      html += '<span class="mono mut" style="font-size:12px">' + prog.done + '/' + prog.total + ' levels</span>';
      html += '<button type="button" class="btn sm" data-open-level="' + esc(nextLv.id) + '">' + (prog.done > 0 && prog.done < prog.total ? "Continue" : "Launch Lab") + '</button>';
      html += '</div>';
      html += '</article>';
    });
    html += '</div>';

    html += '<p class="mut mt-16" style="font-size:12.5px">Mastery uses its own storage namespace (<code>acquia-systems-lab-mastery</code>) so your existing Arcade progress and Quiz readiness remain untouched.</p>';
    html += '</main>';

    rootEl.innerHTML = html;

    rootEl.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        domainFilter = btn.getAttribute("data-filter");
        renderHub();
      });
    });
    rootEl.querySelectorAll("[data-open-level]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLevel(btn.getAttribute("data-open-level"));
      });
    });
  }

  /* =========================================================================
   * LEVEL TOP BAR & STEP ROUTER
   * ========================================================================= */
  function renderTopBar() {
    const g = gameMeta(currentLevel.game);
    const lvs = levelsForGame(currentLevel.game);
    const stepOrder = ["brief", "build", "predict", "run", "debrief"];
    const curIdx = stepOrder.indexOf(step);

    let html = '<header class="top">';
    html += '<button type="button" class="btn sec sm" id="btnBackHub" aria-label="Back to Systems Lab hub">← Hub</button>';
    html += '<div class="logo">' + icon(g.icon) + '</div>';
    html += '<div class="gname">' + esc(g.name) + '</div>';
    html += '<div class="lvl">Level ' + currentLevel.number + ' of ' + lvs.length + ' · <strong>' + esc(currentLevel.title) + '</strong></div>';

    html += '<div class="steps" role="list" aria-label="Level workflow steps">';
    STEPS.forEach(function (s, idx) {
      if (idx > 0) html += '<span class="sep" aria-hidden="true"></span>';
      const isDone = idx < curIdx;
      const isOn = idx === curIdx;
      const canJump = (s.id === "brief" || s.id === "build" || (s.id === "predict" && curIdx >= 1) || (s.id === "run" && lastResult) || (s.id === "debrief" && lastResult && lastResult.passed));
      html += '<button type="button" class="st' + (isDone ? " done" : "") + (isOn ? " on" : "") + (canJump ? " clickable" : "") + '" ' + (canJump ? 'data-step="' + s.id + '"' : "disabled") + '>';
      html += '<b>' + (isDone ? icon("check") : s.n) + '</b><span>' + esc(s.label) + '</span>';
      html += '</button>';
    });
    html += '</div>';
    html += '</header>';
    return html;
  }

  function renderLevel() {
    let html = renderTopBar();

    // Level switcher strip
    const lvs = levelsForGame(currentLevel.game);
    const snap = window.LabMastery.snapshot(ALL_LEVELS);
    html += '<div style="max-width:1480px;margin:10px auto 0;padding:0 24px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">';
    html += '<span class="mono dim" style="font-size:11.5px;margin-right:4px">LEVELS:</span>';
    lvs.forEach(function (l) {
      const done = !!snap.levels[l.id];
      const active = l.id === currentLevel.id;
      html += '<button type="button" class="pill-btn' + (active ? " on" : "") + '" data-switch-level="' + esc(l.id) + '" style="padding:3px 10px;font-size:12px">';
      html += (done ? "✓ " : "") + l.number + '. ' + esc(l.title);
      html += '</button>';
    });
    html += '</div>';

    if (step === "debrief" && lastResult && lastResult.passed) {
      html += renderDebrief();
    } else {
      html += renderWorkspace();
    }

    rootEl.innerHTML = html;
    bindLevelEvents();
  }

  /* =========================================================================
   * 3-COLUMN WORKSPACE (Brief / Build / Predict / Run)
   * ========================================================================= */
  function renderWorkspace() {
    let html = '<main class="workspace">';

    // LEFT COLUMN: Brief + Tools/Palette + Hints
    html += '<div class="col">';
    html += '<section class="panel">';
    html += '<div class="lbl"><span>Mission Brief</span><span class="badge b-n">' + esc(currentLevel.difficulty) + '</span></div>';
    html += '<h2 style="margin-bottom:8px">' + esc(currentLevel.title) + '</h2>';
    html += '<p style="font-size:13.5px;margin-bottom:10px">' + esc(currentLevel.brief) + '</p>';
    html += '<div class="hint-box">' + icon("bolt") + '<div><strong>Objective:</strong> ' + esc(currentLevel.objective) + '</div></div>';
    html += '</section>';

    // Game-specific left palette/controls
    html += renderLeftControls();

    // Progressive Hints (rich on early levels, fading later)
    if (currentLevel.hints && currentLevel.hints.length > 0) {
      html += '<section class="panel panel-tight">';
      html += '<div class="lbl"><span>Hints (' + hintIndex + '/' + currentLevel.hints.length + ')</span>';
      if (hintIndex < currentLevel.hints.length) {
        html += '<button type="button" class="btn sec sm" id="btnShowHint">Reveal Hint</button>';
      }
      html += '</div>';
      if (hintIndex === 0) {
        html += '<p class="dim" style="font-size:12.5px">Solving without hints earns full First-Try Unaided mastery credit.</p>';
      } else {
        for (let i = 0; i < hintIndex; i++) {
          html += '<div class="hint-box mt-8">' + icon("info") + '<span>' + esc(currentLevel.hints[i]) + '</span></div>';
        }
      }
      html += '</section>';
    } else {
      html += '<section class="panel panel-tight"><div class="lbl"><span>Hints</span><span class="dim">Faded (Advanced)</span></div><p class="dim" style="font-size:12.5px">No hints on higher levels — rely on the live schematic and telemetry.</p></section>';
    }
    html += '</div>';

    // CENTER COLUMN: Interactive System Model / Schematic
    html += '<div class="col">';
    html += renderCenterModel();
    if (step === "run" && lastResult) {
      html += renderRunOutcomePanel();
    }
    html += '</div>';

    // RIGHT COLUMN: Inspector + Prediction Lock + Run Action
    html += '<div class="col">';
    html += renderRightInspector();
    html += renderPredictionPanel();
    html += '</div>';

    html += '</main>';
    return html;
  }

  /* ---------------- LEFT CONTROLS PER GAME ---------------- */
  function renderLeftControls() {
    const g = currentLevel.game;
    if (g === "cache-lab") {
      const p = currentLevel.palette;
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Metadata Palette</span><span class="dim">Click or Drag</span></div>';
      h += '<p class="mut" style="font-size:12px;margin-bottom:10px">Selected block: <strong class="act">' + esc(selectedBlockId) + '</strong>. Click any chip to toggle it, or drag onto a block.</p>';
      h += '<div class="lbl" style="margin-top:8px">Cache Tags (invalidation)</div><div class="wrapf">';
      p.tags.forEach(function (t) {
        h += '<button type="button" class="chip tag" draggable="true" data-chip-kind="tag" data-chip-val="' + esc(t) + '">' + icon("tag") + esc(t) + '</button>';
      });
      h += '</div>';
      h += '<div class="lbl mt-12">Cache Contexts (variation)</div><div class="wrapf">';
      p.contexts.forEach(function (c) {
        h += '<button type="button" class="chip ctx" draggable="true" data-chip-kind="ctx" data-chip-val="' + esc(c) + '">' + icon("ctx") + esc(c) + '</button>';
      });
      h += '</div>';
      h += '<div class="lbl mt-12">Max-Age (TTL seconds)</div><div class="wrapf">';
      p.maxAges.forEach(function (a) {
        const lbl = a === -1 ? "-1 (permanent)" : (a === 0 ? "0 (uncacheable)" : a + "s");
        h += '<button type="button" class="chip age" draggable="true" data-chip-kind="age" data-chip-val="' + a + '">' + icon("age") + esc(lbl) + '</button>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "access-gate") {
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Role Permissions & Hook</span></div>';
      (currentLevel.roles || []).forEach(function (r) {
        const active = (state.permissions && state.permissions[r.id]) || [];
        h += '<div class="mt-8"><div class="mono" style="font-size:12px;color:var(--mut);margin-bottom:4px">' + esc(r.label) + '</div><div class="wrapf">';
        (currentLevel.permissionPool || []).forEach(function (perm) {
          const on = active.includes(perm.id);
          h += '<button type="button" class="chip neutral' + (on ? " selected" : "") + '" aria-pressed="' + on + '" data-toggle-perm="' + esc(r.id) + '::' + esc(perm.id) + '">' + (on ? icon("check") : "+") + ' ' + esc(perm.label) + '</button>';
        });
        h += '</div></div>';
      });
      h += '<div class="mt-12"><label class="lbl" for="selHookMode">hook_entity_access() Return</label>';
      h += '<select id="selHookMode" class="select-field">';
      (currentLevel.hookModes || []).forEach(function (hm) {
        h += '<option value="' + esc(hm.id) + '"' + (state.hookMode === hm.id ? " selected" : "") + '>' + esc(hm.label) + '</option>';
      });
      h += '</select></div>';

      if ((currentLevel.combineOps || []).length > 1) {
        h += '<div class="mt-12"><label class="lbl" for="selCombineOp">AccessResult Combination</label>';
        h += '<select id="selCombineOp" class="select-field">';
        currentLevel.combineOps.forEach(function (op) {
          h += '<option value="' + esc(op) + '"' + (state.combineOp === op ? " selected" : "") + '>' + esc(op) + '()</option>';
        });
        h += '</select></div>';
      }
      if (currentLevel.cacheMetaOptions) {
        h += '<div class="mt-12"><label class="lbl" for="selCacheMeta">AccessResult Cacheability</label>';
        h += '<select id="selCacheMeta" class="select-field">';
        currentLevel.cacheMetaOptions.forEach(function (cm) {
          h += '<option value="' + esc(cm.id) + '"' + (state.cacheMeta === cm.id ? " selected" : "") + '>' + esc(cm.label) + '</option>';
        });
        h += '</select></div>';
      }
      h += '</section>';
      return h;
    }

    if (g === "template-target") {
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Candidate Twig Templates</span></div>';
      h += '<p class="mut" style="font-size:12.5px;margin-bottom:8px">Pick a candidate filename or type one directly:</p>';
      h += '<input type="text" id="txtTemplate" class="text-input" value="' + esc(state.template || "") + '" aria-label="Twig template filename">';
      h += '<div class="stack mt-12">';
      (currentLevel.choices || []).forEach(function (ch) {
        const sel = state.template === ch;
        h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-pick-template="' + esc(ch) + '"><span class="r"></span><span class="mono" style="font-size:12.5px">' + esc(ch) + '</span></button>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "on-call") {
      const used = state.toolsUsed || [];
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Diagnostic Tools</span><span class="dim">' + used.length + ' run</span></div>';
      h += '<p class="mut" style="font-size:12.5px;margin-bottom:8px">Run live tools to inspect the production incident before deploying a fix.</p>';
      h += '<div class="stack">';
      (currentLevel.tools || []).forEach(function (t) {
        const ran = used.includes(t.id);
        h += '<button type="button" class="btn sec full" data-run-tool="' + esc(t.id) + '" style="justify-content:flex-start">' + icon("terminal") + '<span>' + esc(t.label) + (ran ? " ✓" : "") + '</span></button>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "release-train") {
      const available = (currentLevel.steps || []).filter(function (s) { return !(state.order || []).includes(s.id); });
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Available Commands</span></div>';
      if (available.length === 0) {
        h += '<p class="dim" style="font-size:12.5px">All commands are currently in the pipeline. Remove any trap commands on the center track.</p>';
      } else {
        h += '<div class="stack">';
        available.forEach(function (s) {
          h += '<button type="button" class="btn sec full" data-add-step="' + esc(s.id) + '" style="justify-content:flex-start">+ <span class="mono">' + esc(s.cmd) + '</span></button>';
        });
        h += '</div>';
      }
      if (currentLevel.diagnosisOptions) {
        h += '<div class="lbl mt-16"><span>Log Root-Cause Diagnosis</span></div>';
        currentLevel.diagnosisOptions.forEach(function (d) {
          const sel = state.diagnosis === d.id;
          h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-pick-diag="' + esc(d.id) + '"><span class="r"></span><span>' + esc(d.label) + '</span></button>';
        });
      }
      h += '</section>';
      return h;
    }

    if (g === "views-bench") {
      const v = state.views || {};
      const opts = currentLevel.options;
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Views UI Configuration</span></div>';
      h += '<div class="mt-8"><label class="lbl" for="vRel">Relationship</label><select id="vRel" class="select-field">';
      opts.relationships.forEach(function (o) { h += '<option value="' + esc(o.value) + '"' + (v.relationship === o.value ? " selected" : "") + '>' + esc(o.label) + '</option>'; });
      h += '</select></div>';
      h += '<div class="toggle-row mt-8"><label for="vReq">Require this relationship (INNER JOIN)</label><input type="checkbox" id="vReq"' + (v.requireRelationship ? " checked" : "") + '></div>';
      h += '<div class="mt-12"><label class="lbl" for="vFilt">Filter Criteria</label><select id="vFilt" class="select-field">';
      opts.filters.forEach(function (o) { h += '<option value="' + esc(o.value) + '"' + (v.filter === o.value ? " selected" : "") + '>' + esc(o.label) + '</option>'; });
      h += '</select></div>';
      h += '<div class="mt-12"><label class="lbl" for="vCtx">Contextual Filter</label><select id="vCtx" class="select-field">';
      opts.contextuals.forEach(function (o) { h += '<option value="' + esc(o.value) + '"' + (v.contextual === o.value ? " selected" : "") + '>' + esc(o.label) + '</option>'; });
      h += '</select></div>';
      h += '<div class="toggle-row mt-12"><label for="vDist">Query Settings: Distinct</label><input type="checkbox" id="vDist"' + (v.distinct ? " checked" : "") + '></div>';
      h += '</section>';
      return h;
    }

    return '<section class="panel"><div class="lbl"><span>Controls</span></div><p class="mut" style="font-size:13px">Configure the schematic in the center panel, then lock your prediction on the right before running.</p></section>';
  }

  /* ---------------- CENTER MODEL PER GAME ---------------- */
  function renderCenterModel() {
    const g = currentLevel.game;

    if (g === "cache-lab") {
      const bStatus = (lastResult && lastResult.details && lastResult.details.blockStatus) || {};
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Page Render Schematic</span><span class="mono dim">' + esc(currentLevel.url || "/") + '</span></div>';
      h += '<div class="browser"><div class="bbar"><i></i><i></i><i></i><div class="url">https://events.example.org' + esc(currentLevel.url || "/") + '</div></div><div class="bbody">';
      (currentLevel.blocks || []).forEach(function (b) {
        const cfg = (state.blocks && state.blocks[b.id]) || { tags: [], contexts: [], maxAge: -1 };
        const isSel = selectedBlockId === b.id;
        const st = step === "run" ? (bStatus[b.id] || "") : "";
        h += '<div class="blk' + (isSel ? " sel" : "") + (st ? " " + st : "") + '" tabindex="0" role="button" data-select-block="' + esc(b.id) + '" data-drop-block="' + esc(b.id) + '">';
        h += '<div class="row sb"><div class="nm">' + esc(b.title) + '</div><span class="mono dim" style="font-size:11.5px">id: ' + esc(b.id) + '</span></div>';
        h += '<p class="mut" style="font-size:12.5px;margin:4px 0 8px">' + esc(b.desc) + '</p>';
        h += '<div class="slot">';
        (cfg.tags || []).forEach(function (t) {
          h += '<button type="button" class="chip sm tag" data-rm-chip="' + esc(b.id) + '::tag::' + esc(t) + '" title="Remove tag">' + icon("tag") + esc(t) + ' ×</button>';
        });
        (cfg.contexts || []).forEach(function (c) {
          h += '<button type="button" class="chip sm ctx" data-rm-chip="' + esc(b.id) + '::ctx::' + esc(c) + '" title="Remove context">' + icon("ctx") + esc(c) + ' ×</button>';
        });
        const ageLbl = cfg.maxAge === -1 ? "max-age: -1" : (cfg.maxAge === 0 ? "max-age: 0" : "max-age: " + cfg.maxAge + "s");
        h += '<span class="chip sm age static">' + icon("age") + esc(ageLbl) + '</span>';
        h += '</div></div>';
      });
      h += '</div></div>';

      // Traffic script preview
      h += '<div class="lbl mt-16"><span>Simulated Traffic & Edits</span><span class="dim">Target hit rate ≥ ' + (currentLevel.minHitRate || 30) + '%</span></div>';
      h += '<div class="wrapf">';
      (currentLevel.timeline || []).forEach(function (ev, idx) {
        const cls = ev.type === "edit" ? "b-warn" : (ev.type === "tick" ? "b-act" : "b-n");
        h += '<span class="badge ' + cls + '">' + (idx + 1) + '. ' + esc(ev.label || ("+" + ev.seconds + "s")) + '</span>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "access-gate") {
      // Compute live preview matrix (without marking level passed)
      const preview = ENGINES["access-gate"](currentLevel, state);
      const matrix = preview.details.matrix || [];
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>User × Resource Access Matrix</span><span class="mono dim">' + esc(state.combineOp || "orIf") + '() · forbidden &gt; allowed &gt; neutral</span></div>';
      h += '<div class="matrix-wrap"><table class="matrix"><thead><tr><th>User</th>';
      (currentLevel.resources || []).forEach(function (r) {
        h += '<th>' + esc(r.label) + '</th>';
      });
      h += '</tr></thead><tbody>';
      matrix.forEach(function (row) {
        h += '<tr><td><strong>' + esc(row.user.name) + '</strong><div class="mono dim" style="font-size:11px">' + esc(row.user.role) + '</div></td>';
        row.cells.forEach(function (c) {
          const wantLbl = c.expected ? "Want: ALLOW" : "Want: DENY";
          if (step === "run" && lastResult) {
            const cls = c.match ? "cell-ok" : (c.granted ? "cell-bad" : "cell-warn");
            const badgeTone = c.combined === "allowed" ? "b-ok" : (c.combined === "forbidden" ? "b-bad" : "b-warn");
            const badgeIcon = c.combined === "allowed" ? "check" : (c.combined === "forbidden" ? "x" : "alert");
            h += '<td class="' + cls + '"><span class="badge ' + badgeTone + '">' + icon(badgeIcon) + esc(c.combined.toUpperCase()) + '</span><div class="mono dim" style="font-size:11px;margin-top:4px">' + wantLbl + '</div></td>';
          } else {
            h += '<td><span class="badge b-n">' + wantLbl + '</span><div class="mono dim" style="font-size:11px;margin-top:4px">Run sim to evaluate</div></td>';
          }
        });
        h += '</tr>';
      });
      h += '</tbody></table></div></section>';
      return h;
    }

    if (g === "template-target") {
      const resMap = {};
      if (step === "run" && lastResult && lastResult.details && lastResult.details.results) {
        lastResult.details.results.forEach(function (r) { resMap[r.target.id] = r; });
      }
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Render Targets on Page</span><span class="mono dim">Existing: ' + esc((currentLevel.existingTemplates || []).join(", ")) + '</span></div>';
      h += '<div class="stack">';
      (currentLevel.targets || []).forEach(function (t) {
        const rr = resMap[t.id];
        const cls = rr ? (rr.status === "ok" ? "good" : (rr.status === "bad" ? "leak" : "stale")) : "";
        h += '<div class="blk ' + cls + '" style="cursor:default">';
        h += '<div class="row sb"><div class="nm">' + esc(t.label) + '</div>';
        h += '<span class="badge ' + (t.wantHit ? "b-act" : "b-n") + '">' + (t.wantHit ? "INTENDED HIT" : "DO NOT OVERRIDE") + '</span></div>';
        if (rr) {
          const hitTone = rr.status === "ok" ? "b-ok" : (rr.status === "bad" ? "b-bad" : "b-warn");
          const hitIcon = rr.status === "ok" ? "check" : (rr.status === "bad" ? "x" : "alert");
          h += '<div class="row sb mt-8"><span class="mono mut" style="font-size:12px">Active winner: <code>' + esc(rr.winner || "none") + '</code></span>';
          h += '<span class="badge ' + hitTone + '">' + icon(hitIcon) + (rr.hitByPlayer ? "HIT" : "NOT HIT") + '</span></div>';
        }
        h += '</div>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "model-works" || g === "service-wire") {
      const slotRes = (step === "run" && lastResult && lastResult.details && lastResult.details.slotResults) || {};
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>' + (g === "model-works" ? "Entity Schema Workbench" : "Symfony DI & Hook Wiring") + '</span></div>';
      h += '<div class="stack">';
      (currentLevel.slots || []).forEach(function (sl) {
        const val = (state.slots && state.slots[sl.id]) || "";
        const st = slotRes[sl.id];
        h += '<div class="blk' + (st === "ok" ? " good" : (st === "warn" ? " stale" : (st === "bad" ? " leak" : ""))) + '" style="cursor:default">';
        h += '<label class="lbl" for="slot-' + esc(sl.id) + '">' + esc(sl.label) + '</label>';
        h += '<select id="slot-' + esc(sl.id) + '" class="select-field" data-slot-select="' + esc(sl.id) + '">';
        sl.options.forEach(function (o) {
          h += '<option value="' + esc(o.value) + '"' + (val === o.value ? " selected" : "") + '>' + esc(o.label) + '</option>';
        });
        h += '</select></div>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "release-train") {
      const order = state.order || [];
      const resMap = {};
      if (step === "run" && lastResult && lastResult.details && lastResult.details.stepResults) {
        lastResult.details.stepResults.forEach(function (sr) { resMap[sr.id] = sr; });
      }
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Deployment Pipeline Track</span><span class="dim">Move Up/Down or Remove</span></div>';
      if (currentLevel.logSnippet) {
        h += '<pre style="margin-bottom:12px">' + esc(currentLevel.logSnippet) + '</pre>';
      }
      h += '<div class="stack">';
      order.forEach(function (stepId, idx) {
        const meta = (currentLevel.steps || []).find(function (s) { return s.id === stepId; }) || { cmd: stepId, desc: "" };
        const sr = resMap[stepId];
        const cls = sr ? (" step-" + sr.tone) : "";
        h += '<div class="pipe-item' + cls + '">';
        h += '<div class="pipe-num">' + (idx + 1) + '</div>';
        h += '<div style="flex:1;min-width:0"><div class="mono" style="font-size:13px;font-weight:600">' + esc(meta.cmd) + '</div><div class="mut" style="font-size:12px">' + esc(meta.desc) + '</div></div>';
        h += '<div class="row" style="gap:4px">';
        h += '<button type="button" class="btn sec sm" aria-label="Move up" data-move-step="' + idx + '::-1"' + (idx === 0 ? " disabled" : "") + '>' + icon("arrow-up") + '</button>';
        h += '<button type="button" class="btn sec sm" aria-label="Move down" data-move-step="' + idx + '::1"' + (idx === order.length - 1 ? " disabled" : "") + '>' + icon("arrow-down") + '</button>';
        h += '<button type="button" class="btn sec sm" aria-label="Remove step" data-rm-step="' + idx + '">×</button>';
        h += '</div></div>';
      });
      h += '</div></section>';
      return h;
    }

    if (g === "on-call") {
      const used = state.toolsUsed || [];
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Incident Telemetry Console</span></div>';
      if (used.length === 0) {
        h += '<pre>Pager active. Run diagnostic tools on the left to inspect logs, headers, or Twig debug output.</pre>';
      } else {
        let logText = "";
        used.forEach(function (tid) {
          const t = (currentLevel.tools || []).find(function (x) { return x.id === tid; });
          if (t) logText += "$ " + t.label + "\n" + t.output + "\n\n";
        });
        h += '<pre>' + esc(logText.trim()) + '</pre>';
      }
      h += '<div class="lbl mt-16"><span>Choose Production Fix</span></div>';
      (currentLevel.fixes || []).forEach(function (f) {
        const sel = state.fixId === f.id;
        h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-pick-fix="' + esc(f.id) + '"><span class="r"></span><span>' + esc(f.label) + '</span></button>';
      });
      h += '</section>';
      return h;
    }

    if (g === "views-bench") {
      const rows = (step === "run" && lastResult && lastResult.details && lastResult.details.rows) || currentLevel.dataset || [];
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>' + (step === "run" ? "Simulated Views SQL Output" : "Sample Content Dataset") + '</span><span class="mono dim">Expected NIDs: [' + (currentLevel.expectedNids || []).join(", ") + ']</span></div>';
      if (currentLevel.urlArg) {
        h += '<p class="mono act" style="font-size:12px;margin-bottom:8px">Active URL argument: /' + esc(currentLevel.urlArg) + '</p>';
      }
      h += '<div class="matrix-wrap"><table class="matrix"><thead><tr><th>NID</th><th>Title</th><th>Status</th><th>Joined</th></tr></thead><tbody>';
      if (rows.length === 0) {
        h += '<tr><td colspan="4" class="dim">0 rows returned.</td></tr>';
      } else {
        rows.forEach(function (r) {
          const j = r.joined ? JSON.stringify(r.joined) : "—";
          h += '<tr><td class="mono">' + r.nid + '</td><td>' + esc(r.title) + '</td><td>' + (r.status ? "Published" : "Draft") + '</td><td class="mono dim" style="font-size:11.5px">' + esc(j) + '</td></tr>';
        });
      }
      h += '</tbody></table></div></section>';
      return h;
    }

    if (g === "security-shield") {
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Target Code & Defense Selection</span></div>';
      h += '<pre style="margin-bottom:12px">' + esc(currentLevel.snippet || "") + '</pre>';
      (currentLevel.defenses || []).forEach(function (d) {
        const sel = state.defenseId === d.id;
        h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-pick-defense="' + esc(d.id) + '"><span class="r"></span><span class="mono" style="font-size:12.5px">' + esc(d.label) + '</span></button>';
      });
      h += '</section>';
      return h;
    }

    if (g === "storage-router") {
      let h = '<section class="panel">';
      h += '<div class="lbl"><span>Storage Subsystem Assignments</span><span class="dim">Tested across drush cim &amp; drush cr</span></div>';
      h += '<div class="stack">';
      (currentLevel.items || []).forEach(function (it) {
        const val = (state.assignments && state.assignments[it.id]) || "";
        h += '<div class="blk" style="cursor:default">';
        h += '<label class="lbl" for="store-' + esc(it.id) + '">' + esc(it.label) + '</label>';
        h += '<select id="store-' + esc(it.id) + '" class="select-field" data-store-select="' + esc(it.id) + '">';
        (currentLevel.storageTypes || []).forEach(function (st) {
          h += '<option value="' + esc(st) + '"' + (val === st ? " selected" : "") + '>' + esc(st) + '</option>';
        });
        h += '</select></div>';
      });
      h += '</div></section>';
      return h;
    }

    return "";
  }

  /* ---------------- RUN OUTCOME PANEL ---------------- */
  function renderRunOutcomePanel() {
    const r = lastResult;
    const predRight = predictionId === r.outcome;
    let h = '<section class="panel">';
    h += '<div class="row sb" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">';
    h += '<span class="badge b-' + esc(r.outcomeBadge.tone) + '">' + icon(r.outcomeBadge.icon) + esc(r.outcomeBadge.label) + '</span>';
    h += '<span class="badge ' + (predRight ? "b-ok" : "b-warn") + '">' + icon(predRight ? "check" : "alert") + (predRight ? "Prediction Accurate" : "Prediction Missed") + '</span>';
    h += '</div>';
    h += '<p style="margin-bottom:12px">' + esc(r.summary) + '</p>';

    // Metrics
    if (r.metrics) {
      h += '<div class="wrapf" style="margin-bottom:12px">';
      Object.keys(r.metrics).forEach(function (k) {
        h += '<span class="badge b-n mono">' + esc(k) + ': ' + esc(r.metrics[k]) + '</span>';
      });
      h += '</div>';
    }

    // Event log
    h += '<div class="lbl"><span>Simulation Trace</span></div>';
    h += '<div class="timeline">';
    (r.events || []).slice(0, 12).forEach(function (ev) {
      h += '<div class="tl-row ' + esc(ev.tone || "ok") + '"><div><strong>' + esc(ev.label) + '</strong><div class="mut" style="font-size:12.5px">' + esc(ev.detail) + '</div></div>';
      h += '<span class="badge b-' + esc(ev.tone || "ok") + '">' + icon(ev.tone === "ok" ? "check" : (ev.tone === "warn" ? "alert" : "x")) + esc((ev.tone || "ok").toUpperCase()) + '</span></div>';
    });
    h += '</div>';

    if (r.passed) {
      h += '<div class="mt-16"><button type="button" class="btn full" id="btnGoDebrief">Continue to Debrief &amp; Exam Check →</button></div>';
    } else {
      // Anti-brute-force gate: must diagnose WHY before retrying
      h += '<div class="mt-16" style="border-top:1px solid var(--line);padding-top:14px">';
      h += '<div class="lbl"><span>Anti-Brute-Force Check · Explain Why It Failed</span></div>';
      h += '<p class="mut" style="font-size:13px;margin-bottom:8px">Pick the root cause of this simulation outcome to unlock Retry Build:</p>';
      (currentLevel.failureDiagnoses || []).forEach(function (fd) {
        const sel = diagnosisId === fd.id;
        h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-fail-diag="' + esc(fd.id) + '"><span class="r"></span><span>' + esc(fd.label) + '</span></button>';
      });
      if (diagnosisId && !diagnosisAccepted) {
        h += '<p class="warn mt-8" style="font-size:12.5px">Look closely at the trace above — that diagnosis does not match this run outcome (' + esc(r.outcome) + ').</p>';
      }
      h += '<div class="mt-12"><button type="button" class="btn full" id="btnRetryBuild"' + (diagnosisAccepted ? "" : " disabled") + '>Retry Build (Run #' + (attempts + 1) + ')</button></div>';
      h += '</div>';
    }
    h += '</section>';
    return h;
  }

  /* ---------------- RIGHT INSPECTOR & PREDICTION LOCK ---------------- */
  function renderRightInspector() {
    let h = '<section class="panel panel-tight">';
    h += '<div class="lbl"><span>Run Budget &amp; Status</span><span class="mono">Runs: ' + attempts + '</span></div>';
    h += '<div class="row sb" style="font-size:13px"><span class="mut">First-try bonus</span><span class="badge ' + (attempts === 0 && !usedHint ? "b-ok" : "b-n") + '">' + (attempts === 0 && !usedHint ? "Active (+30 XP)" : "Standard (+18 XP)") + '</span></div>';
    h += '</section>';
    return h;
  }

  function renderPredictionPanel() {
    let h = '<section class="panel">';
    h += '<div class="lbl"><span>Step 3 · Predict Before Running</span></div>';
    h += '<p class="mut" style="font-size:13px;margin-bottom:8px">Commit what <strong>your current build</strong> will do when executed. Predictions are graded against your actual build behavior.</p>';
    (currentLevel.predictions || []).forEach(function (pr, i) {
      const sel = predictionId === pr.id;
      h += '<button type="button" class="opt' + (sel ? " sel" : "") + '" data-predict="' + esc(pr.id) + '"><span class="k">' + String.fromCharCode(65 + i) + '</span><span>' + esc(pr.label) + '</span></button>';
    });
    const canRun = !!predictionId;
    h += '<div class="mt-16">';
    h += '<button type="button" class="btn full" id="btnRunSim"' + (canRun ? "" : " disabled") + '>' + icon("play") + ' Run Simulation</button>';
    if (!canRun) {
      h += '<p class="dim mt-8" style="font-size:12px;text-align:center">Select a prediction above to unlock Run.</p>';
    }
    h += '</div></section>';
    return h;
  }

  /* =========================================================================
   * DEBRIEF VIEW
   * ========================================================================= */
  function renderDebrief() {
    const db = currentLevel.debrief;
    const lvs = levelsForGame(currentLevel.game);
    const nextLv = lvs.find(function (l) { return l.number === currentLevel.number + 1; });

    let h = '<main class="debrief-wrap">';
    h += '<section class="panel">';
    h += '<div class="row sb" style="flex-wrap:wrap;gap:10px">';
    h += '<div><span class="badge b-ok">' + icon("check") + ' LEVEL SOLVED</span><h1 style="margin-top:8px">' + esc(currentLevel.title) + ' — Debrief</h1></div>';
    if (levelMasteryAward) {
      h += '<span class="badge b-act mono">+' + levelMasteryAward.xp + ' Lab XP</span>';
    }
    h += '</div>';

    h += '<div class="compare-grid mt-16">';
    h += '<div class="blk good" style="cursor:default"><div class="lbl">Your Passing Setup</div><pre>' + esc(JSON.stringify(state, null, 2)) + '</pre></div>';
    h += '<div class="blk" style="cursor:default"><div class="lbl">Reference Solution</div><p style="font-size:13.5px;margin-bottom:8px">' + esc(db.referenceSummary) + '</p><pre>' + esc(JSON.stringify(currentLevel.referenceSolution, null, 2)) + '</pre></div>';
    h += '</div>';

    h += '<div class="hint-box mt-16">' + icon("check") + '<div><strong>Drupal 11 Rule:</strong> ' + esc(db.rule) + '<div class="mono dim mt-8" style="font-size:11.5px">Verified source: ' + esc(db.source) + '</div></div></div>';
    h += '<div class="hint-box mt-12">' + icon("info") + '<div><strong>Where this sim simplifies Drupal:</strong> ' + esc(db.simplification) + '</div></div>';
    h += '</section>';

    // Unseen exam-style question
    const q = db.examQuestion;
    h += '<section class="panel">';
    h += '<div class="lbl"><span>Unseen Exam-Style Check</span><span class="dim">Spaced Review (1/3/7 days)</span></div>';
    h += '<h3 style="margin-bottom:10px">' + esc(q.prompt) + '</h3>';
    q.choices.forEach(function (ch, idx) {
      let cls = "";
      if (examChoice !== null) {
        if (idx === q.answer) cls = " right";
        else if (idx === examChoice) cls = " wrong";
      }
      h += '<button type="button" class="opt' + cls + '" data-exam-choice="' + idx + '"' + (examChoice !== null ? " disabled" : "") + '><span class="k">' + String.fromCharCode(65 + idx) + '</span><span>' + esc(ch) + '</span></button>';
    });
    if (examChoice !== null) {
      const ok = examChoice === q.answer;
      h += '<div class="hint-box mt-12">' + icon(ok ? "check" : "alert") + '<div><strong>' + (ok ? "Correct!" : "Review:") + '</strong> ' + esc(q.explanation) + (examFeedback ? '<div class="mono act mt-8" style="font-size:12px">' + esc(examFeedback.label) + '</div>' : "") + '</div></div>';
    }
    h += '<div class="row sb mt-16" style="flex-wrap:wrap;gap:10px">';
    h += '<button type="button" class="btn sec" id="btnDebriefHub">← All Labs</button>';
    if (nextLv) {
      h += '<button type="button" class="btn" data-open-next="' + esc(nextLv.id) + '">Next Level: ' + esc(nextLv.title) + ' →</button>';
    } else {
      h += '<button type="button" class="btn" id="btnDebriefFinish">Lab Complete · Return to Hub</button>';
    }
    h += '</div></section></main>';
    return h;
  }

  /* =========================================================================
   * EVENT BINDING
   * ========================================================================= */
  function bindLevelEvents() {
    const back = document.getElementById("btnBackHub");
    if (back) back.addEventListener("click", openHub);

    rootEl.querySelectorAll("[data-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        step = btn.getAttribute("data-step");
        render();
      });
    });

    rootEl.querySelectorAll("[data-switch-level]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLevel(btn.getAttribute("data-switch-level"));
      });
    });

    const hintBtn = document.getElementById("btnShowHint");
    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        usedHint = true;
        hintIndex = Math.min((currentLevel.hints || []).length, hintIndex + 1);
        render();
      });
    }

    // Cache Lab interactions (click-to-place AND drag-and-drop)
    rootEl.querySelectorAll("[data-select-block]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        if (e.target.closest("[data-rm-chip]")) return;
        selectedBlockId = el.getAttribute("data-select-block");
        render();
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectedBlockId = el.getAttribute("data-select-block");
          render();
        }
      });
      el.addEventListener("dragover", function (e) { e.preventDefault(); el.classList.add("sel"); });
      el.addEventListener("dragleave", function () { el.classList.remove("sel"); });
      el.addEventListener("drop", function (e) {
        e.preventDefault();
        if (!dragPayload) return;
        applyCacheChip(el.getAttribute("data-drop-block"), dragPayload.kind, dragPayload.val);
        dragPayload = null;
      });
    });

    rootEl.querySelectorAll("[data-chip-kind]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!selectedBlockId && currentLevel.blocks && currentLevel.blocks[0]) {
          selectedBlockId = currentLevel.blocks[0].id;
        }
        applyCacheChip(selectedBlockId, btn.getAttribute("data-chip-kind"), btn.getAttribute("data-chip-val"));
      });
      btn.addEventListener("dragstart", function () {
        dragPayload = { kind: btn.getAttribute("data-chip-kind"), val: btn.getAttribute("data-chip-val") };
      });
    });

    rootEl.querySelectorAll("[data-rm-chip]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        const parts = btn.getAttribute("data-rm-chip").split("::");
        removeCacheChip(parts[0], parts[1], parts[2]);
      });
    });

    // Access Gate interactions
    rootEl.querySelectorAll("[data-toggle-perm]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const parts = btn.getAttribute("data-toggle-perm").split("::");
        const roleId = parts[0], permId = parts[1];
        state.permissions = state.permissions || {};
        const arr = state.permissions[roleId] || [];
        const idx = arr.indexOf(permId);
        if (idx === -1) arr.push(permId);
        else arr.splice(idx, 1);
        state.permissions[roleId] = arr;
        resetRunForEdit();
      });
    });
    const selHook = document.getElementById("selHookMode");
    if (selHook) selHook.addEventListener("change", function () { state.hookMode = selHook.value; resetRunForEdit(); });
    const selComb = document.getElementById("selCombineOp");
    if (selComb) selComb.addEventListener("change", function () { state.combineOp = selComb.value; resetRunForEdit(); });
    const selCache = document.getElementById("selCacheMeta");
    if (selCache) selCache.addEventListener("change", function () { state.cacheMeta = selCache.value; resetRunForEdit(); });

    // Template Target interactions
    const txtTpl = document.getElementById("txtTemplate");
    if (txtTpl) txtTpl.addEventListener("input", function () { state.template = txtTpl.value; step = "build"; });
    rootEl.querySelectorAll("[data-pick-template]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.template = btn.getAttribute("data-pick-template");
        resetRunForEdit();
      });
    });

    // Model Works & Service Wire slots
    rootEl.querySelectorAll("[data-slot-select]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        state.slots = state.slots || {};
        state.slots[sel.getAttribute("data-slot-select")] = sel.value;
        resetRunForEdit();
      });
    });

    // Release Train ordering & diagnosis
    rootEl.querySelectorAll("[data-move-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const parts = btn.getAttribute("data-move-step").split("::");
        const idx = Number(parts[0]), dir = Number(parts[1]);
        const target = idx + dir;
        if (target < 0 || target >= state.order.length) return;
        const tmp = state.order[idx];
        state.order[idx] = state.order[target];
        state.order[target] = tmp;
        resetRunForEdit();
      });
    });
    rootEl.querySelectorAll("[data-rm-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.order.splice(Number(btn.getAttribute("data-rm-step")), 1);
        resetRunForEdit();
      });
    });
    rootEl.querySelectorAll("[data-add-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.order = state.order || [];
        state.order.push(btn.getAttribute("data-add-step"));
        resetRunForEdit();
      });
    });
    rootEl.querySelectorAll("[data-pick-diag]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.diagnosis = btn.getAttribute("data-pick-diag");
        resetRunForEdit();
      });
    });

    // On-Call tools & fixes
    rootEl.querySelectorAll("[data-run-tool]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.toolsUsed = state.toolsUsed || [];
        const tid = btn.getAttribute("data-run-tool");
        if (!state.toolsUsed.includes(tid)) state.toolsUsed.push(tid);
        render();
      });
    });
    rootEl.querySelectorAll("[data-pick-fix]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.fixId = btn.getAttribute("data-pick-fix");
        resetRunForEdit();
      });
    });

    // Views Bench controls
    const vRel = document.getElementById("vRel");
    if (vRel) vRel.addEventListener("change", function () { state.views.relationship = vRel.value; resetRunForEdit(); });
    const vReq = document.getElementById("vReq");
    if (vReq) vReq.addEventListener("change", function () { state.views.requireRelationship = vReq.checked; resetRunForEdit(); });
    const vFilt = document.getElementById("vFilt");
    if (vFilt) vFilt.addEventListener("change", function () { state.views.filter = vFilt.value; resetRunForEdit(); });
    const vCtx = document.getElementById("vCtx");
    if (vCtx) vCtx.addEventListener("change", function () { state.views.contextual = vCtx.value; resetRunForEdit(); });
    const vDist = document.getElementById("vDist");
    if (vDist) vDist.addEventListener("change", function () { state.views.distinct = vDist.checked; resetRunForEdit(); });

    // Security Shield defenses
    rootEl.querySelectorAll("[data-pick-defense]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.defenseId = btn.getAttribute("data-pick-defense");
        resetRunForEdit();
      });
    });

    // Storage Router selects
    rootEl.querySelectorAll("[data-store-select]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        state.assignments = state.assignments || {};
        state.assignments[sel.getAttribute("data-store-select")] = sel.value;
        resetRunForEdit();
      });
    });

    // Prediction & Run
    rootEl.querySelectorAll("[data-predict]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        predictionId = btn.getAttribute("data-predict");
        if (step === "build" || step === "brief") step = "predict";
        render();
      });
    });

    const runBtn = document.getElementById("btnRunSim");
    if (runBtn) {
      runBtn.addEventListener("click", function () {
        const engine = ENGINES[currentLevel.game];
        if (!engine || !predictionId) return;
        attempts += 1;
        lastResult = engine(currentLevel, state);
        step = "run";
        diagnosisId = null;
        diagnosisAccepted = false;
        if (lastResult.passed) {
          levelMasteryAward = window.LabMastery.recordLevelComplete(currentLevel, {
            firstTry: attempts === 1,
            predictionRight: predictionId === lastResult.outcome,
            usedHint: usedHint,
            attempts: attempts
          });
        }
        render();
      });
    }

    // Failure diagnosis gate (anti-brute-force)
    rootEl.querySelectorAll("[data-fail-diag]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        diagnosisId = btn.getAttribute("data-fail-diag");
        const fd = (currentLevel.failureDiagnoses || []).find(function (x) { return x.id === diagnosisId; });
        diagnosisAccepted = !!(fd && lastResult && (fd.correctFor.includes(lastResult.outcome) || fd.correctFor.includes("*")));
        render();
      });
    });

    const retryBtn = document.getElementById("btnRetryBuild");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        step = "build";
        predictionId = null;
        diagnosisId = null;
        diagnosisAccepted = false;
        render();
      });
    }

    const goDebrief = document.getElementById("btnGoDebrief");
    if (goDebrief) {
      goDebrief.addEventListener("click", function () {
        step = "debrief";
        render();
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    }

    // Debrief exam question & navigation
    rootEl.querySelectorAll("[data-exam-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (examChoice !== null) return;
        examChoice = Number(btn.getAttribute("data-exam-choice"));
        const ok = examChoice === currentLevel.debrief.examQuestion.answer;
        examFeedback = window.LabMastery.recordDebriefQuestion(currentLevel, { correct: ok });
        render();
      });
    });

    const dHub = document.getElementById("btnDebriefHub");
    if (dHub) dHub.addEventListener("click", openHub);
    const dFin = document.getElementById("btnDebriefFinish");
    if (dFin) dFin.addEventListener("click", openHub);
    rootEl.querySelectorAll("[data-open-next]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLevel(btn.getAttribute("data-open-next"));
      });
    });
  }

  function applyCacheChip(blockId, kind, val) {
    if (!blockId) return;
    state.blocks = state.blocks || {};
    state.blocks[blockId] = state.blocks[blockId] || { tags: [], contexts: [], maxAge: -1 };
    const b = state.blocks[blockId];
    if (kind === "tag") {
      if (b.tags.includes(val)) b.tags = b.tags.filter(function (x) { return x !== val; });
      else b.tags.push(val);
    } else if (kind === "ctx") {
      if (b.contexts.includes(val)) b.contexts = b.contexts.filter(function (x) { return x !== val; });
      else b.contexts.push(val);
    } else if (kind === "age") {
      b.maxAge = Number(val);
    }
    resetRunForEdit();
  }

  function removeCacheChip(blockId, kind, val) {
    const b = state.blocks && state.blocks[blockId];
    if (!b) return;
    if (kind === "tag") b.tags = b.tags.filter(function (x) { return x !== val; });
    if (kind === "ctx") b.contexts = b.contexts.filter(function (x) { return x !== val; });
    resetRunForEdit();
  }

  function resetRunForEdit() {
    if (step === "run") step = "build";
    render();
  }

  // Deep-link support via URL hash (#game/levelId)
  function bootFromHash() {
    const h = (location.hash || "").replace(/^#/, "");
    if (h) {
      const parts = h.split("/");
      const lvId = parts[1] || parts[0];
      const found = ALL_LEVELS.find(function (l) { return l.id === lvId || l.game === lvId; });
      if (found) return openLevel(found.id);
    }
    render();
  }

  window.addEventListener('hashchange', bootFromHash);
  bootFromHash();
})();
