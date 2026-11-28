package br.com.user.service;

import br.com.user.model.Usuario;
import br.com.user.repo.UsuarioRepo;
import br.com.user.web.dto.PremioReq;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class GamificationServiceTest {

    /** Relógio que o teste avança manualmente. */
    static class RelogioManual extends Clock {
        Instant agora = Instant.parse("2026-01-01T10:00:00Z");
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return agora; }
    }

    /** Repositório mockado cujo UPDATE atômico de saldo altera o próprio objeto do usuário. */
    private static UsuarioRepo repoCom(Usuario u) {
        UsuarioRepo repo = mock(UsuarioRepo.class);
        when(repo.findById(u.getId())).thenReturn(Optional.of(u));
        when(repo.adicionarSaldo(eq(u.getId()), anyInt(), anyInt(), any())).thenAnswer(inv -> {
            u.setPontos(u.getPontos() + inv.<Integer>getArgument(1));
            u.setMoedas(u.getMoedas() + inv.<Integer>getArgument(2));
            return 1;
        });
        return repo;
    }

    private static Usuario usuario(long id) {
        Usuario u = new Usuario();
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    @Test
    void liberaNovoPremioDepoisDoIntervaloMinimo() {
        Usuario u = usuario(1L);
        RelogioManual relogio = new RelogioManual();
        GamificationService service = new GamificationService(repoCom(u), relogio, true);

        service.award(u, new PremioReq(100, 1));
        relogio.agora = relogio.agora.plus(GamificationService.INTERVALO_MINIMO).minusSeconds(1);
        assertThatThrownBy(() -> service.award(u, new PremioReq(100, 1)))
                .isInstanceOf(ResponseStatusException.class);

        relogio.agora = relogio.agora.plusSeconds(1);
        service.award(u, new PremioReq(100, 1));

        assertThat(u.getPontos()).isEqualTo(200);
        assertThat(u.getMoedas()).isEqualTo(2);
    }

    @Test
    void premioVazioNaoConsomeOIntervaloNemEscreve() {
        Usuario u = usuario(2L);
        UsuarioRepo repo = repoCom(u);
        GamificationService service = new GamificationService(repo, new RelogioManual(), true);

        service.award(u, new PremioReq(0, 0));
        service.award(u, new PremioReq(10, 0));

        assertThat(u.getPontos()).isEqualTo(10);
        verify(repo, times(1)).adicionarSaldo(eq(2L), eq(10), eq(0), any());
    }

    /** O premio usa UPDATE atômico, nunca grava a entidade inteira (que poderia sobrescrever XP de lição). */
    @Test
    void premioNaoGravaAEntidadeInteira() {
        Usuario u = usuario(3L);
        UsuarioRepo repo = repoCom(u);
        new GamificationService(repo, new RelogioManual(), true).award(u, new PremioReq(10, 1));
        verify(repo, never()).save(any());
        verify(repo, never()).saveAndFlush(any());
    }

    @Test
    void premiosDeJogosPodemSerDesligados() {
        Usuario u = usuario(4L);
        UsuarioRepo repo = repoCom(u);
        GamificationService service = new GamificationService(repo, new RelogioManual(), false);
        assertThatThrownBy(() -> service.award(u, new PremioReq(10, 1)))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("403");
        verify(repo, never()).adicionarSaldo(anyLong(), anyInt(), anyInt(), any());
    }
}
