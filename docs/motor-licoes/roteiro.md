# Contrato do roteiro de cenas (esquema versão 1)

O roteiro fica em `Licao.conteudo` como JSON. É reconhecido pelo marcador `"formato": "quebracodigo.roteiro"`;
lições sem o marcador continuam sendo HTML legado. Validação: `RoteiroService.validar`, ao gravar
(`PUT /api/licoes/{id}/roteiro`, `POST`/`PUT /api/licoes`) e de novo a cada uso pelo aluno.

Os blocos JSON deste arquivo são verificados por `DocumentacaoRoteiroTest`: o exemplo completo precisa ser
aceito pelo validador real, e cada exemplo por tipo precisa ser idêntico a uma cena do exemplo completo.

## Exemplo completo (válido)

Pressupõe o exercício `10` cadastrado na mesma lição e com resposta configurada.

```json
{
  "formato": "quebracodigo.roteiro",
  "versao": 1,
  "id": "logica-01-sequencia",
  "inicio": "abertura",
  "cenas": [
    {"id": "abertura", "tipo": "NARRATION", "texto": "Hoje vamos ensinar um robô a seguir passos.", "avanco": "AUTO", "proxima": "robo",
     "recursos": [{"tipo": "IMAGE", "ref": "/img/licoes/robo.png", "descricao": "Robô acenando"}]},
    {"id": "robo", "tipo": "DIALOGUE", "personagem": "robo", "texto": "Oi! Eu só faço o que você mandar, na ordem.", "avanco": "ON_INTERACTION", "proxima": "toque"},
    {"id": "toque", "tipo": "INTERACTION", "texto": "Toque no robô para ligá-lo.", "avanco": "ON_INTERACTION", "proxima": "desafio"},
    {"id": "desafio", "tipo": "EXERCISE", "texto": "Qual comando vem primeiro?", "avanco": "ON_CORRECT_ANSWER", "exercicioId": 10, "proxima": "fim"},
    {"id": "fim", "tipo": "END", "texto": "Muito bem! Você montou sua primeira sequência."}
  ]
}
```

## Campos da raiz

| Campo | Obrigatório | Regra |
|---|---|---|
| `formato` | sim | Exatamente `"quebracodigo.roteiro"`. |
| `versao` | sim | Número inteiro suportado: `1`. Outra versão → rejeitado (`"versão de esquema não suportada"`). |
| `id` | sim | `[a-z0-9][a-z0-9-]{0,63}`. |
| `inicio` | sim | Id de uma cena existente. |
| `cenas` | sim | 1 a 200 cenas; ao menos uma que não seja `END`. |

Qualquer outro campo (em qualquer nível) é rejeitado: `"campo não permitido: cenas[3].resposta"`. Isso impede
gabaritos no roteiro — a resposta fica só no exercício. Chaves duplicadas e enums em minúsculas também são rejeitados.

## Exemplo e campos por tipo de cena

Campos comuns: `id` (obrigatório, `[A-Za-z0-9_-]{1,64}`, único), `tipo` (obrigatório), `texto` (até 2000
caracteres), `recursos` (opcional, até 10). Campos não usados pelo tipo são omitidos na resposta da API.

### `NARRATION` — explicação

```json
{"id": "abertura", "tipo": "NARRATION", "texto": "Hoje vamos ensinar um robô a seguir passos.", "avanco": "AUTO", "proxima": "robo",
 "recursos": [{"tipo": "IMAGE", "ref": "/img/licoes/robo.png", "descricao": "Robô acenando"}]}
```

`texto` obrigatório; `avanco` obrigatório, `AUTO` ou `ON_INTERACTION`; `proxima` obrigatória; sem `personagem` nem `exercicioId`.

### `DIALOGUE` — fala de personagem

```json
{"id": "robo", "tipo": "DIALOGUE", "personagem": "robo", "texto": "Oi! Eu só faço o que você mandar, na ordem.", "avanco": "ON_INTERACTION", "proxima": "toque"}
```

