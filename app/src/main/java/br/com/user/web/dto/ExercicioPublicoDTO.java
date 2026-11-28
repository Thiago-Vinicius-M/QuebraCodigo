package br.com.user.web.dto;

import br.com.user.model.enums.Difficulty;
import br.com.user.model.enums.ExerciseType;

/** Visão do aluno de um exercício: sem respostaEsperada e com "dados" sem marcadores de gabarito. */
public record ExercicioPublicoDTO(Long id, Long licaoId, Long jogoId, ExerciseType tipo, Difficulty dificuldade,
                                  String enunciado, String dados, Integer pontos) {}
