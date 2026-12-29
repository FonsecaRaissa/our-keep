(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./task-model'), require('./project-model'));
  } else {
    root.OurKeepApp = factory(root.OurKeepModel, root.OurKeepProjectModel);
  }
}(typeof self !== 'undefined' ? self : this, function (model, projectModel) {
  const PROJECTS_STORAGE_KEY = 'ourkeep.projects.v1';
  const LEGACY_TASKS_KEY = 'ourkeep.tasks.v1';
  const THEME_KEY = 'ourkeep.theme.v1';

  function getNextTheme(currentTheme) {
    return currentTheme === 'dark' ? 'light' : 'dark';
  }

  function isStoredTask(task) {
    return task
      && typeof task === 'object'
      && typeof task.id === 'string'
      && typeof task.title === 'string'
      && Array.isArray(task.executors)
      && task.executors.length > 0
      && task.executors.every((executor) => (
        executor
        && typeof executor.id === 'string'
        && typeof executor.name === 'string'
        && typeof executor.completed === 'boolean'
      ));
  }

  function parseStoredTasks(raw) {
    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(isStoredTask)
        .map((task) => ({
          ...task,
          executors: task.executors.map((executor) => ({ userId: null, ...executor })),
          completed: model.isTaskComplete(task),
        }));
    } catch (error) {
      return [];
    }
  }

  function parseStoredProjects(raw, legacyRaw) {
    let projects = [];

    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          projects = parsed.map(projectModel.normalizeProject).filter(Boolean);
        }
      } catch (error) {
        projects = [];
      }
    }

    if (projects.length > 0) return projects;

    const legacyTasks = parseStoredTasks(legacyRaw);
    if (!legacyTasks.length) return [];

    const migrated = projectModel.createProject({
      name: 'Meu primeiro projeto',
      description: 'Tarefas que já estavam salvas no seu espaço local.',
    });
    return [{ ...migrated, tasks: legacyTasks }];
  }

  function getProjectRoute(hash) {
    const value = String(hash || '');
    if (value === '#inicio' || !value) return { view: 'inicio', projectId: null };
    if (value === '#app') return { view: 'hub', projectId: null };
    if (value.startsWith('#app/')) {
      const projectId = decodeURIComponent(value.slice('#app/'.length));
      return projectId ? { view: 'project', projectId } : { view: 'hub', projectId: null };
    }
    return { view: 'inicio', projectId: null };
  }

  function initApp() {
    const elements = {
      views: [...document.querySelectorAll('[data-view]')],
      routeLinks: [...document.querySelectorAll('[data-route]')],
      projectForm: document.querySelector('#project-form'),
      projectFormError: document.querySelector('#project-form-error'),
      projectNameInput: document.querySelector('#project-name'),
      projectDescriptionInput: document.querySelector('#project-description'),
      projectList: document.querySelector('#project-list'),
      projectEmptyState: document.querySelector('#project-empty-state'),
      projectStats: document.querySelector('#project-stats'),
      projectHub: document.querySelector('#project-hub'),
      projectDetail: document.querySelector('#project-detail'),
      projectDetailTitle: document.querySelector('#project-detail-title'),
      projectDetailDescription: document.querySelector('#project-detail-description'),
      projectDetailCount: document.querySelector('#project-detail-count'),
      form: document.querySelector('#task-form'),
      formError: document.querySelector('#form-error'),
      titleInput: document.querySelector('#task-title'),
      descriptionInput: document.querySelector('#task-description'),
      executorsInput: document.querySelector('#task-executors'),
      list: document.querySelector('#task-list'),
      emptyState: document.querySelector('#empty-state'),
      stats: document.querySelector('#task-stats'),
      feedback: document.querySelector('#feedback'),
      themeToggle: document.querySelector('#theme-toggle'),
      editModal: document.querySelector('#edit-modal'),
      editForm: document.querySelector('#edit-form'),
      editModalKicker: document.querySelector('#edit-modal-kicker'),
      editModalTitle: document.querySelector('#edit-modal-title'),
      editNameLabel: document.querySelector('#edit-name-label'),
      editDescriptionLabel: document.querySelector('#edit-description-label'),
      editNameInput: document.querySelector('#edit-name'),
      editDescriptionInput: document.querySelector('#edit-description'),
      editExecutorsField: document.querySelector('#edit-executors-field'),
      editExecutorsInput: document.querySelector('#edit-executors'),
      editFormError: document.querySelector('#edit-form-error'),
      editModalClose: document.querySelector('#edit-modal-close'),
      editModalCancel: document.querySelector('#edit-modal-cancel'),
    };

    let projects = parseStoredProjects(
      window.localStorage.getItem(PROJECTS_STORAGE_KEY),
      window.localStorage.getItem(LEGACY_TASKS_KEY),
    );
    let currentTheme = window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    let editing = null;

    function updateThemeButton() {
      const isDark = currentTheme === 'dark';
      document.documentElement.dataset.theme = currentTheme;
      elements.themeToggle.setAttribute('aria-pressed', String(isDark));
      elements.themeToggle.setAttribute('aria-label', isDark ? 'Ativar modo claro' : 'Ativar modo escuro');
      elements.themeToggle.querySelector('.theme-toggle__icon').textContent = isDark ? '☀' : '☾';
      elements.themeToggle.querySelector('.theme-toggle__label').textContent = isDark ? 'Modo claro' : 'Modo escuro';
    }

    function saveProjects() {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    }

    function showFeedback(message, type) {
      elements.feedback.textContent = message;
      elements.feedback.className = `feedback feedback--${type || 'success'}`;
      window.clearTimeout(showFeedback.timeout);
      showFeedback.timeout = window.setTimeout(() => {
        elements.feedback.textContent = '';
        elements.feedback.className = 'feedback';
      }, 3200);
    }

    function escapeHtml(value) {
      return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
    }

    function closeEditModal() {
      if (typeof elements.editModal.close === 'function' && elements.editModal.open) {
        elements.editModal.close();
      } else {
        elements.editModal.removeAttribute('open');
      }
      editing = null;
    }

    function openEditModal(kind, item) {
      editing = { kind, id: item.id };
      elements.editFormError.textContent = '';
      elements.editModalKicker.textContent = kind === 'project' ? 'editar projeto' : 'editar tarefa';
      elements.editModalTitle.textContent = kind === 'project' ? 'Ajuste este projeto' : 'Ajuste esta tarefa';
      elements.editNameLabel.textContent = kind === 'project' ? 'Nome do projeto' : 'Título da tarefa';
      elements.editDescriptionLabel.innerHTML = kind === 'project'
        ? 'Qual é o objetivo? <span>opcional</span>'
        : 'Algum detalhe importante? <span>opcional</span>';
      elements.editNameInput.value = kind === 'project' ? item.name : item.title;
      elements.editDescriptionInput.value = item.description || '';
      elements.editExecutorsField.hidden = kind === 'project';
      elements.editExecutorsInput.value = kind === 'task'
        ? item.executors.map((executor) => executor.name).join('\n')
        : '';
      if (typeof elements.editModal.showModal === 'function') {
        elements.editModal.showModal();
      } else {
        elements.editModal.setAttribute('open', '');
      }
      elements.editNameInput.focus();
    }

    function getSelectedProject() {
      const route = getProjectRoute(window.location.hash);
      return projects.find((project) => project.id === route.projectId) || null;
    }

    function renderProjectStats() {
      const totalTasks = projects.reduce((sum, project) => sum + project.tasks.length, 0);
      const completedTasks = projects.reduce(
        (sum, project) => sum + project.tasks.filter((task) => task.completed).length,
        0,
      );
      elements.projectStats.innerHTML = `
        <div class="stat"><strong>${projects.length}</strong><span>projetos</span></div>
        <div class="stat"><strong>${totalTasks}</strong><span>tarefas no total</span></div>
        <div class="stat stat--complete"><strong>${completedTasks}</strong><span>concluídas</span></div>
      `;
    }

    function renderProjects() {
      renderProjectStats();
      elements.projectEmptyState.hidden = projects.length > 0;
      elements.projectList.innerHTML = projects.map((project) => {
        const completed = project.tasks.filter((task) => task.completed).length;
        const progress = project.tasks.length ? Math.round((completed / project.tasks.length) * 100) : 0;
        return `
          <article class="project-card" data-open-project="${escapeHtml(project.id)}" tabindex="0" role="link" aria-label="Abrir projeto ${escapeHtml(project.name)}">
            <div class="project-card__topline">
              <span class="project-card__kicker">projeto</span>
              <div class="project-card__actions"><button class="icon-button" type="button" data-edit-project="${escapeHtml(project.id)}" aria-label="Editar projeto ${escapeHtml(project.name)}">✎</button><span class="project-card__progress">${progress}% concluído</span></div>
            </div>
            <h3>${escapeHtml(project.name)}</h3>
            ${project.description ? `<p>${escapeHtml(project.description)}</p>` : '<p>Pronto para receber as primeiras tarefas.</p>'}
            <div class="project-card__meta"><span>${project.tasks.length} ${project.tasks.length === 1 ? 'tarefa' : 'tarefas'}</span><span>${completed} concluídas</span></div>
            <div class="progress-line"><span style="width: ${progress}%"></span></div>
            <div class="project-card__footer">
              <span class="project-card__members">Acesso local compartilhável</span>
            </div>
          </article>
        `;
      }).join('');
    }

    function renderStats(project) {
      const completed = project.tasks.filter((task) => task.completed).length;
      const inProgress = project.tasks.length - completed;
      elements.stats.innerHTML = `
        <div class="stat"><strong>${project.tasks.length}</strong><span>tarefas no total</span></div>
        <div class="stat"><strong>${inProgress}</strong><span>em andamento</span></div>
        <div class="stat stat--complete"><strong>${completed}</strong><span>concluídas</span></div>
      `;
    }

    function renderTasks(project) {
      renderStats(project);
      elements.emptyState.hidden = project.tasks.length > 0;
      elements.list.innerHTML = project.tasks.map((task) => {
        const completedCount = task.executors.filter((executor) => executor.completed).length;
        const progress = Math.round((completedCount / task.executors.length) * 100);
        const statusLabel = task.completed ? 'Concluída por todos' : 'Em andamento';
        const executorMarkup = task.executors.map((executor) => `
          <label class="executor-row ${executor.completed ? 'is-done' : ''}">
            <input type="checkbox" data-executor-id="${escapeHtml(executor.id)}" data-task-id="${escapeHtml(task.id)}" ${executor.completed ? 'checked' : ''}>
            <span class="executor-avatar">${escapeHtml(executor.name.charAt(0).toUpperCase())}</span>
            <span class="executor-name">${escapeHtml(executor.name)}</span>
            <span class="executor-state">${executor.completed ? 'Fez sua parte' : 'Aguardando'}</span>
          </label>
        `).join('');

        return `
          <article class="task-card ${task.completed ? 'task-card--complete' : ''}">
            <div class="task-card__topline">
              <span class="status-pill ${task.completed ? 'status-pill--complete' : 'status-pill--progress'}">
                <span class="status-dot"></span>${statusLabel}
              </span>
              <div class="task-card__actions"><button class="icon-button" type="button" data-edit-task="${escapeHtml(task.id)}" aria-label="Editar tarefa ${escapeHtml(task.title)}">✎</button><button class="icon-button" type="button" data-delete-task="${escapeHtml(task.id)}" aria-label="Excluir tarefa ${escapeHtml(task.title)}">×</button></div>
            </div>
            <h3>${escapeHtml(task.title)}</h3>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="progress-line"><span style="width: ${progress}%"></span></div>
            <div class="progress-meta"><span>${completedCount} de ${task.executors.length} executores</span><strong>${progress}%</strong></div>
            <div class="executor-list">${executorMarkup}</div>
          </article>
        `;
      }).join('');
    }

    function render() {
      const route = getProjectRoute(window.location.hash);
      if (route.view === 'project' && !getSelectedProject()) {
        window.location.hash = '#app';
        return;
      }

      const project = getSelectedProject();
      elements.views.forEach((view) => {
        const isActive = view.dataset.view === (route.view === 'inicio' ? 'inicio' : 'app');
        view.hidden = !isActive;
        view.classList.toggle('is-active', isActive);
      });
      elements.projectHub.hidden = route.view !== 'hub';
      elements.projectDetail.hidden = route.view !== 'project';

      if (route.view === 'hub') renderProjects();
      if (route.view === 'project' && project) {
        elements.projectDetailTitle.textContent = project.name;
        elements.projectDetailDescription.textContent = project.description || 'Organize aqui as tarefas e o progresso das pessoas envolvidas.';
        elements.projectDetailCount.textContent = `${project.tasks.length} ${project.tasks.length === 1 ? 'tarefa' : 'tarefas'}`;
        renderTasks(project);
      }
    }

    elements.projectForm.addEventListener('submit', (event) => {
      event.preventDefault();
      elements.projectFormError.textContent = '';
      try {
        const project = projectModel.createProject({
          name: elements.projectNameInput.value,
          description: elements.projectDescriptionInput.value,
        });
        projects = [project, ...projects];
        saveProjects();
        elements.projectForm.reset();
        window.location.hash = `#app/${encodeURIComponent(project.id)}`;
        showFeedback('Projeto criado. Agora adicione as tarefas dele.', 'success');
      } catch (error) {
        elements.projectFormError.textContent = error.message;
        showFeedback('Revise os campos do projeto.', 'error');
      }
    });

    elements.editForm.addEventListener('submit', (event) => {
      event.preventDefault();
      elements.editFormError.textContent = '';
      if (!editing) return;

      try {
        const editedKind = editing.kind;
        if (editing.kind === 'project') {
          projects = projects.map((project) => project.id === editing.id
            ? projectModel.updateProject(project, {
              name: elements.editNameInput.value,
              description: elements.editDescriptionInput.value,
            })
            : project);
        } else {
          projects = projects.map((project) => {
            if (project.id !== getProjectRoute(window.location.hash).projectId) return project;
            const task = project.tasks.find((item) => item.id === editing.id);
            return task
              ? projectModel.replaceTaskInProject(project, projectModel.updateTask(task, {
                title: elements.editNameInput.value,
                description: elements.editDescriptionInput.value,
                executors: elements.editExecutorsInput.value,
              }))
              : project;
          });
        }
        saveProjects();
        closeEditModal();
        render();
        showFeedback(editedKind === 'project' ? 'Projeto atualizado.' : 'Tarefa atualizada.', 'success');
      } catch (error) {
        elements.editFormError.textContent = error.message;
      }
    });

    elements.editModalClose.addEventListener('click', closeEditModal);
    elements.editModalCancel.addEventListener('click', closeEditModal);
    elements.editModal.addEventListener('click', (event) => {
      if (event.target === elements.editModal) closeEditModal();
    });

    elements.projectList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-edit-project]');
      if (button) {
        event.preventDefault();
        const project = projects.find((item) => item.id === button.dataset.editProject);
        if (project) openEditModal('project', project);
        return;
      }
      const card = event.target.closest('[data-open-project]');
      if (card) window.location.hash = `#app/${encodeURIComponent(card.dataset.openProject)}`;
    });

    elements.projectList.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.target.closest('.icon-button')) return;
      const card = event.target.closest('[data-open-project]');
      if (!card) return;
      event.preventDefault();
      window.location.hash = `#app/${encodeURIComponent(card.dataset.openProject)}`;
    });

    elements.form.addEventListener('submit', (event) => {
      event.preventDefault();
      elements.formError.textContent = '';
      const project = getSelectedProject();
      if (!project) return;
      try {
        const task = model.createTask({
          title: elements.titleInput.value,
          description: elements.descriptionInput.value,
          executors: elements.executorsInput.value,
        });
        projects = projects.map((item) => item.id === project.id
          ? projectModel.addTaskToProject(item, task)
          : item);
        saveProjects();
        render();
        elements.form.reset();
        showFeedback('Tarefa criada. Agora cada executor pode marcar sua parte.', 'success');
      } catch (error) {
        elements.formError.textContent = error.message;
        showFeedback('Revise os campos da tarefa.', 'error');
      }
    });

    elements.list.addEventListener('change', (event) => {
      const checkbox = event.target.closest('[data-executor-id]');
      if (!checkbox) return;
      const project = getSelectedProject();
      if (!project) return;
      const task = project.tasks.find((item) => item.id === checkbox.dataset.taskId);
      if (!task) return;
      const updatedTask = model.toggleExecutor(task, checkbox.dataset.executorId);
      projects = projects.map((item) => item.id === project.id
        ? projectModel.replaceTaskInProject(item, updatedTask)
        : item);
      saveProjects();
      render();
      showFeedback(updatedTask.completed ? 'Todos fizeram sua parte. Tarefa concluída!' : 'Progresso atualizado.', 'success');
    });

    elements.list.addEventListener('click', (event) => {
      const editButton = event.target.closest('[data-edit-task]');
      if (editButton) {
        const project = getSelectedProject();
        const task = project && project.tasks.find((item) => item.id === editButton.dataset.editTask);
        if (task) openEditModal('task', task);
        return;
      }
      const button = event.target.closest('[data-delete-task]');
      if (!button) return;
      const project = getSelectedProject();
      if (!project) return;
      projects = projects.map((item) => item.id === project.id
        ? projectModel.removeTaskFromProject(item, button.dataset.deleteTask)
        : item);
      saveProjects();
      render();
      showFeedback('Tarefa removida.', 'success');
    });

    elements.routeLinks.forEach((link) => link.addEventListener('click', () => {
      if (link.dataset.route) window.location.hash = link.dataset.route;
    }));
    elements.themeToggle.addEventListener('click', () => {
      currentTheme = getNextTheme(currentTheme);
      window.localStorage.setItem(THEME_KEY, currentTheme);
      updateThemeButton();
    });
    window.addEventListener('hashchange', render);

    updateThemeButton();
    render();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }

  return { getNextTheme, getProjectRoute, parseStoredProjects, parseStoredTasks };
}));
