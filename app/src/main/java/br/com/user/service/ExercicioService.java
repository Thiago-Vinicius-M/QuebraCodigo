package br.com.user.service;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.enums.ExerciseType;
import br.com.user.repo.ExercicioRepo;
import br.com.user.web.dto.ExercicioPublicoDTO;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

/** Correção de exercícios no servidor: a resposta esperada nunca sai do backend antes do acerto. */
@Service
public class ExercicioService {

    /** saida: só preenchida no acerto de CODE (o course.js mostrava a saída esperada da etapa nesse caso). */
    public record Resultado(Long exercicioId, boolean correto, String mensagem,
                            @JsonInclude(JsonInclude.Include.NON_NULL) String saida) {}

    /** Linguagens cujo código o course.js executa no navegador (ele envia a saída obtida). */
    private static final Set<String> EXECUTADAS_NO_NAVEGADOR = Set.of("javascript", "typescript");

    /** Chaves de "dados" que indicam gabarito; removidas (em qualquer nível) da visão do aluno. */
    private static final Set<String> CHAVES_DE_GABARITO = Set.of(
            "resposta", "respostas", "respostaesperada", "respostacorreta", "gabarito",
            "correta", "corretas", "correto", "solucao", "solução", "saidaesperada",
            "answer", "answers", "correct", "correctanswer", "iscorrect", "solution", "expected", "expectedoutput");

    private final ExercicioRepo repo;
    private final ObjectMapper json;

    public ExercicioService(ExercicioRepo repo, ObjectMapper json) {
        this.repo = repo;
        this.json = json;
    }

    public Resultado responder(Long exercicioId, String resposta, String saida) {
        return corrigir(repo.findById(exercicioId).orElseThrow(), resposta, saida);
    }

    /** Ponto único de correção (exercício avulso e motor de lições). */
    public Resultado corrigir(Exercicio e, String resposta, String saida) {
        if (!temGabarito(e)) {
            return naoConfigurado(e);
        }
        if (e.getTipo() == ExerciseType.CODE) {
            return corrigirCodigo(e, resposta, saida);
        }
        boolean correto = confere(e.getTipo(), resposta, e.getRespostaEsperada());
        return new Resultado(e.getId(), correto, correto ? "Resposta correta." : "Resposta incorreta.", null);
    }

