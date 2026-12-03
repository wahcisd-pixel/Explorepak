/**
 * EduTrack Pro - Student Task Manager (Website 2)
 * Features: Grid/List Dual View, Dark/Light Theme, LocalStorage persistence
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'edutrack_pro_student_tasks_v2';
  const THEME_KEY = 'edutrack_theme_mode';

  let tasks = [];
  let currentDeleteId = null;
  let activeStatusFilter = 'All';

  // DOM Elements
  const countTotal = document.getElementById('countTotal');
  const countPending = document.getElementById('countPending');
  const countCompleted = document.getElementById('countCompleted');

  const taskForm = document.getElementById('taskCreateForm');
  const titleInput = document.getElementById('taskTitleInput');
  const descInput = document.getElementById('taskDescInput');
  const subjectInput = document.getElementById('taskSubjectInput');
  const dueDateInput = document.getElementById('taskDueDateInput');
  const priorityInput = document.getElementById('taskPriorityInput');
  const clearFormBtn = document.getElementById('clearFormBtn');
  const titleErrorNotice = document.getElementById('titleErrorNotice');

  const searchKeyword = document.getElementById('searchKeyword');
  const statusTabs = document.getElementById('statusTabs');
  const priorityFilterSelect = document.getElementById('priorityFilterSelect');
  const displayCountSummary = document.getElementById('displayCountSummary');

  const tasksGrid = document.getElementById('tasksGrid');
  const noTasksContainer = document.getElementById('noTasksContainer');
  const emptyStateTitle = document.getElementById('emptyStateTitle');
  const emptyStateMsg = document.getElementById('emptyStateMsg');

  const confirmDeleteModal = document.getElementById('confirmDeleteModal');
  const targetDeleteTaskTitle = document.getElementById('targetDeleteTaskTitle');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const confirmModalBtn = document.getElementById('confirmModalBtn');

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const viewToggle = document.getElementById('viewToggle');
  const sampleDataBtn = document.getElementById('sampleDataBtn');
  const toastMessage = document.getElementById('toastMessage');

  // Starter demo tasks
  const sampleTasks = [
    {
      id: 'edu_1',
      title: 'Database Systems Normalization Project',
      description: 'Apply BCNF and 3NF normalization to student library schema. Submit ER diagram in PDF.',
      subject: 'Database Systems',
      dueDate: getRelativeDate(2),
      priority: 'High',
      status: 'Pending',
      createdAt: Date.now() - 86400000
    },
    {
      id: 'edu_2',
      title: 'Artificial Intelligence Quiz 2 Preparation',
      description: 'Revise A* search heuristic algorithms and Minimax with Alpha-Beta pruning.',
      subject: 'Artificial Intelligence',
      dueDate: getRelativeDate(4),
      priority: 'Medium',
      status: 'Pending',
      createdAt: Date.now() - 43200000
    },
    {
      id: 'edu_3',
      title: 'Operating Systems Lab 5 Submission',
      description: 'Implement Round Robin CPU scheduling simulator in C++ with turn-around time calculations.',
      subject: 'Operating Systems',
      dueDate: getRelativeDate(-1),
      priority: 'High',
      status: 'Completed',
      createdAt: Date.now() - 172800000
    },
    {
      id: 'edu_4',
      title: 'Read Technical Writing Chapter 4',
      description: 'Review formal email communication and resume formatting principles.',
      subject: 'Technical Communication',
      dueDate: getRelativeDate(7),
      priority: 'Low',
      status: 'Pending',
      createdAt: Date.now() - 3600000
    }
  ];

  function getRelativeDate(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // Pre-fill tomorrow
  if (dueDateInput) {
    dueDateInput.value = getRelativeDate(2);
  }

  /* ----------------- Storage Management ----------------- */

  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        tasks = JSON.parse(saved);
      } else {
        tasks = [...sampleTasks];
        saveTasks();
      }
    } catch (e) {
      console.error(e);
      tasks = [...sampleTasks];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error(e);
    }
  }

  /* ----------------- Metrics ----------------- */

  function refreshMetrics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const pending = total - completed;

    countTotal.textContent = total;
    countPending.textContent = pending;
    countCompleted.textContent = completed;
  }

  /* ----------------- Render Tasks ----------------- */

  function getVisibleTasks() {
    const query = (searchKeyword.value || '').trim().toLowerCase();
    const priority = priorityFilterSelect.value;

    return tasks.filter(task => {
      const matchSearch = !query || task.title.toLowerCase().includes(query);
      const matchStatus =
        activeStatusFilter === 'All' ||
        task.status === activeStatusFilter;
      const matchPriority =
        priority === 'All' ||
        task.priority.toLowerCase() === priority.toLowerCase();

      return matchSearch && matchStatus && matchPriority;
    });
  }

  function render() {
    refreshMetrics();

    const filtered = getVisibleTasks();
    displayCountSummary.textContent = `Showing ${filtered.length} of ${tasks.length} total tasks`;

    if (filtered.length === 0) {
      tasksGrid.innerHTML = '';
      noTasksContainer.style.display = 'block';

      if (tasks.length === 0) {
        emptyStateTitle.textContent = 'No tasks found';
        emptyStateMsg.textContent = 'Add your first academic task above!';
      } else {
        emptyStateTitle.textContent = 'No matching tasks';
        emptyStateMsg.textContent = 'Try tweaking your search keyword or filter settings.';
      }
      return;
    }

    noTasksContainer.style.display = 'none';

    tasksGrid.innerHTML = filtered.map(task => {
      const isDone = task.status === 'Completed';
      const isOverdue = !isDone && isTaskOverdue(task.dueDate);

      return `
        <div class="edutrack-card ${isDone ? 'completed' : ''}" data-id="${escapeHTML(task.id)}">
          <div>
            <div class="card-top">
              <h4 class="card-title">${escapeHTML(task.title)}</h4>
            </div>

            ${task.description ? `<p class="card-description">${escapeHTML(task.description)}</p>` : ''}

            <div class="card-tags">
              ${task.subject ? `
                <span class="tag-pill tag-subject">
                  <i class="fa-solid fa-book"></i> ${escapeHTML(task.subject)}
                </span>
              ` : ''}

              <span class="tag-pill tag-${task.priority.toLowerCase()}">
                <i class="fa-solid fa-flag"></i> ${escapeHTML(task.priority)}
              </span>

              ${task.dueDate ? `
                <span class="tag-pill tag-date ${isOverdue ? 'overdue' : ''}">
                  <i class="${isOverdue ? 'fa-solid fa-triangle-exclamation' : 'fa-regular fa-calendar'}"></i> 
                  ${isOverdue ? 'Overdue: ' : 'Due: '}${task.dueDate}
                </span>
              ` : ''}
            </div>
          </div>

          <div class="card-actions">
            <button 
              type="button" 
              class="toggle-done-btn ${isDone ? 'is-done' : ''}" 
              data-action="toggle-status" 
              data-id="${escapeHTML(task.id)}"
            >
              <i class="${isDone ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle'}"></i>
              ${isDone ? 'Completed' : 'Mark Done'}
            </button>

            <button 
              type="button" 
              class="delete-icon-btn" 
              data-action="delete" 
              data-id="${escapeHTML(task.id)}"
              title="Delete task"
            >
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function isTaskOverdue(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr + 'T00:00:00');
    return target < today;
  }

  /* ----------------- Event Handlers ----------------- */

  // Form Submission
  taskForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const title = titleInput.value.trim();
    if (!title) {
      titleInput.focus();
      titleErrorNotice.classList.add('show');
      return;
    }
    titleErrorNotice.classList.remove('show');

    const newTask = {
      id: 'edu_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      title: title,
      description: descInput.value.trim(),
      subject: subjectInput.value.trim() || 'General',
      dueDate: dueDateInput.value || '',
      priority: priorityInput.value || 'Medium',
      status: 'Pending',
      createdAt: Date.now()
    };

    tasks.unshift(newTask);
    saveTasks();
    render();

    taskForm.reset();
    dueDateInput.value = getRelativeDate(2);
    priorityInput.value = 'Medium';
    showToast('Task added to EduTrack!');
  });

  titleInput.addEventListener('input', function () {
    if (this.value.trim()) {
      titleErrorNotice.classList.remove('show');
    }
  });

  clearFormBtn.addEventListener('click', function () {
    taskForm.reset();
    dueDateInput.value = getRelativeDate(2);
    priorityInput.value = 'Medium';
    titleErrorNotice.classList.remove('show');
  });

  // Task Actions (Status & Delete)
  tasksGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');

    if (action === 'toggle-status') {
      const task = tasks.find(t => t.id === id);
      if (task) {
        task.status = task.status === 'Completed' ? 'Pending' : 'Completed';
        saveTasks();
        render();
        showToast(task.status === 'Completed' ? 'Task marked as completed!' : 'Task set to pending');
      }
    } else if (action === 'delete') {
      const task = tasks.find(t => t.id === id);
      if (task) {
        currentDeleteId = id;
        targetDeleteTaskTitle.textContent = `"${task.title}"`;
        confirmDeleteModal.classList.add('active');
      }
    }
  });

  // Modal Buttons
  cancelModalBtn.addEventListener('click', function () {
    confirmDeleteModal.classList.remove('active');
    currentDeleteId = null;
  });

  confirmModalBtn.addEventListener('click', function () {
    if (currentDeleteId) {
      tasks = tasks.filter(t => t.id !== currentDeleteId);
      saveTasks();
      render();
      confirmDeleteModal.classList.remove('active');
      currentDeleteId = null;
      showToast('Task permanently deleted');
    }
  });

  confirmDeleteModal.addEventListener('click', function (e) {
    if (e.target === confirmDeleteModal) {
      confirmDeleteModal.classList.remove('active');
      currentDeleteId = null;
    }
  });

  // Filters & Search
  searchKeyword.addEventListener('input', render);
  priorityFilterSelect.addEventListener('change', render);

  statusTabs.addEventListener('click', function (e) {
    const tab = e.target.closest('.status-tab');
    if (!tab) return;

    document.querySelectorAll('.status-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeStatusFilter = tab.getAttribute('data-status');
    render();
  });

  // View Switcher (Grid vs List)
  viewToggle.addEventListener('click', function (e) {
    const btn = e.target.closest('.view-btn');
    if (!btn) return;

    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const view = btn.getAttribute('data-view');
    tasksGrid.className = `tasks-display-container view-${view}`;
  });

  // Theme Toggle
  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark') {
      document.body.classList.add('theme-dark');
      themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
  }

  themeToggleBtn.addEventListener('click', function () {
    document.body.classList.toggle('theme-dark');
    const isDark = document.body.classList.contains('theme-dark');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    themeToggleBtn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  });

  sampleDataBtn.addEventListener('click', function () {
    tasks = [...sampleTasks];
    saveTasks();
    render();
    showToast('Sample tasks reloaded');
  });

  // Toast
  let toastTimer;
  function showToast(msg) {
    if (toastTimer) clearTimeout(toastTimer);
    toastMessage.textContent = msg;
    toastMessage.classList.add('visible');
    toastTimer = setTimeout(() => {
      toastMessage.classList.remove('visible');
    }, 2500);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Init
  initTheme();
  loadTasks();
  render();

})();
