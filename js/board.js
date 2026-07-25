const Board = {
 data: null,
 draggedTask: null,
 draggedFrom: null,
  batchMode: false,
  selectedTasks: new Set(),

 init() {
    this.data = Storage.load();
    this.render();
   this.bindGlobalEvents();
    this.bindBatchEvents();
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

  // === Batch operations ===
  bindBatchEvents() {
    var self = this;
    var batchBtn = document.getElementById('batchModeBtn');
    var exitBtn = document.getElementById('batchExitBtn');
    var selectAll = document.getElementById('selectAllCheck');
    var delBtn = document.getElementById('batchDeleteBtn');
    var moveBtn = document.getElementById('batchMoveBtn');
    var moveSelect = document.getElementById('batchMoveSelect');

    if (batchBtn) batchBtn.addEventListener('click', function() { self.toggleBatchMode(); });
    if (exitBtn) exitBtn.addEventListener('click', function() { self.toggleBatchMode(); });
    if (selectAll) selectAll.addEventListener('change', function() { self.selectAll(this.checked); });
    if (delBtn) delBtn.addEventListener('click', function() { self.batchDelete(); });
    if (moveBtn) moveBtn.addEventListener('click', function() { self.batchMove(); });
  },

  toggleBatchMode() {
    this.batchMode = !this.batchMode;
    if (!this.batchMode) this.selectedTasks.clear();
    document.getElementById('batchToolbar').style.display = this.batchMode ? 'flex' : 'none';
    document.getElementById('batchModeBtn').textContent = this.batchMode ? '取消选择' : '批量操作';
    this.render();
    this.updateBatchUI();
  },

  toggleSelectTask(taskId) {
    if (this.selectedTasks.has(taskId)) {
      this.selectedTasks.delete(taskId);
    } else {
      this.selectedTasks.add(taskId);
    }
    this.updateBatchUI();
    // Update the checkbox visual
    var cb = document.querySelector('.task-checkbox[data-task-id="' + taskId + '"]');
    if (cb) cb.checked = this.selectedTasks.has(taskId);
  },

  selectAll(checked) {
    var self = this;
    this.selectedTasks.clear();
    if (checked) {
      this.data.columns.forEach(function(col) {
        col.tasks.forEach(function(t) { self.selectedTasks.add(t.id); });
      });
    }
    this.updateBatchUI();
    // Refresh checkboxes
    document.querySelectorAll('.task-checkbox').forEach(function(cb) {
      cb.checked = self.selectedTasks.has(cb.dataset.taskId);
    });
  },

  updateBatchUI() {
    var count = this.selectedTasks.size;
    var countEl = document.getElementById('batchCount');
    var delBtn = document.getElementById('batchDeleteBtn');
    var moveBtn = document.getElementById('batchMoveBtn');
    var selectAll = document.getElementById('selectAllCheck');
    if (countEl) countEl.textContent = '已选 ' + count + ' 个';
    if (delBtn) delBtn.disabled = count === 0;
    if (moveBtn) moveBtn.disabled = count === 0;
    if (selectAll) {
      var total = 0;
      this.data.columns.forEach(function(c) { total += c.tasks.length; });
      selectAll.checked = count > 0 && count === total;
      selectAll.indeterminate = count > 0 && count < total;
    }
  },

  batchDelete() {
    var count = this.selectedTasks.size;
    if (count === 0) return;
    if (!confirm('确定要删除选中的 ' + count + ' 个任务吗？')) return;
    var self = this;
    this.data.columns.forEach(function(col) {
      col.tasks = col.tasks.filter(function(t) { return !self.selectedTasks.has(t.id); });
    });
    this.selectedTasks.clear();
    this.render();
    this.updateBatchUI();
    if (typeof AI !== 'undefined') AI.analyze();
  },

  batchMove() {
    var select = document.getElementById('batchMoveSelect');
    var toColId = select ? select.value : '';
    if (!toColId || this.selectedTasks.size === 0) return;
    var self = this;
    var tasksToMove = [];
    this.data.columns.forEach(function(col) {
      col.tasks = col.tasks.filter(function(t) {
        if (self.selectedTasks.has(t.id)) {
          tasksToMove.push(t);
          return false;
        }
        return true;
      });
    });
    var target = this.data.columns.find(function(c) { return c.id === toColId; });
    if (target) {
      target.tasks = target.tasks.concat(tasksToMove);
    }
    this.selectedTasks.clear();
    select.value = '';
    this.render();
    this.updateBatchUI();
    if (typeof AI !== 'undefined') AI.analyze();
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
      (this.batchMode ? '<label class="col-select-label" title="全选本列"><input type="checkbox" class="col-select-all" data-col-id="' + col.id + '"></label>' : '') +
     '<h3 class="column-title">' + this.escapeHtml(col.title) + '</h3>' +
     '<span class="task-count">' + taskCount + '</span></div>';

    // Column-level select-all checkbox (re-bind after innerHTML)
    var colCheck = header.querySelector('.col-select-all');
    if (colCheck) {
      var self = this;
      colCheck.addEventListener('change', function() {
        var checked = this.checked;
        var colId = this.dataset.colId;
        var col = self.data.columns.find(function(c) { return c.id === colId; });
        if (!col) return;
        col.tasks.forEach(function(t) {
          if (checked) {
            self.selectedTasks.add(t.id);
          } else {
            self.selectedTasks.delete(t.id);
          }
        });
        self.updateBatchUI();
        // Refresh all card checkboxes in this column
        var colEl = document.querySelector('.kanban-column[data-column-id="' + colId + '"]');
        if (colEl) {
          colEl.querySelectorAll('.task-checkbox').forEach(function(cb) {
            cb.checked = self.selectedTasks.has(cb.dataset.taskId);
          });
        }
      });
    }


    const taskList = document.createElement('div');
    taskList.className = 'task-list';
    taskList.dataset.columnId = col.id;

    col.tasks.forEach((task) => {
      const card = this.createTaskCard(task, col.id);
      taskList.appendChild(card);
    });

    // Drop zone events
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
     const taskId = e.dataTransfer.getData('text/plain');
     const fromColId = this.draggedFrom;
     const toColId = col.id;
      if (!taskId || !fromColId || !toColId) { this.draggedFrom = null; return; }

      // Find insertion index based on mouse position
      const cards = taskList.querySelectorAll('.task-card');
      let insertIdx = cards.length;
      cards.forEach(function(card) {
        var rect = card.getBoundingClientRect();
        if (e.clientY > rect.top + rect.height / 2) return;
        // cardIndex is the index of this card in the current (pre-reorder) DOM
        var cardIdx = Array.from(card.parentNode.children).indexOf(card);
        if (e.clientY < rect.top + rect.height / 2) {
          insertIdx = cardIdx;
        }
      });
      // If dropped below all cards, insert at end
      if (insertIdx === undefined) insertIdx = cards.length;

      this.moveTask(taskId, fromColId, toColId, insertIdx);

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
        this.escapeHtml(deadlineStr) + daysText + '</span>';
    }

   card.innerHTML =
     '<div class="card-header">' +
        (this.batchMode ? '<label class="batch-checkbox-label"><input type="checkbox" class="task-checkbox" data-task-id="' + task.id + '" ' + (this.selectedTasks.has(task.id) ? 'checked' : '') + '></label>' : '') +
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

   // Drag start - must setData for browser to allow drop
    // Batch checkbox click - prevent drag, toggle selection
    card.querySelector('.task-checkbox')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleSelectTask(task.id);
    });
    card.querySelector('.batch-checkbox-label')?.addEventListener('mousedown', (e) => {
      e.stopPropagation();
    });

    card.addEventListener('dragstart', (e) => {
      this.draggedTask = task.id;
      this.draggedFrom = colId;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', task.id);
      card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      document.querySelectorAll('.task-list').forEach((el) => el.classList.remove('drag-over'));
    });

    // Edit and delete buttons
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
    const title = document.getElementById('modalTitle');
    if (!modal) return;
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

  moveTask(taskId, fromColId, toColId, insertIndex) {
   const fromCol = this.data.columns.find(function(c) { return c.id === fromColId; });
   const toCol = this.data.columns.find(function(c) { return c.id === toColId; });
   if (!fromCol || !toCol) return;
   const idx = fromCol.tasks.findIndex(function(t) { return t.id === taskId; });
   if (idx === -1) return;
   const task = fromCol.tasks.splice(idx, 1)[0];
    // If same column and moving forward, adjust index since we removed the item
    var targetIdx = insertIndex;
    if (fromColId === toColId && idx < targetIdx) {
      targetIdx = Math.max(0, targetIdx - 1);
    }
    targetIdx = Math.min(targetIdx, toCol.tasks.length);
    toCol.tasks.splice(targetIdx, 0, task);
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
