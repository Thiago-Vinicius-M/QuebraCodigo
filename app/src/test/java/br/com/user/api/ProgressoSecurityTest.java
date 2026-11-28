package br.com.user.api;

import br.com.user.model.Licao;
import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ProgressoSecurityTest extends ApiTestSupport {

    private Licao licao(long id) {
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", id);
        when(licoes.findById(id)).thenReturn(Optional.of(l));
        return l;
    }

    private Progresso progresso(Usuario u, Licao l, int percentual) {
        Progresso p = new Progresso();
        p.setUsuario(u);
        p.setLicao(l);
        p.setPercentual(percentual);
        return p;
    }

    @Test
    void alunoNaoConsultaProgressoDeOutroUsuario() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");

        mvc.perform(get("/api/progresso/usuario/" + bia.getId()).session(sessao(ana)))
                .andExpect(status().isForbidden());
        verify(progressos, never()).findByUsuarioId(anyLong());
    }

    @Test
    void alunoConsultaOProprioProgresso() throws Exception {
        Usuario ana = aluno("ana");
        Licao l = licao(7L);
        when(progressos.findByUsuarioId(ana.getId())).thenReturn(List.of(progresso(ana, l, 40)));

        mvc.perform(get("/api/progresso/usuario/" + ana.getId()).session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].usuarioId").value(ana.getId()))
                .andExpect(jsonPath("$[0].percentual").value(40));
        mvc.perform(get("/api/progresso/me").session(sessao(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].licaoId").value(7));
    }

    @Test
    void adminConsultaProgressoDeOutroUsuario() throws Exception {
        Usuario adm = admin("adm");
        Usuario bia = aluno("bia");
        Licao l = licao(7L);
        when(progressos.findByUsuarioId(bia.getId())).thenReturn(List.of(progresso(bia, l, 10)));

        mvc.perform(get("/api/progresso/usuario/" + bia.getId()).session(sessao(adm)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].usuarioId").value(bia.getId()));
    }

    @Test
    void alunoNaoAlteraProgressoDeOutroUsuario() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        licao(7L);

        mvc.perform(post("/api/progresso/sync").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuarioId\":" + bia.getId() + ",\"licaoId\":7,\"status\":\"COMPLETED\",\"percentual\":100}"))
                .andExpect(status().isForbidden());
        verify(progressos, never()).save(any());
    }

    @Test
    void syncGravaNoUsuarioDaSessao() throws Exception {
        Usuario ana = aluno("ana");
        licao(7L);

        mvc.perform(post("/api/progresso/sync").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"licaoId\":7,\"status\":\"IN_PROGRESS\",\"percentual\":30}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarioId").value(ana.getId()))
                .andExpect(jsonPath("$.percentual").value(30));
        verify(progressos).save(argThat(p -> p.getUsuario() == ana));
    }

    @Test
    void progressoSemSessaoResponde401() throws Exception {
        mvc.perform(get("/api/progresso/usuario/1")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/progresso/sync").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuarioId\":1,\"licaoId\":7}"))
                .andExpect(status().isUnauthorized());
        verify(progressos, never()).save(any());
    }
}
