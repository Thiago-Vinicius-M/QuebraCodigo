package br.com.user.api;

import br.com.user.service.GamificationService;
import br.com.user.web.dto.RankingEntryDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard") // <-- rota distinta
public class LeaderboardController {

    private final GamificationService gamification;
    public LeaderboardController(GamificationService gamification) { this.gamification = gamification; }

    @GetMapping
    public ResponseEntity<List<RankingEntryDTO>> top() {
        return ResponseEntity.ok(gamification.rankingTop50());
    }
}
