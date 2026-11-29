package br.com.user.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/**
 * Card de curso da home. Os cursos nativos (conteúdo em static/courses/conteudo) são semeados
 * na primeira execução; remover um nativo só o esconde (visivel=false) para o seed não recriá-lo.
 */
@Entity
@Table(name = "catalogo_cursos")
public class CatalogoCurso extends BaseEntity {
    @NotBlank @Size(max = 40)
    @Column(nullable = false, unique = true)
    private String codigo;

    @NotBlank @Size(max = 120)
    @Column(nullable = false)
    private String titulo;

    @Size(max = 300)
    private String imagem;

    @Column(nullable = false)
    private int ordem;

    @Column(nullable = false)
    private boolean visivel = true;

    /** true = conteúdo em arquivo estático (python, java...); false = criado no painel (lições no banco). */
    @Column(nullable = false)
    private boolean nativo;

    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getImagem() { return imagem; }
    public void setImagem(String imagem) { this.imagem = imagem; }
    public int getOrdem() { return ordem; }
    public void setOrdem(int ordem) { this.ordem = ordem; }
    public boolean isVisivel() { return visivel; }
    public void setVisivel(boolean visivel) { this.visivel = visivel; }
    public boolean isNativo() { return nativo; }
    public void setNativo(boolean nativo) { this.nativo = nativo; }
}
