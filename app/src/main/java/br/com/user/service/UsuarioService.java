package br.com.user.service;

import br.com.user.model.Usuario;
import br.com.user.model.enums.Role;
import br.com.user.repo.UsuarioRepo;
import br.com.user.web.dto.UsuarioAdminReq;
import br.com.user.web.dto.UsuarioDTO;
import br.com.user.web.dto.UsuarioSaldoDTO;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class UsuarioService {

    private final UsuarioRepo repo;

    public UsuarioService(UsuarioRepo repo) {
        this.repo = repo;
    }

    public List<UsuarioDTO> listAll() {
        return repo.findAll().stream().map(this::toDTO).toList();
    }

    /**
     * Usado pelos jogos ao abrir: devolve o saldo do usuário da sessão.
     * Não cria usuários nem aceita pontos/moedas do cliente.
     */
    public UsuarioSaldoDTO sync(Usuario atual) {
        return toSaldoDTO(atual);
    }

    public UsuarioDTO create(UsuarioAdminReq req) {
        if (req.nome() == null || req.nome().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nome obrigatório");
        }
        var u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(req.email());
        u.setRole(req.role() == null ? Role.USER : req.role());
        u.setPontos(req.pontos() == null ? 0 : req.pontos());
        u.setMoedas(req.moedas() == null ? 0 : req.moedas());
        return toDTO(repo.save(u));
    }

    /** Atualização parcial: só altera os campos enviados. */
    public UsuarioDTO update(Long id, UsuarioAdminReq req) {
        var u = repo.findById(id).orElseThrow();
        if (req.nome() != null && !req.nome().isBlank()) {
            u.setNome(req.nome().trim());
        }
        if (req.email() != null) {
            u.setEmail(req.email());
        }
        if (req.role() != null) {
            u.setRole(req.role());
        }
        if (req.pontos() != null) {
            u.setPontos(req.pontos());
        }
        if (req.moedas() != null) {
            u.setMoedas(req.moedas());
        }
        return toDTO(repo.save(u));
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }

    public static UsuarioSaldoDTO toSaldoDTO(Usuario u) {
        return new UsuarioSaldoDTO(u.getId(), u.getNome(), u.getPontos(), u.getMoedas());
    }

    private UsuarioDTO toDTO(Usuario u) {
        return new UsuarioDTO(u.getId(), u.getNome(), u.getEmail(), u.getRole(), u.getPontos(), u.getMoedas());
    }
}
