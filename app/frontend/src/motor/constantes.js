// Resolução lógica; o Scale.FIT amplia mantendo a proporção.
export const LARGURA_TELA = 640;
export const ALTURA_TELA = 360;

export const CENAS = {
  preload: "preload",
  oficina: "oficina",
  licao: "licao",
};

export const TEXTURAS = {
  byte: "byte",
  protagonista: "protagonista",
  oficinaTiles: "oficina-tiles",
  oficinaObjetos: "oficina-objetos",
};

export const MAPAS = {
  oficina: "oficina",
  salaRecarga: "sala-recarga",
  baiaReparos: "baia-reparos",
  oficinaAto2: "oficina-ato2",
};

// Nomes do tileset e das camadas como estão no mapa do Tiled (assets/mapas/laboratorio/oficina.tmj).
export const TILED = {
  tilesetTiles: "oficina_tilesheet",
  camadaChao: "chao",
  camadaParedes: "paredes",
  camadaObjetos: "objetos",
  camadaMarcadores: "marcadores",
  inicioByte: "spawn_byte",
  inicioProtagonista: "spawn_protagonista", // opcional: sem ele, o protagonista nasce logo abaixo do Byte
  zonaInteracao: "interacao",
};

// Profundidades fixas. Objetos e o Byte usam a coordenada y da base (entre 0 e a altura do mapa), entre o chão e o HUD.
export const PROFUNDIDADE = {
  chao: -2,
  paredes: -1,
  decalques: -0.5,
  hud: 10000,
};

// Movimento por rodas: acelera até a velocidade máxima e desliza até parar pelo atrito.
// Velocidades em px/s, aceleração e atrito em px/s².
export const BYTE = {
  aceleracao: 700,
  atrito: 550,
  velocidadeMax: 170,
  raioColisao: 11,
  velocidadeMinAnimacao: 10, // abaixo disso as rodas param de girar
};

// Andar a pé: arranca e para quase na hora (aceleração e atrito altos), mais devagar que o Byte em velocidade máxima.
// O corpo de colisão é só a área dos pés (círculo pequeno na base do quadro 32x48).
export const PROTAGONISTA = {
  aceleracao: 1400,
  atrito: 1600,
  velocidadeMax: 110,
  raioColisao: 6,
  centroPesY: 41, // linha do quadro onde fica o centro do círculo dos pés
  velocidadeMinAnimacao: 10,
  distanciaInicio: 80, // abaixo do Byte, quando o mapa não tem spawn_protagonista
};
