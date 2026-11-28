package br.com.user.service;

import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.model.enums.Role;
import br.com.user.model.roteiro.Cena;
import br.com.user.model.roteiro.Roteiro;
import br.com.user.model.roteiro.TipoCena;
import br.com.user.repo.ExercicioRepo;
import br.com.user.repo.LicaoRepo;
import br.com.user.repo.ProgressoRepo;
import br.com.user.repo.UsuarioRepo;
import br.com.user.web.dto.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

/**
 * Motor de lições interativas: entrega o roteiro validado, conduz o percurso do aluno cena a cena,
 * corrige respostas de cenas EXERCISE (com a mesma correção do ExercicioService) e conclui a lição
 * concedendo XP uma única vez.
 *
 * Percurso: o servidor guarda a cena atual do aluno (Percursos, na sessão) e só a move para a "proxima"
 * do roteiro — por avanço explícito em NARRATION/DIALOGUE/INTERACTION ou por acerto em EXERCISE.
 * A conclusão exige que o percurso tenha chegado ao END; respostas corretas sozinhas não bastam.
 *
 * Recompensa de lição = soma de Exercicio.pontos das cenas EXERCISE + bônus configurável (padrão 0).
 * Separado das recompensas de jogos legados (GamificationService), que não tocam em Progresso.
 */
@Service
public class LicaoInterativaService {

    private static final Logger log = LoggerFactory.getLogger(LicaoInterativaService.class);

    private final LicaoRepo licoes;
    private final ExercicioRepo exercicios;
    private final ProgressoRepo progressos;
    private final UsuarioRepo usuarios;
    private final RoteiroService roteiros;
    private final ExercicioService correcao;
    private final ProgressoService progressoService;
    private final int xpBonusConclusao;

    public LicaoInterativaService(LicaoRepo licoes, ExercicioRepo exercicios, ProgressoRepo progressos, UsuarioRepo usuarios,
                                  RoteiroService roteiros, ExercicioService correcao, ProgressoService progressoService,
                                  @Value("${app.licoes.xp-bonus-conclusao:0}") int xpBonusConclusao) {
        if (xpBonusConclusao < 0) throw new IllegalArgumentException("app.licoes.xp-bonus-conclusao não pode ser negativo");
        this.licoes = licoes;
        this.exercicios = exercicios;
        this.progressos = progressos;
        this.usuarios = usuarios;
        this.roteiros = roteiros;
        this.correcao = correcao;
        this.progressoService = progressoService;
        this.xpBonusConclusao = xpBonusConclusao;
    }

    /** Lição com roteiro validado; cenas em ordem de execução (a última é sempre END). */
    private record LicaoCarregada(Licao licao, Roteiro roteiro, String impressao, Map<Long, Exercicio> exercicios) {
        Optional<Cena> cena(String id) {
            return roteiro.cenas().stream().filter(c -> c.id().equals(id)).findFirst();
        }
        List<Cena> cenasDeExercicio() {
            return roteiro.cenas().stream().filter(c -> c.tipo() == TipoCena.EXERCISE).toList();
        }
        String fim() {
            return roteiro.cenas().get(roteiro.cenas().size() - 1).id();
        }
        /** Cenas ainda por cumprir a partir da cena atual (inclusive), sem o END. */
        List<String> pendentesDesde(String cenaAtual) {
            List<String> ids = roteiro.cenas().stream().map(Cena::id).toList();
            int i = Math.max(0, ids.indexOf(cenaAtual));
            return ids.subList(i, ids.size() - 1);
        }
    }

