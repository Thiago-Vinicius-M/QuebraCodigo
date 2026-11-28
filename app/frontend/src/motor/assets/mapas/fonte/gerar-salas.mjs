// Gera os mapas pequenos das lições (salas de uma tela) no formato do Tiled, com os mesmos tilesets embutidos da
// oficina. Depois de gerado, o .tmj pode ser aberto e ajustado no Tiled normalmente (lab.tiled-project).
// Rodar: node app/frontend/src/motor/assets/mapas/fonte/gerar-salas.mjs (escreve só em assets/mapas/laboratorio/).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PASTA = join(dirname(fileURLToPath(import.meta.url)), "..", "laboratorio");
const oficina = JSON.parse(readFileSync(join(PASTA, "oficina.tmj"), "utf8"));
const T = 32;

const chaoOficina = oficina.layers.find((l) => l.name === "chao").data;
const [tilesetTiles, tilesetObjetos] = oficina.tilesets;

// gid de cada objeto pelo nome do PNG (ex.: "estacaoRecarga" → gid do tileset de coleção).
const GID = Object.fromEntries(
  tilesetObjetos.tiles.map((t) => [t.image.split("/").pop().replace(/\.png$/, "").split("_").slice(1).join("_"), tilesetObjetos.firstgid + t.id]),
);
const TAMANHO = Object.fromEntries(
  tilesetObjetos.tiles.map((t) => [t.image.split("/").pop().replace(/\.png$/, "").split("_").slice(1).join("_"), [t.imagewidth, t.imageheight]]),
);

// Mesmo padrão de parede da oficina: topo, borda norte, fachada de 2 tiles, laterais e borda sul.
function camadas(cols, lins) {
  const chao = new Array(cols * lins).fill(0);
  const paredes = new Array(cols * lins).fill(0);
  for (let r = 0; r < lins; r++) {
    for (let c = 0; c < cols; c++) {
      let id = -1;
      let ehParede = true;
      if (r === 0 || r === lins - 1 || c === 0 || c === cols - 1) id = (r + c) % 6 === 0 ? 25 : (r * 7 + c) % 11 === 0 ? 26 : 24;
      else if (r === 1) id = c === 1 ? 32 : c === cols - 2 ? 33 : 27;
      else if (r === lins - 2) id = c === 1 ? 34 : c === cols - 2 ? 35 : c % 9 === 0 ? 38 : 28;
      else if (c === 1) id = r % 7 === 0 ? 36 : 29;
      else if (c === cols - 2) id = r % 7 === 0 ? 37 : 30;
      else if (r === 2) id = c % 7 === 4 ? 41 : c % 9 === 1 ? 42 : 40;
      else if (r === 3) id = c % 7 === 4 ? 49 : c % 9 === 1 ? 50 : 48;
      else {
        ehParede = false;
        // Piso copiado do padrão de placas da oficina (mesmo desenho, recortado).
        id = chaoOficina[(4 + ((r - 4) % 24)) * oficina.width + 2 + ((c - 2) % 36)] - 1;
      }
      if (ehParede) paredes[r * cols + c] = id + 1;
      else chao[r * cols + c] = id + 1;
    }
  }
  return { chao, paredes };
}

function gerarSala({ arquivo, cols, lins, objetos, pontos }) {
  const { chao, paredes } = camadas(cols, lins);
  let id = 1;
  const objs = objetos.map(([nome, x, base]) => {
    if (!GID[nome]) throw new Error(`objeto desconhecido: ${nome}`);
    const [w, h] = TAMANHO[nome];
    return { gid: GID[nome], height: h, id: id++, name: nome, rotation: 0, type: "", visible: true, width: w, x, y: base };
  });
  const marcadores = Object.entries(pontos).map(([nome, [x, y]]) => ({
    height: 0, id: id++, name: nome, point: true, rotation: 0, type: "", visible: true, width: 0, x, y,
  }));
  const mapa = {
    ...Object.fromEntries(Object.entries(oficina).filter(([k]) => !["layers", "tilesets"].includes(k))),
    width: cols,
    height: lins,
    nextlayerid: 5,
    nextobjectid: id,
    tilesets: [tilesetTiles, tilesetObjetos],
    layers: [
      { data: chao, height: lins, id: 1, name: "chao", opacity: 1, type: "tilelayer", visible: true, width: cols, x: 0, y: 0 },
      { data: paredes, height: lins, id: 2, name: "paredes", opacity: 1, type: "tilelayer", visible: true, width: cols, x: 0, y: 0 },
      { draworder: "topdown", id: 3, name: "objetos", objects: objs, opacity: 1, type: "objectgroup", visible: true, x: 0, y: 0 },
      { draworder: "topdown", id: 4, name: "marcadores", objects: marcadores, opacity: 1, type: "objectgroup", visible: true, x: 0, y: 0 },
    ],
  };
  writeFileSync(join(PASTA, arquivo), JSON.stringify(mapa, null, 1));
  console.log(`${arquivo} ${cols}x${lins}, ${objs.length} objetos, ${marcadores.length} marcadores`);
}

// Centro de um bloco (coluna, linha) em px.
const bloco = (c, r) => [c * T + T / 2, r * T + T / 2];

