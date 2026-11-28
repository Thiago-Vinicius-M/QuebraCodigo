package br.com.user.service;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Percursos de um "navegador" de teste (equivalente a uma HttpSession), seguro para threads. */
class PercursosEmMemoria implements Percursos {
    private final Map<Long, Percurso> porLicao = new ConcurrentHashMap<>();

    @Override public Optional<Percurso> obter(Long licaoId) { return Optional.ofNullable(porLicao.get(licaoId)); }
    @Override public void gravar(Long licaoId, Percurso percurso) { porLicao.put(licaoId, percurso); }
}
