import * as Phaser from "phaser";
import { CENAS } from "../constantes.js";
import { carregarMapa } from "../mapas/carregarMapa.js";
import Byte from "../entidades/Byte.js";
import Protagonista from "../entidades/Protagonista.js";
import { criarEfeitos, CORES_EFEITO } from "../sistemas/efeitos.js";
import { criarGrade, rotuloBloco } from "../sistemas/grade.js";
import { executarPasso, executarRoteiro } from "../licao/diretor.js";
import { ponteUi } from "../licao/ponteUi.js";
import { ATO1 } from "../licao/ato1.js";
import { ATO2 } from "../licao/ato2.js";
import { ATO3 } from "../licao/ato3.js";
import { UI, eventos, EVENTOS } from "../eventos.js";
import { salvarCheckpoint } from "../licao/checkpoint.js";
import { acompanharFocoRetrato } from "../sistemas/telaRetrato.js";

const ROTEIROS = { ato1: ATO1, ato2: ATO2, ato3: ATO3 };

// Cena de lição: carrega o mapa do roteiro, coloca o Byte e o Lito, liga os efeitos e entrega tudo ao diretor.
// Não há controle de teclado aqui: o aluno age só pela interface (falas e terminal).
export default class LicaoScene extends Phaser.Scene {
  constructor() {
    super(CENAS.licao);
  }

  init(dados) {
    this.chaveRoteiro = ROTEIROS[dados?.roteiro] ? dados.roteiro : "ato1";
    this.roteiro = ROTEIROS[this.chaveRoteiro];
    // Conceitos aprendidos nos atos anteriores seguem para o resumo do fim da lição.
    this.conceitosAnteriores = dados?.conceitos ?? [];
  }

  create() {
    const sala = carregarMapa(this, this.roteiro.mapa);
    // Limites da física = mapa (senão o corpo fica preso nos 640x360 da tela em mapas grandes).
    this.physics.world.setBounds(0, 0, sala.largura, sala.altura);
    const camera = this.cameras.main;
    camera.setBounds(0, 0, sala.largura, sala.altura);
    camera.centerOn(sala.largura / 2, sala.altura / 2);
    camera.fadeIn(700, 0, 0, 0);
    // Celular em pé: a câmera volta a acompanhar os atores a cada ato (ver sistemas/telaRetrato.js).
    this.__focoRetratoLigado = false;
    this.__focoRetratoParado = false;
    // Checkpoint: ao começar um ato, ele vira o ponto de retomada se o aluno sair.
    salvarCheckpoint(this.chaveRoteiro, this.conceitosAnteriores);
    eventos.emit(EVENTOS.licaoPronta);

    const efeitos = criarEfeitos(this, { largura: sala.largura, altura: sala.altura });
    efeitos.luzesDosObjetos(sala.objetos);

    const inicio = sala.pontos.spawn_byte ?? sala.inicio;
    this.byte = new Byte(this, inicio.x, inicio.y);
    this.lito = new Protagonista(this, inicio.x, inicio.y + 64);
    // Luz da antena e da tela do Byte, que acompanha ele.
    this.luzByte = efeitos.luz(this.byte.x, this.byte.y, 46, CORES_EFEITO.ciano, 0.35);

    const ctx = {
      cena: this,
      atores: { byte: this.byte, lito: this.lito },
      byte: this.byte,
      lito: this.lito,
      pontos: sala.pontos,
      grade: criarGrade(sala),
      efeitos,
      ui: ponteUi,
      conceitos: [...this.conceitosAnteriores],
      marcas: [],
      sala,
      figurantes: [],
      destinos: {},
      cliqueMapa: null, // (alvo) => void; o ato liga quando o aluno pode tocar no mapa
      cancelado: false,
    };

    // Toque no mapa: descobre o que está ali (figurante, móvel ou bloco vazio) e entrega ao ato.
    this.input.on("pointerdown", (ponteiro) => {
      if (!ctx.cliqueMapa) return;
      const { worldX: x, worldY: y } = ponteiro;
      if (x < 0 || y < 0 || x >= sala.largura || y >= sala.altura) return;
      const bloco = ctx.grade.blocoDe(x, y);
      const sob = [...ctx.figurantes, ...sala.objetos]
        .filter((s) => s.visible && s.getBounds().contains(x, y))
        .sort((a, b) => b.depth - a.depth)[0];
      ctx.cliqueMapa({
        tipo: sob ? (ctx.figurantes.includes(sob) ? "figurante" : "objeto") : "bloco",
        nome: sob?.getData("nome") ?? null,
        sprite: sob ?? null,
        rotulo: rotuloBloco(bloco.c, bloco.r),
        ...bloco,
        x,
        y,
      });
    });
    ctx.executar = (passo) => executarPasso(passo, ctx);

    // Ao reiniciar ou sair, o roteiro em andamento para e as esperas pendentes da interface são descartadas.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      ctx.cancelado = true;
      ctx.faiscas?.parar();
      for (const evento of [UI.tituloOk, UI.falaOk, UI.conceitoOk, UI.escolhaOk, UI.terminalExecutar, UI.terminalPeca, UI.reiniciar]) eventos.removeAllListeners(evento);
      ponteUi.aviso(null);
      ponteUi.fecharFala();
      ponteUi.fecharTerminal();
    });

    this.roteiro.preparar?.(ctx);
    executarRoteiro(this.roteiro.passos, ctx).then(() => {
      if (ctx.cancelado) return;
      // Lição contínua: ato 1 → ato 2 → ato 3. No fim, "Ver de novo" recomeça do ato 1.
      const proximo = this.roteiro.proximo;
      // Ato concluído: registra já (antes do fade), para quem sair agora voltar no próximo ato.
      if (proximo) salvarCheckpoint(proximo, ctx.conceitos);
      this.cameras.main.fadeOut(800, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () =>
        this.scene.restart(proximo ? { roteiro: proximo, conceitos: ctx.conceitos } : { roteiro: "ato1" }),
      );
    });
  }

  update() {
    this.byte.atualizar();
    this.lito.atualizar();
    acompanharFocoRetrato(this, [this.byte, this.lito]);
    this.luzByte.setPosition(this.byte.x, this.byte.y - 6).setAlpha(this.byte.isTinted ? 0.05 : 0.35);
  }
}
