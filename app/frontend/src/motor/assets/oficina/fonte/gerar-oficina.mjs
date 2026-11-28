// Gera o pacote de assets da oficina a partir de código: PNGs individuais, tilesheet, spritesheet (XML Starling)
// e tilesets do Tiled (.tsx). Rodar a partir de qualquer pasta: node app/frontend/src/motor/assets/oficina/fonte/gerar-oficina.mjs
// Escreve apenas dentro de assets/oficina/ (png/, tilesheet/, spritesheet/); não toca no motor.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COR, Tela } from "./desenho.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const T = 32;

// Pseudoaleatório determinístico: o mesmo código sempre gera os mesmos pixels.
function aleatorio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- piso

function pisoBase(t, semente) {
  t.ret(0, 0, T, T, COR.piso);
  const r = aleatorio(semente);
  for (let i = 0; i < 26; i++) t.px(Math.floor(r() * T), Math.floor(r() * T), r() < 0.5 ? COR.pisoClaro : COR.pisoEscuro);
}

// Juntas só nas bordas superior e esquerda: uma placa de qualquer tamanho se fecha com a junta da placa vizinha.
function juntaTopo(t) {
  t.linhaH(0, 0, T, COR.junta);
  t.linhaH(0, 1, T, COR.juntaBrilho, 0.55);
}

function juntaEsquerda(t) {
  t.linhaV(0, 0, T, COR.junta);
  t.linhaV(1, 1, T - 1, COR.juntaBrilho, 0.55);
}

const tilesPiso = {
  placaCanto(t) {
    pisoBase(t, 11);
    juntaTopo(t);
    juntaEsquerda(t);
    t.rebite(4, 4);
  },
  placaTopo(t) {
    pisoBase(t, 12);
    juntaTopo(t);
  },
  placaEsquerda(t) {
    pisoBase(t, 13);
    juntaEsquerda(t);
  },
  placaInterna(t) {
    pisoBase(t, 14);
  },
  marcas(t) {
    pisoBase(t, 15);
    t.linha(6, 22, 13, 18, COR.pisoEscuro, 0.8);
    t.linha(9, 25, 17, 20, COR.pisoEscuro, 0.6);
    t.linha(20, 9, 25, 7, COR.pisoClaro, 0.7);
  },
  painel(t) {
    pisoBase(t, 16);
    t.borda(6, 6, 20, 20, COR.junta);
    t.linhaH(7, 7, 18, COR.juntaBrilho, 0.5);
    t.linhaV(7, 8, 17, COR.juntaBrilho, 0.5);
    for (const [x, y] of [[8, 8], [22, 8], [8, 22], [22, 22]]) t.rebite(x, y);
  },
  gradePequena(t) {
    pisoBase(t, 17);
    t.ret(9, 4, 14, 24, COR.contorno);
    t.ret(10, 5, 12, 22, COR.recesso);
    for (let y = 6; y < 26; y += 3) t.linhaH(11, y, 10, COR.pisoEscuro);
    t.linhaH(9, 28, 14, COR.juntaBrilho, 0.5);
  },
  perigoMarca(t) {
    pisoBase(t, 18);
    t.listrasPerigo(12, 2, 8, 28, 3);
    t.borda(12, 2, 8, 28, COR.perigoEscuro, 0.6);
  },
};

// Grade de ventilação 64x64 dividida em quatro tiles (NO, NE, SO, SE).
function desenharGrade() {
  const g = new Tela(64, 64);
  for (const [ox, oy, s] of [[0, 0, 21], [32, 0, 22], [0, 32, 23], [32, 32, 24]]) {
    const tile = new Tela(T, T);
    pisoBase(tile, s);
    g.colar(tile, ox, oy);
  }
  g.ret(6, 6, 52, 52, COR.contorno);
  g.ret(7, 7, 50, 50, COR.recesso);
  for (let y = 10; y < 55; y += 4) {
    g.linhaH(9, y, 46, COR.pisoEscuro);
    g.linhaH(9, y + 1, 46, COR.junta);
  }
  g.linhaH(6, 58, 52, COR.juntaBrilho, 0.6);
  g.linhaV(58, 6, 53, COR.juntaBrilho, 0.6);
  for (const [x, y] of [[8, 8], [54, 8], [8, 54], [54, 54]]) g.rebite(x, y);
  const partes = {};
  for (const [nome, ox, oy] of [["gradeNO", 0, 0], ["gradeNE", 32, 0], ["gradeSO", 0, 32], ["gradeSE", 32, 32]]) {
    const tile = new Tela(T, T);
    for (let y = 0; y < T; y++) g.rgba.copy(tile.rgba, y * T * 4, ((oy + y) * 64 + ox) * 4, ((oy + y) * 64 + ox + T) * 4);
    partes[nome] = tile;
  }
  return partes;
}

// Faixa de perigo centrada no tile (8 px). Período das listras divide 32, então os tiles emendam sem quebra.
function faixaPerigo(t, horizontal, vertical, recorte) {
  if (horizontal) t.listrasPerigo(recorte.x0, 12, recorte.x1 - recorte.x0, 8, 4);
  if (vertical) t.listrasPerigo(12, recorte.y0, 8, recorte.y1 - recorte.y0, 4);
}

const tilesPerigo = {
  perigoH(t) {
    pisoBase(t, 31);
    faixaPerigo(t, true, false, { x0: 0, x1: T });
  },
  perigoV(t) {
    pisoBase(t, 32);
    faixaPerigo(t, false, true, { y0: 0, y1: T });
  },
  perigoCantoNO(t) {
    pisoBase(t, 33);
    faixaPerigo(t, true, true, { x0: 12, x1: T, y0: 12, y1: T });
  },
  perigoCantoNE(t) {
    pisoBase(t, 34);
    faixaPerigo(t, true, true, { x0: 0, x1: 20, y0: 12, y1: T });
  },
  perigoCantoSO(t) {
    pisoBase(t, 35);
    faixaPerigo(t, true, true, { x0: 12, x1: T, y0: 0, y1: 20 });
  },
  perigoCantoSE(t) {
    pisoBase(t, 36);
    faixaPerigo(t, true, true, { x0: 0, x1: 20, y0: 0, y1: 20 });
  },
};

