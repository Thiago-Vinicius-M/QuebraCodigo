package br.com.user.config;

import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

/** Garante que ajustes de configuração de segurança não regridam sem ninguém notar. */
class ConfiguracaoSegurancaTest {

    private static Properties principal() throws Exception {
        Properties p = new Properties();
        try (Reader r = Files.newBufferedReader(Path.of("src/main/resources/application.properties"), StandardCharsets.UTF_8)) {
            p.load(r);
        }
        return p;
    }

    @Test
    void cookieDeSessaoEHttpOnlyESameSiteLax() throws Exception {
        Properties p = principal();
        assertThat(p.getProperty("server.servlet.session.cookie.http-only")).isEqualTo("true");
        assertThat(p.getProperty("server.servlet.session.cookie.same-site")).isEqualToIgnoringCase("lax");
    }

    /** Os testes nunca podem herdar a conexão do Supabase nem o Flyway da configuração principal. */
    @Test
    void configuracaoDeTesteNaoApontaParaOBancoReal() throws Exception {
        Properties t = new Properties();
        try (InputStream in = getClass().getClassLoader().getResourceAsStream("application.properties")) {
            t.load(in);
        }
        assertThat(t.getProperty("spring.datasource.url")).startsWith("jdbc:h2:mem:");
        assertThat(t.getProperty("spring.flyway.enabled")).isEqualTo("false");
        assertThat(t.getProperty("spring.datasource.password")).isEmpty();
    }
}
