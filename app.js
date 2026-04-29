/* ============================================
   Calorie Tracker — App Logic
   ============================================ */

// 1 calorie (kcal) = 4.184 kJ
const KJ_PER_CAL = 4.184;
const STORAGE_KEY = 'calorie-tracker.entries.v1';

// ---------- Storage ----------
const Store = {
  getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to read entries', e);
      return [];
    }
  },
  saveAll(entries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  },
  add(entry) {
    const entries = this.getAll();
    entries.push(entry);
    this.saveAll(entries);
  },
  remove(id) {
    const entries = this.getAll().filter(e => e.id !== id);
    this.saveAll(entries);
  },
};

// ---------- Date helpers ----------
function dayKeyFromDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function todayKey() { return dayKeyFromDate(new Date()); }

function dayKeyOffset(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return dayKeyFromDate(d);
}

function formatDayLabel(dayKey) {
  if (dayKey === todayKey())        return 'Today';
  if (dayKey === dayKeyOffset(1))   return 'Yesterday';
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m-1, d);
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatNumber(n) {
  if (!Number.isFinite(n)) return '0';
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1).replace(/\.0$/, '');
}

// ---------- App state ----------
let viewedDayKey = todayKey();
let inputUnit = 'cal';   // 'cal' or 'kj'

// ---------- Routing ----------
const screens = {
  home:    document.getElementById('home'),
  history: document.getElementById('history'),
};
const navStack = ['home'];

function show(screenId) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[screenId].classList.add('active');
  window.scrollTo(0, 0);
}
function navigate(id) { navStack.push(id); show(id); }
function goBack() {
  if (navStack.length > 1) {
    navStack.pop();
    show(navStack[navStack.length - 1]);
    if (navStack[navStack.length - 1] === 'home') renderHome();
  }
}
document.querySelectorAll('[data-back]').forEach(btn => btn.addEventListener('click', goBack));

// ---------- Entry helpers ----------
function entriesForDay(dayKey) {
  return Store.getAll()
    .filter(e => e.dayKey === dayKey)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

function totalCaloriesForDay(dayKey) {
  return entriesForDay(dayKey).reduce((sum, e) => sum + e.calories, 0);
}

// ---------- Render: Home ----------
function renderHome() {
  document.getElementById('day-label').textContent = formatDayLabel(viewedDayKey);

  // Disable "next day" if we're on today
  document.getElementById('next-day').disabled = (viewedDayKey === todayKey());

  // Total
  const total = totalCaloriesForDay(viewedDayKey);
  document.getElementById('total-cal').textContent = formatNumber(Math.round(total));
  document.getElementById('total-kj').textContent  = formatNumber(Math.round(total * KJ_PER_CAL));

  // Entry list
  const list = document.getElementById('entries-list');
  const entries = entriesForDay(viewedDayKey);
  const labelEl = document.getElementById('entries-label');

  if (entries.length === 0) {
    labelEl.textContent = 'Entries';
    list.innerHTML = '<div class="empty-state">No entries yet for this day</div>';
    return;
  }

  labelEl.textContent = `Entries · ${entries.length}`;
  list.innerHTML = '';

  entries.forEach(entry => {
    const row = document.createElement('div');
    row.className = 'entry-row';
    row.dataset.id = entry.id;

    const displayName = entry.name && entry.name.trim() ? entry.name : 'Unnamed';

    row.innerHTML = `
      <div class="entry-info">
        <p class="entry-name">${escapeHtml(displayName)}</p>
        <p class="entry-time">${formatTime(entry.timestamp)}</p>
      </div>
      <div class="entry-amount">
        ${formatNumber(Math.round(entry.calories))}<span class="entry-amount-unit">cal</span>
      </div>
      <button class="delete-entry-btn" aria-label="Delete">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
        </svg>
      </button>
    `;

    row.querySelector('.delete-entry-btn').addEventListener('click', () => {
      handleDelete(entry.id, row);
    });

    list.appendChild(row);
  });
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function handleDelete(id, rowEl) {
  rowEl.classList.add('removing');
  haptic();
  setTimeout(() => {
    Store.remove(id);
    renderHome();
  }, 240);
}

function haptic() {
  if (navigator.vibrate) navigator.vibrate(8);
}

// ---------- Add form ----------
const addForm     = document.getElementById('add-form');
const nameInput   = document.getElementById('entry-name');
const amountInput = document.getElementById('entry-amount');
const unitToggle  = document.getElementById('unit-toggle');

unitToggle.querySelectorAll('.unit-option').forEach(btn => {
  btn.addEventListener('click', () => {
    unitToggle.querySelectorAll('.unit-option').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    inputUnit = btn.dataset.unit;
  });
});

addForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const rawAmount = amountInput.value.replace(',', '.').trim();
  if (!rawAmount) {
    amountInput.focus();
    return;
  }
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    amountInput.focus();
    return;
  }

  const calories = inputUnit === 'kj' ? amount / KJ_PER_CAL : amount;

  const now = new Date();
  // If we're viewing a previous day, attribute the entry to that day at noon
  let timestamp;
  let dayKey;
  if (viewedDayKey === todayKey()) {
    timestamp = now.toISOString();
    dayKey = todayKey();
  } else {
    const [y, m, d] = viewedDayKey.split('-').map(Number);
    const dt = new Date(y, m-1, d, 12, 0, 0);
    timestamp = dt.toISOString();
    dayKey = viewedDayKey;
  }

  const entry = {
    id: 'e-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    name: nameInput.value.trim(),
    calories,
    timestamp,
    dayKey,
  };

  Store.add(entry);
  haptic();

  nameInput.value = '';
  amountInput.value = '';
  // Keep focus on amount for fast repeat entries
  amountInput.focus();

  renderHome();
});

