package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ExerciseType;
import br.com.user.model.enums.ProgressStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** API do motor de lições com repositórios mockados (comportamento HTTP, autorização e contrato). */
class LicaoInterativaApiTest extends ApiTestSupport {

    static final String ROTEIRO = """
            {"formato":"quebracodigo.roteiro","versao":1,"id":"logica-01","inicio":"abertura","cenas":[
              {"id":"abertura","tipo":"NARRATION","texto":"Olá!","avanco":"AUTO","proxima":"desafio1"},
              {"id":"desafio1","tipo":"EXERCISE","exercicioId":10,"proxima":"desafio2"},
              {"id":"desafio2","tipo":"EXERCISE","exercicioId":11,"proxima":"fim"},
              {"id":"fim","tipo":"END","texto":"Parabéns!"}
            ]}""";
    static final String GABARITO_10 = "opcao-secreta-b";
    static final String GABARITO_11 = "verdadeiro";

    Curso curso;
    Licao licao;
    Exercicio ex10, ex11;

    @BeforeEach
    void licaoInterativaPublicada() {
        curso = new Curso();
        ReflectionTestUtils.setField(curso, "id", 3L);
        curso.setCodigo("logica");
        curso.setTitulo("Lógica");
        curso.setPublicado(true);
        licao = licao(1L, ROTEIRO);
        ex10 = exercicio(10L, ExerciseType.MULTIPLE_CHOICE, GABARITO_10, 10,
                "{\"alternativas\":[{\"texto\":\"A\",\"correta\":false},{\"texto\":\"B\",\"correta\":true}]}");
        ex11 = exercicio(11L, ExerciseType.TRUE_FALSE, GABARITO_11, 15, null);
        when(progressos.concluirSeAberto(anyLong(), anyInt(), any(), any())).thenReturn(1);
    }

    private Licao licao(long id, String conteudo) {
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", id);
        l.setCurso(curso);
        l.setTitulo("Sequência");
        l.setConteudo(conteudo);
        when(licoes.findById(id)).thenReturn(Optional.of(l));
        return l;
    }

    private Exercicio exercicio(long id, ExerciseType tipo, String esperada, int pontos, String dados) {
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", id);
        e.setLicao(licao);
        e.setTipo(tipo);
        e.setEnunciado("Enunciado " + id);
        e.setRespostaEsperada(esperada);
        e.setPontos(pontos);
        e.setDados(dados);
        when(exercicios.findById(id)).thenReturn(Optional.of(e));
        return e;
    }

