package br.com.user.api;

import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ExerciseType;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ExercicioSecurityTest extends ApiTestSupport {

    private static final String GABARITO = "Ola, gabarito secreto";

    private Exercicio exercicio(long id, ExerciseType tipo, String esperada) {
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", 1L);
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", id);
        e.setLicao(l);
        e.setTipo(tipo);
        e.setEnunciado("Imprima a saudação");
        e.setDados("{\"dica\":\"use print\"}");
        e.setRespostaEsperada(esperada);
        when(exercicios.findById(id)).thenReturn(Optional.of(e));
        return e;
    }

    @Test
    void listagensDoAlunoNaoIncluemOGabarito() throws Exception {
        Usuario ana = aluno("ana");
        Exercicio e = exercicio(5L, ExerciseType.CODE, GABARITO);
        when(exercicios.findByLicaoId(1L)).thenReturn(List.of(e));
        when(exercicios.findAll()).thenReturn(List.of(e));

        for (String rota : List.of("/api/exercicios/licao/1", "/api/exercicios")) {
            mvc.perform(get(rota).session(sessao(ana)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value(5))
                    .andExpect(jsonPath("$[0].enunciado").value("Imprima a saudação"))
                    .andExpect(jsonPath("$[0].dados").exists())
                    .andExpect(jsonPath("$[0].respostaEsperada").doesNotExist())
                    .andExpect(content().string(not(containsString(GABARITO))));
        }
    }

    @Test
    void respostaCorretaEValidadaNoServidor() throws Exception {
        Usuario ana = aluno("ana");
        exercicio(5L, ExerciseType.CODE, "linha 1\r\nlinha 2  \n");

        mvc.perform(post("/api/exercicios/5/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resposta\":\"linha 1\\nlinha 2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercicioId").value(5))
                .andExpect(jsonPath("$.correto").value(true));
    }

    @Test
    void respostaErradaNaoRevelaOGabarito() throws Exception {
        Usuario ana = aluno("ana");
        exercicio(5L, ExerciseType.CODE, GABARITO);

        mvc.perform(post("/api/exercicios/5/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resposta\":\"ola, gabarito secreto\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correto").value(false))
                .andExpect(jsonPath("$.respostaEsperada").doesNotExist())
                .andExpect(content().string(not(containsString(GABARITO))));
    }

    @Test
    void multiplaEscolhaIgnoraMaiusculas() throws Exception {
        Usuario ana = aluno("ana");
        exercicio(6L, ExerciseType.MULTIPLE_CHOICE, "B");

        mvc.perform(post("/api/exercicios/6/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\" b \"}"))
                .andExpect(jsonPath("$.correto").value(true));
        mvc.perform(post("/api/exercicios/6/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"c\"}"))
                .andExpect(jsonPath("$.correto").value(false));
    }

    @Test
    void exercicioSemGabaritoNuncaEAceito() throws Exception {
        Usuario ana = aluno("ana");
        exercicio(7L, ExerciseType.CODE, null);

        mvc.perform(post("/api/exercicios/7/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correto").value(false));
    }

    @Test
    void responderExigeSessaoECorpoValido() throws Exception {
        Usuario ana = aluno("ana");
        exercicio(5L, ExerciseType.CODE, GABARITO);

        mvc.perform(post("/api/exercicios/5/responder")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"x\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/exercicios/5/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/exercicios/404/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"x\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void gabaritoSoAparecaNaRotaDeAdmin() throws Exception {
        Usuario ana = aluno("ana");
        Usuario adm = admin("adm");
        Exercicio e = exercicio(5L, ExerciseType.CODE, GABARITO);
        when(exercicios.findAll()).thenReturn(List.of(e));

        mvc.perform(get("/api/exercicios/admin").session(sessao(ana)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/exercicios/admin").session(sessao(adm)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].respostaEsperada").value(GABARITO));
    }
}
