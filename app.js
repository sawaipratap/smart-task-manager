/**
 * ═══════════════════════════════════════════════════════════
 *  SMART TASK MANAGER — app.js
 *  Multi-Agent Workflow:
 *    🗺️  Planning Agent  → feature scope, architecture
 *    🎨  Frontend Agent  → DOM, rendering, UI events
 *    ⚙️  Backend Agent   → CRUD, storage, business logic
 *    🔗  Integration Agent → wires everything, seeds demo
 * ═══════════════════════════════════════════════════════════
 */

'use strict';

/* ─────────────────────────────────────────────
   ⚙️  BACKEND AGENT — Storage & Data Model
───────────────────────────────────────────── */

const STORE_KEY  = 'stm_tasks_v1';
const THEME_KEY  = 'stm_theme_v1';

/**
 * @typedef {Object} Task
 * @property {string}  id
 * @property {string}  title
 * @property {string}  notes
 * @property {'high'|'medium'|'low'} priority
 * @property {string}  dueDate     — YYYY-MM-DD or ''
 * @property {boolean} done
 * @property {number}  createdAt
 * @property {number|null} doneAt
 */

/** @type {Task[]} */
let tasks = [];

/** Active filter state */
const filters = {
  status:   'all',     // 'all' | 'pending' | 'done'
  priority: 'all',     // 'all' | 'high' | 'medium' | 'low'
  query:    ''
};

let deleteTargetId = null;

/* ---------- Persistence ---------- */

function loadTasks () {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }
}

function saveTasks () {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(tasks)); }
  catch (e) { console.warn('[STM] Save failed', e); }
}

/* ---------- CRUD ---------- */

