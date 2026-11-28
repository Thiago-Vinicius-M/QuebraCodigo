package br.com.user.web.dto;

import br.com.user.model.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Entrada das operações administrativas de /api/usuarios.
 * Lista fechada de campos: senha, tokens de recuperação e dados pessoais não são editáveis por aqui.
 */
public record UsuarioAdminReq(
        @Size(min = 2, max = 64) String nome,
        @Email @Size(max = 120) String email,
        Role role,
        @PositiveOrZero Integer pontos,
        @PositiveOrZero Integer moedas
) {}
