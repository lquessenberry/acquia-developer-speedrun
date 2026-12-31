(function () {
  const QUESTIONS_URL = new URL("../quiz/questions.json", document.currentScript.src).href;
  const STORE = "acquia-arcade-scores";
  const DOMAINS = [
    { id: "web-fundamentals", label: "Fundamentals", short: "HTML / CSS / Git", color: "#4db2e8" },
    { id: "site-building", label: "Site Building", short: "Fields & Views", color: "#f0b429" },
    { id: "front-end", label: "Theming", short: "Twig & SDC", color: "#3ecf8e" },
    { id: "back-end", label: "Backend", short: "PHP & APIs", color: "#ff6b7a" }
  ];
  const VALUES = [200, 400, 600, 800, 1000];
  const WHEEL = [
    { label: "$300", score: 300 },
    { label: "$400", score: 400 },
    { label: "$500", score: 500 },
    { label: "$600", score: 600 },
    { label: "$700", score: 700 },
    { label: "$800", score: 800 },
    { label: "$350", score: 350 },
    { label: "$450", score: 450 },
    { label: "$550", score: 550 },
    { label: "$900", score: 900 },
    { label: "$2500", score: 2500 },
    { label: "BANKRUPT", score: 0, bankrupt: true }
  ];

  const hubEl = document.getElementById("hub");
  const tableEl = document.getElementById("table");
  const rootEl = document.getElementById("gameRoot");
  const hudEl = document.getElementById("gameHud");
  const hintEl = document.getElementById("hint");
  const loadError = document.getElementById("loadError");
  const meta = document.getElementById("meta");

  let bank = [];
  let used = new Set();
  let unmount = null;

  const GAMES = [
    {
      id: "jeopardy",
      emoji: "▣",
      title: "Jeopardy",
      blurb: "Four exam domains. Five dollar values. Pick a cell, take the clue, keep the board.",
      help: "Categories are the Acquia blueprint domains. Correct answers add the cell value; misses subtract it. Clear the board, then play a Final clue.",
      hint: "Click a dollar amount. Keys A–D pick an answer.",
      start: startJeopardy
    },
    {
      id: "wheel",
      emoji: "◎",
      title: "Wheel of Fortune",
      blurb: "Spin for cash, guess consonants, buy vowels, solve the Drupal phrase.",
      help: "The puzzle is a short correct answer from the bank. The question is your clue. Vowels cost $250.",
      hint: "Spin, then click a letter. Type to solve.",
      start: startWheel
    },
    {
      id: "hangman",
      emoji: "⌂",
      title: "Hangman",
      blurb: "Six misses. Guess the answer letters while the exam question sits above the gallows.",
      help: "Same short-answer pool as the wheel. Domain is the category. Wrong letters build the figure.",
      hint: "Click letters or type A–Z. Enter solves if you type the full phrase in the box.",
      start: startHangman
    },
    {
      id: "pursuit",
      emoji: "◆",
      title: "Trivial Pursuit",
      blurb: "Roll, move, and collect four domain wedges. First to fill the pie sits a championship clue.",
      help: "Corners are headquarters. A correct answer on a HQ space earns that domain’s wedge. After four wedges, one more correct answer anywhere wins.",
      hint: "Roll, then answer with A–D.",
      start: startPursuit
    },
    {
      id: "anticipation",
      emoji: "✦",
      title: "Anticipation",
      blurb: "NES living-room energy: spin, land on a color, watch the answer draw itself, interrupt when you know it.",
      help: "Collect one token per domain. While the sketch fills in, pick the multiple-choice answer. Faster correct answers score more. Four tokens wins.",
      hint: "Spin to move. Answer before the sketch finishes for the bonus.",
      start: startAnticipation
    }
  ];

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

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function domainById(id) {
    return DOMAINS.find(function (d) { return d.id === id; }) || DOMAINS[0];
  }

  function correctText(q) {
    const hit = (q.options || []).find(function (o) { return (q.correct || []).indexOf(o.key) !== -1; });
    return hit ? hit.text : "";
  }

  function isPuzzle(q) {
    const text = correctText(q).replace(/`/g, "").trim();
    const letters = text.replace(/[^A-Za-z]/g, "");
    const words = text.split(/\s+/).filter(Boolean);
    return letters.length >= 4 && letters.length <= 40 && words.length <= 7;
  }

  function puzzles() {
    return bank.filter(isPuzzle);
  }

  function takeQuestion(filterFn) {
    const pool = shuffle(bank.filter(function (q) {
      return !used.has(q.id) && (!filterFn || filterFn(q));
    }));
    const q = pool[0] || shuffle(bank.filter(filterFn || function () { return true; }))[0];
    if (q) used.add(q.id);
    return q;
  }

  function takePuzzle() {
    const pool = shuffle(puzzles().filter(function (q) { return !used.has(q.id); }));
    const q = pool[0] || shuffle(puzzles())[0];
    if (q) used.add(q.id);
    return q;
  }

  function maskPhrase(text, guessed) {
    return text.split("").map(function (ch) {
      if (/[A-Za-z]/.test(ch)) {
        return guessed[ch.toUpperCase()] ? ch.toUpperCase() : "_";
      }
      return ch;
    }).join("");
  }

  function lettersIn(text) {
    return Array.from(new Set(text.toUpperCase().replace(/[^A-Z]/g, "").split("")));
  }

  function showHub() {
    if (unmount) { unmount(); unmount = null; }
    tableEl.hidden = true;
    hubEl.hidden = false;
    hintEl.textContent = "Pick a cabinet. The classic quiz is still under Quiz.";
    rootEl.innerHTML = "";
    hudEl.innerHTML = "";
  }

  function openGame(game) {
    hubEl.hidden = true;
    tableEl.hidden = false;
    document.getElementById("gameKicker").textContent = "Arcade · " + game.title;
    document.getElementById("gameTitle").textContent = game.title;
    document.getElementById("gameHelp").textContent = game.help;
    hintEl.textContent = game.hint;
    rootEl.innerHTML = "";
    hudEl.innerHTML = "";
    used = new Set();
    unmount = game.start(rootEl) || function () {};
  }

  function hud(parts) {
    hudEl.innerHTML = parts.map(function (p) {
      return "<span>" + p.label + " <strong>" + escapeHtml(String(p.value)) + "</strong></span>";
    }).join("");
  }

  function choiceButtons(q, onPick) {
    const wrap = document.createElement("div");
    wrap.className = "choices";
    (q.options || []).forEach(function (opt) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.dataset.key = opt.key;
      btn.innerHTML = "<b>" + opt.key + "</b><span>" + escapeHtml(opt.text) + "</span>";
      btn.addEventListener("click", function () { onPick(opt.key, btn, wrap); });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function lockChoices(wrap, q, picked) {
    Array.from(wrap.querySelectorAll(".choice")).forEach(function (btn) {
      btn.disabled = true;
      const key = btn.dataset.key;
      if ((q.correct || []).indexOf(key) !== -1) btn.classList.add("correct");
      if (key === picked && (q.correct || []).indexOf(key) === -1) btn.classList.add("wrong");
    });
  }

  function isCorrect(q, key) {
    return (q.correct || []).indexOf(key) !== -1;
  }

  function saveScore(game, score) {
    try {
      const all = JSON.parse(localStorage.getItem(STORE) || "{}");
      const best = Number(all[game] || 0);
      if (score > best) {
        all[game] = score;
        localStorage.setItem(STORE, JSON.stringify(all));
      }
    } catch (err) {}
  }

  function best(game) {
    try {
      return Number(JSON.parse(localStorage.getItem(STORE) || "{}")[game] || 0);
    } catch (err) {
      return 0;
    }
  }

  function winScreen(title, detail, score, gameId) {
    saveScore(gameId, score);
    rootEl.innerHTML = '<div class="clue-card"><p class="kicker">You win</p><h2>' +
      escapeHtml(title) + "</h2><p>" + escapeHtml(detail) + "</p><p class=\"lede\">Score " +
      score + ". Best " + best(gameId) + '.</p><div class="actions">' +
      '<button type="button" class="primary" data-again>Play again</button>' +
      '<button type="button" data-hub>Arcade</button></div></div>';
    rootEl.querySelector("[data-again]").addEventListener("click", function () {
      const game = GAMES.find(function (g) { return g.id === gameId; });
      openGame(game);
    });
    rootEl.querySelector("[data-hub]").addEventListener("click", showHub);
  }

  function alphaKeys(onLetter) {
    const row = document.createElement("div");
    row.className = "alpha";
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (ch) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = ch;
      btn.dataset.letter = ch;
      btn.addEventListener("click", function () { onLetter(ch, btn); });
      row.appendChild(btn);
    });
    return row;
  }

  /* ——— Jeopardy ——— */
  function startJeopardy(root) {
    const board = {};
    DOMAINS.forEach(function (dom) {
      const byLevel = {
        beginner: shuffle(bank.filter(function (q) { return q.domain === dom.id && q.level === "beginner"; })),
        intermediate: shuffle(bank.filter(function (q) { return q.domain === dom.id && q.level === "intermediate"; })),
        expert: shuffle(bank.filter(function (q) { return q.domain === dom.id && q.level === "expert"; }))
      };
      board[dom.id] = VALUES.map(function (value, idx) {
        const level = idx < 2 ? "beginner" : idx < 3 ? "intermediate" : "expert";
        let q = byLevel[level].pop();
        if (!q) q = takeQuestion(function (item) { return item.domain === dom.id; });
        else used.add(q.id);
        return { value: value, q: q, open: false };
      });
    });
    const state = { score: 0, remaining: 20, final: false, names: ["You", "Friend"], players: 1, turn: 0 };

    function renderBoard() {
      hud([
        { label: "Score", value: "$" + state.score },
        { label: "Left", value: state.remaining },
        { label: "Best", value: "$" + best("jeopardy") }
      ]);
      const grid = document.createElement("div");
      grid.className = "j-board";
      DOMAINS.forEach(function (dom) {
        const cat = document.createElement("div");
        cat.className = "j-cat";
        cat.textContent = dom.short;
        grid.appendChild(cat);
      });
      VALUES.forEach(function (value, row) {
        DOMAINS.forEach(function (dom) {
          const cell = board[dom.id][row];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "j-cell";
          btn.textContent = cell.open ? "—" : "$" + value;
          btn.disabled = cell.open || !cell.q;
          btn.addEventListener("click", function () { playCell(dom, row); });
          grid.appendChild(btn);
        });
      });
      root.innerHTML = "";
      root.appendChild(grid);
    }

    function playCell(dom, row) {
      const cell = board[dom.id][row];
      if (!cell.q || cell.open) return;
      cell.open = true;
      state.remaining -= 1;
      showClue(cell.q, cell.value, function () {
        if (state.remaining <= 0) finalClue();
        else renderBoard();
      });
    }

    function showClue(q, value, done) {
      hud([
        { label: "Clue", value: "$" + value },
        { label: "Score", value: "$" + state.score },
        { label: domainById(q.domain).label, value: q.level }
      ]);
      root.innerHTML = "";
      const card = document.createElement("div");
      card.className = "clue-card";
      card.innerHTML = '<p class="kicker">' + escapeHtml(domainById(q.domain).label) +
        " · $" + value + "</p><h2>" + escapeHtml(q.question) + "</h2>";
      const choices = choiceButtons(q, function (key, btn, wrap) {
        const ok = isCorrect(q, key);
        lockChoices(wrap, q, key);
        state.score += ok ? value : -value;
        const note = document.createElement("p");
        note.className = "feedback " + (ok ? "pass" : "fail");
        note.textContent = (ok ? "Correct. +" : "Miss. ") + (ok ? value : "-" + value) +
          ". " + (q.explanation || correctText(q));
        card.appendChild(note);
        const next = document.createElement("button");
        next.type = "button";
        next.className = "primary";
        next.textContent = "Back to the board";
        next.addEventListener("click", done);
        card.appendChild(next);
        hud([
          { label: "Score", value: "$" + state.score },
          { label: "Left", value: state.remaining }
        ]);
      });
      card.appendChild(choices);
      root.appendChild(card);
    }

    function finalClue() {
      const q = takeQuestion(function (item) { return item.level === "expert"; });
      const wagerCap = Math.max(1000, Math.abs(state.score) || 1000);
      root.innerHTML = '<div class="clue-card"><p class="kicker">Final</p><h2>Wager up to $' +
        wagerCap + '</h2><label class="count-label">Wager <input id="wager" type="number" min="0" max="' +
        wagerCap + '" value="' + Math.min(500, wagerCap) + '"></label>' +
        '<p>' + escapeHtml(q.question) + '</p><div id="finalChoices"></div></div>';
      const box = root.querySelector("#finalChoices");
      box.appendChild(choiceButtons(q, function (key, btn, wrap) {
        const wager = Math.max(0, Math.min(wagerCap, Number(root.querySelector("#wager").value) || 0));
        const ok = isCorrect(q, key);
        lockChoices(wrap, q, key);
        state.score += ok ? wager : -wager;
        winScreen(ok ? "Final locked in" : "Final missed",
          ok ? "You took the last clue." : "The last clue got away.",
          state.score, "jeopardy");
      }));
    }

    renderBoard();
    return function () {};
  }

  /* ——— Wheel ——— */
  function startWheel(root) {
    const q = takePuzzle();
    const phrase = correctText(q).replace(/`/g, "").trim();
    const state = {
      score: 0,
      guessed: {},
      pending: 0,
      spinning: false,
      rot: 0,
      solved: false
    };

    function render() {
      const masked = maskPhrase(phrase, state.guessed);
      const done = masked.replace(/[^A-Z]/g, "") === phrase.toUpperCase().replace(/[^A-Z]/g, "");
      hud([
        { label: "Bank", value: "$" + state.score },
        { label: "Spin", value: state.pending ? "$" + state.pending : "—" },
        { label: "Best", value: "$" + best("wheel") }
      ]);
      root.innerHTML = "";
      const stage = document.createElement("div");
      stage.className = "wheel-stage";
      stage.innerHTML = '<div><div class="wheel-pointer"></div><div class="wheel" id="wheelDisk"></div>' +
        '<div class="actions"><button type="button" class="primary" id="spinBtn">Spin</button>' +
        '<button type="button" id="vowelBtn">Buy vowel ($250)</button></div></div>';
      const side = document.createElement("div");
      side.innerHTML = '<p class="kicker">' + escapeHtml(domainById(q.domain).label) +
        '</p><p class="lede">' + escapeHtml(q.question) + '</p><p class="puzzle" id="puzzle">' +
        escapeHtml(masked) + "</p>";
      const keys = alphaKeys(function (ch, btn) {
        guess(ch, btn, false);
      });
      side.appendChild(keys);
      const solve = document.createElement("form");
      solve.className = "custom";
      solve.innerHTML = '<label class="count-label">Solve <input name="solve" type="text" autocomplete="off"></label>' +
        '<button type="submit" class="primary">Solve puzzle</button>';
      solve.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const guessText = (solve.solve.value || "").toUpperCase().replace(/[^A-Z]/g, "");
        const target = phrase.toUpperCase().replace(/[^A-Z]/g, "");
        if (guessText === target) finish(true);
        else {
          state.score = Math.max(0, state.score - 200);
          render();
        }
      });
      side.appendChild(solve);
      stage.appendChild(side);
      root.appendChild(stage);
      const disk = root.querySelector("#wheelDisk");
      disk.style.transform = "rotate(" + state.rot + "deg)";
      root.querySelector("#spinBtn").addEventListener("click", spin);
      root.querySelector("#vowelBtn").addEventListener("click", function () {
        state.buyingVowel = true;
        hintEl.textContent = "Click a vowel. $250.";
      });
      if (done) finish(true);
    }

    function spin() {
      if (state.spinning || state.solved) return;
      state.spinning = true;
      const slice = Math.floor(Math.random() * WHEEL.length);
      const extra = 360 * (5 + Math.floor(Math.random() * 3));
      const sliceDeg = slice * 30 + 15;
      state.rot = extra + (360 - sliceDeg);
      const disk = root.querySelector("#wheelDisk");
      disk.style.transform = "rotate(" + state.rot + "deg)";
      window.setTimeout(function () {
        state.spinning = false;
        const landed = WHEEL[slice];
        if (landed.bankrupt) {
          state.score = 0;
          state.pending = 0;
          hintEl.textContent = "Bankrupt. Spin again.";
        } else {
          state.pending = landed.score;
          hintEl.textContent = "Landed on " + landed.label + ". Pick a consonant.";
        }
        hud([
          { label: "Bank", value: "$" + state.score },
          { label: "Spin", value: state.pending ? "$" + state.pending : "BANKRUPT" }
        ]);
      }, 4300);
    }

    function guess(ch, btn, fromVowel) {
      const vowel = "AEIOU".indexOf(ch) !== -1;
      if (state.guessed[ch]) return;
      if (vowel && !state.buyingVowel && !fromVowel) {
        hintEl.textContent = "Buy a vowel first, or spin for a consonant.";
        return;
      }
      if (!vowel && !state.pending && !state.buyingVowel) {
        hintEl.textContent = "Spin the wheel before a consonant.";
        return;
      }
      if (btn) btn.classList.add("used");
      if (vowel) {
        if (state.score < 250) {
          hintEl.textContent = "Need $250 for a vowel.";
          return;
        }
        state.score -= 250;
        state.buyingVowel = false;
      }
      state.guessed[ch] = true;
      const count = lettersIn(phrase).indexOf(ch) === -1 ? 0 :
        phrase.toUpperCase().split("").filter(function (c) { return c === ch; }).length;
      if (!vowel) {
        if (count) state.score += state.pending * count;
        else hintEl.textContent = ch + " is not in the puzzle.";
        state.pending = 0;
      }
      const masked = maskPhrase(phrase, state.guessed);
      const puzzle = root.querySelector("#puzzle");
      if (puzzle) puzzle.textContent = masked;
      hud([
        { label: "Bank", value: "$" + state.score },
        { label: "Spin", value: state.pending ? "$" + state.pending : "—" }
      ]);
      if (masked.replace(/[^A-Z]/g, "") === phrase.toUpperCase().replace(/[^A-Z]/g, "")) finish(true);
    }

    function finish(ok) {
      if (state.solved) return;
      state.solved = true;
      if (ok) state.score += 500;
      winScreen("Puzzle solved", phrase, state.score, "wheel");
    }

    render();
    const onKey = function (ev) {
      if (tableEl.hidden || hubEl.hidden === false) return;
      const ch = ev.key.toUpperCase();
      if (ch.length === 1 && /[A-Z]/.test(ch)) {
        const btn = root.querySelector('[data-letter="' + ch + '"]');
        guess(ch, btn, "AEIOU".indexOf(ch) !== -1 && state.buyingVowel);
      }
    };
    document.addEventListener("keydown", onKey);
    return function () { document.removeEventListener("keydown", onKey); };
  }

  /* ——— Hangman ——— */
  function startHangman(root) {
    const q = takePuzzle();
    const phrase = correctText(q).replace(/`/g, "").trim();
    const state = { guessed: {}, misses: 0, max: 6 };

    const PARTS = ["head", "body", "armL", "armR", "legL", "legR"];

    function svg() {
      const on = {};
      PARTS.forEach(function (p, i) { on[p] = i < state.misses; });
      return '<svg class="gallows" viewBox="0 0 120 150" aria-hidden="true">' +
        '<path class="part beam" d="M20 140 H100 M30 140 V20 H80 V35"/>' +
        '<circle class="part ' + (on.head ? "" : "off") + '" cx="80" cy="48" r="12"/>' +
        '<path class="part ' + (on.body ? "" : "off") + '" d="M80 60 V95"/>' +
        '<path class="part ' + (on.armL ? "" : "off") + '" d="M80 70 L62 88"/>' +
        '<path class="part ' + (on.armR ? "" : "off") + '" d="M80 70 L98 88"/>' +
        '<path class="part ' + (on.legL ? "" : "off") + '" d="M80 95 L64 122"/>' +
        '<path class="part ' + (on.legR ? "" : "off") + '" d="M80 95 L96 122"/>' +
        "</svg>";
    }

    function render() {
      const masked = maskPhrase(phrase, state.guessed);
      const won = masked.replace(/[^A-Z]/g, "") === phrase.toUpperCase().replace(/[^A-Z]/g, "");
      hud([
        { label: "Misses", value: state.misses + " / " + state.max },
        { label: "Category", value: domainById(q.domain).label },
        { label: "Best", value: best("hangman") }
      ]);
      root.innerHTML = '<div class="hang-wrap">' + svg() + "<div>" +
        '<p class="lede">' + escapeHtml(q.question) + '</p><p class="puzzle">' +
        escapeHtml(masked) + '</p><div id="hangKeys"></div></div></div>';
      const keys = alphaKeys(function (ch, btn) { guess(ch, btn); });
      Array.from(keys.querySelectorAll("button")).forEach(function (btn) {
        if (state.guessed[btn.dataset.letter]) btn.classList.add("used");
      });
      root.querySelector("#hangKeys").appendChild(keys);
      if (won) {
        const score = Math.max(0, (state.max - state.misses) * 200);
        winScreen("Word saved", phrase, score, "hangman");
      } else if (state.misses >= state.max) {
        saveScore("hangman", 0);
        root.insertAdjacentHTML("beforeend", '<div class="clue-card"><p class="fail">Out of rope. The phrase was ' +
          escapeHtml(phrase) + '.</p><div class="actions"><button class="primary" data-again>Again</button>' +
          '<button data-hub>Arcade</button></div></div>');
        root.querySelector("[data-again]").addEventListener("click", function () {
          state.guessed = {};
          state.misses = 0;
          render();
        });
        root.querySelector("[data-hub]").addEventListener("click", showHub);
      }
    }

    function guess(ch, btn) {
      if (state.guessed[ch] || state.misses >= state.max) return;
      state.guessed[ch] = true;
      if (btn) btn.classList.add("used");
      if (phrase.toUpperCase().indexOf(ch) === -1) state.misses += 1;
      render();
    }

    render();
    const onKey = function (ev) {
      if (tableEl.hidden) return;
      const ch = ev.key.toUpperCase();
      if (ch.length === 1 && /[A-Z]/.test(ch)) guess(ch, root.querySelector('[data-letter="' + ch + '"]'));
    };
    document.addEventListener("keydown", onKey);
    return function () { document.removeEventListener("keydown", onKey); };
  }

  /* ——— Trivial Pursuit ——— */
  function perimeter(size) {
    const path = [];
    for (let x = 0; x < size; x += 1) path.push([x, 0]);
    for (let y = 1; y < size; y += 1) path.push([size - 1, y]);
    for (let x = size - 2; x >= 0; x -= 1) path.push([x, size - 1]);
    for (let y = size - 2; y > 0; y -= 1) path.push([0, y]);
    return path;
  }

  function startPursuit(root) {
    const path = perimeter(7);
    const state = {
      pos: 0,
      wedges: {},
      score: 0,
      rolling: false
    };

    function renderBoard(message) {
      hud([
        { label: "Wedges", value: Object.keys(state.wedges).length + " / 4" },
        { label: "Score", value: state.score },
        { label: "Best", value: best("pursuit") }
      ]);
      const grid = document.createElement("div");
      grid.className = "tp-board";
      const at = {};
      path.forEach(function (xy, i) { at[xy[0] + "," + xy[1]] = i; });
      for (let y = 0; y < 7; y += 1) {
        for (let x = 0; x < 7; x += 1) {
          const cell = document.createElement("div");
          cell.className = "space";
          const idx = at[x + "," + y];
          if (x === 3 && y === 3) {
            cell.className += " hub";
            cell.textContent = "HQ";
          } else if (idx !== undefined) {
            const dom = DOMAINS[idx % 4];
            cell.style.background = dom.color;
            cell.textContent = idx % 6 === 0 ? "★" : "";
            if (idx === state.pos) cell.classList.add("here");
          } else {
            cell.style.visibility = "hidden";
          }
          grid.appendChild(cell);
        }
      }
      root.innerHTML = "";
      const wedges = document.createElement("div");
      wedges.className = "wedges";
      DOMAINS.forEach(function (d) {
        const w = document.createElement("div");
        w.className = "wedge" + (state.wedges[d.id] ? " on" : "");
        w.style.background = d.color;
        w.title = d.label;
        wedges.appendChild(w);
      });
      const roll = document.createElement("button");
      roll.type = "button";
      roll.className = "primary";
      roll.textContent = "Roll";
      roll.addEventListener("click", function () { doRoll(); });
      if (message) {
        const p = document.createElement("p");
        p.className = "lede";
        p.textContent = message;
        root.appendChild(p);
      }
      root.appendChild(wedges);
      root.appendChild(grid);
      root.appendChild(roll);
    }

    function doRoll() {
      const n = 1 + Math.floor(Math.random() * 6);
      state.pos = (state.pos + n) % path.length;
      const dom = DOMAINS[state.pos % 4];
      const hq = state.pos % 6 === 0;
      ask(dom, hq, "Rolled " + n + ". " + (hq ? "Headquarters: " : "") + dom.label + ".");
    }

    function ask(dom, hq, lead) {
      const q = takeQuestion(function (item) { return item.domain === dom.id; });
      hud([
        { label: "Wedges", value: Object.keys(state.wedges).length + " / 4" },
        { label: "Landed", value: dom.label }
      ]);
      root.innerHTML = '<div class="clue-card"><p class="kicker">' + escapeHtml(lead) +
        "</p><h2>" + escapeHtml(q.question) + "</h2></div>";
      const card = root.querySelector(".clue-card");
      card.appendChild(choiceButtons(q, function (key, btn, wrap) {
        const ok = isCorrect(q, key);
        lockChoices(wrap, q, key);
        if (ok) {
          state.score += 100;
          if (hq) state.wedges[dom.id] = true;
        }
        const note = document.createElement("p");
        note.className = ok ? "pass" : "fail";
        note.textContent = ok ? (q.explanation || "Correct.") : ("Miss. " + correctText(q));
        card.appendChild(note);
        if (ok && Object.keys(state.wedges).length === 4) {
          championship();
          return;
        }
        const next = document.createElement("button");
        next.type = "button";
        next.className = "primary";
        next.textContent = "Board";
        next.addEventListener("click", function () {
          renderBoard(ok ? "Keep rolling." : "Stay in the hunt.");
        });
        card.appendChild(next);
      }));
    }

    function championship() {
      const q = takeQuestion(function () { return true; });
      root.innerHTML = '<div class="clue-card"><p class="kicker">Championship</p><h2>' +
        escapeHtml(q.question) + "</h2></div>";
      const card = root.querySelector(".clue-card");
      card.appendChild(choiceButtons(q, function (key, btn, wrap) {
        const ok = isCorrect(q, key);
        lockChoices(wrap, q, key);
        if (ok) {
          state.score += 400;
          winScreen("Pie complete", "Four wedges and the championship clue.", state.score, "pursuit");
        } else {
          const next = document.createElement("button");
          next.type = "button";
          next.className = "primary";
          next.textContent = "Roll again for another championship try";
          next.addEventListener("click", function () { renderBoard("Need one more correct answer."); });
          card.appendChild(next);
        }
      }));
    }

    renderBoard("Roll to start. Land on a star for a wedge.");
    return function () {};
  }

  /* ——— Anticipation ——— */
  function startAnticipation(root) {
    const path = perimeter(5);
    const state = {
      pos: 0,
      tokens: {},
      score: 0,
      spin: 0,
      timer: null
    };

    function stopTimer() {
      if (state.timer) {
        window.clearInterval(state.timer);
        state.timer = null;
      }
    }

    function renderBoard(msg) {
      stopTimer();
      hud([
        { label: "Tokens", value: Object.keys(state.tokens).length + " / 4" },
        { label: "Score", value: state.score },
        { label: "Best", value: best("anticipation") }
      ]);
      const grid = document.createElement("div");
      grid.className = "ant-board";
      const at = {};
      path.forEach(function (xy, i) { at[xy[0] + "," + xy[1]] = i; });
      for (let y = 0; y < 5; y += 1) {
        for (let x = 0; x < 5; x += 1) {
          const cell = document.createElement("div");
          cell.className = "space";
          const idx = at[x + "," + y];
          if (x === 2 && y === 2) {
            cell.className += " hub";
            cell.textContent = "★";
          } else if (idx !== undefined) {
            const dom = DOMAINS[idx % 4];
            cell.style.background = dom.color;
            if (idx === state.pos) cell.classList.add("here");
          } else cell.style.visibility = "hidden";
          grid.appendChild(cell);
        }
      }
      const wedges = document.createElement("div");
      wedges.className = "wedges";
      DOMAINS.forEach(function (d) {
        const w = document.createElement("div");
        w.className = "wedge" + (state.tokens[d.id] ? " on" : "");
        w.style.background = d.color;
        wedges.appendChild(w);
      });
      root.innerHTML = "";
      if (msg) {
        const p = document.createElement("p");
        p.className = "lede";
        p.textContent = msg;
        root.appendChild(p);
      }
      const spinRow = document.createElement("div");
      spinRow.className = "spinner-row";
      spinRow.innerHTML = '<div class="needle-box"><div class="needle" id="needle"></div></div>' +
        '<button type="button" class="primary" id="spinBtn">Spin</button>';
      root.appendChild(spinRow);
      root.appendChild(wedges);
      root.appendChild(grid);
      root.querySelector("#spinBtn").addEventListener("click", doSpin);
    }

    function doSpin() {
      const n = 1 + Math.floor(Math.random() * 6);
      const needle = root.querySelector("#needle");
      if (needle) needle.style.transform = "rotate(" + (n * 50 + 360) + "deg)";
      window.setTimeout(function () {
        state.pos = (state.pos + n) % path.length;
        const dom = DOMAINS[state.pos % 4];
        sketchRound(dom, n);
      }, 700);
    }

    function sketchRound(dom, n) {
      const q = takeQuestion(function (item) { return item.domain === dom.id; });
      const answer = correctText(q);
      const chars = answer.split("");
      const order = shuffle(chars.map(function (_, i) { return i; }))
        .filter(function (i) { return /[A-Za-z0-9]/.test(chars[i]); });
      let revealed = 0;
      const started = Date.now();
      let locked = false;

      hud([
        { label: "Spin", value: n },
        { label: "Color", value: dom.label },
        { label: "Tokens", value: Object.keys(state.tokens).length + " / 4" }
      ]);
      root.innerHTML = '<div class="clue-card"><p class="kicker">The picture is drawing… ' +
        escapeHtml(dom.label) + '</p><h2>' + escapeHtml(q.question) +
        '</h2><div class="sketch" id="sketch"></div><div id="antChoices"></div></div>';
      const sketch = root.querySelector("#sketch");
      chars.forEach(function (ch) {
        const tile = document.createElement("span");
        tile.className = "tile" + (ch === " " ? " gap" : "");
        tile.textContent = ch === " " ? "" : "";
        tile.dataset.ch = ch;
        sketch.appendChild(tile);
      });
      const tiles = sketch.querySelectorAll(".tile:not(.gap)");
      const letterTiles = Array.from(sketch.querySelectorAll(".tile")).filter(function (t) {
        return t.className.indexOf("gap") === -1 && /[A-Za-z0-9]/.test(t.dataset.ch);
      });

      function paint() {
        letterTiles.forEach(function (t, i) {
          const rank = order.indexOf(i);
          if (rank !== -1 && rank < revealed) {
            t.textContent = t.dataset.ch;
            t.classList.add("lit");
          }
        });
      }

      function finishPick(key, wrap) {
        if (locked) return;
        locked = true;
        stopTimer();
        const ok = isCorrect(q, key);
        lockChoices(wrap, q, key);
        letterTiles.forEach(function (t) {
          t.textContent = t.dataset.ch;
          t.classList.add("lit");
        });
        const elapsed = (Date.now() - started) / 1000;
        if (ok) {
          const bonus = Math.max(50, Math.round(1200 - elapsed * 80));
          state.score += bonus;
          state.tokens[dom.id] = true;
        }
        const note = document.createElement("p");
        note.className = ok ? "pass" : "fail";
        note.textContent = ok
          ? ("Interrupt! +" + Math.max(50, Math.round(1200 - elapsed * 80)) + "  " + (q.explanation || ""))
          : ("The drawing finished without you. " + answer);
        root.querySelector(".clue-card").appendChild(note);
        if (ok && Object.keys(state.tokens).length === 4) {
          const go = document.createElement("button");
          go.type = "button";
          go.className = "primary";
          go.textContent = "Take the win";
          go.addEventListener("click", function () {
            winScreen("Board cleared", "Four colored tokens, Anticipation-style.", state.score, "anticipation");
          });
          root.querySelector(".clue-card").appendChild(go);
          return;
        }
        const next = document.createElement("button");
        next.type = "button";
        next.className = "primary";
        next.textContent = "Spin again";
        next.addEventListener("click", function () { renderBoard(ok ? "Token in. Spin." : "Spin again."); });
        root.querySelector(".clue-card").appendChild(next);
      }

      const wrap = choiceButtons(q, function (key, btn, w) { finishPick(key, w); });
      root.querySelector("#antChoices").appendChild(wrap);

      paint();
      state.timer = window.setInterval(function () {
        revealed += 1;
        paint();
        if (revealed >= order.length) stopTimer();
      }, 420);
    }

    renderBoard("Spin the needle. Interrupt the drawing when you know the answer.");
    return stopTimer;
  }

  function mountHub() {
    const box = document.getElementById("cabinets");
    box.innerHTML = GAMES.map(function (g) {
      return '<button type="button" class="cabinet" data-game="' + g.id + '">' +
        '<span class="emoji" aria-hidden="true">' + g.emoji + "</span><b>" + g.title +
        "</b><span>" + escapeHtml(g.blurb) + "</span></button>";
    }).join("");
    box.addEventListener("click", function (ev) {
      const btn = ev.target.closest("[data-game]");
      if (!btn) return;
      const game = GAMES.find(function (g) { return g.id === btn.dataset.game; });
      if (game) openGame(game);
    });
    document.getElementById("backHub").addEventListener("click", showHub);
  }

  document.addEventListener("keydown", function (ev) {
    if (hubEl.hidden === false) return;
    if (ev.target.tagName === "INPUT" || ev.target.tagName === "SELECT") return;
    const key = ev.key.toUpperCase();
    if ("ABCDEF".indexOf(key) === -1) return;
    const btn = rootEl.querySelector('.choice[data-key="' + key + '"]:not(:disabled)');
    if (!btn) return;
    ev.preventDefault();
    btn.click();
  });

  mountHub();
  showHub();

  fetch(QUESTIONS_URL)
    .then(function (res) {
      if (!res.ok) throw new Error("Could not load " + QUESTIONS_URL);
      return res.json();
    })
    .then(function (doc) {
      bank = doc.questions || [];
      meta.textContent = bank.length + " questions · " + puzzles().length + " phrases";
      const auto = new URLSearchParams(location.search).get("autotest");
      const game = GAMES.find(function (g) { return g.id === auto; });
      if (game) openGame(game);
    })
    .catch(function (err) {
      loadError.hidden = false;
      loadError.textContent = err.message + " Could not load the question bank.";
    });
})();
