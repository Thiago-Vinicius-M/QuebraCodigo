package br.com.user.web.dto;

import java.util.List;

/** GET /api/licoes/{id}/roteiro (ADMIN): conteúdo armazenado e resultado da validação atual. */
public record RoteiroAdminDTO(Long licaoId, boolean interativa, boolean valido, List<String> erros, String conteudo) {}
