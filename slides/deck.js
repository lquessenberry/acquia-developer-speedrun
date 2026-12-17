(function () {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const bar = document.querySelector(".progress .bar");
  const count = document.querySelector(".count");
  const prev = document.getElementById("prev");
  const next = document.getElementById("next");
  const overviewBtn = document.getElementById("overviewBtn");
  const overview = document.getElementById("overview");
  const toc = document.getElementById("toc");
  const help = document.getElementById("help");
  const storageKey = "acquia-speedrun";
  const state = JSON.parse(localStorage.getItem(storageKey) || "{}");
  let index = Number(state.slide) || 0;

  function save() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function show(i, skipHash) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((slide, n) => slide.classList.toggle("is-on", n === index));
    bar.style.width = ((index + 1) / slides.length) * 100 + "%";
    count.textContent = index + 1 + " / " + slides.length;
    prev.disabled = index === 0;
    next.textContent = index === slides.length - 1 ? "Finish" : "Next";
    state.slide = index;
    save();
    if (!skipHash) {
      history.replaceState(null, "", "#" + (index + 1));
    }
  }

  slides.forEach((slide, n) => {
    const btn = document.createElement("button");
    btn.innerHTML = "<b>Slide " + (n + 1) + "</b>" + (slide.dataset.title || "");
    btn.addEventListener("click", function () {
      overview.classList.remove("is-on");
      show(n);
    });
    toc.appendChild(btn);
  });

  prev.addEventListener("click", function () { show(index - 1); });
  next.addEventListener("click", function () { show(index + 1); });
  overviewBtn.addEventListener("click", function () {
    overview.classList.toggle("is-on");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "?" || (event.shiftKey && event.key === "/")) {
      help.classList.toggle("is-on");
      return;
    }
    if (event.key === "Escape") {
      overview.classList.remove("is-on");
      help.classList.remove("is-on");
      return;
    }
    if (event.key === "o") {
      overview.classList.toggle("is-on");
      return;
    }
    if (["INPUT", "TEXTAREA"].indexOf(event.target.tagName) !== -1) return;
    if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") {
      event.preventDefault();
      show(index + 1);
    }
    if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      show(index - 1);
    }
    if (event.key === "Home") show(0);
    if (event.key === "End") show(slides.length - 1);
  });

  let touchX = null;
  document.addEventListener("touchstart", function (event) {
    touchX = event.changedTouches[0].screenX;
  }, { passive: true });
  document.addEventListener("touchend", function (event) {
    if (touchX === null) return;
    const dx = event.changedTouches[0].screenX - touchX;
    if (dx < -40) show(index + 1);
    if (dx > 40) show(index - 1);
    touchX = null;
  }, { passive: true });

  document.querySelectorAll(".copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const code = btn.parentElement.querySelector("pre").innerText;
      navigator.clipboard.writeText(code).then(function () {
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = "Copy"; }, 1200);
      }).catch(function () {
        btn.textContent = "Select and copy";
        setTimeout(function () { btn.textContent = "Copy"; }, 1600);
      });
    });
  });

  document.querySelectorAll(".quiz").forEach(function (quiz) {
    const answer = quiz.dataset.answer;
    quiz.addEventListener("click", function (event) {
      const choice = event.target.closest(".choice");
      if (!choice || quiz.classList.contains("answered")) return;
      quiz.classList.add("answered");
      quiz.querySelectorAll(".choice").forEach(function (item) {
        if (item.dataset.id === answer) item.classList.add("correct");
      });
      if (choice.dataset.id !== answer) choice.classList.add("wrong");
      const explain = quiz.querySelector(".explain");
      if (explain) explain.classList.add("is-on");
    });
  });

  const checks = Array.from(document.querySelectorAll(".check input"));
  const savedChecks = state.checks || [];
  checks.forEach(function (input, n) {
    input.checked = Boolean(savedChecks[n]);
    input.closest(".check").classList.toggle("done", input.checked);
    input.addEventListener("change", function () {
      input.closest(".check").classList.toggle("done", input.checked);
      state.checks = checks.map(function (item) { return item.checked; });
      save();
      updateCheckMeta();
    });
  });

  function updateCheckMeta() {
    const done = checks.filter(function (item) { return item.checked; }).length;
    const meta = document.getElementById("checkMeta");
    if (meta) meta.textContent = done + " of " + checks.length + " complete";
  }
  updateCheckMeta();

  window.addEventListener("hashchange", function () {
    const n = parseInt(location.hash.replace("#", ""), 10);
    if (n) show(n - 1, true);
  });

  const fromHash = parseInt(location.hash.replace("#", ""), 10);
  if (fromHash) index = fromHash - 1;
  show(index, true);
})();
