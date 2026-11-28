package br.com.user.api;

import br.com.user.repo.ExercicioRepo;
import br.com.user.security.SessionAuth;
import br.com.user.service.CursoPontosService;
import br.com.user.service.ExercicioAdminService;
import br.com.user.service.ExercicioService;
import br.com.user.web.dto.ExercicioAdminDTO;
import br.com.user.web.dto.ExercicioPublicoDTO;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/exercicios")
public class ExercicioController {
    private final ExercicioRepo repo; private final ExercicioService service; private final ExercicioAdminService admin;
    private final SessionAuth auth; private final CursoPontosService cursoPontos;
    public ExercicioController(ExercicioRepo repo, ExercicioService service, ExercicioAdminService admin, SessionAuth auth,
                               CursoPontosService cursoPontos){
        this.repo=repo; this.service=service; this.admin=admin; this.auth=auth; this.cursoPontos=cursoPontos;
    }

    /** resposta: alternativa escolhida ou código; saida: saída obtida no navegador (só JS/TS). */
    public record RespostaReq(@NotNull @Size(max = 10000) String resposta, @Size(max = 10000) String saida){}

    // Visão do aluno (ExercicioPublicoDTO): sem respostaEsperada e com "dados" filtrado
    @GetMapping public List<ExercicioPublicoDTO> list(){ return repo.findAll().stream().map(service::paraAluno).toList(); }
    @GetMapping("/licao/{licaoId}") public List<ExercicioPublicoDTO> byLicao(@PathVariable Long licaoId){ return repo.findByLicaoId(licaoId).stream().map(service::paraAluno).toList(); }

    // Validação da resposta no servidor; devolve só acerto/erro e mensagem
    // No acerto, credita os pontos do exercício (uma vez por usuário) e o bônus do curso ao fechar todos
    @PostMapping("/{id}/responder") public ExercicioService.Resultado responder(@PathVariable Long id, @Valid @RequestBody RespostaReq req,
                                                                            HttpSession session){
        var r = service.responder(id, req.resposta(), req.saida());
        if (r.correto()) cursoPontos.aoAcertar(auth.requireUser(session), id);
        return r;
    }

    // Administração: só ADMIN. Regras (inclusive integridade com roteiros) no ExercicioAdminService.
    @GetMapping("/admin") public List<ExercicioAdminDTO> listAdmin(HttpSession session){
        auth.requireAdmin(session);
        return admin.listar();
    }

    @PostMapping public ExercicioAdminDTO create(@Valid @RequestBody ExercicioAdminDTO dto, HttpSession session){
        auth.requireAdmin(session);
        return admin.criar(dto);
    }
    @PutMapping("/{id}") public ExercicioAdminDTO update(@PathVariable Long id, @Valid @RequestBody ExercicioAdminDTO dto, HttpSession session){
        auth.requireAdmin(session);
        return admin.atualizar(id, dto);
    }
    @DeleteMapping("/{id}") public void delete(@PathVariable Long id, HttpSession session){
        auth.requireAdmin(session);
        admin.excluir(id);
    }
}