// ---------- Day navigation ----------
document.getElementById('prev-day').addEventListener('click', () => {
  const [y, m, d] = viewedDayKey.split('-').map(Number);
  const date = new Date(y, m-1, d);
  date.setDate(date.getDate() - 1);
  viewedDayKey = dayKeyFromDate(date);
  renderHome();
});

document.getElementById('next-day').addEventListener('click', () => {
  if (viewedDayKey === todayKey()) return;
  const [y, m, d] = viewedDayKey.split('-').map(Number);
  const date = new Date(y, m-1, d);
  date.setDate(date.getDate() + 1);
  viewedDayKey = dayKeyFromDate(date);
  renderHome();
});

// ---------- History ----------
document.getElementById('history-btn').addEventListener('click', () => {
  navigate('history');
  renderHistory();
});

function renderHistory() {
  const container = document.getElementById('history-content');
  const all = Store.getAll();

  if (all.length === 0) {
    container.innerHTML = `
      <div class="history-empty">
        <p class="title">No history yet</p>
        <p class="sub">Add some entries to see them here</p>
      </div>
    `;
    return;
  }

  // Group entries by day
  const byDay = {};
  all.forEach(e => {
    if (!byDay[e.dayKey]) byDay[e.dayKey] = [];
    byDay[e.dayKey].push(e);
  });
  const sortedDays = Object.keys(byDay).sort((a, b) => b.localeCompare(a));

  container.innerHTML = '';
  sortedDays.forEach(day => {
    const dayEntries = byDay[day].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const total = dayEntries.reduce((s, e) => s + e.calories, 0);

    const card = document.createElement('div');
    card.className = 'history-day-card';

    const entriesHtml = dayEntries.map(e => `
      <div class="history-entry">
        <span class="history-entry-name">${escapeHtml(e.name && e.name.trim() ? e.name : 'Unnamed')}</span>
        <span class="history-entry-amount">${formatNumber(Math.round(e.calories))} cal</span>
      </div>
    `).join('');

    card.innerHTML = `
      <div class="history-day-header">
        <div>
          <p class="history-day-name">${formatDayLabel(day)}</p>
          <p class="history-day-meta">${dayEntries.length} ${dayEntries.length === 1 ? 'entry' : 'entries'}</p>
        </div>
        <div class="history-day-total">
          ${formatNumber(Math.round(total))}<span class="history-day-total-unit">cal</span>
        </div>
      </div>
      <div class="history-day-detail">
        <div class="history-day-detail-inner">${entriesHtml}</div>
      </div>
    `;

    card.querySelector('.history-day-header').addEventListener('click', () => {
      card.classList.toggle('expanded');
    });

    container.appendChild(card);
  });
}

// ---------- Converter modal ----------
const convertModal = document.getElementById('converter-modal');
const convertKjInput  = document.getElementById('convert-kj');
const convertCalInput = document.getElementById('convert-cal');

document.getElementById('convert-btn').addEventListener('click', () => {
  convertModal.classList.add('active');
  setTimeout(() => convertKjInput.focus(), 150);
});
document.getElementById('convert-close').addEventListener('click', () => {
  convertModal.classList.remove('active');
});
convertModal.addEventListener('click', (e) => {
  if (e.target === convertModal) convertModal.classList.remove('active');
});

let isUpdatingConvert = false;
convertKjInput.addEventListener('input', () => {
  if (isUpdatingConvert) return;
  const v = Number(convertKjInput.value.replace(',', '.'));
  isUpdatingConvert = true;
  if (Number.isFinite(v) && convertKjInput.value.trim() !== '') {
    convertCalInput.value = formatNumber(Math.round((v / KJ_PER_CAL) * 10) / 10);
  } else {
    convertCalInput.value = '';
  }
  isUpdatingConvert = false;
});
convertCalInput.addEventListener('input', () => {
  if (isUpdatingConvert) return;
  const v = Number(convertCalInput.value.replace(',', '.'));
  isUpdatingConvert = true;
  if (Number.isFinite(v) && convertCalInput.value.trim() !== '') {
    convertKjInput.value = formatNumber(Math.round((v * KJ_PER_CAL) * 10) / 10);
  } else {
    convertKjInput.value = '';
  }
  isUpdatingConvert = false;
});

// ---------- Init ----------
renderHome();

// Reset to today if app regains focus and we're on home
let lastTodayKey = todayKey();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const newToday = todayKey();
    if (newToday !== lastTodayKey) {
      // Day rolled over while app was closed — jump to today
      viewedDayKey = newToday;
      lastTodayKey = newToday;
    }
    if (navStack[navStack.length - 1] === 'home') renderHome();
  }
});

// Service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => {
      console.log('SW registration failed:', err);
    });
  });
}
