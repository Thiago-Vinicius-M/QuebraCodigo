// Gera o spritesheet do Byte: robô com cabeça-tela, braços articulados, rodas e o terminal de emergência no ombro
// direito, na mesma vista 3/4 e paleta da oficina.
// Rodar: node app/frontend/src/motor/assets/byte/fonte/gerar-byte.mjs (escreve só em assets/byte/spritesheet/).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COR, Tela } from "../../oficina/fonte/desenho.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const Q = 32; // quadro 32x32: mesma área do corpo de colisão do motor (círculo de raio 11 no centro)

const CORPO = {
  brilho: "#ffffff",
  claro: "#eaf4ff",
  base: "#bcd0e6",
  medio: "#8ea8c6",
  escuro: "#5e7898",
  junta: "#34445e",
  pneu: "#141a28",
  pneuClaro: "#2a3650",
  telaBorda: "#1a2a46",
  tela: "#060e20",
  faisca: "#ffe27a",
  alerta: "#ff5a6a",
};

// Cada estado tem 4 quadros. Parâmetros: salto do corpo, inclinação da cabeça, olhos, boca, brilho da antena,
// fase das rodas, pose dos braços e efeitos de defeito (faíscas e falha na tela).
const ESTADOS = {
  parado: [
    { salto: 0, olhos: "abertos", boca: "sorriso", antena: 0.3, bracos: "baixo" },
    { salto: 0, olhos: "abertos", boca: "sorriso", antena: 0.6, bracos: "baixo" },
    { salto: 0, olhos: "abertos", boca: "sorriso", antena: 1, bracos: "baixo" },
    { salto: 0, olhos: "piscando", boca: "sorriso", antena: 0.3, bracos: "baixo" },
  ],
  rodando: [
    { salto: 0, olhos: "abertos", boca: "sorriso", antena: 0.7, fase: 0, bracos: "balanco0" },
    { salto: 1, olhos: "abertos", boca: "sorriso", antena: 0.7, fase: 1, bracos: "balanco1" },
    { salto: 0, olhos: "abertos", boca: "sorriso", antena: 0.7, fase: 2, bracos: "balanco0" },
    { salto: 1, olhos: "abertos", boca: "sorriso", antena: 0.7, fase: 3, bracos: "balanco1" },
  ],
  interagindo: [
    { salto: 0, olhos: "felizes", boca: "aberta", antena: 1, bracos: "acenando0" },
    { salto: -1, olhos: "felizes", boca: "aberta", antena: 1, bracos: "acenando1" },
    { salto: -2, olhos: "felizes", boca: "aberta", antena: 1, bracos: "acenando0" },
    { salto: -1, olhos: "felizes", boca: "aberta", antena: 0.7, bracos: "acenando1" },
  ],
  // robo.andar() sem distância: olhos desencontrados, cabeça inclinada, um braço coçando a cabeça.
  confuso: [
    { salto: 0, inclina: 0, olhos: "confusos", boca: "torta", antena: 0.5, bracos: "cocando0" },
    { salto: 0, inclina: 1, olhos: "confusos", boca: "torta", antena: 0.8, bracos: "cocando1" },
    { salto: 0, inclina: 1, olhos: "confusos", boca: "torta", antena: 0.5, bracos: "cocando0" },
    { salto: 0, inclina: 0, olhos: "confusos2", boca: "torta", antena: 0.8, bracos: "cocando1" },
  ],
  // Peça entre o processador e as rodas quebrada: cabo solto soltando faíscas, tela falhando, braço caído.
  danificado: [
    { salto: 0, inclina: -1, olhos: "falha0", boca: "triste", antena: 0.15, bracos: "caido", faisca: 0 },
    { salto: 0, inclina: -1, olhos: "falha1", boca: "triste", antena: 1, bracos: "caido", faisca: 1 },
    { salto: 0, inclina: -1, olhos: "falha0", boca: "triste", antena: 0.15, bracos: "caido", faisca: 2 },
    { salto: 0, inclina: -1, olhos: "falha2", boca: "triste", antena: 0.4, bracos: "caido", faisca: 3 },
  ],
};
const DIRECOES = ["baixo", "cima", "lado"]; // "lado" olha para a direita; a esquerda é o mesmo quadro espelhado
const ORDEM_ESTADOS = ["parado", "rodando", "interagindo", "confuso", "danificado"];

