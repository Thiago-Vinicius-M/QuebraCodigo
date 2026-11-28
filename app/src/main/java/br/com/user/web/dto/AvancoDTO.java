package br.com.user.web.dto;

/**
 * Resultado do avanço: a cena em que o aluno passa a estar (pelo roteiro do servidor).
 * podeConcluir: o percurso chegou ao END. revisao: lição já concluída, navegação livre sem gravar nada.
 */
public record AvancoDTO(String cenaAtual, boolean podeConcluir, boolean revisao) {}
