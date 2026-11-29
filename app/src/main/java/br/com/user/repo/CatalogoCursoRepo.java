package br.com.user.repo;
import br.com.user.model.CatalogoCurso;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface CatalogoCursoRepo extends JpaRepository<CatalogoCurso, Long> {
    Optional<CatalogoCurso> findByCodigo(String codigo);
    List<CatalogoCurso> findByVisivelTrueOrderByOrdemAscIdAsc();
}