Como `NARRATION`, mais `personagem` obrigatório (`[A-Za-z0-9_-]{1,64}`). O servidor só entrega o identificador do
personagem; nome e imagem não fazem parte do esquema v1 (ver [limitacoes.md](limitacoes.md)).

### `INTERACTION` — aguarda uma ação do aluno

```json
{"id": "toque", "tipo": "INTERACTION", "texto": "Toque no robô para ligá-lo.", "avanco": "ON_INTERACTION", "proxima": "desafio"}
```

`texto` obrigatório; `avanco` obrigatório e só `ON_INTERACTION`; `proxima` obrigatória. A ação não é corrigida:
o cliente chama `/avanco` quando o aluno interage.

### `EXERCISE` — exercício cadastrado

```json
{"id": "desafio", "tipo": "EXERCISE", "texto": "Qual comando vem primeiro?", "avanco": "ON_CORRECT_ANSWER", "exercicioId": 10, "proxima": "fim"}
```

`exercicioId` obrigatório: precisa existir, pertencer à mesma lição, ter resposta configurada e não ser usado por
outra cena. `avanco` opcional ao gravar; se presente, só `ON_CORRECT_ANSWER` (o servidor preenche ao normalizar).
`texto` opcional (o enunciado está no exercício). `proxima` obrigatória.

### `END` — encerramento

```json
{"id": "fim", "tipo": "END", "texto": "Muito bem! Você montou sua primeira sequência."}
```

Sem `avanco` e sem `proxima`. `texto` opcional.

## Recursos (`recursos[]`)

| Campo | Regra |
|---|---|
| `tipo` | `IMAGE`, `AUDIO`, `ANIMATION` ou `VIDEO`. |
| `ref` | Até 500 caracteres. Caminho do site (`/img/...` ou `img/...`, só `[A-Za-z0-9._~/-]`) ou URL `https://`. Bloqueia `javascript:`, `data:`, `http://` e espaços/aspas. |
| `descricao` | Opcional, até 300 caracteres (texto alternativo). |

Recomendação: usar sempre caminho absoluto (`/img/licoes/...`). Um `ref` sem `/` inicial é relativo à página
que o exibir; o validador aceita, mas o significado muda conforme a URL da tela. Arquivos em `/img`, `/css`, `/js`
e `/assets` são públicos; em outros caminhos exigem sessão (o navegador envia o cookie, mas com a sessão expirada
o servidor redireciona para o login).

## Transições permitidas

- A ordem é a cadeia de `proxima` a partir de `inicio`; a posição na lista não importa (o servidor devolve na ordem de execução).
- A cadeia precisa chegar a um `END`, sem ciclos e passando por **todas** as cenas (cena inalcançável é erro).
- `NARRATION`/`DIALOGUE`/`INTERACTION` → `proxima`, via `POST .../avanco` (só a partir da cena atual).
- `EXERCISE` → `proxima`, só via resposta correta em `POST .../respostas`. Resposta errada mantém a cena.
- `END` → nenhuma; habilita `POST .../conclusao`.
- Roteiro alterado depois de iniciado o percurso: o percurso recomeça do `inicio` (a impressão SHA-256 do roteiro
  normalizado deixa de bater).

## Exemplos rejeitados (mensagens reais)

| Roteiro | Erro |
|---|---|
| `"versao": 2` | `versão de esquema não suportada: 2 (suportadas: [1])` |
| `"tipo": "QUIZ"` na 1ª cena | `valor inválido em cenas[0].tipo: QUIZ` |
| `"proxima": "nao-existe"` | `cena 'robo': destino 'nao-existe' não existe` |
| `"exercicioId": 999` | `cena 'desafio': exercício 999 não existe` |
| exercício de outra lição | `cena 'desafio': exercício 20 pertence a outra lição` |
| exercício sem gabarito | `cena 'desafio': exercício 10 não tem resposta configurada (nunca poderia ser acertado)` |
| `"resposta": "B"` numa cena | `campo não permitido: cenas[3].resposta` |
| só uma cena `END` | `o roteiro precisa de ao menos uma cena antes do END` |
| `"ref": "javascript:alert(1)"` | `cena 'abertura': ref de recurso inválida (use caminho do site ou https://)` |
