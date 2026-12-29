(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.OurKeepModel = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  function makeId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function normalizeExecutors(input) {
    const values = Array.isArray(input)
      ? input
      : String(input || '').split(/[\n,]+/);
    const seen = new Set();

    return values
      .map((value) => String(value || '').trim())
      .filter((value) => {
        const key = value.toLocaleLowerCase();
        if (!value || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  function isTaskComplete(task) {
    return Boolean(task && task.executors && task.executors.length > 0)
      && task.executors.every((executor) => executor.completed === true);
  }

  function createTask(input) {
    const title = String(input && input.title || '').trim();
    const description = String(input && input.description || '').trim();
    const names = normalizeExecutors(input && input.executors);

    if (!title) throw new Error('A tarefa precisa de um título.');
    if (!names.length) throw new Error('Adicione pelo menos um executor.');

    const task = {
      id: makeId('task'),
      title,
      description,
      executors: names.map((name) => ({
        id: makeId('executor'),
        name,
        userId: null,
        completed: false,
      })),
      completed: false,
      createdAt: new Date().toISOString(),
    };

    return task;
  }

  function toggleExecutor(task, executorId) {
    const executors = task.executors.map((executor) => (
      executor.id === executorId
        ? { ...executor, completed: !executor.completed }
        : executor
    ));

    return {
      ...task,
      executors,
      completed: isTaskComplete({ executors }),
    };
  }

  return {
    createTask,
    isTaskComplete,
    normalizeExecutors,
    toggleExecutor,
  };
}));
