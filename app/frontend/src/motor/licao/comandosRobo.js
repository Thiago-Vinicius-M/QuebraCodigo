import { blocoDoRotulo, passoDaDirecao } from "../sistemas/grade.js";
import { esperar, tweenAte } from "../sistemas/encenacao.js";
import { CORES_EFEITO } from "../sistemas/efeitos.js";
import { blocoLivreMaisProximo, calcularRota, codigoDaRota } from "../sistemas/rota.js";

// Vira o Byte para um vetor de passo { dc, dr }.
function virarPara(byte, { dc, dr }) {
  if (dc) byte.virar("lado", dc < 0);
  else byte.virar(dr < 0 ? "cima" : "baixo");
  byte.repousar();
}

const corDaRota = (t) => {
  const mix = (a, b) => Math.round(a + (b - a) * t);
  const r = mix(0x82, 0x30), g = mix(0x56, 0xf8), b = mix(0xe4, 0xf8);
  return (r << 16) | (g << 8) | b;
};

// O que a roda do Byte faz com cada comando do terminal. Ela é literal: executa exatamente o que está escrito,
// bloco a bloco, e para no primeiro problema. Cada comando devolve { erro? , ... } para o roteiro decidir a reação.

const VELOCIDADE_BLOCO = 72; // px/s: um bloco a cada ~0,45 s
const PAUSA_ENTRE_LINHAS = 280;

// Executa o programa montado no terminal, acendendo cada linha enquanto ela roda. `comandos` troca o conjunto
// (a roda do Byte, o braço da baia de reparos...).
export async function executarPrograma(programa, ctx, comandos = COMANDOS) {
  let ultimo = {};
  for (let i = 0; i < programa.length; i++) {
    ctx.ui.linha(i);
    await esperar(ctx.cena, PAUSA_ENTRE_LINHAS);
    const { peca, valor } = programa[i];
    const comando = comandos[peca];
    if (!comando) throw new Error(`comando sem implementação: ${peca}`);
    const resultado = (await comando(valor, ctx)) ?? {};
    if (resultado.erro) {
      ctx.ui.linha(null);
      return { ...resultado, linha: i };
    }
    ultimo = resultado;
  }
  ctx.ui.linha(null);
  // Sem erro: devolve o resultado da última linha (ex.: { pegou }) para o roteiro reagir.
  return { ok: true, ...ultimo };
}