// ---------------------------------------------------------------- paredes

// Topo da parede em segmentos chanfrados (claro em cima e à esquerda, escuro embaixo e à direita).
function paredeTopoBase(t) {
  t.ret(0, 0, T, T, COR.paredeTopo);
  t.linhaH(0, 0, T, COR.paredeTopoEscuro);
  t.linhaH(1, 1, T - 2, COR.paredeTopoClaro);
  t.linhaV(1, 2, T - 4, COR.paredeTopoClaro, 0.7);
  t.linhaH(1, T - 2, T - 2, COR.paredeTopoEscuro);
  t.linhaV(T - 2, 2, T - 4, COR.paredeTopoEscuro, 0.8);
}

function luzVertical(t, x, y, a) {
  t.ret(x - 1, y - 1, 6, a + 2, COR.contorno);
  t.ret(x, y, 4, a, COR.cianoMedio);
  t.linhaV(x + 1, y + 1, a - 2, COR.ciano);
  t.linhaV(x + 2, y + 2, a - 4, COR.cianoBrilho, 0.7);
  t.haloRet(x, y, 4, a, 5, COR.ciano, 0.25);
}

const tilesParede = {
  paredeTopo(t) {
    paredeTopoBase(t);
  },
  paredeTopoJunta(t) {
    paredeTopoBase(t);
    t.ret(14, 2, 4, T - 4, COR.paredeTopoEscuro);
    t.linhaV(15, 2, T - 4, COR.contorno);
    for (const y of [5, 25]) t.rebite(9, y), t.rebite(21, y);
  },
  paredeTopoLed(t) {
    paredeTopoBase(t);
    t.ret(10, 10, 12, 12, COR.contorno);
    t.ret(11, 11, 10, 10, COR.cianoMedio);
    t.ret(13, 13, 6, 6, COR.ciano);
    t.ret(14, 14, 3, 3, COR.cianoBrilho);
    t.halo(16, 16, 12, COR.ciano, 0.22);
  },
  // Última fileira da parede norte, antes da fachada: aresta inferior chanfrada.
  bordaNorte(t) {
    paredeTopoBase(t);
    t.linhaH(0, T - 3, T, COR.paredeTopoBrilho);
    t.linhaH(0, T - 2, T, COR.paredeTopoClaro);
    t.linhaH(0, T - 1, T, COR.contorno);
  },
  // Parede sul: a face voltada para a sala não aparece em 3/4; só a aresta superior contornada.
  bordaSul(t) {
    paredeTopoBase(t);
    t.linhaH(0, 0, T, COR.contorno);
    t.linhaH(0, 1, T, COR.paredeTopoBrilho);
  },
  bordaOeste(t) {
    paredeTopoBase(t);
    t.linhaV(T - 3, 0, T, COR.paredeTopoBrilho, 0.6);
    t.linhaV(T - 2, 0, T, COR.paredeTopoEscuro);
    t.linhaV(T - 1, 0, T, COR.contorno);
  },
  bordaLeste(t) {
    paredeTopoBase(t);
    t.linhaV(2, 0, T, COR.paredeTopoBrilho, 0.6);
    t.linhaV(1, 0, T, COR.paredeTopoEscuro);
    t.linhaV(0, 0, T, COR.contorno);
  },
  // Cantos internos: as duas bordas vizinhas já desenham as arestas; aqui só o canto que encosta na sala.
  cantoNO(t) {
    paredeTopoBase(t);
    t.ret(T - 3, T - 3, 3, 3, COR.contorno);
  },
  cantoNE(t) {
    paredeTopoBase(t);
    t.ret(0, T - 3, 3, 3, COR.contorno);
  },
  cantoSO(t) {
    paredeTopoBase(t);
    t.ret(T - 3, 0, 3, 3, COR.contorno);
  },
  cantoSE(t) {
    paredeTopoBase(t);
    t.ret(0, 0, 3, 3, COR.contorno);
  },
  bordaOesteLuz(t) {
    tilesParede.bordaOeste(t);
    luzVertical(t, 12, 5, 22);
  },
  bordaLesteLuz(t) {
    tilesParede.bordaLeste(t);
    luzVertical(t, 16, 5, 22);
  },
  bordaSulLuz(t) {
    tilesParede.bordaSul(t);
    t.ret(5, 13, 22, 6, COR.contorno);
    t.ret(6, 14, 20, 4, COR.cianoMedio);
    t.linhaH(7, 15, 18, COR.ciano);
    t.haloRet(6, 14, 20, 4, 5, COR.ciano, 0.25);
  },
};

// Fachada da parede norte (face voltada para a sala): dois tiles de altura, superior e inferior.
function fachadaSuperiorBase(t) {
  t.ret(0, 0, T, T, COR.paredeFace);
  t.linhaH(0, 0, T, COR.paredeFaceEscura);
  t.linhaV(0, 0, T, COR.paredeFaceEscura);
  t.linhaV(1, 1, T - 1, COR.paredeFaceClara, 0.6);
  t.linhaH(2, 6, T - 4, COR.paredeFaceClara, 0.5);
}

function fachadaInferiorBase(t) {
  t.ret(0, 0, T, T, COR.paredeFace);
  t.linhaV(0, 0, T, COR.paredeFaceEscura);
  t.linhaV(1, 0, T - 6, COR.paredeFaceClara, 0.6);
  // Rodapé e sombra de contato com o piso
  t.ret(0, T - 6, T, 4, COR.paredeFaceEscura);
  t.linhaH(0, T - 6, T, COR.paredeFaceClara, 0.7);
  t.ret(0, T - 2, T, 2, COR.contorno);
}

function painelVentilado(t, y0, y1) {
  t.borda(5, y0, 22, y1 - y0, COR.paredeFaceEscura);
  for (let y = y0 + 3; y < y1 - 2; y += 3) t.linhaH(8, y, 16, COR.recesso);
}

