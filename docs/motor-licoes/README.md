# Motor de lições interativas

Backend das lições em cenas (Fases 03, 03.1 e 03.2). A interface visual é a Fase 04.

| Documento | Conteúdo |
|---|---|
| [contratos-api.md](contratos-api.md) | Endpoints do aluno e do ADMIN, requisições, respostas e códigos HTTP |
| [roteiro.md](roteiro.md) | Formato do roteiro (esquema v1), exemplo por tipo de cena, transições e erros de validação |
| [fluxo.md](fluxo.md) | Diagrama Mermaid e passo a passo da comunicação interface ↔ servidor |
| [limitacoes.md](limitacoes.md) | Percurso em sessão, ausência de histórico por cena, cookies, lacunas do contrato e pendências de produção |

Documentação verificada por teste:

- `ContratoMotorTest`: campos exatos de cada resposta, campos por tipo de cena e formato dos erros.
- `DocumentacaoRoteiroTest`: os exemplos de `roteiro.md` são aceitos pelo validador real.
- `app/src/test/js/frontend-api.test.mjs`: `status` e `data` nos erros do `request()` do React.

Executar: `mvn -o test` (em `app/`) e `node --test app/src/test/js/legacy-front.test.mjs app/src/test/js/frontend-api.test.mjs`.
