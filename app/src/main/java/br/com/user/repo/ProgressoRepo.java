package br.com.user.repo;
import br.com.user.model.Progresso;
import br.com.user.model.enums.ProgressStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.*;

public interface ProgressoRepo extends JpaRepository<Progresso, Long> {
    Optional<Progresso> findByUsuarioIdAndLicaoId(Long usuarioId, Long licaoId);
    List<Progresso> findByUsuarioId(Long usuarioId);

    /** Tolera linhas duplicadas antigas (a unicidade usuario+lição não está confirmada no banco): usa sempre a mais antiga. */
    Optional<Progresso> findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(Long usuarioId, Long licaoId);

    long countByUsuarioIdAndLicaoId(Long usuarioId, Long licaoId);

    /**
     * Conclui só se ainda não estiver concluído (compare-and-set). Retorna 1 para quem concluiu e 0 se já estava
     * concluído: em PostgreSQL READ COMMITTED, um UPDATE concorrente na mesma linha reavalia o WHERE após o bloqueio.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Progresso p set p.status = :concluido, p.percentual = 100, p.pontuacao = :xp, "
            + "p.ultimoAcesso = :agora, p.updatedAt = :agora where p.id = :id and p.status <> :concluido")
    int concluirSeAberto(@Param("id") Long id, @Param("xp") int xp, @Param("agora") Instant agora,
                         @Param("concluido") ProgressStatus concluido);

    /** Painel do admin: ao apagar uma sessão de curso, o progresso dos alunos nela vai junto. */
    @Modifying(flushAutomatically = true)
    @Query("delete from Progresso p where p.licao.id = :licaoId")
    int apagarDaLicao(@Param("licaoId") Long licaoId);
}
