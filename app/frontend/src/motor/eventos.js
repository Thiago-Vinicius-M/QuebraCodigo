import * as Phaser from "phaser";

// Canal entre o motor e quem o hospeda (página React, roteiro da lição). O motor só emite; quem ouve decide o que fazer.
export const eventos = new Phaser.Events.EventEmitter();

export const EVENTOS = {
  // { id, mensagem } — o personagem controlado interagiu com uma zona do mapa
  interacao: "interacao",
  // { id, mensagem } ao entrar numa zona, null ao sair
  zonaAtual: "zona-atual",
  // a cena da lição montou o primeiro quadro (esconde a tela de carregamento)
  licaoPronta: "licao-pronta",
};

// Conversa entre o diretor da lição (motor) e a interface React. O motor pede ("mostrar"), a interface responde
// quando o aluno age ("ok", "executar"). Os dados de cada evento estão descritos em licao/ponteUi.js.
export const UI = {
  titulo: "ui:titulo",
  tituloOk: "ui:titulo:ok",
  fala: "ui:fala",
  falaOk: "ui:fala:ok",
  falaFechar: "ui:fala:fechar",
  conceito: "ui:conceito",
  conceitoOk: "ui:conceito:ok",
  terminalAbrir: "ui:terminal:abrir",
  terminalExecutar: "ui:terminal:executar",
  terminalLinha: "ui:terminal:linha",
  terminalGerado: "ui:terminal:gerado",
  terminalBloco: "ui:terminal:bloco",
  terminalPeca: "ui:terminal:peca",
  terminalRecolher: "ui:terminal:recolher",
  terminalSaida: "ui:terminal:saida",
  terminalFechar: "ui:terminal:fechar",
  // { titulo, texto, opcoes: [{ rotulo, secundaria? }] } → escolhaOk com o índice escolhido
  escolha: "ui:escolha",
  escolhaOk: "ui:escolha:ok",
  // texto de um aviso no topo da tela (null esconde)
  aviso: "ui:aviso",
  fim: "ui:fim",
  reiniciar: "ui:reiniciar",
};
