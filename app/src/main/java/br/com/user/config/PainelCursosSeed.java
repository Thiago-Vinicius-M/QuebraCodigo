package br.com.user.config;

import br.com.user.service.PainelCursosService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Na subida, garante os cursos nativos no catálogo da home e os vídeos animados padrão. */
@Component
public class PainelCursosSeed implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(PainelCursosSeed.class);
    private final PainelCursosService painel;

    public PainelCursosSeed(PainelCursosService painel) { this.painel = painel; }

    @Override
    public void run(ApplicationArguments args) {
        // Falha aqui não pode derrubar a aplicação: a home tem a lista fixa como reserva
        try { painel.semear(); } catch (RuntimeException e) { log.warn("Seed do catálogo de cursos falhou: {}", e.getMessage()); }
    }
}
