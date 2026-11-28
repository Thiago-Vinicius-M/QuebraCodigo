package br.com.user.web.dto;

/** Linha pública do ranking: apenas nome de exibição e pontuação. */
public record RankingEntryDTO(int posicao, String nome, int pontos) {}
