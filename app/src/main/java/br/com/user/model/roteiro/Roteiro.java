package br.com.user.model.roteiro;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * Roteiro de cenas de uma lição interativa (esquema versão 1), guardado em Licao.conteudo.
 * O campo "formato" distingue o roteiro do HTML das lições legadas; "versao" permite evoluir o esquema.
 * Não é entidade JPA: é validado pelo RoteiroService antes de ser salvo e antes de ser entregue ao aluno.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Roteiro(String formato, Integer versao, String id, String inicio, List<Cena> cenas) {

    public static final String FORMATO = "quebracodigo.roteiro";
}
