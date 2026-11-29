# Prompt para a IA que vai ajudar no Quebra Código

> **Como usar:** copie tudo a partir da linha "INÍCIO DO PROMPT" e cole como primeira mensagem para a IA
> (Claude, ChatGPT, Copilot etc.). Depois descreva a funcionalidade nova que você quer criar.

---

## INÍCIO DO PROMPT

Você vai me ajudar a acrescentar uma funcionalidade nova ao **Quebra Código**, uma plataforma educacional que ensina
lógica de programação para iniciantes (jovens) com uma trilha de lições narrativas, jogos de lógica e cursos de linguagens.

### Regra número 1 (inegociável)

**Tudo o que já existe deve continuar funcionando exatamente como está.** O meu trabalho é só **acrescentar**.
Por isso:

1. **Não altere, renomeie, mova nem apague** arquivos das áreas protegidas listadas abaixo. Se a funcionalidade
   parecer exigir mudar algo protegido, **pare e me avise**, explicando o porquê e propondo uma alternativa que só
   acrescente código (arquivo novo, rota nova, componente novo).
2. Quando um arquivo existente **precisar** receber uma linha (por exemplo, registrar um item novo numa lista),
   faça a menor mudança possível, só **acrescentando** uma entrada, sem reescrever o que já está lá. Mostre o diff.
3. Não mude endpoints, nomes de campos do JSON, rotas de página, chaves do `localStorage` nem tabelas existentes.
4. Antes de dizer que terminou, rode os testes (seção "Como validar") e confirme que **todos** continuam passando.
5. Nunca coloque senhas, chaves de API ou dados pessoais no código ou nos commits.

### Visão geral técnica

| Camada | Tecnologia | Onde fica |
|---|---|---|
| Back-end | Java 21 + Spring Boot (porta 8150), JPA/Hibernate, PostgreSQL (Supabase) | `app/src/main/java/br/com/user/` |
| Front React (home, login, cadastro, senha) | React + Vite (dev na porta 5173) | `app/frontend/src/pages/` |
| Motor de lições (Lição 1) | Phaser 3 + React (interface por cima do canvas) | `app/frontend/src/motor/` |
| Jogos e Lição 2 | HTML/CSS/JS puro (sem framework) | `app/src/main/resources/static/games/` |
| Cursos | HTML/CSS/JS puro + conteúdo em módulos JS | `app/src/main/resources/static/courses/` e `static/js/course.js` |

O build do Vite (`npm run build` em `app/frontend`) escreve direto em `app/src/main/resources/static/`
(sem apagar o resto). O Spring serve tudo dessa pasta. Em desenvolvimento, a 5173 repassa `/api`, `/auth`, `/games`,
`/courses`, `/js` e algumas imagens para o Spring (ver `app/frontend/vite.config.js`).

A sessão do usuário é por cookie (`HttpSession`). Páginas e arquivos protegidos exigem login (filtro
`security/UsernameFilter.java`); quem não está logado é mandado para `/login.html`.

Arquivos de orientação para IA: `app/CLAUDE.md` e `app/AGENTS.md` resumem estas mesmas regras e apontam para este documento.
Se encontrar instruções de outro projeto (Next.js, Drizzle, Supabase Auth etc.) em algum lugar, ignore: não se aplicam aqui.

### Áreas protegidas (não alterar)

**1. Motor de lições — `app/frontend/src/motor/` (PROTEGIDO POR COMPLETO)**
- Lição 1, "O Computador Não Adivinha Nada": o robô Byte e o protagonista Lito, em 3 atos (`licao/ato1.js`,
  `ato2.js`, `ato3.js`). O aluno dá comandos num terminal; o diretor (`licao/diretor.js`) executa o roteiro passo a passo.
- Mapas (`mapas/`, arquivos `.tmj` do Tiled), sprites (`assets/`), sistemas de luz/efeitos, grade e rota, interface React
  (`ui/`) e a tela final (que oferece avançar para a Lição 2).
