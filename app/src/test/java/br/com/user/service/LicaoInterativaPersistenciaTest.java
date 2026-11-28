package br.com.user.service;

import br.com.user.model.*;
import br.com.user.model.enums.ExerciseType;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.model.enums.Role;
import br.com.user.repo.*;
import br.com.user.web.dto.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.autoconfigure.jackson.JacksonAutoConfiguration;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import javax.sql.DataSource;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Persistência real em H2 em memória (nunca o Supabase): transações, travas de linha, constraints e threads de verdade.
 * Sem transação do teste (NOT_SUPPORTED): cada chamada ao serviço confirma a própria transação, como em produção.
 * O percurso fica em PercursosEmMemoria, que faz o papel da HttpSession de um navegador.
 * Limitação: H2 não é PostgreSQL; a semântica de FOR UPDATE e de UPDATE condicional é equivalente, mas não idêntica.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ImportAutoConfiguration(JacksonAutoConfiguration.class)
@Import({LicaoInterativaService.class, ProgressoService.class, RoteiroService.class, ExercicioService.class,
        GamificationService.class, br.com.user.service.PontosService.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class LicaoInterativaPersistenciaTest {

    @Autowired LicaoInterativaService motor;
    @Autowired GamificationService gamificacao;
    @Autowired UsuarioRepo usuarios;
    @Autowired CursoRepo cursos;
    @Autowired LicaoRepo licoes;
    @Autowired ExercicioRepo exercicios;
    @Autowired ProgressoRepo progressos;
    @Autowired br.com.user.repo.PontoRegistroRepo pontoRegistros;
    @Autowired PlatformTransactionManager tm;
    @Autowired DataSource dataSource;

    JdbcTemplate jdbc;
    Usuario aluno;
    Licao licao;
    Licao narrativa;
    PercursosEmMemoria navegador;

    @BeforeEach
    void dados() {
        jdbc = new JdbcTemplate(dataSource);
        navegador = new PercursosEmMemoria();
        new TransactionTemplate(tm).executeWithoutResult(s -> {
            Usuario autor = novoUsuario("autor", Role.ADMIN);
            aluno = novoUsuario("aluno", Role.USER);
            Curso c = new Curso();
            c.setTitulo("Lógica");
            c.setCodigo("logica");
            c.setAutor(autor);
            c.setPublicado(true);
            cursos.save(c);
            licao = licoes.save(novaLicao(c, "Sequência"));
            Exercicio e1 = exercicio(licao, ExerciseType.MULTIPLE_CHOICE, "B", 10);
            Exercicio e2 = exercicio(licao, ExerciseType.TRUE_FALSE, "verdadeiro", 15);
            licao.setConteudo("""
                    {"formato":"quebracodigo.roteiro","versao":1,"id":"seq","inicio":"a","cenas":[
                      {"id":"a","tipo":"NARRATION","texto":"Olá","avanco":"AUTO","proxima":"d1"},
                      {"id":"d1","tipo":"EXERCISE","exercicioId":%d,"proxima":"d2"},
                      {"id":"d2","tipo":"EXERCISE","exercicioId":%d,"proxima":"fim"},
                      {"id":"fim","tipo":"END"}]}""".formatted(e1.getId(), e2.getId()));
            licoes.save(licao);
            narrativa = novaLicao(c, "História");
            narrativa.setConteudo("""
                    {"formato":"quebracodigo.roteiro","versao":1,"id":"historia","inicio":"n1","cenas":[
                      {"id":"n1","tipo":"NARRATION","texto":"Era uma vez","avanco":"AUTO","proxima":"n2"},
                      {"id":"n2","tipo":"DIALOGUE","personagem":"robo","texto":"Oi!","avanco":"ON_INTERACTION","proxima":"fim"},
                      {"id":"fim","tipo":"END"}]}""");
            narrativa = licoes.save(narrativa);
        });
    }

    @AfterEach
    void limpar() {
        new TransactionTemplate(tm).executeWithoutResult(s -> {
            progressos.deleteAll();
            pontoRegistros.deleteAll();
            exercicios.deleteAll();
            licoes.deleteAll();
            cursos.deleteAll();
            usuarios.deleteAll();
        });
    }

    private Usuario novoUsuario(String nome, Role role) {
        Usuario u = new Usuario();
        u.setNome(nome);
        u.setRole(role);
        return usuarios.save(u);
    }

    private static Licao novaLicao(Curso c, String titulo) {
        Licao l = new Licao();
        l.setCurso(c);
        l.setTitulo(titulo);
        return l;
    }

    private Exercicio exercicio(Licao l, ExerciseType tipo, String esperada, int pontos) {
        Exercicio e = new Exercicio();
        e.setLicao(l);
        e.setTipo(tipo);
        e.setEnunciado("Enunciado");
        e.setRespostaEsperada(esperada);
        e.setPontos(pontos);
        return exercicios.save(e);
    }

    /** Percorre a lição com exercícios até o END, como a interface faria. */
    private void percorrer(PercursosEmMemoria p) {
        motor.avancar(licao.getId(), aluno, new AvancoReq("a"), p);
        assertThat(motor.responder(licao.getId(), aluno, new RespostaCenaReq("d1", "B", null), p).correto()).isTrue();
        assertThat(motor.responder(licao.getId(), aluno, new RespostaCenaReq("d2", "verdadeiro", null), p).correto()).isTrue();
    }

    private static ConclusaoReq respostasCorretas() {
        return new ConclusaoReq(List.of(new RespostaCenaReq("d1", "B", null), new RespostaCenaReq("d2", "verdadeiro", null)));
    }

    private ConclusaoDTO concluir(PercursosEmMemoria p) {
        return motor.concluir(licao.getId(), aluno, respostasCorretas(), p);
    }

    private int pontosDoAluno() {
        return jdbc.queryForObject("select pontos from usuarios where id = ?", Integer.class, aluno.getId());
    }

    private long linhasDeProgresso(Licao l) {
        return progressos.countByUsuarioIdAndLicaoId(aluno.getId(), l.getId());
    }

    private Progresso progresso(Licao l) {
        return progressos.findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(aluno.getId(), l.getId()).orElseThrow();
    }

    @Test
    void conclusaoComPercursoCompletoRegistraProgressoEConcedeAXp() {
        percorrer(navegador);
        ConclusaoDTO r = concluir(navegador);

        assertThat(r.concluida()).isTrue();
        assertThat(r.xpConcedido()).isEqualTo(25);
        assertThat(r.saldoXp()).isEqualTo(25);
        assertThat(pontosDoAluno()).isEqualTo(25);
        Progresso p = progresso(licao);
        assertThat(p.getStatus()).isEqualTo(ProgressStatus.COMPLETED);
        assertThat(p.getPontuacao()).isEqualTo(25);
        assertThat(p.getPercentual()).isEqualTo(100);
    }

    @Test
    void respostasCorretasSemPercursoNaoConcluem() {
        ConclusaoDTO r = concluir(navegador);
        assertThat(r.concluida()).isFalse();
        assertThat(r.cenasPendentes()).containsExactly("a", "d1", "d2");
        assertThat(pontosDoAluno()).isZero();
        assertThat(linhasDeProgresso(licao)).isZero();
    }

    @Test
    void acertoSeguidoDeConclusaoIncompletaNaoConcede() {
        motor.avancar(licao.getId(), aluno, new AvancoReq("a"), navegador);
        motor.responder(licao.getId(), aluno, new RespostaCenaReq("d1", "B", null), navegador);
        RespostaCenaDTO erro = motor.responder(licao.getId(), aluno, new RespostaCenaReq("d2", "falso", null), navegador);
        assertThat(erro.correto()).isFalse();
        assertThat(erro.proximaCena()).isNull();

        ConclusaoDTO r = concluir(navegador);
        assertThat(r.concluida()).isFalse();
        assertThat(r.cenasPendentes()).containsExactly("d2");
        assertThat(pontosDoAluno()).isZero();
        assertThat(progresso(licao).getStatus()).isEqualTo(ProgressStatus.IN_PROGRESS);
    }

    @Test
    void percursoDeOutroNavegadorNaoServeDeProva() {
        percorrer(navegador);
        ConclusaoDTO r = concluir(new PercursosEmMemoria());
        assertThat(r.concluida()).isFalse();
        assertThat(pontosDoAluno()).isZero();
    }

    @Test
    void licaoNarrativaSoConcluiDepoisDoPercurso() {
        ConclusaoReq semRespostas = new ConclusaoReq(List.of());
        ConclusaoDTO antes = motor.concluir(narrativa.getId(), aluno, semRespostas, navegador);
        assertThat(antes.concluida()).isFalse();
        assertThat(antes.cenasPendentes()).containsExactly("n1", "n2");
        assertThat(linhasDeProgresso(narrativa)).isZero();

        assertThat(motor.avancar(narrativa.getId(), aluno, new AvancoReq("n1"), navegador).cenaAtual()).isEqualTo("n2");
        assertThat(motor.avancar(narrativa.getId(), aluno, new AvancoReq("n2"), navegador).podeConcluir()).isTrue();

        ConclusaoDTO depois = motor.concluir(narrativa.getId(), aluno, semRespostas, navegador);
        assertThat(depois.concluida()).isTrue();
        assertThat(depois.xpConcedido()).as("sem exercícios e bônus 0 (decisão pendente)").isZero();
        assertThat(progresso(narrativa).getStatus()).isEqualTo(ProgressStatus.COMPLETED);
    }

    @Test
    void repeticaoNaoConcedeXpNemDuplicaProgresso() {
        percorrer(navegador);
        concluir(navegador);
        ConclusaoDTO segunda = concluir(navegador);

        assertThat(segunda.jaConcluida()).isTrue();
        assertThat(segunda.xpConcedido()).isZero();
        assertThat(segunda.saldoXp()).isEqualTo(25);
        assertThat(pontosDoAluno()).isEqualTo(25);
        assertThat(linhasDeProgresso(licao)).isEqualTo(1);
        // repetição a partir de outro navegador (sem percurso) também é idempotente
        assertThat(concluir(new PercursosEmMemoria()).jaConcluida()).isTrue();
    }

    @Test
    void responderDepoisDeConcluirNaoReabre() {
        percorrer(navegador);
        concluir(navegador);
        RespostaCenaDTO revisao = motor.responder(licao.getId(), aluno, new RespostaCenaReq("d1", "errada", null), navegador);
        assertThat(revisao.correto()).isFalse();

        Progresso p = progresso(licao);
        assertThat(p.getStatus()).isEqualTo(ProgressStatus.COMPLETED);
        assertThat(linhasDeProgresso(licao)).isEqualTo(1);
        assertThat(pontosDoAluno()).isEqualTo(25);
    }

    /**
     * Remove a constraint única de progresso (que não está confirmada no PostgreSQL real) para provar que a
     * idempotência vem da trava na linha do usuário + UPDATE condicional, e não da constraint.
     */
    @Test
    void conclusoesConcorrentesConcedemXpUmaUnicaVez() throws Exception {
        List<String> unicas = jdbc.queryForList("select constraint_name from information_schema.table_constraints "
                + "where table_name = 'PROGRESSO' and constraint_type = 'UNIQUE'", String.class);
        unicas.forEach(n -> jdbc.execute("alter table progresso drop constraint " + n));
        percorrer(navegador);

        int threads = 8;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<ConclusaoDTO>> futuros = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futuros.add(pool.submit(() -> {
                largada.await();
                return concluir(navegador);
            }));
        }
        largada.countDown();
        List<ConclusaoDTO> resultados = new ArrayList<>();
        for (Future<ConclusaoDTO> f : futuros) resultados.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();

        assertThat(resultados).allMatch(ConclusaoDTO::concluida);
        assertThat(resultados).filteredOn(r -> !r.jaConcluida()).hasSize(1);
        assertThat(resultados.stream().mapToInt(ConclusaoDTO::xpConcedido).sum()).isEqualTo(25);
        assertThat(pontosDoAluno()).isEqualTo(25);
        assertThat(linhasDeProgresso(licao)).isEqualTo(1);
    }

    /**
     * Primeiro passo do percurso disparado várias vezes ao mesmo tempo (duplo clique, abas), sem a constraint única:
     * a trava do usuário serializa os pedidos, então só um avança, os demais recebem 409 (cena já não é a atual)
     * e fica uma única linha de progresso.
     */
    @Test
    void passosSimultaneosNoPercursoNaoDuplicamProgressoNemPulamCenas() throws Exception {
        jdbc.queryForList("select constraint_name from information_schema.table_constraints "
                        + "where table_name = 'PROGRESSO' and constraint_type = 'UNIQUE'", String.class)
                .forEach(n -> jdbc.execute("alter table progresso drop constraint " + n));

        int threads = 8;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<AvancoDTO>> futuros = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futuros.add(pool.submit(() -> {
                largada.await();
                return motor.avancar(licao.getId(), aluno, new AvancoReq("a"), navegador);
            }));
        }
        largada.countDown();
        int avancos = 0, conflitos = 0;
        for (Future<AvancoDTO> f : futuros) {
            try {
                f.get(30, TimeUnit.SECONDS);
                avancos++;
            } catch (ExecutionException e) {
                assertThat(e.getCause()).isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                        .hasMessageContaining("409");
                conflitos++;
            }
        }
        pool.shutdown();

        assertThat(avancos).isEqualTo(1);
        assertThat(conflitos).isEqualTo(threads - 1);
        assertThat(linhasDeProgresso(licao)).isEqualTo(1);
        assertThat(navegador.obter(licao.getId()).orElseThrow().cenaAtual()).isEqualTo("d1");
    }

    /** Lição e jogo creditando ao mesmo tempo: o incremento atômico não perde nenhum dos dois. */
    @Test
    void conclusaoEPremioDeJogoSimultaneosNaoPerdemXp() throws Exception {
        percorrer(navegador);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch largada = new CountDownLatch(1);
        Future<?> licaoF = pool.submit(() -> { largada.await(); return concluir(navegador); });
        Future<?> jogoF = pool.submit(() -> { largada.await(); return gamificacao.award(aluno, new PremioReq(100, 2)); });
        largada.countDown();
        licaoF.get(30, TimeUnit.SECONDS);
        jogoF.get(30, TimeUnit.SECONDS);
        pool.shutdown();

        assertThat(pontosDoAluno()).isEqualTo(125);
    }

    /** Falha ao creditar o XP (simulada por uma CHECK no banco) desfaz também a conclusão do progresso. */
    @Test
    void falhaAoCreditarXpDesfazAConclusao() {
        percorrer(navegador);
        jdbc.execute("alter table usuarios add constraint teste_limite_pontos check (pontos <= 10)");
        try {
            assertThatThrownBy(() -> concluir(navegador))
                    .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        } finally {
            jdbc.execute("alter table usuarios drop constraint teste_limite_pontos");
        }
        Progresso p = progresso(licao);
        assertThat(p.getStatus()).isEqualTo(ProgressStatus.IN_PROGRESS);
        assertThat(p.getPontuacao()).isZero();
        assertThat(pontosDoAluno()).isZero();
        // Removida a causa, a conclusão funciona com o mesmo percurso (nada ficou pela metade)
        assertThat(concluir(navegador).xpConcedido()).isEqualTo(25);
        assertThat(pontosDoAluno()).isEqualTo(25);
    }
}
