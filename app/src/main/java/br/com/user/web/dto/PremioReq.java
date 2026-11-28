package br.com.user.web.dto;

/**
 * Pedido de prêmio enviado pelos jogos. Não há campo de identificação do jogador:
 * o destinatário é sempre o usuário da sessão. Campos extras (ex.: "nome") são ignorados;
 * "jogo" só rotula o extrato de pontos.
 */
public record PremioReq(Integer addPontos, Integer addMoedas, String jogo) {
    public PremioReq(Integer addPontos, Integer addMoedas) { this(addPontos, addMoedas, null); }
}