const tilesFachada = {
  fachadaSup(t) {
    fachadaSuperiorBase(t);
  },
  fachadaInf(t) {
    fachadaInferiorBase(t);
  },
  fachadaLuzSup(t) {
    fachadaSuperiorBase(t);
    luzVertical(t, 14, 10, 22);
  },
  fachadaLuzInf(t) {
    fachadaInferiorBase(t);
    luzVertical(t, 14, 0, 18);
  },
  fachadaPainelSup(t) {
    fachadaSuperiorBase(t);
    painelVentilado(t, 10, T);
  },
  fachadaPainelInf(t) {
    fachadaInferiorBase(t);
    painelVentilado(t, 0, 20);
  },
};

// ---------------------------------------------------------------- objetos

function ventilador(t, cx, cy, r) {
  t.disco(cx, cy, r + 1, COR.contorno);
  t.disco(cx, cy, r, COR.recesso);
  t.anel(cx, cy, r, COR.paredeTopoClaro);
  t.anel(cx, cy, r - 3, COR.paredeTopo);
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + 0.2;
    t.linha(cx, cy, cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2), COR.paredeTopoClaro);
  }
  t.disco(cx, cy, 3, COR.cinza);
  t.px(cx - 1, cy - 1, COR.cinzaClaro);
}

const CORES_LARANJA = {
  tampo: COR.laranja,
  tampoClaro: COR.laranjaClaro,
  tampoBrilho: "#f4c070",
  frente: COR.laranjaEscuro,
  frenteEscura: "#5a3010",
};
const CORES_AZUL = {
  tampo: COR.azulVivo,
  tampoClaro: COR.azulVivoClaro,
  tampoBrilho: "#6aaaf4",
  frente: COR.azulVivoEscuro,
  frenteEscura: "#082660",
};
const CORES_VERMELHO = {
  tampo: COR.vermelho,
  tampoClaro: COR.vermelhoClaro,
  tampoBrilho: "#e8705a",
  frente: "#86240f",
  frenteEscura: COR.vermelhoEscuro,
};
const CORES_PAREDE = {
  tampo: COR.paredeTopo,
  tampoClaro: COR.paredeTopoClaro,
  tampoBrilho: COR.paredeTopoBrilho,
  frente: COR.paredeFace,
  frenteEscura: COR.paredeFaceEscura,
};

function gavetas(t, x, y, l, a, n) {
  const h = Math.floor(a / n);
  for (let i = 0; i < n; i++) {
    const gy = y + i * h;
    t.ret(x, gy, l, h, COR.vermelho);
    t.borda(x, gy, l, h, COR.vermelhoEscuro);
    t.linhaH(x + 1, gy + 1, l - 2, COR.vermelhoClaro, 0.6);
    t.ret(x + Math.floor(l / 2) - 4, gy + Math.floor(h / 2), 8, 1, COR.cinzaClaro);
  }
}

function pernas(t, x, y, l, alt = 4) {
  t.ret(x + 3, y, 3, alt, COR.contorno);
  t.ret(x + l - 6, y, 3, alt, COR.contorno);
}

function caixaPequena(t, cores) {
  t.bloco(3, 4, 25, 15, 10, cores);
  t.borda(9, 7, 13, 9, cores.frenteEscura);
  t.ret(13, 9, 5, 5, cores.frente);
  t.px(14, 10, cores.tampoBrilho);
  for (const [x, y] of [[5, 6], [24, 6]]) t.px(x, y, cores.tampoBrilho);
  t.linhaV(15, 20, 7, cores.frenteEscura);
}