    /**
     * Mesmas regras do course.js antes da Fase 01: código esperado = dados.codigoInicial (ou dados.code;
     * na falta deles, respostaEsperada) e saída esperada = respostaEsperada. JS/TS conferem saída e código;
     * as demais linguagens conferem só o código. A linguagem vem do curso, nunca do cliente.
     */
    private Resultado corrigirCodigo(Exercicio e, String codigo, String saida) {
        String saidaEsperada = vazio(e.getRespostaEsperada()) ? null : e.getRespostaEsperada();
        String codigoReferencia = codigoReferencia(e.getDados());

        boolean correto;
        String mensagem;
        if (EXECUTADAS_NO_NAVEGADOR.contains(linguagem(e))) {
            if (saida == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "saída do programa obrigatória");
            }
            // Antes, sem codigoInicial, o código também era comparado com respostaEsperada (a própria saída),
            // o que tornava o exercício impossível; aqui só a saída é conferida nesse caso.
            boolean saidaOk = saidaEsperada == null || confere(ExerciseType.CODE, saida, saidaEsperada);
            boolean codigoOk = codigoReferencia == null || confere(ExerciseType.CODE, codigo, codigoReferencia);
            correto = saidaOk && codigoOk;
            mensagem = correto ? "Resposta correta."
                    : !saidaOk ? "Saída incorreta: o programa rodou, mas o resultado não bate com o esperado."
                    : "Código diferente do esperado.";
        } else {
            String esperado = codigoReferencia != null ? codigoReferencia : saidaEsperada;
            correto = confere(ExerciseType.CODE, codigo, esperado);
            mensagem = correto ? "Resposta correta." : "Código diferente do esperado.";
        }
        return new Resultado(e.getId(), correto, mensagem, correto ? saidaEsperada : null);
    }

    /**
     * O exercício tem o que a correção precisa: respostaEsperada, ou (só CODE) o código de referência em dados.
     * Sem isso nenhuma resposta é aceita; um roteiro que o use ficaria impossível de concluir.
     */
    public boolean temGabarito(Exercicio e) {
        if (!vazio(e.getRespostaEsperada())) return true;
        return e.getTipo() == ExerciseType.CODE && codigoReferencia(e.getDados()) != null;
    }

    public ExercicioPublicoDTO paraAluno(Exercicio e) {
        return new ExercicioPublicoDTO(e.getId(),
                e.getLicao() == null ? null : e.getLicao().getId(),
                e.getJogo() == null ? null : e.getJogo().getId(),
                e.getTipo(), e.getDificuldade(), e.getEnunciado(), dadosPublicos(e.getDados()), e.getPontos());
    }

    /** "dados" sem marcadores de gabarito. Conteúdo que não é JSON é devolvido como está. */
    public String dadosPublicos(String dados) {
        if (vazio(dados)) return dados;
        try {
            JsonNode raiz = json.readTree(dados);
            removerGabarito(raiz);
            return json.writeValueAsString(raiz);
        } catch (JsonProcessingException ex) {
            return dados;
        }
    }

    private void removerGabarito(JsonNode no) {
        if (no instanceof ObjectNode obj) {
            Iterator<String> nomes = obj.fieldNames();
            while (nomes.hasNext()) {
                if (CHAVES_DE_GABARITO.contains(nomes.next().toLowerCase(Locale.ROOT))) nomes.remove();
            }
        }
        no.forEach(this::removerGabarito);
    }

    private String codigoReferencia(String dados) {
        if (vazio(dados)) return null;
        try {
            JsonNode d = json.readTree(dados);
            for (String chave : new String[]{"codigoInicial", "code"}) {
                JsonNode v = d.get(chave);
                if (v != null && v.isTextual() && !v.asText().isBlank()) return v.asText();
            }
        } catch (JsonProcessingException ignored) {
            // mesmo comportamento do course.js: dados inválido é ignorado
        }
        return null;
    }

    /** Igual ao getCourseCodigo do course.js: código do curso, ou o título em minúsculas com hífens. */
    static String linguagem(Exercicio e) {
        Curso c = e.getLicao() == null ? null : e.getLicao().getCurso();
        if (c == null) return "";
        if (!vazio(c.getCodigo())) return c.getCodigo().toLowerCase(Locale.ROOT);
        return c.getTitulo() == null ? "" : c.getTitulo().toLowerCase(Locale.ROOT).replaceAll("\\s+", "-");
    }

    private static Resultado naoConfigurado(Exercicio e) {
        return new Resultado(e.getId(), false,
                "Este exercício não tem resposta esperada configurada. Não é possível validar automaticamente.", null);
    }

    static boolean confere(ExerciseType tipo, String resposta, String esperada) {
        String r = normalizar(resposta);
        String e = normalizar(esperada);
        if (r.isEmpty()) return false;
        // Alternativas e verdadeiro/falso não diferenciam maiúsculas; código e saída sim.
        if (tipo == ExerciseType.MULTIPLE_CHOICE || tipo == ExerciseType.TRUE_FALSE) {
            return r.toLowerCase(Locale.ROOT).equals(e.toLowerCase(Locale.ROOT));
        }
        return r.equals(e);
    }

    /** Mesma normalização do course.js: quebra de linha LF, sem espaços no fim das linhas, trim. */
    static String normalizar(String s) {
        if (s == null) return "";
        return s.replace("\r\n", "\n")
                .lines()
                .map(String::stripTrailing)
                .reduce((a, b) -> a + "\n" + b)
                .orElse("")
                .trim();
    }

    private static boolean vazio(String s) {
        return s == null || s.isBlank();
    }
}
