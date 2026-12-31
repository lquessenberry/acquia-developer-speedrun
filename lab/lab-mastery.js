/* Namespaced spaced mastery for Systems Lab (does not touch acquia-arcade-mastery) */
(function (root) {
  const KEY = "acquia-systems-lab-mastery";
  const DAY = 24 * 60 * 60 * 1000;
  const DOMAINS = ["web-fundamentals", "site-building", "front-end", "back-end"];

  function empty() {
    return {
      version: 1,
      xp: 0,
      levels: {},
      items: {},
      domainXp: { "web-fundamentals": 0, "site-building": 0, "front-end": 0, "back-end": 0 }
    };
  }

  function load() {
    try {
      if (typeof localStorage === "undefined") return empty();
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw || typeof raw !== "object") return empty();
      raw.levels = raw.levels || {};
      raw.items = raw.items || {};
      raw.domainXp = raw.domainXp || empty().domainXp;
      raw.xp = Number(raw.xp || 0);
      return raw;
    } catch (err) {
      return empty();
    }
  }

  function save(state) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(KEY, JSON.stringify(state));
      }
    } catch (err) {
      // ignore storage quota errors
    }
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

  function ensureItem(state, id) {
    if (!state.items[id]) {
      state.items[id] = {
        seen: 0,
        unaided: 0,
        firstUnaided: null,
        lastCorrect: null,
        lastAt: 0,
        dueAt: 0,
        intervalDays: 0,
        hadMiss: false,
        delayedN: 0,
        delayedOk: 0
      };
    }
    return state.items[id];
  }

  function recordLevelComplete(level, opts) {
    opts = opts || {};
    const now = opts.now || Date.now();
    const firstTry = !!opts.firstTry;
    const predictionRight = !!opts.predictionRight;
    const usedHint = !!opts.usedHint;
    const state = load();
    const prev = state.levels[level.id];
    const isFirst = !prev;
    let xp = isFirst ? (firstTry && !usedHint ? 30 : 18) : 5;
    if (predictionRight && isFirst) xp += 10;

    state.levels[level.id] = {
      completedAt: now,
      attempts: (prev ? prev.attempts : 0) + (opts.attempts || 1),
      firstTryUnaided: prev ? prev.firstTryUnaided : (firstTry && !usedHint),
      bestPrediction: prev ? (prev.bestPrediction || predictionRight) : predictionRight,
      domain: level.domain
    };

    state.xp += xp;
    if (level.domain && state.domainXp[level.domain] !== undefined) {
      state.domainXp[level.domain] += xp;
    }
    save(state);
    return { xp: xp, isFirst: isFirst, totalXp: state.xp };
  }

  function recordDebriefQuestion(level, opts) {
    opts = opts || {};
    const now = opts.now || Date.now();
    const correct = !!opts.correct;
    const state = load();
    const row = ensureItem(state, level.id + "::q");
    const firstTime = row.seen === 0;
    const due = row.dueAt && now >= row.dueAt;
    const early = row.dueAt && now < row.dueAt;
    const prevLastCorrect = row.lastCorrect;

    row.seen += 1;
    row.lastAt = now;
    row.unaided += 1;
    if (!correct) row.hadMiss = true;
    if (row.firstUnaided === null) row.firstUnaided = correct;

    let xp = 0;
    let kind = "miss";
    let label = "Miss. Scheduled for 1-day review.";

    if (!correct) {
      row.lastCorrect = false;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else if (firstTime) {
      xp = 15;
      kind = "first-correct";
      label = "First unaided hit (+15 XP). Next review in 1 day.";
      row.lastCorrect = true;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else if (early) {
      xp = 2;
      kind = "early";
      label = "Early review (+2 XP). Spacing unchanged.";
      row.lastCorrect = true;
    } else if (due && (prevLastCorrect === false || row.hadMiss)) {
      xp = 40;
      kind = "recovery";
      label = "Recovered old miss (+40 XP).";
      row.lastCorrect = true;
      row.hadMiss = false;
      row.intervalDays = 1;
      row.dueAt = now + DAY;
    } else {
      xp = 25;
      kind = "delayed";
      label = "Delayed recall (+25 XP).";
      row.lastCorrect = true;
      row.intervalDays = nextStep(row.intervalDays || 1);
      row.dueAt = now + row.intervalDays * DAY;
    }

    if (kind === "delayed" || kind === "recovery") {
      row.delayedN += 1;
      if (correct) row.delayedOk += 1;
    }

    state.xp += xp;
    if (level.domain && state.domainXp[level.domain] !== undefined) {
      state.domainXp[level.domain] += xp;
    }
    save(state);
    return { xp: xp, kind: kind, label: label, dueAt: row.dueAt, totalXp: state.xp };
  }

  function dueLevelIds(now) {
    now = now || Date.now();
    const horizon = endOfDay(now);
    const state = load();
    const out = [];
    Object.keys(state.items).forEach(function (k) {
      const row = state.items[k];
      if (row.dueAt && row.dueAt <= horizon) {
        out.push(k.replace(/::q$/, ""));
      }
    });
    return out;
  }

  function snapshot(allLevels) {
    const state = load();
    const completed = Object.keys(state.levels).length;
    const firstTryCount = Object.values(state.levels).filter(function (l) { return l.firstTryUnaided; }).length;
    const due = dueLevelIds().length;
    const perGame = {};
    allLevels.forEach(function (lv) {
      if (!perGame[lv.game]) perGame[lv.game] = { total: 0, done: 0 };
      perGame[lv.game].total += 1;
      if (state.levels[lv.id]) perGame[lv.game].done += 1;
    });
    return {
      xp: state.xp,
      completed: completed,
      total: allLevels.length,
      firstTryCount: firstTryCount,
      due: due,
      perGame: perGame,
      levels: state.levels,
      domainXp: state.domainXp
    };
  }

  const api = {
    KEY: KEY,
    DOMAINS: DOMAINS,
    load: load,
    recordLevelComplete: recordLevelComplete,
    recordDebriefQuestion: recordDebriefQuestion,
    dueLevelIds: dueLevelIds,
    snapshot: snapshot
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.LabMastery = api;
})(typeof window !== "undefined" ? window : globalThis);
