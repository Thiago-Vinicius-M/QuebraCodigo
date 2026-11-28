import * as Phaser from "phaser";
import { BYTE, TEXTURAS } from "../constantes.js";
import { chaveAnimacaoByte } from "../animacoes/byteAnimacoes.js";
import { aplicarMovimentoRodas, configurarCorpoRodas } from "../sistemas/movimentoRodas.js";
import { SEM_DIRECAO, escolherDirecao } from "../sistemas/direcaoVisual.js";
import { direcaoDe, tocar, tweenAte } from "../sistemas/encenacao.js";

export default class Byte extends Phaser.Physics.Arcade.Sprite {
  // controles pode ser null: o Byte fica parado (na lição, a roda dele não responde ao processador).
  constructor(cena, x, y, controles = null) {
    super(cena, x, y, TEXTURAS.byte, 0);
    cena.add.existing(this);
    cena.physics.add.existing(this);

    // Corpo circular e centralizado: colide igual em qualquer direção.
    const raio = BYTE.raioColisao;
    this.setCircle(raio, this.width / 2 - raio, this.height / 2 - raio);
    configurarCorpoRodas(this.body, BYTE);

    this.direcao = "baixo";
    this.interagindo = false;
    // Danificado: parado, mostra o cabo solto e as faíscas em vez da animação normal.
    this.danificado = false;
    // Em cena: o roteiro controla posição e animação; o laço de atualização não mexe no visual.
    this.emCena = false;
    // Profundidade mínima: em cima de um móvel (a plataforma de reparos), o Byte precisa ficar na frente dele.
    this.profundidadeMinima = -Infinity;
    this.setControles(controles);
    this.play(chaveAnimacaoByte("parado", this.direcao));
  }

  // Sem controles o corpo vira obstáculo fixo: o protagonista esbarra nele em vez de empurrá-lo.
  setControles(controles) {
    this.controles = controles;
    this.body.setImmovable(!controles);
    this.body.pushable = !!controles;
    return this;
  }

  setDanificado(danificado) {
    this.danificado = danificado;
    return this;
  }

  atualizar() {
    if (!this.emCena) {
      aplicarMovimentoRodas(this.body, this.controles?.direcao() ?? SEM_DIRECAO, BYTE);
      this.atualizarVisual();
    }
    // Mesma regra dos objetos do mapa (profundidade = y da base): passa atrás do que está mais embaixo na tela.
    this.setDepth(Math.max(this.y + BYTE.raioColisao, this.profundidadeMinima));
  }

  // Reação curta (interagindo, confuso); o movimento continua, só a animação muda até terminar.
  reagir(estado = "interagindo") {
    this.interagindo = true;
    this.play(chaveAnimacaoByte(estado, this.direcao));
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.interagindo = false;
    });
  }

  atualizarVisual() {
    const { x: vx, y: vy } = this.body.velocity;
    const rapidez = Math.hypot(vx, vy);
    const andando = rapidez >= BYTE.velocidadeMinAnimacao;

    if (andando) {
      this.direcao = escolherDirecao(this.direcao, vx, vy);
      // O quadro "lado" olha para a direita; parado, mantém o lado para onde estava indo.
      this.setFlipX(this.direcao === "lado" && vx < 0);
    }
    if (this.interagindo) return;

    const estado = andando ? "rodando" : this.danificado ? "danificado" : "parado";
    this.anims.timeScale = andando ? rapidez / BYTE.velocidadeMax : 1;
    this.play(chaveAnimacaoByte(estado, this.direcao), true);
  }

  // --- roteiro -------------------------------------------------------------------------------------------

  virar(direcao, esquerda = false) {
    this.direcao = direcao;
    this.setFlipX(direcao === "lado" && esquerda);
    return this;
  }

  // Toca um estado na direção atual; resolve no fim (estados em laço resolvem na hora).
  encenar(estado) {
    return tocar(this, chaveAnimacaoByte(estado, this.direcao));
  }

  // Estado de repouso conforme o defeito: faíscas enquanto danificado.
  repousar() {
    this.play(chaveAnimacaoByte(this.danificado ? "danificado" : "parado", this.direcao), true);
  }

  // Roda até (x, y) virado para o destino. ré = anda de costas (mantém a direção atual).
  async rodarAte(x, y, { velocidade = 64, re = false } = {}) {
    this.emCena = true;
    if (!re) this.virar(direcaoDe(x - this.x, y - this.y), x < this.x);
    this.play(chaveAnimacaoByte("rodando", this.direcao), true);
    if (re) this.anims.reverse();
    await tweenAte(this.scene, this, x, y, velocidade);
    this.repousar();
  }
}
