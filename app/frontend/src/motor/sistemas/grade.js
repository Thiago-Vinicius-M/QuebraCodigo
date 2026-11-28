// O cenário em blocos: converte posição ↔ bloco e diz quais blocos estão livres (sem parede nem objeto sólido).
// A ocupação de um objeto é a parte de baixo dele (a de cima pode ser atravessada "por trás", como no motor).

const FRACAO_OCUPADA = 0.75;

export function criarGrade(sala, tamanho = 32) {
  const colunas = sala.mapa.width;
  const linhas = sala.mapa.height;
  const livre = Array.from({ length: linhas }, () => new Array(colunas).fill(true));

  sala.paredes.forEachTile((tile) => {
    if (tile.index >= 0 && tile.collides) livre[tile.y][tile.x] = false;
  });
  for (const sprite of sala.objetos) {
    if (!sprite.getData("colide")) continue;
    const esquerda = sprite.x - sprite.displayOriginX;
    const base = sprite.y - sprite.displayOriginY + sprite.displayHeight;
    const topo = base - sprite.displayHeight * FRACAO_OCUPADA;
    for (let r = Math.floor(topo / tamanho); r <= Math.floor((base - 1) / tamanho); r++) {
      for (let c = Math.floor(esquerda / tamanho); c <= Math.floor((esquerda + sprite.displayWidth - 1) / tamanho); c++) {
        if (livre[r]?.[c] !== undefined) livre[r][c] = false;
      }
    }
  }

  return {
    tamanho,
    colunas,
    linhas,
    blocoDe: (x, y) => ({ c: Math.floor(x / tamanho), r: Math.floor(y / tamanho) }),
    centro: (c, r) => ({ x: c * tamanho + tamanho / 2, y: r * tamanho + tamanho / 2 }),
    livre: (c, r) => !!livre[r]?.[c],
    bloquear: (c, r) => { if (livre[r]?.[c] !== undefined) livre[r][c] = false; },
  };
}

// Vetor de um passo para cada direção de quadro (o lado depende do espelhamento).
export function passoDaDirecao(direcao, esquerda = false) {
  if (direcao === "cima") return { dc: 0, dr: -1 };
  if (direcao === "baixo") return { dc: 0, dr: 1 };
  return { dc: esquerda ? -1 : 1, dr: 0 };
}

// Nome de um bloco como numa planilha: coluna em letra (A, B... Z, AA...) e linha em número a partir de 1.
export function rotuloBloco(c, r) {
  let letras = "";
  for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) letras = String.fromCharCode(65 + ((n - 1) % 26)) + letras;
  return `${letras}${r + 1}`;
}

export function blocoDoRotulo(texto) {
  const m = /^([A-Z]+)(\d+)$/.exec(String(texto ?? "").trim().toUpperCase());
  if (!m) return null;
  let c = 0;
  for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { c: c - 1, r: Number(m[2]) - 1 };
}

// Campo de visão do Byte: blocos livres num cone à frente (largura cresce com a distância), até `alcance`.
export function campoDeVisao(grade, origem, frente, alcance = 6) {
  const blocos = [];
  const lat = { dc: -frente.dr, dr: frente.dc };
  for (let d = 1; d <= alcance; d++) {
    for (let l = -d; l <= d; l++) {
      const c = origem.c + frente.dc * d + lat.dc * l, r = origem.r + frente.dr * d + lat.dr * l;
      if (grade.livre(c, r)) blocos.push({ c, r });
    }
  }
  return blocos;
}