function createTask ({ title, notes = '', priority = 'medium', dueDate = '' }) {
  /** @type {Task} */
  const t = {
    id:        `t_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
    title:     title.trim(),
    notes:     notes.trim(),
    priority,
    dueDate,
    done:      false,
    createdAt: Date.now(),
    doneAt:    null
  };
  tasks.unshift(t);
  saveTasks();
  return t;
}

function toggleTask (id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return null;
  t.done   = !t.done;
  t.doneAt = t.done ? Date.now() : null;
  saveTasks();
  return t;
}

function removeTask (id) {
  const idx = tasks.findIndex(x => x.id === id);
  if (idx === -1) return false;
  tasks.splice(idx, 1);
  saveTasks();
  return true;
}

function clearDone ()    { tasks = tasks.filter(t => !t.done);  saveTasks(); }
function clearPending () { tasks = tasks.filter(t =>  t.done);  saveTasks(); }

/* ---------- Filtering ---------- */

/** @returns {{ pending: Task[], done: Task[] }} */
function getFiltered () {
  let list = [...tasks];

  if (filters.status === 'pending') list = list.filter(t => !t.done);
  else if (filters.status === 'done') list = list.filter(t => t.done);

  if (filters.priority !== 'all') list = list.filter(t => t.priority === filters.priority);

  const q = filters.query.trim().toLowerCase();
  if (q) list = list.filter(t =>
    t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)
  );

  return {
    pending: list.filter(t => !t.done),
    done:    list.filter(t =>  t.done)
  };
}

/* ─────────────────────────────────────────────
   🎨  FRONTEND AGENT — Rendering & UI Helpers
───────────────────────────────────────────── */

/* ---------- HTML helpers ---------- */

function esc (str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

function highlight (text, q) {
  if (!q) return esc(text);
  const safe = esc(text);
  const safeQ = esc(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return safe.replace(new RegExp(`(${safeQ})`, 'gi'), '<mark class="hl">$1</mark>');
}

function dueBadge (dueDate, done) {
  if (!dueDate) return '';
  const dt    = new Date(dueDate + 'T00:00:00');
  const today = new Date(); today.setHours(0,0,0,0);
  const days  = Math.round((dt - today) / 86_400_000);
  const over  = days < 0 && !done;

  let label;
  if      (days === 0)  label = '📅 Today';
  else if (days === 1)  label = '📅 Tomorrow';
  else if (days === -1) label = '⚠️ Yesterday';
  else if (days < 0)   label = `⚠️ ${Math.abs(days)}d overdue`;
  else                  label = `📅 ${dt.toLocaleDateString('en-US',{month:'short',day:'numeric'})}`;

  return `<span class="due-badge${over ? ' overdue' : ''}">${label}</span>`;
}

/* ---------- Task HTML ---------- */

function buildTaskHTML (task) {
  const q     = filters.query;
  const pMap  = { high:'🔴 High', medium:'🟡 Medium', low:'🟢 Low' };
  const notes = task.notes
    ? `<p class="task-note">${highlight(task.notes, q)}</p>` : '';

  return `
    <li class="task-item p-${esc(task.priority)}${task.done ? ' is-done' : ''}"
        data-id="${esc(task.id)}" role="listitem">
      <input class="task-check" type="checkbox" id="chk_${esc(task.id)}"
             ${task.done ? 'checked' : ''}
             data-action="toggle" data-id="${esc(task.id)}"
             aria-label="${task.done ? 'Undo' : 'Complete'}: ${esc(task.title)}" />
      <div class="task-body">
        <label class="task-title" for="chk_${esc(task.id)}">
          ${highlight(task.title, q)}
        </label>
        ${notes}
        <div class="task-meta">
          <span class="p-badge ${esc(task.priority)}">${pMap[task.priority]}</span>
          ${dueBadge(task.dueDate, task.done)}
        </div>
      </div>
      <div class="task-actions" role="group" aria-label="Task actions">
        <button class="task-del-btn" data-action="delete"
                data-id="${esc(task.id)}" data-title="${esc(task.title)}"
                aria-label="Delete task" title="Delete">
          <svg viewBox="0 0 20 20" fill="none">
            <path d="M4 5h12l-.9 11H4.9L4 5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M2 5h16M7 5V3h6v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8 9v5M12 9v5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    </li>`;
}

/* ---------- Render ---------- */

function render () {
  const { pending, done } = getFiltered();

  renderList('pendingList', 'pendingEmpty', pending);
  renderList('doneList',    'doneEmpty',    done);
  renderStats();
}

function renderList (listId, emptyId, items) {
  const list  = document.getElementById(listId);
  const empty = document.getElementById(emptyId);
  list.innerHTML = items.map(buildTaskHTML).join('');
  empty.classList.toggle('show', items.length === 0);
}

function renderStats () {
  const total     = tasks.length;
  const doneCnt   = tasks.filter(t => t.done).length;
  const pending   = total - doneCnt;
  const pct       = total ? Math.round(doneCnt / total * 100) : 0;

  document.getElementById('cntTotal').textContent   = total;
  document.getElementById('cntPending').textContent = pending;
  document.getElementById('cntDone').textContent    = doneCnt;
  document.getElementById('miniProgressBar').style.width = `${pct}%`;
  document.getElementById('progressLbl').textContent = `${pct}% complete`;

  // filtered counts
  const { pending: fp, done: fd } = getFiltered();
  document.getElementById('pendingCount').textContent = fp.length;
  document.getElementById('doneCount').textContent    = fd.length;
}

/* ─────────────────────────────────────────────
   🎨  FRONTEND AGENT — Toast Notifications
───────────────────────────────────────────── */

const TOAST_ICONS = { success:'✅', error:'🗑️', warning:'⚠️', info:'ℹ️' };

function toast (msg, type = 'info') {
  const stack = document.getElementById('toastStack');
  const el    = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-ico">${TOAST_ICONS[type]}</span><span>${esc(msg)}</span>`;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastIn 280ms cubic-bezier(.4,0,.2,1) reverse forwards';
    setTimeout(() => el.remove(), 280);
  }, 3000);
}

/* ─────────────────────────────────────────────
   🎨  FRONTEND AGENT — Modal
───────────────────────────────────────────── */

