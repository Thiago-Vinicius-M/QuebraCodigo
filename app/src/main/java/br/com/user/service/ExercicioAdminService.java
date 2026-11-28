package br.com.user.service;

import br.com.user.model.Exercicio;
import br.com.user.model.Licao;
import br.com.user.model.enums.Difficulty;
import br.com.user.model.enums.ExerciseType;
import br.com.user.repo.ExercicioRepo;
import br.com.user.repo.JogoRepo;
import br.com.user.repo.LicaoRepo;
import br.com.user.web.dto.ExercicioAdminDTO;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

/**
 * Gerenciamento de exercícios (ADMIN) com a regra de integridade dos roteiros: um exercício usado por uma
 * cena EXERCISE não pode ser excluído, movido para outra lição nem ficar sem resposta configurada.
 * Exercícios de lições legadas (sem roteiro) seguem as regras de antes.
 */
@Service
public class ExercicioAdminService {

    private final ExercicioRepo repo;
    private final LicaoRepo licoes;
    private final JogoRepo jogos;
    private final RoteiroService roteiros;
    private final ExercicioService correcao;

    public ExercicioAdminService(ExercicioRepo repo, LicaoRepo licoes, JogoRepo jogos, RoteiroService roteiros, ExercicioService correcao) {
        this.repo = repo;
        this.licoes = licoes;
        this.jogos = jogos;
        this.roteiros = roteiros;
        this.correcao = correcao;
    }

    @Transactional(readOnly = true)
    public List<ExercicioAdminDTO> listar() {
        return repo.findAll().stream().map(ExercicioAdminService::paraAdmin).toList();
    }

    @Transactional
    public ExercicioAdminDTO criar(ExercicioAdminDTO dto) {
        Licao l = licoes.findById(dto.licaoId()).orElseThrow();
        var e = new Exercicio();
        e.setLicao(l);
        e.setTipo(dto.tipo() == null ? ExerciseType.MULTIPLE_CHOICE : dto.tipo());
        e.setDificuldade(dto.dificuldade() == null ? Difficulty.EASY : dto.dificuldade());
        e.setEnunciado(dto.enunciado());
        e.setDados(dto.dados());
        e.setRespostaEsperada(dto.respostaEsperada());
        e.setPontos(dto.pontos() == null ? 10 : dto.pontos());
        if (dto.jogoId() != null) e.setJogo(jogos.findById(dto.jogoId()).orElse(null));
        return paraAdmin(repo.save(e));
    }

    /** Mesma semântica de antes (dados e respostaEsperada são sempre substituídos), validada antes de alterar a entidade. */
    @Transactional
    public ExercicioAdminDTO atualizar(Long id, ExercicioAdminDTO dto) {
        var e = repo.findById(id).orElseThrow();
        Licao novaLicao = dto.licaoId() == null ? e.getLicao() : licoes.findById(dto.licaoId()).orElseThrow();
        ExerciseType novoTipo = dto.tipo() == null ? e.getTipo() : dto.tipo();

        Optional<String> cena = cenaQueUsa(e);
        if (cena.isPresent()) {
            if (!novaLicao.getId().equals(e.getLicao().getId())) {
                throw emUso(e, cena.get(), "movê-lo para outra lição");
            }
            Exercicio proposta = new Exercicio();
            proposta.setTipo(novoTipo);
            proposta.setDados(dto.dados());
            proposta.setRespostaEsperada(dto.respostaEsperada());
            if (!correcao.temGabarito(proposta)) {
                throw emUso(e, cena.get(), "deixá-lo sem resposta configurada (envie respostaEsperada ou o código em dados)");
            }
        }

        e.setLicao(novaLicao);
        e.setJogo(dto.jogoId() == null ? null : jogos.findById(dto.jogoId()).orElse(null));
        e.setTipo(novoTipo);
        if (dto.dificuldade() != null) e.setDificuldade(dto.dificuldade());
        if (dto.enunciado() != null) e.setEnunciado(dto.enunciado());
        e.setDados(dto.dados());
        e.setRespostaEsperada(dto.respostaEsperada());
        if (dto.pontos() != null) e.setPontos(dto.pontos());
        return paraAdmin(repo.save(e));
    }

    @Transactional
    public void excluir(Long id) {
        Optional<Exercicio> e = repo.findById(id);
        if (e.isEmpty()) return; // mantém o comportamento anterior (deleteById de id inexistente não falhava)
        Optional<String> cena = cenaQueUsa(e.get());
        if (cena.isPresent()) throw emUso(e.get(), cena.get(), "excluí-lo");
        repo.delete(e.get());
    }

    /**
     * Cena do roteiro da própria lição que usa o exercício. A validação de roteiro só aceita exercícios da mesma
     * lição, então outra lição só poderia referenciá-lo por escrita direta no banco (limitação documentada).
     */
    private Optional<String> cenaQueUsa(Exercicio e) {
        Licao l = e.getLicao();
        if (l == null) return Optional.empty();
        return Optional.ofNullable(roteiros.exerciciosReferenciados(l.getConteudo()).get(e.getId()));
    }

    private static ResponseStatusException emUso(Exercicio e, String cena, String acao) {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "O exercício " + e.getId() + " é usado na cena '" + cena + "' do roteiro da lição '" + e.getLicao().getTitulo()
                        + "'. Não é possível " + acao + "; altere o roteiro da lição primeiro.");
    }

    static ExercicioAdminDTO paraAdmin(Exercicio e) {
        return new ExercicioAdminDTO(e.getId(),
                e.getLicao() == null ? null : e.getLicao().getId(),
                e.getJogo() == null ? null : e.getJogo().getId(),
                e.getTipo(), e.getDificuldade(), e.getEnunciado(), e.getDados(), e.getRespostaEsperada(), e.getPontos());
    }
}
