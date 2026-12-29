# OurKeep

Aplicação web local para organizar projetos e tarefas executadas por uma ou mais pessoas. O princípio do OurKeep é simples: cada executor confirma a própria parte e uma tarefa só aparece como concluída quando todos confirmarem.

## Como abrir

Não há backend nem serviço externo neste primeiro estágio.

1. Tenha Node.js instalado para rodar os testes.
2. Na raiz do projeto, rode `npm test`.
3. Para usar a interface, sirva esta pasta com qualquer servidor estático local. Exemplo:

```bash
python -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.

Também é possível abrir o `index.html` diretamente em alguns navegadores, mas um servidor estático local é recomendado para manter o comportamento consistente.

## Publicação no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` publica automaticamente o conteúdo estático quando houver `push` na branch `main`. Também é possível iniciar a publicação manualmente em **Actions → Publicar OurKeep no GitHub Pages → Run workflow**.

Na primeira configuração do repositório, abra **Settings → Pages** e selecione **GitHub Actions** como fonte de build e deploy. O workflow usa as actions oficiais do GitHub Pages e não precisa de build ou dependências externas.

O projeto já está configurado como um repositório Git local, na branch `main`, sem remoto ou envio externo. Para publicar no futuro, será necessário adicionar um remoto GitHub, enviar a branch `main` e então executar o workflow pela aba **Actions**.

## Regras de funcionamento

- O espaço local é organizado em projetos independentes.
- Qualquer pessoa usando o espaço local pode criar um projeto e adicionar tarefas nele.
- Cada projeto possui nome, descrição opcional e sua própria lista de tarefas.
- A central `#app` mostra os projetos disponíveis; `#app/<id-do-projeto>` mostra somente as tarefas do projeto selecionado.
- O cartão inteiro do projeto abre seu detalhe por clique, Enter ou Espaço; não há botão separado de “Abrir projeto”.
- O estado vazio de tarefas não possui links de rota; a criação acontece pelo formulário do projeto aberto.
- Toda tarefa precisa de um título e de pelo menos um executor.
- Os executores podem ser informados separados por vírgula ou por linha.
- Nomes vazios são ignorados e nomes repetidos na mesma tarefa são agrupados sem diferenciar maiúsculas e minúsculas.
- Cada executor possui seu próprio checkbox e pode marcar ou desmarcar apenas a própria parte.
- Uma tarefa permanece “Em andamento” enquanto existir pelo menos um executor sem marcar sua parte.
- A tarefa só muda para “Concluída por todos” quando todos os executores estiverem marcados.
- Desmarcar qualquer executor reabre uma tarefa que estava concluída.
- Projetos e suas tarefas são salvos no `localStorage` do navegador, na chave `ourkeep.projects.v1`.
- Tarefas gravadas na versão anterior, na chave `ourkeep.tasks.v1`, são migradas automaticamente para um projeto chamado `Meu primeiro projeto`.
- A preferência visual é salva em `localStorage`, na chave `ourkeep.theme.v1`.
- Dados salvos inválidos são descartados para que a aplicação continue abrindo.
- Excluir uma tarefa remove apenas o registro local daquele navegador.
- Projetos e tarefas podem ser editados pelo ícone de lápis em seus cartões, usando um modal com ações de salvar e cancelar.
- Ao editar uma tarefa, executores que permanecem na lista conservam seu progresso; novos executores começam aguardando.
- Marcar ou desmarcar um executor atualiza a tarefa sem rolagem automática da página.

## Escopo atual

Incluído:

- Landing page pública em português.
- Central de projetos com criação, navegação e visualização isolada de tarefas.
- Área local de tarefas com criação, progresso, conclusão e exclusão dentro de cada projeto.
- Edição de projetos e tarefas em modal, sem sair da tela atual.
- CTA principal orienta a criação do primeiro projeto antes do cadastro de tarefas.
- O detalhe do projeto mantém espaçamento entre a linha divisória do cabeçalho e os painéis de criação/acompanhamento.
- Layout responsivo para desktop e celular.
- Modo claro e modo escuro com alternância persistida no navegador.
- Controles do cabeçalho usam altura e proporções compartilhadas para manter harmonia visual em desktop e mobile.
- Navegação entre landing page, central de projetos e detalhe de projeto via hash (`#inicio`, `#app` e `#app/<id-do-projeto>`).
- Modelo de projeto preparado para autenticação futura com `ownerId`, `members` e `userId` opcional em cada executor.
- Testes automatizados das regras de tarefa, projeto, migração local e rotas.

Fora do escopo por enquanto:

- Contas, login e permissões.
- Filtragem real por identidade: hoje todos os projetos locais são exibidos porque ainda não existe usuário autenticado.
- Sincronização entre pessoas ou dispositivos.
- Banco de dados, API, notificações, prazos, comentários e anexos.

## Estrutura

```text
index.html             landing page e espaço de tarefas
styles.css             identidade visual e layout responsivo
src/task-model.js      regras puras de tarefas e executores
src/project-model.js   regras puras de projetos e acesso futuro
src/app.js             navegação, DOM, migração e localStorage
test/task-model.test.js testes das regras centrais e da interface
docs/superpowers/plans/ plano da edição de projetos e tarefas
.github/workflows/     automação de publicação no GitHub Pages
```

## Atualização desta documentação

Este README é parte do projeto. Toda implementação aceita deve atualizar aqui as regras, o escopo ou a estrutura afetada, para que a documentação continue refletindo o comportamento real da aplicação.
