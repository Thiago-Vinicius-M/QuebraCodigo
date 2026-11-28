package br.com.user.service;

import br.com.user.model.Licao;
import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.repo.LicaoRepo;
import br.com.user.repo.ProgressoRepo;
import br.com.user.repo.UsuarioRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

/**
 * Escrita de progresso. Toda criação/alteração passa por {@link #travarUsuario}: sem a trava, duas requisições
 * simultâneas poderiam inserir duas linhas para o mesmo usuário e lição (a constraint única declarada em
 * Progresso não está confirmada no banco real).
 */
@Service
public class ProgressoService {

    private final ProgressoRepo progressos;
    private final UsuarioRepo usuarios;
    private final LicaoRepo licoes;
    private final RoteiroService roteiros;

    public ProgressoService(ProgressoRepo progressos, UsuarioRepo usuarios, LicaoRepo licoes, RoteiroService roteiros) {
        this.progressos = progressos;
        this.usuarios = usuarios;
        this.licoes = licoes;
        this.roteiros = roteiros;
    }

    /** SELECT ... FOR UPDATE no usuário até o fim da transação corrente (exige transação ativa). */
    public Usuario travarUsuario(Long usuarioId) {
        return usuarios.travarParaAtualizacao(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "não autenticado"));
    }

    public Optional<Progresso> buscar(Long usuarioId, Long licaoId) {
        return progressos.findFirstByUsuarioIdAndLicaoIdOrderByIdAsc(usuarioId, licaoId);
    }

    /** Exige {@link #travarUsuario} antes, na mesma transação. */
    public Progresso obterOuCriar(Usuario travado, Licao licao) {
        return buscar(travado.getId(), licao.getId()).orElseGet(() -> {
            Progresso p = new Progresso();
            p.setUsuario(travado);
            p.setLicao(licao);
            p.setStatus(ProgressStatus.IN_PROGRESS);
            return progressos.saveAndFlush(p);
        });
    }

    /**
     * POST /api/progresso/sync (fluxo legado). Status e pontuação de conclusão são do servidor:
     * o cliente não envia pontuação, não marca COMPLETED e não reabre lição concluída.
     * Lições interativas são registradas apenas pelo motor (LicaoInterativaService).
     */
    @Transactional
    public Progresso sincronizarLegado(Usuario atual, Long licaoId, ProgressStatus status, Integer percentual, Integer pontuacao) {
        if (pontuacao != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "pontuacao é calculada pelo servidor");
        }
        if (status == ProgressStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "a conclusão é registrada pelo servidor");
        }
        Licao l = licoes.findById(licaoId).orElseThrow();
        if (roteiros.pareceRoteiro(l.getConteudo())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "lição interativa: use /api/licoes/{id}/interativa");
        }
        Progresso p = obterOuCriar(travarUsuario(atual.getId()), l);
        if (p.getStatus() != ProgressStatus.COMPLETED) {
            if (status != null) p.setStatus(status);
            if (percentual != null) p.setPercentual(percentual);
        }
        p.setUltimoAcesso(Instant.now());
        return progressos.save(p);
    }
}
