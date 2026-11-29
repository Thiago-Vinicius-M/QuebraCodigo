package br.com.user.service;

import br.com.user.model.CatalogoCurso;
import br.com.user.model.Curso;
import br.com.user.model.CursoVideo;
import br.com.user.model.Licao;
import br.com.user.model.Usuario;
import br.com.user.repo.CatalogoCursoRepo;
import br.com.user.repo.CursoRepo;
import br.com.user.repo.CursoVideoRepo;
import br.com.user.repo.LicaoRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.regex.Pattern;

/**
 * Regras do painel de cursos: catálogo da home, cursos criados pelo admin (Curso + Licao no banco)
 * e vídeos por seção. Os cursos nativos continuam com o conteúdo em static/courses/conteudo/.
 */
@Service
public class PainelCursosService {

    public record CatalogoDTO(String codigo, String titulo, String imagem, boolean nativo) {}
    public record VideoDTO(Long id, String cursoCodigo, String secaoId, String titulo, String url, int ordem) {}
    public record VideoReq(String titulo, String url) {}
    public record SecaoReq(String titulo, String conteudo, List<VideoReq> videos) {}
    public record CursoNovoReq(String codigo, String titulo, String descricao, String imagem, List<SecaoReq> secoes) {}
    public record VideoNovoReq(String cursoCodigo, String secaoId, String titulo, String url) {}

    /** Cursos com arquivo de conteúdo próprio (mesma lista de CURSOS_RICOS em js/course.js), na ordem da home. */
    static final List<CatalogoDTO> NATIVOS = List.of(
            new CatalogoDTO("python", "Python", "/img/home/cursos/PYTHON.png", true),
            new CatalogoDTO("cpp", "C++", "/img/home/cursos/C++.png", true),
            new CatalogoDTO("html", "HTML", "/img/home/cursos/HTML.png", true),
            new CatalogoDTO("java", "Java", "/img/home/cursos/JAVA.png", true),
            new CatalogoDTO("javascript", "JavaScript", "/img/home/cursos/JAVASCRIPT.png", true),
            new CatalogoDTO("typescript", "TypeScript", "/img/home/cursos/TYPESCRIPT.png", true));

    /** Vídeos animados padrão (página /video.html, framer-motion): curso, seção e título.
     *  Gerado de frontend/src/pages/video/roteiros.js: um vídeo por seção de todos os cursos nativos. */
    static final List<String[]> VIDEOS_PADRAO = List.of(
            new String[]{"python", "py-variaveis", "Variáveis: a caixa com etiqueta"},
            new String[]{"python", "py-condicoes", "Decisões com if, elif e else"},
            new String[]{"python", "py-for", "Repetição com for e range()"},
            new String[]{"java", "java-variaveis", "Variáveis e tipos em Java"},
            new String[]{"java", "java-if", "Decisões com if e else"},
            new String[]{"java", "java-lacos", "Repetição com for e while"},
            new String[]{"javascript", "js-variaveis", "let e const"},
            new String[]{"javascript", "js-if", "Decisões com if e else"},
            new String[]{"javascript", "js-lacos", "Repetição com for e while"},
            new String[]{"typescript", "ts-tipos", "Tipos básicos e inferência"},
            new String[]{"typescript", "ts-funcoes", "Funções tipadas"},
            new String[]{"typescript", "ts-objetos", "Interfaces e objetos"},
            new String[]{"python", "py-intro", "Como o Python lê o seu código"},
            new String[]{"python", "py-print", "print(): aspas mudam tudo"},
            new String[]{"python", "py-sintaxe", "Indentação: os espaços que mandam"},
            new String[]{"python", "py-tipos", "10 ou \"10\"? Tipos de dados"},
            new String[]{"python", "py-operadores", "Divisão, divisão inteira e resto"},
            new String[]{"python", "py-strings", "Posições numa string"},
            new String[]{"python", "py-input", "input() sempre devolve texto"},
            new String[]{"python", "py-while", "while: repetir enquanto for verdade"},
            new String[]{"python", "py-listas", "Listas: vários valores numa variável"},
            new String[]{"python", "py-funcoes", "Funções: print ou return?"},
            new String[]{"java", "java-intro", "O programa mínimo e a JVM"},
            new String[]{"java", "java-operadores", "A pegadinha da divisão inteira"},
            new String[]{"java", "java-arrays", "Arrays e seus índices"},
            new String[]{"java", "java-metodos", "Métodos: parâmetros e retorno"},
            new String[]{"java", "java-classes", "Classes e objetos"},
            new String[]{"javascript", "js-intro", "console.log: a janela do programa"},
            new String[]{"javascript", "js-tipos", "Tipos de dados e typeof"},
            new String[]{"javascript", "js-operadores", "== ou ===?"},
            new String[]{"javascript", "js-strings", "Template strings"},
            new String[]{"javascript", "js-funcoes", "Funções: a máquina"},
            new String[]{"javascript", "js-arrays", "Arrays e índices"},
            new String[]{"javascript", "js-objetos", "Objetos: a ficha de cadastro"},
            new String[]{"typescript", "ts-intro", "O que é TypeScript?"},
            new String[]{"typescript", "ts-arrays-generics", "Generics: o tipo variável <T>"},
            new String[]{"html", "html-intro", "Tags, elementos e a estrutura da página"},
            new String[]{"html", "html-textos", "Títulos, parágrafos e destaques"},
            new String[]{"html", "html-links-imagens", "Atributos: links e imagens"},
            new String[]{"html", "html-listas", "Listas com ul, ol e li"},
            new String[]{"html", "html-tabelas", "Tabelas linha por linha"},
            new String[]{"html", "html-formularios", "Formulários: label, input e button"},
            new String[]{"html", "html-semantica", "HTML semântico"},
            new String[]{"cpp", "cpp-intro", "O programa mínimo e o cout"},
            new String[]{"cpp", "cpp-variaveis", "Variáveis, tipos e o lixo na memória"},
            new String[]{"cpp", "cpp-entrada", "cin >>: as setas mostram o caminho"},
            new String[]{"cpp", "cpp-if", "if, else e as pegadinhas do C++"},
            new String[]{"cpp", "cpp-lacos", "Repetir e acumular com for e while"},
            new String[]{"cpp", "cpp-vetores", "vector: índices e tamanho"},
            new String[]{"cpp", "cpp-funcoes", "Funções: retorno, cópia e referência"});