// Cada objeto: categoria, nome, tamanho da tela (múltiplo de 32 para encaixar na grade do Tiled),
// se bloqueia o Byte e a função de desenho. O desenho deixa margem à direita e embaixo para a sombra.
const OBJETOS = [
  {
    categoria: "Estrutura", nome: "porta", l: 96, a: 96, colide: true,
    desenhar(t) {
      t.ret(0, 0, 96, 96, COR.contorno);
      t.ret(1, 1, 94, 94, COR.paredeFaceClara);
      t.ret(1, 1, 94, 20, COR.paredeTopo);
      t.linhaH(2, 2, 92, COR.paredeTopoBrilho);
      t.linhaH(1, 20, 94, COR.contorno);
      t.ret(30, 7, 36, 6, COR.contorno);
      t.ret(31, 8, 34, 4, COR.ciano);
      t.linhaH(32, 9, 32, COR.cianoBrilho);
      t.haloRet(31, 8, 34, 4, 6, COR.ciano, 0.3);
      t.ret(10, 22, 76, 72, COR.recesso);
      for (const [x, espelho] of [[12, false], [49, true]]) {
        t.ret(x, 24, 35, 68, COR.paredeFace);
        t.linhaV(espelho ? x + 34 : x, 24, 68, COR.paredeFaceClara);
        t.borda(x + 5, 30, 25, 24, COR.paredeFaceEscura);
        t.borda(x + 5, 58, 25, 28, COR.paredeFaceEscura);
        t.ret(espelho ? x + 2 : x + 29, 50, 4, 14, COR.contorno);
        t.ret(espelho ? x + 3 : x + 30, 51, 2, 12, COR.cianoMedio);
      }
      t.linhaV(47, 24, 68, COR.contorno);
      t.linhaV(48, 24, 68, COR.recesso);
      t.ret(10, 92, 76, 3, COR.perigoEscuro);
      for (let x = 10; x < 86; x += 6) t.ret(x, 92, 3, 3, COR.perigo);
    },
  },
  {
    categoria: "Estrutura", nome: "pilarLuz", l: 32, a: 64, colide: true,
    desenhar(t) {
      t.bloco(2, 0, 27, 8, 52, CORES_PAREDE);
      t.ret(9, 12, 13, 44, COR.contorno);
      t.ret(10, 13, 11, 42, COR.cianoMedio);
      t.ret(12, 15, 7, 38, COR.ciano);
      t.linhaV(14, 16, 36, COR.cianoBrilho);
      t.haloRet(10, 13, 11, 42, 5, COR.ciano, 0.25);
    },
  },
  {
    categoria: "Estrutura", nome: "exaustorDuplo", l: 128, a: 64, colide: true,
    desenhar(t) {
      t.bloco(1, 0, 124, 8, 52, CORES_PAREDE);
      ventilador(t, 33, 34, 21);
      ventilador(t, 93, 34, 21);
    },
  },
  {
    categoria: "Estrutura", nome: "ventiladorCanto", l: 64, a: 64, colide: true,
    desenhar(t) {
      t.bloco(1, 1, 59, 50, 8, CORES_PAREDE);
      ventilador(t, 30, 27, 21);
    },
  },
  {
    categoria: "Equipamento", nome: "bancadaFerramentas", l: 160, a: 96, colide: true,
    desenhar(t) {
      // Painel de ferramentas preso ao fundo da bancada
      t.sombra(6, 0, 146, 28);
      t.ret(6, 0, 146, 28, COR.contorno);
      t.ret(7, 1, 144, 26, COR.recesso);
      t.linhaH(8, 2, 142, COR.cianoMedio);
      t.linhaH(60, 2, 40, COR.ciano);
      const r = aleatorio(7);
      for (let x = 12; x < 146; x += 8) {
        const tipo = Math.floor(r() * 3);
        const cabo = [COR.laranja, COR.vermelho, COR.cinzaClaro][tipo];
        t.linhaV(x, 6, 16, COR.cinza);
        t.ret(x - 1, 14 + tipo * 2, 3, 8 - tipo * 2, cabo);
        t.px(x - 1, 6, COR.cinzaClaro);
        t.px(x + 1, 6, COR.cinzaClaro);
      }
      t.bloco(1, 24, 155, 46, 16);
      // Tampo: planta técnica, peças e uma tela holográfica deitada
      t.ret(104, 32, 40, 26, COR.papel);
      t.borda(104, 32, 40, 26, COR.papelEscuro);
      t.linha(108, 52, 126, 38, COR.azulVivo);
      t.linha(118, 54, 138, 44, COR.azulVivo);
      t.borda(122, 36, 14, 10, COR.azulVivoEscuro);
      t.tela(56, 34, 34, 20, true);
      for (let i = 0; i < 14; i++) {
        const x = 10 + Math.floor(r() * 40), y = 32 + Math.floor(r() * 28);
        t.ret(x, y, 3, 2, [COR.cinzaClaro, COR.cinza, COR.laranja][i % 3]);
        t.px(x, y + 2, COR.contorno, 0.5);
      }
      t.ret(6, 72, 50, 12, COR.frenteEscura);
      t.borda(6, 72, 50, 12, COR.contorno);
      t.ret(26, 77, 10, 2, COR.cinzaClaro);
      pernas(t, 1, 86, 155);
    },
  },
  ...["ligada", "desligada"].map((estado) => ({
    categoria: "Equipamento", nome: estado === "ligada" ? "mesaTerminal" : "mesaTerminal_desligada", l: 96, a: 96, colide: true,
    desenhar(t) {
      t.bloco(1, 28, 91, 36, 26);
      // Monitor
      t.sombra(22, 2, 50, 34);
      t.ret(22, 2, 50, 34, COR.contorno);
      t.ret(23, 3, 48, 32, COR.lateral);
      t.tela(26, 6, 42, 24, estado === "ligada");
      t.ret(43, 36, 8, 6, COR.contorno);
      t.ret(44, 36, 6, 5, COR.frente);
      // Teclado e objetos
      t.ret(28, 44, 38, 10, COR.contorno);
      t.ret(29, 45, 36, 8, COR.cinzaEscuro);
      for (let y = 46; y < 52; y += 2) for (let x = 30; x < 64; x += 3) t.px(x, y, COR.cinza);
      t.ret(72, 46, 8, 6, COR.cinzaClaro);
      t.borda(72, 46, 8, 6, COR.contorno);
      t.ret(8, 40, 12, 12, COR.laranja);
      t.borda(8, 40, 12, 12, COR.laranjaEscuro);
      gavetas(t, 6, 66, 52, 18, 2);
      pernas(t, 1, 90, 91);
    },
  })),
  ...["ligado", "desligado"].map((estado) => ({
    categoria: "Equipamento", nome: estado === "ligado" ? "terminalPedestal" : "terminalPedestal_desligado", l: 32, a: 64, colide: true,
    desenhar(t) {
      t.bloco(3, 2, 25, 20, 38);
      t.tela(7, 5, 17, 13, estado === "ligado");
      t.borda(7, 26, 17, 22, COR.frenteEscura);
      t.linhaH(10, 30, 11, COR.lateral);
      t.linhaH(10, 33, 8, COR.lateral);
      t.px(22, 44, estado === "ligado" ? COR.ciano : COR.cinzaEscuro);
      t.ret(5, 56, 21, 4, COR.contorno);
    },
  })),
  {
    categoria: "Equipamento", nome: "armarioDuplo", l: 96, a: 128, colide: true,
    desenhar(t) {
      t.bloco(2, 2, 89, 16, 104);
      t.linhaV(46, 18, 100, COR.contorno);
      for (const x of [6, 50]) {
        t.borda(x, 22, 37, 94, COR.frenteEscura);
        t.linhaH(x + 1, 23, 35, COR.lateral);
        for (let y = 32; y < 46; y += 3) t.linhaH(x + 8, y, 21, COR.recesso);
      }
      t.ret(40, 62, 2, 14, COR.cinzaClaro);
      t.ret(52, 62, 2, 14, COR.cinzaClaro);
      t.ret(4, 116, 85, 4, COR.frenteEscura);
    },
  },
  {
    categoria: "Equipamento", nome: "gaveteiroVermelho", l: 32, a: 64, colide: true,
    desenhar(t) {
      t.bloco(2, 6, 27, 14, 40, CORES_VERMELHO);
      t.ret(9, 8, 12, 8, COR.laranja);
      t.borda(9, 8, 12, 8, COR.laranjaEscuro);
      gavetas(t, 4, 22, 23, 30, 3);
      pernas(t, 2, 60, 27, 2);
    },
  },
  {
    categoria: "Equipamento", nome: "maquinaGerador", l: 160, a: 160, colide: true,
    desenhar(t) {
      t.bloco(2, 40, 150, 92, 22, CORES_AZUL);
      t.linhaH(4, 128, 146, COR.azulVivoClaro, 0.5);
      // Tanque cilíndrico visto de cima
      t.sombra(16, 40, 72, 72);
      t.disco(52, 76, 36, COR.contorno);
      t.disco(52, 76, 35, COR.lateral);
      t.disco(52, 75, 32, COR.tampo);
      t.anel(52, 75, 26, COR.frente);
      t.disco(52, 75, 14, COR.tampoClaro);
      t.anel(52, 75, 14, COR.contorno);
      t.disco(52, 75, 6, COR.cinza);
      for (let a = 3.6; a < 5.2; a += 0.04) t.px(52 + Math.cos(a) * 30, 75 + Math.sin(a) * 30, COR.tampoBrilho);
      // Unidade de controle
      t.bloco(96, 6, 54, 44, 52);
      t.borda(102, 12, 42, 30, COR.frente);
      for (let y = 16; y < 38; y += 4) t.linhaH(106, y, 34, COR.lateral);
      t.tela(104, 58, 38, 26, true);
      for (const [x, cor] of [[104, COR.laranja], [114, COR.laranja], [124, COR.ciano]]) t.ret(x, 90, 6, 4, cor);
      // Mangueira da unidade de controle até a tampa do tanque
      for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        const x = 96 - k * 36, y = 30 + k * 34 - Math.sin(k * Math.PI) * 14;
        t.ret(x - 2, y - 2, 5, 5, COR.contorno);
      }
      for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        t.px(96 - k * 36, 29 + k * 34 - Math.sin(k * Math.PI) * 14, COR.cinzaEscuro);
      }
    },
  },
  {
    categoria: "Equipamento", nome: "estacaoRecarga", l: 64, a: 64, colide: false,
    desenhar(t) {
      t.bloco(2, 2, 58, 56, 2);
      t.listrasPerigo(5, 5, 52, 50, 4);
      t.ret(11, 11, 40, 38, COR.frenteEscura);
      t.ret(12, 12, 38, 36, COR.frente);
      t.halo(31, 30, 20, COR.ciano, 0.3);
      t.anel(31, 30, 14, COR.cianoMedio);
      t.disco(31, 30, 9, COR.cianoEscuro);
      t.disco(31, 30, 6, COR.ciano);
      t.disco(30, 29, 2, COR.cianoBrilho);
    },
  },
  {
    categoria: "Equipamento", nome: "plataformaMontagem", l: 192, a: 160, colide: true,
    desenhar(t) {
      t.bloco(2, 2, 185, 130, 20);
      t.listrasPerigo(8, 8, 173, 6, 4);
      t.listrasPerigo(8, 120, 173, 6, 4);
      t.listrasPerigo(8, 14, 6, 106, 4);
      t.listrasPerigo(175, 14, 6, 106, 4);
      t.ret(20, 20, 149, 94, COR.lateral);
      t.borda(20, 20, 149, 94, COR.frenteEscura);
      t.anel(94, 64, 30, COR.cianoEscuro);
      t.anel(94, 64, 22, COR.cianoMedio, 0.7);
      // Braços robóticos laranja: ombro na base lateral, cotovelo para fora e garra apontando para o centro
      for (const lado of [-1, 1]) {
        const bx = lado < 0 ? 26 : 142;
        t.bloco(bx, 40, 24, 22, 10);
        const ombro = [bx + 12, 48], cotovelo = [94 + lado * 40, 26], garra = [94 + lado * 14, 54];
        const segmentos = [[ombro, cotovelo], [cotovelo, garra]];
        for (const [[a, b], [c, d]] of segmentos) t.traco(a, b, c, d, 4, COR.contorno);
        for (const [[a, b], [c, d]] of segmentos) t.traco(a, b, c, d, 3, COR.laranja);
        for (const [[a, b], [c, d]] of segmentos) t.traco(a - 1, b - 1, c - 1, d - 1, 1, COR.laranjaClaro);
        for (const [cx, cy] of [ombro, cotovelo]) {
          t.disco(cx, cy, 5, COR.contorno);
          t.disco(cx, cy, 4, COR.cinzaEscuro);
          t.disco(cx, cy, 2, COR.cinza);
        }
        t.ret(garra[0] - 3, garra[1] - 1, 7, 6, COR.contorno);
        t.ret(garra[0] - 2, garra[1], 5, 4, COR.cinzaClaro);
        t.linhaV(garra[0] - 3 * lado, garra[1] + 5, 4, COR.contorno);
      }
      // Console na frente da plataforma
      t.bloco(70, 98, 50, 18, 16);
      t.tela(80, 101, 30, 12, true);
    },
  },
  {
    categoria: "Equipamento", nome: "prateleira", l: 128, a: 96, colide: true,
    desenhar(t) {
      t.bloco(2, 2, 121, 10, 82);
      const r = aleatorio(5);
      for (const y of [14, 40, 66]) {
        t.ret(5, y, 115, 22, COR.recesso);
        t.ret(5, y + 22, 115, 3, COR.tampoClaro);
        t.linhaH(5, y + 25, 115, COR.contorno);
        for (let x = 8; x < 112;) {
          const tipo = r();
          if (tipo < 0.45) {
            t.ret(x, y + 8, 14, 14, COR.contorno);
            t.ret(x + 1, y + 9, 12, 12, COR.laranja);
            t.linhaH(x + 1, y + 9, 12, COR.laranjaClaro);
            t.ret(x + 5, y + 13, 4, 3, COR.laranjaEscuro);
            x += 17;
          } else {
            t.ret(x, y + 5, 8, 17, COR.contorno);
            t.ret(x + 1, y + 6, 6, 15, COR.cinza);
            t.linhaV(x + 2, y + 7, 13, COR.cinzaClaro);
            t.ret(x + 1, y + 10, 6, 3, tipo < 0.7 ? COR.cianoMedio : COR.vermelho);
            x += 11;
          }
        }
      }
    },
  },
  {
    categoria: "Equipamento", nome: "carrinhoFerramentas", l: 64, a: 64, colide: true,
    desenhar(t) {
      t.ret(10, 40, 3, 14, COR.contorno);
      t.ret(48, 40, 3, 14, COR.contorno);
      t.ret(8, 44, 46, 6, COR.frenteEscura);
      t.borda(8, 44, 46, 6, COR.contorno);
      t.bloco(6, 8, 50, 30, 8);
      t.bloco(30, 10, 18, 12, 8, CORES_VERMELHO);
      t.disco(18, 20, 6, COR.contorno);
      t.disco(18, 20, 5, COR.laranja);
      t.disco(18, 20, 2, COR.ciano);
      t.linha(4, 6, 10, 12, COR.cinza);
      for (const [x, y] of [[10, 56], [50, 56]]) t.disco(x, y, 3, COR.contorno), t.px(x - 1, y - 1, COR.cinza);
    },
  },
  {
    categoria: "Equipamento", nome: "bancadaPecas", l: 96, a: 64, colide: true,
    desenhar(t) {
      t.bloco(2, 4, 89, 38, 12);
      for (const [x, y] of [[8, 8], [84, 8], [8, 38], [84, 38]]) t.rebite(x, y);
      t.disco(30, 22, 11, COR.contorno);
      t.disco(30, 22, 10, COR.laranja);
      t.anel(30, 22, 7, COR.laranjaEscuro);
      t.disco(30, 22, 5, COR.cianoMedio);
      t.disco(29, 21, 2, COR.cianoBrilho);
      for (let i = 0; i < 6; i++) t.ret(30 + Math.cos(i) * 11 - 1, 22 + Math.sin(i) * 11 - 1, 3, 3, COR.laranjaClaro);
      t.disco(62, 22, 6, COR.contorno);
      t.disco(62, 22, 5, COR.laranjaEscuro);
      t.disco(62, 22, 2, COR.contorno);
      t.ret(56, 30, 10, 2, COR.papelEscuro);
      pernas(t, 2, 54, 89);
    },
  },
  {
    categoria: "Equipamento", nome: "sofa", l: 64, a: 96, colide: true,
    desenhar(t) {
      const cores = { tampo: COR.bordo, tampoClaro: COR.bordoClaro, tampoBrilho: "#b84a70", frente: COR.bordoEscuro, frenteEscura: "#2a0818" };
      t.bloco(4, 2, 40, 82, 8, cores);
      t.ret(5, 3, 10, 80, COR.bordoEscuro);
      t.linhaV(6, 4, 78, COR.bordo);
      for (const y of [6, 32, 58]) {
        t.ret(17, y, 24, 24, COR.bordoClaro);
        t.borda(17, y, 24, 24, COR.bordoEscuro);
        t.linhaH(18, y + 1, 22, "#b84a70");
      }
    },
  },
  {
    categoria: "Equipamento", nome: "mesaCentro", l: 64, a: 64, colide: true,
    desenhar(t) {
      t.bloco(6, 4, 46, 40, 8);
      t.ret(14, 14, 16, 12, COR.papel);
      t.borda(14, 14, 16, 12, COR.papelEscuro);
      t.linhaV(22, 14, 12, COR.papelEscuro);
      t.disco(38, 26, 4, COR.contorno);
      t.disco(38, 26, 3, COR.cinzaClaro);
      t.disco(38, 26, 1, COR.cinzaEscuro);
      pernas(t, 6, 56, 46);
    },
  },
  {
    categoria: "Decoracao", nome: "caixaLaranja", l: 32, a: 32, colide: true,
    desenhar: (t) => caixaPequena(t, CORES_LARANJA),
  },
  {
    categoria: "Decoracao", nome: "caixaAzul", l: 32, a: 32, colide: true,
    desenhar: (t) => caixaPequena(t, CORES_AZUL),
  },
  {
    categoria: "Decoracao", nome: "caixaGrande", l: 64, a: 64, colide: true,
    desenhar(t) {
      t.bloco(4, 2, 53, 26, 30, CORES_LARANJA);
      t.borda(12, 6, 37, 18, COR.laranjaEscuro);
      t.ret(16, 9, 29, 12, COR.laranjaClaro);
      t.ret(22, 12, 17, 6, COR.laranja);
      for (const x of [17, 30, 43]) t.linhaV(x, 29, 26, "#5a3010");
      for (const [x, y] of [[6, 4], [53, 4], [6, 53], [53, 53]]) t.px(x, y, COR.cinzaClaro);
    },
  },
  {
    categoria: "Decoracao", nome: "extintor", l: 32, a: 64, colide: true,
    desenhar(t) {
      t.sombra(10, 22, 12, 36);
      t.retArredondado(10, 22, 12, 36, COR.contorno);
      t.ret(11, 23, 10, 34, COR.vermelho);
      t.linhaV(12, 24, 32, COR.vermelhoClaro);
      t.linhaV(19, 24, 32, COR.vermelhoEscuro);
      t.ret(11, 36, 10, 6, COR.cinzaClaro);
      t.ret(13, 16, 6, 7, COR.contorno);
      t.ret(14, 17, 4, 5, COR.cinza);
      t.linha(18, 18, 23, 26, COR.contorno);
      t.linha(23, 26, 23, 38, COR.contorno);
    },
  },
  {
    categoria: "Decoracao", nome: "planta", l: 64, a: 64, colide: true,
    desenhar(t) {
      t.sombra(19, 36, 26, 20);
      t.disco(32, 46, 13, COR.contorno);
      t.disco(32, 46, 12, COR.cinzaEscuro);
      t.anel(32, 46, 10, COR.cinza);
      t.disco(32, 45, 9, "#2a1a10");
      for (let i = 0; i < 9; i++) {
        const ang = -Math.PI / 2 + (i - 4) * 0.42;
        const comp = 20 + (i % 2) * 4;
        for (let k = 0; k < comp; k++) {
          const larg = Math.round(3 * Math.sin((k / comp) * Math.PI));
          const x = 32 + Math.cos(ang) * k, y = 40 + Math.sin(ang) * k;
          for (let w = -larg - 1; w <= larg + 1; w++) {
            const cor = Math.abs(w) > larg ? COR.contorno : w < 0 ? COR.verdeClaro : w === 0 ? COR.verdeEscuro : COR.verde;
            t.px(x - Math.sin(ang) * w, y + Math.cos(ang) * w, cor);
          }
        }
      }
    },
  },
  {
    categoria: "Decoracao", nome: "banqueta", l: 32, a: 32, colide: true,
    desenhar(t) {
      t.sombra(7, 6, 18, 20);
      for (const [x, y] of [[8, 26], [24, 26], [16, 28]]) t.linha(16, 14, x, y, COR.contorno), t.px(x, y, COR.cinza);
      t.linhaV(16, 14, 12, COR.cinzaEscuro);
      t.disco(16, 13, 9, COR.contorno);
      t.disco(16, 13, 8, COR.frente);
      t.disco(16, 12, 6, COR.tampo);
      t.linhaH(13, 7, 6, COR.tampoBrilho);
    },
  },
  ...["ligado", "desligado"].map((estado) => ({
    categoria: "Iluminacao", nome: estado === "ligado" ? "painelLuz" : "painelLuz_desligado", l: 32, a: 64, colide: true,
    desenhar(t) {
      t.sombra(6, 2, 18, 56);
      t.ret(6, 2, 18, 56, COR.contorno);
      if (estado === "ligado") {
        t.ret(7, 3, 16, 54, COR.cianoMedio);
        t.ret(9, 5, 12, 50, COR.ciano, 0.55);
        for (let i = 0; i < 4; i++) t.linha(9, 20 + i * 9, 20, 12 + i * 9, COR.cianoBrilho, 0.6);
        t.haloRet(7, 3, 16, 54, 6, COR.ciano, 0.22);
      } else {
        t.ret(7, 3, 16, 54, "#0c1a2e");
        t.linha(9, 30, 20, 22, "#1a2c44");
      }
      t.ret(4, 56, 22, 4, COR.frenteEscura);
      t.borda(4, 56, 22, 4, COR.contorno);
    },
  })),
  ...["ligada", "desligada"].map((estado) => ({
    categoria: "Iluminacao", nome: estado === "ligada" ? "luminariaParede" : "luminariaParede_desligada", l: 32, a: 32, colide: false,
    desenhar(t) {
      t.retArredondado(7, 7, 18, 18, COR.contorno);
      t.ret(8, 8, 16, 16, COR.paredeFace);
      if (estado === "ligada") {
        t.halo(16, 16, 15, COR.ciano, 0.3);
        t.retArredondado(10, 10, 12, 12, COR.cianoMedio);
        t.ret(12, 12, 8, 8, COR.ciano);
        t.ret(13, 13, 4, 4, COR.cianoBrilho);
      } else {
        t.retArredondado(10, 10, 12, 12, COR.cianoEscuro);
        t.ret(12, 12, 8, 8, "#0c2a44");
      }
    },
  })),
  {
    categoria: "Iluminacao", nome: "indicadorStatus", l: 32, a: 32, colide: true,
    desenhar(t) {
      t.bloco(4, 6, 23, 12, 10);
      for (const [x, cor] of [[8, "#40e870"], [14, COR.laranjaClaro], [20, COR.vermelhoClaro]]) {
        t.halo(x + 1, 11, 4, cor, 0.35);
        t.ret(x, 10, 3, 3, cor);
        t.px(x, 10, "#ffffff", 0.6);
      }
      t.linhaH(8, 20, 15, COR.lateral);
    },
  },
];

