package br.com.user.web.dto;

/** Resposta de /api/gamification/award: saldo do usuário da sessão e quanto foi de fato concedido (após o teto). */
public record PremioResultadoDTO(Long id, String nome, int pontos, int moedas, int pontosConcedidos, int moedasConcedidas) {}
