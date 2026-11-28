package br.com.user.model.roteiro;

/** Como a interface passa para a próxima cena. */
public enum Avanco {
    AUTO,
    ON_INTERACTION,
    /** Exclusivo de EXERCISE: a próxima cena só é liberada após resposta correta validada no servidor. */
    ON_CORRECT_ANSWER
}
