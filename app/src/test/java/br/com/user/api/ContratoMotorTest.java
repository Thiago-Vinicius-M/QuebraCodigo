package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ExerciseType;
import br.com.user.model.enums.ProgressStatus;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.RequestBuilder;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Contrato público do motor (docs/motor-licoes/contratos-api.md): nomes exatos dos campos de cada resposta,
 * campos por tipo de cena e formato dos erros. Falha se um campo for renomeado, removido ou acrescentado.
 */
class ContratoMotorTest extends ApiTestSupport {

    static final String ROTEIRO = """
            {"formato":"quebracodigo.roteiro","versao":1,"id":"logica-01","inicio":"abertura","cenas":[
              {"id":"abertura","tipo":"NARRATION","texto":"Olá!","avanco":"AUTO","proxima":"robo",
               "recursos":[{"tipo":"IMAGE","ref":"/img/licoes/robo.png","descricao":"Robô acenando"},
                           {"tipo":"AUDIO","ref":"/audio/licoes/oi.mp3"}]},
              {"id":"robo","tipo":"DIALOGUE","personagem":"robo","texto":"Vamos programar?","avanco":"ON_INTERACTION","proxima":"toque"},
              {"id":"toque","tipo":"INTERACTION","texto":"Toque no robô","avanco":"ON_INTERACTION","proxima":"desafio"},
              {"id":"desafio","tipo":"EXERCISE","texto":"Qual vem primeiro?","exercicioId":10,"proxima":"fim"},
              {"id":"fim","tipo":"END","texto":"Parabéns!"}
            ]}""";

    final ObjectMapper json = new ObjectMapper();
    Curso curso;
    Licao licao;

    @BeforeEach
    void dados() {
        curso = new Curso();
        ReflectionTestUtils.setField(curso, "id", 3L);
        curso.setCodigo("logica");
        curso.setPublicado(true);
        licao = new Licao();
        ReflectionTestUtils.setField(licao, "id", 1L);
        licao.setCurso(curso);
        licao.setTitulo("Sequência");
        licao.setConteudo(ROTEIRO);
        when(licoes.findById(1L)).thenReturn(Optional.of(licao));
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", 10L);
        e.setLicao(licao);
        e.setTipo(ExerciseType.MULTIPLE_CHOICE);
        e.setEnunciado("Qual comando vem primeiro?");
        e.setRespostaEsperada("B");
        e.setDados("{\"alternativas\":[{\"id\":\"A\",\"texto\":\"Andar\"},{\"id\":\"B\",\"texto\":\"Ligar\",\"correta\":true}]}");
        when(exercicios.findById(10L)).thenReturn(Optional.of(e));
        when(progressos.concluirSeAberto(anyLong(), anyInt(), any(), any())).thenReturn(1);
    }

    private MockHttpServletResponse executar(RequestBuilder r) throws Exception {
        return mvc.perform(r).andReturn().getResponse();
    }

    private JsonNode corpo(MockHttpServletResponse r) throws Exception {
        assertThat(r.getContentType()).as("Content-Type").startsWith(MediaType.APPLICATION_JSON_VALUE);
        return json.readTree(r.getContentAsString());
    }

    private static Set<String> campos(JsonNode n) {
        Set<String> s = new TreeSet<>();
        n.fieldNames().forEachRemaining(s::add);
        return s;
    }