    @Transactional(readOnly = true)
    public LicaoInterativaDTO consultar(Long licaoId, Usuario atual, Percursos percursos) {
        LicaoCarregada c = carregar(licaoId, atual);
        List<ExercicioPublicoDTO> publicos = c.cenasDeExercicio().stream()
                .map(cena -> correcao.paraAluno(c.exercicios().get(cena.exercicioId())))
                .toList();
        Optional<Progresso> p = progressoService.buscar(atual.getId(), licaoId);
        boolean concluida = p.map(x -> x.getStatus() == ProgressStatus.COMPLETED).orElse(false);
        ProgressoLicaoDTO progresso = p.map(LicaoInterativaService::paraDTO)
                .orElse(new ProgressoLicaoDTO(ProgressStatus.NOT_STARTED, 0, false, 0));
        Licao l = c.licao();
        return new LicaoInterativaDTO(l.getId(), l.getCurso() == null ? null : l.getCurso().getId(), l.getTitulo(),
                c.roteiro(), publicos, progresso, concluida ? null : percursoDe(c, atual, percursos).cenaAtual());
    }

    /**
     * Avança a partir da cena atual do percurso. Só vale para a cena em que o aluno está, e não para
     * EXERCISE (avança só com acerto) nem END. O destino vem do roteiro do servidor.
     */
    @Transactional
    public AvancoDTO avancar(Long licaoId, Usuario atual, AvancoReq req, Percursos percursos) {
        LicaoCarregada c = carregar(licaoId, atual);
        Cena cena = c.cena(req.cenaId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "cena inexistente no roteiro"));
        Usuario travado = progressoService.travarUsuario(atual.getId());

