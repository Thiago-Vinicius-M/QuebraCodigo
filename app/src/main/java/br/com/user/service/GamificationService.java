package br.com.user.service;

import br.com.user.model.Usuario;
import br.com.user.model.enums.OrigemPontos;
import br.com.user.repo.UsuarioRepo;
import br.com.user.web.dto.PremioReq;
import br.com.user.web.dto.PremioResultadoDTO;
import br.com.user.web.dto.RankingEntryDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.IntStream;

/**
 * Recompensas dos JOGOS LEGADOS (pontos calculados no navegador, apenas limitados aqui) e ranking.
 * Não lê nem altera Progresso e não conclui lições: XP de lição é concedido só por LicaoInterativaService.
 * Pode ser desligado com app.gamification.premios-jogos.habilitado=false.
 */
@Service
public class GamificationService {

    /** Maior prêmio legítimo dos jogos atuais é ~300 pts (verdadeiro/falso competitivo). */
    public static final int MAX_PONTOS_POR_PREMIO = 300;
    public static final int MAX_MOEDAS_POR_PREMIO = 20;
    /** Intervalo mínimo entre dois prêmios do mesmo usuário (em memória, por instância). */
    public static final Duration INTERVALO_MINIMO = Duration.ofSeconds(10);

    private final UsuarioRepo usuarios;
    private final Clock clock;
    private final boolean premiosJogosHabilitados;
    /** Extrato de pontos (origem JOGO). Nulo só nos testes unitários antigos. */
    private final PontosService pontos;
    /** Limite de frequência (não é mecanismo de idempotência): zera ao reiniciar e não é compartilhado entre instâncias. */
    private final Map<Long, Instant> ultimoPremio = new ConcurrentHashMap<>();

    @Autowired
    public GamificationService(UsuarioRepo usuarios, PontosService pontos,
                               @Value("${app.gamification.premios-jogos.habilitado:true}") boolean premiosJogosHabilitados) {
        this(usuarios, Clock.systemUTC(), premiosJogosHabilitados, pontos);
    }

    GamificationService(UsuarioRepo usuarios, Clock clock, boolean premiosJogosHabilitados) {
        this(usuarios, clock, premiosJogosHabilitados, null);
    }

    GamificationService(UsuarioRepo usuarios, Clock clock, boolean premiosJogosHabilitados, PontosService pontos) {
        this.usuarios = usuarios;
        this.clock = clock;
        this.premiosJogosHabilitados = premiosJogosHabilitados;
        this.pontos = pontos;
    }

    /**
     * Soma pontos e moedas ao usuário autenticado. O destinatário nunca vem do cliente;
     * valores negativos são rejeitados e valores acima do teto são limitados.
     */
    @Transactional
    public PremioResultadoDTO award(Usuario atual, PremioReq req) {
        if (!premiosJogosHabilitados) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "prêmios de jogos desativados");
        }
        int addPontos = req == null || req.addPontos() == null ? 0 : req.addPontos();
        int addMoedas = req == null || req.addMoedas() == null ? 0 : req.addMoedas();
        if (addPontos < 0 || addMoedas < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "valores do prêmio inválidos");
        }
        addPontos = Math.min(addPontos, MAX_PONTOS_POR_PREMIO);
        addMoedas = Math.min(addMoedas, MAX_MOEDAS_POR_PREMIO);
        if (addPontos == 0 && addMoedas == 0) {
            return resultado(atual, 0, 0);
        }

        reservarIntervalo(atual.getId());

        // Incremento atômico: ler-somar-gravar poderia apagar XP concedido por uma lição concluída ao mesmo tempo
        if (pontos != null) {
            pontos.creditar(atual.getId(), OrigemPontos.JOGO, "jogo:" + nomeDoJogo(req), addPontos, addMoedas);
        } else {
            usuarios.adicionarSaldo(atual.getId(), addPontos, addMoedas, clock.instant());
        }
        return resultado(usuarios.findById(atual.getId()).orElse(atual), addPontos, addMoedas);
    }

    /** Identificador curto do jogo para o extrato; só letras, números e hífen. */
    private static String nomeDoJogo(PremioReq req) {
        String j = req == null || req.jogo() == null ? "" : req.jogo().toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9-]", "");
        if (j.length() > 40) j = j.substring(0, 40);
        return j.isEmpty() ? "desconhecido" : j;
    }

    private static PremioResultadoDTO resultado(Usuario u, int pontosConcedidos, int moedasConcedidas) {
        return new PremioResultadoDTO(u.getId(), u.getNome(), u.getPontos(), u.getMoedas(), pontosConcedidos, moedasConcedidas);
    }

    public List<RankingEntryDTO> rankingTop50() {
        List<Usuario> top = usuarios.findTop50ByOrderByPontosDesc();
        return IntStream.range(0, top.size())
                .mapToObj(i -> new RankingEntryDTO(i + 1, top.get(i).getNome(), top.get(i).getPontos()))
                .toList();
    }

    /** Marca o prêmio de forma atômica; 429 se o anterior foi há menos de INTERVALO_MINIMO. */
    private void reservarIntervalo(Long userId) {
        Instant agora = clock.instant();
        AtomicBoolean permitido = new AtomicBoolean(false);
        ultimoPremio.compute(userId, (id, anterior) -> {
            if (anterior != null && anterior.plus(INTERVALO_MINIMO).isAfter(agora)) {
                return anterior;
            }
            permitido.set(true);
            return agora;
        });
        if (!permitido.get()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "aguarde antes de receber outro prêmio");
        }
    }
}
