package br.com.user.model.roteiro;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Referência a um recurso visual ou sonoro (caminho relativo ao site ou URL https). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Recurso(TipoRecurso tipo, String ref, String descricao) {}