function sombraChao(t) {
  for (let y = -3; y <= 3; y++) {
    for (let x = -11; x <= 11; x++) {
      const d = (x * x) / 121 + (y * y) / 9;
      if (d <= 1) t.px(17 + x, 28 + y, COR.sombra, 0.45 * (1 - d * 0.5));
    }
  }
}

function antena(t, x, topo, brilho) {
  t.linhaV(x, topo + 3, 2, CORPO.escuro);
  t.halo(x, topo + 1, 6, COR.ciano, 0.45 * brilho);
  t.disco(x, topo + 1, 1, COR.contorno);
  t.px(x, topo + 1, brilho > 0.5 ? COR.cianoBrilho : brilho > 0.2 ? COR.ciano : COR.cianoEscuro);
}

// Cabeça-tela: casco claro com tampo, borda de luz ciano à esquerda (luz da oficina) e vidro escuro com reflexo.
function cabeca(t, x, y, l, a) {
  t.retArredondado(x, y, l, a, COR.contorno);
  t.ret(x + 1, y + 1, l - 2, 3, CORPO.claro);
  t.linhaH(x + 2, y + 1, l - 4, CORPO.brilho, 0.8);
  t.ret(x + 1, y + 4, l - 2, a - 5, CORPO.base);
  t.linhaH(x + 1, y + 4, l - 2, CORPO.medio, 0.7);
  t.linhaV(x + l - 2, y + 4, a - 5, CORPO.medio);
  t.linhaH(x + 1, y + a - 2, l - 2, CORPO.escuro);
  t.linhaV(x + 1, y + 2, a - 4, COR.ciano, 0.25);
}

function vidro(t, x, y, l, a) {
  t.ret(x, y, l, a, CORPO.telaBorda);
  t.ret(x + 1, y + 1, l - 2, a - 2, CORPO.tela);
  t.haloRet(x + 1, y + 1, l - 2, a - 2, 2, COR.ciano, 0.1);
}

function reflexo(t, x, y) {
  t.px(x, y, CORPO.brilho, 0.35);
  t.px(x + 1, y, CORPO.brilho, 0.2);
  t.px(x, y + 1, CORPO.brilho, 0.2);
}

// Olhos e boca desenhados dentro do vidro; x0 é o olho esquerdo, x1 o direito (null no perfil).
function rosto(t, x0, x1, y, p) {
  const olho = (x, tipo) => {
    if (x === null) return;
    switch (tipo) {
      case "abertos":
        t.ret(x, y, 2, 3, COR.ciano);
        t.px(x, y, COR.cianoBrilho);
        break;
      case "piscando":
        t.ret(x, y + 2, 2, 1, COR.cianoMedio);
        break;
      case "felizes":
        t.px(x - 1, y + 2, COR.ciano);
        t.ret(x, y + 1, 2, 1, COR.cianoBrilho);
        t.px(x + 2, y + 2, COR.ciano);
        break;
      case "grande":
        t.ret(x - 1, y - 1, 3, 4, COR.ciano);
        t.px(x - 1, y - 1, COR.cianoBrilho);
        t.px(x + 1, y + 2, COR.cianoMedio);
        break;
      case "apertado":
        t.ret(x, y + 1, 2, 1, COR.ciano);
        break;
      case "x":
        t.px(x - 1, y, COR.ciano); t.px(x + 1, y, COR.ciano);
        t.px(x, y + 1, COR.cianoBrilho);
        t.px(x - 1, y + 2, COR.ciano); t.px(x + 1, y + 2, COR.ciano);
        break;
      case "torto":
        t.ret(x, y + 1, 2, 2, COR.cianoMedio);
        t.px(x + 1, y + 1, COR.ciano);
        break;
    }
  };
  const par = {
    abertos: ["abertos", "abertos"],
    piscando: ["piscando", "piscando"],
    felizes: ["felizes", "felizes"],
    confusos: ["grande", "apertado"],
    confusos2: ["apertado", "grande"],
    falha0: ["x", "torto"],
    falha1: ["torto", "x"],
    falha2: ["piscando", "x"],
  }[p.olhos];
  olho(x0, par[0]);
  olho(x1, par[1]);

  const bocaX = x1 === null ? x0 - 1 : Math.round((x0 + x1) / 2);
  const by = y + 4;
  switch (p.boca) {
    case "sorriso":
      t.px(bocaX - 1, by - 1, COR.cianoMedio);
      t.ret(bocaX, by, 2, 1, COR.cianoMedio);
      if (x1 !== null) t.px(bocaX + 2, by - 1, COR.cianoMedio);
      break;
    case "aberta":
      t.ret(bocaX, by - 1, 2, 2, COR.ciano);
      break;
    case "torta":
      t.px(bocaX - 1, by, COR.cianoMedio);
      t.px(bocaX, by - 1, COR.cianoMedio);
      t.px(bocaX + 1, by, COR.cianoMedio);
      if (x1 !== null) t.px(bocaX + 2, by - 1, COR.cianoMedio);
      break;
    case "triste":
      t.px(bocaX - 1, by, COR.cianoEscuro);
      t.ret(bocaX, by - 1, 2, 1, COR.cianoEscuro);
      if (x1 !== null) t.px(bocaX + 2, by, COR.cianoEscuro);
      break;
  }
}