    private MockHttpServletResponse post(MockHttpSession s, String rota, String corpo) throws Exception {
        return executar(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/licoes/1/interativa/" + rota)
                .session(s).contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private void assertErro(MockHttpServletResponse r, int status) throws Exception {
        assertThat(r.getStatus()).isEqualTo(status);
        JsonNode b = corpo(r);
        assertThat(campos(b)).containsExactly("error");
        assertThat(b.get("error").isTextual()).isTrue();
    }

    // ---------- respostas de sucesso ----------

    @Test
    void consultaTemOsCamposDocumentados() throws Exception {
        JsonNode b = corpo(executar(get("/api/licoes/1/interativa").session(sessao(aluno("ana")))));
        assertThat(campos(b)).containsExactly("cenaAtual", "cursoId", "exercicios", "licaoId", "progresso", "roteiro", "titulo");
        assertThat(campos(b.get("roteiro"))).containsExactly("cenas", "formato", "id", "inicio", "versao");
        assertThat(campos(b.get("progresso"))).containsExactly("concluida", "percentual", "status", "xpDaLicao");
        assertThat(campos(b.get("exercicios").get(0)))
                .containsExactly("dados", "dificuldade", "enunciado", "id", "jogoId", "licaoId", "pontos", "tipo");
        assertThat(b.get("cenaAtual").asText()).isEqualTo("abertura");
        assertThat(b.get("exercicios").get(0).get("dados").isTextual()).as("dados é JSON em texto").isTrue();
    }

    @Test
    void cadaTipoDeCenaTemSoOsCamposDoSeuTipo() throws Exception {
        JsonNode cenas = corpo(executar(get("/api/licoes/1/interativa").session(sessao(aluno("ana"))))).get("roteiro").get("cenas");
        assertThat(campos(cenas.get(0))).as("NARRATION").containsExactly("avanco", "id", "proxima", "recursos", "texto", "tipo");
        assertThat(campos(cenas.get(1))).as("DIALOGUE").containsExactly("avanco", "id", "personagem", "proxima", "texto", "tipo");
        assertThat(campos(cenas.get(2))).as("INTERACTION").containsExactly("avanco", "id", "proxima", "texto", "tipo");
        assertThat(campos(cenas.get(3))).as("EXERCISE").containsExactly("avanco", "exercicioId", "id", "proxima", "texto", "tipo");
        assertThat(campos(cenas.get(4))).as("END").containsExactly("id", "texto", "tipo");

        assertThat(cenas.get(1).get("personagem").asText()).isEqualTo("robo");
        assertThat(cenas.get(3).get("avanco").asText()).isEqualTo("ON_CORRECT_ANSWER");
        JsonNode recursos = cenas.get(0).get("recursos");
        assertThat(campos(recursos.get(0))).containsExactly("descricao", "ref", "tipo");
        assertThat(campos(recursos.get(1))).as("descricao opcional é omitida").containsExactly("ref", "tipo");
        assertThat(recursos.get(1).get("tipo").asText()).isEqualTo("AUDIO");
    }

    @Test
    void nenhumaRespostaDoAlunoTrazGabarito() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        List<String> corpos = new ArrayList<>();
        corpos.add(executar(get("/api/licoes/1/interativa").session(s)).getContentAsString());
        for (String cena : new String[]{"abertura", "robo", "toque"}) corpos.add(post(s, "avanco", "{\"cenaId\":\"" + cena + "\"}").getContentAsString());
        corpos.add(post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"A\"}").getContentAsString());
        corpos.add(post(s, "conclusao", "{\"respostas\":[]}").getContentAsString());
        for (String c : corpos) {
            // chave "correta" direta ou escapada dentro de "dados" (texto JSON); "incorreta" na mensagem é legítimo
            assertThat(c).doesNotContain("respostaEsperada").doesNotContainPattern("\\\\?\"correta\\\\?\"").doesNotContain("senhaHash");
        }
    }

    @Test
    void avancoRespostaEConclusaoTemOsCamposDocumentados() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        JsonNode avanco = corpo(post(s, "avanco", "{\"cenaId\":\"abertura\"}"));
        assertThat(campos(avanco)).containsExactly("cenaAtual", "podeConcluir", "revisao");
        post(s, "avanco", "{\"cenaId\":\"robo\"}");
        post(s, "avanco", "{\"cenaId\":\"toque\"}");