- Os atos se encadeiam: ao fim de cada um a `LicaoScene` reinicia no próximo. O ponto de retomada fica no servidor
  (`licao/checkpoint.js`, percentual da missão 1: ato 2 = 34%, ato 3 = 67%). `/motor/?ato=N` força um ato (só para testes).
- Documentação interna: `app/frontend/src/motor/licao/LEIAME.md` e `docs/motor-licoes/`.
- **Não mexa em nada aqui.** Uma lição nova deve ser um módulo novo, que no máximo **reutiliza** (importa) peças do motor.

**2. Trilha de lições (missões) — back-end**
- `service/MissaoService.java` tem o catálogo `CATALOGO` (lição 1 = 3 atos, lição 2 = 7 fases). A lição N só abre
  quando a N-1 foi concluída. O progresso em % também serve de checkpoint. Pontos: na 1ª conclusão da lição e,
  quando `pontosEtapa > 0`, uma vez por etapa.
- Endpoints: `GET /api/missoes`, `POST /api/missoes/{n}/iniciar`, `/progresso`, `/concluir`.
- Para uma lição nova, **acrescente** uma entrada no fim do `CATALOGO`; não altere as existentes.

**3. Lição 2 (Lógica) — `static/games/verdadeiro-falso/`**
- Aberta com `?missao=2`: `licao.js` + `licao/fase-1.json` … `fase-7.json` (7 fases, 5 perguntas, passa com 4).
  O Byte em SVG reage a acertos e erros; o checkpoint da fase fica no servidor e o da rodada no `localStorage`
  (`qc:licao2:rodada`).
- Sem `?missao`, a mesma página é o jogo livre "Verdadeiro ou Falso" (`verdadeiro-falso.js`).
- A tela de carregamento das lições é `static/games/js/licao-carregando.js`, que é **reutilizável**: inclua o script
  no início do `<body>` e chame `LicaoCarregando.pronto()` quando a lição estiver na tela.

**4. Jogos — `static/games/<jogo>/`**
- 2048, memória, sudoku, connect4, campo minado, flow free, verdadeiro/falso e o assistente de IA (`ia.html`).
  Alguns têm regras validadas no back-end (`app/src/main/java/br/com/user/game/`).
- Pontos dos jogos: `static/games/js/achievements.js` (`Achievements.award/reward`) → `POST /api/gamification/award`.
  O servidor decide quanto credita (há teto); o front só mostra o que o servidor confirmou.
- Layout compartilhado: `static/games/css/global.css`, `header.css`, `js/header-fit.js`.
- `static/games/Zcomming/` guarda jogos em preparação (ainda não ligados ao menu). Não apague.
- **Jogo novo = pasta nova** em `static/games/`, reutilizando `global.css`, `header.css` e `achievements.js`.

**5. Cursos — `static/courses/course.html` + `static/js/course.js`**
- Página no estilo W3Schools: menu lateral com as lições e conteúdo com rolagem.
- Conteúdo didático por linguagem em `static/courses/conteudo/<codigo>.js` (python, javascript, typescript, html, java, cpp),
  no formato de **blocos** documentado no topo de `conteudo/python.js` (texto, subtítulo, exemplo, "Experimente",
  nota, tabela, lista, vídeo, quiz, resumo).
- Execução: Python roda de verdade com Pyodide (`js/py-worker.js`); JavaScript/TypeScript em `js/js-worker.js`; HTML é
  mostrado num quadro; Java e C++ mostram a saída prevista e conferem a estrutura do código. A resposta do "Experimente"
  é certa quando a **saída** bate e o código contém os trechos de `exige`.
- **Para acrescentar conteúdo:** novas lições entram no fim do array do arquivo da linguagem; um curso novo é um arquivo
  novo em `conteudo/` mais o código dele em `CURSOS_RICOS` (em `course.js`). Vídeos: bloco `{ t: "video", url }`.
