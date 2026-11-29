package br.com.user.api;

import br.com.user.service.PainelCursosService;
import br.com.user.service.PainelCursosService.CatalogoDTO;
import br.com.user.service.PainelCursosService.VideoDTO;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Leitura do catálogo da home (público) e dos vídeos de uma seção de curso (exige login, via UsernameFilter). */
@RestController
public class CatalogoCursoController {
    private final PainelCursosService painel;

    public CatalogoCursoController(PainelCursosService painel) { this.painel = painel; }

    @GetMapping("/api/catalogo-cursos")
    public List<CatalogoDTO> catalogo() { return painel.catalogoVisivel(); }

    @GetMapping("/api/curso-videos")
    public List<VideoDTO> videos(@RequestParam String curso, @RequestParam String secao) {
        return painel.videosDaSecao(curso, secao);
    }
}
