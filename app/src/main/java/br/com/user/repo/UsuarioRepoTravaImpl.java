package br.com.user.repo;

import br.com.user.model.Usuario;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

import java.util.Optional;

class UsuarioRepoTravaImpl implements UsuarioRepoTrava {

    @PersistenceContext
    private EntityManager em;

    @Override
    public Optional<Usuario> travarParaAtualizacao(Long id) {
        Usuario u = em.find(Usuario.class, id);
        if (u == null) return Optional.empty();
        // refresh com trava: com open-in-view o usuário já pode estar no contexto (carregado pelo SessionAuth)
        // com valores antigos; uma query com @Lock travaria a linha sem recarregar pontos/moedas.
        em.refresh(u, LockModeType.PESSIMISTIC_WRITE);
        return Optional.of(u);
    }
}
