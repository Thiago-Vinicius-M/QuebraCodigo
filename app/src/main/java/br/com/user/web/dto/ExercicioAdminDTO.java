package br.com.user.web.dto;

import br.com.user.model.enums.Difficulty;
import br.com.user.model.enums.ExerciseType;

/** Visão completa (com gabarito): entrada e saída das rotas de ADMIN de /api/exercicios. */
public record ExercicioAdminDTO(Long id, Long licaoId, Long jogoId, ExerciseType tipo, Difficulty dificuldade, String enunciado,
                                String dados, String respostaEsperada, Integer pontos) {}
