package br.com.user.service;

import br.com.user.model.MissaoProgresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.OrigemPontos;
import br.com.user.model.enums.ProgressStatus;
import br.com.user.repo.MissaoProgressoRepo;
import br.com.user.repo.UsuarioRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Trilha de missões do card principal da home. A missão N só abre depois que a N-1 foi concluída ao menos
 * uma vez; missões concluídas podem ser refeitas. Os pontos da missão são creditados só na primeira conclusão
 * (refazer não gera pontos de novo, para não virar fonte infinita de pontos).
 */
@Service
public class MissaoService {

    /**
     * resumo: uma frase para o card; descricao: texto completo do "saiba mais".
     * pontos: creditados na 1ª conclusão da lição; pontosEtapa: creditados uma vez por etapa concluída (0 = não dá).
     */
    public record Missao(int numero, String tema, String titulo, String resumo, String descricao, String href, int pontos, int etapas,
                         String nomeEtapas, int pontosEtapa) {}

    public static final List<Missao> CATALOGO = List.of(
            new Missao(1, "Instruções", "O Computador Não Adivinha Nada",
                    "Dê ordens ao Byte pelo terminal e descubra que o computador só faz o que você manda.",
                    "O Byte, um robô de laboratório, queimou a peça que liga a cabeça às rodas: agora ele só se mexe "
                            + "com comandos digitados no terminal do ombro. Ajude o Lito a dar as instruções certas, "
                            + "na ordem certa, e descubra por que o computador faz exatamente o que você manda, "
                            + "nem mais, nem menos.",
                    "/motor/index.html", 100, 3, "atos", 0),
            new Missao(2, "Lógica", "Lógica",
                    "Julgue afirmações e aprenda E, OU e SE...ENTÃO, a base de todo \"if\".",
                    "Toda decisão de um programa começa com uma pergunta que só tem duas respostas: verdadeiro ou falso. "
                            + "Leia cada afirmação, pense com calma e responda. Comece com frases do dia a dia e vá até "
                            + "conectivos como E, OU e SE...ENTÃO, a base de todo \"if\" que você vai escrever.",
                    "/games/verdadeiro-falso/verdadeiro-falso.html?missao=2", 100, 7, "fases", 10)
    );

    /**
     * etapas: atos/fases da lição (0 = sem etapas, progresso em %); o card mostra "1/3 atos" a partir do percentual.
     * A fase k concluída grava ceil(k*100/etapas)% no progresso, que também serve de checkpoint.
     */
    public record MissaoDTO(int numero, String tema, String titulo, String resumo, String descricao, String href, int pontos, int etapas,
                            String nomeEtapas, int pontosEtapa,
                            boolean desbloqueada, ProgressStatus status, int percentual, int conclusoes) {}

    public record TrilhaDTO(int atual, List<MissaoDTO> missoes) {}

    /** pontosConcedidos: pontos das etapas que esta chamada concluiu pela primeira vez. */
    public record ProgressoMissaoDTO(int numero, int percentual, ProgressStatus status, int pontosConcedidos) {}

    public record ConclusaoMissaoDTO(int numero, int pontosConcedidos, int conclusoes, Integer proximaDesbloqueada) {}

    private final MissaoProgressoRepo progressos;
    private final UsuarioRepo usuarios;
    private final PontosService pontos;

    public MissaoService(MissaoProgressoRepo progressos, UsuarioRepo usuarios, PontosService pontos) {
        this.progressos = progressos;
        this.usuarios = usuarios;
        this.pontos = pontos;
    }

    public TrilhaDTO trilha(Usuario u) {
        Map<Integer, MissaoProgresso> porNumero = progressos.findByUsuarioId(u.getId()).stream()
                .collect(Collectors.toMap(MissaoProgresso::getNumero, Function.identity(), (a, b) -> a));
        List<MissaoDTO> lista = CATALOGO.stream().map(m -> {
            MissaoProgresso p = porNumero.get(m.numero());
            MissaoProgresso anterior = porNumero.get(m.numero() - 1);
            boolean aberta = m.numero() == 1 || (anterior != null && anterior.getConclusoes() > 0);
            return new MissaoDTO(m.numero(), m.tema(), m.titulo(), m.resumo(), m.descricao(), m.href(), m.pontos(), m.etapas(), m.nomeEtapas(), m.pontosEtapa(), aberta,
                    p == null ? ProgressStatus.NOT_STARTED : p.getStatus(),
                    p == null ? 0 : p.getPercentual(),
                    p == null ? 0 : p.getConclusoes());
        }).toList();
        // Missão em destaque: a primeira aberta ainda não concluída; com tudo concluído, a última.
        int atual = lista.stream().filter(d -> d.desbloqueada() && d.conclusoes() == 0)
                .mapToInt(MissaoDTO::numero).findFirst().orElse(lista.get(lista.size() - 1).numero());
        return new TrilhaDTO(atual, lista);
    }

