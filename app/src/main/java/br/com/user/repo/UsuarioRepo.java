package br.com.user.repo;
import br.com.user.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.*;

public interface UsuarioRepo extends JpaRepository<Usuario, Long>, UsuarioRepoTrava {
    Optional<Usuario> findByNome(String nome);

    Optional<Usuario> findByEmailIgnoreCase(String email);
    Optional<Usuario> findByResetToken(String resetToken);

    List<Usuario> findTop50ByOrderByPontosDesc();

    /** Incremento atômico no banco: não perde atualizações concorrentes (lições x jogos), ao contrário de ler-somar-gravar. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Usuario u set u.pontos = u.pontos + :pontos, u.moedas = u.moedas + :moedas, u.updatedAt = :agora where u.id = :id")
    int adicionarSaldo(@Param("id") Long id, @Param("pontos") int pontos, @Param("moedas") int moedas, @Param("agora") Instant agora);
}
