import * as Phaser from "phaser";
import { CENAS, MAPAS, PROFUNDIDADE, PROTAGONISTA } from "../constantes.js";
import { carregarMapa } from "../mapas/carregarMapa.js";
import Byte from "../entidades/Byte.js";
import Protagonista from "../entidades/Protagonista.js";
import { criarControles } from "../sistemas/controles.js";
import { configurarCamera } from "../sistemas/camera.js";
import { criarInteracoes } from "../sistemas/interacoes.js";
import { EVENTOS, eventos } from "../eventos.js";

const ESTILO_HUD = {
  fontFamily: "monospace",
  fontSize: "12px",
  color: "#e5e7eb",
  backgroundColor: "#081028dd",
  padding: { x: 6, y: 4 },
};
const DURACAO_MENSAGEM = 3500;

// Textos provisórios até o roteiro da lição existir.
const ZONA_BYTE = { id: "byte", mensagem: "Byte: Minha roda não responde ao processador... você pode me ajudar?" };
const MENSAGEM_ESBARRAO = "Ei! ...Um robô no meio do caminho?";

export default class OficinaScene extends Phaser.Scene {
  constructor() {
    super(CENAS.oficina);
  }

  create() {
    const sala = carregarMapa(this, MAPAS.oficina);
    this.physics.world.setBounds(0, 0, sala.largura, sala.altura);

    const controles = criarControles(this);
    this.controles = controles;

    // O Byte começa danificado na estação de recarga; quem anda é o protagonista.
    this.byte = new Byte(this, sala.inicio.x, sala.inicio.y).setDanificado(true);
    const pes = sala.inicioProtagonista ?? { x: sala.inicio.x, y: sala.inicio.y + PROTAGONISTA.distanciaInicio };
    this.protagonista = new Protagonista(this, pes.x, pes.y - (PROTAGONISTA.centroPesY - 24), controles);
    this.ativo = this.protagonista;

    for (const personagem of [this.byte, this.protagonista]) {
      this.physics.add.collider(personagem, sala.paredes);
      this.physics.add.collider(personagem, sala.solidos);
    }
    this.esbarrou = false;
    this.physics.add.collider(this.protagonista, this.byte, () => this.aoEsbarrar());

    configurarCamera(this, this.ativo, sala.largura, sala.altura);

    // Zona em volta do Byte (vem antes das zonas do mapa: a estação de recarga fica embaixo dele).
    const zonaByte = { ...ZONA_BYTE, x: this.byte.x - 20, y: this.byte.y - 16, largura: 40, altura: 40 };
    const posicaoAtiva = () => (this.ativo === this.protagonista ? this.protagonista.pes : this.byte);
    this.interacoes = criarInteracoes(posicaoAtiva, [zonaByte, ...sala.zonas], controles);

    // Tab alterna quem o teclado controla (para testar o Byte enquanto a lição não tem roteiro).
    const tab = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    tab.on("down", () => this.alternarControle());

    this.criarHud();
  }

  update() {
    this.byte.atualizar();
    this.protagonista.atualizar();
    this.interacoes.atualizar();
  }

  alternarControle() {
    const paraByte = this.ativo === this.protagonista;
    this.ativo = paraByte ? this.byte : this.protagonista;
    this.byte.setControles(paraByte ? this.controles : null).setDanificado(!paraByte);
    this.protagonista.setControles(paraByte ? null : this.controles);
    this.cameras.main.startFollow(this.ativo, true, 0.12, 0.12);
  }

  aoEsbarrar() {
    if (this.esbarrou || this.ativo !== this.protagonista) return;
    this.esbarrou = true;
    this.protagonista.olharPara(this.byte.x, this.byte.y);
    this.protagonista.reagir("surpreso");
    this.mostrarMensagem?.(MENSAGEM_ESBARRAO);
  }

  criarHud() {
    const { width, height } = this.scale;
    const fixo = (objeto) => objeto.setScrollFactor(0).setDepth(PROFUNDIDADE.hud);

    fixo(this.add.text(8, 8, "Setas ou WASD: mover   E: interagir   Tab: trocar personagem", ESTILO_HUD));
    const dica = fixo(this.add.text(width / 2, height - 48, "E: interagir", ESTILO_HUD).setOrigin(0.5).setVisible(false));
    const mensagem = fixo(
      this.add
        .text(width / 2, height - 20, "", { ...ESTILO_HUD, color: "#30f8f8", wordWrap: { width: width - 48 } })
        .setOrigin(0.5)
        .setVisible(false),
    );
    let temporizador = null;

    this.mostrarMensagem = (texto) => {
      mensagem.setText(texto ?? "").setVisible(!!texto);
      temporizador?.remove();
      temporizador = this.time.delayedCall(DURACAO_MENSAGEM, () => mensagem.setVisible(false));
    };

    const aoMudarZona = (zona) => {
      dica.setVisible(!!zona);
      if (!zona) mensagem.setVisible(false);
    };
    const aoInteragir = ({ id, mensagem: texto }) => {
      if (this.ativo === this.protagonista) {
        if (id === ZONA_BYTE.id) {
          this.protagonista.olharPara(this.byte.x, this.byte.y);
          this.byte.reagir("confuso");
        }
        this.protagonista.reagir("interagindo");
      } else {
        this.byte.reagir();
      }
      this.mostrarMensagem(texto);
    };

    // O canal de eventos é do módulo e sobrevive à cena: tira os ouvintes ao encerrar para não acumular.
    eventos.on(EVENTOS.zonaAtual, aoMudarZona);
    eventos.on(EVENTOS.interacao, aoInteragir);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      eventos.off(EVENTOS.zonaAtual, aoMudarZona);
      eventos.off(EVENTOS.interacao, aoInteragir);
    });
  }
}
