package br.com.user.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** O aluno terminou a cena atual (NARRATION, DIALOGUE ou INTERACTION). O destino é decidido pelo servidor. */
public record AvancoReq(@NotBlank @Size(max = 64) String cenaId) {}
