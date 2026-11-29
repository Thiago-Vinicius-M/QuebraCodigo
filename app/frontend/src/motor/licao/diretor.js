import { esperar } from "../sistemas/encenacao.js";

// Diretor de cenas: executa um roteiro (lista de passos) em ordem, esperando cada um terminar.
// Cada passo é um objeto cuja chave principal diz a ação:
//   { ambiente: 0.6, duracao?, tremular? }            luz ambiente
//   { tituloAto: { ato, nome } }                       cartela de abertura do ato
//   { posicionar: "lito", em: "ponto", direcao?, esquerda?, visivel? }
//   { mover: "byte" | "lito", ate: "ponto" | { x, y }, velocidade? }
//   { virar: ator, direcao, esquerda? }
//   { encenar: ator, estado, esperar? }                animação (espera terminar, a não ser esperar: false)
//   { fala: "byte" | "lito" | "narracao", texto, expressao? }
//   { conceito: "Título", texto }                      cartão de conceito (vai para o resumo final)
//   { efeito: (ctx) => Promise }                       efeito especial do roteiro
//   { desafio: (ctx) => Promise }                      momento de terminal (laço até o aluno acertar)
//   { camera: { centro?: ponto, seguir?: ator, duracao? } }
//   { esperar: ms }
//   { paralelo: [passos] }
//   { fim: { titulo, texto } }

const NOMES = { byte: "BYTE", lito: "LITO", narracao: "" }; // outros falantes passam { nome }
// Quadro do retrato (linha "baixo" da folha) por expressão do Byte.
const RETRATO_BYTE = { parado: 0, interagindo: 9, confuso: 12, danificado: 17 };

function ponto(ctx, alvo) {
  if (typeof alvo !== "string") return alvo;
  const p = ctx.pontos[alvo];
  if (!p) throw new Error(`ponto não existe no mapa: ${alvo}`);
  return p;
}

const ACOES = {
  ambiente: (p, ctx) => ctx.efeitos.ambiente(p.ambiente, p),

  tituloAto: (p, ctx) => ctx.ui.titulo(p.tituloAto),

  async posicionar(p, ctx) {
    const ator = ctx.atores[p.posicionar];
    const { x, y } = ponto(ctx, p.em);
    if (ator.colocarPes) ator.colocarPes(x, y);
    else ator.setPosition(x, y);
    ator.virar(p.direcao ?? ator.direcao, p.esquerda);
    ator.setVisible(p.visivel ?? true);
    ator.emCena = true;
    ator.repousar();
  },

  async mover(p, ctx) {
    const ator = ctx.atores[p.mover];
    const { x, y } = ponto(ctx, p.ate);
    if (ator.andarAte) await ator.andarAte(x, y, p);
    else await ator.rodarAte(x, y, p);
  },

  async virar(p, ctx) {
    const ator = ctx.atores[p.virar];
    ator.virar(p.direcao, p.esquerda);
    ator.repousar();
  },

  async encenar(p, ctx) {
    const promessa = ctx.atores[p.encenar].encenar(p.estado);
    if (p.esperar !== false) await promessa;
  },

  async fala(p, ctx) {
    let retrato = null;
    if (p.fala === "byte") {
      const expressao = p.expressao ?? (ctx.atores.byte.danificado ? "danificado" : "parado");
      if (p.expressao) ctx.atores.byte.encenar(p.expressao);
      retrato = { folha: "byte", quadro: RETRATO_BYTE[expressao] ?? 0 };
    } else if (p.fala === "lito") {
      retrato = { folha: "lito", quadro: p.expressao === "surpreso" ? 13 : 0 };
    } else if (p.fala === "tybe") {
      retrato = { folha: "tybe", quadro: 0 };
    } else if (p.fala === "cientista") {
      retrato = { folha: "cientista", quadro: 0 };
    }
    await ctx.ui.fala({ quem: p.fala, nome: p.nome ?? NOMES[p.fala] ?? p.fala.toUpperCase(), texto: p.texto, retrato });
  },

  async conceito(p, ctx) {
    ctx.conceitos.push({ titulo: p.conceito, texto: p.texto });
    ctx.ui.fecharFala();
    await ctx.ui.conceito({ titulo: p.conceito, texto: p.texto });
  },

  efeito: (p, ctx) => p.efeito(ctx),
  desafio: (p, ctx) => p.desafio(ctx),

  async camera(p, ctx) {
    const camera = ctx.cena.cameras.main;
    const { centro, seguir, duracao = 800 } = p.camera;
    if (seguir) {
      camera.startFollow(ctx.atores[seguir], true, 0.1, 0.1);
      return;
    }
    camera.stopFollow();
    const { x, y } = ponto(ctx, centro);
    await new Promise((resolve) => camera.pan(x, y, duracao, "Sine.easeInOut", false, (_c, t) => t === 1 && resolve()));
  },

  esperar: (p, ctx) => esperar(ctx.cena, p.esperar),

  paralelo: (p, ctx) => Promise.all(p.paralelo.map((passo) => executarPasso(passo, ctx))),

  async fim(p, ctx) {
    ctx.ui.fecharFala();
    await ctx.ui.fim({ ...p.fim, conceitos: ctx.conceitos });
  },
};

export function executarPasso(passo, ctx) {
  const acao = Object.keys(passo).find((chave) => ACOES[chave]);
  if (!acao) throw new Error(`passo de roteiro desconhecido: ${JSON.stringify(passo)}`);
  return ACOES[acao](passo, ctx);
}

export async function executarRoteiro(passos, ctx) {
  for (const passo of passos) {
    if (ctx.cancelado) return;
    await executarPasso(passo, ctx);
  }
}
