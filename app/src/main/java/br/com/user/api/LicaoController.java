package br.com.user.api;

import br.com.user.model.Curso;
import br.com.user.model.Licao;
import br.com.user.repo.CursoRepo;
import br.com.user.repo.JogoRepo;
import br.com.user.repo.LicaoRepo;
import br.com.user.security.SessionAuth;
import br.com.user.service.RoteiroInvalidoException;
import br.com.user.service.RoteiroService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/licoes")
public class LicaoController {
    private final LicaoRepo licoes; private final CursoRepo cursos; private final JogoRepo jogos; private final SessionAuth auth;
    private final RoteiroService roteiros;
    public LicaoController(LicaoRepo licoes, CursoRepo cursos, JogoRepo jogos, SessionAuth auth, RoteiroService roteiros){
        this.licoes=licoes; this.cursos=cursos; this.jogos=jogos; this.auth=auth; this.roteiros=roteiros;
    }

    /** interativa=true: o conteúdo é um roteiro do motor (servido só por /api/licoes/{id}/interativa) e não vai em "conteudo". */
    public record LicaoDTO(Long id, Long cursoId, String titulo, String conteudo, Integer ordem, Long jogoId, Boolean interativa){}

    // Leituras em transação: "conteudo" é @Lob, que no Postgres vira oid (large object), e o driver
    // só lê large object dentro de transação; fora dela a resposta era 500.
    @Transactional(readOnly = true)
    @GetMapping public List<LicaoDTO> list(){ return licoes.findAll().stream().map(this::toDTO).toList(); }
    @Transactional(readOnly = true)
    @GetMapping("/{id}") public LicaoDTO get(@PathVariable Long id){ return toDTO(licoes.findById(id).orElseThrow()); }
    @Transactional(readOnly = true)
    @GetMapping("/curso/{cursoId}") public List<LicaoDTO> byCurso(@PathVariable Long cursoId){
        return licoes.findByCursoIdOrderByOrdemAsc(cursoId).stream().map(this::toDTO).toList();
    }

    // Escrita: só ADMIN
    @PostMapping public LicaoDTO create(@Valid @RequestBody LicaoDTO dto, HttpSession session){
        auth.requireAdmin(session);
        Curso curso = cursos.findById(dto.cursoId()).orElseThrow();
        var l = new Licao(); l.setCurso(curso); l.setTitulo(dto.titulo());
        l.setConteudo(conteudoValidado(dto.conteudo(), null)); l.setOrdem(dto.ordem()==null?1:dto.ordem());
        if(dto.jogoId()!=null) l.setJogo(jogos.findById(dto.jogoId()).orElseThrow());
        return toDTO(licoes.save(l));
    }
    @PutMapping("/{id}") public LicaoDTO update(@PathVariable Long id, @Valid @RequestBody LicaoDTO dto, HttpSession session){
        auth.requireAdmin(session);
        var l = licoes.findById(id).orElseThrow();
        if(dto.cursoId()!=null) l.setCurso(cursos.findById(dto.cursoId()).orElseThrow());
        if(dto.titulo()!=null) l.setTitulo(dto.titulo());
        l.setConteudo(conteudoValidado(dto.conteudo(), id));
        if(dto.ordem()!=null) l.setOrdem(dto.ordem());
        if(dto.jogoId()!=null) l.setJogo(jogos.findById(dto.jogoId()).orElse(null));
        return toDTO(licoes.save(l));
    }
    @DeleteMapping("/{id}") public void delete(@PathVariable Long id, HttpSession session){
        auth.requireAdmin(session);
        licoes.deleteById(id);
    }

    // Roteiro só é gravado se válido (o mesmo validador do PUT /roteiro); HTML legado segue como antes
    private String conteudoValidado(String conteudo, Long licaoId){
        if(!roteiros.pareceRoteiro(conteudo)) return conteudo;
        var v = roteiros.validar(conteudo, licaoId);
        if(!v.valido()) throw new RoteiroInvalidoException(v.erros());
        return roteiros.serializar(v.roteiro());
    }

    private LicaoDTO toDTO(Licao l){
        boolean interativa = roteiros.pareceRoteiro(l.getConteudo());
        return new LicaoDTO(l.getId(),
                l.getCurso()==null?null:l.getCurso().getId(),
                l.getTitulo(), interativa ? null : l.getConteudo(), l.getOrdem(),
                l.getJogo()==null?null:l.getJogo().getId(), interativa);
    }
}
