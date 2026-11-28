package br.com.user.service;

import br.com.user.model.Exercicio;
import br.com.user.model.roteiro.Avanco;
import br.com.user.model.roteiro.Cena;
import br.com.user.model.roteiro.Recurso;
import br.com.user.model.roteiro.Roteiro;
import br.com.user.model.roteiro.TipoCena;
import br.com.user.repo.ExercicioRepo;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonMappingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Interpreta e valida roteiros de lições interativas.
 * A leitura é estrita: campo desconhecido, enum inválido ou chave duplicada invalidam o roteiro
 * (isso também impede que gabaritos sejam embutidos nele, já que o esquema não tem campo para isso).
 */
@Service
public class RoteiroService {

    public static final Set<Integer> VERSOES_SUPORTADAS = Set.of(1);
    public static final int MAX_CARACTERES = 200_000;
    static final int MAX_CENAS = 200;
    static final int MAX_TEXTO = 2_000;
    static final int MAX_RECURSOS = 10;

    private static final Pattern ID_ROTEIRO = Pattern.compile("[a-z0-9][a-z0-9-]{0,63}");
    private static final Pattern ID_CENA = Pattern.compile("[A-Za-z0-9_-]{1,64}");
    /** Caminho relativo do site (sem esquema) ou URL https; bloqueia javascript:, data: etc. */
    private static final Pattern REF_RECURSO = Pattern.compile("(https://[^\\s\"'<>\\\\]+|/?[A-Za-z0-9._~/-]+)");

    /** Resultado da validação; roteiro (normalizado, cenas na ordem de execução) só existe se não houver erros. */
    public record Validacao(Roteiro roteiro, List<String> erros) {
        public boolean valido() { return erros.isEmpty(); }
        static Validacao falha(String erro) { return new Validacao(null, List.of(erro)); }
    }

    private final ObjectMapper estrito;
    private final ExercicioRepo exercicios;
    private final ExercicioService correcao;

    public RoteiroService(ObjectMapper json, ExercicioRepo exercicios, ExercicioService correcao) {
        this.estrito = json.copy()
                .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .enable(DeserializationFeature.FAIL_ON_NUMBERS_FOR_ENUMS)
                .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                .enable(JsonParser.Feature.STRICT_DUPLICATE_DETECTION);
        this.exercicios = exercicios;
        this.correcao = correcao;
    }

    /**
     * Conteúdo de lição que se apresenta como roteiro (e não como HTML legado).
     * Usado tanto para validar ao salvar quanto para decidir como servir: um JSON malformado
     * com o marcador é tratado como roteiro inválido, nunca como HTML.
     */
    public boolean pareceRoteiro(String conteudo) {
        return conteudo != null && conteudo.stripLeading().startsWith("{") && conteudo.contains(Roteiro.FORMATO);
    }

    /** Valida o conteúdo para a lição informada (licaoId null = lição ainda não criada). */
    public Validacao validar(String conteudo, Long licaoId) {
        if (conteudo == null || conteudo.isBlank()) return Validacao.falha("roteiro vazio");
        if (conteudo.length() > MAX_CARACTERES) return Validacao.falha("roteiro maior que " + MAX_CARACTERES + " caracteres");

        JsonNode raiz;
        try {
            raiz = estrito.readTree(conteudo);
        } catch (JsonProcessingException e) {
            return Validacao.falha("JSON inválido" + (e.getOriginalMessage() != null && e.getOriginalMessage().startsWith("Duplicate field")
                    ? ": campo duplicado" : ""));
        }
        if (raiz == null || !raiz.isObject()) return Validacao.falha("o roteiro deve ser um objeto JSON");
        if (!Roteiro.FORMATO.equals(raiz.path("formato").asText(null))) {
            return Validacao.falha("formato deve ser \"" + Roteiro.FORMATO + "\"");
        }
        JsonNode versao = raiz.get("versao");
        if (versao == null || !versao.isInt() || !VERSOES_SUPORTADAS.contains(versao.intValue())) {
            return Validacao.falha("versão de esquema não suportada: " + versao + " (suportadas: " + VERSOES_SUPORTADAS + ")");
        }

        Roteiro r;
        try {
            r = estrito.treeToValue(raiz, Roteiro.class);
        } catch (UnrecognizedPropertyException e) {
            return Validacao.falha("campo não permitido: " + caminho(e));
        } catch (InvalidFormatException e) {
            return Validacao.falha("valor inválido em " + caminho(e) + ": " + e.getValue());
        } catch (JsonMappingException e) {
            return Validacao.falha("estrutura inválida em " + caminho(e));
        } catch (JsonProcessingException e) {
            return Validacao.falha("estrutura inválida");
        }

        List<String> erros = new ArrayList<>();
        Map<String, Cena> porId = validarCenas(r, erros);
        validarExercicios(r, licaoId, erros);
        List<Cena> ordem = erros.isEmpty() ? encadear(r, porId, erros) : List.of();
        if (!erros.isEmpty()) return new Validacao(null, List.copyOf(erros));
        return new Validacao(new Roteiro(r.formato(), r.versao(), r.id(), r.inicio(), ordem), List.of());
    }