// Ato 1: sala de recarga. O Byte fica na estação (coluna 9, linha 8); a porta está 4 blocos acima dele.
gerarSala({
  arquivo: "sala-recarga.tmj",
  cols: 20,
  lins: 12,
  objetos: [
    ["porta", 256, 128], ["pilarLuz", 224, 128], ["pilarLuz", 352, 128],
    ["luminariaParede", 128, 96], ["luminariaParede", 480, 96],
    ["prateleira", 432, 160], ["extintor", 392, 160], ["planta", 64, 176],
    ["painelLuz", 64, 288], ["armarioDuplo", 96, 192],
    ["estacaoRecarga", 272, 304],
    ["caixaGrande", 496, 320], ["caixaAzul", 464, 320], ["caixaLaranja", 528, 256],
    ["terminalPedestal_desligado", 544, 224],
  ],
  pontos: {
    spawn_byte: bloco(9, 8),
    porta_frente: bloco(9, 4), // destino de robo.andar(4)
    lito_entrada: [304, 112], // pés do Lito na soleira da porta
    lito_tropeco: [304, 236], // pés do Lito ao trombar no Byte
    lito_terminal: [240, 286], // pés do Lito ao lado do Byte, para digitar
  },
});

// Ato 3: baia de reparos. A plataforma (máquina de reparos, com o braço) fica embaixo da porta; bancada de
// ferramentas à esquerda, gerador à direita com a alavanca da chave geral na parede, bancada de peças embaixo.
// Os pontos marcam onde ficam as peças da história (chaves, alavanca, conectores) e a garra do braço.
gerarSala({
  arquivo: "baia-reparos.tmj",
  cols: 22,
  lins: 13,
  objetos: [
    ["porta", 304, 128], ["pilarLuz", 272, 128], ["pilarLuz", 400, 128],
    ["luminariaParede", 128, 96], ["luminariaParede", 576, 96],
    ["bancadaFerramentas", 64, 256],
    ["plataformaMontagem", 256, 352],
    ["maquinaGerador", 448, 320],
    ["bancadaPecas", 80, 352],
    ["caixaAzul", 608, 352], ["extintor", 64, 320],
  ],
  pontos: {
    spawn_byte: [352, 112],
    byte_porta: [352, 152],
    byte_plataforma: [352, 258],
    lito_entrada: [352, 120],
    lito_corredor: [240, 152],
    lito_reparo: [240, 306],
    garra: [364, 240],
    gancho_chave: [236, 96],
    alavanca: [208, 84], // fora da zona morta do terminal (canto superior direito)
    chave_fenda: [100, 180],
    chave_inglesa: [126, 192],
    conector_azul: [112, 302],
    conector_vermelho: [126, 302],
    conector_amarelo: [140, 302],
  },
});

// Ato 2: a oficina inteira com duas barreiras de caixas e bancadas no meio (a rota precisa desviar). A estação de
// recarga sai: no ato 2 o Byte já deixou a sala do ato 1. Destinos do irPara ficam como pontos.
{
  const OBSTACULOS = [
    ["caixaGrande", 128, 768], ["caixaGrande", 192, 768], ["caixaGrande", 256, 768], ["caixaGrande", 320, 768],
    ["caixaAzul", 384, 768],
    ["caixaGrande", 384, 608], ["caixaGrande", 448, 608], ["bancadaPecas", 512, 608], ["caixaLaranja", 608, 608],
    ["caixaAzul", 640, 608], ["gaveteiroVermelho", 672, 608], ["caixaGrande", 704, 608], ["mesaCentro", 768, 608],
    ["caixaGrande", 832, 608], ["caixaGrande", 896, 608], ["caixaGrande", 960, 608],
  ];
  const mapa = structuredClone(oficina);
  const objetos = mapa.layers.find((l) => l.name === "objetos");
  // Sem estação de recarga nem máquina de reparos (ela fica na baia do ato 3, atrás da porta de cima). O gerador desce
  // para o canto inferior direito, fora da zona morta do terminal; saem as caixas e o ventilador que estavam lá.
  const sai = (o) =>
    [GID.estacaoRecarga, GID.plataformaMontagem, GID.maquinaGerador].includes(o.gid) ||
    (o.y === 832 && [1024, 1056].includes(o.x)) || (o.x === 1152 && o.y === 896);
  objetos.objects = objetos.objects.filter((o) => !sai(o));
  // Extintor (última pista da caça ao tesouro) sai do canto de cima, perto da zona morta, para o meio da oficina.
  for (const o of objetos.objects) if (o.gid === GID.extintor) { o.x = 480; o.y = 480; }
  OBSTACULOS.push(["maquinaGerador", 1040, 896]);
  // Corredor de baixo até o Tybe em zigue-zague: não dá para ir em linha reta.
  OBSTACULOS.push(["caixaGrande", 320, 864], ["caixaGrande", 512, 896], ["caixaLaranja", 640, 832], ["caixaAzul", 832, 896]);
  let id = Math.max(...objetos.objects.map((o) => o.id)) + 100;
  for (const [nome, x, base] of OBSTACULOS) {
    const [w, h] = TAMANHO[nome];
    objetos.objects.push({ gid: GID[nome], height: h, id: id++, name: nome, rotation: 0, type: "", visible: true, width: w, x, y: base });
  }
  const pontos = {
    spawn_byte: bloco(5, 26),
    lito_inicio: [148, 880], // ao lado do Byte, longe do ventilador do canto
    tybe: bloco(29, 26), // fim do corredor, de frente para o Byte
    destino_portaOficina: bloco(19, 4), // na frente da porta de cima: a baia de reparos (ato 3)
    placa_oficina: [624, 20], // placa com o símbolo da oficina, em cima da porta
  };
  mapa.layers.find((l) => l.name === "marcadores").objects = Object.entries(pontos).map(([nome, [x, y]]) => ({
    height: 0, id: id++, name: nome, point: true, rotation: 0, type: "", visible: true, width: 0, x, y,
  }));
  mapa.nextobjectid = id;
  writeFileSync(join(PASTA, "oficina-ato2.tmj"), JSON.stringify(mapa, null, 1));
  console.log(`oficina-ato2.tmj ${mapa.width}x${mapa.height}, ${objetos.objects.length} objetos`);
}
