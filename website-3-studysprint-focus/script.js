/**
 * StudySprint Focus Hub - Core JavaScript
 * Features: Student Task Management + Integrated Pomodoro Focus Timer
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'studysprint_student_tasks_v3';

  let tasks = [];
  let pendingDeleteId = null;

  // DOM Elements - Metrics
  const sprintTotal = document.getElementById('sprintTotal');
  const sprintPending = document.getElementById('sprintPending');
  const sprintCompleted = document.getElementById('sprintCompleted');

  // Form Elements
  const sprintTaskForm = document.getElementById('sprintTaskForm');
  const taskTitle = document.getElementById('taskTitle');
  const taskDesc = document.getElementById('taskDesc');
  const taskSubject = document.getElementById('taskSubject');
  const taskDueDate = document.getElementById('taskDueDate');
  const taskPriority = document.getElementById('taskPriority');
  const resetBtn = document.getElementById('resetBtn');
  const titleError = document.getElementById('titleError');

  // Search & Filters
  const searchBox = document.getElementById('searchBox');
  const statusSelect = document.getElementById('statusSelect');
  const prioritySelect = document.getElementById('prioritySelect');
  const counterStatus = document.getElementById('counterStatus');
  const reloadSampleBtn = document.getElementById('reloadSampleBtn');

  // Task Grid & Empty State
  const tasksList = document.getElementById('tasksList');
  const emptyContainer = document.getElementById('emptyContainer');
  const emptyHeader = document.getElementById('emptyHeader');
  const emptyParagraph = document.getElementById('emptyParagraph');

  // Modal
  const deleteConfirmationModal = document.getElementById('deleteConfirmationModal');
  const deleteTargetTitle = document.getElementById('deleteTargetTitle');
  const cancelDelBtn = document.getElementById('cancelDelBtn');
  const confirmDelBtn = document.getElementById('confirmDelBtn');

  // Toast
  const toastBar = document.getElementById('toastBar');

  // Pomodoro Timer Elements
  const timerDisplay = document.getElementById('timerDisplay');
  const startTimerBtn = document.getElementById('startTimerBtn');
  const resetTimerBtn = document.getElementById('resetTimerBtn');
  const toggleModeBtn = document.getElementById('toggleModeBtn');
  const timerMode = document.getElementById('timerMode');

  // Initial Demo Data
  const sampleAcademicTasks = [
    {
      id: 'sprint_1',
      title: 'Analyze Data Structures: Red-Black Trees',
      description: 'Review rotation operations, node insertion balance rules, and write practice pseudocode.',
      subject: 'Computer Science',
      dueDate: getRelativeDate(1),
      priority: 'High',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 20
    },
    {
      id: 'sprint_2',
      title: 'Draft Chemistry Lab Report on Thermodynamics',
      description: 'Plot enthalpy and entropy graphs using Excel, draft observation discussion section.',
      subject: 'Chemistry',
      dueDate: getRelativeDate(3),
      priority: 'Medium',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 10
    },
    {
      id: 'sprint_3',
      title: 'Linear Algebra Chapter 4 Homework',
      description: 'Complete questions on Eigenvalues, Matrix Diagonalization, and submit online.',
      subject: 'Mathematics',
      dueDate: getRelativeDate(-1),
      priority: 'High',
      status: 'Completed',
      createdAt: Date.now() - 3600000 * 50
    },
    {
      id: 'sprint_4',
      title: 'History of Modern Art Essay Outline',
      description: 'Prepare bibliography of 5 primary sources discussing Bauhaus architecture influence.',
      subject: 'Art History',
      dueDate: getRelativeDate(6),
      priority: 'Low',
      status: 'Pending',
      createdAt: Date.now() - 3600000 * 2
    }
  ];

  function getRelativeDate(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Pre-fill tomorrow
  if (taskDueDate) {
    taskDueDate.value = getRelativeDate(2);
  }

  /* ==========================================================================
     Storage Operations
     ========================================================================== */

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        tasks = JSON.parse(saved);
      } else {
        tasks = [...sampleAcademicTasks];
        saveData();
      }
    } catch (e) {
      console.error(e);
      tasks = [...sampleAcademicTasks];
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error(e);
    }
  }

  /* ==========================================================================
     Metrics
     ========================================================================== */

  function updateMetrics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const pending = total - completed;

    sprintTotal.textContent = total;
    sprintPending.textContent = pending;
    sprintCompleted.textContent = completed;
  }

  /* ==========================================================================
     Render Tasks List
     ========================================================================== */

  function filterTasks() {
    const search = (searchBox.value || '').trim().toLowerCase();
    const statusVal = statusSelect.value;
    const priorityVal = prioritySelect.value;

    return tasks.filter(t => {
      const matchSearch = !search || t.title.toLowerCase().includes(search);
      const matchStatus =
        statusVal === 'All' ||
        (statusVal === 'Pending' && t.status === 'Pending') ||
        (statusVal === 'Completed' && t.status === 'Completed');
      const matchPriority =
        priorityVal === 'All' ||
        t.priority.toLowerCase() === priorityVal.toLowerCase();

      return matchSearch && matchStatus && matchPriority;
    });
  }

  function render() {
    updateMetrics();

    const filtered = filterTasks();
    counterStatus.textContent = `Showing ${filtered.length} of ${tasks.length} total tasks`;

    if (filtered.length === 0) {
      tasksList.innerHTML = '';
      emptyContainer.style.display = 'block';

      if (tasks.length === 0) {
        emptyHeader.textContent = 'No tasks found';
        emptyParagraph.textContent = 'Add your first academic task above!';
      } else {
        emptyHeader.textContent = 'No matching tasks';
        emptyParagraph.textContent = 'Adjust your search query or change status and priority filters.';
      }
      return;
    }

    emptyContainer.style.display = 'none';

    tasksList.innerHTML = filtered.map(t => {
      const isDone = t.status === 'Completed';
      const isOverdue = !isDone && isOverdueDate(t.dueDate);

      return `
        <article class="sprint-task-card ${isDone ? 'is-done' : ''}" data-id="${escapeHTML(t.id)}">
          <div>
            <h4 class="card-heading">${escapeHTML(t.title)}</h4>
            ${t.description ? `<p class="card-notes">${escapeHTML(t.description)}</p>` : ''}

            <div class="card-chips">
              ${t.subject ? `
                <span class="chip chip-subject">
                  <i class="fa-solid fa-graduation-cap"></i> ${escapeHTML(t.subject)}
                </span>
              ` : ''}

              <span class="chip chip-${t.priority.toLowerCase()}">
                <i class="fa-solid fa-flag"></i> ${escapeHTML(t.priority)}
              </span>

              ${t.dueDate ? `
                <span class="chip chip-due ${isOverdue ? 'overdue' : ''}">
                  <i class="${isOverdue ? 'fa-solid fa-clock-rotate-left' : 'fa-regular fa-calendar-check'}"></i> 
                  ${isOverdue ? 'Overdue: ' : 'Due: '}${t.dueDate}
                </span>
              ` : ''}
            </div>
          </div>

          <div class="card-bottom-actions">
            <button 
              type="button" 
              class="status-toggle-btn ${isDone ? 'done-state' : ''}" 
              data-action="toggle" 
              data-id="${escapeHTML(t.id)}"
            >
              <i class="${isDone ? 'fa-solid fa-check-double' : 'fa-regular fa-circle'}"></i>
              ${isDone ? 'Completed' : 'Mark Done'}
            </button>

            <button 
              type="button" 
              class="btn-trash" 
              data-action="delete" 
              data-id="${escapeHTML(t.id)}"
              title="Delete task"
            >
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function isOverdueDate(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr + 'T00:00:00');
    return target < today;
  }

  /* ==========================================================================
     Event Listeners
     ========================================================================== */

  sprintTaskForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const title = taskTitle.value.trim();
    if (!title) {
      taskTitle.focus();
      titleError.classList.add('active');
      return;
    }
    titleError.classList.remove('active');

    const newTask = {
      id: 'sprint_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      title: title,
      description: taskDesc.value.trim(),
      subject: taskSubject.value.trim() || 'General Studies',
      dueDate: taskDueDate.value || '',
      priority: taskPriority.value || 'Medium',
      status: 'Pending',
      createdAt: Date.now()
    };

    tasks.unshift(newTask);
    saveData();
    render();

    sprintTaskForm.reset();
    taskDueDate.value = getRelativeDate(2);
    taskPriority.value = 'Medium';
    showToast('Task added to Sprint!');
  });

  taskTitle.addEventListener('input', function () {
    if (this.value.trim()) {
      titleError.classList.remove('active');
    }
  });

  resetBtn.addEventListener('click', function () {
    sprintTaskForm.reset();
    taskDueDate.value = getRelativeDate(2);
    taskPriority.value = 'Medium';
    titleError.classList.remove('active');
  });

  // Task Actions Delegation
  tasksList.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');

    if (action === 'toggle') {
      const task = tasks.find(t => t.id === id);
      if (task) {
        task.status = task.status === 'Completed' ? 'Pending' : 'Completed';
        saveData();
        render();
        showToast(task.status === 'Completed' ? 'Great job! Task completed' : 'Task marked as pending');
      }
    } else if (action === 'delete') {
      const task = tasks.find(t => t.id === id);
      if (task) {
        pendingDeleteId = id;
        deleteTargetTitle.textContent = `"${task.title}"`;
        deleteConfirmationModal.classList.add('open');
      }
    }
  });

  // Delete Modal Confirmation
  cancelDelBtn.addEventListener('click', function () {
    deleteConfirmationModal.classList.remove('open');
    pendingDeleteId = null;
  });

  confirmDelBtn.addEventListener('click', function () {
    if (pendingDeleteId) {
      tasks = tasks.filter(t => t.id !== pendingDeleteId);
      saveData();
      render();
      deleteConfirmationModal.classList.remove('open');
      pendingDeleteId = null;
      showToast('Task permanently deleted');
    }
  });

  deleteConfirmationModal.addEventListener('click', function (e) {
    if (e.target === deleteConfirmationModal) {
      deleteConfirmationModal.classList.remove('open');
      pendingDeleteId = null;
    }
  });

  // Search & Filter Listeners
  searchBox.addEventListener('input', render);
  statusSelect.addEventListener('change', render);
  prioritySelect.addEventListener('change', render);

  reloadSampleBtn.addEventListener('click', function () {
    tasks = [...sampleAcademicTasks];
    saveData();
    render();
    showToast('Sample tasks reloaded');
  });

  /* ==========================================================================
     Study Pomodoro Timer Feature
     ========================================================================== */

  let timerSeconds = 25 * 60;
  let timerInterval = null;
  let isStudyMode = true;

  function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    timerDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  startTimerBtn.addEventListener('click', function () {
    if (timerInterval) {
      // Pause
      clearInterval(timerInterval);
      timerInterval = null;
      startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
      startTimerBtn.classList.remove('pause');
      showToast('Timer paused');
    } else {
      // Start
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds--;
          updateTimerDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
          playTimerAlarm();
          alert(isStudyMode ? 'Study sprint finished! Take a 5-minute break.' : 'Break finished! Back to focus.');
          toggleTimerMode();
        }
      }, 1000);
      startTimerBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
      startTimerBtn.classList.add('pause');
      showToast(isStudyMode ? 'Study timer started!' : 'Break timer started!');
    }
  });

  resetTimerBtn.addEventListener('click', function () {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = isStudyMode ? 25 * 60 : 5 * 60;
    updateTimerDisplay();
    startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
    showToast('Timer reset');
  });

  function toggleTimerMode() {
    isStudyMode = !isStudyMode;
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = isStudyMode ? 25 * 60 : 5 * 60;
    updateTimerDisplay();
    startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i>';

    if (isStudyMode) {
      timerMode.textContent = '25 Min Study Session';
      toggleModeBtn.innerHTML = '<i class="fa-solid fa-mug-hot"></i> Break';
    } else {
      timerMode.textContent = '5 Min Relax Break';
      toggleModeBtn.innerHTML = '<i class="fa-solid fa-brain"></i> Study';
    }
  }

  toggleModeBtn.addEventListener('click', toggleTimerMode);

  function playTimerAlarm() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      // Audio fallback
    }
  }

  // Toast
  let toastTimeout = null;
  function showToast(msg) {
    if (toastTimeout) clearTimeout(toastTimeout);
    toastBar.textContent = msg;
    toastBar.classList.add('active');
    toastTimeout = setTimeout(() => {
      toastBar.classList.remove('active');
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

  // Initialize
  loadData();
  render();
  updateTimerDisplay();

})();