// ---------------------------------------------------------------- saída

function salvar(caminho, conteudo) {
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, conteudo);
}

function gerarTile(desenhar) {
  const t = new Tela(T, T);
  desenhar(t);
  return t;
}

// Posições fixas no tilesheet (coluna, linha) para manter juntos os tiles que se combinam (grade 2x2, fachadas).
const grade = desenharGrade();
const TILES = [
  ...Object.entries(tilesPiso).map(([nome, f], i) => ({ grupo: "Piso", nome, tela: gerarTile(f), col: i, lin: 0 })),
  { grupo: "Piso", nome: "gradeNO", tela: grade.gradeNO, col: 0, lin: 1 },
  { grupo: "Piso", nome: "gradeNE", tela: grade.gradeNE, col: 1, lin: 1 },
  { grupo: "Piso", nome: "gradeSO", tela: grade.gradeSO, col: 0, lin: 2 },
  { grupo: "Piso", nome: "gradeSE", tela: grade.gradeSE, col: 1, lin: 2 },
  ...[["perigoCantoNO", 2, 1], ["perigoH", 3, 1], ["perigoCantoNE", 4, 1], ["perigoV", 2, 2], ["perigoCantoSO", 3, 2], ["perigoCantoSE", 4, 2]]
    .map(([nome, col, lin]) => ({ grupo: "Piso", nome, tela: gerarTile(tilesPerigo[nome]), col, lin })),
  ...["paredeTopo", "paredeTopoJunta", "paredeTopoLed", "bordaNorte", "bordaSul", "bordaOeste", "bordaLeste"]
    .map((nome, i) => ({ grupo: "Parede", nome, tela: gerarTile(tilesParede[nome]), col: i, lin: 3, colide: true })),
  ...["cantoNO", "cantoNE", "cantoSO", "cantoSE", "bordaOesteLuz", "bordaLesteLuz", "bordaSulLuz"]
    .map((nome, i) => ({ grupo: "Parede", nome, tela: gerarTile(tilesParede[nome]), col: i, lin: 4, colide: true })),
  ...[["fachadaSup", 0, 5], ["fachadaLuzSup", 1, 5], ["fachadaPainelSup", 2, 5], ["fachadaInf", 0, 6], ["fachadaLuzInf", 1, 6], ["fachadaPainelInf", 2, 6]]
    .map(([nome, col, lin]) => ({ grupo: "Parede", nome, tela: gerarTile(tilesFachada[nome]), col, lin, colide: true })),
];

