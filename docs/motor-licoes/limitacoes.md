# Limitações conhecidas do motor de lições

Estado em 2026-10-24 (Fase 03.2). Nada aqui foi resolvido com mudança de banco ou infraestrutura.

## Percurso na sessão do servidor

- A cena atual do aluno fica na `HttpSession` (`PercursosNaSessao`, atributo `qc.percurso.licao.<id>`), no
  servidor: o cliente não consegue alterá-la.
- **Ela se perde** quando a sessão expira (timeout padrão do Tomcat: 30 min sem requisições; não configurado no
  projeto), no logout, quando o servidor reinicia ou quando outra instância atende sem sessão compartilhada.
  Um novo login do **mesmo** aluno mantém o percurso (o id da sessão é trocado sem descartar atributos);
  o login de **outro** usuário no mesmo navegador não o herda, porque o percurso guarda o `usuarioId` e o
  servidor descarta percurso de outro usuário (Fase 03.2).
- Efeito da perda: o aluno refaz o percurso desde o `inicio`. A falha é segura: nunca permite concluir sem
  percurso, e o XP de lições já concluídas fica no banco.
- Abas diferentes do mesmo navegador compartilham o percurso; dispositivos diferentes não.

## Sem persistência individual de cena no banco

- `progresso` guarda só status, percentual (0 ou 100 nas interativas), pontuação e último acesso.
- Não há histórico de tentativas nem registro de quais cenas foram vistas. Por isso não existe limite de
  tentativas por exercício (múltipla escolha pode ser chutada; o XP continua sendo concedido uma vez só).
- Proposta de estrutura mínima (não executada): `docs/propostas/fase03-esquema-motor-licoes.sql`
  (`progresso.cena_atual`, `progresso.roteiro_impressao` e a tabela opcional `respostas_licao`).

## Dependências de cookies e sessão

| Configuração | Situação | Observação |
|---|---|---|
| `server.servlet.session.cookie.http-only=true` | aplicada | JavaScript não lê o `JSESSIONID`. |
| `server.servlet.session.cookie.same-site=lax` | aplicada | Funciona porque páginas e API estão na mesma origem (Spring serve o estático; o Vite em dev faz proxy de `/api` e `/auth`). Um frontend em **outro site** não receberia o cookie em `fetch`. |
| `secure` | **pendente** | Depende de confirmar HTTPS na VPS (nginx). Recomendado: `SERVER_SERVLET_SESSION_COOKIE_SECURE=true` com `server.forward-headers-strategy=native`. |
| Timeout da sessão | padrão (30 min) | Lições longas com o aluno parado expiram o percurso; avaliar `server.servlet.session.timeout`. |
| CORS | aceita qualquer origem com credenciais (padrão mantido) | Não é necessário para o motor (mesma origem). Restringir com `APP_CORS_ALLOWED_ORIGIN_PATTERNS`. |
| Bundle React | **desatualizado** | `frontend/src/lib/api.js` e `HomePage.jsx` mudaram (logout, erros com `status`/`data`), mas o Docker não roda `npm run build`; é preciso `npm ci && npm run build` em `app/frontend` e versionar `static/`. |

## Lacunas do contrato v1 (documentadas, não alteradas)

Mudanças de esquema do roteiro entram como `versao: 2`, sem quebrar a v1.

- **Personagem:** só o identificador (`"robo"`). Nome de exibição e imagem não vêm do servidor; a interface
  precisaria de um catálogo local ou de um bloco `personagens` na v2.
- **Tempo de cena `AUTO`:** não há duração no roteiro; a interface decide. O servidor não impõe tempo mínimo,
  então um script pode percorrer o roteiro rapidamente (ordem e acertos continuam garantidos).
- **Formato de `dados`:** texto JSON livre por exercício; não há esquema de alternativas para `MULTIPLE_CHOICE`.
  A correção compara a `resposta` com `respostaEsperada` (sem diferenciar maiúsculas em múltipla escolha e
  verdadeiro/falso). É preciso combinar um formato (ex.: `{"alternativas":[{"id":"A","texto":"..."}]}`, com a
  `resposta` sendo o `id`) antes da Fase 04.
- **`INTERACTION`:** não descreve o tipo de ação (toque, arrastar); só `texto`.
- **`ref` relativo:** aceito sem `/` inicial, mas o significado depende da URL da tela; usar caminhos absolutos.
- **`CODE` em cursos JS/TS:** exige `saida`, obtida executando código no navegador. Para pseudocódigo, preferir
  `MULTIPLE_CHOICE`, `TRUE_FALSE`, `PUZZLE` ou `CODE` em curso que não seja JS/TS (compara o código).

## Antes de publicar em produção

1. Confirmar no Supabase a constraint única de `progresso` e duplicatas; aplicar a proposta revisada.
2. Cookie `Secure` e restrição de CORS (dependem do domínio/HTTPS reais).
3. Gerar e versionar o bundle React.
4. Decidir o bônus de conclusão (`app.licoes.xp-bonus-conclusao`, hoje 0) e o futuro dos prêmios dos jogos legados.
5. Definir o formato de `dados` dos exercícios e a apresentação de personagens.
6. Trocar as credenciais expostas no repositório (Fases 01/02).
7. Avaliar persistência durável do percurso se sessões expiradas forem frequentes.
