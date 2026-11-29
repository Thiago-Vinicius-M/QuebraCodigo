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
import { carregarCheckpoint, conceitosSalvos } from "../licao/checkpoint.js";
import { ponteUi } from "../licao/ponteUi.js";
import { EVENTOS, eventos } from "../eventos.js";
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
    else carregarCheckpoint().then((ponto) => this.comecar(ponto));
  }

  // Quem já zerou a lição escolhe por onde rejogar: do começo ou direto num ato (quantas vezes quiser).
  async comecar(ponto) {
    if (!ponto.jaConcluida) {
      this.scene.start(CENAS.licao, ponto);
      return;
    }
    eventos.emit(EVENTOS.licaoPronta); // tira a tela de carregamento para mostrar a escolha
    const atos = [
      { roteiro: "ato1", rotulo: "Do começo · Ato 1: comandos e parâmetros" },
      { roteiro: "ato2", rotulo: "Ato 2: abstração e sequência" },
      { roteiro: "ato3", rotulo: "Ato 3: precisão e ambiguidade" },
    ];
    const continuar = ponto.roteiro !== "ato1" ? [{ roteiro: ponto.roteiro, rotulo: `Continuar de onde parei (${ponto.roteiro.replace("ato", "Ato ")})` }] : [];
    const opcoes = [...continuar, ...atos];
    const i = await ponteUi.escolha({
      rotulo: "REJOGAR",
      titulo: "Por onde você quer começar?",
      texto: "Você já concluiu esta lição. Jogue tudo de novo ou escolha um ato.",
      opcoes: opcoes.map((o, k) => ({ rotulo: o.rotulo, secundaria: k > 0 })),
    });
    const roteiro = opcoes[i].roteiro;
    this.scene.start(CENAS.licao, { roteiro, conceitos: conceitosSalvos(roteiro) });
  }
}
