# HiMovie — Gestor de Filmes

O **HiMovie** é uma aplicação web de gerenciamento de catálogo de filmes (CRUD) desenvolvida em **HTML, CSS e JavaScript**, que permite adicionar, visualizar, filtrar, editar e remover títulos de forma prática e intuitiva.

**Acesse o projeto online:** <https://himovie-one.vercel.app/>

## Como acessar (Login)

> **Importante:** Para entrar no sistema e acessar o painel de gerenciamento de filmes, basta clicar no botão **"Login with Google"** na tela inicial de login.

## Funcionalidades

* **Tela de Login:** Acesso rápido ao painel através da opção **"Login with Google"**.
* **Listagem e Navegação:** Tabela completa de filmes exibindo capa, título, ID, data de adição, gênero, ano de lançamento, duração, status (`Publicado` ou `Rascunho`) e ações rápidas.
* **Busca, Filtros e Ordenação:** Pesquisa por título do filme, filtragem por critérios ativos, ordenação alfabética (`A-Z`) e controle de paginação.
* **Adicionar e Editar Filmes:** Modais dedicados com validação de campos obrigatórios, edição de capa, limite de ano de lançamento, formato de duração (`HH:MIN`), contador de caracteres para a sinopse (até 1000 caracteres) e seleção de status.
* **Exclusão Segura:** Modal de confirmação que exibe o resumo do filme, alerta sobre a ação irreversível e exige que o usuário digite `"EXCLUIR"` para habilitar o botão **Deletar**.
* **Notificações (Toasts):** Feedback visual imediato ao adicionar, editar ou excluir um filme.
* **Tratamento de Estados:** Interfaces preparadas para diferentes cenários, incluindo estado ideal, lista vazia (*Nenhum filme encontrado*) e estado crítico de conectividade (*Algo deu errado*).

## Tecnologias Utilizadas

* **HTML5** — Estruturação semântica das telas e modais.
* **CSS3** — Estilização responsiva, layout de tabela, modais e notificações.
* **JavaScript (Vanilla)** — Lógica do CRUD, validações de formulário, filtros, paginação e interatividade.
* **Vercel** — Hospedagem e deploy contínuo da aplicação.

## Como executar localmente

1. Clone este repositório:

   ```bash
   git clone <url-do-seu-repositorio>
   ```

2. Acesse a pasta do projeto:

   ```bash
   cd himovie
   ```

3. Abra o arquivo `index.html` diretamente no navegador (ou utilize uma extensão como o **Live Server** no VS Code).
4. Na tela inicial, clique em **"Login with Google"** para explorar o gestor de filmes.

## Deploy

O projeto está hospedado na Vercel e pode ser testado diretamente pelo link:

[**https://himovie-one.vercel.app/**](https://himovie-one.vercel.app/)
