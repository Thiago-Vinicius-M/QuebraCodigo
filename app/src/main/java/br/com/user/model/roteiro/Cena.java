package br.com.user.model.roteiro;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * Uma cena do roteiro. A ordem é dada por "proxima" (encadeamento explícito a partir de Roteiro.inicio).
 * Campos novos (cenário, narração...) entram numa nova versão do esquema, sem mudar o motor.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Cena(
        String id,
        TipoCena tipo,
        String texto,
        /** Identificador do personagem que fala (só DIALOGUE). */
        String personagem,
        List<Recurso> recursos,
        Avanco avanco,
        /** Id da próxima cena; ausente apenas em END. */
        String proxima,
        /** Exercício cadastrado da mesma lição (só EXERCISE). O gabarito fica no exercício, nunca aqui. */
        Long exercicioId
) {}
