package br.com.user.model;

import br.com.user.model.enums.ProgressStatus;
import jakarta.persistence.*;

import java.time.Instant;

/** Progresso do usuário em uma missão da trilha da home (lição 1 = Lito e Byte, lição 2 = verdadeiro ou falso). */
@Entity
@Table(name = "missao_progresso", uniqueConstraints = @UniqueConstraint(columnNames = {"usuario_id", "numero"}))
public class MissaoProgresso extends BaseEntity {
    @ManyToOne(optional = false)
    private Usuario usuario;

    /** Número da missão no catálogo (MissaoService.CATALOGO). */
    @Column(nullable = false)
    private int numero;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private ProgressStatus status = ProgressStatus.IN_PROGRESS;

    /** Percentual da tentativa atual (0..100). */
    @Column(nullable = false)
    private int percentual = 0;

    /** Quantas vezes a missão foi concluída (refazer é permitido). */
    @Column(nullable = false)
    private int conclusoes = 0;

    private Instant concluidaEm;

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public int getNumero() { return numero; }
    public void setNumero(int numero) { this.numero = numero; }
    public ProgressStatus getStatus() { return status; }
    public void setStatus(ProgressStatus status) { this.status = status; }
    public int getPercentual() { return percentual; }
    public void setPercentual(int p) { this.percentual = Math.max(0, Math.min(100, p)); }
    public int getConclusoes() { return conclusoes; }
    public void setConclusoes(int conclusoes) { this.conclusoes = conclusoes; }
    public Instant getConcluidaEm() { return concluidaEm; }
    public void setConcluidaEm(Instant concluidaEm) { this.concluidaEm = concluidaEm; }
}
