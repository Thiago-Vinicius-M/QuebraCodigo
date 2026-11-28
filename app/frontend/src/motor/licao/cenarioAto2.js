// Ato 2: profundidade da oficina. Tudo aqui é decoração desenhada por código (sem novos PNGs):
// zonas pintadas no chão, histórias no ambiente (óleo, caixa caída, post-it, quadro de avisos) e
// camadas acima da cena (passarela com robô e cabos) com paralaxe leve.
import * as Phaser from "phaser";

const CHAO = 2; // acima do piso, abaixo dos móveis (profundidade dos móveis = y da base)
const ALTO = 6000; // acima de tudo, abaixo da interface

function texto(cena, x, y, conteudo, { tam = 16, cor = "#ffd166", escala = 0.5, prof = CHAO, alpha = 1 } = {}) {
  return cena.add
    .text(x, y, conteudo, { fontFamily: "monospace", fontSize: `${tam}px`, fontStyle: "bold", color: cor })
    .setOrigin(0.5).setScale(escala).setDepth(prof).setAlpha(alpha);
}

// Zonas da oficina pintadas no chão: deixam claro o que é cada área.
function zonas(cena) {
  const g = cena.add.graphics().setDepth(CHAO);
  const zona = (x, y, l, a, cor, rotulo) => {
    g.lineStyle(2, cor, 0.35);
    for (let i = 0; i < l; i += 12) g.lineBetween(x + i, y, x + Math.min(i + 6, l), y).lineBetween(x + i, y + a, x + Math.min(i + 6, l), y + a);
    for (let i = 0; i < a; i += 12) g.lineBetween(x, y + i, x, y + Math.min(i + 6, a)).lineBetween(x + l, y + i, x + l, y + Math.min(i + 6, a));
    texto(cena, x + l / 2, y + a - 10, rotulo, { cor: Phaser.Display.Color.IntegerToColor(cor).rgba, alpha: 0.55 });
  };
  zona(40, 470, 210, 300, 0xb28cff, "DESCANSO");
  zona(40, 140, 330, 260, 0x30f8f8, "BANCADAS");
  zona(990, 690, 250, 230, 0xffb45a, "ENERGIA");
  zona(700, 470, 260, 110, 0x7cff9a, "ESTOQUE");
  // faixa de pedestre amarela em frente à porta da oficina
  g.fillStyle(0xffd166, 0.18);
  for (let i = 0; i < 5; i++) g.fillRect(560 + i * 26, 150, 14, 34);
}

// Manchas de óleo: escuras, com um brilho de reflexo.
function oleo(cena, x, y, l = 26) {
  const g = cena.add.graphics().setDepth(CHAO);
  g.fillStyle(0x03050b, 0.6).fillEllipse(x, y, l, l * 0.55);
  g.fillStyle(0x03050b, 0.5).fillEllipse(x + l * 0.45, y + 4, l * 0.45, l * 0.25);
  g.fillStyle(0x6a7cff, 0.18).fillEllipse(x - l * 0.15, y - 2, l * 0.35, l * 0.12);
}

export function montarCenarioAto2(ctx) {
  const { cena, sala, grade } = ctx;
  zonas(cena);
  for (const [x, y, l] of [[300, 870, 30], [470, 700, 22], [1010, 640, 34], [760, 420, 20], [180, 560, 18], [900, 300, 26]]) oleo(cena, x, y, l);

  // Caixa caída perto do gerador (mesma imagem das caixas do mapa, tombada).
  const modelo = sala.objetos.find((s) => /caixaLaranja/.test(s.frame?.name ?? ""));
  if (modelo) {
    cena.add.image(966, 890, modelo.texture.key, modelo.frame.name).setAngle(-78).setDepth(890);
    const b = grade.blocoDe(966, 880);
    grade.bloquear(b.c, b.r);
    oleo(cena, 990, 905, 16);
  }

  // Post-it no gerador.
  const postit = cena.add.graphics().setDepth(905);
  postit.fillStyle(0xffe066, 1).fillRect(1062, 790, 22, 18);
  postit.fillStyle(0xd6b84a, 1).fillRect(1062, 805, 22, 3);
  texto(cena, 1073, 798, "NÃO\nMEXA!", { tam: 14, cor: "#5a3b00", escala: 0.32, prof: 906 });

  // Quadro de avisos na parede de cima: funcionário do mês.
  const q = cena.add.graphics().setDepth(140);
  q.fillStyle(0x6b4a2b, 1).fillRect(458, 58, 76, 50);
  q.lineStyle(2, 0x3a2614, 1).strokeRect(458, 58, 76, 50);
  q.fillStyle(0xf2f2e6, 1).fillRect(466, 64, 34, 38);
  q.fillStyle(0xffe066, 1).fillRect(506, 66, 22, 16);
  q.fillStyle(0x9ff, 1).fillRect(508, 88, 20, 12);
  texto(cena, 483, 68, "FUNC. DO MÊS", { tam: 12, cor: "#222", escala: 0.3, prof: 141 });
  cena.add.image(483, 88, "fig-robo_verde", 0).setScale(0.6).setDepth(141);
  texto(cena, 483, 98, "TYBE", { tam: 12, cor: "#0a6", escala: 0.35, prof: 141 });

  // Passarela suspensa com um robô passando (paralaxe: anda um pouco mais rápido que o chão).
  const passarela = cena.add.graphics().setDepth(ALTO).setScrollFactor(1.12);
  const yP = 330;
  passarela.fillStyle(0x070a16, 0.78).fillRect(-200, yP, 1800, 22);
  passarela.lineStyle(2, 0x1d2a52, 1).lineBetween(-200, yP - 10, 1600, yP - 10).lineBetween(-200, yP, 1600, yP);
  for (let x = -200; x < 1600; x += 28) passarela.lineBetween(x, yP - 10, x, yP);
  passarela.fillStyle(0x30f8f8, 0.5);
  for (let x = -180; x < 1600; x += 160) passarela.fillRect(x, yP + 18, 6, 2);
  const roboAlto = cena.add.sprite(-100, yP - 6, "fig-robo_laranja").setDepth(ALTO + 1).setScrollFactor(1.12).setTint(0x8090c0);
  if (cena.anims.exists("fig-robo_laranja-andando-lado")) roboAlto.play("fig-robo_laranja-andando-lado");
  cena.tweens.add({ targets: roboAlto, x: 1500, duration: 26000, repeat: -1, repeatDelay: 4000 });

  // Cabos pendurados do teto (paralaxe mais forte = mais perto da câmera).
  const cabos = cena.add.graphics().setDepth(ALTO + 2).setScrollFactor(1.25);
  const cabo = (x1, x2, y, queda, cor, larg) => {
    const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x1, y), new Phaser.Math.Vector2((x1 + x2) / 2, y + queda), new Phaser.Math.Vector2(x2, y));
    cabos.lineStyle(larg, cor, 0.9);
    curva.draw(cabos, 32);
  };
  cabo(-100, 500, 120, 90, 0x05070e, 4);
  cabo(300, 900, 100, 120, 0x0a0f1f, 3);
  cabo(800, 1500, 130, 80, 0x05070e, 5);
  cabo(150, 1200, 90, 150, 0x101833, 2);

  // Vapor saindo do gerador.
  cena.add.particles(1100, 740, "fx-ponto", {
    lifespan: 2600,
    speedY: { min: -22, max: -12 },
    speedX: { min: -6, max: 6 },
    scale: { start: 2, end: 7 },
    alpha: { start: 0.22, end: 0 },
    tint: 0xc8d8ff,
    frequency: 140,
  }).setDepth(950);
}
