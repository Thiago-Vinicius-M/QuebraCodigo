package br.com.user.service;

import java.io.Serializable;

/**
 * Onde o aluno está no roteiro, segundo o servidor: cenaAtual só muda por avanço ou acerto validados.
 * usuarioId amarra o percurso a quem o fez: outro login na mesma sessão (que mantém os atributos) não o herda.
 * impressaoRoteiro amarra o percurso à versão exata do roteiro; se o roteiro mudar, o percurso recomeça.
 * Imutável: cada passo grava uma nova instância.
 */
public record Percurso(Long usuarioId, String impressaoRoteiro, String cenaAtual) implements Serializable {}
