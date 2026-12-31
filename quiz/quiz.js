(function () {
  const QUESTIONS_URL = "questions.json";
  const STORE_KEY = "acquia-cert-quiz";
  const BLUEPRINT = {
    "web-fundamentals": 6,
    "site-building": 18,
    "front-end": 15,
    "back-end": 21
  };
  const DOMAIN_LABEL = {
    "web-fundamentals": "Web fundamentals",
    "site-building": "Site building",
    "front-end": "Front end",
    "back-end": "Back end"
  };

  const setupEl = document.getElementById("setup");
  const quizEl = document.getElementById("quiz");
  const resultsEl = document.getElementById("results");
  const examReviewEl = document.getElementById("examReview");
  const loadError = document.getElementById("loadError");
  const meta = document.getElementById("meta");
  const bar = document.getElementById("bar");
  const timerEl = document.getElementById("timer");
  const qtimerEl = document.getElementById("qtimer");
  const streakEl = document.getElementById("streak");
  const hintEl = document.getElementById("hint");

  let bank = [];
  let history = loadHistory();
  let session = null;
  let timerId = null;

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    } catch (err) {
      return {};
    }
  }

  function saveHistory() {
    localStorage.setItem(STORE_KEY, JSON.stringify(history));
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    const left = a.slice().sort().join(",");
    const right = b.slice().sort().join(",");
    return left === right;
  }

  function sampleBlueprint(pool) {
    const picked = [];
    Object.keys(BLUEPRINT).forEach(function (domain) {
      const need = BLUEPRINT[domain];
      const fromDomain = shuffle(pool.filter(function (q) { return q.domain === domain; }));
      picked.push.apply(picked, fromDomain.slice(0, need));
    });
    return shuffle(picked);
  }

  function filterPool(opts) {
    return bank.filter(function (q) {
      if (opts.levels && opts.levels.length && opts.levels.indexOf(q.level) === -1) return false;
      if (opts.domains && opts.domains.length && opts.domains.indexOf(q.domain) === -1) return false;
      if (opts.idPrefix && q.id.indexOf(opts.idPrefix) !== 0) return false;
      if (opts.caveats && (q.tags || []).indexOf("drupal11-caveat") === -1 && !q.notes) return false;
      if (opts.tag && (q.tags || []).indexOf(opts.tag) === -1) return false;
      const record = history[q.id];
      if (opts.skipCorrect && record && record.lastCorrect) return false;
      if (opts.onlyMissed && !(record && record.lastCorrect === false)) return false;
      return true;
    });
  }

  function startSession(questions, config) {
    if (!questions.length) {
      loadError.hidden = false;
      loadError.textContent = "No questions matched those filters.";
      return;
    }
    session = {
      title: config.title,
      examMode: Boolean(config.examMode),
      timer: Boolean(config.timer),
      boss: Boolean(config.boss),
      perQuestion: config.perQuestion || 0,
      streak: 0,
      bestStreak: 0,
      questionEndsAt: null,
      startedAt: Date.now(),
      endsAt: config.timer ? Date.now() + 90 * 60 * 1000 : null,
      index: 0,
      questions: questions.map(function (q) {
        return {
          id: q.id,
          level: q.level,
          domain: q.domain,
          question: q.question,
          options: q.options,
          correct: q.correct.slice(),
          multi_select: q.multi_select,
          explanation: q.explanation,
          notes: q.notes,
          source: q.source,
          selected: [],
          flagged: false,
          revealed: false,
          timedOut: false
        };
      })
    };
    if (session.boss) session.examMode = false;
    setupEl.hidden = true;
    resultsEl.hidden = true;
    examReviewEl.hidden = true;
    quizEl.hidden = false;
    hintEl.hidden = false;
    timerEl.hidden = !session.timer;
    if (timerId) clearInterval(timerId);
    if (session.timer) {
      tickTimer();
      timerId = setInterval(tickTimer, 1000);
    }
    streakEl.hidden = !session.boss;
    updateStreak();
    startQuestionTimer();
    renderQuestion();
  }

  function updateStreak() {
    if (!session || !session.boss) return;
    streakEl.textContent = "Streak " + session.streak + " · best " + session.bestStreak;
  }

  function startQuestionTimer() {
    if (questionTimerId) clearInterval(questionTimerId);
    questionTimerId = null;
    if (!session.boss || !session.perQuestion) {
      qtimerEl.hidden = true;
      return;
    }
    qtimerEl.hidden = false;
    session.questionEndsAt = Date.now() + session.perQuestion * 1000;
    tickQuestionTimer();
    questionTimerId = setInterval(tickQuestionTimer, 250);
  }

  function tickQuestionTimer() {
    if (!session || !session.boss) return;
    const q = current();
    if (q.revealed) {
      qtimerEl.textContent = "—";
      return;
    }
    const left = Math.max(0, session.questionEndsAt - Date.now());
    qtimerEl.textContent = Math.ceil(left / 1000) + "s";
    qtimerEl.classList.toggle("fail", left <= 10000);
    if (left <= 0) {
      q.timedOut = true;
      q.revealed = true;
      session.streak = 0;
      updateStreak();
      renderQuestion();
    }
  }

  let questionTimerId = null;

  function tickTimer() {
    const left = session.endsAt - Date.now();
    if (left <= 0) {
      timerEl.textContent = "0:00";
      finish();
      return;
    }
    const mins = Math.floor(left / 60000);
    const secs = Math.floor((left % 60000) / 1000);
    timerEl.textContent = mins + ":" + String(secs).padStart(2, "0");
    if (left < 10 * 60 * 1000) timerEl.classList.add("fail");
  }

  function current() {
    return session.questions[session.index];
  }

  function renderQuestion() {
    const q = current();
    const n = session.index + 1;
    const total = session.questions.length;
    meta.textContent = n + " / " + total;
    bar.style.width = (n / total) * 100 + "%";
    document.getElementById("qKicker").textContent =
      (session.examMode
        ? "Question " + n + " of " + total
        : q.id + " · " + q.level + " · " + DOMAIN_LABEL[q.domain]) + (q.flagged ? " · flagged" : "");
    document.getElementById("qText").innerHTML = escapeHtml(q.question);
    const box = document.getElementById("choices");
    box.innerHTML = q.options.map(function (opt) {
      const on = q.selected.indexOf(opt.key) !== -1;
      let klass = "choice";
      if (on) klass += " selected";
      if (q.revealed) {
        if (q.correct.indexOf(opt.key) !== -1) klass += " correct";
        else if (on) klass += " wrong";
      }
      return '<button type="button" class="' + klass + '" data-key="' + opt.key + '"><b>' +
        opt.key + "</b><span>" + escapeHtml(opt.text) + "</span></button>";
    }).join("");
    const feedback = document.getElementById("feedback");
    const notes = document.getElementById("notes");
    if (q.revealed) {
      const ok = !q.timedOut && q.selected.length > 0 && sameSet(q.selected, q.correct);
      feedback.hidden = false;
      const lead = q.timedOut ? "Time's up. " : (ok ? "Correct. " : "Incorrect. ");
      const label = session.boss ? "Trap breakdown: " : "";
      feedback.textContent = lead + (ok ? "" : "Answer: " + q.correct.join(", ") + ". ") +
        label + (q.explanation || "");
      notes.hidden = !q.notes;
      notes.textContent = q.notes || "";
    } else {
      feedback.hidden = true;
      notes.hidden = true;
    }
    document.getElementById("prevBtn").disabled = session.boss || session.index === 0;
    document.getElementById("nextBtn").textContent =
      session.index === session.questions.length - 1 ? (session.examMode ? "Review" : "Finish") : "Next";
    document.getElementById("flagBtn").textContent = q.flagged ? "Unflag" : "Flag";
  }

  function toggleChoice(key) {
    const q = current();
    if (q.revealed && !session.examMode) return;
    if (q.timedOut) return;
    if (q.multi_select) {
      const i = q.selected.indexOf(key);
      if (i === -1) q.selected.push(key);
      else q.selected.splice(i, 1);
    } else {
      q.selected = [key];
    }
    if (!session.examMode) q.revealed = true;
    if (session.boss && q.revealed && !q.scored) {
      q.scored = true;
      if (sameSet(q.selected, q.correct)) {
        session.streak += 1;
        session.bestStreak = Math.max(session.bestStreak, session.streak);
      } else {
        session.streak = 0;
      }
      updateStreak();
    }
    renderQuestion();
  }

  function go(delta) {
    const next = session.index + delta;
    if (session.boss && delta < 0) return;
    if (next < 0) return;
    if (next >= session.questions.length) {
      if (session.examMode) showExamReview();
      else finish();
      return;
    }
    session.index = next;
    if (session.boss && !current().revealed) startQuestionTimer();
    renderQuestion();
  }

  function grade() {
    return session.questions.map(function (q) {
      const ok = !q.timedOut && q.selected.length > 0 && sameSet(q.selected, q.correct);
      history[q.id] = {
        lastCorrect: ok,
        lastAnswer: q.selected.slice(),
        date: new Date().toISOString().slice(0, 10)
      };
      return { q: q, ok: ok };
    });
  }

  function showExamReview() {
    const qs = session.questions;
    const answered = qs.filter(function (q) { return q.selected.length > 0; }).length;
    const flagged = qs.filter(function (q) { return q.flagged; }).length;
    document.getElementById("examReviewSummary").textContent =
      answered + " of " + qs.length + " answered · " + (qs.length - answered) + " unanswered · " +
      flagged + " flagged. Select a question to go back to it.";
    document.getElementById("examReviewGrid").innerHTML = qs.map(function (q, i) {
      const done = q.selected.length > 0;
      return '<button type="button" class="review-cell' + (done ? "" : " unanswered") +
        (q.flagged ? " flagged" : "") + '" data-jump="' + i + '"><b>' + (i + 1) + "</b><span>" +
        (done ? "Answered: " + escapeHtml(q.selected.slice().sort().join(", ")) : "Unanswered") +
        (q.flagged ? " · flagged" : "") + "</span></button>";
    }).join("");
    quizEl.hidden = true;
    examReviewEl.hidden = false;
  }

  function leaveExamReview(index) {
    examReviewEl.hidden = true;
    quizEl.hidden = false;
    if (typeof index === "number") session.index = index;
    renderQuestion();
  }

  function finish() {
    examReviewEl.hidden = true;
    if (timerId) clearInterval(timerId);
    if (questionTimerId) clearInterval(questionTimerId);
    const graded = grade();
    saveHistory();
    const right = graded.filter(function (row) { return row.ok; }).length;
    const total = graded.length;
    const pct = Math.round((right / total) * 100);
    const pass = pct >= 65;
    quizEl.hidden = true;
    setupEl.hidden = true;
    resultsEl.hidden = false;
    hintEl.hidden = true;
    timerEl.hidden = true;
    meta.textContent = "Done";
    bar.style.width = "100%";
    document.getElementById("scoreTitle").innerHTML =
      '<span class="' + (pass ? "pass" : "fail") + '">' + pct + "%</span> · " + right + " / " + total;
    document.getElementById("scoreLead").textContent =
      (pass ? "At or above the 65% pass mark. " : "Below 65%. Review the misses, then run another set. ") +
      session.title + " · " + Math.round((Date.now() - session.startedAt) / 60000) + " min" +
      (session.boss ? " · best streak " + session.bestStreak : "");
    const byDomain = {};
    graded.forEach(function (row) {
      const d = row.q.domain;
      byDomain[d] = byDomain[d] || { right: 0, total: 0 };
      byDomain[d].total += 1;
      if (row.ok) byDomain[d].right += 1;
    });
    document.getElementById("domainScores").innerHTML = Object.keys(BLUEPRINT).map(function (d) {
      const row = byDomain[d];
      if (!row) return "";
      return '<div class="card"><strong>' + Math.round((row.right / row.total) * 100) +
        "%</strong><span>" + DOMAIN_LABEL[d] + "<br>" + row.right + " / " + row.total + "</span></div>";
    }).join("");
    session.graded = graded;
    renderReview(false);
  }

  function renderReview(missedOnly) {
    const rows = missedOnly ? session.graded.filter(function (row) { return !row.ok; }) : session.graded;
    document.getElementById("reviewList").innerHTML = rows.map(function (row) {
      const q = row.q;
      return '<article class="review-item"><p class="kicker">' + escapeHtml(q.id) + " · " +
        DOMAIN_LABEL[q.domain] + '</p><h2>' + escapeHtml(q.question) + "</h2><p>Your answer: " +
        (q.timedOut ? "time's up" : (q.selected.join(", ") || "—")) + " · Correct: " + q.correct.join(", ") +
        (row.ok ? " · right" : " · wrong") + "</p><p>" + escapeHtml(q.explanation || "") + "</p>" +
        (q.notes ? "<p>" + escapeHtml(q.notes) + "</p>" : "") + "</article>";
    }).join("");
  }

  function downloadLog() {
    const lines = [
      "# Practice quiz log",
      "",
      "- **Set:** " + session.title,
      "- **Score:** " + session.graded.filter(function (r) { return r.ok; }).length + " / " + session.graded.length,
      "- **Date:** " + new Date().toISOString().slice(0, 10),
      "",
      "## Items",
      ""
    ];
    session.graded.forEach(function (row, i) {
      const q = row.q;
      lines.push("- **Q" + (i + 1) + " (" + q.id + ")** | Chosen: **" + (q.selected.join(",") || "—") +
        "** | " + (row.ok ? "correct" : "wrong") + " | " + q.question.replace(/\s+/g, " "));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quiz-" + new Date().toISOString().slice(0, 10) + ".md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetSetup() {
    if (timerId) clearInterval(timerId);
    if (questionTimerId) clearInterval(questionTimerId);
    qtimerEl.hidden = true;
    streakEl.hidden = true;
    session = null;
    examReviewEl.hidden = true;
    quizEl.hidden = true;
    resultsEl.hidden = true;
    setupEl.hidden = false;
    hintEl.hidden = true;
    timerEl.hidden = true;
    meta.textContent = bank.length + " questions";
    bar.style.width = "0%";
  }

  const presets = [
    {
      title: "Blueprint mock (60)",
      detail: "6 / 18 / 15 / 21 from the whole bank. Exam mode, 90 minutes.",
      run: function () {
        startSession(sampleBlueprint(bank), { title: "Blueprint mock", examMode: true, timer: true });
      }
    },
    {
      title: "Wassim beginner (60)",
      detail: "Exact beginner mock. Study mode.",
      run: function () {
        startSession(filterPool({ idPrefix: "beg-" }), { title: "Wassim beginner" });
      }
    },
    {
      title: "Wassim intermediate (60)",
      detail: "int-001 to int-060. Study mode.",
      run: function () {
        const qs = bank.filter(function (q) {
          return q.id.indexOf("int-") === 0 && Number(q.id.slice(4)) <= 60;
        });
        startSession(qs, { title: "Wassim intermediate" });
      }
    },
    {
      title: "Wassim expert (60)",
      detail: "Exact expert mock. Study mode.",
      run: function () {
        const qs = bank.filter(function (q) {
          return q.id.indexOf("exp-") === 0 && Number(q.id.slice(4)) <= 60;
        });
        startSession(qs, { title: "Wassim expert" });
      }
    },
    {
      title: "Original Drupal 11 deltas (60)",
      detail: "Original D11-only mock: PHP 8.3, Symfony 7, recipes, SDC, attributes, OO hooks. Study mode.",
      run: function () {
        startSession(tagPool("drupal11-delta"), { title: "Original Drupal 11 deltas" });
      }
    },
    {
      title: "Original Drupal 11 deltas exam (60)",
      detail: "Same 60 original D11 items, exam mode, 90-minute timer, blueprint mix 6/18/15/21.",
      run: function () {
        startSession(tagPool("drupal11-delta"), { title: "Original Drupal 11 deltas exam", examMode: true, timer: true });
      }
    },
    {
      title: "Drupal 11 caveats",
      detail: "Items with notes or the drupal11-caveat tag.",
      run: function () {
        startSession(filterPool({ caveats: true }), { title: "Drupal 11 caveats" });
      }
    },
    {
      title: "Missed in this browser",
      detail: "Questions this quiz marked wrong last time.",
      run: function () {
        startSession(filterPool({ onlyMissed: true }), { title: "Missed locally" });
      }
    }
  ];

  function tagPool(tag) {
    return shuffle(bank.filter(function (q) { return (q.tags || []).indexOf(tag) !== -1; }));
  }

  const hardPresets = [
    {
      title: "Hard Blueprint Mock (60)",
      detail: "6 / 18 / 15 / 21 by domain, intermediate and expert only (no beginner). Exam mode, 90 minutes.",
      run: function () {
        const pool = bank.filter(function (q) { return q.level !== "beginner"; });
        startSession(sampleBlueprint(pool), { title: "Hard Blueprint Mock", examMode: true, timer: true });
      }
    },
    {
      title: "Twig + PHP Gauntlet (60)",
      detail: "60 front-end and back-end questions, intermediate and expert only. Exam mode, 90 minutes.",
      run: function () {
        const pool = shuffle(bank.filter(function (q) {
          return (q.domain === "front-end" || q.domain === "back-end") && q.level !== "beginner";
        }));
        startSession(pool.slice(0, 60), { title: "Twig + PHP Gauntlet", examMode: true, timer: true });
      }
    },
    {
      title: "Twig Syntax Traps",
      detail: "30 hard Twig look-alikes: without, attach_library, attributes, trans, SDC. Instant trap breakdown.",
      run: function () {
        startSession(tagPool("twig-syntax-traps"), { title: "Twig Syntax Traps" });
      }
    },
    {
      title: "PHP & Backend Traps",
      detail: "33 hard PHP 8 / DI / cache / render / entity / form / route look-alikes. Instant trap breakdown.",
      run: function () {
        startSession(tagPool("php-backend-traps"), { title: "PHP & Backend Traps" });
      }
    },
    {
      title: "Drupal 11 Deltas",
      detail: "18 hard questions on PHP 8.3, Symfony 7, SDC, Recipes, Access Policy API, OOP hooks.",
      run: function () {
        startSession(tagPool("drupal-11-deltas"), { title: "Drupal 11 Deltas" });
      }
    },
    {
      title: "Hard Mode Speed Run / Boss Rush",
      detail: "30 mixed hard drills, 45 seconds per question, streak tracking, no going back, instant trap breakdown.",
      run: function () {
        const pool = shuffle(bank.filter(function (q) { return (q.tags || []).indexOf("hard-drill") !== -1; }));
        startSession(pool.slice(0, 30), {
          title: "Boss Rush",
          boss: true,
          perQuestion: 45
        });
      }
    }
  ];

  document.getElementById("hardPresets").innerHTML = hardPresets.map(function (p, i) {
    return '<button type="button" class="card hard" data-hard="' + i + '"><b>' + p.title +
      "</b><span>" + p.detail + "</span></button>";
  }).join("");

  document.getElementById("hardPresets").addEventListener("click", function (event) {
    const btn = event.target.closest("[data-hard]");
    if (!btn) return;
    loadError.hidden = true;
    hardPresets[Number(btn.dataset.hard)].run();
  });

  document.getElementById("presets").innerHTML = presets.map(function (p, i) {
    return '<button type="button" class="card" data-preset="' + i + '"><b>' + p.title +
      "</b><span>" + p.detail + "</span></button>";
  }).join("");

  document.getElementById("presets").addEventListener("click", function (event) {
    const btn = event.target.closest("[data-preset]");
    if (!btn) return;
    presets[Number(btn.dataset.preset)].run();
  });

  document.getElementById("custom").addEventListener("submit", function (event) {
    event.preventDefault();
    const form = event.target;
    const levels = Array.from(form.querySelectorAll('[name="level"]:checked')).map(function (el) { return el.value; });
    const domains = Array.from(form.querySelectorAll('[name="domain"]:checked')).map(function (el) { return el.value; });
    let pool = filterPool({
      levels: levels,
      domains: domains,
      skipCorrect: form.skipCorrect.checked,
      onlyMissed: form.onlyMissed.checked,
      caveats: form.caveats.checked,
      tag: form.hardOnly.checked ? "hard-drill" : null
    });
    pool = shuffle(pool);
    const count = Number(form.count.value) || pool.length;
    startSession(pool.slice(0, count), {
      title: "Custom set",
      examMode: form.examMode.checked,
      timer: form.timer.checked
    });
  });

  document.getElementById("choices").addEventListener("click", function (event) {
    const btn = event.target.closest(".choice");
    if (btn) toggleChoice(btn.dataset.key);
  });
  document.getElementById("nextBtn").addEventListener("click", function () { go(1); });
  document.getElementById("prevBtn").addEventListener("click", function () { go(-1); });
  document.getElementById("examReviewBack").addEventListener("click", function () { leaveExamReview(); });
  document.getElementById("examSubmit").addEventListener("click", finish);
  document.getElementById("examReviewGrid").addEventListener("click", function (event) {
    const btn = event.target.closest("[data-jump]");
    if (btn) leaveExamReview(Number(btn.dataset.jump));
  });
  document.getElementById("flagBtn").addEventListener("click", function () {
    current().flagged = !current().flagged;
    renderQuestion();
  });
  document.getElementById("again").addEventListener("click", resetSetup);
  document.getElementById("reviewMissed").addEventListener("click", function () { renderReview(true); });
  document.getElementById("downloadLog").addEventListener("click", downloadLog);

  document.addEventListener("keydown", function (event) {
    if (setupEl.hidden === false) return;
    if (examReviewEl.hidden === false) {
      if (event.key === "Escape") resetSetup();
      return;
    }
    if (event.target.tagName === "INPUT") return;
    const key = event.key.toUpperCase();
    if ("ABCDEF".indexOf(key) !== -1 && quizEl.hidden === false) {
      event.preventDefault();
      toggleChoice(key);
    }
    if (event.key === "Enter" && quizEl.hidden === false) {
      event.preventDefault();
      go(1);
    }
    if (key === "P" && quizEl.hidden === false) go(-1);
    if (key === "F" && quizEl.hidden === false && event.target.id !== "flagBtn") {
      current().flagged = !current().flagged;
      renderQuestion();
    }
    if (event.key === "Escape") resetSetup();
  });

  fetch(QUESTIONS_URL)
    .then(function (res) {
      if (!res.ok) throw new Error("Could not load " + QUESTIONS_URL);
      return res.json();
    })
    .then(function (doc) {
      bank = doc.questions || [];
      meta.textContent = bank.length + " questions";
      const bankCount = document.getElementById("bankCount");
      if (bankCount) bankCount.textContent = String(bank.length);
      const countInput = document.querySelector('#custom input[name="count"]');
      if (countInput) countInput.max = String(bank.length);
    })
    .catch(function (err) {
      loadError.hidden = false;
      loadError.textContent = err.message + " Could not load questions.json.";
    });
})();
