package br.com.user.api;

import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Entradas malformadas recebem 4xx coerente, e erros internos não vazam mensagens do banco ou da exceção. */
class ErrosHttpTest extends ApiTestSupport {

    @Test
    void jsonMalformadoResponde400SemDetalhesDoParser() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\": 10,"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("com.fasterxml"))))
                .andExpect(content().string(not(containsString("JSON parse"))));
        verify(usuarios, never()).save(any());
    }

    @Test
    void tipoErradoNoCorpoResponde400() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":\"muitos\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":99999999999}"))
                .andExpect(status().isBadRequest());
        verify(usuarios, never()).save(any());
    }

    @Test
    void idNaoNumericoNaRotaResponde400() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/cursos/abc").session(sessao(ana))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/progresso/usuario/1%20OR%201=1").session(sessao(ana))).andExpect(status().isBadRequest());
        verify(progressos, never()).findByUsuarioId(anyLong());
    }

    @Test
    void metodoNaoMapeadoResponde405() throws Exception {
        Usuario adm = admin("adm");
        mvc.perform(patch("/api/usuarios/1").session(sessao(adm))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"ADMIN\"}"))
                .andExpect(status().isMethodNotAllowed());
        verify(usuarios, never()).save(any());
    }

    /** Requisição "simples" (form/text) é o que um site de terceiros consegue enviar sem preflight de CORS. */
    @Test
    void corpoQueNaoEJsonResponde415ENaoAlteraEstado() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.TEXT_PLAIN).content("{\"addPontos\":300}"))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(post("/api/progresso/sync").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED).content("licaoId=1&status=COMPLETED"))
                .andExpect(status().isUnsupportedMediaType());
        verify(usuarios, never()).save(any());
        verify(progressos, never()).save(any());
    }

    @Test
    void erroInternoNaoRevelaMensagemDaExcecao() throws Exception {
        Usuario ana = aluno("ana");
        when(cursos.findAll()).thenThrow(new IllegalStateException("senha_hash=$2a$10$abc reset_token=tok-123"));

        mvc.perform(get("/api/cursos").session(sessao(ana)))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error").exists())
                .andExpect(content().string(not(containsString("tok-123"))))
                .andExpect(content().string(not(containsString("senha_hash"))));
    }

    @Test
    void erroDeBancoNaoRevelaValoresNemGabarito() throws Exception {
        Usuario ana = aluno("ana");
        when(exercicios.findById(5L)).thenThrow(new DataIntegrityViolationException(
                "Key (email)=(ana@privado.test) already exists; resposta_esperada='gabarito secreto'"));

        mvc.perform(post("/api/exercicios/5/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"x\"}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().string(not(containsString("@privado.test"))))
                .andExpect(content().string(not(containsString("gabarito secreto"))));
    }

    @Test
    void respostaGrandeDemaisResponde400() throws Exception {
        Usuario ana = aluno("ana");
        String enorme = "a".repeat(10_001);
        mvc.perform(post("/api/exercicios/5/responder").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"resposta\":\"" + enorme + "\"}"))
                .andExpect(status().isBadRequest());
        verify(exercicios, never()).findById(anyLong());
    }
}
