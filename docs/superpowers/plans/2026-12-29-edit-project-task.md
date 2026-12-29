# Plano: edição de projetos e tarefas em modal

## Objetivo

Permitir editar projetos e tarefas sem sair da tela atual, usando um pequeno ícone de lápis em cada cartão e um modal compartilhado.

## Decisões

- O mesmo elemento `<dialog>` será reutilizado para editar projeto ou tarefa.
- Projetos terão nome e descrição editáveis.
- Tarefas terão título, descrição e executores editáveis.
- Ao editar executores, nomes existentes preservam `id`, `userId` e `completed`; novos executores entram desmarcados.
- A conclusão será recalculada depois de qualquer edição de tarefa.
- Cancelar ou fechar o modal não altera o `localStorage`.

## Arquivos

- `src/project-model.js`: funções puras `updateProject` e `updateTask`.
- `src/app.js`: estado do modal, abertura pelos botões de lápis, salvamento e renderização.
- `index.html`: dialog de edição e botões de edição nos cartões.
- `styles.css`: aparência do dialog, campos e ações, incluindo modo escuro.
- `test/task-model.test.js`: testes de preservação de progresso, metadados e estrutura da interface.
- `README.md`: documentação da edição.

## Verificação

- Testes automatizados devem cobrir edição de projeto, edição de tarefa e presença do modal.
- Rodar `npm test` e `node --check` nos três módulos JavaScript.
- Servir a página localmente e confirmar que o modal abre na central de projetos e no detalhe de tarefas.
