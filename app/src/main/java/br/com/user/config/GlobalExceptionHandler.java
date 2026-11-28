package br.com.user.config;

import br.com.user.service.RoteiroInvalidoException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidation(MethodArgumentNotValidException e) {
        String msg = e.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return ResponseEntity.badRequest().body(Map.of("error", msg));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<?> handleDataAccess(DataAccessException e) {
        log.error("Erro de acesso a dados", e);
        // A mensagem do driver pode conter valores das colunas (ex.: e-mail em violação de unicidade).
        return ResponseEntity.status(500).body(Map.of("error", "Erro ao salvar no banco."));
    }

    @ExceptionHandler(RoteiroInvalidoException.class)
    public ResponseEntity<?> handleRoteiroInvalido(RoteiroInvalidoException e) {
        return ResponseEntity.badRequest().body(Map.of("error", "roteiro inválido", "erros", e.getErros()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<?> handleNotFound(NoSuchElementException e) {
        return ResponseEntity.status(404).body(Map.of("error", "recurso não encontrado"));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleResponseStatus(ResponseStatusException e) {
        String reason = e.getReason() != null ? e.getReason() : e.getStatusCode().toString();
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("error", reason));
    }

    /** Corpo ausente, JSON malformado ou valor incompatível com o tipo do campo. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<?> handleUnreadable(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest().body(Map.of("error", "corpo da requisição inválido"));
    }

    /** Parâmetro de rota ou de query com tipo inválido (ex.: id não numérico). */
    @ExceptionHandler(TypeMismatchException.class)
    public ResponseEntity<?> handleTypeMismatch(TypeMismatchException e) {
        return ResponseEntity.badRequest().body(Map.of("error", "parâmetro inválido"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleGeneric(Exception e) {
        // Exceções do Spring MVC já trazem o status correto (404, 405, 415...); sem isto viravam 500.
        if (e instanceof ErrorResponse er) {
            HttpStatusCode status = er.getStatusCode();
            HttpStatus conhecido = HttpStatus.resolve(status.value());
            String reason = conhecido != null ? conhecido.getReasonPhrase() : status.toString();
            return ResponseEntity.status(status).headers(er.getHeaders()).body(Map.of("error", reason));
        }
        // A mensagem fica só no log do servidor: pode conter dados internos, tokens ou valores do banco.
        log.error("Erro não tratado", e);
        return ResponseEntity.status(500).body(Map.of("error", "Erro interno do servidor."));
    }
}
