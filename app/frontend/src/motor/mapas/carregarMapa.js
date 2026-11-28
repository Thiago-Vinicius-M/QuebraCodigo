import { PROFUNDIDADE, TEXTURAS, TILED } from "../constantes.js";

// A sombra de cada objeto ocupa até 5 px à direita e embaixo da tela do sprite (ver assets/oficina/LEIAME.md).
const MARGEM_SOMBRA = 5;
// Parte de cima do sprite que não bloqueia: o Byte pode passar "atrás" dela (tampo e face alta dos móveis).
// Limitada a 8 px: atrás de um objeto, o Byte (corpo de 20 px acima da base de colisão) continua com a tela e
// a antena visíveis acima dele.
const FRACAO_SEM_COLISAO = 0.4;
const SEM_COLISAO_MAX = 8;

// Monta um mapa do Tiled exportado em JSON com os tilesets embutidos: camadas de chão e paredes,
// objetos como sprites do atlas, corpos de colisão na base dos objetos, início do Byte e zonas de interação.
export function carregarMapa(cena, chave) {
  const mapa = cena.make.tilemap({ key: chave });
  const tileset = mapa.addTilesetImage(TILED.tilesetTiles, TEXTURAS.oficinaTiles);

  mapa.createLayer(TILED.camadaChao, tileset).setDepth(PROFUNDIDADE.chao);
  const paredes = mapa.createLayer(TILED.camadaParedes, tileset).setDepth(PROFUNDIDADE.paredes);
  paredes.setCollisionByProperty({ colide: true });

  const solidos = cena.physics.add.staticGroup();
  const objetos = criarObjetos(cena, mapa, chave);
  for (const sprite of objetos) {
    const esquerda = sprite.x - sprite.displayOriginX;
    const base = sprite.y - sprite.displayOriginY + sprite.displayHeight;
    // Objetos sem colisão são rentes ao chão ou presos à parede (estação de recarga, luminárias): ficam sempre sob o Byte.
    if (!sprite.getData("colide")) {
      sprite.setDepth(PROFUNDIDADE.decalques);
      continue;
    }
    sprite.setDepth(base - MARGEM_SOMBRA);

    const largura = sprite.displayWidth - MARGEM_SOMBRA;
    const semColisao = Math.min(Math.round(sprite.displayHeight * FRACAO_SEM_COLISAO), SEM_COLISAO_MAX);
    const altura = Math.max(8, sprite.displayHeight - semColisao - MARGEM_SOMBRA);
    solidos.add(cena.add.zone(esquerda, base - MARGEM_SOMBRA - altura, largura, altura).setOrigin(0));
  }

  const marcadores = mapa.getObjectLayer(TILED.camadaMarcadores)?.objects ?? [];
  const inicio = marcadores.find((o) => o.name === TILED.inicioByte);
  const inicioProtagonista = marcadores.find((o) => o.name === TILED.inicioProtagonista);
  const zonas = marcadores
    .filter((o) => o.name === TILED.zonaInteracao)
    .map((o) => ({ ...propriedades(o), x: o.x, y: o.y, largura: o.width, altura: o.height }));

  // Pontos nomeados (marcadores sem área): posições usadas pelos roteiros das lições.
  const pontos = Object.fromEntries(marcadores.filter((o) => o.point && o.name).map((o) => [o.name, { x: o.x, y: o.y }]));

  return {
    mapa,
    objetos,
    pontos,
    largura: mapa.widthInPixels,
    altura: mapa.heightInPixels,
    paredes,
    solidos,
    inicio: inicio ? { x: inicio.x, y: inicio.y } : { x: mapa.widthInPixels / 2, y: mapa.heightInPixels / 2 },
    inicioProtagonista: inicioProtagonista ? { x: inicioProtagonista.x, y: inicioProtagonista.y } : null,
    zonas,
  };
}

// O Phaser não guarda as propriedades dos tiles de um tileset de coleção; elas são lidas do JSON em cache.
// O frame do atlas tem o mesmo nome do PNG individual referenciado pelo tileset.
function criarObjetos(cena, mapa, chave) {
  const camada = mapa.getObjectLayer(TILED.camadaObjetos);
  if (!camada) return [];

  const json = cena.cache.tilemap.get(chave).data;
  const configs = [];
  const porFrame = new Map();
  for (const tileset of json.tilesets) {
    for (const tile of tileset.tiles ?? []) {
      if (!tile.image) continue;
      const frame = tile.image.split("/").pop();
      configs.push({ gid: tileset.firstgid + tile.id, key: TEXTURAS.oficinaObjetos, frame });
      porFrame.set(frame, propriedades(tile));
    }
  }

  const sprites = mapa.createFromObjects(TILED.camadaObjetos, configs);
  for (const sprite of sprites) {
    const tile = porFrame.get(sprite.frame.name) ?? {};
    sprite.setData("colide", tile.colide ?? true);
    sprite.setData("nome", tile.nome ?? sprite.name);
  }
  return sprites;
}

function propriedades(objeto) {
  return Object.fromEntries((objeto.properties ?? []).map((p) => [p.name, p.value]));
}
