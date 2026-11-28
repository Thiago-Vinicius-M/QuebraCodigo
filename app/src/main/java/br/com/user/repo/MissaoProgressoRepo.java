package br.com.user.repo;

import br.com.user.model.MissaoProgresso;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MissaoProgressoRepo extends JpaRepository<MissaoProgresso, Long> {
    List<MissaoProgresso> findByUsuarioId(Long usuarioId);
    Optional<MissaoProgresso> findByUsuarioIdAndNumero(Long usuarioId, int numero);
}