const COLUNAS = 8;
const LINHAS = Math.max(...TILES.map((t) => t.lin)) + 1;

const tilesheet = new Tela(COLUNAS * T, LINHAS * T);
for (const tile of TILES) {
  tilesheet.colar(tile.tela, tile.col * T, tile.lin * T);
  salvar(join(RAIZ, "png", tile.grupo.toLowerCase(), `oficina${tile.grupo}_${tile.nome}.png`), tile.tela.png());
}
salvar(join(RAIZ, "tilesheet", "oficina_tilesheet.png"), tilesheet.png());
salvar(
  join(RAIZ, "tilesheet", "oficina_tilesheet_info.txt"),
  [
    "Tilesheet da oficina (Quebra-Código)",
    "",
    `Tamanho do tile : ${T} x ${T} px`,
    "Margem          : 0 px",
    "Espaçamento     : 0 px",
    `Grade           : ${COLUNAS} colunas x ${LINHAS} linhas (células vazias são transparentes)`,
    "",
    "id = linha * 8 + coluna (primeiro tile = 0; no Tiled o gid soma o firstgid do tileset)",
    ...TILES.slice()
      .sort((a, b) => a.lin * COLUNAS + a.col - (b.lin * COLUNAS + b.col))
      .map((t) => `${String(t.lin * COLUNAS + t.col).padStart(3)}  ${t.grupo.padEnd(7)} ${t.nome}${t.colide ? "  (colide)" : ""}`),
    "",
  ].join("\n"),
);

