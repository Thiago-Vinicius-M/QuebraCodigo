package br.com.user.service;

import java.util.List;

/** Roteiro rejeitado ao salvar; vira 400 com a lista de erros (GlobalExceptionHandler). */
public class RoteiroInvalidoException extends RuntimeException {
    private final List<String> erros;

    public RoteiroInvalidoException(List<String> erros) {
        super("roteiro inválido");
        this.erros = List.copyOf(erros);
    }

    public List<String> getErros() { return erros; }
}