    /** Começa (ou recomeça, se já concluída) a missão. */
    @Transactional
    public MissaoDTO iniciar(Usuario u, int numero) {
        Missao m = missao(numero);
        travar(u);
        exigirAberta(u, m);
        MissaoProgresso p = obterOuCriar(u, numero);
        if (p.getStatus() == ProgressStatus.COMPLETED) {
            p.setStatus(ProgressStatus.IN_PROGRESS);
            p.setPercentual(0);
        }
        progressos.save(p);
        return dto(u, numero);
    }

    @Transactional
    public ProgressoMissaoDTO progresso(Usuario u, int numero, int percentual) {
        Missao m = missao(numero);
        travar(u);
        exigirAberta(u, m);
        MissaoProgresso p = obterOuCriar(u, numero);
        if (p.getStatus() != ProgressStatus.COMPLETED) {
            // Nunca volta para trás nem chega a 100 sem concluir
            p.setPercentual(Math.max(p.getPercentual(), Math.min(percentual, 99)));
            progressos.save(p);
        }
        int ganhos = creditarEtapas(u, m, etapasConcluidas(m, Math.min(percentual, 99)));
        MissaoDTO d = dto(u, numero);
        return new ProgressoMissaoDTO(numero, d.percentual(), d.status(), ganhos);
    }

    /** Etapas concluídas segundo o percentual (a etapa k concluída grava ceil(k*100/etapas)%). */
    static int etapasConcluidas(Missao m, int percentual) {
        if (m.etapas() <= 0) return 0;
        return Math.min(m.etapas(), Math.max(0, percentual) * m.etapas() / 100);
    }

    /** Credita, uma vez só por usuário, os pontos das etapas 1..ate. */
    private int creditarEtapas(Usuario u, Missao m, int ate) {
        if (m.pontosEtapa() <= 0) return 0;
        int ganhos = 0;
        for (int k = 1; k <= ate; k++) {
            ganhos += pontos.creditarUmaVez(u.getId(), OrigemPontos.MISSAO, "missao:" + m.numero() + ":etapa:" + k, m.pontosEtapa());
        }
        return ganhos;
    }

    @Transactional
    public ConclusaoMissaoDTO concluir(Usuario u, int numero) {
        Missao m = missao(numero);
        travar(u);
        exigirAberta(u, m);
        MissaoProgresso p = obterOuCriar(u, numero);
        p.setStatus(ProgressStatus.COMPLETED);
        p.setPercentual(100);
        p.setConclusoes(p.getConclusoes() + 1);
        p.setConcluidaEm(Instant.now());
        progressos.save(p);
        // Concluir também fecha a última etapa (e qualquer uma que tenha ficado sem crédito)
        int ganhos = creditarEtapas(u, m, m.etapas())
                + pontos.creditarUmaVez(u.getId(), OrigemPontos.MISSAO, "missao:" + numero, m.pontos());
        Integer proxima = CATALOGO.stream().anyMatch(x -> x.numero() == numero + 1) ? numero + 1 : null;
        return new ConclusaoMissaoDTO(numero, ganhos, p.getConclusoes(), proxima);
    }

    private MissaoDTO dto(Usuario u, int numero) {
        return trilha(u).missoes().stream().filter(d -> d.numero() == numero).findFirst().orElseThrow();
    }

    private void travar(Usuario u) {
        usuarios.travarParaAtualizacao(u.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "não autenticado"));
    }

    private MissaoProgresso obterOuCriar(Usuario u, int numero) {
        return progressos.findByUsuarioIdAndNumero(u.getId(), numero).orElseGet(() -> {
            MissaoProgresso p = new MissaoProgresso();
            p.setUsuario(usuarios.getReferenceById(u.getId()));
            p.setNumero(numero);
            p.setStatus(ProgressStatus.IN_PROGRESS);
            return progressos.saveAndFlush(p);
        });
    }

    private void exigirAberta(Usuario u, Missao m) {
        if (m.numero() == 1) return;
        boolean anteriorConcluida = progressos.findByUsuarioIdAndNumero(u.getId(), m.numero() - 1)
                .map(p -> p.getConclusoes() > 0).orElse(false);
        if (!anteriorConcluida) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "conclua a lição " + (m.numero() - 1) + " primeiro");
        }
    }

    private static Missao missao(int numero) {
        return CATALOGO.stream().filter(m -> m.numero() == numero).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "missão não encontrada"));
    }
}
