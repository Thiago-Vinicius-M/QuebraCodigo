// Gera o spritesheet do protagonista humano da lição: adolescente de moletom roxo, cabelo cacheado e fone ciano no
// pescoço, na mesma vista 3/4, contorno e paleta da oficina e do Byte.
// Rodar: node app/frontend/src/motor/assets/protagonista/fonte/gerar-protagonista.mjs
// (escreve só em assets/protagonista/spritesheet/).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COR, Tela } from "../../oficina/fonte/desenho.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const L = 32; // largura do quadro: um bloco do mapa
const A = 48; // altura do quadro: uma pessoa é mais alta que o Byte (o pé fica no fundo do quadro)

const PELE = { claro: "#d4925f", base: "#b47048", sombra: "#864c2e", bochecha: "#d86a6a" };
const CABELO = { brilho: "#6a4470", base: "#3c2446", sombra: "#22122a" };
const MOLETOM = { brilho: "#a27cf4", claro: "#8256e4", base: "#6038c4", sombra: "#40228c" };
const CALCA = { claro: "#3a5884", base: "#283e64", sombra: "#1a2844" };
const TENIS = { claro: "#f4f8ff", base: "#c6d2e6" };
const OLHO = "#160c20";
const BOCA = "#6a2630";

// Parâmetros por quadro: y = deslocamento do tronco e da cabeça (respiração e passo), passo = perna à frente
// (-1, 0, 1), bracos = pose, olhos e boca = expressão.
const ESTADOS = {
  parado: [
    { y: 0, passo: 0, bracos: "lado", olhos: "abertos", boca: "neutra" },
    { y: 0, passo: 0, bracos: "lado", olhos: "abertos", boca: "neutra" },
    { y: 1, passo: 0, bracos: "lado", olhos: "abertos", boca: "neutra" },
    { y: 0, passo: 0, bracos: "lado", olhos: "piscando", boca: "neutra" },
  ],
  andando: [
    { y: 0, passo: 0, bracos: "lado", olhos: "abertos", boca: "neutra" },
    { y: -1, passo: 1, bracos: "balanco", olhos: "abertos", boca: "neutra" },
    { y: 0, passo: 0, bracos: "lado", olhos: "abertos", boca: "neutra" },
    { y: -1, passo: -1, bracos: "balanco", olhos: "abertos", boca: "neutra" },
  ],
  // Digitando no terminal do ombro do Byte.
  interagindo: [
    { y: 0, passo: 0, bracos: "digitando0", olhos: "focados", boca: "neutra" },
    { y: 0, passo: 0, bracos: "digitando1", olhos: "focados", boca: "neutra" },
    { y: 0, passo: 0, bracos: "digitando0", olhos: "focados", boca: "sorriso" },
    { y: 0, passo: 0, bracos: "digitando1", olhos: "focados", boca: "sorriso" },
  ],
  // O susto do esbarrão (e de ver um pen drive em pleno século XXI).
  surpreso: [
    { y: 0, passo: 0, bracos: "lado", olhos: "surpresos", boca: "o" },
    { y: -2, passo: 0, bracos: "cima", olhos: "surpresos", boca: "o" },
    { y: -3, passo: 0, bracos: "cima", olhos: "surpresos", boca: "o" },
    { y: -1, passo: 0, bracos: "cima", olhos: "surpresos", boca: "o" },
  ],
};
const DIRECOES = ["baixo", "cima", "lado"];
const ORDEM_ESTADOS = ["parado", "andando", "interagindo", "surpreso"];

// Contorno automático de 1 px em volta de tudo o que foi desenhado, na cor de contorno da oficina.
function contornar(t) {
  const opaco = (x, y) => x >= 0 && y >= 0 && x < t.largura && y < t.altura && t.rgba[(y * t.largura + x) * 4 + 3] > 0;
  const borda = [];
  for (let y = 0; y < t.altura; y++) {
    for (let x = 0; x < t.largura; x++) {
      if (!opaco(x, y) && (opaco(x - 1, y) || opaco(x + 1, y) || opaco(x, y - 1) || opaco(x, y + 1))) borda.push([x, y]);
    }
  }
  for (const [x, y] of borda) t.px(x, y, COR.contorno);
}

function sombraChao(t, larg = 9) {
  for (let y = -2; y <= 2; y++) {
    for (let x = -larg; x <= larg; x++) {
      const d = (x * x) / (larg * larg) + (y * y) / 4;
      if (d <= 1) t.px(16 + x, 45 + y, COR.sombra, 0.45 * (1 - d * 0.5));
    }
  }
}

