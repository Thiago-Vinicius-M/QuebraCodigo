package br.com.user.api;

import br.com.user.model.CatalogoCurso;
import br.com.user.model.Curso;
import br.com.user.model.CursoVideo;
import br.com.user.model.Licao;
import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PainelEdicaoTest extends ApiTestSupport {

    private CatalogoCurso card(String codigo, boolean nativo) {
        var c = new CatalogoCurso();
        c.setCodigo(codigo); c.setTitulo("Antigo"); c.setNativo(nativo);
        when(catalogoCursos.findByCodigo(codigo)).thenReturn(Optional.of(c));
        return c;
    }

    private Licao licao(Curso curso, long id, String titulo, int ordem) {
        var l = new Licao();
        ReflectionTestUtils.setField(l, "id", id);
        l.setCurso(curso); l.setTitulo(titulo); l.setConteudo("<p>" + titulo + "</p>"); l.setOrdem(ordem);
        curso.getLicoes().add(l);
        return l;
    }

    private Curso cursoDoBanco(String codigo) {
        var curso = new Curso();
        ReflectionTestUtils.setField(curso, "id", 50L);
        curso.setCodigo(codigo); curso.setTitulo("Antigo");
        when(cursos.findByCodigo(codigo)).thenReturn(Optional.of(curso));
        return curso;
    }

    @Test
    void alunoNaoLeNemEdita() throws Exception {
        Usuario ana = aluno("ana-ed");
        mvc.perform(get("/api/admin/cursos/sql").session(sessao(ana))).andExpect(status().isForbidden());
        mvc.perform(put("/api/admin/cursos/sql").session(sessao(ana)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"X\",\"secoes\":[{\"titulo\":\"S\"}]}")).andExpect(status().isForbidden());
        verify(catalogoCursos, never()).save(any());
        verify(cursos, never()).save(any());
    }

    @Test
    void detalheTrazAsSessoesDoCursoCriadoNoPainel() throws Exception {
        Usuario adm = admin("chefe-ed1");
        card("sql", false);
        Curso curso = cursoDoBanco("sql");
        var l1 = licao(curso, 1, "Intro", 1);
        var l2 = licao(curso, 2, "SELECT", 2);
        when(licoes.findByCursoIdOrderByOrdemAsc(50L)).thenReturn(List.of(l1, l2));

        mvc.perform(get("/api/admin/cursos/sql").session(sessao(adm)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nativo").value(false))
                .andExpect(jsonPath("$.secoes[1].titulo").value("SELECT"))
                .andExpect(jsonPath("$.secoes[1].conteudo").value("<p>SELECT</p>"));
    }

    @Test
    void editarAtualizaAcrescentaEApagaSessoes() throws Exception {
        Usuario adm = admin("chefe-ed2");
        CatalogoCurso c = card("sql", false);
        Curso curso = cursoDoBanco("sql");
        var l1 = licao(curso, 1, "Intro", 1);
        var l2 = licao(curso, 2, "Some", 2);
        var video = new CursoVideo(); video.setCursoCodigo("sql"); video.setSecaoId("2");
        when(licoes.findByCursoIdOrderByOrdemAsc(50L)).thenReturn(new ArrayList<>(List.of(l1, l2)));
        when(cursoVideos.findByCursoCodigoAndSecaoIdAndAtivoTrueOrderByOrdemAscIdAsc("sql", "2")).thenReturn(List.of(video));

        // sessão 1 editada e movida para o fim, sessão nova no começo, sessão 2 retirada
        String corpo = "{\"titulo\":\"SQL Novo\",\"descricao\":\"d\",\"imagem\":\"/img/home/cursos/SQL.png\",\"secoes\":["
                + "{\"titulo\":\"Nova\",\"conteudo\":\"<p>n</p>\"},"
                + "{\"id\":1,\"titulo\":\"Intro editada\",\"conteudo\":\"<p>e</p>\"}]}";
        mvc.perform(put("/api/admin/cursos/sql").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isOk());

        assertEquals("SQL Novo", c.getTitulo());
        assertEquals("/img/home/cursos/SQL.png", c.getImagem());
        assertEquals("SQL Novo", curso.getTitulo());
        assertEquals("Intro editada", l1.getTitulo());
        assertEquals("<p>e</p>", l1.getConteudo());
        assertEquals(2, l1.getOrdem());
        assertFalse(video.isAtivo());
        verify(progressos).apagarDaLicao(2L);
        verify(licoes).delete(l2);
        verify(licoes, never()).delete(l1);
        verify(licoes).saveAll(argThat(lista -> {
            var ls = new ArrayList<Licao>(); lista.forEach(ls::add);
            return ls.size() == 2 && ls.get(0).getId() == null && "Nova".equals(ls.get(0).getTitulo()) && ls.get(0).getOrdem() == 1;
        }));
    }

    @Test
    void sessaoDeOutroCursoERecusada() throws Exception {
        Usuario adm = admin("chefe-ed3");
        card("sql", false);
        Curso curso = cursoDoBanco("sql");
        when(licoes.findByCursoIdOrderByOrdemAsc(50L)).thenReturn(List.of(licao(curso, 1, "Intro", 1)));

        mvc.perform(put("/api/admin/cursos/sql").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"SQL\",\"secoes\":[{\"id\":999,\"titulo\":\"Alheia\"}]}"))
                .andExpect(status().isBadRequest());
        verify(licoes, never()).saveAll(any());
        verify(progressos, never()).apagarDaLicao(anyLong());
    }

    @Test
    void cursoNativoSoMudaOCard() throws Exception {
        Usuario adm = admin("chefe-ed4");
        CatalogoCurso c = card("python", true);

        mvc.perform(put("/api/admin/cursos/python").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"Python 3\",\"imagem\":\"/img/home/cursos/PYTHON.png\",\"secoes\":[]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nativo").value(true));

        assertEquals("Python 3", c.getTitulo());
        verify(cursos, never()).save(any());
        verify(licoes, never()).saveAll(any());
    }

    @Test
    void imagemPerigosaERecusada() throws Exception {
        Usuario adm = admin("chefe-ed5");
        card("python", true);
        mvc.perform(put("/api/admin/cursos/python").session(sessao(adm)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"Python\",\"imagem\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest());
        verify(catalogoCursos, never()).save(any());
    }
}
