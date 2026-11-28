package br.com.user.service;

import br.com.user.model.PontoRegistro;
import br.com.user.model.Usuario;
import br.com.user.model.enums.OrigemPontos;
import br.com.user.repo.PontoRegistroRepo;
import br.com.user.repo.UsuarioRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Ponto único de crédito de pontos com extrato (PontoRegistro): soma no saldo de Usuario de forma atômica
 * e guarda a origem, para o perfil mostrar quanto veio de missões, jogos e cursos.
 */
@Service
public class PontosService {

    private final PontoRegistroRepo registros;
    private final UsuarioRepo usuarios;

    public PontosService(PontoRegistroRepo registros, UsuarioRepo usuarios) {
        this.registros = registros;
        this.usuarios = usuarios;
    }

    /** Crédito sempre registrado (ex.: uma partida de jogo). Devolve os pontos creditados. */
    @Transactional
    public int creditar(Long usuarioId, OrigemPontos origem, String referencia, int pontos, int moedas) {
        return gravar(usuarioId, origem, referencia, pontos, moedas, false);
    }

    /** sempreRegistrar: grava a linha mesmo com 0 pontos (marca "já recebeu" em créditos únicos). */
    private int gravar(Long usuarioId, OrigemPontos origem, String referencia, int pontos, int moedas, boolean sempreRegistrar) {
        pontos = Math.max(0, pontos);
        moedas = Math.max(0, moedas);
        if (pontos == 0 && moedas == 0 && !sempreRegistrar) return 0;
        if (pontos > 0 || sempreRegistrar) {
            PontoRegistro r = new PontoRegistro();
            r.setUsuario(usuarios.getReferenceById(usuarioId));
            r.setOrigem(origem);
            r.setReferencia(referencia);
            r.setPontos(pontos);
            registros.saveAndFlush(r);
        }
        if (pontos > 0 || moedas > 0) usuarios.adicionarSaldo(usuarioId, pontos, moedas, Instant.now());
        return pontos;
    }

    /**
     * Crédito único por referência (primeira conclusão de missão, primeiro acerto de exercício...).
     * Trava a linha do usuário para duas requisições simultâneas não creditarem duas vezes.
     * Devolve os pontos concedidos (0 se já tinha recebido).
     */
    @Transactional
    public int creditarUmaVez(Long usuarioId, OrigemPontos origem, String referencia, int pontos) {
        usuarios.travarParaAtualizacao(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "não autenticado"));
        if (registros.existsByUsuarioIdAndReferencia(usuarioId, referencia)) return 0;
        return gravar(usuarioId, origem, referencia, pontos, 0, true);
    }

    public long quantosRecebeu(Long usuarioId, List<String> referencias) {
        if (referencias.isEmpty()) return 0;
        return registros.countByUsuarioIdAndReferenciaIn(usuarioId, referencias);
    }

    public record Resumo(int total, int missoes, int jogos, int cursos, int outros) {}

    /** "outros" = pontos ganhos antes do extrato existir. */
    public Resumo resumo(Usuario u) {
        Map<OrigemPontos, Integer> soma = new EnumMap<>(OrigemPontos.class);
        for (Object[] linha : registros.somaPorOrigem(u.getId())) {
            soma.put((OrigemPontos) linha[0], ((Number) linha[1]).intValue());
        }
        int m = soma.getOrDefault(OrigemPontos.MISSAO, 0);
        int j = soma.getOrDefault(OrigemPontos.JOGO, 0);
        int c = soma.getOrDefault(OrigemPontos.CURSO, 0);
        int total = usuarios.findById(u.getId()).map(Usuario::getPontos).orElse(u.getPontos());
        return new Resumo(total, m, j, c, Math.max(0, total - m - j - c));
    }
}
