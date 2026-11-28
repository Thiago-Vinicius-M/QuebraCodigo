package br.com.user.repo;

import br.com.user.model.Usuario;

import java.util.Optional;

public interface UsuarioRepoTrava {
    /**
     * SELECT ... FOR UPDATE na linha do usuário, com o estado recarregado do banco: serializa, por usuário,
     * as escritas de progresso e saldo até o fim da transação. Não depende de constraints em "progresso"
     * (não confirmadas no banco real). Exige transação ativa.
     */
    Optional<Usuario> travarParaAtualizacao(Long id);
}
