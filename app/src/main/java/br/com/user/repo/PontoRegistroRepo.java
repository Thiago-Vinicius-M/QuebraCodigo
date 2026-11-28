package br.com.user.repo;

import br.com.user.model.PontoRegistro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PontoRegistroRepo extends JpaRepository<PontoRegistro, Long> {
    boolean existsByUsuarioIdAndReferencia(Long usuarioId, String referencia);

    long countByUsuarioIdAndReferenciaIn(Long usuarioId, Collection<String> referencias);

    /** Linhas [origem, soma]. */
    @Query("select p.origem, coalesce(sum(p.pontos), 0) from PontoRegistro p where p.usuario.id = :id group by p.origem")
    List<Object[]> somaPorOrigem(@Param("id") Long usuarioId);
}
