const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  createTask,
  isTaskComplete,
  normalizeExecutors,
  toggleExecutor,
} = require('../src/task-model');
const {
  createProject,
  addTaskToProject,
  canViewProject,
  updateProject,
  updateTask,
} = require('../src/project-model');
const {
  getNextTheme,
  parseStoredTasks,
  parseStoredProjects,
  getProjectRoute,
} = require('../src/app');

test('cria uma tarefa com executores ainda não concluídos', () => {
  const task = createTask({
    title: 'Conferir o estoque',
    description: 'Validar os itens da sala 2.',
    executors: ['Ana', 'Bruno'],
  });

  assert.equal(task.title, 'Conferir o estoque');
  assert.equal(task.description, 'Validar os itens da sala 2.');
  assert.equal(task.executors.length, 2);
  assert.equal(task.executors.every((executor) => executor.completed === false), true);
  assert.equal(task.completed, false);
});

test('rejeita tarefa sem título ou sem executor', () => {
  assert.throws(
    () => createTask({ title: '   ', executors: ['Ana'] }),
    /título/i,
  );
  assert.throws(
    () => createTask({ title: 'Conferir', executors: [] }),
    /executor/i,
  );
});

test('normaliza espaços, linhas vazias e nomes duplicados sem diferenciar maiúsculas', () => {
  assert.deepEqual(
    normalizeExecutors(' Ana\n Bruno, ana, , Bruno '),
    ['Ana', 'Bruno'],
  );
});

test('tarefa permanece em andamento enquanto faltar um executor', () => {
  const task = createTask({ title: 'Revisar documento', executors: ['Ana', 'Bruno'] });
  const partiallyDone = toggleExecutor(task, task.executors[0].id);

  assert.equal(partiallyDone.completed, false);
  assert.equal(isTaskComplete(partiallyDone), false);
});

test('tarefa só fica completa quando todos os executores marcam sua parte', () => {
  const task = createTask({ title: 'Publicar relatório', executors: ['Ana', 'Bruno'] });
  const firstDone = toggleExecutor(task, task.executors[0].id);
  const allDone = toggleExecutor(firstDone, firstDone.executors[1].id);

  assert.equal(allDone.completed, true);
  assert.equal(isTaskComplete(allDone), true);
});

test('desmarcar um executor reabre uma tarefa completa', () => {
  const task = createTask({ title: 'Fechar caixa', executors: ['Ana'] });
  const done = toggleExecutor(task, task.executors[0].id);
  const reopened = toggleExecutor(done, done.executors[0].id);

  assert.equal(done.completed, true);
  assert.equal(reopened.completed, false);
  assert.equal(reopened.executors[0].completed, false);
});

test('dados persistidos inválidos são tratados como uma lista vazia', () => {
  assert.deepEqual(parseStoredTasks('{ não é json }'), []);
  assert.deepEqual(parseStoredTasks(JSON.stringify({ task: 'inválida' })), []);
});

test('link interno da landing preserva a âncora de como funciona', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const anchor = html.match(/<a href="#como-funciona"[^>]*>/)?.[0] || '';

  assert.match(anchor, /href="#como-funciona"/);
  assert.doesNotMatch(anchor, /data-route=/);
});

test('CTA principal respeita o fluxo projeto antes da tarefa', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const cta = html.match(/<a class="button button--primary"[^>]*>.*?<\/a>/s)?.[0] || '';

  assert.match(cta, /Criar meu primeiro projeto/);
});

test('estado vazio de tarefas não possui link que altera a rota', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

  assert.doesNotMatch(html, /href="#task-title"/);
});

test('workspace do projeto mantém distância da linha divisória superior', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  assert.match(css, /\.project-detail \.workspace[^}]*padding-top:\s*24px/s);
});

test('alternância de tema troca entre claro e escuro', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
  assert.equal(getNextTheme('qualquer outro valor'), 'dark');
});

test('controles do cabeçalho compartilham a mesma altura visual', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  assert.match(css, /--control-height:\s*40px/);
  assert.match(css, /\.button--small[^}]*min-height:\s*var\(--control-height\)/s);
  assert.match(css, /\.theme-toggle[^}]*min-height:\s*var\(--control-height\)/s);
});

test('cria um projeto independente com metadados para autenticação futura', () => {
  const project = createProject({
    name: 'Mudança de escritório',
    description: 'Organizar as etapas da mudança.',
  });

  assert.equal(project.name, 'Mudança de escritório');
  assert.equal(project.description, 'Organizar as etapas da mudança.');
  assert.equal(project.ownerId, null);
  assert.deepEqual(project.members, []);
  assert.deepEqual(project.tasks, []);
});