// Falha de vídeo na tela danificada: linha de varredura deslocada.
function falhaTela(t, x, y, l, i) {
  const linha = [1, 3, 2, 4][i];
  t.linhaH(x + 1 + (i % 2), y + linha, l - 3, i === 1 ? CORPO.alerta : COR.ciano, 0.45);
}

function tronco(t, x, y, l, a, costas) {
  t.retArredondado(x, y, l, a, COR.contorno);
  t.ret(x + 1, y + 1, l - 2, 2, CORPO.claro);
  t.ret(x + 1, y + 3, l - 2, a - 4, CORPO.base);
  t.linhaV(x + l - 2, y + 3, a - 4, CORPO.medio);
  t.ret(x + 1, y + a - 3, l - 2, 2, COR.azulVivo);
  t.linhaH(x + 1, y + a - 3, l - 2, COR.azulVivoClaro);
  if (costas) {
    for (const vy of [y + 3, y + 5]) t.linhaH(x + 3, vy, l - 6, CORPO.escuro);
  } else {
    // Núcleo de energia no peito.
    const cx = x + Math.floor(l / 2);
    t.halo(cx, y + 4, 4, COR.ciano, 0.35);
    t.ret(cx - 1, y + 3, 2, 2, COR.contorno);
    t.px(cx - 1, y + 3, COR.cianoBrilho);
    t.px(cx, y + 4, COR.ciano);
  }
}

// Terminal de emergência dobrado no ombro direito do Byte: placa escura com um LED ciano.
function terminalOmbro(t, x, y, ligado) {
  t.retArredondado(x, y, 5, 4, COR.contorno);
  t.ret(x + 1, y + 1, 3, 2, CORPO.telaBorda);
  t.px(x + 1, y + 1, ligado ? COR.ciano : COR.cianoEscuro);
  t.px(x + 2, y + 1, COR.cianoEscuro);
  if (ligado) t.halo(x + 1, y + 1, 3, COR.ciano, 0.3);
}

function braco(t, ombroX, ombroY, maoX, maoY) {
  const meioX = Math.round((ombroX + maoX) / 2) + (maoX < ombroX ? -1 : maoX > ombroX ? 1 : 0);
  const meioY = Math.round((ombroY + maoY) / 2);
  t.traco(ombroX, ombroY, meioX, meioY, 1, COR.contorno);
  t.traco(meioX, meioY, maoX, maoY, 1, COR.contorno);
  t.linha(ombroX, ombroY, meioX, meioY, CORPO.medio);
  t.linha(meioX, meioY, maoX, maoY, CORPO.base);
  t.px(meioX, meioY, CORPO.junta);
  t.disco(maoX, maoY, 1, COR.contorno);
  t.px(maoX, maoY, CORPO.claro);
  t.disco(ombroX, ombroY, 1, CORPO.junta);
  t.px(ombroX, ombroY - 1, CORPO.medio);
}

