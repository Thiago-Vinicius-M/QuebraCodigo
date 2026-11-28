package br.com.user.service;

import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.roteiro.Avanco;
import br.com.user.model.roteiro.Cena;
import br.com.user.model.roteiro.TipoCena;
import br.com.user.repo.ExercicioRepo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RoteiroServiceTest {

    static final String VALIDO = """
            {"formato":"quebracodigo.roteiro","versao":1,"id":"logica-01","inicio":"abertura","cenas":[
              {"id":"abertura","tipo":"NARRATION","texto":"Olá!","avanco":"AUTO","proxima":"robo",
               "recursos":[{"tipo":"IMAGE","ref":"/img/licoes/robo.png","descricao":"Robô acenando"}]},
              {"id":"robo","tipo":"DIALOGUE","personagem":"robo","texto":"Vamos programar?","avanco":"ON_INTERACTION","proxima":"toque"},
              {"id":"toque","tipo":"INTERACTION","texto":"Toque no robô","avanco":"ON_INTERACTION","proxima":"desafio"},
              {"id":"desafio","tipo":"EXERCISE","texto":"Qual comando vem primeiro?","exercicioId":10,"proxima":"fim"},
              {"id":"fim","tipo":"END","texto":"Parabéns!"}
            ]}""";

    private final ObjectMapper json = new ObjectMapper();
    private final ExercicioRepo exercicios = mock(ExercicioRepo.class);
    private final RoteiroService service = new RoteiroService(json, exercicios, new ExercicioService(exercicios, json));

    @BeforeEach
    void exercicio10NaLicao1() {
        when(exercicios.findById(anyLong())).thenReturn(Optional.empty());
        when(exercicios.findById(10L)).thenReturn(Optional.of(exercicioDaLicao(10L, 1L)));
    }

    static Exercicio exercicioDaLicao(long id, long licaoId) {
        Licao l = new Licao();
        ReflectionTestUtils.setField(l, "id", licaoId);
        Exercicio e = new Exercicio();
        ReflectionTestUtils.setField(e, "id", id);
        e.setLicao(l);
        e.setRespostaEsperada("B");
        return e;
    }

    /** Aplica uma alteração sobre o roteiro válido e devolve o JSON resultante. */
    private String com(Consumer<ObjectNode> alteracao) throws Exception {
        ObjectNode raiz = (ObjectNode) json.readTree(VALIDO);
        alteracao.accept(raiz);
        return json.writeValueAsString(raiz);
    }

    private static ObjectNode cena(ObjectNode raiz, int i) {
        return (ObjectNode) raiz.withArray("cenas").get(i);
    }

    private RoteiroService.Validacao validar(String conteudo) {
        return service.validar(conteudo, 1L);
    }

    @Test
    void roteiroValidoEAceitoENormalizado() {
        RoteiroService.Validacao v = validar(VALIDO);
        assertThat(v.erros()).isEmpty();
        assertThat(v.roteiro().cenas()).extracting(Cena::id).containsExactly("abertura", "robo", "toque", "desafio", "fim");
        assertThat(v.roteiro().cenas().get(3).avanco()).isEqualTo(Avanco.ON_CORRECT_ANSWER);
    }

    @Test
    void ordemVemDoEncadeamentoENaoDaPosicaoNaLista() throws Exception {
        String embaralhado = com(r -> {
            ArrayNode cenas = r.withArray("cenas");
            var fim = cenas.remove(4);
            cenas.insert(0, fim);
        });
        assertThat(validar(embaralhado).roteiro().cenas()).extracting(Cena::id)
                .containsExactly("abertura", "robo", "toque", "desafio", "fim");
    }

    @Test
    void versaoNaoSuportadaERejeitada() throws Exception {
        assertThat(validar(com(r -> r.put("versao", 2))).erros()).singleElement().asString().contains("versão de esquema não suportada");
        assertThat(validar(com(r -> r.put("versao", "1"))).valido()).isFalse();
        assertThat(validar(com(r -> r.remove("versao"))).valido()).isFalse();
    }

    @Test
    void formatoDiferenteERejeitado() throws Exception {
        assertThat(validar(com(r -> r.put("formato", "outro"))).erros()).singleElement().asString().contains("formato");
    }

    @Test
    void tipoDeCenaDesconhecidoERejeitado() throws Exception {
        var v = validar(com(r -> cena(r, 0).put("tipo", "QUIZ")));
        assertThat(v.erros()).singleElement().asString().contains("cenas[0].tipo").contains("QUIZ");
        assertThat(validar(com(r -> cena(r, 0).put("tipo", "narration"))).valido()).as("enum diferencia maiúsculas").isFalse();
    }

    @Test
    void destinoInexistenteERejeitado() throws Exception {
        assertThat(validar(com(r -> cena(r, 1).put("proxima", "nao-existe"))).erros())
                .singleElement().asString().contains("destino 'nao-existe' não existe");
    }

    @Test
    void exercicioInexistenteERejeitado() throws Exception {
        assertThat(validar(com(r -> cena(r, 3).put("exercicioId", 999))).erros())
                .singleElement().asString().contains("exercício 999 não existe");
    }

    @Test
    void exercicioDeOutraLicaoERejeitado() throws Exception {
        when(exercicios.findById(20L)).thenReturn(Optional.of(exercicioDaLicao(20L, 2L)));
        assertThat(validar(com(r -> cena(r, 3).put("exercicioId", 20))).erros())
                .singleElement().asString().contains("pertence a outra lição");
    }

    @Test
    void exercicioSoPodeSerReferenciadoComALicaoCriada() {
        assertThat(service.validar(VALIDO, null).erros()).singleElement().asString().contains("depois que a lição existir");
    }

    @Test
    void camposDeGabaritoOuDesconhecidosSaoRejeitados() throws Exception {
        assertThat(validar(com(r -> cena(r, 3).put("resposta", "B"))).erros())
                .singleElement().asString().contains("campo não permitido: cenas[3].resposta");
        assertThat(validar(com(r -> r.put("gabarito", "B"))).erros())
                .singleElement().asString().contains("campo não permitido: gabarito");
        assertThat(validar(com(r -> cena(r, 3).put("respostaEsperada", "B"))).valido()).isFalse();
    }

    @Test
    void cicloECenaInalcancavelSaoRejeitados() throws Exception {
        assertThat(validar(com(r -> cena(r, 2).put("proxima", "abertura"))).erros().toString()).contains("ciclo");
        String inalcancavel = com(r -> {
            ObjectNode extra = r.withArray("cenas").addObject();
            extra.put("id", "solta").put("tipo", "NARRATION").put("texto", "x").put("avanco", "AUTO").put("proxima", "fim");
        });
        assertThat(validar(inalcancavel).erros().toString()).contains("não alcançáveis").contains("solta");
    }

    @Test
    void regrasPorTipoDeCena() throws Exception {
        assertThat(validar(com(r -> cena(r, 4).put("proxima", "abertura"))).erros().toString()).contains("END não tem próxima");
        assertThat(validar(com(r -> cena(r, 1).remove("personagem"))).erros().toString()).contains("personagem obrigatório");
        assertThat(validar(com(r -> cena(r, 0).put("personagem", "robo"))).erros().toString()).contains("só é permitido em DIALOGUE");
        assertThat(validar(com(r -> cena(r, 3).remove("exercicioId"))).erros().toString()).contains("exercicioId obrigatório");
        assertThat(validar(com(r -> cena(r, 0).put("exercicioId", 10))).erros().toString()).contains("só é permitido em EXERCISE");
        assertThat(validar(com(r -> cena(r, 2).put("avanco", "AUTO"))).erros().toString()).contains("avanco");
        assertThat(validar(com(r -> cena(r, 3).put("avanco", "AUTO"))).valido()).as("exercício só avança com acerto").isFalse();
        assertThat(validar(com(r -> cena(r, 0).remove("texto"))).erros().toString()).contains("texto obrigatório");
    }

    @Test
    void recursoComEsquemaPerigosoERejeitado() throws Exception {
        for (String ref : new String[]{"javascript:alert(1)", "data:text/html,x", "http://insecure.test/a.png"}) {
            String r = com(raiz -> ((ObjectNode) cena(raiz, 0).withArray("recursos").get(0)).put("ref", ref));
            assertThat(validar(r).erros().toString()).as(ref).contains("ref de recurso inválida");
        }
        String https = com(raiz -> ((ObjectNode) cena(raiz, 0).withArray("recursos").get(0)).put("ref", "https://cdn.test/robo.png"));
        assertThat(validar(https).valido()).isTrue();
    }

    @Test
    void idsRepetidosECamposDuplicadosSaoRejeitados() throws Exception {
        assertThat(validar(com(r -> cena(r, 1).put("id", "abertura"))).erros().toString()).contains("id repetido");
        String duplicado = VALIDO.replace("\"id\":\"logica-01\"", "\"id\":\"logica-01\",\"id\":\"outro\"");
        assertThat(validar(duplicado).erros()).singleElement().asString().contains("campo duplicado");
    }

    @Test
    void conteudoQueNaoEObjetoOuGrandeDemaisERejeitado() {
        assertThat(validar("[1,2]").valido()).isFalse();
        assertThat(validar("{ isto não é json").valido()).isFalse();
        assertThat(validar("{\"formato\":\"quebracodigo.roteiro\",\"x\":\"" + "a".repeat(RoteiroService.MAX_CARACTERES) + "\"}").erros())
                .singleElement().asString().contains("maior que");
    }

    @Test
    void htmlLegadoNaoEConfundidoComRoteiro() {
        assertThat(service.pareceRoteiro("<p>Bem-vindo</p>")).isFalse();
        assertThat(service.pareceRoteiro(null)).isFalse();
        assertThat(service.pareceRoteiro("<p>{\"formato\":\"quebracodigo.roteiro\"}</p>")).isFalse();
        assertThat(service.pareceRoteiro("  " + VALIDO)).isTrue();
        assertThat(service.pareceRoteiro("{ malformado quebracodigo.roteiro")).as("malformado conta como roteiro inválido").isTrue();
    }

    @Test
    void serializacaoPublicaTemSoOsCamposDoEsquemaEVoltaValida() throws Exception {
        var r = validar(VALIDO).roteiro();
        String publico = service.serializar(r);
        ObjectNode desafio = (ObjectNode) json.readTree(publico).withArray("cenas").get(3);
        assertThat(desafio.properties()).extracting(java.util.Map.Entry::getKey)
                .containsExactlyInAnyOrder("id", "tipo", "texto", "avanco", "proxima", "exercicioId");
        assertThat(desafio.get("tipo").asText()).isEqualTo(TipoCena.EXERCISE.name());
        assertThat(validar(publico).valido()).isTrue();
    }

    @Test
    void roteiroSoComEndNaoTemOQuePercorrerEERejeitado() {
        String soFim = "{\"formato\":\"quebracodigo.roteiro\",\"versao\":1,\"id\":\"x\",\"inicio\":\"fim\","
                + "\"cenas\":[{\"id\":\"fim\",\"tipo\":\"END\"}]}";
        assertThat(validar(soFim).erros().toString()).contains("ao menos uma cena antes do END");
    }

    @Test
    void exercicioSemRespostaConfiguradaERejeitado() {
        Exercicio semGabarito = exercicioDaLicao(10L, 1L);
        semGabarito.setRespostaEsperada(null);
        when(exercicios.findById(10L)).thenReturn(Optional.of(semGabarito));
        assertThat(validar(VALIDO).erros()).singleElement().asString().contains("não tem resposta configurada");
    }

    @Test
    void referenciasSaoLidasMesmoEmRoteiroInvalido() {
        assertThat(service.exerciciosReferenciados(VALIDO)).containsExactly(java.util.Map.entry(10L, "desafio"));
        String invalido = VALIDO.replace("\"versao\":1", "\"versao\":9").replace("\"proxima\":\"fim\"", "\"proxima\":\"???\"");
        assertThat(validar(invalido).valido()).isFalse();
        assertThat(service.exerciciosReferenciados(invalido)).containsKey(10L);
        assertThat(service.exerciciosReferenciados("<p>html</p>")).isEmpty();
        assertThat(service.exerciciosReferenciados("{ quebracodigo.roteiro ilegível")).isEmpty();
    }

    @Test
    void impressaoMudaQuandoORoteiroMuda() throws Exception {
        String a = service.impressao(validar(VALIDO).roteiro());
        String b = service.impressao(validar(com(r -> cena(r, 0).put("texto", "Oi!"))).roteiro());
        assertThat(a).hasSize(64).isEqualTo(service.impressao(validar(VALIDO).roteiro())).isNotEqualTo(b);
    }
}
