package br.com.user.web.dto;

import java.util.List;

/**
 * Resultado da conclusão. xpConcedido é o XP creditado nesta requisição (0 em repetição);
 * cenasPendentes lista as cenas sem resposta correta quando a lição não pôde ser concluída.
 */
public record ConclusaoDTO(boolean concluida, boolean jaConcluida, int xpConcedido, int xpDaLicao, int saldoXp,
                           List<String> cenasPendentes) {}
