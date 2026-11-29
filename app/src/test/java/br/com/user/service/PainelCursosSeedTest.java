package br.com.user.service;

import br.com.user.model.CursoVideo;
import br.com.user.repo.CatalogoCursoRepo;
import br.com.user.repo.CursoRepo;
import br.com.user.repo.CursoVideoRepo;
import br.com.user.repo.LicaoRepo;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.HashSet;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PainelCursosSeedTest {

    @Test
    void semearCriaCatalogoEUmVideoPorSecaoSemRepetir() {
        var catalogo = mock(CatalogoCursoRepo.class);
        var videos = mock(CursoVideoRepo.class);
        when(catalogo.findByCodigo(anyString())).thenReturn(Optional.empty());
        when(videos.existsByCursoCodigoAndUrl(anyString(), anyString())).thenReturn(false);
        var painel = new PainelCursosService(catalogo, videos, mock(CursoRepo.class), mock(LicaoRepo.class));

        painel.semear();

        verify(catalogo, times(PainelCursosService.NATIVOS.size())).save(any());
        var salvos = ArgumentCaptor.forClass(CursoVideo.class);
        verify(videos, times(PainelCursosService.VIDEOS_PADRAO.size())).save(salvos.capture());
        var chaves = new HashSet<String>();
        for (CursoVideo v : salvos.getAllValues()) {
            assertEquals("/video.html?v=" + v.getSecaoId(), v.getUrl());
            assertTrue(chaves.add(v.getCursoCodigo() + "/" + v.getSecaoId()), "vídeo repetido: " + v.getSecaoId());
        }
        assertEquals(50, chaves.size(), "uma seção por vídeo nos 6 cursos nativos");
    }

    @Test
    void semearDeNovoNaoRecriaVideoRemovido() {
        var catalogo = mock(CatalogoCursoRepo.class);
        var videos = mock(CursoVideoRepo.class);
        when(catalogo.findByCodigo(anyString())).thenReturn(Optional.of(new br.com.user.model.CatalogoCurso()));
        when(videos.existsByCursoCodigoAndUrl(anyString(), anyString())).thenReturn(true); // inclusive os inativos
        new PainelCursosService(catalogo, videos, mock(CursoRepo.class), mock(LicaoRepo.class)).semear();
        verify(catalogo, never()).save(any());
        verify(videos, never()).save(any());
    }

    @Test
    void urlSeguraSoAceitaHttpOuCaminhoDoSite() {
        assertTrue(PainelCursosService.urlSegura("https://youtu.be/abc"));
        assertTrue(PainelCursosService.urlSegura("/video.html?v=py-for"));
        assertFalse(PainelCursosService.urlSegura("javascript:alert(1)"));
        assertFalse(PainelCursosService.urlSegura("//outro.site/x.mp4"));
        assertFalse(PainelCursosService.urlSegura("/x\" onload=\"y"));
    }
}
