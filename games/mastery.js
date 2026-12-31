(function (root) {
  const KEY = "acquia-arcade-mastery";
  const DAY = 24 * 60 * 60 * 1000;
  const INTERVALS = [1, 3, 7];
  const MIN_FIRST = 20;
  const MIN_COVERAGE = 0.08;
  const DOMAINS = ["web-fundamentals", "site-building", "front-end", "back-end"];
  const RANKS = [
    { min: 85, id: "exam-ready", label: "Exam-ready" },
    { min: 70, id: "fluent", label: "Fluent" },
    { min: 55, id: "solid", label: "Solid" },
    { min: 40, id: "working", label: "Working" },
    { min: 0, id: "novice", label: "Novice" }
  ];

  function empty() {
    return {
      version: 1,
      xp: 0,
      items: {},
      domainXp: { "web-fundamentals": 0, "site-building": 0, "front-end": 0, "back-end": 0 }
    };
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw || typeof raw !== "object") return empty();
      raw.items = raw.items || {};
      raw.domainXp = raw.domainXp || empty().domainXp;
      raw.xp = Number(raw.xp || 0);
      return raw;
    } catch (err) {
      return empty();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function endOfDay(ts) {
    const d = new Date(ts);
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  function nextStep(days) {
    if (!days || days < 1) return 1;
    if (days < 3) return 3;
    return 7;
  }

  function item(state, id) {
    if (!state.items[id]) {
      state.items[id] = {
        seen: 0,
        unaided: 0,
        firstUnaided: null,
        lastCorrect: null,
        lastAt: 0,
        dueAt: 0,
        intervalDays: 0,
        lastAided: false,
        hadMiss: false,
        delayedN: 0,
        delayedOk: 0
      };
    }
    return state.items[id];
  }

  function record(q, opts) {
    opts = opts || {};
    const now = opts.now || Date.now();
    const correct = !!opts.correct;
    const aided = !!opts.aided;
    const state = load();
    const row = item(state, q.id);
    const firstTime = row.seen === 0;
    const due = row.dueAt && now >= row.dueAt;
    const early = row.dueAt && now < row.dueAt;
    const prevLastCorrect = row.lastCorrect;
    row.seen += 1;
    row.lastAt = now;
    row.lastAided = aided;
    if (!correct) row.hadMiss = true;
    if (!aided) row.unaided += 1;
    if (!aided && row.firstUnaided === null) row.firstUnaided = correct;

    let xp = 0;
    let kind = "miss";
    let label = "Miss. Due tomorrow.";

    if (aided && correct) {
      xp = 3;
      kind = "aided";
      label = "Aided solve. Practice only.";
      if (!row.dueAt) {
        row.intervalDays = 1;
        row.dueAt = now + DAY;
      }
    } else if (!correct) {
      xp = 0;
      kind = firstTime ? "first-miss" : "miss";
      label = "Miss. Due tomorrow.";
      row.lastCorrect = false;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else if (firstTime) {
      xp = 15;
      kind = "first-correct";
      label = "First unaided hit.";
      row.lastCorrect = true;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else if (early) {
      xp = 2;
      kind = "early";
      label = "Early rematch. Spacing unchanged.";
      row.lastCorrect = true;
    } else if (due && (prevLastCorrect === false || row.hadMiss)) {
      xp = 40;
      kind = "recovery";
      label = "Recovered an old miss.";
      row.lastCorrect = true;
      row.hadMiss = false;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else {
      xp = 25;
      kind = "delayed";
      label = "Delayed recall.";
      row.lastCorrect = true;
      row.intervalDays = nextStep(row.intervalDays || 1);
      row.dueAt = now + row.intervalDays * DAY;
    }

    if (kind === "delayed" || kind === "recovery") {
      row.delayedN += 1;
      if (correct) row.delayedOk += 1;
    }

    state.xp += xp;
    if (q.domain && state.domainXp[q.domain] !== undefined) {
      const domainPay = kind === "recovery" || kind === "delayed" || kind === "first-correct" ? xp : Math.min(xp, 3);
      state.domainXp[q.domain] += domainPay;
    }
    save(state);
    return { xp: xp, kind: kind, label: label, dueAt: row.dueAt, totalXp: state.xp };
  }

  function dueIds(now) {
    now = now || Date.now();
    const horizon = endOfDay(now);
    const state = load();
    const ids = [];
    Object.keys(state.items).forEach(function (id) {
      const row = state.items[id];
      if (row.dueAt && row.dueAt <= horizon) ids.push(id);
    });
    return ids;
  }

  function dueQuestions(bank, now) {
    const set = {};
    dueIds(now).forEach(function (id) { set[id] = true; });
    return bank.filter(function (q) { return set[q.id]; });
  }

  function unseen(bank) {
    const state = load();
    return bank.filter(function (q) { return !state.items[q.id]; });
  }

  function statsFor(bank, domain) {
    const state = load();
    const pool = domain ? bank.filter(function (q) { return q.domain === domain; }) : bank;
    let firstN = 0;
    let firstOk = 0;
    let delayedN = 0;
    let delayedOk = 0;
    let unaidedSeen = 0;
    pool.forEach(function (q) {
      const row = state.items[q.id];
      if (!row) return;
      if (row.unaided > 0) unaidedSeen += 1;
      if (row.firstUnaided !== null) {
        firstN += 1;
        if (row.firstUnaided) firstOk += 1;
      }
      delayedN += row.delayedN || 0;
      delayedOk += row.delayedOk || 0;
    });
    const coverage = pool.length ? unaidedSeen / pool.length : 0;
    const firstAcc = firstN ? firstOk / firstN : 0;
    const delayedAcc = delayedN ? delayedOk / delayedN : firstAcc;
    const ready = firstN >= MIN_FIRST && coverage >= MIN_COVERAGE;
    const score = 100 * (0.55 * firstAcc + 0.30 * delayedAcc + 0.15 * coverage);
    return {
      firstN: firstN,
      firstOk: firstOk,
      firstAcc: firstAcc,
      delayedN: delayedN,
      delayedAcc: delayedAcc,
      coverage: coverage,
      unaidedSeen: unaidedSeen,
      pool: pool.length,
      ready: ready,
      score: score,
      needFirst: Math.max(0, MIN_FIRST - firstN)
    };
  }

  function rankFor(score, ready) {
    if (!ready) return { id: "unranked", label: "Unranked" };
    for (let i = 0; i < RANKS.length; i += 1) {
      if (score >= RANKS[i].min) return RANKS[i];
    }
    return RANKS[RANKS.length - 1];
  }

  function snapshot(bank) {
    const state = load();
    const overall = statsFor(bank);
    const domains = {};
    DOMAINS.forEach(function (id) {
      const st = statsFor(bank, id);
      domains[id] = {
        stats: st,
        rank: rankFor(st.score, st.ready),
        xp: state.domainXp[id] || 0
      };
    });
    const ranked = DOMAINS.map(function (id) { return domains[id].rank; }).filter(function (r) { return r.id !== "unranked"; });
    let overallRank = { id: "unranked", label: "Unranked" };
    if (ranked.length) {
      const mean = ranked.reduce(function (sum, r) {
        const found = RANKS.find(function (x) { return x.id === r.id; });
        return sum + (found ? found.min : 0);
      }, 0) / ranked.length;
      overallRank = rankFor(mean, true);
    }
    return {
      xp: state.xp,
      due: dueIds().length,
      overall: overall,
      overallRank: overall.ready ? rankFor(overall.score, true) : overallRank,
      domains: domains
    };
  }

  function preferDue(list, now) {
    const set = {};
    dueIds(now).forEach(function (id) { set[id] = true; });
    const due = [];
    const rest = [];
    list.forEach(function (q) {
      if (set[q.id]) due.push(q);
      else rest.push(q);
    });
    return due.concat(rest);
  }

  root.AcquiaMastery = {
    KEY: KEY,
    MIN_FIRST: MIN_FIRST,
    load: load,
    save: save,
    record: record,
    dueIds: dueIds,
    dueQuestions: dueQuestions,
    unseen: unseen,
    statsFor: statsFor,
    snapshot: snapshot,
    rankFor: rankFor,
    preferDue: preferDue,
    INTERVALS: INTERVALS
  };
})(window);