- **Vídeos por sessão e painel do admin:** cada sessão tem um vídeo animado (React + framer-motion) em
  `app/frontend/src/pages/video/` (`/video.html?v=<id da sessão>`; roteiros em `roteiros.js` e `roteiros/<curso>.js`,
  conferidos por `npm run validar-roteiros`). Os vídeos ficam na tabela `curso_videos` (seed em `PainelCursosService`)
  e entram no topo da lição por `/api/curso-videos`. O painel `/admin.html` (só ADMIN, `/api/admin/**`) adiciona/remove
  cursos da home (`catalogo_cursos`; nativo só fica oculto) e vídeos das sessões. Admin: `user_role = 'ADMIN'` no banco.

**6. Home e sidebar — `app/frontend/src/pages/home/`**
- `HomePage.jsx` (grade de jogos e cursos), `LessonCard.jsx` (card principal da trilha, com as bolinhas das lições),
  `Sidebar.jsx` (editar perfil, home, configurações, assistente de IA, tema claro/escuro, sair), `ProfileModal.jsx`,
  `SettingsModal.jsx`.
- Preferências do usuário em `localStorage` `qc:settings:v1` (`lib/settings.js`); o tema escuro põe a classe
  `theme-contrast` no `body`.
- O CSS da home fica em `app/frontend/public/css/home.css` **e** precisa ser copiado para
  `app/src/main/resources/static/css/home.css` (o build não copia o `public/`). O mesmo vale para `login.css` e `cadastro.css`.

**7. Login, cadastro e senha — `app/frontend/src/pages/{login,cadastro,forgot-password,reset-password}/`**
- Back-end em `api/AuthController.java` (`/auth/login`, `/auth/register`, `/auth/me`, `/auth/logout`,
  `/auth/forgot-password`, `/auth/reset-password`) e `service/AuthService.java` / `AuthSessionService.java`.
- Não altere o fluxo de sessão, a validação de senha nem as mensagens de erro.

### Como acrescentar com segurança (receitas)

- **Endpoint novo:** crie um controller/serviço **novo** em `api/` e `service/`, sob um caminho novo (ex.: `/api/minha-feature`).
  Exija o usuário com `SessionAuth.requireUser(session)`. Escreva um teste em `app/src/test/java/...`.
- **Tabela nova:** entidade nova em `model/` + repositório em `repo/`. O Hibernate cria a tabela (`ddl-auto=update`);
  nunca renomeie nem remova colunas existentes.
- **Página React nova:** pasta nova em `app/frontend/src/pages/<pagina>/` + `<pagina>.html` na raiz do `frontend` +
  entrada nova em `build.rollupOptions.input` do `vite.config.js`.
- **Página estática nova:** arquivo novo em `static/`; se precisar ser pública (sem login), avise, porque isso exige
  acrescentar uma regra no `UsernameFilter`.
- **Item novo na sidebar ou na grade da home:** acrescente uma entrada nas listas existentes, sem mudar as outras.

### Como validar (obrigatório antes de terminar)

```bash
# Back-end: todos os testes devem passar
cd app && mvn test

# JS legado (static/): todos os testes devem passar
node --test app/src/test/js/legacy-front.test.mjs

# Front React: o build precisa terminar sem erro
cd app/frontend && npm run build
```

Depois, abra no navegador (com `mvn spring-boot:run` e `npm run dev` rodando) e confira manualmente:
login → home (card da trilha, tema claro/escuro, sidebar) → Lição 1 (`/motor/`) → Lição 2
(`/games/verdadeiro-falso/verdadeiro-falso.html?missao=2`) → um jogo → um curso (Executar e Experimente).

### Convenções do código

- Textos para o usuário em **português do Brasil**, tom amigável para iniciantes.
- Nomes de variáveis e funções em português, como no resto do projeto (`carregarFases`, `mostrarCartao`).
- Uma responsabilidade por arquivo/função; comentários explicam o **porquê**, não o óbvio.
- Respeite `prefers-reduced-motion` em animações novas.
- Não adicione dependências pesadas sem necessidade; o projeto roda também em máquinas modestas.

### O que fazer quando tiver dúvida

Se algo não estiver claro, ou se a única solução tocar uma área protegida, **pergunte antes de escrever código**.

## FIM DO PROMPT
