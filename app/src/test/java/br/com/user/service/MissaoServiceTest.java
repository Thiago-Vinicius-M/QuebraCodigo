package br.com.user.service;

import br.com.user.model.MissaoProgresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.OrigemPontos;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.repo.MissaoProgressoRepo;
import br.com.user.repo.UsuarioRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class MissaoServiceTest {

    private final List<MissaoProgresso> banco = new ArrayList<>();
    private final Set<String> creditados = new HashSet<>();
    private MissaoService service;
    private Usuario ana;

    @BeforeEach
    void setUp() {
        ana = new Usuario();
        ana.setNome("ana");
        ReflectionTestUtils.setField(ana, "id", 1L);

        MissaoProgressoRepo repo = mock(MissaoProgressoRepo.class);
        when(repo.findByUsuarioId(1L)).thenAnswer(i -> List.copyOf(banco));
        when(repo.findByUsuarioIdAndNumero(eq(1L), anyInt()))
                .thenAnswer(i -> banco.stream().filter(p -> p.getNumero() == i.<Integer>getArgument(1)).findFirst());
        when(repo.saveAndFlush(any())).thenAnswer(i -> { banco.add(i.getArgument(0)); return i.getArgument(0); });
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));

        UsuarioRepo usuarios = mock(UsuarioRepo.class);
        when(usuarios.travarParaAtualizacao(1L)).thenReturn(Optional.of(ana));
        when(usuarios.getReferenceById(1L)).thenReturn(ana);

        PontosService pontos = mock(PontosService.class);
        when(pontos.creditarUmaVez(eq(1L), eq(OrigemPontos.MISSAO), anyString(), anyInt()))
                .thenAnswer(i -> creditados.add(i.getArgument(2)) ? i.<Integer>getArgument(3) : 0);

        service = new MissaoService(repo, usuarios, pontos);
    }

    @Test
    void primeiroAcessoSoAbreALicao1() {
        var t = service.trilha(ana);
        assertEquals(1, t.atual());
        assertTrue(t.missoes().get(0).desbloqueada());
        assertEquals(ProgressStatus.NOT_STARTED, t.missoes().get(0).status());
        assertFalse(t.missoes().get(1).desbloqueada());
        assertThrows(ResponseStatusException.class, () -> service.iniciar(ana, 2));
    }

    @Test
    void concluirLicao1LiberaALicao2EDaPontosUmaVez() {
        service.iniciar(ana, 1);
        assertEquals(ProgressStatus.IN_PROGRESS, service.trilha(ana).missoes().get(0).status());

        assertEquals(100, service.concluir(ana, 1).pontosConcedidos());
        var t = service.trilha(ana);
        assertEquals(2, t.atual());
        assertTrue(t.missoes().get(1).desbloqueada());

        // Refazer: volta para em andamento, continua liberando a 2 e não dá pontos de novo
        service.iniciar(ana, 1);
        assertEquals(ProgressStatus.IN_PROGRESS, service.trilha(ana).missoes().get(0).status());
        assertTrue(service.trilha(ana).missoes().get(1).desbloqueada());
        var refeita = service.concluir(ana, 1);
        assertEquals(0, refeita.pontosConcedidos());
        assertEquals(2, refeita.conclusoes());
    }

    @Test
    void progressoNaoRecuaNemChegaA100SemConcluir() {
        service.progresso(ana, 1, 50);
        service.progresso(ana, 1, 20);
        assertEquals(50, service.trilha(ana).missoes().get(0).percentual());
        service.progresso(ana, 1, 100);
        assertEquals(99, service.trilha(ana).missoes().get(0).percentual());
    }

    @Test
    void licao2DaPontosPorFaseUmaVezEPontosDeConclusao() {
        service.concluir(ana, 1); // libera a 2 (100 pts da lição 1)
        assertEquals(10, service.progresso(ana, 2, 15).pontosConcedidos());   // fase 1
        assertEquals(0, service.progresso(ana, 2, 15).pontosConcedidos());    // repetido: nada
        assertEquals(20, service.progresso(ana, 2, 43).pontosConcedidos());   // fases 2 e 3
        // concluir: fases 4..7 (40) + 100 da lição
        assertEquals(140, service.concluir(ana, 2).pontosConcedidos());
        service.iniciar(ana, 2);
        assertEquals(0, service.progresso(ana, 2, 15).pontosConcedidos());
        assertEquals(0, service.concluir(ana, 2).pontosConcedidos());
    }

    @Test
    void licao1NaoDaPontosPorEtapa() {
        assertEquals(0, service.progresso(ana, 1, 67).pontosConcedidos());
    }
}
