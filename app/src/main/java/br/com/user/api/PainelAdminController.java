package br.com.user.api;

import br.com.user.security.SessionAuth;
import br.com.user.service.PainelCursosService;
import br.com.user.service.PainelCursosService.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Painel do admin (página /admin.html): cursos da home e vídeos das seções. Tudo exige papel ADMIN. */
@RestController
@RequestMapping("/api/admin")
public class PainelAdminController {
    private final PainelCursosService painel;
    private final SessionAuth auth;

    public PainelAdminController(PainelCursosService painel, SessionAuth auth) {
        this.painel = painel; this.auth = auth;
    }

    /** 200 só para admin: a página usa para decidir se mostra o painel. */
    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {
        var u = auth.requireAdmin(session);
        return Map.of("id", u.getId(), "username", u.getNome(), "admin", true);
    }

    @GetMapping("/cursos")
    public Map<String, List<CatalogoDTO>> cursos(HttpSession session) {
        auth.requireAdmin(session);
        return Map.of("visiveis", painel.catalogoVisivel(), "ocultos", painel.nativosOcultos());
    }

    @PostMapping("/cursos")
    public CatalogoDTO criarCurso(@RequestBody CursoNovoReq req, HttpSession session) {
        return painel.criarCurso(req, auth.requireAdmin(session));
    }

    @DeleteMapping("/cursos/{codigo}")
    public void removerCurso(@PathVariable String codigo, HttpSession session) {
        auth.requireAdmin(session);
        painel.removerCurso(codigo);
    }

    @PostMapping("/cursos/{codigo}/restaurar")
    public void restaurarCurso(@PathVariable String codigo, HttpSession session) {
        auth.requireAdmin(session);
        painel.restaurarNativo(codigo);
    }

    @GetMapping("/videos")
    public List<VideoDTO> videos(@RequestParam String curso, HttpSession session) {
        auth.requireAdmin(session);
        return painel.videosDoCurso(curso);
    }

    @PostMapping("/videos")
    public VideoDTO adicionarVideo(@RequestBody VideoNovoReq req, HttpSession session) {
        auth.requireAdmin(session);
        return painel.adicionarVideo(req);
    }

    @DeleteMapping("/videos/{id}")
    public void removerVideo(@PathVariable Long id, HttpSession session) {
        auth.requireAdmin(session);
        painel.removerVideo(id);
    }
}
