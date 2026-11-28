package br.com.user.service;

import java.util.Optional;

/**
 * Armazenamento do percurso do aluno da requisição, por lição. Implementado sobre a HttpSession
 * (estado no servidor, fora do alcance do cliente). Não é usado para idempotência de XP, que fica no banco.
 * Leituras e gravações devem ocorrer com a trava do usuário (ProgressoService.travarUsuario) já obtida,
 * o que serializa requisições simultâneas do mesmo aluno.
 */
public interface Percursos {
    Optional<Percurso> obter(Long licaoId);
    void gravar(Long licaoId, Percurso percurso);
}
