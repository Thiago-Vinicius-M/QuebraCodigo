package br.com.user.model.roteiro;

public enum TipoCena {
    /** Explicação apresentada ao aluno. */
    NARRATION,
    /** Fala de um personagem. */
    DIALOGUE,
    /** Aguarda uma ação do aluno (sem correção). */
    INTERACTION,
    /** Apresenta um exercício cadastrado; só avança com resposta correta. */
    EXERCISE,
    /** Encerramento do roteiro. */
    END
}
