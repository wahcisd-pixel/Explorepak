/**
 * Student Task Manager - Core JavaScript Application
 * 100% Client-Side with LocalStorage Data Persistence
 */

(function () {
  'use strict';

  // LocalStorage Key
  const STORAGE_KEY = 'student_tasks_manager_v1';

  // Application State
  let tasks = [];
  let taskToDeleteId = null;

  // DOM Elements
  const addTaskForm = document.getElementById('addTaskForm');
  const taskTitleInput = document.getElementById('taskTitle');
  const taskDescInput = document.getElementById('taskDescription');
  const taskSubjectInput = document.getElementById('taskSubject');
  const taskDueDateInput = document.getElementById('taskDueDate');
  const taskPriorityInput = document.getElementById('taskPriority');
  const resetFormBtn = document.getElementById('resetFormBtn');
  const titleError = document.getElementById('titleError');

  // Metrics
  const metricTotal = document.getElementById('metricTotal');
  const metricPending = document.getElementById('metricPending');
  const metricCompleted = document.getElementById('metricCompleted');

  // Search & Filter Elements
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const statusFilter = document.getElementById('statusFilter');
  const priorityFilter = document.getElementById('priorityFilter');
  const sortBySelect = document.getElementById('sortBySelect');
  const resultsCount = document.getElementById('resultsCount');
  const demoDataBtn = document.getElementById('demoDataBtn');

  // Task List & Empty State
  const taskList = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyMessage = document.getElementById('emptyMessage');
  const emptyStateAddBtn = document.getElementById('emptyStateAddBtn');

  // Modal Elements
  const deleteModal = document.getElementById('deleteModal');
  const taskToDeleteTitle = document.getElementById('taskToDeleteTitle');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

  // Toast Notification
  const toastNotification = document.getElementById('toastNotification');

  // Sample Starter Data
  const sampleTasks = [
    {
      id: 'task-1',
      title: 'Complete Discrete Mathematics Problem Set 4',
      description: 'Solve questions 1 through 12 regarding Graph Theory and Euler Paths. Show detailed step-by-step proofs.',
      subject: 'Mathematics',
      dueDate: getRelativeDate(1), // Tomorrow
      priority: 'High',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 24
    },
    {
      id: 'task-2',
      title: 'Build Frontend Interface for Database Project',
      description: 'Implement responsive HTML/CSS forms for student registration module.',
      subject: 'Computer Science',
      dueDate: getRelativeDate(3),
      priority: 'Medium',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 12
    },
    {
      id: 'task-3',
      title: 'Read Physics Chapter 8: Electromagnetic Waves',
      description: 'Read pages 210 to 245 and write down key formula summary sheets.',
      subject: 'Physics',
      dueDate: getRelativeDate(-1), // Yesterday (overdue)
      priority: 'Medium',
      status: 'Completed',
      createdAt: Date.now() - 3600000 * 48
    },
    {
      id: 'task-4',
      title: 'Prepare Presentation Slides on World Literature',
      description: 'Design 8 slides summarizing themes of 20th century existentialist novels.',
      subject: 'English Literature',
      dueDate: getRelativeDate(5),
      priority: 'Low',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 2
    }
  ];

  // Helper to get formatted date string (YYYY-MM-DD)
  function getRelativeDate(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Set default due date to tomorrow in form
  if (taskDueDateInput) {
    taskDueDateInput.value = getRelativeDate(2);
  }

  /* ==========================================================================
     Storage Operations
     ========================================================================== */

  function loadTasksFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        tasks = JSON.parse(stored);
      } else {
        // First run: load initial sample tasks
        tasks = [...sampleTasks];
        saveTasksToStorage();
      }
    } catch (e) {
      console.error('Error reading localStorage:', e);
      tasks = [...sampleTasks];
    }
  }

  function saveTasksToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error('Error saving to localStorage:', e);
      showToast('⚠️ Storage limit reached or localStorage disabled', 'error');
    }
  }

  /* ==========================================================================
     Metrics & Counters
     ========================================================================== */

  function updateMetrics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const pending = total - completed;

    metricTotal.textContent = total;
    metricPending.textContent = pending;
    metricCompleted.textContent = completed;
  }

  /* ==========================================================================
     Render Task List
     ========================================================================== */

  function getFilteredAndSortedTasks() {
    const searchTerm = (searchInput.value || '').trim().toLowerCase();
    const statusVal = statusFilter.value;
    const priorityVal = priorityFilter.value;
    const sortVal = sortBySelect.value;

    return tasks
      .filter(task => {
        // 1. Search Filter (by Task Title)
        const matchesSearch = !searchTerm || task.title.toLowerCase().includes(searchTerm);

        // 2. Status Filter
        const matchesStatus =
          statusVal === 'All' ||
          (statusVal === 'Pending' && task.status === 'Pending') ||
          (statusVal === 'Completed' && task.status === 'Completed');

        // 3. Priority Filter
        const matchesPriority =
          priorityVal === 'All' ||
          task.priority.toLowerCase() === priorityVal.toLowerCase();

        return matchesSearch && matchesStatus && matchesPriority;
      })
      .sort((a, b) => {
        if (sortVal === 'created-desc') return (b.createdAt || 0) - (a.createdAt || 0);
        if (sortVal === 'created-asc') return (a.createdAt || 0) - (b.createdAt || 0);
        if (sortVal === 'due-date') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        }
        if (sortVal === 'priority') {
          const rank = { high: 3, medium: 2, low: 1 };
          return (rank[b.priority.toLowerCase()] || 0) - (rank[a.priority.toLowerCase()] || 0);
        }
        return 0;
      });
  }

  function renderTasks() {
    updateMetrics();

    const filtered = getFilteredAndSortedTasks();
    const searchTerm = (searchInput.value || '').trim();
    const hasActiveFilters = searchTerm !== '' || statusFilter.value !== 'All' || priorityFilter.value !== 'All';

    // Update Showing Results count text
    if (tasks.length === 0) {
      resultsCount.textContent = 'No tasks in system';
    } else if (hasActiveFilters) {
      resultsCount.textContent = `Showing ${filtered.length} of ${tasks.length} tasks`;
    } else {
      resultsCount.textContent = `Showing all ${tasks.length} tasks`;
    }

    // Toggle Clear Search Button
    if (clearSearchBtn) {
      clearSearchBtn.style.display = searchTerm ? 'block' : 'none';
    }

    // Handle Empty State
    if (filtered.length === 0) {
      taskList.innerHTML = '';
      emptyState.style.display = 'block';

      if (tasks.length === 0) {
        emptyTitle.textContent = 'No academic tasks found';
        emptyMessage.textContent = 'Add your first academic task above to keep track of assignments and exams!';
        emptyStateAddBtn.style.display = 'inline-flex';
      } else {
        emptyTitle.textContent = 'No matching tasks';
        emptyMessage.textContent = 'No tasks match your current search and filter criteria. Try resetting filters!';
        emptyStateAddBtn.style.display = 'none';
      }
      return;
    }

    emptyState.style.display = 'none';

    // Render Cards
    const cardsHTML = filtered.map(task => {
      const isCompleted = task.status === 'Completed';
      const isOverdue = !isCompleted && isDateOverdue(task.dueDate);

      // Priority Badge CSS class
      const priorityClass = `badge-priority-${task.priority.toLowerCase()}`;

      // Format Due Date
      const formattedDate = formatDisplayDate(task.dueDate);

      return `
        <article class="task-card ${isCompleted ? 'is-completed' : ''}" data-task-id="${escapeHTML(task.id)}">
          <div class="task-card-header">
            <h3 class="task-title">${escapeHTML(task.title)}</h3>
            <span class="status-badge ${isCompleted ? 'completed' : 'pending'}">
              <i class="${isCompleted ? 'fa-solid fa-check' : 'fa-regular fa-clock'}"></i>
              ${isCompleted ? 'Completed' : 'Pending'}
            </span>
          </div>

          ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}

          <div class="task-meta-row">
            ${task.subject ? `
              <span class="badge subject-badge" title="Subject">
                <i class="fa-solid fa-book"></i> ${escapeHTML(task.subject)}
              </span>
            ` : ''}

            <span class="badge ${priorityClass}" title="Priority level">
              <i class="fa-solid fa-flag"></i> ${escapeHTML(task.priority)}
            </span>

            ${task.dueDate ? `
              <span class="badge date-badge ${isOverdue ? 'is-overdue' : ''}" title="${isOverdue ? 'Overdue!' : 'Due Date'}">
                <i class="${isOverdue ? 'fa-solid fa-calendar-xmark' : 'fa-regular fa-calendar'}"></i> 
                ${isOverdue ? 'Overdue: ' : 'Due: '}${formattedDate}
              </span>
            ` : ''}
          </div>

          <div class="task-card-footer">
            <button 
              type="button" 
              class="toggle-status-btn ${isCompleted ? 'btn-mark-pending' : 'btn-mark-done'}" 
              data-action="toggle-status"
              data-id="${escapeHTML(task.id)}"
              title="${isCompleted ? 'Revert to Pending' : 'Mark as Completed'}"
            >
              <i class="${isCompleted ? 'fa-solid fa-arrow-rotate-left' : 'fa-solid fa-circle-check'}"></i>
              ${isCompleted ? 'Mark Pending' : 'Mark Done'}
            </button>

            <button 
              type="button" 
              class="btn-delete-task" 
              data-action="delete-task"
              data-id="${escapeHTML(task.id)}"
              title="Delete this task"
            >
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');

    taskList.innerHTML = cardsHTML;
  }

  /* ==========================================================================
     Task Actions (Add, Status Toggle, Delete)
     ========================================================================== */

  // Add Task
  addTaskForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const title = taskTitleInput.value.trim();
    if (!title) {
      taskTitleInput.focus();
      titleError.classList.add('visible');
      return;
    }
    titleError.classList.remove('visible');

    const newTask = {
      id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      title: title,
      description: taskDescInput.value.trim(),
      subject: taskSubjectInput.value.trim() || 'General',
      dueDate: taskDueDateInput.value || '',
      priority: taskPriorityInput.value || 'Medium',
      status: 'Pending',
      createdAt: Date.now()
    };

    // Prepend new task so it's on top
    tasks.unshift(newTask);
    saveTasksToStorage();
    renderTasks();

    // Reset Form
    addTaskForm.reset();
    taskDueDateInput.value = getRelativeDate(2);
    taskPriorityInput.value = 'Medium';

    showToast('✅ Task added successfully!');
    playChime();
  });

  // Real-time error hiding
  taskTitleInput.addEventListener('input', function () {
    if (this.value.trim()) {
      titleError.classList.remove('visible');
    }
  });

  // Reset Form Button
  resetFormBtn.addEventListener('click', function () {
    addTaskForm.reset();
    titleError.classList.remove('visible');
    taskDueDateInput.value = getRelativeDate(2);
    taskPriorityInput.value = 'Medium';
    showToast('Form cleared');
  });

  // Task Card Actions Delegate
  taskList.addEventListener('click', function (e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.getAttribute('data-action');
    const taskId = target.getAttribute('data-id');

    if (action === 'toggle-status') {
      toggleTaskStatus(taskId);
    } else if (action === 'delete-task') {
      openDeleteModal(taskId);
    }
  });

  // Toggle Task Status (Pending <-> Completed)
  function toggleTaskStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.status = task.status === 'Completed' ? 'Pending' : 'Completed';
    saveTasksToStorage();
    renderTasks();

    if (task.status === 'Completed') {
      showToast('🎉 Task marked as completed!');
      playChime(true);
    } else {
      showToast('↩️ Task marked as pending');
    }
  }

  /* ==========================================================================
     Delete Task with Confirmation Modal
     ========================================================================== */

  function openDeleteModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    taskToDeleteId = id;
    taskToDeleteTitle.textContent = `"${task.title}"`;
    deleteModal.classList.add('is-active');
    deleteModal.setAttribute('aria-hidden', 'false');
    confirmDeleteBtn.focus();
  }

  function closeDeleteModal() {
    deleteModal.classList.remove('is-active');
    deleteModal.setAttribute('aria-hidden', 'true');
    taskToDeleteId = null;
  }

  confirmDeleteBtn.addEventListener('click', function () {
    if (!taskToDeleteId) return;

    tasks = tasks.filter(t => t.id !== taskToDeleteId);
    saveTasksToStorage();
    renderTasks();
    closeDeleteModal();
    showToast('🗑️ Task permanently deleted');
  });

  cancelDeleteBtn.addEventListener('click', closeDeleteModal);

  // Close modal on click outside backdrop
  deleteModal.addEventListener('click', function (e) {
    if (e.target === deleteModal) {
      closeDeleteModal();
    }
  });

  // Keyboard shortcut: Escape to close modal
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && deleteModal.classList.contains('is-active')) {
      closeDeleteModal();
    }
  });

  /* ==========================================================================
     Search, Filter & Sorting Listeners
     ========================================================================== */

  searchInput.addEventListener('input', renderTasks);
  statusFilter.addEventListener('change', renderTasks);
  priorityFilter.addEventListener('change', renderTasks);
  sortBySelect.addEventListener('change', renderTasks);

  clearSearchBtn.addEventListener('click', function () {
    searchInput.value = '';
    renderTasks();
    searchInput.focus();
  });

  // Focus on Title Input from Empty State button
  emptyStateAddBtn.addEventListener('click', function () {
    taskTitleInput.focus();
    taskTitleInput.scrollIntoView({ behavior: 'smooth' });
  });

  // Load Sample Tasks button
  demoDataBtn.addEventListener('click', function () {
    tasks = [...sampleTasks];
    saveTasksToStorage();
    renderTasks();
    showToast('✨ Sample student tasks loaded!');
  });

  /* ==========================================================================
     Helper Utilities
     ========================================================================== */

  function isDateOverdue(dateString) {
    if (!dateString) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(dateString + 'T00:00:00');
    return targetDate < today;
  }

  function formatDisplayDate(dateString) {
    if (!dateString) return '';
    try {
      const parts = dateString.split('-');
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }
    } catch (e) {
      // fallback
    }
    return dateString;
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

  // Toast notification
  let toastTimer = null;
  function showToast(message, type = 'normal') {
    if (toastTimer) clearTimeout(toastTimer);
    toastNotification.textContent = message;
    toastNotification.className = `toast-notification show ${type}`;
    toastTimer = setTimeout(() => {
      toastNotification.classList.remove('show');
    }, 2800);
  }

  // Optional Web Audio Chime (gentle beep for delightful UX)
  function playChime(isVictory = false) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (isVictory) {
        // High cheery chord
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.35);
      } else {
        // Subtle soft tap
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.12);
      }
    } catch (e) {
      // Audio not permitted or supported; silent fallback
    }
  }

  /* ==========================================================================
     Initialization
     ========================================================================== */
  loadTasksFromStorage();
  renderTasks();

})();