function pernasFrente(t, passo, costas) {
  const pes = [
    { x: 12, dy: passo === 1 ? 1 : passo === -1 ? -1 : 0 },
    { x: 17, dy: passo === -1 ? 1 : passo === 1 ? -1 : 0 },
  ];
  for (const { x, dy } of pes) {
    t.ret(x, 34, 3, 8 + dy, CALCA.base);
    t.linhaV(x, 34, 8 + dy, CALCA.claro);
    t.linhaH(x, 40 + dy, 3, CALCA.sombra);
    t.ret(x - 1, 41 + dy, 5, 3, TENIS.claro);
    t.linhaH(x - 1, 43 + dy, 5, costas ? TENIS.base : COR.cianoMedio);
  }
  t.ret(11, 33, 10, 2, CALCA.base);
}

function tronco(t, y, costas) {
  // Capuz amontoado atrás do pescoço.
  t.ret(10, 21 + y, 12, 3, MOLETOM.sombra);
  t.ret(9, 23 + y, 14, 11, MOLETOM.base);
  t.linhaV(10, 23 + y, 10, MOLETOM.claro);
  t.linhaV(21, 23 + y, 10, MOLETOM.sombra);
  t.linhaH(9, 33 + y, 14, MOLETOM.sombra);
  if (costas) {
    t.ret(11, 22 + y, 10, 6, MOLETOM.sombra);
    t.linhaH(12, 22 + y, 8, MOLETOM.claro);
    t.linhaH(12, 28 + y, 8, MOLETOM.base);
  } else {
    t.linhaH(12, 30 + y, 8, MOLETOM.sombra);
    t.linhaV(14, 24 + y, 4, COR.ciano);
    t.linhaV(17, 24 + y, 4, COR.ciano);
    t.px(14, 28 + y, COR.cianoBrilho);
    t.px(17, 28 + y, COR.cianoBrilho);
    // Estampa: um "{ }" pequeno no peito.
    t.px(12, 26 + y, MOLETOM.brilho); t.px(11, 27 + y, MOLETOM.brilho); t.px(12, 28 + y, MOLETOM.brilho);
    t.px(19, 26 + y, MOLETOM.brilho); t.px(20, 27 + y, MOLETOM.brilho); t.px(19, 28 + y, MOLETOM.brilho);
  }
}

function manga(t, x, y, altura) {
  t.ret(x, y, 3, altura, MOLETOM.base);
  t.linhaV(x, y, altura, MOLETOM.claro);
  t.linhaH(x, y + altura - 1, 3, MOLETOM.sombra);
}

function mao(t, x, y) {
  t.ret(x, y, 3, 2, PELE.base);
  t.px(x, y, PELE.claro);
}

function bracosFrente(t, y, pose, passo, costas) {
  if (pose === "cima") {
    for (const x of [6, 23]) {
      manga(t, x, 15 + y, 9);
      mao(t, x, 13 + y);
    }
    return;
  }
  if (pose.startsWith("digitando")) {
    if (costas) {
      manga(t, 8, 24 + y, 6);
      manga(t, 21, 24 + y, 6);
      return;
    }
    const d = pose === "digitando1" ? 1 : 0;
    manga(t, 8, 24 + y, 6);
    manga(t, 21, 24 + y, 6);
    mao(t, 10, 29 + y + d);
    mao(t, 19, 30 + y - d);
    return;
  }
  const balanco = pose === "balanco" ? passo : 0;
  manga(t, 7, 24 + y, 8 - balanco);
  mao(t, 7, 32 + y - balanco);
  manga(t, 22, 24 + y, 8 + balanco);
  mao(t, 22, 32 + y + balanco);
}

function olhosFrente(t, y, tipo) {
  for (const x of [12, 18]) {
    if (tipo === "piscando") {
      t.linhaH(x, 17 + y, 2, PELE.sombra);
    } else if (tipo === "surpresos") {
      t.ret(x, 14 + y, 2, 3, OLHO);
      t.px(x, 14 + y, "#ffffff");
      t.linhaH(x, 12 + y, 2, CABELO.base);
    } else if (tipo === "focados") {
      t.ret(x, 16 + y, 2, 2, OLHO);
      t.px(x + 1, 16 + y, "#ffffff");
      t.linhaH(x, 14 + y, 2, CABELO.sombra);
    } else {
      t.ret(x, 15 + y, 2, 3, OLHO);
      t.px(x, 15 + y, "#ffffff");
    }
  }
}

function boca(t, x, y, tipo) {
  if (tipo === "o") t.ret(x, y, 2, 2, BOCA);
  else if (tipo === "sorriso") {
    t.px(x - 1, y, BOCA);
    t.linhaH(x, y + 1, 2, BOCA);
    t.px(x + 2, y, BOCA);
  } else t.linhaH(x, y, 2, BOCA);
}

