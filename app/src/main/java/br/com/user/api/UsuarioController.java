package br.com.user.api;

import br.com.user.security.SessionAuth;
import br.com.user.service.UsuarioService;
import br.com.user.web.dto.UsuarioAdminReq;
import br.com.user.web.dto.UsuarioDTO;
import br.com.user.web.dto.UsuarioSaldoDTO;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioService service; private final SessionAuth auth;
    public UsuarioController(UsuarioService service, SessionAuth auth){ this.service = service; this.auth = auth; }

    // Lista geral (contém e-mail e papel): só ADMIN
    @GetMapping public List<UsuarioDTO> list(HttpSession session){
        auth.requireAdmin(session);
        return service.listAll();
    }

    // Usado pelos jogos na primeira conexão. O corpo legado ({nome, pontos, moedas}) é ignorado:
    // o usuário vem da sessão e a pontuação só muda pelo servidor.
    @PostMapping("/sync")
    public UsuarioSaldoDTO sync(HttpSession session){
        return service.sync(auth.requireUser(session));
    }

    // CRUD administrativo
    @PostMapping public UsuarioDTO create(@Valid @RequestBody UsuarioAdminReq req, HttpSession session){
        auth.requireAdmin(session);
        return service.create(req);
    }

    @PutMapping("/{id}") public UsuarioDTO update(@PathVariable Long id, @Valid @RequestBody UsuarioAdminReq req, HttpSession session){
        auth.requireAdmin(session);
        return service.update(id, req);
    }

    @DeleteMapping("/{id}") public void delete(@PathVariable Long id, HttpSession session){
        auth.requireAdmin(session);
        service.delete(id);
    }
}
