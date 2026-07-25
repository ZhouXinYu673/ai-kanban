/**
 * AI-powered analysis engine.
 * Simulates intelligent task analysis with realistic UI.
 */
const AI = {
  insights: [],
  isAnalyzing: false,

  init() {
    this.panel = document.getElementById('aiPanel');
    this.renderPanel();
    this.analyze();
  },

  analyze() {
    if (!Board.data) return;
    this.isAnalyzing = true;
    this.updatePanelState('analyzing');

    setTimeout(() => {
      this.generateInsights();
      this.isAnalyzing = false;
      this.renderInsights();
    }, 800);
  },

  generateInsights() {
    this.insights = [];
    const columns = Board.data.columns;

    // 1. Overdue tasks
    const allTasks = [];
    columns.forEach(function(col) {
      col.tasks.forEach(function(t) {
        allTasks.push({ task: t, column: col });
      });
    });

    // Overdue check
    const overdue = allTasks.filter(function(item) {
      return item.task.deadline && Board.getDaysLeft(item.task.deadline) < 0;
    });
    if (overdue.length > 0) {
      this.insights.push({
        type: 'warning',
        icon: 'alert-triangle',
        title: '已超期任务',
        detail: overdue.length + ' 个任务已过截止日期，建议优先处理',
        actions: ['查看超期任务'],
      });
    }

    // 2. Upcoming deadlines
    const urgent = allTasks.filter(function(item) {
      const d = Board.getDaysLeft(item.task.deadline);
      return d !== null && d >= 0 && d <= 2;
    });
    if (urgent.length > 0) {
      this.insights.push({
        type: 'info',
        icon: 'clock',
        title: '即将到期',
        detail: urgent.length + ' 个任务在 2 天内截止，建议集中处理',
        actions: ['查看紧急任务'],
      });
    }

    // 3. High priority tasks in todo
    const highTodo = allTasks.filter(function(item) {
      return item.column.id === 'todo' && item.task.priority === 'high';
    });
    if (highTodo.length > 0) {
      this.insights.push({
        type: 'suggestion',
        icon: 'arrow-up-circle',
        title: '高优先级待办',
        detail: highTodo.length + ' 个高优先级任务仍在待办列表，建议开始处理',
        actions: ['移至进行中'],
      });
    }

    // 4. Workload balance
    const colCounts = columns.map(function(c) {
      return { id: c.id, title: c.title, count: c.tasks.length };
    });
    const todoCol = colCounts.find(function(c) { return c.id === 'todo'; });
    const progCol = colCounts.find(function(c) { return c.id === 'in-progress'; });
    if (todoCol && progCol && todoCol.count > 0 && progCol.count === 0) {
      this.insights.push({
        type: 'suggestion',
        icon: 'bar-chart-2',
        title: '工作负载建议',
        detail: '待办有 ' + todoCol.count + ' 个任务但进行中为空，建议立即开始一项任务保持进度',
        actions: ['自动分配'],
      });
    }

    // 5. Completion rate
    const doneCol = columns.find(function(c) { return c.id === 'done'; });
    if (doneCol && allTasks.length > 0) {
      const rate = Math.round((doneCol.tasks.length / allTasks.length) * 100);
      this.insights.push({
        type: 'stats',
        icon: 'check-circle',
        title: '完成率',
        detail: '整体完成率 ' + rate + '%（' + doneCol.tasks.length + '/' + allTasks.length + '）',
        actions: [],
      });
    }

    // 6. Smart priority suggestion
    const noPriority = allTasks.filter(function(item) {
      return item.column.id !== 'done' && !item.task.priority;
    });
    if (noPriority.length > 0) {
      this.insights.push({
        type: 'suggestion',
        icon: 'zap',
        title: '优先级优化建议',
        detail: noPriority.length + ' 个任务未设置优先级，建议为每个任务设置优先级',
        actions: ['批量设置'],
      });
    }

    if (this.insights.length === 0) {
      this.insights.push({
        type: 'success',
        icon: 'thumbs-up',
        title: '状态良好',
        detail: '所有任务状态正常，继续保持！',
        actions: [],
      });
    }
  },

  renderPanel() {
    if (!this.panel) return;
    this.panel.innerHTML =
      '<div class="ai-panel-header">' +
        '<div class="ai-header-left">' +
          '<span class="ai-icon">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
            '<path d="M12 2a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4 4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"/>' +
            '<path d="M16 14H8a4 4 0 0 0-4 4v2h16v-2a4 4 0 0 0-4-4z"/>' +
            '</svg>' +
          '</span>' +
          '<h3>AI 智能分析</h3>' +
        '</div>' +
        '<button class="ai-refresh-btn" id="aiRefreshBtn" title="重新分析">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
          '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>' +
          '</svg>' +
        '</button>' +
      '</div>' +
      '<div class="ai-content" id="aiContent">' +
        '<div class="ai-empty">点击分析按钮开始智能分析</div>' +
      '</div>';

    document.getElementById('aiRefreshBtn')?.addEventListener('click', () => this.analyze());
  },

  updatePanelState(state) {
    const content = document.getElementById('aiContent');
    if (!content) return;
    if (state === 'analyzing') {
      content.innerHTML =
        '<div class="ai-analyzing">' +
          '<div class="ai-spinner"></div>' +
          '<p class="ai-thinking-text">AI 正在分析任务数据...</p>' +
          '<div class="ai-progress-bar"><div class="ai-progress-fill"></div></div>' +
        '</div>';
    }
  },

  renderInsights() {
    const content = document.getElementById('aiContent');
    if (!content) return;
    if (this.insights.length === 0) {
      content.innerHTML = '<div class="ai-empty">暂无分析结果</div>';
      return;
    }
    let html = '<div class="ai-insights-list">';
    this.insights.forEach(function(insight) {
      const typeClass = 'insight-' + insight.type;
      const actionsHtml = insight.actions.map(function(a) {
        return '<button class="insight-action-btn">' + a + '</button>';
      }).join('');
      html +=
        '<div class="ai-insight ' + typeClass + '">' +
          '<div class="insight-icon"></div>' +
          '<div class="insight-body">' +
            '<div class="insight-title">' + insight.title + '</div>' +
            '<div class="insight-detail">' + insight.detail + '</div>' +
            (actionsHtml ? '<div class="insight-actions">' + actionsHtml + '</div>' : '') +
          '</div>' +
        '</div>';
    });
    html += '</div>';
    content.innerHTML = html;
  },

  autoPrioritize() {
    const columns = Board.data.columns;
    columns.forEach(function(col) {
      if (col.id === 'done') return;
      col.tasks.sort(function(a, b) {
        const pOrder = { high: 0, medium: 1, low: 2 };
        const pa = pOrder[a.priority || 'medium'] || 1;
        const pb = pOrder[b.priority || 'medium'] || 1;
        if (pa !== pb) return pa - pb;
        if (a.deadline && b.deadline) {
          return Board.getDaysLeft(a.deadline) - Board.getDaysLeft(b.deadline);
        }
        if (a.deadline) return -1;
        if (b.deadline) return 1;
        return 0;
      });
    });
    Board.render();
  },
};
