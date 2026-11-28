package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.stream.Stream;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ConteudoSecurityTest extends ApiTestSupport {

    static Stream<Arguments> rotasDeEscrita() {
        String curso = "{\"codigo\":\"py\",\"titulo\":\"Python\",\"autorId\":1,\"publicado\":true}";
        String licao = "{\"cursoId\":1,\"titulo\":\"L1\",\"conteudo\":\"x\"}";
        String exercicio = "{\"licaoId\":1,\"tipo\":\"CODE\",\"enunciado\":\"e\",\"respostaEsperada\":\"hackeado\"}";
        String jogo = "{\"nome\":\"J\",\"slug\":\"j\"}";
        return Stream.of(
                Arguments.of(HttpMethod.POST, "/api/cursos", curso),
                Arguments.of(HttpMethod.PUT, "/api/cursos/1", curso),
                Arguments.of(HttpMethod.DELETE, "/api/cursos/1", null),
                Arguments.of(HttpMethod.POST, "/api/licoes", licao),
                Arguments.of(HttpMethod.PUT, "/api/licoes/1", licao),
                Arguments.of(HttpMethod.DELETE, "/api/licoes/1", null),
                Arguments.of(HttpMethod.POST, "/api/exercicios", exercicio),
                Arguments.of(HttpMethod.PUT, "/api/exercicios/1", exercicio),
                Arguments.of(HttpMethod.DELETE, "/api/exercicios/1", null),
                Arguments.of(HttpMethod.POST, "/api/jogos", jogo),
                Arguments.of(HttpMethod.PUT, "/api/jogos/1", jogo),
                Arguments.of(HttpMethod.DELETE, "/api/jogos/1", null)
        );
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("rotasDeEscrita")
    void alunoNaoCriaEditaNemExcluiConteudo(HttpMethod metodo, String rota, String corpo) throws Exception {
        Usuario ana = aluno("ana");
        var req = request(metodo, rota).session(sessao(ana));
        if (corpo != null) req.contentType(MediaType.APPLICATION_JSON).content(corpo);

        mvc.perform(req).andExpect(status().isForbidden());

        verify(cursos, never()).save(any());
        verify(licoes, never()).save(any());
        verify(exercicios, never()).save(any());
        verify(jogos, never()).save(any());
        verify(cursos, never()).deleteById(anyLong());
        verify(licoes, never()).deleteById(anyLong());
        verify(exercicios, never()).deleteById(anyLong());
        verify(jogos, never()).deleteById(anyLong());
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("rotasDeEscrita")
    void semSessaoEscritaDeConteudoResponde401(HttpMethod metodo, String rota, String corpo) throws Exception {
        var req = request(metodo, rota);
        if (corpo != null) req.contentType(MediaType.APPLICATION_JSON).content(corpo);
        mvc.perform(req).andExpect(status().isUnauthorized());
    }

    @Test
    void adminCriaCursoComOProprioUsuarioComoAutorPadrao() throws Exception {
        Usuario adm = admin("adm");

        mvc.perform(post("/api/cursos").session(sessao(adm))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"py\",\"titulo\":\"Python\",\"publicado\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value("py"))
                .andExpect(jsonPath("$.autorId").value(adm.getId()));
    }

    @Test
    void adminExcluiLicao() throws Exception {
        Usuario adm = admin("adm");
        mvc.perform(delete("/api/licoes/9").session(sessao(adm))).andExpect(status().isOk());
        verify(licoes).deleteById(9L);
    }

    @Test
    void alunoContinuaLendoCursos() throws Exception {
        Usuario ana = aluno("ana");
        Curso c = new Curso();
        ReflectionTestUtils.setField(c, "id", 3L);
        c.setCodigo("javascript");
        c.setTitulo("JavaScript");
        when(cursos.findAll()).thenReturn(List.of(c));

        mvc.perform(get("/api/cursos").session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value("javascript"));
    }

    @Test
    void cursoInexistenteResponde404() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/cursos/404").session(sessao(ana))).andExpect(status().isNotFound());
    }
}
