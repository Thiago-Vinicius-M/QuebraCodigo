import * as Phaser from "phaser";
import { PROTAGONISTA, TEXTURAS } from "../constantes.js";
import { chaveAnimacaoProtagonista } from "../animacoes/protagonistaAnimacoes.js";
import { aplicarMovimentoRodas, configurarCorpoRodas } from "../sistemas/movimentoRodas.js";
import { SEM_DIRECAO, escolherDirecao } from "../sistemas/direcaoVisual.js";
import { direcaoDe, tocar, tweenAte } from "../sistemas/encenacao.js";

// A pessoa que esbarra no Byte. Quadro 32x48 com os pés na base; x e y do sprite são o centro do quadro, e o
// corpo de colisão é um círculo pequeno nos pés (passa "atrás" do tampo dos móveis, como o Byte).
export default class Protagonista extends Phaser.Physics.Arcade.Sprite {
  constructor(cena, x, y, controles = null) {
    super(cena, x, y, TEXTURAS.protagonista, 0);
    cena.add.existing(this);
    cena.physics.add.existing(this);

    const r = PROTAGONISTA.raioColisao;
    this.setCircle(r, this.width / 2 - r, PROTAGONISTA.centroPesY - r);
    // Mesmo modelo de aceleração e atrito das rodas, com valores de quem anda a pé.
    configurarCorpoRodas(this.body, PROTAGONISTA);

    this.controles = controles;
    this.direcao = "baixo";
    this.reagindo = false;
    // Em cena: o roteiro controla posição e animação; o laço de atualização não mexe no visual.
    this.emCena = false;
    this.play(chaveAnimacaoProtagonista("parado", this.direcao));
  }

  setControles(controles) {
    this.controles = controles;
    return this;
  }

  // Centro dos pés: ponto usado pelas zonas de interação e pela profundidade.
  get pes() {
    return { x: this.x, y: this.y - this.height / 2 + PROTAGONISTA.centroPesY };
  }

  atualizar() {
    if (!this.emCena) {
      aplicarMovimentoRodas(this.body, this.controles?.direcao() ?? SEM_DIRECAO, PROTAGONISTA);
      this.atualizarVisual();
    }
    this.setDepth(this.pes.y + PROTAGONISTA.raioColisao);
  }

  reagir(estado = "interagindo") {
    this.reagindo = true;
    this.play(chaveAnimacaoProtagonista(estado, this.direcao));
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.reagindo = false;
    });
  }

  // Vira para um ponto (ex.: o Byte) sem andar.
  olharPara(x, y) {
    const dx = x - this.x, dy = y - this.pes.y;
    this.direcao = Math.abs(dx) > Math.abs(dy) ? "lado" : dy > 0 ? "baixo" : "cima";
    this.setFlipX(this.direcao === "lado" && dx < 0);
  }

  atualizarVisual() {
    const { x: vx, y: vy } = this.body.velocity;
    const andando = Math.hypot(vx, vy) >= PROTAGONISTA.velocidadeMinAnimacao;
    if (andando) {
      this.direcao = escolherDirecao(this.direcao, vx, vy);
      this.setFlipX(this.direcao === "lado" && vx < 0);
    }
    if (this.reagindo) return;
    this.play(chaveAnimacaoProtagonista(andando ? "andando" : "parado", this.direcao), true);
  }

  // --- roteiro -------------------------------------------------------------------------------------------

  // Posiciona pelos pés (os pontos do mapa marcam onde os pés ficam).
  colocarPes(x, y) {
    this.setPosition(x, y - (PROTAGONISTA.centroPesY - this.height / 2));
    return this;
  }

  virar(direcao, esquerda = false) {
    this.direcao = direcao;
    this.setFlipX(direcao === "lado" && esquerda);
    return this;
  }

  encenar(estado) {
    return tocar(this, chaveAnimacaoProtagonista(estado, this.direcao));
  }

  repousar() {
    this.play(chaveAnimacaoProtagonista("parado", this.direcao), true);
  }

  // Anda até os pés ficarem em (x, y), virado para o destino.
  async andarAte(x, y, { velocidade = 70 } = {}) {
    this.emCena = true;
    const destinoY = y - (PROTAGONISTA.centroPesY - this.height / 2);
    this.virar(direcaoDe(x - this.x, destinoY - this.y), x < this.x);
    this.play(chaveAnimacaoProtagonista("andando", this.direcao), true);
    await tweenAte(this.scene, this, x, destinoY, velocidade);
    this.repousar();
  }
}
