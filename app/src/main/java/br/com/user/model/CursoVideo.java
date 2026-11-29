package br.com.user.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/**
 * Vídeo exibido no topo de uma seção (lição) de curso.
 * secaoId = id da lição no arquivo de conteúdo (ex.: "py-variaveis") ou o id numérico da Licao do banco.
 * Remover desativa (ativo=false) para o seed dos vídeos padrão não recriá-lo.
 */
@Entity
@Table(name = "curso_videos", indexes = @Index(columnList = "cursoCodigo, secaoId"))
public class CursoVideo extends BaseEntity {
    @NotBlank @Size(max = 40)
    @Column(nullable = false)
    private String cursoCodigo;

    @NotBlank @Size(max = 80)
    @Column(nullable = false)
    private String secaoId;

    @NotBlank @Size(max = 120)
    @Column(nullable = false)
    private String titulo;

    @NotBlank @Size(max = 500)
    @Column(nullable = false)
    private String url;

    @Column(nullable = false)
    private int ordem;

    @Column(nullable = false)
    private boolean ativo = true;

    public String getCursoCodigo() { return cursoCodigo; }
    public void setCursoCodigo(String cursoCodigo) { this.cursoCodigo = cursoCodigo; }
    public String getSecaoId() { return secaoId; }
    public void setSecaoId(String secaoId) { this.secaoId = secaoId; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public int getOrdem() { return ordem; }
    public void setOrdem(int ordem) { this.ordem = ordem; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
}
