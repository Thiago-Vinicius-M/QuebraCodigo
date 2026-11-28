import * as Phaser from "phaser";

// Efeitos visuais das lições: luz ambiente e luzes coloridas, bloom, partículas (faíscas, poeira, explosões),
// blocos acesos com contagem e o "?" de confusão. Tudo é criado em código (sem imagens extras).
//
// Qualidade "alta": bloom e mais partículas (WebGL). "economica": sem pós-processo e menos partículas, para
// aparelhos simples ou para quem pediu menos movimento no sistema. Forçar com ?qualidade=alta|economica.

export const PROF_EFEITOS = { blocos: -0.4, escuro: 5000, particulas: 5002, marcas: 5003 };

// Ganho das luzes no mapa de luz (as forças por objeto ficam numa escala de 0 a 1).
const INTENSIDADE = 1.9;
// Fator da penumbra: < 1 escurece o que a luz não alcança (mais contraste).
const PENUMBRA = 0.9;

const COR = { ciano: 0x30f8f8, cianoMedio: 0x10b0e8, roxo: 0x8256e4, amarelo: 0xffe27a, branco: 0xffffff, vermelho: 0xff5a6a };
export const CORES_EFEITO = COR;

export function detectarQualidade() {
  const pedida = new URLSearchParams(window.location.search).get("qualidade");
  if (pedida === "alta" || pedida === "economica") return pedida;
  const poucoMovimento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const fraco = (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 3;
  return poucoMovimento || fraco ? "economica" : "alta";
}

function criarTexturas(cena) {
  const tex = cena.textures;
  if (!tex.exists("fx-luz")) {
    // Gradiente radial suave; filtro linear para não virar degraus com pixelArt ligado.
    const lado = 128;
    const canvas = tex.createCanvas("fx-luz", lado, lado);
    const ctx = canvas.getContext();
    const g = ctx.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.75)");
    g.addColorStop(0.8, "rgba(255,255,255,0.18)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, lado, lado);
    canvas.refresh();
    canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  if (!tex.exists("fx-ponto")) {
    const g = cena.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff).fillRect(0, 0, 2, 2);
    g.generateTexture("fx-ponto", 2, 2);
    g.destroy();
  }
}

// Luzes padrão por tipo de objeto do mapa (nome do frame do atlas).
const LUZ_POR_OBJETO = [
  [/luminariaParede\.png$/, { dy: 10, raio: 150, cor: COR.cianoMedio, forca: 0.55 }],
  [/pilarLuz\.png$/, { raio: 110, cor: COR.ciano, forca: 0.5 }],
  [/painelLuz\.png$/, { raio: 110, cor: COR.ciano, forca: 0.45 }],
  [/(mesaTerminal|terminalPedestal)\.png$/, { dy: -10, raio: 90, cor: COR.cianoMedio, forca: 0.4 }],
  [/maquinaGerador\.png$/, { dx: -30, raio: 170, cor: 0x2870ff, forca: 0.6 }],
  [/plataformaMontagem\.png$/, { dy: -6, raio: 150, cor: COR.ciano, forca: 0.45 }],
  [/estacaoRecarga\.png$/, { raio: 90, cor: COR.ciano, forca: 0.45 }],
  [/porta\.png$/, { dy: 0, raio: 120, cor: COR.ciano, forca: 0.4 }],
];

export function criarEfeitos(cena, { largura, altura, qualidade = detectarQualidade() }) {
  criarTexturas(cena);
  const alta = qualidade === "alta" && cena.renderer.type === Phaser.WEBGL;

  // Mapa de luz: uma textura do tamanho da sala, preenchida com a cor do ambiente e com as luzes somadas por cima,
  // que depois MULTIPLICA a cena. Assim a luz ilumina as superfícies em vez de virar névoa por cima delas.
  const mapaLuz = cena.add
    .renderTexture(0, 0, largura, altura)
    .setOrigin(0)
    .setBlendMode(Phaser.BlendModes.MULTIPLY)
    .setDepth(PROF_EFEITOS.escuro);
  const ambienteCor = (v) => {
    // Tom azulado no escuro, como nas pranchas.
    const r = Math.round(255 * v * 0.8), g = Math.round(255 * v * 0.86), b = Math.round(255 * Math.min(1, v * 1.08));
    return (r << 16) | (g << 8) | b;
  };
  const estado = { ambiente: 1, apagadas: false };

  // As luzes não entram na lista de exibição: só são desenhadas no mapa de luz. Tweens nelas (alpha, escala,
  // posição) continuam funcionando.
  let luzes = [];
  const luz = (x, y, raio, cor, forca = 0.5) => {
    const img = cena.make.image({ x, y, key: "fx-luz" }, false).setDisplaySize(raio * 2, raio * 2).setTint(cor).setAlpha(forca);
    img.setBlendMode(Phaser.BlendModes.ADD);
    img.forcaBase = forca;
    luzes.push(img);
    return img;
  };
  const redesenhar = () => {
    luzes = luzes.filter((l) => l.scene);
    mapaLuz.clear();
    mapaLuz.fill(ambienteCor(estado.ambiente * PENUMBRA));
    for (const l of luzes) {
      // Sem energia, as luzes do mapa apagam; as de efeito (feixe, faíscas, Byte) continuam.
      if (l.alpha <= 0.01 || (estado.apagadas && l.doMapa)) continue;
      mapaLuz.stamp("fx-luz", null, l.x, l.y, { alpha: Math.min(1, l.alpha * INTENSIDADE), tint: l.tintTopLeft, scale: l.scaleX, blendMode: Phaser.BlendModes.ADD });
    }
  };
  cena.events.on(Phaser.Scenes.Events.POST_UPDATE, redesenhar);
  cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.POST_UPDATE, redesenhar));
  if (alta) cena.cameras.main.postFX.addBloom(0xffffff, 1, 1, 1, 0.75, 4);

  // Poeira luminosa flutuando pela sala.
  const poeira = cena.add.particles(0, 0, "fx-ponto", {
    x: { min: 0, max: largura },
    y: { min: 0, max: altura },
    lifespan: 6000,
    speedX: { min: -4, max: 4 },
    speedY: { min: -8, max: -2 },
    alpha: { onEmit: () => 0, onUpdate: (_p, _k, t) => Math.sin(t * Math.PI) * 0.6 },
    tint: [COR.ciano, COR.cianoMedio],
    blendMode: "ADD",
    frequency: alta ? 160 : 600,
  });
  poeira.setDepth(PROF_EFEITOS.particulas);

  return {
    qualidade: alta ? "alta" : "economica",
    luz,

    luzesDosObjetos(objetos) {
      for (const sprite of objetos) {
        const nome = sprite.frame?.name ?? "";
        const regra = LUZ_POR_OBJETO.find(([padrao]) => padrao.test(nome));
        if (!regra) continue;
        const { dx = 0, dy = 0, raio, cor, forca } = regra[1];
        luz(sprite.x + dx, sprite.y + dy, raio, cor, forca).doMapa = true;
      }
    },

    // Muda o ambiente com transição; tremular = piscadas antes de firmar (luzes voltando).
    ambiente(valor, { duracao = 600, tremular = false } = {}) {
      return new Promise((resolve) => {
        if (tremular) {
          const passos = [valor, estado.ambiente, valor * 0.7, valor];
          cena.time.addEvent({
            delay: 90,
            repeat: passos.length - 1,
            callback: () => {
              estado.ambiente = passos.shift();
              estado.apagadas = estado.ambiente < 0.4;
              if (!passos.length) resolve();
            },
          });
          return;
        }
        if (duracao <= 0) {
          estado.ambiente = valor;
          resolve();
          return;
        }
        cena.tweens.add({ targets: estado, ambiente: valor, duration: duracao, onComplete: resolve });
      });
    },

    // Faíscas irregulares saindo de um ponto do alvo (cabo solto do Byte).
    faiscas(alvo, dx = -4, dy = 8) {
      const emissor = cena.add.particles(0, 0, "fx-ponto", {
        follow: alvo,
        followOffset: { x: dx, y: dy },
        speed: { min: 30, max: 90 },
        angle: { min: 200, max: 340 },
        gravityY: 220,
        lifespan: { min: 180, max: 480 },
        scale: { start: 1, end: 0.2 },
        tint: [COR.amarelo, COR.branco, COR.amarelo, COR.ciano],
        blendMode: "ADD",
        emitting: false,
      });
      emissor.setDepth(PROF_EFEITOS.particulas);
      const brilho = luz(alvo.x + dx, alvo.y + dy, 26, COR.amarelo, 0);
      let ativo = true;
      const estourar = () => {
        if (!ativo) return;
        emissor.explode(Phaser.Math.Between(alta ? 4 : 2, alta ? 10 : 4));
        brilho.setPosition(alvo.x + dx, alvo.y + dy).setAlpha(0.7);
        cena.tweens.add({ targets: brilho, alpha: 0, duration: 220 });
        cena.time.delayedCall(Phaser.Math.Between(250, 1400), estourar);
      };
      estourar();
      return {
        parar() {
          ativo = false;
          brilho.destroy();
          cena.time.delayedCall(600, () => emissor.destroy());
        },
      };
    },

    explosao(x, y, cores = [COR.ciano, COR.branco, COR.roxo]) {
      const emissor = cena.add.particles(x, y, "fx-ponto", {
        speed: { min: 40, max: 160 },
        lifespan: { min: 300, max: 900 },
        scale: { start: 1.5, end: 0 },
        tint: cores,
        blendMode: "ADD",
        emitting: false,
      });
      emissor.setDepth(PROF_EFEITOS.particulas);
      emissor.explode(alta ? 60 : 20);
      const flash = luz(x, y, 90, COR.ciano, 0.9);
      cena.tweens.add({ targets: flash, alpha: 0, scale: flash.scale * 1.6, duration: 700, onComplete: () => flash.destroy() });
      cena.time.delayedCall(1000, () => emissor.destroy());
    },

    // Bloco tracejado (destino previsto): sem número, pulsando de leve.
    tracejarBloco(x, y, lado = 32) {
      const g = cena.add.graphics().setDepth(PROF_EFEITOS.blocos).setBlendMode(Phaser.BlendModes.ADD);
      g.lineStyle(2, COR.ciano, 0.9);
      const m = 4, l = lado - 2 * m, x0 = x - lado / 2 + m, y0 = y - lado / 2 + m;
      for (let i = 0; i < l; i += 6) {
        const f = Math.min(i + 3, l);
        g.lineBetween(x0 + i, y0, x0 + f, y0).lineBetween(x0 + i, y0 + l, x0 + f, y0 + l);
        g.lineBetween(x0, y0 + i, x0, y0 + f).lineBetween(x0 + l, y0 + i, x0 + l, y0 + f);
      }
      cena.tweens.add({ targets: g, alpha: 0.45, yoyo: true, repeat: -1, duration: 700 });
      return g;
    },

    // Holograma do campo de visão do Byte: cada bloco visto ganha moldura ciano e o nome (coluna+linha), aparecendo
    // em onda a partir da origem. blocos = [{ x, y, rotulo, distancia }]. Devolve { destruir, destacar(rotulo) }.
    holograma(blocos, { lado = 32 } = {}) {
      const partes = [];
      const porRotulo = {};
      for (const b of blocos) {
        const g = cena.add.graphics().setDepth(PROF_EFEITOS.blocos).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        g.fillStyle(COR.ciano, 0.12).fillRect(b.x - lado / 2 + 2, b.y - lado / 2 + 2, lado - 4, lado - 4);
        g.lineStyle(1, COR.ciano, 0.8).strokeRect(b.x - lado / 2 + 2, b.y - lado / 2 + 2, lado - 4, lado - 4);
        const txt = cena.add
          .text(b.x, b.y, b.rotulo, { fontFamily: "monospace", fontSize: "20px", fontStyle: "bold", color: "#9ffcff" })
          .setOrigin(0.5).setScale(0.45).setDepth(PROF_EFEITOS.marcas).setAlpha(0);
        const atraso = (b.distancia ?? 0) * 90;
        cena.tweens.add({ targets: [g, txt], alpha: 1, delay: atraso, duration: 220 });
        cena.tweens.add({ targets: g, alpha: 0.55, delay: atraso + 220, yoyo: true, repeat: -1, duration: 900 });
        partes.push(g, txt);
        porRotulo[b.rotulo] = { g, txt, b };
      }
      return {
        destruir: () => partes.forEach((p) => p.destroy()),
        destacar(rotulo) {
          const p = porRotulo[rotulo];
          if (!p) return;
          p.txt.setColor("#ffffff");
          p.g.clear().fillStyle(COR.amarelo, 0.3).fillRect(p.b.x - lado / 2 + 2, p.b.y - lado / 2 + 2, lado - 4, lado - 4);
        },
      };
    },

    // Bloco percorrido: acende com cor, número da contagem e um "plim" de luz.
    acenderBloco(x, y, numero, cor = COR.ciano, lado = 32) {
      const g = cena.add.graphics().setDepth(PROF_EFEITOS.blocos).setBlendMode(Phaser.BlendModes.ADD);
      g.fillStyle(cor, 0.35).fillRect(x - lado / 2 + 3, y - lado / 2 + 3, lado - 6, lado - 6);
      g.lineStyle(2, cor, 1).strokeRect(x - lado / 2 + 3, y - lado / 2 + 3, lado - 6, lado - 6);
      const flash = luz(x, y, 40, cor, 0.8);
      cena.tweens.add({ targets: flash, alpha: 0.15, duration: 400 });
      const partes = [g, flash];
      if (numero != null) {
        const txt = cena.add
          .text(x, y - 2, String(numero), { fontFamily: "monospace", fontSize: "16px", fontStyle: "bold", color: "#ffffff" })
          .setOrigin(0.5)
          .setDepth(PROF_EFEITOS.marcas)
          .setScale(1.6);
        cena.tweens.add({ targets: txt, scale: 1, duration: 220, ease: "Back.Out" });
        partes.push(txt);
      }
      return { destruir: () => partes.forEach((p) => p.destroy()) };
    },

    // "?" amarelo flutuando sobre a cabeça.
    interrogacao(alvo, dy = -30) {
      const txt = cena.add
        .text(alvo.x, alvo.y + dy, "?", { fontFamily: "monospace", fontSize: "22px", fontStyle: "bold", color: "#ffe27a" })
        .setOrigin(0.5)
        .setDepth(PROF_EFEITOS.marcas);
      const brilho = luz(alvo.x, alvo.y + dy, 22, COR.amarelo, 0.5);
      const flutuar = cena.tweens.add({ targets: [txt, brilho], y: `-=4`, yoyo: true, repeat: -1, duration: 500, ease: "Sine.InOut" });
      return {
        destruir() {
          flutuar.stop();
          txt.destroy();
          brilho.destroy();
        },
      };
    },

    // Energia da sala: apaga ou volta piscando, com o ambiente acompanhando.
    async energia(ligada, { ambienteLigado = 0.55, ambienteDesligado = 0.2 } = {}) {
      const alvo = ligada ? ambienteLigado : ambienteDesligado;
      const passos = ligada ? [true, false, true, false, true] : [false, true, false];
      for (const acesa of passos) {
        estado.apagadas = !acesa;
        estado.ambiente = acesa ? alvo : ambienteDesligado;
        await new Promise((r) => cena.time.delayedCall(Phaser.Math.Between(60, 140), r));
      }
      estado.apagadas = !ligada;
      estado.ambiente = alvo;
    },

    // Feixe trator do braço: linha de luz pulsando entre dois pontos. Devolve o objeto para destruir depois.
    feixe(x1, y1, x2, y2, cor = COR.ciano) {
      const g = cena.add.graphics().setDepth(PROF_EFEITOS.particulas).setBlendMode(Phaser.BlendModes.ADD);
      const desenhar = (largura) => {
        g.clear();
        g.lineStyle(largura + 3, cor, 0.25).lineBetween(x1, y1, x2, y2);
        g.lineStyle(largura, cor, 0.9).lineBetween(x1, y1, x2, y2);
        g.lineStyle(1, COR.branco, 1).lineBetween(x1, y1, x2, y2);
      };
      desenhar(2);
      const pulso = { l: 2 };
      const tw = cena.tweens.add({ targets: pulso, l: 4, yoyo: true, repeat: -1, duration: 160, onUpdate: () => desenhar(pulso.l) });
      const brilhos = [luz(x1, y1, 26, cor, 0.7), luz(x2, y2, 26, cor, 0.7)];
      return {
        destruir() {
          tw.stop();
          g.destroy();
          brilhos.forEach((b) => b.destroy());
        },
      };
    },

    // Leva um objeto até (x, y) flutuando, com brilho que o acompanha.
    flutuar(objeto, x, y, duracao = 700) {
      const brilho = luz(objeto.x, objeto.y, 20, COR.ciano, 0.6);
      return new Promise((resolve) => {
        cena.tweens.add({
          targets: objeto,
          x,
          y,
          duration: duracao,
          ease: "Sine.InOut",
          onUpdate: () => brilho.setPosition(objeto.x, objeto.y),
          onComplete: () => {
            brilho.destroy();
            resolve();
          },
        });
      });
    },

    // Brilho estelar rápido num ponto (algo foi pego, encaixado, acendeu).
    cintilar(x, y, cor = COR.branco) {
      const g = cena.add.graphics().setDepth(PROF_EFEITOS.marcas).setBlendMode(Phaser.BlendModes.ADD);
      g.lineStyle(1, cor, 1).lineBetween(x - 7, y, x + 7, y).lineBetween(x, y - 7, x, y + 7);
      g.lineStyle(1, cor, 0.6).lineBetween(x - 3, y - 3, x + 3, y + 3).lineBetween(x - 3, y + 3, x + 3, y - 3);
      const brilho = luz(x, y, 24, cor, 0.8);
      cena.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
      cena.tweens.add({ targets: brilho, alpha: 0, duration: 500, onComplete: () => brilho.destroy() });
    },

    tremer(intensidade = 0.008, duracao = 250) {
      cena.cameras.main.shake(duracao, intensidade);
    },
  };
}
