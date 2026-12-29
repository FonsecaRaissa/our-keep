(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./task-model'));
  } else {
    root.OurKeepProjectModel = factory(root.OurKeepModel);
  }
}(typeof self !== 'undefined' ? self : this, function (taskModel) {
  function makeId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function createProject(input) {
    const name = String(input && input.name || '').trim();
    const description = String(input && input.description || '').trim();

    if (!name) throw new Error('O projeto precisa de um nome.');

    return {
      id: makeId('project'),
      name,
      description,
      ownerId: null,
      members: [],
      tasks: [],
      createdAt: new Date().toISOString(),
    };
  }

  function normalizeProject(project) {
    if (!isStoredProject(project)) return null;

    return {
      ...project,
      description: String(project.description || '').trim(),
      ownerId: typeof project.ownerId === 'string' ? project.ownerId : null,
      members: Array.isArray(project.members) ? project.members : [],
      tasks: project.tasks.map((task) => ({
        ...task,
        completed: taskModel.isTaskComplete(task),
      })),
    };
  }

  function isStoredProject(project) {
    return Boolean(project)
      && typeof project === 'object'
      && typeof project.id === 'string'
      && typeof project.name === 'string'
      && project.name.trim().length > 0
      && Array.isArray(project.tasks)
      && project.tasks.every((task) => (
        task
        && typeof task.id === 'string'
        && typeof task.title === 'string'
        && Array.isArray(task.executors)
        && task.executors.length > 0
        && task.executors.every((executor) => (
          executor
          && typeof executor.id === 'string'
          && typeof executor.name === 'string'
          && typeof executor.completed === 'boolean'
        ))
      ));
  }

  function addTaskToProject(project, task) {
    return { ...project, tasks: [task, ...project.tasks] };
  }

  function replaceTaskInProject(project, task) {
    return {
      ...project,
      tasks: project.tasks.map((item) => item.id === task.id ? task : item),
    };
  }

  function removeTaskFromProject(project, taskId) {
    return {
      ...project,
      tasks: project.tasks.filter((task) => task.id !== taskId),
    };
  }

  function updateProject(project, input) {
    const name = String(input && input.name || '').trim();
    const description = String(input && input.description || '').trim();

    if (!name) throw new Error('O projeto precisa de um nome.');

    return { ...project, name, description };
  }

  function updateTask(task, input) {
    const title = String(input && input.title || '').trim();
    const description = String(input && input.description || '').trim();
    const names = taskModel.normalizeExecutors(input && input.executors);

    if (!title) throw new Error('A tarefa precisa de um título.');
    if (!names.length) throw new Error('Adicione pelo menos um executor.');

    const existingExecutors = new Map(
      task.executors.map((executor) => [executor.name.trim().toLocaleLowerCase(), executor]),
    );
    const executors = names.map((name) => {
      const existing = existingExecutors.get(name.toLocaleLowerCase());
      return existing
        ? { ...existing, name }
        : { id: makeId('executor'), name, userId: null, completed: false };
    });

    return {
      ...task,
      title,
      description,
      executors,
      completed: taskModel.isTaskComplete({ executors }),
    };
  }

  function canViewProject(project, user) {
    if (!user || !user.id) return true;
    if (project.ownerId === user.id) return true;
    if ((project.members || []).some((member) => (
      member && (member.userId === user.id || member.id === user.id)
        && ['owner', 'admin'].includes(member.role)
    ))) return true;
    return (project.tasks || []).some((task) => (
      task.executors || []
    ).some((executor) => executor.userId === user.id || executor.assigneeId === user.id));
  }

  return {
    addTaskToProject,
    canViewProject,
    createProject,
    isStoredProject,
    normalizeProject,
    removeTaskFromProject,
    replaceTaskInProject,
    updateProject,
    updateTask,
  };
}));