// Posição das mãos (relativa aos ombros) para cada pose; e = esquerda da tela, d = direita.
function maos(pose, ombroE, ombroD) {
  const [ex, ey] = ombroE, [dx, dy] = ombroD;
  switch (pose) {
    case "balanco0": return [[ex - 2, ey + 6], [dx + 3, ey + 4]];
    case "balanco1": return [[ex - 3, ey + 4], [dx + 2, dy + 6]];
    case "acenando0": return [[ex - 2, ey + 5], [dx + 3, dy - 6]];
    case "acenando1": return [[ex - 2, ey + 5], [dx + 5, dy - 5]];
    case "cocando0": return [[ex - 2, ey + 6], [dx, dy - 8]];
    case "cocando1": return [[ex - 2, ey + 6], [dx - 1, dy - 9]];
    case "caido": return [[ex - 1, ey + 8], [dx + 2, dy + 6]];
    default: return [[ex - 2, ey + 6], [dx + 2, dy + 6]];
  }
}

function rodaFrente(t, x, fase) {
  t.retArredondado(x, 18, 6, 10, COR.contorno);
  t.ret(x + 1, 19, 4, 8, CORPO.pneu);
  for (let y = 19; y < 27; y++) if ((y + fase) % 3 === 0) t.linhaH(x + 1, y, 4, CORPO.pneuClaro);
  t.linhaV(x + 1, 19, 8, CORPO.pneuClaro, 0.6);
}

// Cabo partido entre o processador e as rodas, com faíscas em posições diferentes por quadro.
function caboSolto(t, x, y, faisca) {
  t.linha(x, y, x + 2, y + 3, COR.contorno);
  t.linha(x + 1, y, x + 3, y + 3, CORPO.alerta);
  const pontos = [
    [[4, 2], [5, 0], [3, 5]],
    [[5, 4], [6, 2], [2, 6], [7, 5]],
    [[4, 6], [6, 3]],
    [[3, 1], [6, 6], [5, 2]],
  ][faisca];
  t.halo(x + 3, y + 3, 4, CORPO.faisca, faisca === 1 ? 0.55 : 0.3);
  for (const [px, py] of pontos) t.px(x + px, y + py, faisca === 1 ? CORPO.brilho : CORPO.faisca);
  t.px(x + 3, y + 3, CORPO.brilho);
}

function quadroFrente(t, p, costas, efeitoQuadro) {
  sombraChao(t);
  const fase = costas ? 3 - (p.fase ?? 0) : p.fase ?? 0;
  rodaFrente(t, 5, fase);
  rodaFrente(t, 21, fase);

  const y = p.salto;
  const inc = p.inclina ?? 0;
  tronco(t, 9, 17 + y, 14, 9, costas);

  // Ombros nas laterais do tronco. O ombro direito do Byte fica à esquerda da tela quando ele olha para a câmera.
  const ombroE = [8, 19 + y];
  const ombroD = [24, 19 + y];
  const [maoE, maoD] = maos(p.bracos, ombroE, ombroD);
  const bracoCima = p.bracos.startsWith("acenando") || p.bracos.startsWith("cocando");

  if (p.faisca !== undefined) caboSolto(t, costas ? 9 : 19, 24 + y, p.faisca);

  braco(t, ...ombroE, ...maoE);
  if (!bracoCima) braco(t, ...ombroD, ...maoD);

  const cx = 6 + inc;
  const cy = 4 + y;
  cabeca(t, cx, cy, 21, 13);
  if (costas) {
    for (const vy of [cy + 6, cy + 8, cy + 10]) t.linhaH(cx + 5, vy, 11, CORPO.escuro);
    t.px(cx + 10, cy + 4, COR.ciano);
    t.halo(cx + 10, cy + 4, 3, COR.ciano, 0.3);
  } else {
    vidro(t, cx + 2, cy + 4, 17, 8);
    rosto(t, cx + 6, cx + 12, cy + 6, p);
    if (p.faisca !== undefined) falhaTela(t, cx + 2, cy + 4, 17, efeitoQuadro);
    reflexo(t, cx + 3, cy + 5);
  }
  antena(t, cx + 10, cy - 4, p.antena);

  // De frente o terminal fica no ombro à esquerda da tela; de costas, à direita.
  terminalOmbro(t, costas ? 21 : 6, 15 + y, p.olhos !== "piscando");
  if (bracoCima) braco(t, ...ombroD, ...maoD);
}

