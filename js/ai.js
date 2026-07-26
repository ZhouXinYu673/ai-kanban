/**
 * AI-powered analysis engine.
 * Generates insights based on task data rules.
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

    setTimeout(function() {
      AI.generateInsights();
      AI.isAnalyzing = false;
      AI.renderInsights();
    }, 800);
  },

  generateInsights() {
    this.insights = [];
    var columns = Board.data.columns;
    var allTasks = [];
    columns.forEach(function(col) {
      col.tasks.forEach(function(t) {
        allTasks.push({ task: t, column: col });
      });
    });

    // Overdue
    var overdue = allTasks.filter(function(item) {
      return item.task.deadline && Board.getDaysLeft(item.task.deadline) < 0;
    });
    if (overdue.length > 0) {
      this.insights.push({
        type: 'warning', title: '已超期任务',
        detail: overdue.length + ' 个任务已过截止日期，建议优先处理',
      });
    }

    // Urgent deadlines
    var urgent = allTasks.filter(function(item) {
      var d = Board.getDaysLeft(item.task.deadline);
      return d !== null && d >= 0 && d <= 2;
    });
    if (urgent.length > 0) {
      this.insights.push({
        type: 'info', title: '即将到期',
        detail: urgent.length + ' 个任务在 2 天内截止，建议集中处理',
      });
    }

    // High priority in todo
    var highTodo = allTasks.filter(function(item) {
      return item.column.id === 'todo' && item.task.priority === 'high';
    });
    if (highTodo.length > 0) {
      this.insights.push({
        type: 'suggestion', title: '高优先级待办',
        detail: highTodo.length + ' 个高优先级任务仍在待办列表，建议开始处理',
      });
    }

    // Completion rate
    var total = allTasks.length;
    var doneCol = columns.find(function(c) { return c.id === 'done'; });
    if (doneCol && total > 0) {
      var rate = Math.round((doneCol.tasks.length / total) * 100);
      this.insights.push({
        type: 'stats', title: '完成率',
        detail: '整体完成率 ' + rate + '%（' + doneCol.tasks.length + '/' + total + '）',
      });
    }

    if (this.insights.length === 0) {
      this.insights.push({
        type: 'success', title: '状态良好',
        detail: '所有任务状态正常，继续保持！',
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
        '<div class="ai-empty">暂无分析结果</div>' +
      '</div>';

    document.getElementById('aiRefreshBtn')?.addEventListener('click', function() { AI.analyze(); });
  },

  updatePanelState(state) {
    var content = document.getElementById('aiContent');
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
    var content = document.getElementById('aiContent');
    if (!content) return;
    if (this.insights.length === 0) {
      content.innerHTML = '<div class="ai-empty">暂无分析结果</div>';
      return;
    }
    var html = '<div class="ai-insights-list">';
    this.insights.forEach(function(insight) {
      html +=
        '<div class="ai-insight insight-' + insight.type + '">' +
          '<div class="insight-body">' +
            '<div class="insight-title">' + insight.title + '</div>' +
            '<div class="insight-detail">' + insight.detail + '</div>' +
          '</div>' +
        '</div>';
    });
    html += '</div>';
    content.innerHTML = html;
  },
};
