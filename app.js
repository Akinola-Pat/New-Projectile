/**
 * TaskFlow Planner - Application Script
 * Persists data via localStorage (WebStorage)
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'taskflow_planner_tasks';

  // Demo Tasks loaded on first app launch
  const DEMO_TASKS = [
    {
      id: 'demo-1',
      title: 'Complete Project Architecture Document',
      description: 'Draft the core requirements, API endpoints, and system overview.',
      category: 'Work',
      priority: 'High',
      dueDate: getRelativeDate(1), // Tomorrow
      completed: false,
      createdAt: new Date().toISOString(),
      subtasks: [
        { id: 'sub-1', text: 'Outline key sections', completed: true },
        { id: 'sub-2', text: 'Review database schemas', completed: false },
        { id: 'sub-3', text: 'Send draft to team', completed: false }
      ]
    },
    {
      id: 'demo-2',
      title: 'Weekly Grocery Shopping',
      description: 'Pick up fresh vegetables, fruits, almond milk, and coffee beans.',
      category: 'Shopping',
      priority: 'Medium',
      dueDate: getRelativeDate(0), // Today
      completed: false,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      subtasks: [
        { id: 'sub-4', text: 'Organic apples & bananas', completed: true },
        { id: 'sub-5', text: 'Greek yogurt & oats', completed: false }
      ]
    },
    {
      id: 'demo-3',
      title: 'Morning 5K Jog & Stretch',
      description: 'Cardio session at the local park.',
      category: 'Health',
      priority: 'Low',
      dueDate: getRelativeDate(0), // Today
      completed: true,
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      subtasks: []
    },
    {
      id: 'demo-4',
      title: 'Submit Tax & Financial Reports',
      description: 'Gather invoices and submit monthly summary.',
      category: 'Personal',
      priority: 'High',
      dueDate: getRelativeDate(-2), // 2 days ago (Overdue)
      completed: false,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      subtasks: []
    }
  ];

  // Helper: Get ISO date string YYYY-MM-DD offset by days
  function getRelativeDate(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  // Application State
  let state = {
    tasks: [],
    currentView: 'all', // 'all', 'today', 'upcoming', 'overdue', 'completed'
    currentCategory: null, // null or category string
    currentPriority: null, // null or priority string
    searchQuery: '',
    sortBy: 'dueDate-asc',
    editingSubtasks: [] // Temporary storage for modal subtask creation
  };

  // DOM Elements
  const el = {
    statTotal: document.getElementById('stat-total'),
    statPending: document.getElementById('stat-pending'),
    statCompleted: document.getElementById('stat-completed'),
    statOverdue: document.getElementById('stat-overdue'),
    progressPercentage: document.getElementById('progress-percentage'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    clearCompletedBtn: document.getElementById('clear-completed-btn'),
    
    // Quick Add
    quickAddForm: document.getElementById('quick-add-form'),
    quickTaskTitle: document.getElementById('quick-task-title'),
    quickTaskCategory: document.getElementById('quick-task-category'),
    quickTaskPriority: document.getElementById('quick-task-priority'),
    quickTaskDate: document.getElementById('quick-task-date'),

    // Toolbar
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    sortSelect: document.getElementById('sort-select'),
    activeFilterBar: document.getElementById('active-filter-bar'),
    activeFilterText: document.getElementById('active-filter-text'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),

    // Task List & Empty state
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyAddBtn: document.getElementById('empty-add-btn'),

    // Sidebar Counts
    countAll: document.getElementById('count-all'),
    countToday: document.getElementById('count-today'),
    countUpcoming: document.getElementById('count-upcoming'),
    countOverdue: document.getElementById('count-overdue'),
    countCompleted: document.getElementById('count-completed'),
    countCatWork: document.getElementById('count-cat-work'),
    countCatPersonal: document.getElementById('count-cat-personal'),
    countCatShopping: document.getElementById('count-cat-shopping'),
    countCatHealth: document.getElementById('count-cat-health'),
    countCatProjects: document.getElementById('count-cat-projects'),

    // Modal Add/Edit
    taskModal: document.getElementById('task-modal'),
    taskModalForm: document.getElementById('task-modal-form'),
    modalTitle: document.getElementById('modal-title'),
    modalTaskId: document.getElementById('modal-task-id'),
    modalTaskTitle: document.getElementById('modal-task-title'),
    modalTaskCategory: document.getElementById('modal-task-category'),
    modalTaskPriority: document.getElementById('modal-task-priority'),
    modalTaskDueDate: document.getElementById('modal-task-due-date'),
    modalTaskDescription: document.getElementById('modal-task-description'),
    newSubtaskInput: document.getElementById('new-subtask-input'),
    addSubtaskBtn: document.getElementById('add-subtask-btn'),
    modalSubtaskList: document.getElementById('modal-subtask-list'),
    openNewTaskBtn: document.getElementById('open-new-task-btn'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelModalBtn: document.getElementById('cancel-modal-btn'),

    // Backup & Demo Actions
    exportDataBtn: document.getElementById('export-data-btn'),
    importDataBtn: document.getElementById('import-data-btn'),
    resetDemoBtn: document.getElementById('reset-demo-btn'),
    importModal: document.getElementById('import-modal'),
    closeImportModalBtn: document.getElementById('close-import-modal-btn'),
    cancelImportBtn: document.getElementById('cancel-import-btn'),
    confirmImportBtn: document.getElementById('confirm-import-btn'),
    importFileInput: document.getElementById('import-file-input'),
    importJsonTextarea: document.getElementById('import-json-textarea')
  };

  // Initialize App
  function init() {
    loadTasks();
    setupTodayDefaultDate();
    attachEventListeners();
    render();
  }

  // Set default due date on quick add to Today
  function setupTodayDefaultDate() {
    const todayStr = getRelativeDate(0);
    el.quickTaskDate.value = todayStr;
    el.modalTaskDueDate.value = todayStr;
  }

  // Load Tasks from WebStorage (localStorage)
  function loadTasks() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        state.tasks = JSON.parse(stored);
      } else {
        state.tasks = DEMO_TASKS;
        saveTasks();
      }
    } catch (err) {
      console.error('Failed to parse tasks from localStorage:', err);
      state.tasks = DEMO_TASKS;
    }
  }

  // Save Tasks to WebStorage (localStorage)
  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    } catch (err) {
      console.error('Failed to save tasks to localStorage:', err);
    }
  }

  // Date Check Helpers
  function getTodayString() {
    return new Date().toISOString().split('T')[0];
  }

  function isOverdue(dueDate, completed) {
    if (!dueDate || completed) return false;
    return dueDate < getTodayString();
  }

  function isToday(dueDate) {
    if (!dueDate) return false;
    return dueDate === getTodayString();
  }

  function isUpcoming(dueDate, completed) {
    if (!dueDate || completed) return false;
    return dueDate > getTodayString();
  }

  // Main Render Loop
  function render() {
    renderStats();
    renderSidebarCounts();
    renderActiveFilterBar();
    renderTasks();
  }

  // Render Header Metrics & Progress Bar
  function renderStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = state.tasks.filter(t => isOverdue(t.dueDate, t.completed)).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    el.statTotal.textContent = total;
    el.statPending.textContent = pending;
    el.statCompleted.textContent = completed;
    el.statOverdue.textContent = overdue;
    el.progressPercentage.textContent = `${percentage}%`;
    el.progressBarFill.style.width = `${percentage}%`;
  }

  // Render Sidebar Badge Counts
  function renderSidebarCounts() {
    const todayStr = getTodayString();

    el.countAll.textContent = state.tasks.length;
    el.countToday.textContent = state.tasks.filter(t => !t.completed && t.dueDate === todayStr).length;
    el.countUpcoming.textContent = state.tasks.filter(t => isUpcoming(t.dueDate, t.completed)).length;
    el.countOverdue.textContent = state.tasks.filter(t => isOverdue(t.dueDate, t.completed)).length;
    el.countCompleted.textContent = state.tasks.filter(t => t.completed).length;

    el.countCatWork.textContent = state.tasks.filter(t => t.category === 'Work').length;
    el.countCatPersonal.textContent = state.tasks.filter(t => t.category === 'Personal').length;
    el.countCatShopping.textContent = state.tasks.filter(t => t.category === 'Shopping').length;
    el.countCatHealth.textContent = state.tasks.filter(t => t.category === 'Health').length;
    el.countCatProjects.textContent = state.tasks.filter(t => t.category === 'Projects').length;
  }

  // Render Active Filter Description Bar
  function renderActiveFilterBar() {
    const parts = [];
    if (state.currentView !== 'all') {
      parts.push(`View: ${capitalize(state.currentView)}`);
    }
    if (state.currentCategory) {
      parts.push(`Category: ${state.currentCategory}`);
    }
    if (state.currentPriority) {
      parts.push(`Priority: ${state.currentPriority}`);
    }
    if (state.searchQuery) {
      parts.push(`Search: "${state.searchQuery}"`);
    }

    if (parts.length > 0) {
      el.activeFilterText.textContent = `Active Filters: ${parts.join(' | ')}`;
      el.activeFilterBar.style.display = 'flex';
    } else {
      el.activeFilterText.textContent = 'Showing All Tasks';
      el.activeFilterBar.style.display = 'flex';
    }
  }

  // Filter & Sort Tasks Engine
  function getFilteredAndSortedTasks() {
    return state.tasks
      .filter(task => {
        // Search query filter
        if (state.searchQuery) {
          const q = state.searchQuery.toLowerCase();
          const matchTitle = task.title.toLowerCase().includes(q);
          const matchDesc = task.description ? task.description.toLowerCase().includes(q) : false;
          const matchCat = task.category.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchCat) return false;
        }

        // View filter
        if (state.currentView === 'today') {
          if (task.dueDate !== getTodayString()) return false;
        } else if (state.currentView === 'upcoming') {
          if (!isUpcoming(task.dueDate, task.completed)) return false;
        } else if (state.currentView === 'overdue') {
          if (!isOverdue(task.dueDate, task.completed)) return false;
        } else if (state.currentView === 'completed') {
          if (!task.completed) return false;
        }

        // Category filter
        if (state.currentCategory && task.category !== state.currentCategory) {
          return false;
        }

        // Priority filter
        if (state.currentPriority && task.priority !== state.currentPriority) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const priorityWeight = { High: 3, Medium: 2, Low: 1 };

        switch (state.sortBy) {
          case 'dueDate-asc':
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return a.dueDate.localeCompare(b.dueDate);
          case 'dueDate-desc':
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return b.dueDate.localeCompare(a.dueDate);
          case 'priority-desc':
            return priorityWeight[b.priority] - priorityWeight[a.priority];
          case 'priority-asc':
            return priorityWeight[a.priority] - priorityWeight[b.priority];
          case 'created-desc':
            return new Date(b.createdAt) - new Date(a.createdAt);
          case 'title-asc':
            return a.title.localeCompare(b.title);
          default:
            return 0;
        }
      });
  }

  // Render Task List HTML
  function renderTasks() {
    const filteredTasks = getFilteredAndSortedTasks();

    if (filteredTasks.length === 0) {
      el.taskList.innerHTML = '';
      el.emptyState.style.display = 'block';
      return;
    }

    el.emptyState.style.display = 'none';
    
    el.taskList.innerHTML = filteredTasks.map(task => {
      const isTaskOverdue = isOverdue(task.dueDate, task.completed);
      const isTaskToday = isToday(task.dueDate) && !task.completed;
      
      let dateBadgeClass = 'badge-due';
      let dateLabel = task.dueDate ? formatDate(task.dueDate) : 'No due date';
      if (isTaskOverdue) {
        dateBadgeClass += ' badge-due-overdue';
        dateLabel = `🚨 Overdue (${dateLabel})`;
      } else if (isTaskToday) {
        dateBadgeClass += ' badge-due-today';
        dateLabel = `⭐ Today (${dateLabel})`;
      }

      const catBadgeClass = `badge-cat-${task.category.toLowerCase()}`;
      const priorityBadgeClass = `badge-priority-${task.priority.toLowerCase()}`;

      // Subtasks calculation
      const subtasks = task.subtasks || [];
      const subtaskCompletedCount = subtasks.filter(s => s.completed).length;

      return `
        <div class="task-card ${task.completed ? 'completed' : ''}" data-id="${task.id}">
          <div class="task-main-row">
            <div class="task-checkbox-container">
              <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-action="toggle-task">
            </div>
            <div class="task-content">
              <div class="task-title">${escapeHTML(task.title)}</div>
              ${task.description ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ''}
              
              <div class="task-meta-row">
                <span class="badge ${catBadgeClass}">${escapeHTML(task.category)}</span>
                <span class="badge ${priorityBadgeClass}">${escapeHTML(task.priority)}</span>
                ${task.dueDate ? `<span class="${dateBadgeClass}">📅 ${dateLabel}</span>` : ''}
                ${subtasks.length > 0 ? `<span class="badge-due">☑ ${subtaskCompletedCount}/${subtasks.length} subtasks</span>` : ''}
              </div>
            </div>

            <div class="task-actions">
              <button class="icon-btn" data-action="edit-task" title="Edit Task">✏️</button>
              <button class="icon-btn" data-action="duplicate-task" title="Duplicate Task">📋</button>
              <button class="icon-btn icon-btn-danger" data-action="delete-task" title="Delete Task">🗑️</button>
            </div>
          </div>

          ${subtasks.length > 0 ? `
            <div class="subtasks-container">
              <div class="subtasks-header">Subtasks Progress:</div>
              <ul class="subtask-list">
                ${subtasks.map(sub => `
                  <li class="subtask-item ${sub.completed ? 'completed' : ''}">
                    <input type="checkbox" class="subtask-checkbox" ${sub.completed ? 'checked' : ''} data-action="toggle-subtask" data-sub-id="${sub.id}">
                    <span>${escapeHTML(sub.text)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  // Attach Event Handlers
  function attachEventListeners() {
    // Quick Add Form
    el.quickAddForm.addEventListener('submit', handleQuickAdd);

    // Filter Buttons (Views, Categories, Priority)
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', handleFilterClick);
    });

    // Search Input
    el.searchInput.addEventListener('input', e => {
      state.searchQuery = e.target.value.trim();
      el.clearSearchBtn.style.display = state.searchQuery ? 'inline' : 'none';
      render();
    });

    el.clearSearchBtn.addEventListener('click', () => {
      el.searchInput.value = '';
      state.searchQuery = '';
      el.clearSearchBtn.style.display = 'none';
      render();
    });

    // Sort Dropdown
    el.sortSelect.addEventListener('change', e => {
      state.sortBy = e.target.value;
      render();
    });

    // Reset Filters
    el.resetFiltersBtn.addEventListener('click', resetFilters);

    // Task List Delegated Events (toggle, edit, duplicate, delete)
    el.taskList.addEventListener('click', handleTaskListClick);

    // Clear Completed Button
    el.clearCompletedBtn.addEventListener('click', handleClearCompleted);

    // Empty state create button
    el.emptyAddBtn.addEventListener('click', () => openTaskModal());

    // Modal Triggers
    el.openNewTaskBtn.addEventListener('click', () => openTaskModal());
    el.closeModalBtn.addEventListener('click', closeTaskModal);
    el.cancelModalBtn.addEventListener('click', closeTaskModal);
    el.taskModalForm.addEventListener('submit', handleModalSaveTask);
    el.addSubtaskBtn.addEventListener('click', handleAddModalSubtask);

    // Backup / Import / Export & Reset
    el.exportDataBtn.addEventListener('click', handleExportData);
    el.importDataBtn.addEventListener('click', () => el.importModal.showModal());
    el.closeImportModalBtn.addEventListener('click', () => el.importModal.close());
    el.cancelImportBtn.addEventListener('click', () => el.importModal.close());
    el.confirmImportBtn.addEventListener('click', handleImportData);
    el.importFileInput.addEventListener('change', handleImportFileSelect);
    el.resetDemoBtn.addEventListener('click', handleResetDemo);
  }

  // Quick Add Form Submit
  function handleQuickAdd(e) {
    e.preventDefault();
    const title = el.quickTaskTitle.value.trim();
    if (!title) return;

    const newTask = {
      id: 'task-' + Date.now(),
      title: title,
      category: el.quickTaskCategory.value,
      priority: el.quickTaskPriority.value,
      dueDate: el.quickTaskDate.value,
      description: '',
      completed: false,
      createdAt: new Date().toISOString(),
      subtasks: []
    };

    state.tasks.unshift(newTask);
    saveTasks();
    render();

    el.quickTaskTitle.value = '';
  }

  // Handle Filter Navigation Clicks
  function handleFilterClick(e) {
    const btn = e.currentTarget;

    // View filter
    if (btn.dataset.filter) {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.currentView = btn.dataset.filter;
    }

    // Category filter
    if (btn.dataset.category) {
      if (state.currentCategory === btn.dataset.category) {
        state.currentCategory = null; // Toggle off
        btn.classList.remove('active');
      } else {
        document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentCategory = btn.dataset.category;
      }
    }

    // Priority filter
    if (btn.dataset.priority) {
      if (state.currentPriority === btn.dataset.priority) {
        state.currentPriority = null; // Toggle off
        btn.classList.remove('active');
      } else {
        document.querySelectorAll('[data-priority]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentPriority = btn.dataset.priority;
      }
    }

    render();
  }

  // Reset Filters to default
  function resetFilters() {
    state.currentView = 'all';
    state.currentCategory = null;
    state.currentPriority = null;
    state.searchQuery = '';
    el.searchInput.value = '';
    el.clearSearchBtn.style.display = 'none';

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-filter="all"]').classList.add('active');

    render();
  }

  // Task List Click Handler (Delegated)
  function handleTaskListClick(e) {
    const card = e.target.closest('.task-card');
    if (!card) return;

    const taskId = card.dataset.id;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const action = e.target.dataset.action;

    if (action === 'toggle-task') {
      task.completed = e.target.checked;
      saveTasks();
      render();
    } else if (action === 'toggle-subtask') {
      const subId = e.target.dataset.subId;
      const sub = task.subtasks.find(s => s.id === subId);
      if (sub) {
        sub.completed = e.target.checked;
        saveTasks();
        render();
      }
    } else if (action === 'edit-task') {
      openTaskModal(task);
    } else if (action === 'duplicate-task') {
      const dup = JSON.parse(JSON.stringify(task));
      dup.id = 'task-' + Date.now();
      dup.title = `${task.title} (Copy)`;
      dup.createdAt = new Date().toISOString();
      state.tasks.unshift(dup);
      saveTasks();
      render();
    } else if (action === 'delete-task') {
      if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
        state.tasks = state.tasks.filter(t => t.id !== taskId);
        saveTasks();
        render();
      }
    }
  }

  // Clear Completed Tasks
  function handleClearCompleted() {
    const completedCount = state.tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
      alert('No completed tasks to clear.');
      return;
    }

    if (confirm(`Clear all ${completedCount} completed task(s)?`)) {
      state.tasks = state.tasks.filter(t => !t.completed);
      saveTasks();
      render();
    }
  }

  // Modal Management: Open Task Modal (New or Edit)
  function openTaskModal(task = null) {
    if (task) {
      el.modalTitle.textContent = 'Edit Task';
      el.modalTaskId.value = task.id;
      el.modalTaskTitle.value = task.title;
      el.modalTaskCategory.value = task.category;
      el.modalTaskPriority.value = task.priority;
      el.modalTaskDueDate.value = task.dueDate || '';
      el.modalTaskDescription.value = task.description || '';
      state.editingSubtasks = JSON.parse(JSON.stringify(task.subtasks || []));
    } else {
      el.modalTitle.textContent = 'Add New Task';
      el.modalTaskId.value = '';
      el.modalTaskTitle.value = '';
      el.modalTaskCategory.value = 'Work';
      el.modalTaskPriority.value = 'Medium';
      el.modalTaskDueDate.value = getTodayString();
      el.modalTaskDescription.value = '';
      state.editingSubtasks = [];
    }

    renderModalSubtasks();
    el.taskModal.showModal();
  }

  function closeTaskModal() {
    el.taskModal.close();
  }

  // Subtasks inside modal
  function handleAddModalSubtask() {
    const text = el.newSubtaskInput.value.trim();
    if (!text) return;

    state.editingSubtasks.push({
      id: 'sub-' + Date.now(),
      text: text,
      completed: false
    });

    el.newSubtaskInput.value = '';
    renderModalSubtasks();
  }

  function renderModalSubtasks() {
    el.modalSubtaskList.innerHTML = state.editingSubtasks.map((sub, index) => `
      <li class="modal-subtask-item">
        <span>${escapeHTML(sub.text)}</span>
        <button type="button" class="remove-subtask-btn" data-index="${index}">&times;</button>
      </li>
    `).join('');

    el.modalSubtaskList.querySelectorAll('.remove-subtask-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const idx = parseInt(e.currentTarget.dataset.index, 10);
        state.editingSubtasks.splice(idx, 1);
        renderModalSubtasks();
      });
    });
  }

  // Modal Save Task (Form Submit)
  function handleModalSaveTask(e) {
    e.preventDefault();
    const title = el.modalTaskTitle.value.trim();
    if (!title) return;

    const id = el.modalTaskId.value;
    if (id) {
      // Edit existing task
      const task = state.tasks.find(t => t.id === id);
      if (task) {
        task.title = title;
        task.category = el.modalTaskCategory.value;
        task.priority = el.modalTaskPriority.value;
        task.dueDate = el.modalTaskDueDate.value;
        task.description = el.modalTaskDescription.value.trim();
        task.subtasks = [...state.editingSubtasks];
      }
    } else {
      // Create new task
      const newTask = {
        id: 'task-' + Date.now(),
        title: title,
        category: el.modalTaskCategory.value,
        priority: el.modalTaskPriority.value,
        dueDate: el.modalTaskDueDate.value,
        description: el.modalTaskDescription.value.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: [...state.editingSubtasks]
      };
      state.tasks.unshift(newTask);
    }

    saveTasks();
    render();
    closeTaskModal();
  }

  // Export JSON Backup
  function handleExportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.tasks, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `taskflow_backup_${getTodayString()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
  }

  // Import JSON Backup File Select
  function handleImportFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (evt) {
      el.importJsonTextarea.value = evt.target.result;
    };
    reader.readAsText(file);
  }

  // Import JSON Data Confirmation
  function handleImportData() {
    const raw = el.importJsonTextarea.value.trim();
    if (!raw) {
      alert('Please select a valid JSON file or paste JSON code.');
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        alert('Invalid data structure. Backup data must be a JSON array of tasks.');
        return;
      }

      if (confirm(`Import ${parsed.length} tasks and replace existing data?`)) {
        state.tasks = parsed;
        saveTasks();
        render();
        el.importModal.close();
        el.importJsonTextarea.value = '';
        el.importFileInput.value = '';
        alert('Tasks successfully imported!');
      }
    } catch (err) {
      alert('Failed to parse JSON string. Please verify formatting.\n' + err.message);
    }
  }

  // Reset Demo Data
  function handleResetDemo() {
    if (confirm('Reset planner data to default demo tasks? Your current tasks will be replaced.')) {
      state.tasks = JSON.parse(JSON.stringify(DEMO_TASKS));
      saveTasks();
      render();
    }
  }

  // Utility Functions
  function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parts[0];
    const month = parseInt(parts[1], 10) - 1;
    const day = parts[2];

    const d = new Date(year, month, day);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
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

  // Run app on DOM loaded
  document.addEventListener('DOMContentLoaded', init);
})();
