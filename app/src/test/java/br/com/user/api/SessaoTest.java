package br.com.user.api;

import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Ciclo de vida da sessão: troca de id no login (session fixation) e logout no servidor. */
class SessaoTest extends ApiTestSupport {

    private String idDaSessaoApos(MvcResult r) {
        return r.getRequest().getSession(false).getId();
    }

    @Test
    void loginTrocaOIdDaSessao() throws Exception {
        Usuario ana = aluno("ana");
        ana.setSenhaHash(new BCryptPasswordEncoder().encode("segredo1"));
        MockHttpSession anterior = new MockHttpSession(); // id que um atacante poderia ter fixado
        String idAnterior = anterior.getId();

        MvcResult r = mvc.perform(post("/auth/login").session(anterior).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"ana\",\"senha\":\"segredo1\"}"))
                .andExpect(status().isOk())
                .andExpect(request().sessionAttribute("userId", ana.getId()))
                .andReturn();

        assertThat(idDaSessaoApos(r)).isNotEqualTo(idAnterior);
    }

    @Test
    void loginComSenhaErradaNaoAutenticaASessao() throws Exception {
        Usuario ana = aluno("ana");
        ana.setSenhaHash(new BCryptPasswordEncoder().encode("segredo1"));
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"ana\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(request().sessionAttributeDoesNotExist("userId"));
    }

    @Test
    void cadastroTrocaOIdDaSessao() throws Exception {
        when(usuarios.findByNome("nova")).thenReturn(Optional.empty());
        when(usuarios.save(any())).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            ReflectionTestUtils.setField(u, "id", 88_888L);
            return u;
        });
        MockHttpSession anterior = new MockHttpSession();
        String idAnterior = anterior.getId();

        MvcResult r = mvc.perform(post("/auth/register").session(anterior).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"primeiroNome\":\"N\",\"ultimoNome\":\"O\",\"email\":\"nova@x.test\","
                                + "\"dataNascimento\":\"01/02/2012\",\"usuario\":\"nova\",\"senha\":\"segredo1\"}"))
                .andExpect(status().isOk())
                .andExpect(request().sessionAttribute("userId", 88_888L))
                .andReturn();

        assertThat(idDaSessaoApos(r)).isNotEqualTo(idAnterior);
    }

    @Test
    void loginDeConvidadoTrocaOIdDaSessao() throws Exception {
        Usuario convidado = aluno("visitante");
        convidado.setSenhaHash(null);
        MockHttpSession anterior = new MockHttpSession();
        String idAnterior = anterior.getId();

        MvcResult r = mvc.perform(post("/auth/username").session(anterior).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"visitante\"}"))
                .andExpect(status().isOk())
                .andExpect(request().sessionAttribute("userId", convidado.getId()))
                .andReturn();

        assertThat(idDaSessaoApos(r)).isNotEqualTo(idAnterior);
    }

    @Test
    void logoutEncerraASessaoNoServidor() throws Exception {
        Usuario ana = aluno("ana");
        MockHttpSession s = sessao(ana);

        mvc.perform(post("/auth/logout").session(s))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("username", 0));
        assertThat(s.isInvalid()).isTrue();

        mvc.perform(post("/api/usuarios/sync").session(s).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutSemSessaoNaoFalha() throws Exception {
        mvc.perform(post("/auth/logout")).andExpect(status().isNoContent());
    }
}