    private static final Pattern CODIGO = Pattern.compile("^[a-z0-9][a-z0-9-]{1,39}$");
    private static final Pattern SECAO = Pattern.compile("^[A-Za-z0-9_-]{1,80}$");

    private final CatalogoCursoRepo catalogo;
    private final CursoVideoRepo videos;
    private final CursoRepo cursos;
    private final LicaoRepo licoes;

    public PainelCursosService(CatalogoCursoRepo catalogo, CursoVideoRepo videos, CursoRepo cursos, LicaoRepo licoes) {
        this.catalogo = catalogo; this.videos = videos; this.cursos = cursos; this.licoes = licoes;
    }

    /** Idempotente: cria só o que nunca existiu (itens removidos ficam inativos e não voltam). */
    @Transactional
    public void semear() {
        for (int i = 0; i < NATIVOS.size(); i++) {
            CatalogoDTO n = NATIVOS.get(i);
            if (catalogo.findByCodigo(n.codigo()).isPresent()) continue;
            var c = new CatalogoCurso();
            c.setCodigo(n.codigo()); c.setTitulo(n.titulo()); c.setImagem(n.imagem());
            c.setOrdem(i); c.setNativo(true);
            catalogo.save(c);
        }
        for (String[] v : VIDEOS_PADRAO) {
            String url = "/video.html?v=" + v[1];
            if (videos.existsByCursoCodigoAndUrl(v[0], url)) continue;
            videos.save(novoVideo(v[0], v[1], v[2], url, 0));
        }
    }

    public List<CatalogoDTO> catalogoVisivel() {
        return catalogo.findByVisivelTrueOrderByOrdemAscIdAsc().stream()
                .map(c -> new CatalogoDTO(c.getCodigo(), c.getTitulo(), c.getImagem(), c.isNativo())).toList();
    }

    public List<VideoDTO> videosDaSecao(String cursoCodigo, String secaoId) {
        return videos.findByCursoCodigoAndSecaoIdAndAtivoTrueOrderByOrdemAscIdAsc(cursoCodigo, secaoId)
                .stream().map(PainelCursosService::toDTO).toList();
    }

    public List<VideoDTO> videosDoCurso(String cursoCodigo) {
        return videos.findByCursoCodigoAndAtivoTrueOrderByOrdemAscIdAsc(cursoCodigo)
                .stream().map(PainelCursosService::toDTO).toList();
    }

