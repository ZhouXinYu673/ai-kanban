/**
 * Main application entry point.
 */
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    // Initialize board
    Board.init();

    // Initialize AI
    AI.init();

    // Setup task form handler
    const form = document.getElementById('taskForm');
    if (form) {
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        const data = {
          id: document.getElementById('taskId').value,
          columnId: document.getElementById('taskColId').value,
          title: document.getElementById('taskTitle').value.trim(),
          description: document.getElementById('taskDesc').value.trim(),
          priority: document.getElementById('taskPriority').value,
          deadline: document.getElementById('taskDeadline').value,
          tags: document.getElementById('taskTags').value,
        };
        if (!data.title) {
          alert('请输入任务标题');
          return;
        }
        Board.handleFormSubmit(data);
      });
    }
  });
})();
