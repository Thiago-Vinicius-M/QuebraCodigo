package br.com.user.api;

import br.com.user.security.SessionAuth;
import br.com.user.service.MissaoService;
import br.com.user.service.PontosService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

/** Trilha de missões da home e resumo de pontos do perfil. Sempre do usuário da sessão. */
@RestController
@RequestMapping("/api")
public class MissaoController {

    private final MissaoService missoes;
    private final PontosService pontos;
    private final SessionAuth auth;

    public MissaoController(MissaoService missoes, PontosService pontos, SessionAuth auth) {
        this.missoes = missoes;
        this.pontos = pontos;
        this.auth = auth;
    }

    public record ProgressoReq(Integer percentual) {}

    @GetMapping("/missoes")
    public MissaoService.TrilhaDTO trilha(HttpSession session) {
        return missoes.trilha(auth.requireUser(session));
    }

    @PostMapping("/missoes/{numero}/iniciar")
    public MissaoService.MissaoDTO iniciar(@PathVariable int numero, HttpSession session) {
        return missoes.iniciar(auth.requireUser(session), numero);
    }

    @PostMapping("/missoes/{numero}/progresso")
    public MissaoService.ProgressoMissaoDTO progresso(@PathVariable int numero, @RequestBody(required = false) ProgressoReq req,
                                                     HttpSession session) {
        int pct = req == null || req.percentual() == null ? 0 : req.percentual();
        return missoes.progresso(auth.requireUser(session), numero, pct);
    }

    @PostMapping("/missoes/{numero}/concluir")
    public MissaoService.ConclusaoMissaoDTO concluir(@PathVariable int numero, HttpSession session) {
        return missoes.concluir(auth.requireUser(session), numero);
    }

    /** Pontos do perfil: total e quanto veio de missões, jogos e cursos. */
    @GetMapping("/pontos/me")
    public PontosService.Resumo meusPontos(HttpSession session) {
        return pontos.resumo(auth.requireUser(session));
    }
}
