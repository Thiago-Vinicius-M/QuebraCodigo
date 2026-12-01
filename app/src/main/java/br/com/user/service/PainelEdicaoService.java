package br.com.user.service;

import br.com.user.model.CatalogoCurso;
import br.com.user.model.Curso;
import br.com.user.model.Licao;
import br.com.user.repo.CatalogoCursoRepo;
import br.com.user.repo.CursoRepo;
import br.com.user.repo.CursoVideoRepo;
import br.com.user.repo.LicaoRepo;
import br.com.user.repo.ProgressoRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Edição de cursos pelo painel do admin.
 * <ul>
 *   <li>Curso criado no painel: título, descrição, imagem e sessões (título e conteúdo; acrescentar, tirar e reordenar).</li>
 *   <li>Curso nativo (conteúdo em static/courses/conteudo): só o card da home (título e imagem). As sessões
 *       ficam no arquivo do curso; os vídeos de cada sessão continuam em /api/admin/videos.</li>
 * </ul>
 */
@Service
public class PainelEdicaoService {

    public record SecaoDTO(Long id, String titulo, String conteudo, int ordem) {}
    public record CursoDetalheDTO(String codigo, String titulo, String descricao, String imagem, boolean nativo, List<SecaoDTO> secoes) {}
    /** id null = sessão nova; sessão existente que não vier na lista é apagada (com os vídeos e o progresso dela). */
    public record SecaoEdicaoReq(Long id, String titulo, String conteudo) {}
    public record CursoEdicaoReq(String titulo, String descricao, String imagem, List<SecaoEdicaoReq> secoes) {}

    private final CatalogoCursoRepo catalogo;
    private final CursoRepo cursos;
    private final LicaoRepo licoes;
    private final CursoVideoRepo videos;
    private final ProgressoRepo progresso;

    public PainelEdicaoService(CatalogoCursoRepo catalogo, CursoRepo cursos, LicaoRepo licoes,
                               CursoVideoRepo videos, ProgressoRepo progresso) {
        this.catalogo = catalogo; this.cursos = cursos; this.licoes = licoes; this.videos = videos; this.progresso = progresso;
    }

    /** Transação: o conteúdo da lição é @Lob (oid no Postgres) e só pode ser lido dentro de uma. */
    @Transactional(readOnly = true)
    public CursoDetalheDTO detalhe(String codigo) {
        CatalogoCurso c = cardDoCatalogo(codigo);
        if (c.isNativo()) return new CursoDetalheDTO(c.getCodigo(), c.getTitulo(), null, c.getImagem(), true, List.of());
        Curso curso = cursoDoBanco(c.getCodigo());
        List<SecaoDTO> secoes = licoes.findByCursoIdOrderByOrdemAsc(curso.getId()).stream()
                .map(l -> new SecaoDTO(l.getId(), l.getTitulo(), l.getConteudo() == null ? "" : l.getConteudo(), l.getOrdem()))
                .toList();
        return new CursoDetalheDTO(c.getCodigo(), c.getTitulo(), curso.getDescricao(), c.getImagem(), false, secoes);
    }

    @Transactional
    public CursoDetalheDTO editar(String codigo, CursoEdicaoReq req) {
        if (req == null) throw invalido("Envie os dados do curso.");
        CatalogoCurso c = cardDoCatalogo(codigo);
        String titulo = texto(req.titulo(), "título", 120);
        String imagem = imagemOpcional(req.imagem());
        c.setTitulo(titulo);
        c.setImagem(imagem);
        catalogo.save(c);
        if (c.isNativo()) return detalhe(codigo);

        Curso curso = cursoDoBanco(c.getCodigo());
        String descricao = req.descricao() == null || req.descricao().isBlank() ? null : req.descricao().strip();
        if (descricao != null && descricao.length() > 1000) throw invalido("Descrição muito longa (máx. 1000).");
        curso.setTitulo(titulo);
        curso.setDescricao(descricao);

        List<SecaoEdicaoReq> pedidas = req.secoes() == null ? List.of() : req.secoes();
        if (pedidas.isEmpty()) throw invalido("O curso precisa de pelo menos uma sessão.");

        Map<Long, Licao> atuais = licoes.findByCursoIdOrderByOrdemAsc(curso.getId()).stream()
                .collect(Collectors.toMap(Licao::getId, Function.identity()));
        var mantidas = new HashSet<Long>();
        var salvar = new ArrayList<Licao>();
        int ordem = 1;
        for (SecaoEdicaoReq s : pedidas) {
            if (s == null) throw invalido("Sessão vazia.");
            Licao l;
            if (s.id() == null) {
                l = new Licao();
                l.setCurso(curso);
            } else {
                l = atuais.get(s.id());
                if (l == null) throw invalido("Sessão " + s.id() + " não pertence a este curso.");
                if (!mantidas.add(s.id())) throw invalido("Sessão " + s.id() + " repetida.");
            }
            l.setTitulo(texto(s.titulo(), "título da sessão", 120));
            // HTML escrito pelo admin, mesmo tratamento de PainelCursosService.criarCurso
            l.setConteudo(s.conteudo() == null ? "" : s.conteudo());
            l.setOrdem(ordem++);
            salvar.add(l);
        }

        for (Licao l : atuais.values()) {
            if (mantidas.contains(l.getId())) continue;
            videos.findByCursoCodigoAndSecaoIdAndAtivoTrueOrderByOrdemAscIdAsc(c.getCodigo(), String.valueOf(l.getId()))
                    .forEach(v -> v.setAtivo(false));
            progresso.apagarDaLicao(l.getId());
            curso.getLicoes().removeIf(x -> l.getId().equals(x.getId()));
            licoes.delete(l);
        }
        licoes.saveAll(salvar);
        cursos.save(curso);
        return detalhe(codigo);
    }

    // ---- apoio ----

    private CatalogoCurso cardDoCatalogo(String codigo) {
        return catalogo.findByCodigo(codigo == null ? "" : codigo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado."));
    }

    private Curso cursoDoBanco(String codigo) {
        return cursos.findByCodigo(codigo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conteúdo do curso não encontrado."));
    }

    private static String imagemOpcional(String bruto) {
        if (bruto == null || bruto.isBlank()) return null;
        String u = bruto.strip();
        if (u.length() > 300 || !PainelCursosService.urlSegura(u)) throw invalido("URL de imagem inválida.");
        return u;
    }

    private static String texto(String v, String campo, int max) {
        if (v == null || v.isBlank()) throw invalido("Preencha o campo " + campo + ".");
        String s = v.strip();
        if (s.length() > max) throw invalido("O campo " + campo + " passa de " + max + " caracteres.");
        return s;
    }

    private static ResponseStatusException invalido(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
}
