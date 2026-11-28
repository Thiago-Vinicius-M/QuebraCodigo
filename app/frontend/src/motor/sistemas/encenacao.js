import * as Phaser from "phaser";

// Peças comuns das cenas roteirizadas: movimento por tween (sem física), direção do quadro e esperas.
// Tudo devolve Promise, para o diretor encadear as ações com await.

export function direcaoDe(dx, dy) {
  return Math.abs(dx) > Math.abs(dy) ? "lado" : dy > 0 ? "baixo" : "cima";
}

// Move o objeto até (x, y) em linha reta, com velocidade constante em px/s.
export function tweenAte(cena, alvo, x, y, velocidade, ease = "Linear") {
  const distancia = Phaser.Math.Distance.Between(alvo.x, alvo.y, x, y);
  if (distancia < 0.5) return Promise.resolve();
  return new Promise((resolve) => {
    cena.tweens.add({ targets: alvo, x, y, duration: (distancia / velocidade) * 1000, ease, onComplete: resolve });
  });
}

// Toca uma animação e resolve quando ela termina (animações em laço resolvem na hora).
export function tocar(sprite, chave) {
  sprite.play(chave);
  const anim = sprite.anims.currentAnim;
  if (!anim || anim.repeat === -1) return Promise.resolve();
  return new Promise((resolve) => sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + chave, () => resolve()));
}

export function esperar(cena, ms) {
  return new Promise((resolve) => cena.time.delayedCall(ms, resolve));
}
