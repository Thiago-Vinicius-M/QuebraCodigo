package br.com.user.web.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Pedido de conclusão. A prova é o percurso do servidor (chegou ao END, com cada EXERCISE acertado na ordem);
 * por isso "respostas" é opcional (corpo {} basta) — exigir o reenvio deixava o aluno preso no END depois de
 * recarregar a página. Respostas enviadas ainda são corrigidas de novo e, se erradas, impedem a conclusão.
 * Status, pontuação, XP ou "concluída" enviados pelo cliente são ignorados (não existem neste contrato).
 */
public record ConclusaoReq(@Size(max = 200) List<@Valid @NotNull RespostaCenaReq> respostas) {
    public ConclusaoReq {
        respostas = respostas == null ? List.of() : respostas;
    }
}