function showDeleteModal (id, title) {
  deleteTargetId = id;
  document.getElementById('modalDesc').textContent = `Delete "${title}"? This cannot be undone.`;
  const overlay = document.getElementById('modalOverlay');
  overlay.hidden = false;
  document.getElementById('modalConfirm').focus();
}

function closeModal () {
  document.getElementById('modalOverlay').hidden = true;
  deleteTargetId = null;
}

/* ─────────────────────────────────────────────
   🎨  FRONTEND AGENT — Theme
───────────────────────────────────────────── */

function applyTheme (theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme () {
  const cur  = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  toast(next === 'dark' ? '🌙 Dark mode on' : '☀️ Light mode on', 'info');
}

/* ─────────────────────────────────────────────
   🔗  INTEGRATION AGENT — Event Setup
───────────────────────────────────────────── */

/* ---------- Form ---------- */

function setupForm () {
  const form      = document.getElementById('taskForm');
  const titleIn   = document.getElementById('titleInput');
  const charMeter = document.getElementById('charMeter');
  const clearBtn  = document.getElementById('clearFormBtn');

  // char counter
  titleIn.addEventListener('input', () => {
    const n = titleIn.value.length;
    charMeter.textContent = `${n}/120`;
    charMeter.className   = 'char-meter' + (n > 100 ? ' danger' : n > 80 ? ' warn' : '');
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const title    = titleIn.value.trim();
    const notes    = document.getElementById('notesInput').value;
    const priority = document.getElementById('prioritySelect').value;
    const dueDate  = document.getElementById('dueDateInput').value;

    if (!title) {
      titleIn.focus();
      titleIn.style.borderColor = 'var(--p-high)';
      setTimeout(() => { titleIn.style.borderColor = ''; }, 700);
      toast('Please enter a task title!', 'warning');
      return;
    }

    createTask({ title, notes, priority, dueDate });
    resetForm();
    render();
    toast('Task added! 🎉', 'success');

    document.getElementById('colPending')
            .scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  clearBtn.addEventListener('click', resetForm);
}

function resetForm () {
  document.getElementById('taskForm').reset();
  const meter = document.getElementById('charMeter');
  meter.textContent = '0/120';
  meter.className   = 'char-meter';
}

/* ---------- Task events (delegation) ---------- */

function setupTaskEvents () {
  ['pendingList','doneList'].forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('click',  onTaskClick);
    el.addEventListener('change', onTaskChange);
  });
}

function onTaskClick (e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  if (btn.dataset.action === 'delete') {
    showDeleteModal(btn.dataset.id, btn.dataset.title);
  }
}

function onTaskChange (e) {
  const el = e.target;
  if (el.dataset.action === 'toggle') {
    const task = toggleTask(el.dataset.id);
    if (task) {
      render();
      toast(task.done ? '✅ Task completed!' : '↩️ Moved back to pending', task.done ? 'success' : 'info');
    }
  }
}

/* ---------- Filter events ---------- */

function setupFilters () {
  // Status tabs
  document.querySelectorAll('.ftab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ftab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected','false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected','true');
      filters.status = tab.dataset.filter;
      render();
    });
  });

  // Priority chips
  document.querySelectorAll('.pchip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.pchip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      filters.priority = chip.dataset.p;
      render();
    });
  });
}

/* ---------- Search ---------- */

function setupSearch () {
  const input    = document.getElementById('searchInput');
  const clearBtn = document.getElementById('searchClearBtn');
  let   timer;

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      filters.query = input.value;
      clearBtn.hidden = !input.value;
      render();
    }, 180);
  });

  clearBtn.addEventListener('click', () => {
    input.value     = '';
    filters.query   = '';
    clearBtn.hidden = true;
    input.focus();
    render();
  });
}

/* ---------- Clear buttons ---------- */

