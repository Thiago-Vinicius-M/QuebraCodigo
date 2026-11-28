package br.com.user.api;

import br.com.user.model.Usuario;
import br.com.user.service.GamificationService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GamificationSecurityTest extends ApiTestSupport {

    @Test
    void premioVaiSempreParaOUsuarioDaSessaoENuncaParaONomeInformado() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"bia\",\"addPontos\":100,\"addMoedas\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("ana"))
                .andExpect(jsonPath("$.pontos").value(150));

        assertThat(bia.getPontos()).isEqualTo(50);
        assertThat(bia.getMoedas()).isEqualTo(5);
        verify(usuarios, never()).findByNome(any());
        verify(usuarios).adicionarSaldo(eq(ana.getId()), eq(100), eq(3), any());
        verify(usuarios, never()).adicionarSaldo(eq(bia.getId()), anyInt(), anyInt(), any());
    }

    @Test
    void premioNaoCriaUsuarioPeloNome() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"novo-jogador\",\"addPontos\":10}"))
                .andExpect(status().isOk());

        verify(usuarios, never()).save(any());
        verify(usuarios, times(1)).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
        verify(usuarios).adicionarSaldo(eq(ana.getId()), eq(10), eq(0), any());
    }

    @Test
    void premioSemSessaoResponde401() throws Exception {
        mvc.perform(post("/api/gamification/award").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Jogador\",\"addPontos\":100}"))
                .andExpect(status().isUnauthorized());
        verify(usuarios, never()).save(any());
    }

    @Test
    void premioAcimaDoTetoELimitado() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addPontos\":1000000,\"addMoedas\":1000000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pontosConcedidos").value(GamificationService.MAX_PONTOS_POR_PREMIO))
                .andExpect(jsonPath("$.moedasConcedidas").value(GamificationService.MAX_MOEDAS_POR_PREMIO));

        assertThat(ana.getPontos()).isEqualTo(50 + GamificationService.MAX_PONTOS_POR_PREMIO);
        assertThat(ana.getMoedas()).isEqualTo(5 + GamificationService.MAX_MOEDAS_POR_PREMIO);
    }

    @Test
    void premioNegativoERejeitado() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addPontos\":-50}"))
                .andExpect(status().isBadRequest());

        assertThat(ana.getPontos()).isEqualTo(50);
        verify(usuarios, never()).save(any());
    }

    @Test
    void premiosSeguidosRespeitamIntervaloMinimo() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":100}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":100}"))
                .andExpect(status().isTooManyRequests());

        assertThat(ana.getPontos()).isEqualTo(150);
    }

    @Test
    void respostaDoPremioNaoExpoeDadosPrivados() throws Exception {
        Usuario ana = aluno("ana");

        mvc.perform(post("/api/gamification/award").session(sessao(ana))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"addPontos\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senhaHash").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.resetToken").doesNotExist())
                .andExpect(jsonPath("$.role").doesNotExist());
    }

    @Test
    void rankingELeaderboardRetornamSoDadosPublicos() throws Exception {
        Usuario ana = aluno("ana");
        Usuario bia = aluno("bia");
        bia.setPontos(10);
        when(usuarios.findTop50ByOrderByPontosDesc()).thenReturn(List.of(ana, bia));

        for (String rota : List.of("/api/ranking", "/api/leaderboard")) {
            mvc.perform(get(rota).session(sessao(ana)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].posicao").value(1))
                    .andExpect(jsonPath("$[0].nome").value("ana"))
                    .andExpect(jsonPath("$[0].pontos").value(50))
                    .andExpect(jsonPath("$[1].posicao").value(2))
                    .andExpect(jsonPath("$[0].id").doesNotExist())
                    .andExpect(content().string(not(containsString("senhaHash"))))
                    .andExpect(content().string(not(containsString("$2a$"))))
                    .andExpect(content().string(not(containsString("email"))))
                    .andExpect(content().string(not(containsString("@privado.test"))))
                    .andExpect(content().string(not(containsString("resetToken"))))
                    .andExpect(content().string(not(containsString("token-secreto"))))
                    .andExpect(content().string(not(containsString("dataNascimento"))))
                    .andExpect(content().string(not(containsString("role"))))
                    .andExpect(content().string(not(containsString("moedas"))));
        }
    }
}
