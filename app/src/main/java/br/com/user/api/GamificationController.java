package br.com.user.api;

import br.com.user.security.SessionAuth;
import br.com.user.service.GamificationService;
import br.com.user.web.dto.PremioReq;
import br.com.user.web.dto.RankingEntryDTO;
import br.com.user.web.dto.PremioResultadoDTO;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller de gamificação:
 * - award: soma pontos/moedas ao usuário da sessão
 * - ranking: lista top por pontos (somente dados públicos)
 *
 * ATENÇÃO: NÃO expõe /api/usuarios/sync para evitar colisão com UsuarioController.
 */
@RestController
@RequestMapping("/api")
public class GamificationController {

    private final GamificationService gamification;
    private final SessionAuth auth;

    public GamificationController(GamificationService gamification, SessionAuth auth) {
        this.gamification = gamification;
        this.auth = auth;
    }

    /** Soma pontos e moedas ao usuário autenticado; qualquer "nome" enviado no corpo é ignorado. */
    @PostMapping("/gamification/award")
    public ResponseEntity<PremioResultadoDTO> award(@RequestBody(required = false) PremioReq body, HttpSession session){
        return ResponseEntity.ok(gamification.award(auth.requireUser(session), body));
    }

    /** Ranking por pontos (top 50). */
    @GetMapping("/ranking")
    public ResponseEntity<List<RankingEntryDTO>> ranking(){
        return ResponseEntity.ok(gamification.rankingTop50());
    }
}
