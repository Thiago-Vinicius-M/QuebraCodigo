export function configurarCorpoRodas(corpo, parametros) {
  corpo.setDrag(parametros.atrito, parametros.atrito);
  // Limite no módulo da velocidade (não por eixo): andar na diagonal não fica mais rápido.
  corpo.setMaxSpeed(parametros.velocidadeMax);
  corpo.setCollideWorldBounds(true);
}

// Rodas não param nem arrancam na hora: a entrada vira aceleração, e sem entrada o atrito freia o corpo.
// O Arcade só aplica atrito no eixo sem aceleração, então soltar uma tecla freia só aquele eixo.
export function aplicarMovimentoRodas(corpo, direcao, parametros) {
  let { x, y } = direcao;
  const comprimento = Math.hypot(x, y);

  if (comprimento === 0) {
    corpo.setAcceleration(0, 0);
    return;
  }

  x = (x / comprimento) * parametros.aceleracao;
  y = (y / comprimento) * parametros.aceleracao;
  corpo.setAcceleration(x, y);
}
