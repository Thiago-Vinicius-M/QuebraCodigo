-- =====================================================================================
-- PROPOSTA PARA REVISÃO — NÃO EXECUTAR AUTOMATICAMENTE
-- Fase 03 (motor de lições). Este arquivo está FORA de src/main/resources/db/migration
-- de propósito: o Flyway executaria qualquer V*.sql daquela pasta no próximo start.
-- O motor NÃO depende destas alterações (usa trava na linha de usuarios + UPDATE condicional).
-- Elas reforçam as garantias no banco depois que o estado real do Supabase for conferido.
-- Antes de aplicar: rodar as consultas de verificação (somente leitura) e tratar o que aparecer.
-- =====================================================================================

-- 0) Verificação (somente leitura): constraints e duplicatas existentes em app.progresso
-- SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'app.progresso'::regclass;
-- SELECT usuario_id, licao_id, count(*) FROM app.progresso GROUP BY 1, 2 HAVING count(*) > 1;

-- 1) Unicidade usuário + lição (declarada em Progresso, mas não confirmada fisicamente).
--    Se houver duplicatas, decidir antes qual linha manter (o motor usa a de menor id).
CREATE UNIQUE INDEX IF NOT EXISTS uq_progresso_usuario_licao ON app.progresso (usuario_id, licao_id);

-- 2) Limites de valores controlados pelo servidor (falham alto em vez de gravar valor absurdo).
ALTER TABLE app.progresso ADD CONSTRAINT ck_progresso_percentual CHECK (percentual BETWEEN 0 AND 100);
ALTER TABLE app.progresso ADD CONSTRAINT ck_progresso_pontuacao CHECK (pontuacao >= 0);
ALTER TABLE app.usuarios  ADD CONSTRAINT ck_usuarios_saldo CHECK (pontos >= 0 AND moedas >= 0);

-- 2b) (Fase 03.1) Percurso durável. Hoje a cena atual do aluno fica na HttpSession (servidor): é segura, mas
--     se perde com expiração/logout/reinício/outra instância, obrigando a refazer o percurso. Estrutura mínima
--     para guardá-la no banco, na mesma linha de progresso (gravada sob a mesma trava do usuário):
-- ALTER TABLE app.progresso ADD COLUMN cena_atual        VARCHAR(64);
-- ALTER TABLE app.progresso ADD COLUMN roteiro_impressao CHAR(64);    -- SHA-256 do roteiro normalizado
--     Consequências: Progresso ganha dois campos; a implementação de Percursos passa a ler/gravar progresso
--     (o motor não muda); percursos sobrevivem entre dispositivos e reinícios; exige migration revisada antes
--     do deploy (com ddl-auto=update o Hibernate criaria as colunas sozinho ao subir a versão com os campos).

-- 3) (Opcional, Fase 04+) Histórico de respostas por cena: hoje só o resumo fica em progresso.
--    Permitiria auditoria, limite de tentativas e progresso por cena sem reenviar respostas na conclusão.
--    Exige nova entidade JPA; com spring.jpa.hibernate.ddl-auto=update a tabela seria criada sozinha no
--    deploy, por isso ela não foi adicionada nesta fase.
-- CREATE TABLE app.respostas_licao (
--     id           BIGSERIAL PRIMARY KEY,
--     usuario_id   BIGINT      NOT NULL REFERENCES app.usuarios (id),
--     licao_id     BIGINT      NOT NULL REFERENCES app.licoes (id),
--     cena_id      VARCHAR(64) NOT NULL,
--     exercicio_id BIGINT      NOT NULL REFERENCES app.exercicios (id),
--     correto      BOOLEAN     NOT NULL,
--     criado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );
-- CREATE INDEX ix_respostas_licao_usuario_licao ON app.respostas_licao (usuario_id, licao_id);
