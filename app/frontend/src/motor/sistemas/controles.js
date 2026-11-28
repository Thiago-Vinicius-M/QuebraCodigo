import * as Phaser from "phaser";

// Teclado: setas ou WASD para mover, E ou Espaço para interagir.
// direcao() devolve x e y em -1, 0 ou 1; quem consome normaliza a diagonal.
export function criarControles(cena) {
  const teclado = cena.input.keyboard;
  const setas = teclado.createCursorKeys();
  const wasd = teclado.addKeys("W,A,S,D");
  const interagir = teclado.addKey("E");

  return {
    direcao() {
      const direita = setas.right.isDown || wasd.D.isDown;
      const esquerda = setas.left.isDown || wasd.A.isDown;
      const baixo = setas.down.isDown || wasd.S.isDown;
      const cima = setas.up.isDown || wasd.W.isDown;
      return {
        x: (direita ? 1 : 0) - (esquerda ? 1 : 0),
        y: (baixo ? 1 : 0) - (cima ? 1 : 0),
      };
    },
    // Verdadeiro só no quadro em que a tecla foi pressionada.
    interagiu() {
      return Phaser.Input.Keyboard.JustDown(interagir) || Phaser.Input.Keyboard.JustDown(setas.space);
    },
  };
}
