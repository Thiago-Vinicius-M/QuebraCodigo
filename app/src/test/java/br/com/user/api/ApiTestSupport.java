package br.com.user.api;

import br.com.user.model.Progresso;
import br.com.user.model.Usuario;
import br.com.user.model.enums.Role;
import br.com.user.repo.*;
import br.com.user.security.SessionAuth;
import br.com.user.service.AuthService;
import br.com.user.service.AuthSessionService;
import br.com.user.service.ExercicioAdminService;
import br.com.user.service.ExercicioService;
import br.com.user.service.GamificationService;
import br.com.user.service.LicaoInterativaService;
import br.com.user.service.ProgressoService;
import br.com.user.service.RoteiroService;
import br.com.user.service.UsuarioService;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

/**
 * Fatia web com os controllers da API, os filtros reais (UsernameFilter exige sessão em /api/**)
 * e os repositórios mockados: nenhum teste abre conexão com banco.
 */
@WebMvcTest(controllers = {
        UsuarioController.class, GamificationController.class, LeaderboardController.class,
        ProgressoController.class, CursoController.class, LicaoController.class,
        ExercicioController.class, JogoController.class, AuthController.class, LicaoInterativaController.class,
        MissaoController.class, PainelAdminController.class, CatalogoCursoController.class,
        PainelEdicaoController.class
})
@Import({SessionAuth.class, UsuarioService.class, GamificationService.class, ExercicioService.class,
        AuthService.class, AuthSessionService.class, RoteiroService.class, ProgressoService.class,
        LicaoInterativaService.class, ExercicioAdminService.class,
        br.com.user.service.PontosService.class, br.com.user.service.CursoPontosService.class,
        br.com.user.service.MissaoService.class, br.com.user.service.PainelCursosService.class,
        br.com.user.service.PainelEdicaoService.class})
abstract class ApiTestSupport {

    /** Ids únicos entre testes: o controle de intervalo de prêmios vive no serviço (singleton do contexto). */
    private static final AtomicLong IDS = new AtomicLong(1000);

    @Autowired protected MockMvc mvc;

    @MockBean protected UsuarioRepo usuarios;
    @MockBean protected CursoRepo cursos;
    @MockBean protected LicaoRepo licoes;
    @MockBean protected JogoRepo jogos;
    @MockBean protected ExercicioRepo exercicios;
    @MockBean protected ProgressoRepo progressos;
    @MockBean protected JavaMailSender mailSender;
    @MockBean protected PontoRegistroRepo pontoRegistros;
    @MockBean protected MissaoProgressoRepo missaoProgressos;
    @MockBean protected CatalogoCursoRepo catalogoCursos;
    @MockBean protected CursoVideoRepo cursoVideos;

    /** Usuários criados no teste, para simular as escritas atômicas do UsuarioRepo. */
    private final Map<Long, Usuario> registrados = new HashMap<>();

    @BeforeEach
    void saveDevolveEntidade() {
        registrados.clear();
        // Simula o UPDATE atômico de saldo no "banco" (o objeto do usuário registrado)
        when(usuarios.adicionarSaldo(anyLong(), anyInt(), anyInt(), any())).thenAnswer(inv -> {
            Usuario u = registrados.get(inv.<Long>getArgument(0));
            if (u == null) return 0;
            u.setPontos(u.getPontos() + inv.<Integer>getArgument(1));
            u.setMoedas(u.getMoedas() + inv.<Integer>getArgument(2));
            return 1;
        });
        // saveAndFlush gera id, como o INSERT faria
        when(progressos.saveAndFlush(any())).thenAnswer(inv -> {
            Progresso p = inv.getArgument(0);
            if (p.getId() == null) ReflectionTestUtils.setField(p, "id", IDS.incrementAndGet());
            return p;
        });
        when(usuarios.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(cursos.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(licoes.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(jogos.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(exercicios.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(progressos.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    /** Usuário com dados privados preenchidos, registrado no repositório mockado. */
    protected Usuario usuario(String nome, Role role) {
        Usuario u = new Usuario();
        ReflectionTestUtils.setField(u, "id", IDS.incrementAndGet());
        u.setNome(nome);
        u.setRole(role);
        u.setEmail(nome + "@privado.test");
        u.setSenhaHash("$2a$10$hashsecretohashsecretohashsecretohashsecretohashsecr");
        u.setResetToken("token-secreto-" + nome);
        u.setPrimeiroNome("Primeiro");
        u.setUltimoNome("Ultimo");
        u.setDataNascimento(java.time.LocalDate.of(2012, 5, 20));
        u.setPontos(50);
        u.setMoedas(5);
        when(usuarios.findById(u.getId())).thenReturn(Optional.of(u));
        when(usuarios.travarParaAtualizacao(u.getId())).thenReturn(Optional.of(u));
        registrados.put(u.getId(), u);
        when(usuarios.findByNome(nome)).thenReturn(Optional.of(u));
        return u;
    }

    protected Usuario aluno(String nome) { return usuario(nome, Role.USER); }

    protected Usuario admin(String nome) { return usuario(nome, Role.ADMIN); }

    /** Sessão autenticada como o login real a deixa (AuthSessionService/AuthController). */
    protected MockHttpSession sessao(Usuario u) {
        MockHttpSession s = new MockHttpSession();
        s.setAttribute("userId", u.getId());
        s.setAttribute("username", u.getNome());
        return s;
    }
}