    private ResultActions avancar(MockHttpSession s, String cena) throws Exception {
        return mvc.perform(post("/api/licoes/1/interativa/avanco").session(s).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cenaId\":\"" + cena + "\"}"));
    }

    private ResultActions responder(MockHttpSession s, String cena, String resposta) throws Exception {
        return mvc.perform(post("/api/licoes/1/interativa/respostas").session(s).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cenaId\":\"" + cena + "\",\"resposta\":\"" + resposta + "\"}"));
    }

    /** Sessão que já percorreu o roteiro inteiro, com acertos, até o END. */
    private MockHttpSession percorrida(Usuario u) throws Exception {
        MockHttpSession s = sessao(u);
        avancar(s, "abertura").andExpect(status().isOk());
        responder(s, "desafio1", GABARITO_10).andExpect(jsonPath("$.correto").value(true));
        responder(s, "desafio2", GABARITO_11).andExpect(jsonPath("$.correto").value(true));
        return s;
    }

    private static String respostas(String r1, String r2) {
        return "{\"respostas\":[{\"cenaId\":\"desafio1\",\"resposta\":\"" + r1 + "\"},"
                + "{\"cenaId\":\"desafio2\",\"resposta\":\"" + r2 + "\"}]}";
    }

    private Progresso concluido(Usuario u, int xp) {
        Progresso p = new Progresso();
        ReflectionTestUtils.setField(p, "id", 77L);
        p.setUsuario(u);
        p.setLicao(licao);
        p.setStatus(ProgressStatus.COMPLETED);
        p.setPercentual(100);
        p.setPontuacao(xp);
        when(progressos.findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(u.getId(), licao.getId())).thenReturn(Optional.of(p));
        return p;
    }

    // ---------- consulta ----------

    @Test
    void consultaExigeSessao() throws Exception {
        mvc.perform(get("/api/licoes/1/interativa")).andExpect(status().isUnauthorized());
    }

    @Test
    void consultaEntregaRoteiroValidadoEExerciciosSemGabarito() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/licoes/1/interativa").session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.licaoId").value(1))
                .andExpect(jsonPath("$.roteiro.versao").value(1))
                .andExpect(jsonPath("$.roteiro.cenas[*].id").value(contains("abertura", "desafio1", "desafio2", "fim")))
                .andExpect(jsonPath("$.roteiro.cenas[1].avanco").value("ON_CORRECT_ANSWER"))
                .andExpect(jsonPath("$.exercicios[*].id").value(contains(10, 11)))
                .andExpect(jsonPath("$.exercicios[0].respostaEsperada").doesNotExist())
                .andExpect(jsonPath("$.progresso.status").value("NOT_STARTED"))
                .andExpect(content().string(not(containsString(GABARITO_10))))
                .andExpect(content().string(not(containsString("correta"))))
                .andExpect(content().string(not(containsString("senhaHash"))));
    }

    @Test
    void parametrosDaRequisicaoNaoAlteramORoteiro() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/licoes/1/interativa").session(sessao(ana))
                        .param("inicio", "fim").param("roteiro", "{\"cenas\":[]}").param("cenas", "x"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roteiro.inicio").value("abertura"))
                .andExpect(jsonPath("$.roteiro.cenas.length()").value(4));
    }

    @Test
    void licaoInexistenteNaoPublicadaOuLegadaResponde404() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/licoes/404/interativa").session(sessao(ana))).andExpect(status().isNotFound());

        licao(2L, "<p>Lição em HTML</p>");
        mvc.perform(get("/api/licoes/2/interativa").session(sessao(ana)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("esta lição não é interativa"));

        curso.setPublicado(false);
        mvc.perform(get("/api/licoes/1/interativa").session(sessao(ana))).andExpect(status().isNotFound());
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isNotFound());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void adminPreVisualizaCursoNaoPublicado() throws Exception {
        curso.setPublicado(false);
        Usuario adm = admin("adm");
        mvc.perform(get("/api/licoes/1/interativa").session(sessao(adm))).andExpect(status().isOk());
    }

    @Test
    void roteiroQueFicouInvalidoResponde409SemDetalhes() throws Exception {
        Usuario ana = aluno("ana");
        when(exercicios.findById(11L)).thenReturn(Optional.empty()); // exercício excluído depois do roteiro salvo
        mvc.perform(get("/api/licoes/1/interativa").session(sessao(ana)))
                .andExpect(status().isConflict())
                .andExpect(content().string(not(containsString("11"))));
    }

    // ---------- respostas ----------

    @Test
    void respostaCorretaLiberaAProximaCena() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        avancar(s, "abertura").andExpect(jsonPath("$.cenaAtual").value("desafio1"));
        responder(s, "desafio1", "OPCAO-SECRETA-B")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correto").value(true))
                .andExpect(jsonPath("$.proximaCena").value("desafio2"));
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("desafio2"));
    }

    @Test
    void respostaIncorretaNaoLiberaNemRevelaGabarito() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        avancar(s, "abertura");
        responder(s, "desafio1", "A")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.proximaCena").doesNotExist())
                .andExpect(content().string(not(containsString(GABARITO_10))));
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("desafio1"));
    }

    @Test
    void clienteNaoDeterminaResultadoNemEscolheExercicioOuRegra() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        avancar(s, "abertura");
        // "verdadeiro" é o gabarito do exercício 11, mas a cena desafio1 aponta para o 10 no roteiro do servidor
        mvc.perform(post("/api/licoes/1/interativa/respostas").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cenaId\":\"desafio1\",\"resposta\":\"verdadeiro\",\"correto\":true,"
                                + "\"exercicioId\":11,\"tipo\":\"TRUE_FALSE\",\"regra\":\"MULTIPLE_CHOICE\",\"proximaCena\":\"fim\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.proximaCena").doesNotExist());
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("desafio1"));
    }

    @Test
    void cenaQueNaoEExercicioOuInexistenteResponde400() throws Exception {
        Usuario ana = aluno("ana");
        for (String cena : new String[]{"abertura", "fim", "nao-existe"}) {
            mvc.perform(post("/api/licoes/1/interativa/respostas").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"cenaId\":\"" + cena + "\",\"resposta\":\"x\"}"))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/licoes/1/interativa/respostas").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resposta\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void respostaNaoPodeSerRegistradaEmNomeDeOutroUsuario() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        MockHttpSession s = sessao(ana);
        avancar(s, "abertura");
        mvc.perform(post("/api/licoes/1/interativa/respostas").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cenaId\":\"desafio1\",\"resposta\":\"opcao-secreta-b\",\"usuarioId\":" + bia.getId() + "}"))
                .andExpect(status().isOk());
        verify(usuarios, atLeastOnce()).travarParaAtualizacao(ana.getId());
        verify(usuarios, never()).travarParaAtualizacao(bia.getId());
        verify(progressos, atLeastOnce()).saveAndFlush(argThat(p -> p.getUsuario() == ana && p.getStatus() == ProgressStatus.IN_PROGRESS));
        verify(progressos, never()).concluirSeAberto(anyLong(), anyInt(), any(), any());
    }

    @Test
    void respostaEmLicaoConcluidaNaoReabre() throws Exception {
        Usuario ana = aluno("ana");
        Progresso p = concluido(ana, 25);
        mvc.perform(post("/api/licoes/1/interativa/respostas").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cenaId\":\"desafio1\",\"resposta\":\"A\"}"))
                .andExpect(status().isOk());
        assertThat(p.getStatus()).isEqualTo(ProgressStatus.COMPLETED);
        assertThat(p.getPontuacao()).isEqualTo(25);
    }

    // ---------- conclusão ----------

    @Test
    void conclusaoValidaConcedeAXpPrevistaPeloServidor() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = percorrida(ana);
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("fim"));
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.concluida").value(true))
                .andExpect(jsonPath("$.jaConcluida").value(false))
                .andExpect(jsonPath("$.xpConcedido").value(25))
                .andExpect(jsonPath("$.saldoXp").value(75));
        verify(progressos).concluirSeAberto(anyLong(), eq(25), any(), eq(ProgressStatus.COMPLETED));
        verify(usuarios).adicionarSaldo(eq(ana.getId()), eq(25), eq(0), any());
    }

    @Test
    void clienteNaoInformaPontuacaoNemConclusao() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":[],\"concluida\":true,\"status\":\"COMPLETED\",\"pontuacao\":9999,"
                                + "\"xp\":9999,\"xpConcedido\":9999,\"usuarioId\":1}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.concluida").value(false))
                .andExpect(jsonPath("$.xpConcedido").value(0))
                .andExpect(jsonPath("$.cenasPendentes").value(contains("abertura", "desafio1", "desafio2")));
        verify(progressos, never()).concluirSeAberto(anyLong(), anyInt(), any(), any());
        verify(progressos, never()).saveAndFlush(any());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
        assertThat(ana.getPontos()).isEqualTo(50);
    }

    @Test
    void conclusaoComRespostaErradaNaoConclui() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = percorrida(ana);
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "falso")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.cenasPendentes.length()").value(1))
                .andExpect(jsonPath("$.cenasPendentes[0]").value("desafio2"))
                .andExpect(content().string(not(containsString(GABARITO_11))));
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void repeticaoDaConclusaoNaoConcedeXpDeNovo() throws Exception {
        Usuario ana = aluno("ana");
        concluido(ana, 25);
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jaConcluida").value(true))
                .andExpect(jsonPath("$.xpConcedido").value(0))
                .andExpect(jsonPath("$.xpDaLicao").value(25));
        verify(progressos, never()).concluirSeAberto(anyLong(), anyInt(), any(), any());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void conclusaoPerdidaNoCompareAndSetNaoConcedeXp() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = percorrida(ana);
        when(progressos.concluirSeAberto(anyLong(), anyInt(), any(), any())).thenReturn(0);
        when(progressos.findById(anyLong())).thenAnswer(inv -> {
            Progresso p = new Progresso();
            p.setStatus(ProgressStatus.COMPLETED);
            p.setPontuacao(25);
            return Optional.of(p);
        });
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jaConcluida").value(true))
                .andExpect(jsonPath("$.xpConcedido").value(0));
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void respostasRepetidasOuDeCenaInvalidaRespondem400() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":[{\"cenaId\":\"desafio1\",\"resposta\":\"opcao-secreta-b\"},"
                                + "{\"cenaId\":\"desafio1\",\"resposta\":\"opcao-secreta-b\"}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":[{\"cenaId\":\"fim\",\"resposta\":\"x\"}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":\"x\"}"))
                .andExpect(status().isBadRequest());
        // {} é um pedido válido (respostas opcionais desde a Fase 03.2); sem percurso, 422
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnprocessableEntity());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    // ---------- percurso (Fase 03.1) ----------

    @Test
    void percursoComecaNoInicioEAvancoSegueORoteiro() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("abertura"));
        avancar(s, "abertura")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cenaAtual").value("desafio1"))
                .andExpect(jsonPath("$.podeConcluir").value(false))
                .andExpect(jsonPath("$.revisao").value(false));
    }

    @Test
    void avancoForaDeOrdemOuEmExercicioOuNoFimResponde409() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        avancar(s, "desafio2").andExpect(status().isConflict());
        avancar(s, "fim").andExpect(status().isConflict());
        avancar(s, "abertura").andExpect(status().isOk());
        avancar(s, "abertura").andExpect(status().isConflict()); // repetição não pula cenas
        avancar(s, "desafio1").andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value(containsString("resposta correta")));
        avancar(s, "nao-existe").andExpect(status().isBadRequest());
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("desafio1"));
        mvc.perform(post("/api/licoes/1/interativa/avanco").contentType(MediaType.APPLICATION_JSON).content("{\"cenaId\":\"abertura\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void respostaForaDeOrdemResponde409SemCorrigir() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        responder(s, "desafio1", GABARITO_10).andExpect(status().isConflict());   // ainda na abertura
        avancar(s, "abertura");
        responder(s, "desafio2", GABARITO_11).andExpect(status().isConflict())   // pula o desafio1
                .andExpect(content().string(not(containsString("correto"))));
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("desafio1"));
    }

    @Test
    void respostasCorretasSemPercursoNaoConcluem() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.cenasPendentes").value(contains("abertura", "desafio1", "desafio2")));
        verify(progressos, never()).concluirSeAberto(anyLong(), anyInt(), any(), any());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void percursoDeOutraSessaoNaoServeDeProva() throws Exception {
        Usuario ana = aluno("ana");
        percorrida(ana);
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isUnprocessableEntity());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void roteiroAlteradoNoMeioDoPercursoRecomeca() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        avancar(s, "abertura");
        licao.setConteudo(ROTEIRO.replace("\"texto\":\"Olá!\"", "\"texto\":\"Olá de novo!\""));
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").value("abertura"));
        responder(s, "desafio1", GABARITO_10).andExpect(status().isConflict());
    }

    @Test
    void licaoNarrativaExigePercursoParaConcluir() throws Exception {
        Usuario ana = aluno("ana");
        licao.setConteudo("""
                {"formato":"quebracodigo.roteiro","versao":1,"id":"historia","inicio":"n1","cenas":[
                  {"id":"n1","tipo":"NARRATION","texto":"Era uma vez","avanco":"AUTO","proxima":"fim"},
                  {"id":"fim","tipo":"END"}]}""");
        MockHttpSession s = sessao(ana);
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":[]}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.cenasPendentes[0]").value("n1"));
        avancar(s, "n1").andExpect(jsonPath("$.podeConcluir").value(true));
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"respostas\":[]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.concluida").value(true))
                .andExpect(jsonPath("$.xpConcedido").value(0));
        verify(progressos).concluirSeAberto(anyLong(), eq(0), any(), eq(ProgressStatus.COMPLETED));
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void licaoConcluidaEstaEmRevisaoSemPercurso() throws Exception {
        Usuario ana = aluno("ana");
        concluido(ana, 25);
        MockHttpSession s = sessao(ana);
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(jsonPath("$.cenaAtual").doesNotExist());
        avancar(s, "abertura").andExpect(status().isOk()).andExpect(jsonPath("$.revisao").value(true));
        verify(progressos, never()).save(any());
        verify(progressos, never()).saveAndFlush(any());
    }

    @Test
    void roteiroInvalidoNaoTemPercursoNemConclusao() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        ex11.setRespostaEsperada(null); // exercício referenciado ficou sem gabarito (ex.: gravado direto no banco)
        mvc.perform(get("/api/licoes/1/interativa").session(s)).andExpect(status().isConflict());
        avancar(s, "abertura").andExpect(status().isConflict());
        mvc.perform(post("/api/licoes/1/interativa/conclusao").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content(respostas("opcao-secreta-b", "verdadeiro")))
                .andExpect(status().isConflict());
        verify(usuarios, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }

    @Test
    void roteiroSoComEndNaoPodeSerGravado() throws Exception {
        MockHttpSession s = sessao(admin("adm"));
        mvc.perform(put("/api/licoes/1/roteiro").session(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"formato\":\"quebracodigo.roteiro\",\"versao\":1,\"id\":\"x\",\"inicio\":\"fim\","
                                + "\"cenas\":[{\"id\":\"fim\",\"tipo\":\"END\"}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[0]").value(containsString("antes do END")));
        verify(licoes, never()).save(any());
    }

    // ---------- gerenciamento (ADMIN) ----------

    @Test
    void somenteAdminLeOuGravaRoteiro() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/licoes/1/roteiro").session(sessao(ana))).andExpect(status().isForbidden());
        mvc.perform(put("/api/licoes/1/roteiro").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON).content(ROTEIRO))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/licoes/1/roteiro").contentType(MediaType.APPLICATION_JSON).content(ROTEIRO))
                .andExpect(status().isUnauthorized());
        verify(licoes, never()).save(any());
    }

    @Test
    void adminGravaRoteiroValidoNormalizado() throws Exception {
        Usuario adm = admin("adm");
        licao.setConteudo(null);
        mvc.perform(put("/api/licoes/1/roteiro").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON).content(ROTEIRO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cenas[1].avanco").value("ON_CORRECT_ANSWER"));
        verify(licoes).save(argThat(l -> l.getConteudo().contains("\"formato\":\"quebracodigo.roteiro\"")
                && l.getConteudo().contains("ON_CORRECT_ANSWER")));
    }

    @Test
    void roteiroInvalidoNaoEGravadoEListaOsErros() throws Exception {
        Usuario adm = admin("adm");
        String comGabarito = ROTEIRO.replace("\"exercicioId\":10,", "\"exercicioId\":10,\"resposta\":\"B\",");
        mvc.perform(put("/api/licoes/1/roteiro").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON).content(comGabarito))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("roteiro inválido"))
                .andExpect(jsonPath("$.erros[0]").value(containsString("campo não permitido")));
        // mesmo validador na rota genérica de lições
        mvc.perform(put("/api/licoes/1").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"x\",\"conteudo\":" + com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                                .writeValueAsString(ROTEIRO.replace("\"versao\":1", "\"versao\":9")) + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[0]").value(containsString("versão")));
        verify(licoes, never()).save(any());
    }

    @Test
    void adminVeConteudoEValidacaoDoRoteiro() throws Exception {
        Usuario adm = admin("adm");
        mvc.perform(get("/api/licoes/1/roteiro").session(sessao(adm)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.interativa").value(true))
                .andExpect(jsonPath("$.valido").value(true));
    }

    // ---------- compatibilidade com o legado ----------

    @Test
    void rotaLegadaNaoEntregaRoteiroComoHtml() throws Exception {
        Usuario ana = aluno("ana");
        licao(2L, "<p>Lição em HTML</p>");
        mvc.perform(get("/api/licoes/1").session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.interativa").value(true))
                .andExpect(jsonPath("$.conteudo").doesNotExist());
        mvc.perform(get("/api/licoes/2").session(sessao(ana)))
                .andExpect(jsonPath("$.interativa").value(false))
                .andExpect(jsonPath("$.conteudo").value("<p>Lição em HTML</p>"));
    }

    @Test
    void syncLegadoNaoAceitaPontuacaoNemConclusaoNemLicaoInterativa() throws Exception {
        Usuario ana = aluno("ana");
        licao(2L, "<p>HTML</p>");
        mvc.perform(post("/api/progresso/sync").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"licaoId\":2,\"pontuacao\":999}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/progresso/sync").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"licaoId\":2,\"status\":\"COMPLETED\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/progresso/sync").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"licaoId\":1,\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isConflict());
        verify(progressos, never()).save(any());
        verify(progressos, never()).saveAndFlush(any());
    }

    @Test
    void syncLegadoNaoReabreLicaoConcluida() throws Exception {
        Usuario ana = aluno("ana");
        Licao html = licao(2L, "<p>HTML</p>");
        Progresso p = new Progresso();
        ReflectionTestUtils.setField(p, "id", 5L);
        p.setUsuario(ana);
        p.setLicao(html);
        p.setStatus(ProgressStatus.COMPLETED);
        p.setPercentual(100);
        when(progressos.findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(ana.getId(), 2L)).thenReturn(Optional.of(p));
        mvc.perform(post("/api/progresso/sync").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"licaoId\":2,\"status\":\"NOT_STARTED\",\"percentual\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.percentual").value(100));
    }

    @Test
    void premioDeJogoNaoTocaEmProgressoDeLicao() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/gamification/award").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addPontos\":10,\"licaoId\":1,\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk());
        verifyNoInteractions(progressos);
    }
}
