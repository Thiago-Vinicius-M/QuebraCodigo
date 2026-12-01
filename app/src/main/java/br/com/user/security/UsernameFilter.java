package br.com.user.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class UsernameFilter extends OncePerRequestFilter {

    // "/", "/home" e "/index.html" (a home) NÃO são públicos: quem ainda não entrou vai primeiro para o login.
    // Antes a home abria como "Visitante" e só pedia login ao clicar num jogo, lição ou curso.
    private static final Set<String> PUBLIC_PATHS = new HashSet<>(List.of(
            "/login",
            "/login.html",
            "/cadastro.html",
            "/forgot-password.html",
            "/reset-password.html",
            "/favicon.ico",
            "/error",
            "/auth/username", // api antiga
            "/auth/login",
            "/auth/register",
            "/auth/forgot-password",
            "/auth/reset-password",
            "/api/catalogo-cursos" // cards de cursos da home (sem dados de usuário), visitante também vê
    ));

    private boolean isPublic(String uri) {
        if (uri == null) return true;
        // getRequestURI() não é normalizado: "/css/../api/x" começaria com um prefixo público.
        // Caminho com travessia nunca é público (o recurso legítimo não precisa dela).
        String lower = uri.toLowerCase(Locale.ROOT);
        if (lower.contains("..") || lower.contains("%2e")) return false;
        if (PUBLIC_PATHS.contains(uri)) return true;
        if (uri.startsWith("/auth/")) return true;

        if (uri.startsWith("/css")) return true;
        if (uri.startsWith("/js")) return true;
        if (uri.startsWith("/img")) return true;
        if (uri.startsWith("/webjars")) return true;

        // CSS/JS/imagens dos jogos (evita redirect→login e CSS “preso” no cache errado)
        if (uri.startsWith("/games/") && uri.matches(".*\\.(css|js|mjs|png|jpg|jpeg|gif|svg|webp|ico|woff2?)$")) {
            return true;
        }

        // Assets do build React (html, js, css, ícones)
        if (uri.startsWith("/assets/")) return true; // saída do Vite (app/frontend → static/assets)

        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        String uri = req.getRequestURI();

        // se rota é permitida, passa direto
        if (isPublic(uri)) {
            chain.doFilter(req, res);
            return;
        }

        Object sessionUser = req.getSession().getAttribute("userId");

        // se não existe sessão e nem cookie válido → NÃO deixa passar
        if (sessionUser == null) {

            // REMOVE o cookie automaticamente
            Cookie remove = new Cookie("username", "");
            remove.setPath("/");
            remove.setMaxAge(0); // apaga imediatamente
            res.addCookie(remove);

            // APIs protegidas recebem 401; páginas redirecionam para login
            if (uri.startsWith("/api/")) {
                // Mesmo formato do 401 do SessionAuth / GlobalExceptionHandler ({"error": ...}): é o que o cliente
                // recebe quando a sessão expira, então precisa ser distinguível de falha de rede.
                res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                res.setContentType("application/json");
                res.setCharacterEncoding("UTF-8");
                res.getWriter().write("{\"error\":\"não autenticado\"}");
                return;
            }
            res.sendRedirect("/login.html");
            return;
        }

        // caso normal: continua o fluxo
        chain.doFilter(req, res);
    }
}