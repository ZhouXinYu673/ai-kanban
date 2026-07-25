/**
 * Data persistence layer using localStorage.
 * Manages tasks and board state.
 */
const Storage = {
  KEY: 'kanban-board-data',

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.defaults();
      const data = JSON.parse(raw);
      if (!data.columns) return this.defaults();
      return data;
    } catch {
      return this.defaults();
    }
  },

  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  defaults() {
    return {
      columns: [
        { id: 'todo', title: '待办事项', tasks: [] },
        { id: 'in-progress', title: '进行中', tasks: [] },
        { id: 'done', title: '已完成', tasks: [] },
      ],
    };
  },

  generateId() {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  },
};
