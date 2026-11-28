# CLAUDE.md

Guia para assistentes de IA que trabalham neste repositório (Quebra Código).

**Leia primeiro `docs/PROMPT-COLABORADORES.md` (na raiz do repositório).** Ele descreve a arquitetura, as áreas
protegidas e como acrescentar funcionalidades sem alterar o que já existe. As regras dele valem aqui.

## Resumo

- Plataforma educacional de lógica de programação: trilha de lições narrativas, jogos de lógica e cursos de linguagens.
- **Back-end:** Java 21 + Spring Boot (porta 8150), JPA/Hibernate, PostgreSQL. Código em `src/main/java/br/com/user/`
  (`api/` controllers, `service/` regras, `model/` entidades, `repo/` repositórios, `security/` filtro de sessão, `game/` regras dos jogos).
- **Front React (Vite, porta 5173):** `frontend/src/pages/` (home, login, cadastro, senha) e `frontend/src/motor/`
  (motor da Lição 1, Phaser + React). `npm run build` escreve em `src/main/resources/static/`.
- **Estático (HTML/CSS/JS puro):** `src/main/resources/static/games/` (jogos e Lição 2) e `static/courses/` + `static/js/course.js` (cursos).

## Regra principal

Não altere, mova nem apague o que já existe, principalmente o **motor de lições** (`frontend/src/motor/`).
Funcionalidades novas entram como arquivos novos; quando um arquivo existente precisar de uma linha (registrar um item
numa lista), acrescente só essa entrada. Em caso de dúvida, pergunte antes.

## Comandos

```bash
mvn test                                         # testes do back-end (rodar em app/)
node --test src/test/js/legacy-front.test.mjs    # testes do JS estático (rodar em app/)
cd frontend && npm run dev                       # front em desenvolvimento (precisa do back-end na 8150)
cd frontend && npm run build                     # gera o front em src/main/resources/static/
mvn spring-boot:run                              # back-end
```

Todos os testes devem continuar passando antes de concluir qualquer tarefa.

## Pegadinhas

- O build do Vite **não** copia `frontend/public/`: ao mudar `public/css/home.css`, `login.css` ou `cadastro.css`,
  copie também para `src/main/resources/static/css/`.
- O Spring serve os arquivos de `target/classes/static`; depois de mudar algo em `static/` sem reiniciar, copie o arquivo para lá
  (ou rode `mvn process-resources`).
- Textos para o usuário em português do Brasil; nomes de funções e variáveis em português, como no restante do código.