function cabecaFrente(t, y, p) {
  // Rosto
  t.ret(10, 11 + y, 12, 11, PELE.base);
  t.linhaV(10, 12 + y, 8, PELE.claro);
  t.linhaH(11, 21 + y, 10, PELE.sombra);
  t.px(9, 16 + y, PELE.sombra);
  t.px(22, 16 + y, PELE.sombra);
  t.px(11, 19 + y, PELE.bochecha, 0.6);
  t.px(20, 19 + y, PELE.bochecha, 0.6);
  olhosFrente(t, y, p.olhos);
  boca(t, 15, 19 + y, p.boca);
  // Cabelo cacheado: volume em cima e dos lados, franja em ondas.
  t.ret(10, 2 + y, 12, 2, CABELO.base);
  t.ret(8, 4 + y, 16, 8, CABELO.base);
  t.ret(7, 6 + y, 18, 4, CABELO.base);
  t.ret(8, 11 + y, 3, 6, CABELO.base);
  t.ret(21, 11 + y, 3, 6, CABELO.base);
  for (const x of [11, 12, 15, 16, 19, 20]) t.px(x, 12 + y, CABELO.base);
  for (const [x, yy] of [[11, 4], [15, 3], [19, 5], [9, 7], [22, 8], [13, 7], [17, 8]]) t.px(x, yy + y, CABELO.brilho);
  for (const [x, yy] of [[12, 9], [16, 10], [20, 10], [10, 10], [14, 5], [18, 4], [8, 14], [23, 14]]) t.px(x, yy + y, CABELO.sombra);
  // Fone no pescoço
  t.linhaH(11, 22 + y, 10, COR.cianoMedio);
  t.ret(9, 21 + y, 2, 2, COR.ciano);
  t.ret(21, 21 + y, 2, 2, COR.ciano);
}

function cabecaCostas(t, y) {
  t.ret(12, 18 + y, 8, 4, PELE.sombra);
  t.ret(10, 2 + y, 12, 2, CABELO.base);
  t.ret(8, 4 + y, 16, 14, CABELO.base);
  t.ret(7, 6 + y, 18, 8, CABELO.base);
  for (const [x, yy] of [[11, 4], [15, 3], [19, 5], [9, 9], [22, 10], [13, 8], [17, 12], [11, 14], [20, 15]]) t.px(x, yy + y, CABELO.brilho);
  for (const [x, yy] of [[12, 10], [16, 6], [20, 12], [10, 16], [14, 15], [18, 16], [22, 6]]) t.px(x, yy + y, CABELO.sombra);
  t.ret(9, 21 + y, 2, 2, COR.ciano);
  t.ret(21, 21 + y, 2, 2, COR.ciano);
  t.linhaH(11, 20 + y, 10, COR.cianoMedio);
}

function quadroFrente(t, p, costas) {
  pernasFrente(t, p.passo, costas);
  tronco(t, p.y, costas);
  bracosFrente(t, p.y, p.bracos, p.passo, costas);
  if (costas) cabecaCostas(t, p.y);
  else cabecaFrente(t, p.y, p);
}

