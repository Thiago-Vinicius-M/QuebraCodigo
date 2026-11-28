# Contratos da API do motor de lições

Estado em 2026-10-24 (Fase 03.2). Fonte da verdade: `LicaoInterativaController`, `LicaoInterativaService`,
`RoteiroService` e os DTOs em `br.com.user.web.dto`. Os nomes de campos abaixo são verificados por
`ContratoMotorTest`; se o teste falhar, este documento está desatualizado.

## Convenções

| Item | Regra |
|---|---|
| Base | Mesma origem do site (`/api/...`). Páginas e API são servidas pelo mesmo Spring; não há CORS envolvido. |
| Autenticação | Cookie de sessão `JSESSIONID` (HttpOnly, SameSite=Lax), criado no login (`/auth/login`, `/auth/register`, `/auth/username`). O id da sessão é trocado no login. |
| Requisição | `fetch` com `credentials: "same-origin"` (padrão do `fetch` e do `request()` de `frontend/src/lib/api.js`). Corpo JSON com `Content-Type: application/json`. Sem token CSRF. |
| Identidade | Sempre a da sessão. `usuarioId`, `status`, `pontuacao`, `xp`, `correto`, `exercicioId` etc. enviados no corpo são **ignorados** (campos desconhecidos não falham). |
| Erros | `{"error": "<mensagem>"}` em 400, 401, 403, 404, 405, 409, 415 e 500. Exceções: roteiro inválido (`{"error","erros"}`) e conclusão incompleta (422 com `ConclusaoDTO`). |
| Campos ausentes × null | `RespostaCenaDTO`, `Roteiro`, `Cena` e `Recurso` **omitem** campos nulos. Os demais DTOs enviam `null` explicitamente (ex.: `cenaAtual: null`). |
| `dados` | Texto contendo JSON (`"dados": "{\"alternativas\":[...]}"`): o cliente faz `JSON.parse`. Chaves de gabarito são removidas antes de enviar. |

## Endpoints do aluno (qualquer usuário autenticado)

Todos exigem sessão e dependem da **sessão HTTP** também para o percurso (cena atual), guardado por lição.
A lição precisa existir, estar num curso publicado (ADMIN pode pré-visualizar não publicado) e ter roteiro.

### `GET /api/licoes/{id}/interativa`

Carrega a lição. Não grava nada.

Resposta `200` — `LicaoInterativaDTO`:

```json
{
  "licaoId": 1, "cursoId": 3, "titulo": "Sequência",
  "roteiro": { "formato": "quebracodigo.roteiro", "versao": 1, "id": "logica-01", "inicio": "abertura", "cenas": [ ... ] },
  "exercicios": [
    { "id": 10, "licaoId": 1, "jogoId": null, "tipo": "MULTIPLE_CHOICE", "dificuldade": "EASY",
      "enunciado": "Qual comando vem primeiro?", "dados": "{\"alternativas\":[...]}", "pontos": 10 }
  ],
  "progresso": { "status": "NOT_STARTED", "percentual": 0, "concluida": false, "xpDaLicao": 0 },
  "cenaAtual": "abertura"
}
```

- `roteiro.cenas` vem **na ordem de execução** (validada e normalizada no servidor); ver [roteiro.md](roteiro.md).
- `exercicios`: só os usados por cenas `EXERCISE`, na ordem das cenas; sem `respostaEsperada`.
- `cenaAtual`: onde o percurso do aluno está **segundo o servidor**. `null` quando a lição já está concluída (modo revisão).
- `progresso.percentual` é 0 ou 100 nas lições interativas; a posição real é `cenaAtual`.

Erros: `401`; `404` `"lição não encontrada"` (inexistente ou curso não publicado), `"esta lição não é interativa"`
(conteúdo legado em HTML); `409` `"o roteiro desta lição está inválido"`; `400` `"parâmetro inválido"` (id não numérico).

### `POST /api/licoes/{id}/interativa/avanco`

Conclui a cena atual do tipo `NARRATION`, `DIALOGUE` ou `INTERACTION` (avanço automático ou após interação: o
servidor não distingue; o cliente chama quando o tempo acabar ou o aluno interagir).

Requisição — `AvancoReq`: `{"cenaId": "abertura"}` (obrigatório, até 64 caracteres).

Resposta `200` — `AvancoDTO`: `{"cenaAtual": "robo", "podeConcluir": false, "revisao": false}`

- `cenaAtual`: nova cena atual, definida pelo `proxima` do roteiro do servidor.
- `podeConcluir`: `true` quando a nova cena é o `END`.
- `revisao`: `true` se a lição já está concluída; nesse caso nada é gravado e `cenaAtual` é a `proxima` da cena
  informada (`null` se ela for o `END`).

Erros: `400` `"cena inexistente no roteiro"` ou validação (`cenaId` ausente); `409` `"esta não é a cena atual do percurso"`,
`"cena de exercício avança apenas com resposta correta"`, `"o percurso já chegou ao fim; solicite a conclusão"`,
`"o roteiro desta lição está inválido"`; `401`; `404`.

### `POST /api/licoes/{id}/interativa/respostas`

Corrige a resposta da cena `EXERCISE` atual. O exercício e a regra de correção vêm do roteiro e do curso no servidor.

Requisição — `RespostaCenaReq`: `{"cenaId": "desafio", "resposta": "B", "saida": "..."}`

- `cenaId` obrigatório; `resposta` obrigatória (até 10 000 caracteres; pode ser `""`).
- `saida` só para exercícios `CODE` em cursos `javascript`/`typescript` (saída obtida executando o código no
  navegador); obrigatória nesse caso (`400 "saída do programa obrigatória"`), ignorada nos demais.

