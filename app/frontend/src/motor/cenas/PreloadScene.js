import * as Phaser from "phaser";
import { CENAS, MAPAS, TEXTURAS } from "../constantes.js";
import { criarAnimacoesByte } from "../animacoes/byteAnimacoes.js";
import { criarAnimacoesProtagonista } from "../animacoes/protagonistaAnimacoes.js";
import byteUrl from "../assets/byte/spritesheet/byte_spritesheet.png?url";
import protagonistaUrl from "../assets/protagonista/spritesheet/protagonista_spritesheet.png?url";
import tilesheetUrl from "../assets/oficina/tilesheet/oficina_tilesheet.png?url";
import spritesheetUrl from "../assets/oficina/spritesheet/oficina_spritesheet.png?url";
import spritesheetXmlUrl from "../assets/oficina/spritesheet/oficina_spritesheet.xml?url";
import mapaOficinaUrl from "../assets/mapas/laboratorio/oficina.tmj?url";
import mapaSalaRecargaUrl from "../assets/mapas/laboratorio/sala-recarga.tmj?url";
import mapaBaiaReparosUrl from "../assets/mapas/laboratorio/baia-reparos.tmj?url";
import { URLS_PROPS } from "../licao/props.js";
import { FOLHAS_FIGURANTES } from "../licao/figurantes.js";
import { carregarCheckpoint } from "../licao/checkpoint.js";
import mapaOficinaAto2Url from "../assets/mapas/laboratorio/oficina-ato2.tmj?url";

// Carrega tudo o que as cenas jogáveis usam.
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super(CENAS.preload);
  }

  preload() {
    this.load.spritesheet(TEXTURAS.byte, byteUrl, { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet(TEXTURAS.protagonista, protagonistaUrl, { frameWidth: 32, frameHeight: 48 });
    this.load.image(TEXTURAS.oficinaTiles, tilesheetUrl);
    this.load.atlasXML(TEXTURAS.oficinaObjetos, spritesheetUrl, spritesheetXmlUrl);
    this.load.tilemapTiledJSON(MAPAS.oficina, mapaOficinaUrl);
    this.load.tilemapTiledJSON(MAPAS.salaRecarga, mapaSalaRecargaUrl);
    this.load.tilemapTiledJSON(MAPAS.baiaReparos, mapaBaiaReparosUrl);
    this.load.tilemapTiledJSON(MAPAS.oficinaAto2, mapaOficinaAto2Url);
    for (const [chave, url] of Object.entries(URLS_PROPS)) this.load.image(chave, url);
    for (const f of FOLHAS_FIGURANTES) this.load.spritesheet(f.chave, f.url, { frameWidth: f.l, frameHeight: f.a });
  }

  create() {
    criarAnimacoesByte(this.anims);
    criarAnimacoesProtagonista(this.anims);
    // "?cena=oficina" abre a oficina livre (andar com o teclado); "?ato=3" força um ato (testes).
    // Sem parâmetro, continua do checkpoint salvo (ato em que o aluno parou).
    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get("cena") === "oficina") this.scene.start(CENAS.oficina);
    else if (parametros.get("ato")) this.scene.start(CENAS.licao, { roteiro: `ato${parametros.get("ato")}` });
    else carregarCheckpoint().then((ponto) => this.scene.start(CENAS.licao, ponto));
  }
}