// Perfil olhando para a direita.
function quadroLado(t, p) {
  const y = p.y;
  // Pernas: a de trás mais escura, passo abre as duas no eixo x.
  const pernas = [
    { x: 14 - 2 * p.passo, cor: CALCA.sombra, sola: TENIS.base },
    { x: 16 + 2 * p.passo, cor: CALCA.base, sola: COR.cianoMedio },
  ];
  for (const { x, cor, sola } of pernas) {
    t.ret(x, 34, 3, 8, cor);
    t.ret(x - 1, 41, 6, 3, TENIS.claro);
    t.linhaH(x - 1, 43, 6, sola);
  }
  t.ret(12, 33, 8, 2, CALCA.base);

  // Tronco e capuz nas costas
  t.ret(10, 21 + y, 5, 6, MOLETOM.sombra);
  t.ret(11, 23 + y, 10, 11, MOLETOM.base);
  t.linhaV(11, 24 + y, 9, MOLETOM.claro);
  t.linhaV(20, 23 + y, 10, MOLETOM.sombra);
  t.linhaH(11, 33 + y, 10, MOLETOM.sombra);
  t.linhaV(19, 24 + y, 4, COR.ciano);

  // Cabeça
  t.ret(13, 11 + y, 9, 11, PELE.base);
  t.linhaH(14, 21 + y, 8, PELE.sombra);
  t.px(22, 16 + y, PELE.base);
  t.px(22, 17 + y, PELE.sombra);
  t.px(15, 16 + y, PELE.sombra);
  t.px(16, 17 + y, PELE.sombra);
  if (p.olhos === "piscando") t.linhaH(19, 17 + y, 2, PELE.sombra);
  else if (p.olhos === "surpresos") {
    t.ret(19, 14 + y, 2, 3, OLHO);
    t.px(20, 14 + y, "#ffffff");
  } else if (p.olhos === "focados") {
    t.ret(19, 16 + y, 2, 2, OLHO);
    t.px(20, 16 + y, "#ffffff");
  } else {
    t.ret(19, 15 + y, 2, 3, OLHO);
    t.px(20, 15 + y, "#ffffff");
  }
  t.px(21, 19 + y, PELE.bochecha, 0.6);
  if (p.boca === "o") t.ret(20, 19 + y, 1, 2, BOCA);
  else t.px(20, 19 + y, BOCA);
  t.ret(10, 2 + y, 11, 2, CABELO.base);
  t.ret(8, 4 + y, 15, 7, CABELO.base);
  t.ret(8, 11 + y, 7, 7, CABELO.base);
  t.ret(7, 6 + y, 3, 9, CABELO.base);
  for (const x of [17, 18, 20, 21]) t.px(x, 11 + y, CABELO.base);
  for (const [x, yy] of [[11, 4], [16, 3], [20, 5], [9, 8], [12, 12], [10, 15]]) t.px(x, yy + y, CABELO.brilho);
  for (const [x, yy] of [[13, 9], [18, 8], [9, 12], [12, 16], [15, 6]]) t.px(x, yy + y, CABELO.sombra);
  // Concha do fone
  t.ret(14, 20 + y, 3, 2, COR.ciano);
  t.px(14, 20 + y, COR.cianoBrilho);

  // Braço do lado da câmera
  if (p.bracos === "cima") {
    manga(t, 15, 15 + y, 9);
    mao(t, 15, 13 + y);
  } else if (p.bracos.startsWith("digitando")) {
    const d = p.bracos === "digitando1" ? 1 : 0;
    t.ret(15, 25 + y, 6, 3, MOLETOM.base);
    t.linhaH(15, 25 + y, 6, MOLETOM.claro);
    mao(t, 21, 25 + y + d);
  } else {
    const b = p.bracos === "balanco" ? p.passo * 2 : 0;
    manga(t, 14 + b, 24 + y, 8);
    mao(t, 14 + b, 32 + y);
  }
}

const colunas = 4 * ORDEM_ESTADOS.length;
const folha = new Tela(L * colunas, A * DIRECOES.length);
const linhasInfo = [];
DIRECOES.forEach((direcao, linha) => {
  ORDEM_ESTADOS.forEach((estado, e) => {
    ESTADOS[estado].forEach((p, i) => {
      const figura = new Tela(L, A);
      if (direcao === "lado") quadroLado(figura, p);
      else quadroFrente(figura, p, direcao === "cima");
      contornar(figura);
      const quadro = new Tela(L, A);
      sombraChao(quadro, estado === "surpreso" && i > 0 ? 7 : 9);
      quadro.colar(figura, 0, 0);
      folha.colar(quadro, (e * 4 + i) * L, linha * A);
    });
    const inicio = linha * colunas + e * 4;
    linhasInfo.push(`${String(inicio).padStart(3)}-${String(inicio + 3).padEnd(3)} ${direcao.padEnd(6)} ${estado}`);
  });
});

const saida = join(RAIZ, "spritesheet");
mkdirSync(saida, { recursive: true });
writeFileSync(join(saida, "protagonista_spritesheet.png"), folha.png());
writeFileSync(
  join(saida, "protagonista_spritesheet_info.txt"),
  [
    "Spritesheet do protagonista (Quebra-Código)",
    "",
    `Quadro       : ${L} x ${A} px (os pés ficam na linha 44; o corpo de colisão é só a área dos pés)`,
    "Margem       : 0 px",
    "Espaçamento  : 0 px",
    `Grade        : ${colunas} colunas x ${DIRECOES.length} linhas`,
    `Carregar com : this.load.spritesheet(chave, url, { frameWidth: ${L}, frameHeight: ${A} })`,
    "Esquerda     : quadros de \"lado\" com flipX",
    "",
    `Quadros (índice = linha * ${colunas} + coluna):`,
    ...linhasInfo,
    "",
  ].join("\n"),
);
console.log(`protagonista_spritesheet.png ${folha.largura}x${folha.altura}`);
