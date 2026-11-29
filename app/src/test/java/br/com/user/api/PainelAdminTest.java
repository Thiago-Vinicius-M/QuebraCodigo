package br.com.user.api;

import br.com.user.model.CatalogoCurso;
import br.com.user.model.CursoVideo;
import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PainelAdminTest extends ApiTestSupport {

    static Stream<Arguments> rotasDoPainel() {
        String curso = "{\"codigo\":\"logica\",\"titulo\":\"Lógica\",\"secoes\":[{\"titulo\":\"S1\",\"conteudo\":\"<p>x</p>\"}]}";
        String video = "{\"cursoCodigo\":\"python\",\"secaoId\":\"py-print\",\"titulo\":\"V\",\"url\":\"https://youtu.be/abcdefghijk\"}";
        return Stream.of(
                Arguments.of(HttpMethod.GET, "/api/admin/me", null),
                Arguments.of(HttpMethod.GET, "/api/admin/cursos", null),
                Arguments.of(HttpMethod.POST, "/api/admin/cursos", curso),
                Arguments.of(HttpMethod.DELETE, "/api/admin/cursos/python", null),
                Arguments.of(HttpMethod.POST, "/api/admin/cursos/python/restaurar", null),
                Arguments.of(HttpMethod.GET, "/api/admin/videos?curso=python", null),
                Arguments.of(HttpMethod.POST, "/api/admin/videos", video),
                Arguments.of(HttpMethod.DELETE, "/api/admin/videos/1", null));
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("rotasDoPainel")
    void alunoNaoUsaOPainel(HttpMethod metodo, String rota, String corpo) throws Exception {
        var req = request(metodo, rota).session(sessao(aluno("ana")));
        if (corpo != null) req.contentType(MediaType.APPLICATION_JSON).content(corpo);
        mvc.perform(req).andExpect(status().isForbidden());
        verify(catalogoCursos, never()).save(any());
        verify(cursoVideos, never()).save(any());
        verify(cursos, never()).save(any());
    }

    @Test
    void semSessaoOPainelNaoResponde() throws Exception {
        mvc.perform(get("/api/admin/me")).andExpect(status().is4xxClientError());
    }

    @Test
    void catalogoDaHomeEPublico() throws Exception {
        var c = new CatalogoCurso();
        c.setCodigo("python"); c.setTitulo("Python"); c.setNativo(true);
        when(catalogoCursos.findByVisivelTrueOrderByOrdemAscIdAsc()).thenReturn(List.of(c));
        mvc.perform(get("/api/catalogo-cursos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value("python"));
    }

    @Test
    void adminCriaCursoComSessoesEVideos() throws Exception {
        Usuario adm = admin("chefe");
        when(cursos.findByCodigo("logica")).thenReturn(Optional.empty());
        when(catalogoCursos.findByCodigo("logica")).thenReturn(Optional.empty());
        when(licoes.save(any())).thenAnswer(inv -> {
            Object l = inv.getArgument(0);
            ReflectionTestUtils.setField(l, "id", 77L);
            return l;
        });
        String corpo = "{\"codigo\":\"logica\",\"titulo\":\"Lógica\",\"secoes\":[{\"titulo\":\"S1\",\"conteudo\":\"<p>x</p>\","
                + "\"videos\":[{\"titulo\":\"Intro\",\"url\":\"/video.html?v=py-for\"}]}]}";

        mvc.perform(post("/api/admin/cursos").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value("logica"));

        verify(cursos).save(any());
        verify(catalogoCursos).save(any());
        verify(cursoVideos).save(argThat(v -> "77".equals(v.getSecaoId()) && "/video.html?v=py-for".equals(v.getUrl())));
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "data:text/html,oi", "//site-malicioso.com/v.mp4", "https://x.com/\"onload=\"x"})
    void adminNaoCadastraUrlPerigosa(String url) throws Exception {
        Usuario adm = admin("chefe2");
        var c = new CatalogoCurso(); c.setCodigo("python"); c.setTitulo("Python");
        when(catalogoCursos.findByCodigo("python")).thenReturn(Optional.of(c));
        String corpo = "{\"cursoCodigo\":\"python\",\"secaoId\":\"py-print\",\"titulo\":\"V\",\"url\":"
                + new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(url) + "}";

        mvc.perform(post("/api/admin/videos").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isBadRequest());
        verify(cursoVideos, never()).save(any());
    }

    @Test
    void removerCursoNativoSoOculta() throws Exception {
        Usuario adm = admin("chefe3");
        var c = new CatalogoCurso(); c.setCodigo("python"); c.setTitulo("Python"); c.setNativo(true);
        var v = new CursoVideo(); v.setCursoCodigo("python");
        when(catalogoCursos.findByCodigo("python")).thenReturn(Optional.of(c));
        when(cursoVideos.findByCursoCodigoAndAtivoTrueOrderByOrdemAscIdAsc("python")).thenReturn(List.of(v));

        mvc.perform(delete("/api/admin/cursos/python").session(sessao(adm))).andExpect(status().isOk());

        assertFalse(c.isVisivel());
        assertFalse(v.isAtivo());
        verify(catalogoCursos, never()).delete(any());
        verify(cursos, never()).delete(any());
    }
}
