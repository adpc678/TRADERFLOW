'use strict';

const STORAGE_KEY = 'habittracker_v1';

// ── Helpers ────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function formatDisplayDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

// ── Storage ────────────────────────────────────────────────────────────────

function loadHabits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHabits(habits) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

// ── Streak Logic ───────────────────────────────────────────────────────────

function calcStreak(completedDates) {
  if (!completedDates.length) return 0;

  const dateSet = new Set(completedDates);
  const today = todayStr();

  // If neither today nor yesterday is done, streak is 0
  const yesterday = offsetDate(today, -1);
  if (!dateSet.has(today) && !dateSet.has(yesterday)) return 0;

  let streak = 0;
  let cursor = dateSet.has(today) ? today : yesterday;

  while (dateSet.has(cursor)) {
    streak++;
    cursor = offsetDate(cursor, -1);
  }

  return streak;
}

function offsetDate(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// ── Render ─────────────────────────────────────────────────────────────────

const habitListEl  = document.getElementById('habit-list');
const emptyStateEl = document.getElementById('empty-state');
const summaryEl    = document.getElementById('habits-summary');

function renderAll() {
  const habits = loadHabits();
  const today  = todayStr();

  habitListEl.innerHTML = '';

  if (!habits.length) {
    emptyStateEl.classList.add('empty-state--visible');
    summaryEl.innerHTML = '';
    return;
  }

  emptyStateEl.classList.remove('empty-state--visible');

  const doneToday = habits.filter(h => h.completedDates.includes(today)).length;
  summaryEl.innerHTML = `
    <div class="summary-chip"><span>${habits.length}</span> habit${habits.length !== 1 ? 's' : ''}</div>
    <div class="summary-chip"><span>${doneToday}</span> done today</div>
  `;

  habits.forEach(habit => {
    const isDone   = habit.completedDates.includes(today);
    const streak   = calcStreak(habit.completedDates);
    const hasFlame = streak >= 2;

    const li = document.createElement('li');
    li.className = 'habit-card' + (isDone ? ' habit-card--done' : '');
    li.dataset.id = habit.id;

    li.innerHTML = `
      <div class="habit-card__check" role="checkbox" aria-checked="${isDone}" aria-label="Mark ${habit.name} as ${isDone ? 'incomplete' : 'complete'}" tabindex="0">
        ${isDone ? '✓' : ''}
      </div>
      <span class="habit-card__name">${escapeHtml(habit.name)}</span>
      <div class="habit-card__streak ${streak > 0 ? 'habit-card__streak--active' : ''}" title="${streak} day streak">
        ${hasFlame ? '🔥' : '▸'} ${streak}d
      </div>
      <div class="habit-card__delete">
        <button class="btn btn--icon" aria-label="Delete ${habit.name}" title="Delete habit">✕</button>
      </div>
    `;

    // Toggle complete
    const check = li.querySelector('.habit-card__check');
    check.addEventListener('click', () => toggleHabit(habit.id));
    check.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHabit(habit.id); }
    });

    // Delete
    li.querySelector('.btn--icon').addEventListener('click', () => deleteHabit(habit.id));

    habitListEl.appendChild(li);
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Actions ────────────────────────────────────────────────────────────────

function addHabit(name) {
  const habits = loadHabits();
  habits.unshift({ id: uid(), name: name.trim(), createdAt: todayStr(), completedDates: [] });
  saveHabits(habits);
  renderAll();
}

function toggleHabit(id) {
  const habits = loadHabits();
  const habit  = habits.find(h => h.id === id);
  if (!habit) return;

  const today = todayStr();
  const idx   = habit.completedDates.indexOf(today);
  if (idx === -1) {
    habit.completedDates.push(today);
  } else {
    habit.completedDates.splice(idx, 1);
  }

  saveHabits(habits);
  renderAll();
}

function deleteHabit(id) {
  const habits = loadHabits().filter(h => h.id !== id);
  saveHabits(habits);
  renderAll();
}

// ── Form ───────────────────────────────────────────────────────────────────

document.getElementById('add-habit-form').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('habit-input');
  const name  = input.value.trim();
  if (!name) return;
  addHabit(name);
  input.value = '';
  input.focus();
});

// ── Init ───────────────────────────────────────────────────────────────────

document.getElementById('today-date').textContent = formatDisplayDate(new Date());
renderAll();