        if (concluida(travado.getId(), licaoId)) {
            // Revisão de lição concluída: navegação livre pelo roteiro, sem gravar estado
            return new AvancoDTO(cena.tipo() == TipoCena.END ? null : cena.proxima(), false, true);
        }
        Percurso p = percursoDe(c, atual, percursos);
        exigirCenaAtual(p, cena);
        if (cena.tipo() == TipoCena.EXERCISE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "cena de exercício avança apenas com resposta correta");
        }
        if (cena.tipo() == TipoCena.END) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "o percurso já chegou ao fim; solicite a conclusão");
        }

        registrarAtividade(travado, c.licao());
        percursos.gravar(licaoId, new Percurso(atual.getId(), c.impressao(), cena.proxima()));
        return new AvancoDTO(cena.proxima(), cena.proxima().equals(c.fim()), false);
    }

    /**
     * Corrige a resposta da cena EXERCISE em que o aluno está. Acerto move o percurso para a próxima cena;
     * erro não move nada. Registra atividade (IN_PROGRESS), mas nunca conclui nem reabre a lição.
     * Em lição já concluída, corrige qualquer cena de exercício (revisão) sem gravar estado.
     */
    @Transactional
    public RespostaCenaDTO responder(Long licaoId, Usuario atual, RespostaCenaReq req, Percursos percursos) {
        LicaoCarregada c = carregar(licaoId, atual);
        Cena cena = cenaDeExercicio(c, req.cenaId());
        Usuario travado = progressoService.travarUsuario(atual.getId());
        boolean revisao = concluida(travado.getId(), licaoId);
        if (!revisao) exigirCenaAtual(percursoDe(c, atual, percursos), cena);

        ExercicioService.Resultado r = correcao.corrigir(c.exercicios().get(cena.exercicioId()), req.resposta(), req.saida());
        if (!revisao) {
            registrarAtividade(travado, c.licao());
            if (r.correto()) percursos.gravar(licaoId, new Percurso(atual.getId(), c.impressao(), cena.proxima()));
        }
        return new RespostaCenaDTO(cena.id(), r.correto(), r.mensagem(), r.saida(), r.correto() ? cena.proxima() : null);
    }

    /**
     * Conclui a lição se o percurso registrado no servidor chegou ao END (o que implica ter passado, em ordem,
     * por todas as cenas e acertado cada EXERCISE). Respostas reenviadas (opcionais) são corrigidas de novo.
     * Idempotência e concorrência, numa única transação:
     * 1) trava a linha do usuário (FOR UPDATE): requisições do mesmo aluno esperam umas pelas outras;
     * 2) se o progresso já está COMPLETED, devolve o resultado anterior sem creditar nada;
     * 3) conclui com UPDATE condicional (status <> COMPLETED) e só credita XP se ele alterou 1 linha;
     * 4) credita o XP com incremento atômico. Qualquer falha desfaz progresso e saldo juntos.
     */
    @Transactional
    public ConclusaoDTO concluir(Long licaoId, Usuario atual, ConclusaoReq req, Percursos percursos) {
        Licao licao = disponivel(licaoId, atual);
        Usuario travado = progressoService.travarUsuario(atual.getId());
        Optional<Progresso> existente = progressoService.buscar(travado.getId(), licaoId);
        if (existente.isPresent() && existente.get().getStatus() == ProgressStatus.COMPLETED) {
            return jaConcluida(existente.get(), travado.getPontos());
        }

        LicaoCarregada c = validada(licao);
        Map<String, RespostaCenaReq> porCena = indexarRespostas(c, req);
        Percurso p = percursoDe(c, atual, percursos);
        if (!p.cenaAtual().equals(c.fim())) {
            return new ConclusaoDTO(false, false, 0, 0, travado.getPontos(), c.pendentesDesde(p.cenaAtual()));
        }

        List<String> pendentes = new ArrayList<>();
        int xp = xpBonusConclusao;
        for (Cena cena : c.cenasDeExercicio()) {
            Exercicio e = c.exercicios().get(cena.exercicioId());
            RespostaCenaReq resp = porCena.get(cena.id());
            if (resp != null && !correcao.corrigir(e, resp.resposta(), resp.saida()).correto()) pendentes.add(cena.id());
            xp += Math.max(0, e.getPontos());
        }
        if (!pendentes.isEmpty()) {
            return new ConclusaoDTO(false, false, 0, 0, travado.getPontos(), List.copyOf(pendentes));
        }

        Progresso prog = existente.orElseGet(() -> progressoService.obterOuCriar(travado, c.licao()));
        Instant agora = Instant.now();
        if (progressos.concluirSeAberto(prog.getId(), xp, agora, ProgressStatus.COMPLETED) == 0) {
            // Só ocorre se outra transação concluiu sem passar pela trava (não deveria acontecer)
            Progresso atualizado = progressos.findById(prog.getId()).orElseThrow();
            return jaConcluida(atualizado, saldo(travado.getId()));
        }
        if (xp > 0 && usuarios.adicionarSaldo(travado.getId(), xp, 0, agora) != 1) {
            throw new IllegalStateException("saldo do usuário não atualizado");
        }
        return new ConclusaoDTO(true, false, xp, xp, saldo(travado.getId()), List.of());
    }

    /** Valida e grava um roteiro (ADMIN). Guardado normalizado: cenas na ordem de execução. */
    @Transactional
    public Roteiro salvarRoteiro(Long licaoId, String conteudo) {
        Licao l = licoes.findById(licaoId).orElseThrow();
        RoteiroService.Validacao v = roteiros.validar(conteudo, licaoId);
        if (!v.valido()) throw new RoteiroInvalidoException(v.erros());
        l.setConteudo(roteiros.serializar(v.roteiro()));
        licoes.save(l);
        return v.roteiro();
    }

    @Transactional(readOnly = true)
    public RoteiroAdminDTO roteiroParaAdmin(Long licaoId) {
        Licao l = licoes.findById(licaoId).orElseThrow();
        if (!roteiros.pareceRoteiro(l.getConteudo())) {
            return new RoteiroAdminDTO(licaoId, false, false, List.of("a lição não tem roteiro (conteúdo legado)"), null);
        }
        RoteiroService.Validacao v = roteiros.validar(l.getConteudo(), licaoId);
        return new RoteiroAdminDTO(licaoId, true, v.valido(), v.erros(), l.getConteudo());
    }

    private LicaoCarregada carregar(Long licaoId, Usuario atual) {
        return validada(disponivel(licaoId, atual));
    }

    /** Lição existente, interativa e disponível para o usuário (curso não publicado: 404 para aluno, ADMIN pré-visualiza). */
    private Licao disponivel(Long licaoId, Usuario atual) {
        Licao l = licoes.findById(licaoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "lição não encontrada"));
        boolean admin = atual.getRole() == Role.ADMIN;
        if (!admin && (l.getCurso() == null || !l.getCurso().isPublicado())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "lição não encontrada");
        }
        if (!roteiros.pareceRoteiro(l.getConteudo())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "esta lição não é interativa");
        }
        return l;
    }

    /** Revalida o roteiro contra o estado atual dos exercícios; inválido = 409. */
    private LicaoCarregada validada(Licao l) {
        RoteiroService.Validacao v = roteiros.validar(l.getConteudo(), l.getId());
        if (!v.valido()) {
            log.warn("Roteiro inválido na lição {}: {}", l.getId(), v.erros());
            throw new ResponseStatusException(HttpStatus.CONFLICT, "o roteiro desta lição está inválido");
        }
        Map<Long, Exercicio> porId = new HashMap<>();
        for (Cena cena : v.roteiro().cenas()) {
            if (cena.tipo() == TipoCena.EXERCISE) {
                porId.put(cena.exercicioId(), exercicios.findById(cena.exercicioId()).orElseThrow());
            }
        }
        return new LicaoCarregada(l, v.roteiro(), roteiros.impressao(v.roteiro()), porId);
    }

    /**
     * Percurso deste aluno nesta versão do roteiro. Sem percurso, de outra versão ou de outro usuário que usou
     * a mesma sessão = começa no início.
     */
    private static Percurso percursoDe(LicaoCarregada c, Usuario atual, Percursos percursos) {
        return percursos.obter(c.licao().getId())
                .filter(p -> atual.getId().equals(p.usuarioId()))
                .filter(p -> c.impressao().equals(p.impressaoRoteiro()) && c.cena(p.cenaAtual()).isPresent())
                .orElse(new Percurso(atual.getId(), c.impressao(), c.roteiro().inicio()));
    }

    private static void exigirCenaAtual(Percurso p, Cena cena) {
        if (!cena.id().equals(p.cenaAtual())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "esta não é a cena atual do percurso");
        }
    }

    private boolean concluida(Long usuarioId, Long licaoId) {
        return progressoService.buscar(usuarioId, licaoId).map(p -> p.getStatus() == ProgressStatus.COMPLETED).orElse(false);
    }

    /** Marca atividade na lição (cria IN_PROGRESS se preciso). Exige a trava do usuário já obtida. */
    private void registrarAtividade(Usuario travado, Licao licao) {
        Progresso p = progressoService.obterOuCriar(travado, licao);
        if (p.getStatus() == ProgressStatus.NOT_STARTED) p.setStatus(ProgressStatus.IN_PROGRESS);
        p.setUltimoAcesso(Instant.now());
        progressos.save(p);
    }

    private static Cena cenaDeExercicio(LicaoCarregada c, String cenaId) {
        Cena cena = c.cena(cenaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "cena inexistente no roteiro"));
        if (cena.tipo() != TipoCena.EXERCISE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "a cena não é um exercício");
        }
        return cena;
    }

    private static Map<String, RespostaCenaReq> indexarRespostas(LicaoCarregada c, ConclusaoReq req) {
        Map<String, RespostaCenaReq> porCena = new HashMap<>();
        for (RespostaCenaReq r : req.respostas()) {
            cenaDeExercicio(c, r.cenaId());
            if (porCena.putIfAbsent(r.cenaId(), r) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "resposta repetida para a cena " + r.cenaId());
            }
        }
        return porCena;
    }

    private int saldo(Long usuarioId) {
        return usuarios.findById(usuarioId).map(Usuario::getPontos).orElse(0);
    }

    private static ConclusaoDTO jaConcluida(Progresso p, int saldo) {
        return new ConclusaoDTO(true, true, 0, p.getPontuacao(), saldo, List.of());
    }

    private static ProgressoLicaoDTO paraDTO(Progresso p) {
        return new ProgressoLicaoDTO(p.getStatus(), p.getPercentual(), p.getStatus() == ProgressStatus.COMPLETED, p.getPontuacao());
    }
}