test('rejeita projeto sem nome', () => {
  assert.throws(() => createProject({ name: '   ' }), /nome/i);
});

test('adiciona tarefa somente ao projeto selecionado', () => {
  const first = createProject({ name: 'Primeiro projeto' });
  const second = createProject({ name: 'Segundo projeto' });
  const task = createTask({ title: 'Tarefa isolada', executors: ['Ana'] });

  const updated = addTaskToProject(first, task);

  assert.equal(updated.tasks.length, 1);
  assert.equal(second.tasks.length, 0);
  assert.equal(updated.tasks[0].id, task.id);
});

test('acesso futuro aceita dono, administrador e executor atribuído', () => {
  const project = {
    ...createProject({ name: 'Projeto compartilhado' }),
    ownerId: 'owner-1',
    members: [{ userId: 'admin-1', role: 'admin' }],
    tasks: [{
      ...createTask({ title: 'Executar etapa', executors: ['Convidada'] }),
      executors: [{ userId: 'guest-1', id: 'executor-1', name: 'Convidada', completed: false }],
    }],
  };

  assert.equal(canViewProject(project, { id: 'owner-1' }), true);
  assert.equal(canViewProject(project, { id: 'admin-1' }), true);
  assert.equal(canViewProject(project, { id: 'guest-1' }), true);
  assert.equal(canViewProject(project, { id: 'outsider-1' }), false);
  assert.equal(canViewProject(project, null), true);
});

test('migra tarefas antigas para o primeiro projeto local', () => {
  const task = createTask({ title: 'Tarefa antiga', executors: ['Ana'] });
  const projects = parseStoredProjects('', JSON.stringify([task]));

  assert.equal(projects.length, 1);
  assert.equal(projects[0].name, 'Meu primeiro projeto');
  assert.equal(projects[0].tasks[0].title, 'Tarefa antiga');
});

test('rota de projeto diferencia central de projetos e detalhe', () => {
  assert.deepEqual(getProjectRoute('#app'), { view: 'hub', projectId: null });
  assert.deepEqual(getProjectRoute('#app/project-42'), { view: 'project', projectId: 'project-42' });
  assert.deepEqual(getProjectRoute('#inicio'), { view: 'inicio', projectId: null });
});

test('edita projeto sem perder tarefas ou metadados de acesso', () => {
  const originalTask = createTask({ title: 'Tarefa preservada', executors: ['Ana'] });
  const project = {
    ...createProject({ name: 'Projeto original', description: 'Antes' }),
    ownerId: 'owner-1',
    members: [{ userId: 'admin-1', role: 'admin' }],
    tasks: [originalTask],
  };

  const updated = updateProject(project, {
    name: 'Projeto atualizado',
    description: 'Depois',
  });

  assert.equal(updated.name, 'Projeto atualizado');
  assert.equal(updated.description, 'Depois');
  assert.equal(updated.ownerId, 'owner-1');
  assert.deepEqual(updated.members, project.members);
  assert.deepEqual(updated.tasks, project.tasks);
});

test('edita tarefa preservando progresso dos executores existentes', () => {
  const original = createTask({ title: 'Tarefa original', description: 'Antes', executors: ['Ana', 'Bruno'] });
  const partiallyDone = toggleExecutor(original, original.executors[0].id);

  const updated = updateTask(partiallyDone, {
    title: 'Tarefa atualizada',
    description: 'Depois',
    executors: 'Ana, Bruno, Camila',
  });

  assert.equal(updated.title, 'Tarefa atualizada');
  assert.equal(updated.description, 'Depois');
  assert.deepEqual(updated.executors.map((executor) => executor.name), ['Ana', 'Bruno', 'Camila']);
  assert.equal(updated.executors[0].completed, true);
  assert.equal(updated.executors[2].completed, false);
  assert.equal(updated.completed, false);
});

test('interface oferece modal e ações de edição para projeto e tarefa', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');

  assert.match(html, /<dialog[^>]*id="edit-modal"/);
  assert.match(app, /data-edit-project/);
  assert.match(app, /data-edit-task/);
});

test('atualização de executor não força rolagem automática da página', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');

  assert.doesNotMatch(app, /window\.scrollTo\(/);
});

test('cartão de projeto é a ação de abertura e não exibe botão separado', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  assert.match(app, /data-open-project/);
  assert.doesNotMatch(app, /<a[^>]*>Abrir projeto/);
  assert.match(css, /\.project-card[^}]*cursor:\s*pointer/s);
});
