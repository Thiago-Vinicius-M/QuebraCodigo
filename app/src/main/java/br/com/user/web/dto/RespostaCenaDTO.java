package br.com.user.web.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Resultado da correção de uma cena; proximaCena só vem quando a resposta está correta. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RespostaCenaDTO(String cenaId, boolean correto, String mensagem, String saida, String proximaCena) {}
