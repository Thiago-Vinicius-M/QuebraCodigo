import { EVENTOS, eventos } from "../eventos.js";

// Folga em volta das zonas do Tiled: o corpo encosta no móvel antes de o centro entrar na faixa da frente.
const FOLGA = 8;

// Zonas de interação: detecta em qual delas o ponto do personagem controlado está e emite a interação quando o
// jogador aperta a tecla. `posicao()` devolve { x, y } do personagem ativo, que pode mudar ao alternar o controle.
// A cena só reage aos eventos (dica e mensagem na tela).
export function criarInteracoes(posicao, zonas, controles) {
  let atual = null;

  const zonaEm = (x, y) =>
    zonas.find((z) => x >= z.x - FOLGA && x <= z.x + z.largura + FOLGA && y >= z.y - FOLGA && y <= z.y + z.altura + FOLGA) ?? null;

  return {
    atualizar() {
      const { x, y } = posicao();
      const zona = zonaEm(x, y);
      if (zona !== atual) {
        atual = zona;
        eventos.emit(EVENTOS.zonaAtual, zona && { id: zona.id, mensagem: zona.mensagem });
      }
      if (atual && controles.interagiu()) {
        eventos.emit(EVENTOS.interacao, { id: atual.id, mensagem: atual.mensagem });
      }
    },
  };
}
