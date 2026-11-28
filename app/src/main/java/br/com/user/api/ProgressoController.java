package br.com.user.api;

import br.com.user.model.*;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.repo.*;
import br.com.user.security.SessionAuth;
import br.com.user.service.ProgressoService;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController @RequestMapping("/api/progresso")
public class ProgressoController {

    private final ProgressoRepo repo; private final ProgressoService progressoService; private final SessionAuth auth;
    public ProgressoController(ProgressoRepo repo, ProgressoService progressoService, SessionAuth auth){ this.repo=repo; this.progressoService=progressoService; this.auth=auth; }

    public record ProgDTO(Long id, Long usuarioId, Long licaoId, ProgressStatus status, Integer percentual, Integer pontuacao){}

    /**
     * Entrada do sync. usuarioId é opcional e, se enviado, precisa ser o da sessão.
     * pontuacao e status COMPLETED são recusados (400): conclusão e XP são do servidor.
     */
    public record ProgSyncReq(Long usuarioId, Long licaoId, ProgressStatus status, Integer percentual, Integer pontuacao){}

    @GetMapping("/me") public List<ProgDTO> me(HttpSession session){
        Long userId = auth.requireUser(session).getId();
        return repo.findByUsuarioId(userId).stream().map(this::toDTO).toList();
    }

    // Próprio usuário ou ADMIN
    @GetMapping("/usuario/{usuarioId}") public List<ProgDTO> byUsuario(@PathVariable Long usuarioId, HttpSession session){
        auth.requireSelfOrAdmin(session, usuarioId);
        return repo.findByUsuarioId(usuarioId).stream().map(this::toDTO).toList();
    }

    // Sincroniza/atualiza progresso do usuário da sessão (chamável pelo front quando o aluno avança na lição)
    @PostMapping("/sync")
    public ProgDTO sync(@RequestBody ProgSyncReq req, HttpSession session){
        var u = auth.requireUser(session);
        if(req.usuarioId()!=null && !req.usuarioId().equals(u.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "acesso negado");
        if(req.licaoId()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "licaoId obrigatório");
        return toDTO(progressoService.sincronizarLegado(u, req.licaoId(), req.status(), req.percentual(), req.pontuacao()));
    }

    private ProgDTO toDTO(Progresso p){
        return new ProgDTO(p.getId(), p.getUsuario().getId(), p.getLicao().getId(),
                p.getStatus(), p.getPercentual(), p.getPontuacao());
    }
}
