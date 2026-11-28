package br.com.user.service;

import br.com.user.model.Curso;
import br.com.user.model.Exercicio;
import br.com.user.model.Usuario;
import br.com.user.model.enums.OrigemPontos;
import br.com.user.repo.ExercicioRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Pontos dos cursos: cada exercício de curso acertado pela primeira vez vale Exercicio.pontos (progresso
 * parcial) e, quando todos os exercícios do curso já foram acertados, o curso dá um bônus único (conclusão).
 */
@Service
public class CursoPontosService {

    public static final int BONUS_CURSO_COMPLETO = 200;

    private final ExercicioRepo exercicios;
    private final PontosService pontos;

    public CursoPontosService(ExercicioRepo exercicios, PontosService pontos) {
        this.exercicios = exercicios;
        this.pontos = pontos;
    }

    public static String ref(Exercicio e) { return "exercicio:" + e.getId(); }

    @Transactional
    public void aoAcertar(Usuario u, Long exercicioId) {
        Exercicio e = exercicios.findById(exercicioId).orElse(null);
        if (e == null || e.getLicao() == null || e.getLicao().getCurso() == null) return;
        pontos.creditarUmaVez(u.getId(), OrigemPontos.CURSO, ref(e), Math.max(0, e.getPontos()));

        Curso c = e.getLicao().getCurso();
        List<String> todos = exercicios.findByLicaoCursoId(c.getId()).stream().map(CursoPontosService::ref).toList();
        if (!todos.isEmpty() && pontos.quantosRecebeu(u.getId(), todos) >= todos.size()) {
            pontos.creditarUmaVez(u.getId(), OrigemPontos.CURSO, "curso:" + c.getId(), BONUS_CURSO_COMPLETO);
        }
    }
}