        JsonNode errada = corpo(post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"A\"}"));
        assertThat(campos(errada)).as("incorreta: sem proximaCena nem saida").containsExactly("cenaId", "correto", "mensagem");
        JsonNode certa = corpo(post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"b\"}"));
        assertThat(campos(certa)).containsExactly("cenaId", "correto", "mensagem", "proximaCena");
        assertThat(certa.get("proximaCena").asText()).isEqualTo("fim");

        MockHttpServletResponse ok = post(s, "conclusao", "{\"respostas\":[{\"cenaId\":\"desafio\",\"resposta\":\"B\"}]}");
        assertThat(ok.getStatus()).isEqualTo(200);
        assertThat(campos(corpo(ok))).containsExactly("cenasPendentes", "concluida", "jaConcluida", "saldoXp", "xpConcedido", "xpDaLicao");
    }

    @Test
    void conclusaoIncompletaResponde422ComOMesmoFormato() throws Exception {
        MockHttpServletResponse r = post(sessao(aluno("ana")), "conclusao", "{\"respostas\":[]}");
        assertThat(r.getStatus()).isEqualTo(422);
        JsonNode b = corpo(r);
        assertThat(campos(b)).containsExactly("cenasPendentes", "concluida", "jaConcluida", "saldoXp", "xpConcedido", "xpDaLicao");
        assertThat(b.get("cenasPendentes")).extracting(JsonNode::asText).containsExactly("abertura", "robo", "toque", "desafio");
    }

    @Test
    void licaoConcluidaTemCenaAtualNulaEAvancoEmRevisao() throws Exception {
        Usuario ana = aluno("ana");
        Progresso p = new Progresso();
        ReflectionTestUtils.setField(p, "id", 7L);
        p.setStatus(ProgressStatus.COMPLETED);
        p.setPontuacao(10);
        when(progressos.findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(ana.getId(), 1L)).thenReturn(Optional.of(p));
        MockHttpSession s = sessao(ana);
        JsonNode b = corpo(executar(get("/api/licoes/1/interativa").session(s)));
        assertThat(b.has("cenaAtual")).isTrue();
        assertThat(b.get("cenaAtual").isNull()).isTrue();
        JsonNode fim = corpo(post(s, "avanco", "{\"cenaId\":\"fim\"}"));
        assertThat(fim.get("revisao").asBoolean()).isTrue();
        assertThat(fim.get("cenaAtual").isNull()).isTrue();
    }

    @Test
    void roteiroAdminTemOsCamposDocumentados() throws Exception {
        MockHttpSession adm = sessao(admin("adm"));
        assertThat(campos(corpo(executar(get("/api/licoes/1/roteiro").session(adm)))))
                .containsExactly("conteudo", "erros", "interativa", "licaoId", "valido");
        assertThat(campos(corpo(executar(put("/api/licoes/1/roteiro").session(adm).contentType(MediaType.APPLICATION_JSON).content(ROTEIRO)))))
                .containsExactly("cenas", "formato", "id", "inicio", "versao");
        MockHttpServletResponse invalido = executar(put("/api/licoes/1/roteiro").session(adm)
                .contentType(MediaType.APPLICATION_JSON).content(ROTEIRO.replace("\"versao\":1", "\"versao\":2")));
        assertThat(invalido.getStatus()).isEqualTo(400);
        assertThat(campos(corpo(invalido))).containsExactly("error", "erros");
    }

    /**
     * Recarregar a página no END: o cliente perdeu as respostas que tinha em memória, e responder de novo uma
     * cena já passada dá 409 (não é a cena atual). A conclusão precisa se apoiar no percurso do servidor.
     */
    @Test
    void recarregarAPaginaNoFimNaoImpedeAConclusao() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        for (String cena : new String[]{"abertura", "robo", "toque"}) post(s, "avanco", "{\"cenaId\":\"" + cena + "\"}");
        post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"B\"}");
        // "recarregou": só sabe o que o GET informa
        assertThat(corpo(executar(get("/api/licoes/1/interativa").session(s))).get("cenaAtual").asText()).isEqualTo("fim");
        assertErro(post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"B\"}"), 409);

        MockHttpServletResponse r = post(s, "conclusao", "{}");
        assertThat(r.getStatus()).isEqualTo(200);
        assertThat(corpo(r).get("concluida").asBoolean()).isTrue();
        assertThat(corpo(r).get("xpConcedido").asInt()).isEqualTo(10);
    }

    /**
     * Computador compartilhado: Ana percorre a lição e Bia faz login no mesmo navegador sem logout. O login troca
     * o id da sessão mas mantém os atributos; o percurso da Ana não pode valer para a Bia.
     */
    @Test
    void percursoDeOutroUsuarioNaMesmaSessaoNaoVale() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        MockHttpSession s = sessao(ana);
        for (String cena : new String[]{"abertura", "robo", "toque"}) post(s, "avanco", "{\"cenaId\":\"" + cena + "\"}");
        post(s, "respostas", "{\"cenaId\":\"desafio\",\"resposta\":\"B\"}");

        s.setAttribute("userId", bia.getId()); // efeito do login da Bia na mesma sessão
        s.setAttribute("username", bia.getNome());
        assertThat(corpo(executar(get("/api/licoes/1/interativa").session(s))).get("cenaAtual").asText()).isEqualTo("abertura");
        MockHttpServletResponse r = post(s, "conclusao", "{}");
        assertThat(r.getStatus()).isEqualTo(422);
        org.mockito.Mockito.verify(usuarios, org.mockito.Mockito.never()).adicionarSaldo(eq(bia.getId()), anyInt(), anyInt(), any());
    }

    // ---------- erros ----------

    @Test
    void semSessaoOuSessaoExpiradaResponde401ComCorpoJson() throws Exception {
        assertErro(executar(get("/api/licoes/1/interativa")), 401);
        MockHttpSession expirada = sessao(aluno("ana"));
        expirada.invalidate();
        assertErro(post(expirada, "avanco", "{\"cenaId\":\"abertura\"}"), 401);
    }

    @Test
    void sessaoNovaDepoisDeExpirarRecomecaOPercurso() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession antiga = sessao(ana);
        post(antiga, "avanco", "{\"cenaId\":\"abertura\"}");
        antiga.invalidate();
        MockHttpSession nova = sessao(ana); // novo login
        assertThat(corpo(executar(get("/api/licoes/1/interativa").session(nova))).get("cenaAtual").asText()).isEqualTo("abertura");
        assertErro(post(nova, "avanco", "{\"cenaId\":\"robo\"}"), 409);
    }

    @Test
    void errosDoMotorUsamOFormatoPadrao() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        assertErro(executar(get("/api/licoes/999/interativa").session(s)), 404);
        assertErro(post(s, "avanco", "{\"cenaId\":\"robo\"}"), 409);
        assertErro(post(s, "avanco", "{\"cenaId\":\"nao-existe\"}"), 400);
        assertErro(post(s, "avanco", "{}"), 400);
        assertErro(post(s, "respostas", "{\"cenaId\":\"abertura\",\"resposta\":\"x\"}"), 400);
        assertErro(post(s, "conclusao", "{\"respostas\":\"x\"}"), 400);
        assertThat(post(s, "conclusao", "{}").getStatus()).as("{} é válido; sem percurso = 422").isEqualTo(422);
        assertErro(post(s, "avanco", "{\"cenaId\":"), 400);
        assertErro(executar(get("/api/licoes/1/roteiro").session(s)), 403);
        assertErro(executar(put("/api/licoes/1/roteiro").session(sessao(admin("adm")))
                .contentType(MediaType.TEXT_PLAIN).content(ROTEIRO)), 415);
        exercicioSemGabarito();
        assertErro(executar(get("/api/licoes/1/interativa").session(s)), 409);
    }

    private void exercicioSemGabarito() {
        exercicios.findById(10L).orElseThrow().setRespostaEsperada(null);
    }
}
