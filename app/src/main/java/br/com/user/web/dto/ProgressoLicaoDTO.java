package br.com.user.web.dto;

import br.com.user.model.enums.ProgressStatus;

/** Progresso do aluno da sessão na lição; xpDaLicao é o XP concedido na conclusão (Progresso.pontuacao). */
public record ProgressoLicaoDTO(ProgressStatus status, int percentual, boolean concluida, int xpDaLicao) {}