Resposta `200` — `RespostaCenaDTO`:

| Situação | Corpo |
|---|---|
| Correta | `{"cenaId":"desafio","correto":true,"mensagem":"Resposta correta.","proximaCena":"fim"}` (+ `"saida"` em `CODE` quando há saída esperada) |
| Incorreta | `{"cenaId":"desafio","correto":false,"mensagem":"Resposta incorreta."}` — sem `proximaCena`; o percurso não muda |

Resposta incorreta é `200` (não é erro HTTP). Pode-se tentar de novo sem limite.
Em lição concluída (revisão) qualquer cena `EXERCISE` é corrigida, sem gravar estado.

Erros: `400` `"cena inexistente no roteiro"`, `"a cena não é um exercício"`, validação; `409` `"esta não é a cena atual do percurso"`;
`401`; `404`.

### `POST /api/licoes/{id}/interativa/conclusao`

Conclui a lição e concede o XP uma única vez.

Requisição — `ConclusaoReq`: `{}` basta. `respostas` é **opcional** (desde a Fase 03.2); se enviado
(`[{"cenaId","resposta","saida"}]`, até 200 itens), cada resposta é corrigida de novo e uma errada impede a conclusão.

Resposta — `ConclusaoDTO` (mesmos campos em `200` e `422`):

```json
{ "concluida": true, "jaConcluida": false, "xpConcedido": 25, "xpDaLicao": 25, "saldoXp": 75, "cenasPendentes": [] }
```

| Código | Quando | Campos relevantes |
|---|---|---|
| `200` | Percurso do servidor chegou ao `END` | `concluida: true`, `xpConcedido` = XP creditado agora |
| `200` | Já estava concluída (repetição, outra aba ou outro dispositivo) | `jaConcluida: true`, `xpConcedido: 0`, `xpDaLicao` = XP da primeira conclusão |
| `422` | Percurso não chegou ao `END` | `concluida: false`, `cenasPendentes` = cenas da atual até antes do `END` |
| `422` | Uma resposta reenviada está errada | `cenasPendentes` = cenas dessas respostas |

XP da lição = soma de `pontos` dos exercícios das cenas `EXERCISE` + `app.licoes.xp-bonus-conclusao` (padrão 0).
`saldoXp` = `Usuario.pontos` após a operação.

Erros: `400` `"cena inexistente no roteiro"`, `"a cena não é um exercício"`, `"resposta repetida para a cena …"`,
`"corpo da requisição inválido"`; `409` roteiro inválido; `401`; `404`.

## Endpoints administrativos (papel ADMIN)

### `GET /api/licoes/{id}/roteiro`

Resposta `200` — `RoteiroAdminDTO`: `{"licaoId":1,"interativa":true,"valido":true,"erros":[],"conteudo":"<json gravado>"}`.
Para lição legada: `interativa:false`, `valido:false`, `conteudo:null`.
Erros: `401`, `403` `"acesso restrito a administradores"`, `404` `"recurso não encontrado"`.

### `PUT /api/licoes/{id}/roteiro`

Corpo: o roteiro (JSON), `Content-Type: application/json` (outro tipo → `415`). Lido como texto para a validação
estrita (inclusive chaves duplicadas). Grava a versão normalizada.

Resposta `200`: o `Roteiro` normalizado. `400`: `{"error":"roteiro inválido","erros":["cena 'x': ..."]}`.
Erros: `401`, `403`, `404`.

`POST`/`PUT /api/licoes` também validam o roteiro quando `conteudo` traz o marcador `quebracodigo.roteiro`
(mesmo `400` com `erros`).

## Endpoints legados relacionados

| Endpoint | Comportamento para lições interativas |
|---|---|
| `GET /api/licoes`, `/api/licoes/{id}`, `/api/licoes/curso/{id}` | `LicaoDTO` com `interativa: true` e `conteudo: null` (o JSON nunca é entregue como HTML). Lição legada: `interativa: false` e o HTML em `conteudo`. |
| `POST /api/progresso/sync` | `409` `"lição interativa: use /api/licoes/{id}/interativa"`; recusa `pontuacao` e `COMPLETED` (`400`) em qualquer lição. |
| `PUT`/`DELETE /api/exercicios/{id}` (ADMIN) | `409` se o exercício é usado por uma cena `EXERCISE` e a operação o excluiria, moveria de lição ou o deixaria sem resposta configurada. |
| `POST /api/exercicios/{id}/responder` | Correção avulsa; não altera percurso, progresso nem XP. |

## Códigos HTTP — resumo para o cliente

| Código | Significado no motor | Ação esperada da interface |
|---|---|---|
| `401` | Sem sessão ou sessão expirada (`{"error":"não autenticado"}`) | Levar ao login; ao voltar, recarregar a lição (o percurso pode ter recomeçado). |
| `403` | Rota administrativa sem papel ADMIN | Esconder a função; não é recuperável pelo aluno. |
| `404` | Lição inexistente, não publicada ou não interativa | Voltar à lista do curso. |
| `409` | Cena fora de ordem, exercício só avança com acerto, percurso no fim, ou roteiro inválido | Recarregar com `GET .../interativa` e seguir a `cenaAtual`; se `"o roteiro desta lição está inválido"`, mostrar indisponibilidade. |
| `422` | Conclusão sem percurso completo | Levar o aluno à primeira de `cenasPendentes` (a `cenaAtual`). |
| `400` | Pedido malformado (bug do cliente) | Registrar; não repetir igual. |
| `500` | Erro interno (`"Erro interno do servidor."`) | Mensagem genérica; tentar de novo depois. |
