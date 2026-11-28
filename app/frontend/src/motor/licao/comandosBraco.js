import { esperar } from "../sistemas/encenacao.js";
import { CORES_EFEITO } from "../sistemas/efeitos.js";
import { TEXTURAS_PROPS } from "./props.js";

// O braço da baia de reparos (ato 3). É ainda mais literal que a roda: "chave" é a primeira chave que ele conhece.
// Ele alcança as coisas com um feixe trator que sai da garra. O estado da baia fica em ctx.reparo:
//   { energia, pecaVelha, pecaNova, segurando, props: { nome: sprite }, origem: { nome: {x, y} } }

const CORES_RUINS = [CORES_EFEITO.amarelo, CORES_EFEITO.branco, CORES_EFEITO.vermelho];

function garra(ctx) {
  return ctx.pontos.garra;
}

// Feixe da garra até um ponto, por um instante.
async function alcancar(ctx, x, y, ms = 350) {
  const { x: gx, y: gy } = garra(ctx);
  const feixe = ctx.efeitos.feixe(gx, gy, x, y);
  await esperar(ctx.cena, ms);
  return feixe;
}

// Devolve o que a garra estiver segurando para o lugar de origem.
async function soltar(ctx) {
  const { reparo, efeitos } = ctx;
  if (!reparo.segurando) return;
  const sprite = reparo.props[reparo.segurando];
  const { x, y } = reparo.origem[reparo.segurando];
  reparo.segurando = null;
  await efeitos.flutuar(sprite, x, y, 450);
}

async function choque(ctx) {
  const { byte, efeitos } = ctx;
  efeitos.tremer(0.016, 420);
  for (let i = 0; i < 3; i++) {
    efeitos.explosao(byte.x + (i - 1) * 6, byte.y - 4, CORES_RUINS);
    await esperar(ctx.cena, 120);
  }
  byte.encenar("confuso");
  ctx.ui.saida("! choque: a energia ainda estava ligada", "erro");
  return { erro: "choque" };
}

export const COMANDOS_BRACO = {
  async pegar(nome, ctx) {
    const { reparo, efeitos, ui, cena } = ctx;
    // A palavra solta "chave": o braço pega a primeira chave da lista dele, a da porta.
    const alvo = nome === "chave" ? "chaveDaPorta" : nome;

    if (alvo === "chaveGeral") {
      const alavanca = reparo.alavanca;
      const feixe = await alcancar(ctx, alavanca.x, alavanca.y, 250);
      // Puxa, puxa... a alavanca está presa na parede.
      cena.tweens.add({ targets: alavanca, x: alavanca.x - 1, yoyo: true, repeat: 5, duration: 60 });
      await esperar(cena, 600);
      feixe.destruir();
      ui.saida("! a chave geral está presa na parede", "erro");
      return { erro: "nao-se-pega" };
    }

    await soltar(ctx);
    const sprite = reparo.props[alvo];
    const feixe = await alcancar(ctx, sprite.x, sprite.y);
    const { x, y } = garra(ctx);
    await efeitos.flutuar(sprite, x, y + 6);
    feixe.destruir();
    efeitos.cintilar(sprite.x, sprite.y, CORES_EFEITO.amarelo);
    reparo.segurando = alvo;
    ui.saida(`ok: pegou ${alvo}`, "ok");
    return { pegou: alvo };
  },

  async desligar(_nome, ctx) {
    const { reparo, efeitos, ui } = ctx;
    const feixe = await alcancar(ctx, reparo.alavanca.x, reparo.alavanca.y, 250);
    reparo.alavanca.setTexture(TEXTURAS_PROPS.chaveGeral_desligada);
    feixe.destruir();
    reparo.energia = false;
    await efeitos.energia(false);
    ui.saida("ok: energia desligada", "ok");
    return {};
  },

  async remover(_nome, ctx) {
    const { reparo, byte, efeitos, ui, cena } = ctx;
    if (reparo.energia) return choque(ctx);
    if (!reparo.pecaVelha) {
      ui.saida("! não há peça para remover", "erro");
      return { erro: "nada-para-remover" };
    }
    await soltar(ctx);
    const peca = reparo.pecaQueimada;
    peca.setPosition(byte.x, byte.y + 2).setVisible(true);
    const feixe = await alcancar(ctx, peca.x, peca.y);
    await efeitos.flutuar(peca, byte.x + 34, byte.y + 34, 600);
    feixe.destruir();
    efeitos.explosao(peca.x, peca.y, [0x58504a, 0x9aa8c0, 0x3a3e48]);
    reparo.pecaVelha = false;
    await esperar(cena, 150);
    ui.saida("ok: peça queimada removida", "ok");
    return {};
  },

  async encaixar(nome, ctx) {
    const { reparo, byte, efeitos, ui, cena } = ctx;
    if (reparo.energia) return choque(ctx);
    await soltar(ctx);
    const conector = reparo.props[nome];
    const origem = reparo.origem[nome];
    const feixe = await alcancar(ctx, conector.x, conector.y);
    await efeitos.flutuar(conector, byte.x, byte.y + 2, 600);

    if (reparo.pecaVelha) {
      // Clonc: bate na peça velha e volta.
      efeitos.tremer(0.006, 160);
      efeitos.explosao(byte.x, byte.y, [CORES_EFEITO.branco]);
      await efeitos.flutuar(conector, origem.x, origem.y, 450);
      feixe.destruir();
      ui.saida("! já tem uma peça encaixada aí", "erro");
      return { erro: "ocupado" };
    }
    if (nome !== "conectorAzul") {
      // Não encaixa: gira, tenta de novo, desiste.
      cena.tweens.add({ targets: conector, angle: 90, yoyo: true, repeat: 1, duration: 140 });
      await esperar(cena, 600);
      await efeitos.flutuar(conector, origem.x, origem.y, 450);
      feixe.destruir();
      ui.saida(`! ${nome} não encaixa`, "erro");
      return { erro: "cor" };
    }
    feixe.destruir();
    conector.setVisible(false);
    efeitos.cintilar(byte.x, byte.y, CORES_EFEITO.ciano);
    reparo.pecaNova = nome;
    ui.saida("ok: conector azul encaixado", "ok");
    return {};
  },

  async ligar(_nome, ctx) {
    const { reparo, efeitos, ui, cena, byte } = ctx;
    const feixe = await alcancar(ctx, reparo.alavanca.x, reparo.alavanca.y, 250);
    reparo.alavanca.setTexture(TEXTURAS_PROPS.chaveGeral_ligada);
    feixe.destruir();
    if (!reparo.energia && !reparo.pecaNova) {
      // A luz volta e cai: sem a peça, o circuito não fecha.
      await efeitos.energia(true);
      efeitos.tremer(0.008, 200);
      byte.encenar("confuso");
      await esperar(cena, 250);
      await efeitos.energia(false);
      ui.saida("! a energia caiu: falta a peça", "erro");
      return { erro: "sem-peca" };
    }
    reparo.energia = true;
    await efeitos.energia(true);
    ui.saida("ok: energia ligada", "ok");
    return {};
  },
};
