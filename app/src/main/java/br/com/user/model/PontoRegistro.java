package br.com.user.model;

import br.com.user.model.enums.OrigemPontos;
import jakarta.persistence.*;

/**
 * Extrato de pontos: cada crédito no saldo do usuário (missão, jogo, curso) vira uma linha.
 * "referencia" identifica o que gerou os pontos (ex.: "missao:1", "exercicio:42", "curso:7", "jogo:memory");
 * para créditos únicos (primeira conclusão, primeiro acerto) ela é a chave da unicidade.
 */
@Entity
@Table(name = "pontos_registro", indexes = {
        @Index(name = "ix_pontos_registro_usuario_ref", columnList = "usuario_id, referencia")
})
public class PontoRegistro extends BaseEntity {
    @ManyToOne(optional = false)
    private Usuario usuario;

    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 16)
    private OrigemPontos origem;

    @Column(nullable = false, length = 80)
    private String referencia;

    @Column(nullable = false)
    private int pontos;

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public OrigemPontos getOrigem() { return origem; }
    public void setOrigem(OrigemPontos origem) { this.origem = origem; }
    public String getReferencia() { return referencia; }
    public void setReferencia(String referencia) { this.referencia = referencia; }
    public int getPontos() { return pontos; }
    public void setPontos(int pontos) { this.pontos = pontos; }
}
