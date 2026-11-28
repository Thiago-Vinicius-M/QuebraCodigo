package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.enums.ExerciseType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Exercícios usados por cenas EXERCISE não podem ser excluídos, movidos nem ficar sem gabarito. */
class ExercicioIntegridadeTest extends ApiTestSupport {

    static final String ROTEIRO = """
            {"formato":"quebracodigo.roteiro","versao":1,"id":"seq","inicio":"a","cenas":[
              {"id":"a","tipo":"NARRATION","texto":"Olá","avanco":"AUTO","proxima":"d1"},
              {"id":"d1","tipo":"EXERCISE","exercicioId":10,"proxima":"fim"},
              {"id":"fim","tipo":"END"}]}""";

    MockHttpSession admin;
    Licao interativa, legada, outra;
    Exercicio usado, livre, doLegado;

    @BeforeEach
    void dados() {
        admin = sessao(admin("adm"));
        Curso c = new Curso();
        ReflectionTestUtils.setField(c, "id", 3L);
        c.setCodigo("logica");
        interativa = licao(1L, "Sequência", ROTEIRO);
        legada = licao(2L, "HTML antigo", "<p>conteúdo legado</p>");
        outra = licao(4L, "Outra", null);
        usado = exercicio(10L, interativa, ExerciseType.MULTIPLE_CHOICE, "B");
        livre = exercicio(12L, interativa, ExerciseType.MULTIPLE_CHOICE, "C"); // mesma lição, fora do roteiro
        doLegado = exercicio(20L, legada, ExerciseType.MULTIPLE_CHOICE, "A");
    }

    private Licao licao(long id, String titulo, String conteudo) {
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", id);
        l.setTitulo(titulo);
        l.setConteudo(conteudo);
        when(licoes.findById(id)).thenReturn(Optional.of(l));
        return l;
    }

    private Exercicio exercicio(long id, Licao l, ExerciseType tipo, String esperada) {
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", id);
        e.setLicao(l);
        e.setTipo(tipo);
        e.setEnunciado("Enunciado " + id);
        e.setRespostaEsperada(esperada);
        when(exercicios.findById(id)).thenReturn(Optional.of(e));
        return e;
    }

    private String json(long licaoId, String tipo, String resposta, String dados) {
        return "{\"licaoId\":" + licaoId + ",\"tipo\":\"" + tipo + "\",\"enunciado\":\"Novo enunciado\","
                + "\"respostaEsperada\":" + (resposta == null ? "null" : "\"" + resposta + "\"")
                + ",\"dados\":" + (dados == null ? "null" : "\"" + dados.replace("\"", "\\\"") + "\"") + "}";
    }

    @Test
    void exclusaoDeExercicioReferenciadoResponde409ComExplicacao() throws Exception {
        mvc.perform(delete("/api/exercicios/10").session(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value(containsString("cena 'd1'")))
                .andExpect(jsonPath("$.error").value(containsString("Sequência")))
                .andExpect(jsonPath("$.error").value(containsString("altere o roteiro")));
        verify(exercicios, never()).delete(any());
        verify(exercicios, never()).deleteById(any());
    }

    @Test
    void moverExercicioReferenciadoParaOutraLicaoResponde409() throws Exception {
        mvc.perform(put("/api/exercicios/10").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json(4L, "MULTIPLE_CHOICE", "B", null)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value(containsString("outra lição")));
        assertThat(usado.getLicao()).isSameAs(interativa);
        verify(exercicios, never()).save(any());
    }

    @Test
    void deixarExercicioReferenciadoSemGabaritoResponde409() throws Exception {
        // PUT parcial: sem respostaEsperada, a semântica antiga apagaria o gabarito em silêncio
        mvc.perform(put("/api/exercicios/10").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enunciado\":\"só o texto\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value(containsString("sem resposta configurada")));
        assertThat(usado.getRespostaEsperada()).isEqualTo("B");
        assertThat(usado.getEnunciado()).isEqualTo("Enunciado 10");
        verify(exercicios, never()).save(any());
    }

    @Test
    void alteracaoLegitimaDeExercicioReferenciadoEPermitida() throws Exception {
        mvc.perform(put("/api/exercicios/10").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json(1L, "TRUE_FALSE", "verdadeiro", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.respostaEsperada").value("verdadeiro"))
                .andExpect(jsonPath("$.enunciado").value("Novo enunciado"));
        assertThat(usado.getTipo()).isEqualTo(ExerciseType.TRUE_FALSE);
    }

    @Test
    void codeReferenciadoPodeTerGabaritoSoNoCodigoDeReferencia() throws Exception {
        mvc.perform(put("/api/exercicios/10").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json(1L, "CODE", null, "{\"codigoInicial\":\"escreva(1)\"}")))
                .andExpect(status().isOk());
        mvc.perform(put("/api/exercicios/10").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json(1L, "CODE", null, "{\"dica\":\"sem código\"}")))
                .andExpect(status().isConflict());
    }

    @Test
    void exercicioNaoReferenciadoPodeSerExcluidoEMovido() throws Exception {
        mvc.perform(put("/api/exercicios/12").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json(4L, "MULTIPLE_CHOICE", null, null)))
                .andExpect(status().isOk());
        assertThat(livre.getLicao()).isSameAs(outra);
        mvc.perform(delete("/api/exercicios/12").session(admin)).andExpect(status().isOk());
        verify(exercicios).delete(livre);
    }

    @Test
    void exercicioDeLicaoLegadaSegueAsRegrasDeAntes() throws Exception {
        mvc.perform(put("/api/exercicios/20").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enunciado\":\"novo\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.respostaEsperada").doesNotExist()); // PUT continua substituindo (comportamento antigo)
        mvc.perform(delete("/api/exercicios/20").session(admin)).andExpect(status().isOk());
        verify(exercicios).delete(doLegado);
    }

    @Test
    void referenciaEmRoteiroJaInvalidoTambemProtege() throws Exception {
        interativa.setConteudo(ROTEIRO.replace("\"versao\":1", "\"versao\":9"));
        mvc.perform(delete("/api/exercicios/10").session(admin)).andExpect(status().isConflict());
        verify(exercicios, never()).delete(any());
    }

    @Test
    void exclusaoDeIdInexistenteContinuaSemErro() throws Exception {
        mvc.perform(delete("/api/exercicios/999").session(admin)).andExpect(status().isOk());
    }

    @Test
    void alunoContinuaSemAcessoAoGerenciamento() throws Exception {
        MockHttpSession s = sessao(aluno("ana"));
        mvc.perform(delete("/api/exercicios/12").session(s)).andExpect(status().isForbidden());
        mvc.perform(put("/api/exercicios/12").session(s).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        verify(exercicios, never()).delete(any());
        verify(exercicios, never()).save(any());
    }
}
