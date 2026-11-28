package br.com.user.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Permite testar telas estáticas (ex.: Live Server :5500) e acesso pela VPS (IP público).
 */
@Configuration
public class WebCorsConfig implements WebMvcConfigurer {

    /**
     * Padrão: localhost (dev) + qualquer host/IP (comportamento anterior, inseguro com credenciais).
     * Restringir por app.cors.allowed-origin-patterns / APP_CORS_ALLOWED_ORIGIN_PATTERNS (lista separada por vírgula).
     */
    private final String[] origins;

    public WebCorsConfig(@Value("${app.cors.allowed-origin-patterns:"
            + "http://localhost:*,http://127.0.0.1:*,http://*:*,https://*:*,http://*,https://*}") String[] origins) {
        this.origins = origins;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {

        registry.addMapping("/auth/**")
                .allowedOriginPatterns(origins)
                .allowedMethods("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);

        registry.addMapping("/api/**")
                .allowedOriginPatterns(origins)
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }
}
