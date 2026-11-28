// Escolhe o quadro de direção (baixo, cima, lado) pela velocidade. Para trocar entre vertical e horizontal, o outro
// eixo precisa dominar com folga: evita alternar quadros na diagonal. Usado pelo Byte e pelo protagonista.
const FOLGA_DIRECAO = 1.25;

export function escolherDirecao(atual, vx, vy) {
  const ax = Math.abs(vx), ay = Math.abs(vy);
  const vertical = atual !== "lado";
  if (vertical && ax > ay * FOLGA_DIRECAO) return "lado";
  if (!vertical && ay > ax * FOLGA_DIRECAO) return vy > 0 ? "baixo" : "cima";
  if (vertical) return vy > 0 ? "baixo" : vy < 0 ? "cima" : atual;
  return "lado";
}

export const SEM_DIRECAO = Object.freeze({ x: 0, y: 0 });
