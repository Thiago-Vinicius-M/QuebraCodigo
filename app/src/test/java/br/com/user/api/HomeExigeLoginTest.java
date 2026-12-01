package br.com.user.api;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** Quem ainda não entrou vê primeiro o login: a home não é mais pública (antes abria como "Visitante"). */
class HomeExigeLoginTest extends ApiTestSupport {

    @ParameterizedTest
    @ValueSource(strings = {"/", "/home", "/index.html"})
    void semSessaoAHomeVaiParaOLogin(String rota) throws Exception {
        MvcResult r = mvc.perform(get(rota)).andReturn();
        assertThat(r.getResponse().getStatus()).as(rota).isEqualTo(302);
        assertThat(r.getResponse().getRedirectedUrl()).as(rota).isEqualTo("/login.html");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/", "/home", "/index.html"})
    void comSessaoOFiltroDeixaPassar(String rota) throws Exception {
        MvcResult r = mvc.perform(get(rota).session(sessao(aluno("bia-home-" + rota.length())))).andReturn();
        assertThat(r.getResponse().getRedirectedUrl()).as(rota).isNotEqualTo("/login.html");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/login.html", "/cadastro.html", "/forgot-password.html", "/reset-password.html"})
    void telasDeEntradaContinuamPublicas(String rota) throws Exception {
        MvcResult r = mvc.perform(get(rota)).andReturn();
        assertThat(r.getResponse().getRedirectedUrl()).as(rota).isNotEqualTo("/login.html");
    }
}
