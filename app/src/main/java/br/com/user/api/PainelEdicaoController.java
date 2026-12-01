package br.com.user.api;

import br.com.user.security.SessionAuth;
import br.com.user.service.PainelEdicaoService;
import br.com.user.service.PainelEdicaoService.CursoDetalheDTO;
import br.com.user.service.PainelEdicaoService.CursoEdicaoReq;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

/** Painel do admin: ler e editar um curso (card da home e, nos cursos criados no painel, as sessões). Exige ADMIN. */
@RestController
@RequestMapping("/api/admin/cursos/{codigo}")
public class PainelEdicaoController {
    private final PainelEdicaoService edicao;
    private final SessionAuth auth;

    public PainelEdicaoController(PainelEdicaoService edicao, SessionAuth auth) {
        this.edicao = edicao; this.auth = auth;
    }

    @GetMapping
    public CursoDetalheDTO detalhe(@PathVariable String codigo, HttpSession session) {
        auth.requireAdmin(session);
        return edicao.detalhe(codigo);
    }

    @PutMapping
    public CursoDetalheDTO editar(@PathVariable String codigo, @RequestBody CursoEdicaoReq req, HttpSession session) {
        auth.requireAdmin(session);
        return edicao.editar(codigo, req);
    }
}
