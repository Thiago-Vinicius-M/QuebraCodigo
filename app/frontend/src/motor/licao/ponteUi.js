import { UI, eventos } from "../eventos.js";

// Lado do motor da conversa com a interface React. Cada pedido devolve uma Promise que resolve quando o aluno
// responde. Dados enviados:
//   titulo   { ato, nome }
//   fala     { quem: "byte" | "lito" | "narracao" | outro, nome, texto, retrato?: { folha, quadro } }
//   conceito { titulo, texto }
//   escolha  { titulo, texto?, opcoes: [{ rotulo, secundaria? }] } → resolve com o índice escolhido
//   aviso    texto | null
//   terminal { titulo, pecas: [{ id, rotulo, parametro?: { tipo: "numero", min, max } | { tipo: "opcao", opcoes } }],
//              maxLinhas, programa?, dica?: { peca?, valor? }, mensagem? }
//            → resolve com o programa: [{ peca, valor }]
//   linha    índice da linha executando (null = nenhuma); saida { texto, tipo: "erro" | "ok" | "info" }
//   fim      { titulo, texto, conceitos: [{ titulo, texto }] }

function aguardar(evento) {
  return new Promise((resolve) => eventos.once(evento, resolve));
}

export const ponteUi = {
  titulo(dados) {
    eventos.emit(UI.titulo, dados);
    return aguardar(UI.tituloOk);
  },
  fala(dados) {
    eventos.emit(UI.fala, dados);
    return aguardar(UI.falaOk);
  },
  fecharFala() {
    eventos.emit(UI.falaFechar);
  },
  // Pergunta com botões: resolve com o índice da opção escolhida.
  escolha(dados) {
    eventos.emit(UI.escolha, dados);
    return aguardar(UI.escolhaOk);
  },
  // Aviso fixo no topo da tela (instrução do que fazer agora); null esconde.
  aviso(texto) {
    eventos.emit(UI.aviso, texto);
  },
  conceito(dados) {
    eventos.emit(UI.conceito, dados);
    return aguardar(UI.conceitoOk);
  },
  terminal(dados) {
    eventos.emit(UI.terminalAbrir, dados);
    return aguardar(UI.terminalExecutar);
  },
  // Código gerado (pen drive): o terminal passa a mostrar estas linhas, só leitura, acendendo pela linha().
  // Terminal só de leitura (modo "livre"): mostra programa/mensagem sem esperar EXECUTAR.
  painel(dados) {
    eventos.emit(UI.terminalAbrir, { maxLinhas: 1, ...dados, modo: "livre" });
  },
  // Nome de bloco clicado no mapa (vai para a linha do terminal que pede um bloco).
  blocoClicado(rotulo) {
    eventos.emit(UI.terminalBloco, rotulo);
  },
  gerado(linhas) {
    eventos.emit(UI.terminalGerado, linhas);
  },
  linha(indice) {
    eventos.emit(UI.terminalLinha, indice);
  },
  saida(texto, tipo = "info") {
    eventos.emit(UI.terminalSaida, { texto, tipo });
  },
  fecharTerminal() {
    eventos.emit(UI.terminalFechar);
  },
  fim(dados) {
    // Conclui a missão 1 da trilha da home (libera a lição 2). Sem sessão ou offline, só não registra.
    fetch("/api/missoes/1/concluir", { method: "POST", credentials: "same-origin" }).catch(() => {});
    eventos.emit(UI.fim, dados);
    return aguardar(UI.reiniciar);
  },
};
