package br.com.user.api;

import br.com.user.model.roteiro.Roteiro;
import br.com.user.security.SessionAuth;
import br.com.user.service.LicaoInterativaService;
import br.com.user.web.PercursosNaSessao;
import br.com.user.web.dto.*;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * API do motor de lições interativas. O aluno vem sempre da sessão; roteiro, exercício de cada cena,
 * regra de correção, status e XP são decididos no servidor.
 */
@RestController @RequestMapping("/api/licoes/{licaoId}")
public class LicaoInterativaController {
    private final LicaoInterativaService service; private final SessionAuth auth;
    public LicaoInterativaController(LicaoInterativaService service, SessionAuth auth){ this.service=service; this.auth=auth; }

    // Roteiro validado + exercícios públicos + progresso e cena atual do aluno da sessão
    @GetMapping("/interativa") public LicaoInterativaDTO consultar(@PathVariable Long licaoId, HttpSession session){
        return service.consultar(licaoId, auth.requireUser(session), new PercursosNaSessao(session));
    }

    // Conclui a cena atual (não EXERCISE); a próxima vem do roteiro do servidor
    @PostMapping("/interativa/avanco") public AvancoDTO avancar(@PathVariable Long licaoId,
            @Valid @RequestBody AvancoReq req, HttpSession session){
        return service.avancar(licaoId, auth.requireUser(session), req, new PercursosNaSessao(session));
    }

    @PostMapping("/interativa/respostas") public RespostaCenaDTO responder(@PathVariable Long licaoId,
            @Valid @RequestBody RespostaCenaReq req, HttpSession session){
        return service.responder(licaoId, auth.requireUser(session), req, new PercursosNaSessao(session));
    }

    // 200 quando concluída (ou já estava); 422 com as cenas pendentes quando o percurso ou as respostas não bastam
    @PostMapping("/interativa/conclusao") public ResponseEntity<ConclusaoDTO> concluir(@PathVariable Long licaoId,
            @Valid @RequestBody ConclusaoReq req, HttpSession session){
        ConclusaoDTO r = service.concluir(licaoId, auth.requireUser(session), req, new PercursosNaSessao(session));
        return ResponseEntity.status(r.concluida() ? HttpStatus.OK : HttpStatus.UNPROCESSABLE_ENTITY).body(r);
    }

    // Gerenciamento do roteiro: só ADMIN. Corpo lido como texto para a validação estrita (ex.: chaves duplicadas).
    @GetMapping("/roteiro") public RoteiroAdminDTO roteiro(@PathVariable Long licaoId, HttpSession session){
        auth.requireAdmin(session);
        return service.roteiroParaAdmin(licaoId);
    }

    @PutMapping(value = "/roteiro", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Roteiro salvarRoteiro(@PathVariable Long licaoId, @RequestBody String corpo, HttpSession session){
        auth.requireAdmin(session);
        return service.salvarRoteiro(licaoId, corpo);
    }
}