    @Transactional
    public CatalogoDTO criarCurso(CursoNovoReq req, Usuario autor) {
        if (req == null) throw invalido("Envie os dados do curso.");
        String codigo = texto(req.codigo(), "código", 40).toLowerCase();
        if (!CODIGO.matcher(codigo).matches())
            throw invalido("Código inválido: use de 2 a 40 letras minúsculas, números ou hífen (ex.: logica-basica).");
        String titulo = texto(req.titulo(), "título", 120);
        String imagem = urlOpcional(req.imagem(), "imagem");
        List<SecaoReq> secoes = req.secoes() == null ? List.of() : req.secoes();
        if (secoes.isEmpty()) throw invalido("O curso precisa de pelo menos uma sessão.");
        if (catalogo.findByCodigo(codigo).isPresent() || cursos.findByCodigo(codigo).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um curso com o código \"" + codigo + "\".");

        var curso = new Curso();
        curso.setCodigo(codigo); curso.setTitulo(titulo); curso.setAutor(autor); curso.setPublicado(true);
        curso.setDescricao(req.descricao() == null ? null : req.descricao().strip());
        if (curso.getDescricao() != null && curso.getDescricao().length() > 1000) throw invalido("Descrição muito longa (máx. 1000).");
        curso = cursos.save(curso);

        int ordem = 1;
        for (SecaoReq s : secoes) {
            if (s == null) throw invalido("Sessão vazia.");
            var l = new Licao();
            l.setCurso(curso); l.setOrdem(ordem++);
            l.setTitulo(texto(s.titulo(), "título da sessão", 120));
            // HTML escrito pelo admin, mesmo tratamento das lições criadas por /api/licoes
            l.setConteudo(s.conteudo() == null ? "" : s.conteudo());
            l = licoes.save(l);
            int ordemVideo = 0;
            for (VideoReq v : s.videos() == null ? List.<VideoReq>of() : s.videos()) {
                if (v == null) continue;
                videos.save(novoVideo(codigo, String.valueOf(l.getId()),
                        texto(v.titulo(), "título do vídeo", 120), url(v.url()), ordemVideo++));
            }
        }

        var c = new CatalogoCurso();
        c.setCodigo(codigo); c.setTitulo(titulo); c.setImagem(imagem);
        c.setOrdem((int) catalogo.count()); c.setNativo(false);
        catalogo.save(c);
        return new CatalogoDTO(codigo, titulo, imagem, false);
    }

    /** Tira o curso da home. Curso criado no painel tem o conteúdo apagado; nativo só fica oculto. */
    @Transactional
    public void removerCurso(String codigo) {
        var c = catalogo.findByCodigo(codigo == null ? "" : codigo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado."));
        videos.findByCursoCodigoAndAtivoTrueOrderByOrdemAscIdAsc(c.getCodigo()).forEach(v -> v.setAtivo(false));
        if (c.isNativo()) {
            c.setVisivel(false);
            return;
        }
        catalogo.delete(c);
        cursos.findByCodigo(c.getCodigo()).ifPresent(cursos::delete); // cascade: lições e exercícios
    }

    /** Volta a mostrar um curso nativo oculto. */
    @Transactional
    public void restaurarNativo(String codigo) {
        var c = catalogo.findByCodigo(codigo == null ? "" : codigo)
                .filter(CatalogoCurso::isNativo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso nativo não encontrado."));
        c.setVisivel(true);
    }

    public List<CatalogoDTO> nativosOcultos() {
        return catalogo.findAll().stream().filter(c -> c.isNativo() && !c.isVisivel())
                .map(c -> new CatalogoDTO(c.getCodigo(), c.getTitulo(), c.getImagem(), true)).toList();
    }

    @Transactional
    public VideoDTO adicionarVideo(VideoNovoReq req) {
        if (req == null) throw invalido("Envie os dados do vídeo.");
        String codigo = texto(req.cursoCodigo(), "curso", 40);
        if (catalogo.findByCodigo(codigo).isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado.");
        String secao = texto(req.secaoId(), "sessão", 80);
        if (!SECAO.matcher(secao).matches()) throw invalido("Sessão inválida.");
        int ordem = videos.findByCursoCodigoAndSecaoIdAndAtivoTrueOrderByOrdemAscIdAsc(codigo, secao).size();
        return toDTO(videos.save(novoVideo(codigo, secao, texto(req.titulo(), "título do vídeo", 120), url(req.url()), ordem)));
    }

    @Transactional
    public void removerVideo(Long id) {
        var v = videos.findById(id).filter(CursoVideo::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vídeo não encontrado."));
        v.setAtivo(false);
    }

    // ---- validação ----

    /** Só http(s) ou caminho do próprio site: barra "javascript:", "data:" e "//outro-site" no src do vídeo. */
    static String url(String bruto) {
        String u = texto(bruto, "URL do vídeo", 500);
        if (!urlSegura(u)) throw invalido("URL inválida: use um link https:// ou um caminho do site começando com /.");
        return u;
    }

    private static String urlOpcional(String bruto, String campo) {
        if (bruto == null || bruto.isBlank()) return null;
        String u = bruto.strip();
        if (u.length() > 300 || !urlSegura(u)) throw invalido("URL de " + campo + " inválida.");
        return u;
    }

    static boolean urlSegura(String u) {
        if (u.chars().anyMatch(ch -> Character.isWhitespace(ch) || ch == '"' || ch == '\'' || ch == '<' || ch == '>')) return false;
        String l = u.toLowerCase();
        return l.startsWith("https://") || l.startsWith("http://") || (l.startsWith("/") && !l.startsWith("//"));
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

    private static CursoVideo novoVideo(String curso, String secao, String titulo, String url, int ordem) {
        var v = new CursoVideo();
        v.setCursoCodigo(curso); v.setSecaoId(secao); v.setTitulo(titulo); v.setUrl(url); v.setOrdem(ordem);
        return v;
    }

    private static VideoDTO toDTO(CursoVideo v) {
        return new VideoDTO(v.getId(), v.getCursoCodigo(), v.getSecaoId(), v.getTitulo(), v.getUrl(), v.getOrdem());
    }
}
