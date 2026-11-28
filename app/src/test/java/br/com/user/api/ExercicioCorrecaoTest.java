package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ExerciseType;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Regras de correção de CODE equivalentes às do course.js antes da Fase 01:
 * código esperado = dados.codigoInicial (ou dados.code; na falta, respostaEsperada),
 * saída esperada = respostaEsperada. JS/TS (executados no navegador) conferem saída e código;
 * as demais linguagens conferem só o código.
 */
class ExercicioCorrecaoTest extends ApiTestSupport {

    private long seq = 100;

    private Exercicio exercicio(String linguagem, String dados, String esperada) {
        Curso c = new Curso();
        c.setCodigo(linguagem);
        c.setTitulo("Curso de " + linguagem);
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", 1L);
        l.setCurso(c);
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", ++seq);
        e.setLicao(l);
        e.setTipo(ExerciseType.CODE);
        e.setEnunciado("Exercício");
        e.setDados(dados);
        e.setRespostaEsperada(esperada);
        when(exercicios.findById(e.getId())).thenReturn(Optional.of(e));
        return e;
    }

    private ResultActions responder(Usuario u, Exercicio e, String json) throws Exception {
        return mvc.perform(post("/api/exercicios/" + e.getId() + "/responder").session(sessao(u))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void pythonComCodigoInicialConfereOCodigoEExibeASaidaSoNoAcerto() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("python", "{\"codigoInicial\":\"print(\\\"Olá\\\")\"}", "Olá");

        responder(ana, e, "{\"resposta\":\"print(\\\"Olá\\\")\\n\"}")
                .andExpect(jsonPath("$.correto").value(true))
                .andExpect(jsonPath("$.saida").value("Olá"));
        // Regressão da Fase 01: enviar a saída como se fosse o código não pode ser aceito
        responder(ana, e, "{\"resposta\":\"Olá\"}")
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.saida").doesNotExist());
    }

    @Test
    void pythonSemCodigoInicialConfereComARespostaEsperada() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("python", null, "print(1)");
        responder(ana, e, "{\"resposta\":\"print(1)\"}").andExpect(jsonPath("$.correto").value(true));
        responder(ana, e, "{\"resposta\":\"print(2)\"}").andExpect(jsonPath("$.correto").value(false));
    }

    @Test
    void outrasLinguagensIgnoramASaidaEnviadaPeloCliente() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("java", "{\"codigoInicial\":\"System.out.println(1);\"}", "1");
        responder(ana, e, "{\"resposta\":\"qualquer coisa\",\"saida\":\"1\"}")
                .andExpect(jsonPath("$.correto").value(false));
    }

    @Test
    void javascriptExigeSaidaECodigoEsperados() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("javascript", "{\"codigoInicial\":\"console.log(2+2)\"}", "4");

        responder(ana, e, "{\"resposta\":\"console.log(2+2)\",\"saida\":\"4\"}")
                .andExpect(jsonPath("$.correto").value(true))
                .andExpect(jsonPath("$.saida").value("4"));
        responder(ana, e, "{\"resposta\":\"console.log(2+2)\",\"saida\":\"5\"}")
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.mensagem").value(containsString("Saída")));
        responder(ana, e, "{\"resposta\":\"console.log(4)\",\"saida\":\"4\"}")
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.mensagem").value(containsString("Código")));
    }

    @Test
    void javascriptSemCodigoInicialConfereSoASaida() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("typescript", null, "Olá, Quebra Codigo!");
        responder(ana, e, "{\"resposta\":\"console.log('Olá, Quebra Codigo!')\",\"saida\":\"Olá, Quebra Codigo!\"}")
                .andExpect(jsonPath("$.correto").value(true));
    }

    @Test
    void javascriptSemSaidaNaoCaiNaRegraDasOutrasLinguagens() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("javascript", "{\"codigoInicial\":\"console.log(2+2)\"}", "4");
        // o código esperado é público (dados); sem a saída o cliente não pode pular a conferência da saída
        responder(ana, e, "{\"resposta\":\"console.log(2+2)\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void linguagemVemDoCursoNoServidorMesmoSemCodigo() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio(null, null, "4");
        e.getLicao().getCurso().setTitulo("JavaScript");
        responder(ana, e, "{\"resposta\":\"4\"}").andExpect(status().isBadRequest());
    }

    @Test
    void respostaErradaNuncaTrazOGabarito() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("javascript", null, "gabarito-xyz");
        responder(ana, e, "{\"resposta\":\"console.log(1)\",\"saida\":\"1\"}")
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(content().string(not(containsString("gabarito-xyz"))));
    }

    @Test
    void dadosPublicosNaoTrazemMarcadoresDeGabarito() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio("python",
                "{\"codigoInicial\":\"print()\",\"resposta\":\"B\",\"gabarito\":\"B\","
                        + "\"alternativas\":[{\"texto\":\"A\",\"correta\":false},{\"texto\":\"B\",\"correta\":true,\"isCorrect\":true}],"
                        + "\"testes\":{\"expectedOutput\":\"42\",\"entrada\":\"1\"}}",
                "B");
        e.setTipo(ExerciseType.MULTIPLE_CHOICE);
        when(exercicios.findByLicaoId(1L)).thenReturn(List.of(e));

        mvc.perform(get("/api/exercicios/licao/1").session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].dados").value(containsString("codigoInicial")))
                .andExpect(jsonPath("$[0].dados").value(containsString("alternativas")))
                .andExpect(jsonPath("$[0].dados").value(containsString("\"entrada\"")))
                .andExpect(jsonPath("$[0].dados").value(not(containsString("correta"))))
                .andExpect(jsonPath("$[0].dados").value(not(containsString("isCorrect"))))
                .andExpect(jsonPath("$[0].dados").value(not(containsString("gabarito"))))
                .andExpect(jsonPath("$[0].dados").value(not(containsString("\"resposta\""))))
                .andExpect(jsonPath("$[0].dados").value(not(containsString("expectedOutput"))));
    }
}
