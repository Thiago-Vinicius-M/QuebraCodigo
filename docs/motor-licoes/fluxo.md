# Fluxo de comunicação entre interface e motor

O servidor é a autoridade sobre a cena atual, a correção e a conclusão. A interface só **exibe** a cena que o
servidor indica e **relata** o que o aluno fez; nunca decide a próxima cena, se a resposta está certa ou o XP.
Contratos completos em [contratos-api.md](contratos-api.md).

## Diagrama

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant UI as Interface (navegador)
    participant API as Spring (LicaoInterativaController)
    participant S as Sessão HTTP (percurso)
    participant DB as Banco (progresso, usuarios)

    A->>UI: abre a lição
    UI->>API: GET /api/licoes/{id}/interativa (cookie JSESSIONID)
    API->>DB: lição, curso publicado, exercícios (revalida o roteiro)
    API->>S: lê percurso (cenaAtual + impressão do roteiro)
    alt roteiro inválido
        API-->>UI: 409 {"error":"o roteiro desta lição está inválido"}
        UI-->>A: lição indisponível
    else lição já concluída
        API-->>UI: 200 cenaAtual = null (modo revisão)
    else
        API-->>UI: 200 roteiro + exercícios públicos + cenaAtual
    end

    loop até cenaAtual ser o END
        UI-->>A: exibe a cena cenaAtual (texto, personagem, recursos)
        alt NARRATION / DIALOGUE / INTERACTION
            Note over UI: AUTO: a interface decide o tempo de exibição<br/>ON_INTERACTION: espera o aluno agir
            UI->>API: POST .../avanco {"cenaId": cenaAtual}
            API->>DB: trava a linha do usuário, marca IN_PROGRESS
            API->>S: cenaAtual = proxima do roteiro
            API-->>UI: 200 {"cenaAtual", "podeConcluir", "revisao"}
        else EXERCISE
            A->>UI: responde
            UI->>API: POST .../respostas {"cenaId", "resposta", "saida"?}
            API->>API: corrige no servidor (gabarito nunca sai do backend)
            alt correta
                API->>S: cenaAtual = proxima do roteiro
                API-->>UI: 200 {"correto": true, "proximaCena"}
            else incorreta
                API-->>UI: 200 {"correto": false, "mensagem"} (cena não muda)
                UI-->>A: feedback e nova tentativa
            end
        end
    end

    UI->>API: POST .../conclusao {}
    API->>DB: trava usuário; já COMPLETED? então devolve jaConcluida
    API->>S: percurso chegou ao END?
    alt percurso incompleto
        API-->>UI: 422 {"concluida": false, "cenasPendentes": [...]}
        UI->>API: GET .../interativa (retoma na cenaAtual)
    else percurso completo
        API->>DB: UPDATE progresso SET COMPLETED WHERE status <> COMPLETED
        API->>DB: UPDATE usuarios SET pontos = pontos + xp (mesma transação)
        API-->>UI: 200 {"concluida": true, "xpConcedido", "saldoXp"}
        UI-->>A: parabéns + XP
    end

    rect rgba(200, 120, 120, 0.15)
    Note over UI,API: Tratamento de erros em qualquer passo
    API-->>UI: 401 (sessão expirou ou servidor reiniciou)
    UI-->>A: login; depois GET .../interativa (o percurso pode recomeçar do início)
    API-->>UI: 409 "esta não é a cena atual do percurso" (outra aba, roteiro alterado, clique duplo)
    UI->>API: GET .../interativa e segue a cenaAtual devolvida
    end
```

## Passo a passo para a interface

1. **Identificar a cena atual:** sempre por `cenaAtual` do `GET .../interativa` ou pelo retorno de
   `/avanco` (`cenaAtual`) e `/respostas` (`proximaCena`, só quando correta). Procurar a cena por `id` em `roteiro.cenas`.
2. **Avanço automático (`AUTO`):** a interface escolhe o tempo de exibição e chama `/avanco` com o `id` da cena.
   O servidor não impõe tempo mínimo.
3. **Avanço por interação (`ON_INTERACTION`):** chamar `/avanco` quando o aluno agir (botão, toque).
4. **Exercício:** buscar o exercício em `exercicios` pelo `exercicioId` da cena; `dados` é texto JSON
   (`JSON.parse`). Enviar `/respostas`. Cursos `javascript`/`typescript` com exercício `CODE` exigem `saida`
   (resultado da execução no navegador); nos demais casos não enviar `saida`.
5. **Resposta incorreta:** `200` com `correto: false`; manter a cena e permitir nova tentativa.
6. **Fim do roteiro:** `podeConcluir: true` no `/avanco`, ou `proximaCena` igual ao id da cena `END`, ou `cenaAtual` do `END` no `GET`.
7. **Conclusão:** `POST .../conclusao` com `{}`. Não é preciso guardar as respostas no cliente.
   `200` com `jaConcluida: true` também é sucesso (sem XP novo).
8. **Erros HTTP:** ver a tabela de códigos em [contratos-api.md](contratos-api.md#códigos-http--resumo-para-o-cliente).
   Na dúvida sobre o estado, recarregar com `GET .../interativa`: é seguro e não grava nada.
9. **Sessão expirada ou servidor reiniciado:** qualquer chamada responde `401 {"error":"não autenticado"}`.
   Depois do login, o percurso daquela sessão se perdeu e recomeça do `inicio`; o XP de lições já concluídas
   continua no banco.
10. **Roteiro alterado durante o percurso:** o servidor recomeça o percurso do início. A próxima chamada da
    interface recebe `409`; ao recarregar, `cenaAtual` volta ao `inicio` e o roteiro novo vem no `GET`.

## Camada de acesso no frontend

- React: `frontend/src/lib/api.js`, função `request()`. Envia `credentials: "same-origin"` e JSON. Em erro lança
  `Error(mensagem)` com `err.status` e `err.data` (corpo completo, ex.: o `ConclusaoDTO` do 422). Falha de rede
  rejeita com `err.status` indefinido. Os métodos do motor ainda não existem nessa camada (Fase 04).
- Legado (`static/js/course.js`): `fetch` próprio, mesma origem. Lista lições por `/api/licoes/curso/{id}` e, para
  `interativa: true`, mostra um aviso em vez de renderizar o conteúdo.
