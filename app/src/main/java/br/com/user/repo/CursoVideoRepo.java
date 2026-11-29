package br.com.user.repo;
import br.com.user.model.CursoVideo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface CursoVideoRepo extends JpaRepository<CursoVideo, Long> {
    List<CursoVideo> findByCursoCodigoAndAtivoTrueOrderByOrdemAscIdAsc(String cursoCodigo);
    List<CursoVideo> findByCursoCodigoAndSecaoIdAndAtivoTrueOrderByOrdemAscIdAsc(String cursoCodigo, String secaoId);
    boolean existsByCursoCodigoAndUrl(String cursoCodigo, String url);
}