const COMANDOS = {
  async virar(lado, ctx) {
    const { byte, cena } = ctx;
    const { dc, dr } = passoDaDirecao(byte.direcao, byte.flipX);
    // Direita = sentido horário na tela (y cresce para baixo).
    virarPara(byte, lado === "direita" ? { dc: -dr, dr: dc } : { dc: dr, dr: -dc });
    await esperar(cena, 200);
    return {};
  },

  // Pen drive: calcula a rota até o destino, mostra o código gerado no terminal e executa linha a linha.
  async irPara(destino, ctx) {
    const { byte, lito, grade, efeitos, cena, ui, pontos } = ctx;
    // Destino: alvo clicado (ctx.destinos), ponto do mapa (destino_*) ou nome de bloco (D4).
    const b = blocoDoRotulo(destino);
    const p = ctx.destinos?.[destino] ?? pontos[`destino_${destino}`] ?? (b && grade.centro(b.c, b.r));
    const fim = blocoLivreMaisProximo(grade, p.x, p.y);
    const inicio = grade.blocoDe(byte.x, byte.y);
    const caminho = calcularRota(grade, inicio, fim);
    if (caminho.length <= 1) {
      ui.gerado(["// já estou aqui (ou não tem caminho até lá)"]);
      return { chegou: destino, linhas: 0 };
    }
    const linhas = codigoDaRota(caminho, passoDaDirecao(byte.direcao, byte.flipX));
    ui.gerado(linhas.map((l) => l.texto));
    await esperar(cena, 900);
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i];
      ui.linha(i);
      if (l.virar) {
        virarPara(byte, l.virar);
        await esperar(cena, 90);
      } else if (l.sensor) {
        efeitos.cintilar(byte.x, byte.y - 14);
        await esperar(cena, 60);
      } else {
        const anterior = grade.centro(caminho[l.indice - 1].c, caminho[l.indice - 1].r);
        const alvo = grade.centro(l.para.c, l.para.r);
        // O Lito vai atrás, um bloco de distância.
        if (lito?.visible) lito.andarAte(anterior.x, anterior.y + 14, { velocidade: 130 });
        await byte.rodarAte(alvo.x, alvo.y, { velocidade: 130 });
        ctx.marcas.push(efeitos.acenderBloco(alvo.x, alvo.y, null, corDaRota(l.indice / caminho.length)));
      }
    }
    ui.linha(null);
    ui.saida(`ok: chegou em ${destino} (${linhas.length} linhas executadas)`, "ok");
    return { chegou: destino, linhas: linhas.length };
  },

  async andar(valor, ctx) {
    const { byte, grade, efeitos, ui } = ctx;

    const frente = passoDaDirecao(byte.direcao, byte.flipX);
    let { c, r } = grade.blocoDe(byte.x, byte.y);

    // Sem destino: a roda anda para a frente (um bloco) e para. Fez o quê, mas não sabia até onde.
    if (valor == null) {
      if (!grade.livre(c + frente.dc, r + frente.dr)) {
        await bater(ctx, frente.dc, frente.dr);
      } else {
        const alvo = grade.centro(c + frente.dc, r + frente.dr);
        await byte.rodarAte(alvo.x, alvo.y, { velocidade: VELOCIDADE_BLOCO });
      }
      efeitos.tremer(0.003, 120);
      ctx.marcas.push(efeitos.interrogacao(byte));
      byte.encenar("confuso");
      ui.saida("! andar até onde? faltou o destino", "erro");
      return { erro: "sem-destino" };
    }

    // Com distância: anda N blocos em linha reta para a frente; se houver obstáculo no caminho, bate.
    const total = Number(valor);
    for (let k = 1; k <= total; k++) {
      const { dc, dr } = frente;
      const nc = c + dc, nr = r + dr;
      if (!grade.livre(nc, nr)) {
        await bater(ctx, dc, dr);
        ui.saida(`! bateu depois de ${k - 1} bloco${k - 1 === 1 ? "" : "s"}`, "erro");
        return { erro: "bateu", andou: k - 1 };
      }
      const alvo = grade.centro(nc, nr);
      if (ctx.lito?.visible) { const atras = grade.centro(c, r); ctx.lito.andarAte(atras.x, atras.y + 14, { velocidade: VELOCIDADE_BLOCO + 10 }); }
      await byte.rodarAte(alvo.x, alvo.y, { velocidade: VELOCIDADE_BLOCO });
      ctx.marcas.push(efeitos.acenderBloco(alvo.x, alvo.y, k));
      c = nc;
      r = nr;
    }
    ui.saida(`ok: andou ${total} bloco${total === 1 ? "" : "s"}`, "ok");
    return { andou: total };
  },
};

// Batida: avança um pouco contra o obstáculo, volta, tremida e faíscas.
async function bater({ byte, cena, efeitos }, dc, dr) {
  const x0 = byte.x, y0 = byte.y;
  byte.emCena = true;
  await tweenAte(cena, byte, x0 + dc * 9, y0 + dr * 9, 160);
  efeitos.tremer(0.012, 220);
  efeitos.explosao(x0 + dc * 16, y0 + dr * 16, [CORES_EFEITO.amarelo, CORES_EFEITO.branco]);
  await tweenAte(cena, byte, x0, y0, 80, "Back.Out");
  byte.repousar();
}

// Linha de visão do Byte: os blocos em linha reta à frente (até a parede do mapa), cada um com a distância.
// Blocos ocupados aparecem sem número (é ali que ele bateria).
export function linhaDeVisao(ctx, alcance = 14) {
  const { byte, grade } = ctx;
  const o = grade.blocoDe(byte.x, byte.y);
  const f = passoDaDirecao(byte.direcao, byte.flipX);
  const blocos = [];
  for (let d = 1; d <= alcance; d++) {
    const c = o.c + f.dc * d, r = o.r + f.dr * d;
    if (c < 1 || r < 1 || c >= grade.colunas - 1 || r >= grade.linhas - 1) break;
    blocos.push({ c, r, d, livre: grade.livre(c, r) });
  }
  return blocos;
}

// Distância (em blocos) até um bloco clicado, se ele estiver na linha de visão; senão null.
export function distanciaNaFrente(ctx, alvo) {
  return linhaDeVisao(ctx).find((b) => b.c === alvo.c && b.r === alvo.r)?.d ?? null;
}

export function mostrarVisao(ctx, alcance = 14) {
  const { byte, grade, efeitos } = ctx;
  const blocos = linhaDeVisao(ctx, alcance).map((b) => ({ ...grade.centro(b.c, b.r), rotulo: b.livre ? String(b.d) : "", distancia: b.d }));
  efeitos.cintilar(byte.x, byte.y - 14);
  return efeitos.holograma(blocos);
}