const VERSAO_TILED = 'version="1.10" tiledversion="1.11.0"';
salvar(
  join(RAIZ, "tilesheet", "oficina_tilesheet.tsx"),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<tileset ${VERSAO_TILED} name="oficina_tilesheet" tilewidth="${T}" tileheight="${T}" tilecount="${COLUNAS * LINHAS}" columns="${COLUNAS}">`,
    ` <image source="oficina_tilesheet.png" width="${COLUNAS * T}" height="${LINHAS * T}"/>`,
    ...TILES.map((t) => {
      const props = [`   <property name="nome" value="${t.nome}"/>`];
      if (t.colide) props.push('   <property name="colide" type="bool" value="true"/>');
      return ` <tile id="${t.lin * COLUNAS + t.col}">\n  <properties>\n${props.join("\n")}\n  </properties>\n </tile>`;
    }),
    "</tileset>",
    "",
  ].join("\n"),
);

// Objetos: PNG individual (tela de tamanho fixo, sem recorte) + spritesheet empacotado em prateleiras.
const objetos = OBJETOS.map((o) => {
  const tela = new Tela(o.l, o.a);
  o.desenhar(tela);
  const arquivo = `oficina${o.categoria}_${o.nome}.png`;
  salvar(join(RAIZ, "png", o.categoria.toLowerCase(), arquivo), tela.png());
  return { ...o, tela, arquivo };
});

const LARGURA_ATLAS = 512;
const ESPACO = 2; // evita que a filtragem puxe pixels do sprite vizinho
let x = 0, y = 0, alturaLinha = 0;
const quadros = [];
for (const o of objetos.slice().sort((a, b) => b.a - a.a || b.l - a.l)) {
  if (x + o.l > LARGURA_ATLAS) {
    x = 0;
    y += alturaLinha + ESPACO;
    alturaLinha = 0;
  }
  quadros.push({ o, x, y });
  x += o.l + ESPACO;
  alturaLinha = Math.max(alturaLinha, o.a);
}
const alturaAtlas = y + alturaLinha;
const atlas = new Tela(LARGURA_ATLAS, alturaAtlas);
for (const q of quadros) atlas.colar(q.o.tela, q.x, q.y);
salvar(join(RAIZ, "spritesheet", "oficina_spritesheet.png"), atlas.png());
salvar(
  join(RAIZ, "spritesheet", "oficina_spritesheet.xml"),
  [
    '<TextureAtlas imagePath="oficina_spritesheet.png">',
    ...quadros
      .slice()
      .sort((a, b) => a.o.arquivo.localeCompare(b.o.arquivo))
      .map((q) => `\t<SubTexture name="${q.o.arquivo}" x="${q.x}" y="${q.y}" width="${q.o.l}" height="${q.o.a}"/>`),
    "</TextureAtlas>",
    "",
  ].join("\n"),
);

// Tileset do Tiled do tipo "coleção de imagens" para posicionar os objetos em camadas de objetos.
const maiorL = Math.max(...objetos.map((o) => o.l));
const maiorA = Math.max(...objetos.map((o) => o.a));
salvar(
  join(RAIZ, "png", "oficina_objetos.tsx"),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<tileset ${VERSAO_TILED} name="oficina_objetos" tilewidth="${maiorL}" tileheight="${maiorA}" tilecount="${objetos.length}" columns="0">`,
    ' <grid orientation="orthogonal" width="1" height="1"/>',
    ...objetos.map(
      (o, i) =>
        ` <tile id="${i}">\n  <properties>\n   <property name="nome" value="${o.nome}"/>\n   <property name="categoria" value="${o.categoria}"/>\n   <property name="colide" type="bool" value="${o.colide}"/>\n  </properties>\n  <image source="${o.categoria.toLowerCase()}/${o.arquivo}" width="${o.l}" height="${o.a}"/>\n </tile>`,
    ),
    "</tileset>",
    "",
  ].join("\n"),
);

console.log(`tiles: ${TILES.length} (tilesheet ${COLUNAS * T}x${LINHAS * T})`);
console.log(`objetos: ${objetos.length} (spritesheet ${LARGURA_ATLAS}x${alturaAtlas})`);