function setupClearButtons () {
  document.getElementById('clearPendingBtn').addEventListener('click', () => {
    const cnt = tasks.filter(t => !t.done).length;
    if (!cnt) { toast('No pending tasks to clear.', 'info'); return; }
    clearPending();
    render();
    toast(`🗑️ Cleared ${cnt} pending task${cnt > 1 ? 's' : ''}`, 'info');
  });

  document.getElementById('clearDoneBtn').addEventListener('click', () => {
    const cnt = tasks.filter(t => t.done).length;
    if (!cnt) { toast('No completed tasks to clear.', 'info'); return; }
    clearDone();
    render();
    toast(`🗑️ Cleared ${cnt} completed task${cnt > 1 ? 's' : ''}`, 'info');
  });
}

/* ---------- Modal events ---------- */

function setupModal () {
  document.getElementById('modalCancel').addEventListener('click', closeModal);

  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  document.getElementById('modalConfirm').addEventListener('click', () => {
    if (!deleteTargetId) return;

    // animate item out
    const item = document.querySelector(`[data-id="${deleteTargetId}"]`);
    const doDelete = () => {
      removeTask(deleteTargetId);
      closeModal();
      render();
      toast('Task deleted.', 'error');
    };

    if (item) {
      item.classList.add('removing');
      setTimeout(doDelete, 300);
    } else {
      doDelete();
    }
  });

  // Escape closes
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}

/* ---------- Keyboard shortcuts ---------- */

function setupShortcuts () {
  document.addEventListener('keydown', e => {
    // Ctrl/Cmd + K → focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    }
    // Ctrl/Cmd + Enter → submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      document.getElementById('taskForm')
              .dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });
}

/* ─────────────────────────────────────────────
   🗺️  PLANNING AGENT — Demo Data (first run)
───────────────────────────────────────────── */

function seedDemo () {
  if (tasks.length > 0) return;   // skip if data exists

  const d = (n) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + n);
    return dt.toISOString().split('T')[0];
  };

  [
    { title: 'Review project requirements document',      priority: 'high',   dueDate: d(0),  notes: 'Check acceptance criteria and edge-cases before sprint kickoff' },
    { title: 'Set up AntiGravity multi-agent workflow',   priority: 'high',   dueDate: d(1),  notes: 'Configure Planning → Frontend → Backend → Integration agents' },
    { title: 'Design responsive Task Manager UI',         priority: 'medium', dueDate: d(2),  notes: 'Use Inter font, glassmorphism, dark-mode support' },
    { title: 'Implement localStorage CRUD operations',    priority: 'medium', dueDate: d(3),  notes: 'Add, toggle, delete + clear bulk actions with persistence' },
    { title: 'Add search, filter & priority features',    priority: 'low',    dueDate: d(4),  notes: 'Debounced search with text highlighting' },
    { title: 'Write project README documentation',        priority: 'low',    dueDate: d(-1), notes: 'Screenshots, agent setup steps, feature list' },
  ].forEach(t => createTask(t));

  // mark last two as done
  if (tasks.length >= 2) {
    toggleTask(tasks[tasks.length - 1].id);
    toggleTask(tasks[tasks.length - 2].id);
  }
}

/* ─────────────────────────────────────────────
   🔗  INTEGRATION AGENT — Init / Boot
───────────────────────────────────────────── */

function init () {
  // Restore theme
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(savedTheme);

  // Load data
  loadTasks();
  seedDemo();

  // Wire UI
  setupForm();
  setupTaskEvents();
  setupFilters();
  setupSearch();
  setupClearButtons();
  setupModal();
  setupShortcuts();

  // Theme toggle button
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  // Min date for date picker
  document.getElementById('dueDateInput').min = new Date().toISOString().split('T')[0];

  // Initial paint
  render();

  // Console branding
  console.log(
    '%c🚀 SmartTask Manager\n' +
    '%c Built with AntiGravity × Claude Code\n' +
    ' Agents: 🗺️ Planning · 🎨 Frontend · ⚙️ Backend · 🔗 Integration',
    'color:#7c3aed;font-size:15px;font-weight:900;',
    'color:#9496b8;font-size:12px;'
  );
}

// Boot on DOMContentLoaded
document.addEventListener('DOMContentLoaded', init);
