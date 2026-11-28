import * as Phaser from "phaser";
import { criarConfig } from "./config.js";

// Ponto único de criação do jogo: o protótipo (main.js) usa agora, e um componente React poderá usar depois
// sem depender da página do protótipo.
export function criarJogo(elementoPai, opcoes = {}) {
  return new Phaser.Game(criarConfig({ parent: elementoPai, ...opcoes }));
}
