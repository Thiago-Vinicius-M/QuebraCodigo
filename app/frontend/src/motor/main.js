import { criarJogo } from "./criarJogo.js";
import { montarInterface } from "./ui/montarInterface.jsx";
import { EVENTOS, eventos } from "./eventos.js";
import { ligarTelaRetrato } from "./sistemas/telaRetrato.js";

// "?debug" na URL desenha os corpos de colisão do Arcade.
const debug = new URLSearchParams(window.location.search).has("debug");

const jogo = criarJogo(document.getElementById("jogo"), { debug });
ligarTelaRetrato(jogo); // celular em pé: jogo em cima, interface embaixo
montarInterface(document.getElementById("ui"), jogo);

// Tela de carregamento (motor/index.html): some quando a primeira cena da lição monta.
eventos.once(EVENTOS.licaoPronta, () => {
  const tela = document.getElementById("carregando");
  if (!tela) return;
  tela.classList.add("saindo");
  setTimeout(() => tela.remove(), 700);
});

if (import.meta.env.DEV) {
  window.__motor = jogo;
}
