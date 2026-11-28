package br.com.user.api;

import br.com.user.model.Usuario;
import br.com.user.model.enums.Role;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Tentativas de contornar as regras por rotas alternativas, identidade forjada e sessões antigas. */
class ContornoAutorizacaoTest extends ApiTestSupport {

    private void assertNenhumaEscrita() {
        verify(usuarios, never()).save(any());
        verify(usuarios, never()).deleteById(anyLong());
        verify(cursos, never()).save(any());
        verify(cursos, never()).deleteById(anyLong());
    }

    /** Prefixos públicos do UsernameFilter (/css, /js, /auth/...) combinados com "..". */
    @ParameterizedTest
    @ValueSource(strings = {
            "/css/../api/usuarios", "/js/../api/usuarios", "/img/../api/usuarios",
            "/auth/../api/usuarios", "/assets/../api/usuarios", "/css/%2e%2e/api/usuarios"
    })
    void caminhoComTravessiaNaoEPublicoSemSessao(String rota) throws Exception {
        // URI.create: envia o caminho exatamente como escrito (sem recodificar "%")
        MvcResult r = mvc.perform(get(java.net.URI.create(rota))).andReturn();
        int status = r.getResponse().getStatus();
        // Fora de /api/ o filtro redireciona para o login; o importante é não ser tratado como público
        assertThat(status).as(rota).isIn(302, 401);
        if (status == 302) assertThat(r.getResponse().getRedirectedUrl()).isEqualTo("/login.html");
        verify(usuarios, never()).findAll();
    }

    @Test
    void travessiaComSessaoDeAlunoNaoAlcancaRotaDeAdmin() throws Exception {
        Usuario ana = aluno("ana");
        MvcResult r = mvc.perform(put("/auth/../api/usuarios/" + ana.getId()).session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"ADMIN\"}"))
                .andReturn();
        assertThat(r.getResponse().getStatus()).isGreaterThanOrEqualTo(400);
        assertThat(ana.getRole()).isEqualTo(Role.USER);
        assertNenhumaEscrita();
    }

    @Test
    void variacoesDeCaminhoEMetodoNaoContornamPermissoes() throws Exception {
        Usuario ana = aluno("ana");
        String corpo = "{\"role\":\"ADMIN\",\"pontos\":999}";
        long id = ana.getId();
        var tentativas = new org.springframework.test.web.servlet.RequestBuilder[]{
                put("/api/usuarios/" + id + "/").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON).content(corpo),
                put("/API/usuarios/" + id).session(sessao(ana)).contentType(MediaType.APPLICATION_JSON).content(corpo),
                put("/api/usuarios/" + id + ";x=1").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON).content(corpo),
                // sobrescrita de método: HiddenHttpMethodFilter não está ativo, então continua sendo POST
                post("/api/usuarios/" + id).param("_method", "PUT").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON).content(corpo),
                post("/api/cursos").header("X-HTTP-Method-Override", "DELETE").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"codigo\":\"x\"}"),
                head("/api/usuarios").session(sessao(ana)),
        };
        for (var t : tentativas) {
            int status = mvc.perform(t).andReturn().getResponse().getStatus();
            assertThat(status).as("status de %s", t).isGreaterThanOrEqualTo(400);
        }
        assertThat(ana.getRole()).isEqualTo(Role.USER);
        assertThat(ana.getPontos()).isEqualTo(50);
        assertNenhumaEscrita();
    }

    @Test
    void cookieUsernameSemSessaoNaoAutentica() throws Exception {
        admin("adm");
        mvc.perform(get("/api/usuarios").cookie(new Cookie("username", "adm")))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/usuarios/sync").cookie(new Cookie("username", "adm"))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void roleELidaDoBancoACadaRequisicao() throws Exception {
        Usuario adm = admin("adm");
        MockHttpSession s = sessao(adm);
        mvc.perform(get("/api/usuarios").session(s)).andExpect(status().isOk());

        adm.setRole(Role.USER); // rebaixado enquanto a sessão continua aberta
        mvc.perform(get("/api/usuarios").session(s)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/cursos/1").session(s)).andExpect(status().isForbidden());
        verify(cursos, never()).deleteById(anyLong());
    }

    @Test
    void roleNaSessaoNaoEConsiderada() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = sessao(ana);
        s.setAttribute("role", "ADMIN");
        s.setAttribute("isAdmin", true);
        mvc.perform(get("/api/usuarios").session(s)).andExpect(status().isForbidden());
    }

    @Test
    void sessaoDeUsuarioExcluidoResponde401() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = sessao(ana);
        when(usuarios.findById(ana.getId())).thenReturn(Optional.empty());
        mvc.perform(post("/api/gamification/award").session(s)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":10}"))
                .andExpect(status().isUnauthorized());
        verify(usuarios, never()).save(any());
    }

    @Test
    void userIdForaDoTipoEsperadoNaSessaoNaoAutentica() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = new MockHttpSession();
        s.setAttribute("userId", String.valueOf(ana.getId())); // filtro aceita qualquer valor; SessionAuth exige Long
        mvc.perform(post("/api/usuarios/sync").session(s).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void idDeOutroUsuarioNoCorpoDoPerfilEIgnorado() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        mvc.perform(patch("/auth/me").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + bia.getId() + ",\"userId\":" + bia.getId() + ",\"nome\":\"ana\",\"email\":\"x@y.test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ana.getId()));
        assertThat(bia.getEmail()).isEqualTo("bia@privado.test");
        verify(usuarios, never()).save(bia);
    }

    @Test
    void idDeOutroUsuarioNoPremioEIgnorado() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        mvc.perform(post("/api/gamification/award").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":" + bia.getId() + ",\"usuarioId\":" + bia.getId() + ",\"addPontos\":10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ana.getId()));
        assertThat(bia.getPontos()).isEqualTo(50);
    }
}
