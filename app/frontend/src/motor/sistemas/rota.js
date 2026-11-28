// Rota em blocos (4 direções) com A*. Curvas custam um pouco mais: rota limpa, com poucas viradas.
// É o "algoritmo secreto do pen drive" do ato 2.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CUSTO_CURVA = 0.6;

export function calcularRota(grade, inicio, fim) {
  const chave = (c, r, d) => `${c},${r},${d}`;
  const aberto = [{ f: 0, g: 0, c: inicio.c, r: inicio.r, d: -1, pai: null }];
  const melhor = new Map();
  while (aberto.length) {
    aberto.sort((a, b) => a.f - b.f);
    const atual = aberto.shift();
    if (atual.c === fim.c && atual.r === fim.r) {
      const caminho = [];
      for (let n = atual; n; n = n.pai) caminho.unshift({ c: n.c, r: n.r });
      return caminho;
    }
    DIRS.forEach(([dc, dr], d) => {
      const c = atual.c + dc, r = atual.r + dr;
      if (!grade.livre(c, r)) return;
      const g = atual.g + 1 + (atual.d >= 0 && atual.d !== d ? CUSTO_CURVA : 0);
      const k = chave(c, r, d);
      if (g >= (melhor.get(k) ?? Infinity)) return;
      melhor.set(k, g);
      aberto.push({ f: g + Math.abs(c - fim.c) + Math.abs(r - fim.r), g, c, r, d, pai: atual });
    });
  }
  return [];
}

// Bloco livre mais próximo de um ponto (destinos podem estar marcados em cima de um móvel).
export function blocoLivreMaisProximo(grade, x, y) {
  const alvo = grade.blocoDe(x, y);
  for (let raio = 0; raio < 6; raio++) {
    for (let dr = -raio; dr <= raio; dr++) {
      for (let dc = -raio; dc <= raio; dc++) {
        if (grade.livre(alvo.c + dc, alvo.r + dr)) return { c: alvo.c + dc, r: alvo.r + dr };
      }
    }
  }
  return alvo;
}

const NOME_DIRECAO = { "1,0": "leste", "-1,0": "oeste", "0,1": "sul", "0,-1": "norte" };

// Converte a rota em código: virar() em cada curva, um andar(1) por bloco e verificações de sensor.
// Cada linha leva a ação que a executa ({ virar } ou { para: bloco }).
export function codigoDaRota(caminho, frente) {
  const linhas = [];
  let d = frente;
  for (let i = 1; i < caminho.length; i++) {
    const a = caminho[i - 1], b = caminho[i];
    const nd = { dc: b.c - a.c, dr: b.r - a.r };
    if (nd.dc !== d.dc || nd.dr !== d.dr) {
      const giro = d.dc * nd.dr - d.dr * nd.dc;
      linhas.push({ texto: `robo.virar(${giro > 0 ? "direita" : giro < 0 ? "esquerda" : "tras"})`, virar: nd });
      d = nd;
    }
    linhas.push({ texto: `robo.andar(1)  // bloco ${b.c},${b.r} ${NOME_DIRECAO[`${nd.dc},${nd.dr}`]}`, para: b, indice: i });
    if (linhas.length % 7 === 3) linhas.push({ texto: "sensor.verificar(frente)", sensor: true });
  }
  return linhas;
}
