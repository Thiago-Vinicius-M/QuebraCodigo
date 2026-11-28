package br.com.user.api;

import br.com.user.model.Usuario;
import br.com.user.model.enums.Role;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class UsuarioSecurityTest extends ApiTestSupport {

    private static final String PAYLOAD_PRIVILEGIADO =
            "{\"nome\":\"ana\",\"role\":\"ADMIN\",\"pontos\":999999,\"moedas\":999999}";

    @Test
    void alunoNaoAlteraOProprioRoleNemPontosPeloCrud() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(put("/api/usuarios/" + ana.getId()).session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content(PAYLOAD_PRIVILEGIADO))
                .andExpect(status().isForbidden());

        assertThat(ana.getRole()).isEqualTo(Role.USER);
        assertThat(ana.getPontos()).isEqualTo(50);
        verify(usuarios, never()).save(any());
    }

    @Test
    void alunoNaoAlteraPontuacaoPeloSync() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/usuarios/sync").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"ana\",\"pontos\":999999,\"moedas\":999999}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pontos").value(50))
                .andExpect(jsonPath("$.moedas").value(5));

        verify(usuarios, never()).save(any());
    }

    @Test
    void syncNaoCriaNemAlteraOutroUsuarioPeloNome() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");

        mvc.perform(post("/api/usuarios/sync").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"bia\",\"pontos\":999999}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("ana"));

        assertThat(bia.getPontos()).isEqualTo(50);
        verify(usuarios, never()).save(any());
    }

    @Test
    void alunoNaoAlteraNemExcluiOutroUsuario() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");

        mvc.perform(put("/api/usuarios/" + bia.getId()).session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content(PAYLOAD_PRIVILEGIADO))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/usuarios/" + bia.getId()).session(sessao(ana)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/usuarios").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content(PAYLOAD_PRIVILEGIADO))
                .andExpect(status().isForbidden());

        assertThat(bia.getRole()).isEqualTo(Role.USER);
        verify(usuarios, never()).save(any());
        verify(usuarios, never()).deleteById(anyLong());
    }

    @Test
    void alunoNaoListaUsuarios() throws Exception {
        Usuario ana = aluno("ana");
        mvc.perform(get("/api/usuarios").session(sessao(ana)))
                .andExpect(status().isForbidden());
    }

    @Test
    void semSessaoAApiDeUsuariosResponde401() throws Exception {
        mvc.perform(post("/api/usuarios/sync").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/usuarios/1").contentType(MediaType.APPLICATION_JSON).content(PAYLOAD_PRIVILEGIADO))
                .andExpect(status().isUnauthorized());
        verify(usuarios, never()).save(any());
    }

    @Test
    void adminGerenciaUsuariosSemTocarEmCamposInternos() throws Exception {
        Usuario adm = admin("adm");
        Usuario ana = aluno("ana");
        String hashOriginal = ana.getSenhaHash();

        mvc.perform(put("/api/usuarios/" + ana.getId()).session(sessao(adm))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"ADMIN\",\"pontos\":10,\"senhaHash\":\"x\",\"resetToken\":\"y\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.pontos").value(10))
                .andExpect(jsonPath("$.nome").value("ana"));

        assertThat(ana.getSenhaHash()).isEqualTo(hashOriginal);
        assertThat(ana.getResetToken()).isEqualTo("token-secreto-ana");
    }

    @Test
    void adminListaUsuariosSemDadosSensiveis() throws Exception {
        Usuario adm = admin("adm");
        Usuario ana = aluno("ana");
        when(usuarios.findAll()).thenReturn(List.of(adm, ana));

        mvc.perform(get("/api/usuarios").session(sessao(adm)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(content().string(not(containsString("senhaHash"))))
                .andExpect(content().string(not(containsString("resetToken"))))
                .andExpect(content().string(not(containsString("dataNascimento"))));
    }

    @Test
    void perfilIgnoraRoleEPontosEnviadosPeloCliente() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(patch("/auth/me").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"ana\",\"email\":\"ana@novo.test\",\"role\":\"ADMIN\",\"pontos\":999999,\"moedas\":999}"))
                .andExpect(status().isOk());

        assertThat(ana.getEmail()).isEqualTo("ana@novo.test");
        assertThat(ana.getRole()).isEqualTo(Role.USER);
        assertThat(ana.getPontos()).isEqualTo(50);
        assertThat(ana.getMoedas()).isEqualTo(5);
    }

    @Test
    void loginLegadoPorNomeNaoAbreSessaoEmContaComSenha() throws Exception {
        Usuario ana = aluno("ana"); // tem senhaHash

        mvc.perform(post("/auth/username").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"ana\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(request().sessionAttributeDoesNotExist("userId"));
    }

    @Test
    void loginLegadoPorNomeNaoAbreSessaoDeAdmin() throws Exception {
        Usuario adm = admin("adm");
        adm.setSenhaHash(null);

        mvc.perform(post("/auth/username").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"adm\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(request().sessionAttributeDoesNotExist("userId"));
    }

    @Test
    void loginLegadoPorNomeContinuaCriandoConvidado() throws Exception {
        when(usuarios.findByNome("visitante")).thenReturn(Optional.empty());
        when(usuarios.save(any())).thenAnswer(inv -> { // simula o id gerado pelo banco
            Usuario novo = inv.getArgument(0);
            org.springframework.test.util.ReflectionTestUtils.setField(novo, "id", 99_999L);
            return novo;
        });

        mvc.perform(post("/auth/username").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"visitante\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("visitante"));

        verify(usuarios).save(argThat(u -> "visitante".equals(u.getNome()) && u.getRole() == Role.USER));
    }

    @Test
    void loginComSenhaContinuaFuncionando() throws Exception {
        Usuario ana = aluno("ana");
        ana.setSenhaHash(new BCryptPasswordEncoder().encode("segredo1"));

        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"ana\",\"senha\":\"segredo1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("ana"))
                .andExpect(request().sessionAttribute("userId", ana.getId()));

        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"ana\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
    }
}
