package br.com.user.web.dto;

/** Pontuação do próprio usuário autenticado (resposta de /api/usuarios/sync e /api/gamification/award). */
public record UsuarioSaldoDTO(Long id, String nome, int pontos, int moedas) {}
