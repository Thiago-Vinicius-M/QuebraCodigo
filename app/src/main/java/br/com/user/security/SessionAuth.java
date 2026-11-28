package br.com.user.security;

import br.com.user.model.Usuario;
import br.com.user.model.enums.Role;
import br.com.user.repo.UsuarioRepo;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Regras de autorização baseadas na HttpSession.
 * A identidade vem sempre do atributo "userId" gravado no login; o papel é lido do banco
 * a cada verificação (nunca do cliente nem de um valor em cache na sessão).
 */
@Component
public class SessionAuth {

    public static final String ATTR_USER_ID = "userId";

    private final UsuarioRepo usuarios;

    public SessionAuth(UsuarioRepo usuarios) {
        this.usuarios = usuarios;
    }

    /** Usuário autenticado na sessão; 401 se não houver. */
    public Usuario requireUser(HttpSession session) {
        Object id = session == null ? null : session.getAttribute(ATTR_USER_ID);
        if (!(id instanceof Long userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "não autenticado");
        }
        return usuarios.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "não autenticado"));
    }

    /** Usuário autenticado com papel ADMIN; 401 sem sessão, 403 para os demais papéis. */
    public Usuario requireAdmin(HttpSession session) {
        Usuario u = requireUser(session);
        if (!isAdmin(u)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "acesso restrito a administradores");
        }
        return u;
    }

    /** Permite o acesso ao próprio usuário ou a um ADMIN; 403 caso contrário. */
    public Usuario requireSelfOrAdmin(HttpSession session, Long usuarioId) {
        Usuario u = requireUser(session);
        if (!u.getId().equals(usuarioId) && !isAdmin(u)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "acesso negado");
        }
        return u;
    }

    public boolean isAdmin(Usuario u) {
        return u != null && u.getRole() == Role.ADMIN;
    }
}
