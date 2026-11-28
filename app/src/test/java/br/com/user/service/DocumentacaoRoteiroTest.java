package br.com.user.service;

import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.repo.ExercicioRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Os exemplos de docs/motor-licoes/roteiro.md precisam valer para o validador real. */
class DocumentacaoRoteiroTest {

    private static final Path DOC = Path.of("../docs/motor-licoes/roteiro.md");
    private static final Pattern BLOCO_JSON = Pattern.compile("```json\\s*\\n(.*?)\\n```", Pattern.DOTALL);

    private final ObjectMapper json = new ObjectMapper();

    private List<String> blocosJson() throws Exception {
        assumeTrue(Files.exists(DOC), "executar a partir do módulo app dentro do repositório");
        Matcher m = BLOCO_JSON.matcher(Files.readString(DOC, StandardCharsets.UTF_8));
        List<String> blocos = new ArrayList<>();
        while (m.find()) blocos.add(m.group(1));
        return blocos;
    }

    private RoteiroService validador() {
        ExercicioRepo exercicios = mock(ExercicioRepo.class);
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", 1L);
        when(exercicios.findById(anyLong())).thenAnswer(inv -> {
            Exercicio e = new Exercicio();
            ReflectionTestUtils.setField(e, "id", inv.<Long>getArgument(0));
            e.setLicao(l);
            e.setRespostaEsperada("B");
            return Optional.of(e);
        });
        return new RoteiroService(json, exercicios, new ExercicioService(exercicios, json));
    }

    @Test
    void exemploCompletoEAceitoECadaExemploPorTipoEUmaCenaDele() throws Exception {
        List<String> blocos = blocosJson();
        List<String> completos = blocos.stream().filter(b -> b.contains("\"formato\"")).toList();
        assertThat(completos).hasSize(1);

        RoteiroService.Validacao v = validador().validar(completos.get(0), 1L);
        assertThat(v.erros()).isEmpty();

        JsonNode cenas = json.readTree(completos.get(0)).get("cenas");
        List<String> tipos = new ArrayList<>();
        for (String fragmento : blocos.stream().filter(b -> !b.contains("\"formato\"")).toList()) {
            JsonNode cena = json.readTree(fragmento);
            assertThat(cenas).as("exemplo por tipo deve ser idêntico a uma cena do exemplo completo").contains(cena);
            tipos.add(cena.get("tipo").asText());
        }
        assertThat(tipos).containsExactly("NARRATION", "DIALOGUE", "INTERACTION", "EXERCISE", "END");
    }
}
