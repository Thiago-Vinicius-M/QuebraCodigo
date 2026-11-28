package br.com.user.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Resposta do aluno a uma cena EXERCISE. Não há campo de exercício, regra, usuário ou resultado:
 * o exercício vem da cena no roteiro do servidor e o aluno, da sessão.
 */
public record RespostaCenaReq(
        @NotBlank @Size(max = 64) String cenaId,
        @NotNull @Size(max = 10000) String resposta,
        @Size(max = 10000) String saida
) {}
