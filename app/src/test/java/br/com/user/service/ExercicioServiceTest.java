package br.com.user.service;

import br.com.user.repo.ExercicioRepo;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class ExercicioServiceTest {

    private final ExercicioService service = new ExercicioService(mock(ExercicioRepo.class), new ObjectMapper());

    @Test
    void dadosPublicosRemoveGabaritoEmQualquerNivelEMantemORestante() {
        String publico = service.dadosPublicos(
                "{\"Gabarito\":\"B\",\"nivel\":{\"lista\":[{\"texto\":\"A\",\"CORRETA\":true}],\"solution\":\"x\"},\"codigoInicial\":\"print()\"}");
        assertThat(publico)
                .doesNotContainIgnoringCase("gabarito")
                .doesNotContainIgnoringCase("correta")
                .doesNotContain("solution")
                .contains("\"texto\":\"A\"")
                .contains("\"codigoInicial\":\"print()\"");
    }

    @Test
    void dadosQueNaoSaoJsonOuVaziosVoltamComoEstao() {
        assertThat(service.dadosPublicos("texto livre")).isEqualTo("texto livre");
        assertThat(service.dadosPublicos(null)).isNull();
        assertThat(service.dadosPublicos("")).isEmpty();
    }

    @Test
    void normalizacaoIgualAoCourseJs() {
        assertThat(ExercicioService.normalizar("  a  \r\nb\t\n\n")).isEqualTo("a\nb");
        assertThat(ExercicioService.normalizar(null)).isEmpty();
    }
}
