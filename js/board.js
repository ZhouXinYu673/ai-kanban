/**
 * Kanban board CRUD operations and drag-and-drop logic.
 */
const Board = {
  data: null,
  draggedTask: null,
  draggedFrom: null,

  init() {
    this.data = Storage.load();
    this.render();
    this.bindGlobalEvents();
  },

  bindGlobalEvents() {
    const addBtn = document.getElementById('addTaskBtn');
    if (addBtn) addBtn.addEventListener('click', () => this.showTaskModal());
    const modal = document.getElementById('taskModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.hideTaskModal();
      });
    }
  },

  render() {
    const container = document.getElementById('boardContainer');
    if (!container) return;
    container.innerHTML = '';
    this.data.columns.forEach((col) => {
      const colEl = this.createColumn(col);
      container.appendChild(colEl);
    });
    this.save();
  },

  createColumn(col) {
    const colEl = document.createElement('div');
    colEl.className = 'kanban-column';
    colEl.dataset.columnId = col.id;

    const taskCount = col.tasks.length;
    const header = document.createElement('div');
    header.className = 'column-header';
    header.innerHTML = '<div class="column-title-row">' +
      '<h3 class="column-title">' + this.escapeHtml(col.title) + '</h3>' +
      '<span class="task-count">' + taskCount + '</span></div>';

    const taskList = document.createElement('div');
    taskList.className = 'task-list';
    taskList.dataset.columnId = col.id;

    col.tasks.forEach((task) => {
      const card = this.createTaskCard(task, col.id);
      taskList.appendChild(card);
    });

    taskList.addEventListener('dragover', (e) => {
      e.preventDefault();
      taskList.classList.add('drag-over');
    });
    taskList.addEventListener('dragleave', () => {
      taskList.classList.remove('drag-over');
    });
    taskList.addEventListener('drop', (e) => {
      e.preventDefault();
      taskList.classList.remove('drag-over');
      const fromColId = this.draggedFrom;
      const toColId = col.id;
      const taskId = this.draggedTask;
      if (fromColId && toColId && fromColId !== toColId) {
        this.moveTask(taskId, fromColId, toColId);
      }
      this.draggedTask = null;
      this.draggedFrom = null;
    });

    colEl.appendChild(header);
    colEl.appendChild(taskList);
    return colEl;
  },

  createTaskCard(task, colId) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.dataset.taskId = task.id;
    card.draggable = true;

    const priorityClass = task.priority || 'medium';
    const daysLeft = this.getDaysLeft(task.deadline);
    const deadlineStr = task.deadline || '';
    const isOverdue = daysLeft < 0;

    const tagsHtml = (task.tags || []).map(function(t) {
      return '<span class="tag">' + Board.escapeHtml(t) + '</span>';
    }).join('');

    let deadlineHtml = '';
    if (task.deadline) {
      let daysText = '';
      if (isOverdue) {
        daysText = ' (超时' + Math.abs(daysLeft) + '天)';
      } else if (daysLeft >= 0) {
        daysText = ' (剩' + daysLeft + '天)';
      }
      deadlineHtml = '<span class="deadline ' + (isOverdue ? 'overdue' : '') + '">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
        deadlineStr + daysText + '</span>';
    }

    card.innerHTML =
      '<div class="card-header">' +
        '<span class="priority-badge priority-' + priorityClass + '">' + (task.priority || '中') + '</span>' +
        '<div class="card-actions">' +
          '<button class="icon-btn edit-btn" title="编辑" data-task-id="' + task.id + '" data-col-id="' + colId + '">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
            '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>' +
            '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
          '</button>' +
          '<button class="icon-btn delete-btn" title="删除" data-task-id="' + task.id + '" data-col-id="' + colId + '">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
            '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-body">' +
        '<h4 class="task-title">' + this.escapeHtml(task.title) + '</h4>' +
        (task.description ? '<p class="task-desc">' + this.escapeHtml(task.description) + '</p>' : '') +
      '</div>' +
      '<div class="card-footer">' + deadlineHtml + tagsHtml + '</div>';

    card.addEventListener('dragstart', (e) => {
      this.draggedTask = task.id;
      this.draggedFrom = colId;
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      document.querySelectorAll('.task-list').forEach((el) => el.classList.remove('drag-over'));
    });

    card.querySelector('.edit-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showTaskModal(task, colId);
    });
    card.querySelector('.delete-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.deleteTask(task.id, colId);
    });

    return card;
  },

  showTaskModal(task, colId) {
    const modal = document.getElementById('taskModal');
    const form = document.getElementById('taskForm');
    const title = document.getElementById('modalTitle');
    if (!modal || !form) return;

    const isEdit = !!task;
    title.textContent = isEdit ? '编辑任务' : '新建任务';

    document.getElementById('taskId').value = task ? task.id : '';
    document.getElementById('taskColId').value = task ? colId : 'todo';
    document.getElementById('taskTitle').value = task ? task.title : '';
    document.getElementById('taskDesc').value = task ? (task.description || '') : '';
    document.getElementById('taskPriority').value = task ? (task.priority || 'medium') : 'medium';
    document.getElementById('taskDeadline').value = task ? (task.deadline || '') : '';
    document.getElementById('taskTags').value = task ? ((task.tags || []).join(', ')) : '';

    modal.classList.add('show');
  },

  hideTaskModal() {
    document.getElementById('taskModal').classList.remove('show');
  },

  handleFormSubmit(data) {
    const taskId = data.id;
    const colId = data.columnId;
    const task = {
      id: taskId || Storage.generateId(),
      title: data.title,
      description: data.description || '',
      priority: data.priority || 'medium',
      deadline: data.deadline || '',
      tags: data.tags ? data.tags.split(',').map(function(t) { return t.trim(); }).filter(Boolean) : [],
      createdAt: taskId ? undefined : new Date().toISOString().split('T')[0],
    };

    if (taskId) {
      const col = this.data.columns.find(function(c) { return c.id === colId; });
      if (col) {
        const idx = col.tasks.findIndex(function(t) { return t.id === taskId; });
        if (idx >= 0) {
          task.createdAt = col.tasks[idx].createdAt;
          col.tasks[idx] = task;
        }
      }
    } else {
      const col = this.data.columns.find(function(c) { return c.id === colId; });
      if (col) col.tasks.push(task);
    }

    this.render();
    this.hideTaskModal();
  },

  deleteTask(taskId, colId) {
    if (!confirm('确定要删除这个任务吗？')) return;
    const col = this.data.columns.find(function(c) { return c.id === colId; });
    if (col) {
      col.tasks = col.tasks.filter(function(t) { return t.id !== taskId; });
      this.render();
    }
  },

  moveTask(taskId, fromColId, toColId) {
    const fromCol = this.data.columns.find(function(c) { return c.id === fromColId; });
    const toCol = this.data.columns.find(function(c) { return c.id === toColId; });
    if (!fromCol || !toCol) return;
    const idx = fromCol.tasks.findIndex(function(t) { return t.id === taskId; });
    if (idx === -1) return;
    const task = fromCol.tasks.splice(idx, 1)[0];
    toCol.tasks.push(task);
    this.render();
    if (typeof AI !== 'undefined') AI.analyze();
  },

  getDaysLeft(deadline) {
    if (!deadline) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(deadline);
    d.setHours(0, 0, 0, 0);
    return Math.ceil((d - today) / (1000 * 60 * 60 * 24));
  },

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  save() {
    Storage.save(this.data);
  },
};