    /**
     * Exercícios citados por cenas EXERCISE, com o id da cena. Leitura tolerante: também funciona em roteiro
     * já inválido, para que a proteção de exercícios não dependa de o roteiro estar íntegro.
     */
    public Map<Long, String> exerciciosReferenciados(String conteudo) {
        if (!pareceRoteiro(conteudo)) return Map.of();
        Map<Long, String> refs = new LinkedHashMap<>();
        try {
            for (JsonNode cena : estrito.readTree(conteudo).path("cenas")) {
                JsonNode id = cena.get("exercicioId");
                if ("EXERCISE".equals(cena.path("tipo").asText()) && id != null && id.canConvertToLong()) {
                    refs.putIfAbsent(id.asLong(), cena.path("id").asText("?"));
                }
            }
        } catch (JsonProcessingException e) {
            // JSON ilegível: nenhuma referência aproveitável
        }
        return refs;
    }

    /** Identifica a versão exata do roteiro normalizado (percursos de outra versão são descartados). */
    public String impressao(Roteiro r) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(serializar(r).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public String serializar(Roteiro r) {
        try {
            return estrito.writeValueAsString(r);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("falha ao serializar roteiro", e);
        }
    }

    private Map<String, Cena> validarCenas(Roteiro r, List<String> erros) {
        if (r.id() == null || !ID_ROTEIRO.matcher(r.id()).matches()) {
            erros.add("id do roteiro deve ter de 1 a 64 caracteres [a-z0-9-]");
        }
        if (r.cenas() == null || r.cenas().isEmpty()) {
            erros.add("o roteiro deve ter ao menos uma cena");
            return Map.of();
        }
        if (r.cenas().size() > MAX_CENAS) erros.add("o roteiro pode ter no máximo " + MAX_CENAS + " cenas");

        Map<String, Cena> porId = new LinkedHashMap<>();
        for (int i = 0; i < r.cenas().size(); i++) {
            Cena c = r.cenas().get(i);
            String nome = c == null || c.id() == null ? "cenas[" + i + "]" : "cena '" + c.id() + "'";
            if (c == null) { erros.add(nome + ": cena vazia"); continue; }
            if (c.id() == null || !ID_CENA.matcher(c.id()).matches()) {
                erros.add(nome + ": id deve ter de 1 a 64 caracteres [A-Za-z0-9_-]");
            } else if (porId.putIfAbsent(c.id(), c) != null) {
                erros.add(nome + ": id repetido");
            }
            if (c.tipo() == null) { erros.add(nome + ": tipo obrigatório"); continue; }
            validarCena(c, nome, erros);
        }
        if (r.inicio() == null || !porId.containsKey(r.inicio())) {
            erros.add("inicio deve referenciar uma cena existente");
        }
        // Precisa haver ao menos uma cena a percorrer: só END seria concluído sem nenhum passo verificado
        if (porId.values().stream().allMatch(c -> c.tipo() == TipoCena.END)) {
            erros.add("o roteiro precisa de ao menos uma cena antes do END");
        }
        return porId;
    }

    private void validarCena(Cena c, String nome, List<String> erros) {
        TipoCena t = c.tipo();
        boolean textoObrigatorio = t == TipoCena.NARRATION || t == TipoCena.DIALOGUE || t == TipoCena.INTERACTION;
        if (textoObrigatorio && (c.texto() == null || c.texto().isBlank())) erros.add(nome + ": texto obrigatório");
        if (c.texto() != null && c.texto().length() > MAX_TEXTO) erros.add(nome + ": texto maior que " + MAX_TEXTO + " caracteres");

        if (t == TipoCena.DIALOGUE) {
            if (c.personagem() == null || !ID_CENA.matcher(c.personagem()).matches()) erros.add(nome + ": personagem obrigatório");
        } else if (c.personagem() != null) {
            erros.add(nome + ": personagem só é permitido em DIALOGUE");
        }

        Set<Avanco> permitidos = switch (t) {
            case NARRATION, DIALOGUE -> EnumSet.of(Avanco.AUTO, Avanco.ON_INTERACTION);
            case INTERACTION -> EnumSet.of(Avanco.ON_INTERACTION);
            case EXERCISE -> EnumSet.of(Avanco.ON_CORRECT_ANSWER);
            case END -> EnumSet.noneOf(Avanco.class);
        };
        boolean avancoOpcional = t == TipoCena.EXERCISE || t == TipoCena.END;
        if (c.avanco() == null ? !avancoOpcional : !permitidos.contains(c.avanco())) {
            erros.add(nome + ": avanco deve ser " + (permitidos.isEmpty() ? "omitido" : permitidos));
        }

        if (t == TipoCena.END) {
            if (c.proxima() != null) erros.add(nome + ": END não tem próxima cena");
        } else if (c.proxima() == null || c.proxima().isBlank()) {
            erros.add(nome + ": proxima obrigatória");
        }

        if (t == TipoCena.EXERCISE) {
            if (c.exercicioId() == null || c.exercicioId() <= 0) erros.add(nome + ": exercicioId obrigatório");
        } else if (c.exercicioId() != null) {
            erros.add(nome + ": exercicioId só é permitido em EXERCISE");
        }

        if (c.recursos() != null) {
            if (c.recursos().size() > MAX_RECURSOS) erros.add(nome + ": no máximo " + MAX_RECURSOS + " recursos");
            for (Recurso rec : c.recursos()) {
                if (rec == null || rec.tipo() == null) { erros.add(nome + ": recurso sem tipo"); continue; }
                if (rec.ref() == null || rec.ref().length() > 500 || !REF_RECURSO.matcher(rec.ref()).matches()) {
                    erros.add(nome + ": ref de recurso inválida (use caminho do site ou https://)");
                }
                if (rec.descricao() != null && rec.descricao().length() > 300) erros.add(nome + ": descrição de recurso muito longa");
            }
        }
    }

    private void validarExercicios(Roteiro r, Long licaoId, List<String> erros) {
        if (r.cenas() == null) return;
        Set<Long> usados = new HashSet<>();
        for (Cena c : r.cenas()) {
            if (c == null || c.tipo() != TipoCena.EXERCISE || c.exercicioId() == null) continue;
            String nome = "cena '" + c.id() + "'";
            if (!usados.add(c.exercicioId())) { erros.add(nome + ": exercício " + c.exercicioId() + " já usado em outra cena"); continue; }
            if (licaoId == null) { erros.add(nome + ": exercícios só podem ser referenciados depois que a lição existir"); continue; }
            Optional<Exercicio> e = exercicios.findById(c.exercicioId());
            if (e.isEmpty()) {
                erros.add(nome + ": exercício " + c.exercicioId() + " não existe");
            } else if (e.get().getLicao() == null || !licaoId.equals(e.get().getLicao().getId())) {
                erros.add(nome + ": exercício " + c.exercicioId() + " pertence a outra lição");
            } else if (!correcao.temGabarito(e.get())) {
                erros.add(nome + ": exercício " + c.exercicioId() + " não tem resposta configurada (nunca poderia ser acertado)");
            }
        }
    }

    /** Segue "proxima" a partir do início: precisa chegar a END sem ciclo e passar por todas as cenas. */
    private List<Cena> encadear(Roteiro r, Map<String, Cena> porId, List<String> erros) {
        for (Cena c : r.cenas()) {
            if (c.proxima() != null && !porId.containsKey(c.proxima())) {
                erros.add("cena '" + c.id() + "': destino '" + c.proxima() + "' não existe");
            }
        }
        if (!erros.isEmpty()) return List.of();

        List<Cena> ordem = new ArrayList<>();
        Set<String> visitadas = new HashSet<>();
        Cena atual = porId.get(r.inicio());
        while (atual != null) {
            if (!visitadas.add(atual.id())) {
                erros.add("ciclo no roteiro na cena '" + atual.id() + "'");
                return List.of();
            }
            ordem.add(atual.tipo() == TipoCena.EXERCISE && atual.avanco() == null
                    ? new Cena(atual.id(), atual.tipo(), atual.texto(), atual.personagem(), atual.recursos(),
                    Avanco.ON_CORRECT_ANSWER, atual.proxima(), atual.exercicioId())
                    : atual);
            atual = atual.tipo() == TipoCena.END ? null : porId.get(atual.proxima());
        }
        String inalcancaveis = porId.keySet().stream().filter(id -> !visitadas.contains(id)).collect(Collectors.joining(", "));
        if (!inalcancaveis.isEmpty()) erros.add("cenas não alcançáveis a partir do início: " + inalcancaveis);
        return ordem;
    }

    private static String caminho(JsonMappingException e) {
        StringBuilder sb = new StringBuilder();
        for (JsonMappingException.Reference ref : e.getPath()) {
            if (ref.getFieldName() != null) {
                if (!sb.isEmpty()) sb.append('.');
                sb.append(ref.getFieldName());
            } else if (ref.getIndex() >= 0) {
                sb.append('[').append(ref.getIndex()).append(']');
            }
        }
        return sb.isEmpty() ? "(raiz)" : sb.toString();
    }
}
