package br.com.user.web.dto;

import br.com.user.model.roteiro.Roteiro;

import java.util.List;

/**
 * GET /api/licoes/{id}/interativa: roteiro validado (cenas na ordem de execução) e exercícios públicos usados nele.
 * cenaAtual: onde o percurso do aluno está segundo o servidor (null se a lição já foi concluída).
 */
public record LicaoInterativaDTO(Long licaoId, Long cursoId, String titulo, Roteiro roteiro,
                                 List<ExercicioPublicoDTO> exercicios, ProgressoLicaoDTO progresso, String cenaAtual) {}
