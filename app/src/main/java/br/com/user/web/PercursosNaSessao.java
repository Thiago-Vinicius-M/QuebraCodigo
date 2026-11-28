package br.com.user.web;

import br.com.user.service.Percurso;
import br.com.user.service.Percursos;
import jakarta.servlet.http.HttpSession;

import java.util.Optional;

/**
 * Percursos guardados na HttpSession: o cliente não pode alterá-los. Perder a sessão (expiração, logout,
 * reinício do servidor, outra instância sem sessão compartilhada) apenas obriga a refazer o percurso;
 * nunca permite concluir sem ele.
 */
public final class PercursosNaSessao implements Percursos {

    private static final String PREFIXO = "qc.percurso.licao.";
    private final HttpSession session;

    public PercursosNaSessao(HttpSession session) {
        this.session = session;
    }

    @Override
    public Optional<Percurso> obter(Long licaoId) {
        return session.getAttribute(PREFIXO + licaoId) instanceof Percurso p ? Optional.of(p) : Optional.empty();
    }

    @Override
    public void gravar(Long licaoId, Percurso percurso) {
        session.setAttribute(PREFIXO + licaoId, percurso);
    }
}
