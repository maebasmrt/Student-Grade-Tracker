/* ===================================================
   Student Grade Tracker — Application Logic
   =================================================== */

(() => {
  "use strict";

  // ── DOM References ──────────────────────────────────
  const form          = document.getElementById("course-form");
  const nameInput     = document.getElementById("course-name");
  const scoreInput    = document.getElementById("course-score");
  const tbody         = document.getElementById("course-tbody");
  const tableWrapper  = document.getElementById("table-wrapper");
  const emptyState    = document.getElementById("empty-state");
  const btnClear      = document.getElementById("btn-clear-all");
  const elTotalCourses = document.getElementById("total-courses");
  const elAverageScore = document.getElementById("average-score");
  const elBestScore    = document.getElementById("best-score");

  // ── State ───────────────────────────────────────────
  const STORAGE_KEY = "gradeTracker_courses";

  function loadCourses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCourses(courses) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  }

  let courses = loadCourses();

  // ── Helpers ─────────────────────────────────────────
  function letterGrade(score) {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
  }

  function scoreColorClass(score) {
    if (score >= 80) return "score--high";
    if (score >= 65) return "score--mid";
    if (score >= 50) return "score--low";
    return "score--danger";
  }

  function animatePop(el) {
    el.classList.remove("value-pop");
    // Force reflow so the animation restarts
    void el.offsetWidth;
    el.classList.add("value-pop");
  }

  // ── Toast ───────────────────────────────────────────
  let toastEl = null;
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    clearTimeout(toastTimer);
    // Trigger show
    requestAnimationFrame(() => {
      toastEl.classList.add("show");
      toastTimer = setTimeout(() => {
        toastEl.classList.remove("show");
      }, 2200);
    });
  }

  // ── Render Stats ────────────────────────────────────
  function updateStats() {
    const count = courses.length;
    elTotalCourses.textContent = count;
    animatePop(elTotalCourses);

    if (count === 0) {
      elAverageScore.textContent = "—";
      elBestScore.textContent = "—";
    } else {
      const sum = courses.reduce((acc, c) => acc + c.score, 0);
      const avg = (sum / count).toFixed(1);
      const best = Math.max(...courses.map(c => c.score));

      elAverageScore.textContent = avg;
      elBestScore.textContent = best;
      animatePop(elAverageScore);
      animatePop(elBestScore);
    }
  }

  // ── Render Table ────────────────────────────────────
  function renderTable(animateLastRow = false) {
    // Toggle visibility
    if (courses.length === 0) {
      tableWrapper.style.display = "none";
      emptyState.style.display = "block";
      btnClear.style.display = "none";
    } else {
      tableWrapper.style.display = "block";
      emptyState.style.display = "none";
      btnClear.style.display = "inline-flex";
    }

    tbody.innerHTML = "";

    courses.forEach((course, idx) => {
      const tr = document.createElement("tr");
      const grade = letterGrade(course.score);
      const isLast = idx === courses.length - 1;

      if (animateLastRow && isLast) {
        tr.classList.add("row-enter");
      }

      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td><span class="course-name">${escapeHtml(course.name)}</span></td>
        <td class="score-cell ${scoreColorClass(course.score)}">${course.score}</td>
        <td class="grade-cell"><span class="grade-badge grade-badge--${grade}">${grade}</span></td>
        <td>
          <button class="btn-delete" data-index="${idx}" title="Remove course" aria-label="Remove ${escapeHtml(course.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </td>
      `;

      tbody.appendChild(tr);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Add Course ──────────────────────────────────────
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const scoreVal = scoreInput.value.trim();

    if (!name || scoreVal === "") return;

    const score = Number(scoreVal);
    if (isNaN(score) || score < 0 || score > 100) {
      showToast("Score must be between 0 and 100");
      scoreInput.focus();
      return;
    }

    courses.push({ name, score });
    saveCourses(courses);
    updateStats();
    renderTable(true);
    showToast(`"${name}" added — ${letterGrade(score)}`);

    form.reset();
    nameInput.focus();
  });

  // ── Delete Course ───────────────────────────────────
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;

    const idx = Number(btn.dataset.index);
    const row = btn.closest("tr");

    // Animate out
    row.classList.add("row-exit");
    row.addEventListener("animationend", () => {
      courses.splice(idx, 1);
      saveCourses(courses);
      updateStats();
      renderTable(false);
    }, { once: true });
  });

  // ── Clear All ───────────────────────────────────────
  btnClear.addEventListener("click", () => {
    if (!confirm("Remove all courses?")) return;
    courses = [];
    saveCourses(courses);
    updateStats();
    renderTable(false);
    showToast("All courses cleared");
    nameInput.focus();
  });

  // ── Initial Render ──────────────────────────────────
  updateStats();
  renderTable(false);
})();