function quadroLado(t, p, efeitoQuadro) {
  sombraChao(t);
  const y = p.salto;
  const inc = p.inclina ?? 0;

  // Roda de trás (escura) e tronco.
  t.disco(14, 24, 4, COR.contorno);
  t.disco(14, 24, 3, CORPO.pneu);
  tronco(t, 10, 17 + y, 13, 9, false);
  if (p.faisca !== undefined) caboSolto(t, 8, 23 + y, p.faisca);

  // Roda da frente com raio girando.
  t.disco(18, 24, 4, COR.contorno);
  t.disco(18, 24, 3, CORPO.pneu);
  t.anel(18, 24, 2, CORPO.pneuClaro);
  const a = ((p.fase ?? 0) * Math.PI) / 2;
  t.px(18 + Math.round(Math.cos(a) * 2), 24 + Math.round(Math.sin(a) * 2), CORPO.claro);
  t.px(18, 24, COR.ciano);

  const cx = 8 + inc;
  const cy = 4 + y;
  cabeca(t, cx, cy, 17, 13);
  vidro(t, cx + 9, cy + 4, 7, 8);
  rosto(t, cx + 12, null, cy + 6, p);
  if (p.faisca !== undefined) falhaTela(t, cx + 9, cy + 4, 6, efeitoQuadro);
  reflexo(t, cx + 10, cy + 5);
  t.linhaV(cx + 4, cy + 5, 6, CORPO.medio);
  antena(t, cx + 7, cy - 4, p.antena);

  // Ombro e braço do lado mais próximo da câmera (o direito do Byte), com o terminal em cima.
  const ombro = [14, 19 + y];
  const [, mao] = maos(p.bracos, ombro, ombro);
  const maoLado = p.bracos.startsWith("acenando") || p.bracos.startsWith("cocando") ? [mao[0] - 1, mao[1]] : [ombro[0] + (p.bracos === "balanco1" ? 3 : 1), ombro[1] + 6];
  terminalOmbro(t, 11, 15 + y, p.olhos !== "piscando");
  braco(t, ...ombro, ...maoLado);
}

const folha = new Tela(Q * 4 * ORDEM_ESTADOS.length, Q * DIRECOES.length);
const linhasInfo = [];
const colunas = 4 * ORDEM_ESTADOS.length;
DIRECOES.forEach((direcao, linha) => {
  ORDEM_ESTADOS.forEach((estado, e) => {
    ESTADOS[estado].forEach((p, i) => {
      const quadro = new Tela(Q, Q);
      if (direcao === "lado") quadroLado(quadro, p, i);
      else quadroFrente(quadro, p, direcao === "cima", i);
      folha.colar(quadro, (e * 4 + i) * Q, linha * Q);
    });
    const inicio = linha * colunas + e * 4;
    linhasInfo.push(`${String(inicio).padStart(3)}-${String(inicio + 3).padEnd(3)} ${direcao.padEnd(6)} ${estado}`);
  });
});

const saida = join(RAIZ, "spritesheet");
mkdirSync(saida, { recursive: true });
writeFileSync(join(saida, "byte_spritesheet.png"), folha.png());
writeFileSync(
  join(saida, "byte_spritesheet_info.txt"),
  [
    "Spritesheet do Byte (Quebra-Código)",
    "",
    `Quadro       : ${Q} x ${Q} px`,
    "Margem       : 0 px",
    "Espaçamento  : 0 px",
    `Grade        : ${colunas} colunas x ${DIRECOES.length} linhas`,
    "Carregar com : this.load.spritesheet(chave, url, { frameWidth: 32, frameHeight: 32 })",
    "Esquerda     : quadros de \"lado\" com flipX",
    "",
    `Quadros (índice = linha * ${colunas} + coluna):`,
    ...linhasInfo,
    "",
  ].join("\n"),
);
console.log(`byte_spritesheet.png ${folha.largura}x${folha.altura}`);
